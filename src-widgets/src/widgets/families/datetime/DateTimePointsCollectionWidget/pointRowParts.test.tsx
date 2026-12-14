/**
 * What a Zeitpunkte row shows beside its value: the Unterzeile with the exact moment, its Symbol, and the Warnkapsel
 * once a Warnschwelle is reached (ADR-0124 Nachtrag 2026-12-05, ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointRowParts.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { decomposeColor } from '@mui/material/styles';

import { Theme } from '@iobroker/gui-components';

import { contrastOrThrow } from '@/testing/contrastOracle';
import { mountPoints } from '@/testing/pointsScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { reportedState } from '@/testing/reportedState';
import { createChromeTheme } from '@/widgets/collection/ThemeConfigWizard/chromeTheme';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { tintedSurface } from '@/widgets/families/shared/tintedSurface';
import { neutralColors } from '@/widgets/families/shared/neutralColors';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * Every row's Unterzeile; empty while its room stays empty. The space before AM and PM is the one of the runtime's
 * ICU (narrow no-break space in some versions): it reads as a space here.
 */
const sublinesOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-subline]')].map(line => {
        const drawn = line.querySelector<HTMLElement>('[aria-hidden]') ?? line;
        return drawn.style.visibility === 'hidden' ? '' : (drawn.textContent ?? '').replace(/[\u202f\u00a0]/g, ' ');
    });

/** Whether each row's value stands in the Warnkapsel. */
const warningsOf = (container: HTMLElement): boolean[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-value]')].map(
        value => value.querySelector('[data-datetime-warning]') !== null,
    );

/** One entry on the state `p.1` with more settings. */
const one = (more: Record<string, unknown> = {}): Record<string, unknown> => ({
    eintragAnzahl: 1,
    bezeichnung1: 'Abfahrt',
    datenpunkt1: 'p.1',
    form1: 'timestamp',
    ...more,
});

/** The scene's theme, as the widget resolves it: vis-2 without a Collection-Theme. */
const theme = resolveCollectionTheme(Theme('light'), undefined, {});

/** A colour as CSS writes it back, for comparing. */
const css = (color: string): string => color.replace(/\s+/g, '');

/** A translucent colour over the widget's paper, as drawn: opaque `rgb()`. */
const drawnOnPaper = (color: string): string => {
    const [pr, pg, pb] = decomposeColor(theme.palette.background.paper).values;
    const [r, g, b, alpha = 1] = decomposeColor(color).values;
    const mix = (under: number, over: number): number => Math.round(under * (1 - alpha) + over * alpha);
    return `rgb(${mix(pr, r)}, ${mix(pg, g)}, ${mix(pb, b)})`;
};

beforeEach(() => setDeviceClock());

describe('the Unterzeile', () => {
    const MONDAY = Date.parse('2026-09-07T10:05:00Z');
    const NEXT_YEAR = Date.parse('2027-01-15T08:30:00Z');

    it.each([
        ['de', 'sprache', ['15:05', 'Mo., 7. Sept., 12:05', '15. Jan. 2027, 09:30', 'Mo., 7. Sept.']],
        ['de', 'h12', ['3:05 PM', 'Mo., 7. Sept., 12:05 PM', '15. Jan. 2027, 9:30 AM', 'Mo., 7. Sept.']],
        ['en', 'sprache', ['3:05 PM', 'Mon, Sep 7, 12:05 PM', 'Jan 15, 2027, 9:30 AM', 'Mon, Sep 7']],
        ['en', 'h24', ['15:05', 'Mon, Sep 7, 12:05', 'Jan 15, 2027, 09:30', 'Mon, Sep 7']],
    ])(
        'names the moment in %s with the Stundenformat %s: today the time, else short date and time, in another year with the year, a calendar day only its date',
        async (lang, stundenformat, shown) => {
            const { container } = await mountPoints({
                lang,
                data: {
                    ...one(),
                    stundenformat,
                    eintragAnzahl: 4,
                    datenpunkt2: 'p.2',
                    form2: 'timestamp',
                    datenpunkt3: 'p.3',
                    form3: 'timestamp',
                    datenpunkt4: 'p.4',
                    form4: 'iso',
                },
                values: {
                    ...reportedState('p.1', { val: PRUEFMOMENT + HOUR }),
                    ...reportedState('p.2', { val: MONDAY }),
                    ...reportedState('p.3', { val: NEXT_YEAR }),
                    ...reportedState('p.4', { val: '2026-09-07' }),
                },
                box: { width: 480, height: 600 },
            });

            expect(sublinesOf(container)).toEqual(shown);
        },
    );

    it('names the end of a Restdauer and the moment of the change for „seit …“', async () => {
        const { container } = await mountPoints({
            data: {
                eintragAnzahl: 2,
                datenpunkt1: 'r.1',
                deutung1: 'restdauer',
                einheit1: 'min',
                datenpunkt2: 's.1',
                deutung2: 'aenderung',
            },
            values: {
                ...reportedState('r.1', { val: 42 }),
                ...reportedState('s.1', { val: true, ts: PRUEFMOMENT, lc: PRUEFMOMENT - 12 * MINUTE }),
            },
        });

        expect(sublinesOf(container)).toEqual(['14:47', '13:53']);
    });

    it('stands in the Neutralstufe', async () => {
        const { container } = await mountPoints({
            data: one(),
            values: reportedState('p.1', { val: PRUEFMOMENT + HOUR }),
        });
        const line = container.querySelector<HTMLElement>('[data-datetime-subline]')!;

        expect(css(getComputedStyle(line).color)).toBe(css(neutralColors(theme).label));
    });

    it('reads „now“ by the minute: tomorrow’s moment becomes today’s at midnight', async () => {
        setDeviceClock(Date.parse('2026-09-04T21:30:00Z'));
        const { container } = await mountPoints({
            data: one(),
            values: reportedState('p.1', { val: Date.parse('2026-09-04T22:30:00Z') }),
        });
        expect(sublinesOf(container)).toEqual(['Sa., 5. Sept., 00:30']);

        pass(30 * MINUTE);
        expect(sublinesOf(container)).toEqual(['00:30']);
    });

    it('keeps its room empty without a Bezugspunkt', async () => {
        const { container } = await mountPoints({
            data: { ...one(), eintragAnzahl: 2, datenpunkt2: 'p.2', form2: 'timestamp' },
            values: { ...reportedState('p.1', { val: null }), ...reportedState('p.2', { val: 'bald' }) },
        });

        expect(sublinesOf(container)).toEqual(['', '']);
    });

    it('stands under the name in a Liste, the name keeping its own line', async () => {
        const { container } = await mountPoints({
            data: one(),
            values: reportedState('p.1', { val: PRUEFMOMENT + HOUR }),
            box: { width: 480, height: 72 },
        });
        const name = container.querySelector<HTMLElement>('[data-datetime-name]')!;

        expect(container.querySelector('[data-datetime-form]')?.getAttribute('data-datetime-form')).toBe('liste');
        // In the column of name and Unterzeile a basis of 0 would let the name shrink to no height at all.
        expect(getComputedStyle(name).flexBasis).not.toMatch(/^0(px|%)?$/);
    });

    it('is left out with unterzeileZeigen off', async () => {
        const { container } = await mountPoints({
            data: one({ unterzeileZeigen: false }),
            values: reportedState('p.1', { val: PRUEFMOMENT + HOUR }),
        });

        expect(container.querySelector('[data-datetime-subline]')).toBeNull();
    });
});

describe('the Symbol', () => {
    const ICON = 'data:image/svg+xml;base64,PHN2Zy8+';

    it('stands without a surface in the Neutralstufe when one is chosen', async () => {
        const { container } = await mountPoints({
            data: { ...one({ symbol1: ICON }), eintragAnzahl: 2, datenpunkt2: 'p.1', form2: 'timestamp' },
            values: reportedState('p.1', { val: PRUEFMOMENT + HOUR }),
        });
        const symbols = [...container.querySelectorAll<HTMLElement>('[data-datetime-symbol]')];

        expect(symbols).toHaveLength(1);
        const image = symbols[0].querySelector('img')!;
        expect(image.getAttribute('src')).toBe(ICON);
        expect(css(image.style.color)).toBe(css(neutralColors(theme).label));
        expect(getComputedStyle(symbols[0]).backgroundColor).toMatch(/^(|transparent|rgba\(0, 0, 0, 0\))$/);
    });
});

describe('the Warnschwelle', () => {
    it.each([
        ['at most that much left', { warnschwelle1: 15 }, PRUEFMOMENT + 10 * MINUTE, true],
        ['more left', { warnschwelle1: 5 }, PRUEFMOMENT + 10 * MINUTE, false],
        ['in hours', { warnschwelle1: 1, warnschwelle1Einheit: 'h' }, PRUEFMOMENT + 42 * MINUTE, true],
        ['as text', { warnschwelle1: '15' }, PRUEFMOMENT + 10 * MINUTE, true],
        [
            'with an unknown unit, read as min',
            { warnschwelle1: 15, warnschwelle1Einheit: 'w' },
            PRUEFMOMENT + 10 * MINUTE,
            true,
        ],
        ['at zero: off', { warnschwelle1: 0 }, PRUEFMOMENT + 10 * MINUTE, false],
        ['below zero: off', { warnschwelle1: -15 }, PRUEFMOMENT + 10 * MINUTE, false],
        ['no number: off', { warnschwelle1: 'bald' }, PRUEFMOMENT + 10 * MINUTE, false],
        ['empty: off', { warnschwelle1: '' }, PRUEFMOMENT + 10 * MINUTE, false],
        ['over: no warning', { warnschwelle1: 15 }, PRUEFMOMENT - 3 * MINUTE, false],
    ])('for a Zeitpunkt %s', async (_case, more, val, warns) => {
        const { container } = await mountPoints({ data: one(more), values: reportedState('p.1', { val }) });

        expect(warningsOf(container)).toEqual([warns]);
    });

    it('takes hold as the moment comes nearer', async () => {
        const { container } = await mountPoints({
            data: one({ warnschwelle1: 5 }),
            values: reportedState('p.1', { val: PRUEFMOMENT + 10 * MINUTE }),
        });
        expect(warningsOf(container)).toEqual([false]);

        pass(5 * MINUTE);
        expect(warningsOf(container)).toEqual([true]);

        pass(6 * MINUTE);
        expect(warningsOf(container)).toEqual([false]);
    });

    it.each([
        ['today with 12 h, 0 whole days', '2026-09-04', 12, 'h', true],
        ['tomorrow with 12 h, 0 whole days', '2026-09-05', 12, 'h', false],
        ['tomorrow with 1 d', '2026-09-05', 1, 'd', true],
        ['in two days with 1 d', '2026-09-06', 1, 'd', false],
        ['today with 0 d: off', '2026-09-04', 0, 'd', false],
    ])('counts a calendar day in whole days: %s', async (_case, val, amount, unit, warns) => {
        const { container } = await mountPoints({
            data: one({ form1: 'iso', warnschwelle1: amount, warnschwelle1Einheit: unit }),
            values: reportedState('p.1', { val }),
        });

        expect(warningsOf(container)).toEqual([warns]);
    });

    it('warns for a Restdauer with at most that much left', async () => {
        const { container } = await mountPoints({
            data: { eintragAnzahl: 1, datenpunkt1: 'r.1', deutung1: 'restdauer', einheit1: 'min', warnschwelle1: 45 },
            values: reportedState('r.1', { val: 30 }),
        });

        expect(warningsOf(container)).toEqual([true]);
    });

    it.each([
        ['at least that long ago', 10, true],
        ['not yet that long ago', 15, false],
    ])('warns for „seit …“ %s', async (_case, warnschwelle1, warns) => {
        const { container } = await mountPoints({
            data: { eintragAnzahl: 1, datenpunkt1: 's.1', deutung1: 'aenderung', warnschwelle1 },
            values: reportedState('s.1', { val: true, lc: PRUEFMOMENT - 12 * MINUTE }),
        });

        expect(warningsOf(container)).toEqual([warns]);
    });

    it('tints the value in the Meldungsfarbe with the triangle, its text 4.5:1 on the tint, never filled — also without a Collection-Theme', async () => {
        const { container } = await mountPoints({
            data: one({ warnschwelle1: 15 }),
            values: reportedState('p.1', { val: PRUEFMOMENT + 10 * MINUTE }),
        });
        const capsule = container.querySelector<HTMLElement>('[data-datetime-warning]')!;
        const surface = drawnOnPaper(getComputedStyle(capsule).backgroundColor);
        const text = getComputedStyle(capsule).color;

        expect(capsule.querySelector('[data-datetime-warning-sign]')).not.toBeNull();
        expect(contrastOrThrow(text, surface)).toBeGreaterThanOrEqual(4.5);
        // A tint on the paper, neither the colour itself (filled) nor the bare card.
        expect(css(surface)).not.toBe(css(drawnOnPaper(theme.palette.error.main)));
        expect(css(surface)).not.toBe(css(drawnOnPaper(theme.palette.background.paper)));
    });

    it.each(['dark', 'light'] as const)(
        'keeps its text 4.5:1 on the tint of palette.error in vis-2 %s without a Collection-Theme',
        mode => {
            const plain = resolveCollectionTheme(createChromeTheme(mode), undefined, {});
            const { surface, text } = tintedSurface(plain, plain.palette.error.main);

            expect(contrastOrThrow(text, surface)).toBeGreaterThanOrEqual(4.5);
        },
    );

    it('holds the size of the row whether it warns or not', async () => {
        const layoutOf = async (val: number): Promise<string> => {
            const { container } = await mountPoints({
                data: one({ warnschwelle1: 15 }),
                values: reportedState('p.1', { val }),
                box: { width: 320, height: 120 },
            });
            return [
                getComputedStyle(container.querySelector<HTMLElement>('[data-datetime-points]')!).gridAutoRows,
                getComputedStyle(
                    container.querySelector<HTMLElement>(
                        '[data-datetime-value] [data-datetime-digits], [data-datetime-value] > *',
                    )!,
                ).fontSize,
            ].join(' ');
        };

        expect(await layoutOf(PRUEFMOMENT + 10 * MINUTE)).toBe(await layoutOf(PRUEFMOMENT + 30 * MINUTE));
    });
});
