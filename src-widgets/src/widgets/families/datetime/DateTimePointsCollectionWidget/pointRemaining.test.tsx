/**
 * The Restdauer and „seit …“ of the Zeitpunkte, rendered from raw data: a remaining time counted on from its report
 * (`ts`) by the widget itself, „fertig seit …“ from the moment it became zero (`lc`), its Fortschritt against a
 * Gesamtdauer, and the time since the last change (`lc`) or update (`ts`) of a state (ADR-0131).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointRemaining.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { decomposeColor, type Theme as MuiTheme } from '@mui/material/styles';

import { Theme } from '@iobroker/gui-components';

import { contrastOrThrow } from '@/testing/contrastOracle';
import { mountPoints } from '@/testing/pointsScene';
import { createChromeTheme } from '@/widgets/collection/ThemeConfigWizard/chromeTheme';
import { THEME_PRESETS } from '@/widgets/collection/ThemeConfigWizard/presets';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { MIN_GRAPHIC_CONTRAST } from '@/widgets/families/shared/colorStepping';
import { neutralColors, raisedBackdrops } from '@/widgets/families/shared/neutralColors';
import { werttextOn } from '@/widgets/families/shared/werttext';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { reportedState } from '@/testing/reportedState';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Every row's value as it stands; empty while its room stays empty. */
const valuesOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-value]')].map(value =>
        value.style.visibility === 'hidden' ? '' : (value.textContent ?? ''),
    );

/** One entry reading the remaining time of the state `r.1` in a unit. */
const remaining = (einheit: string, more: Record<string, unknown> = {}): Record<string, unknown> => ({
    eintragAnzahl: 1,
    bezeichnung1: 'Waschmaschine',
    datenpunkt1: 'r.1',
    deutung1: 'restdauer',
    einheit1: einheit,
    ...more,
});

beforeEach(() => setDeviceClock());

describe('an entry with the Deutung restdauer', () => {
    it.each([
        ['ms', 42 * MINUTE],
        ['s', 42 * 60],
        ['min', 42],
        ['h', 0.7],
        ['h:mm', '0:42'],
        ['h:mm', '0:41:30'],
        ['h:mm', '00:42:00 min'],
    ])('reads its value in the unit %s and counts to the end from its report', async (einheit, val) => {
        const { container } = await mountPoints({
            data: remaining(einheit),
            values: reportedState('r.1', { val, ts: PRUEFMOMENT }),
        });

        expect(valuesOf(container)).toEqual(['42 Min.']);
    });

    it('counts on by itself: a minute later it reads a minute less, with no new value from the adapter', async () => {
        const { container } = await mountPoints({
            data: remaining('min'),
            values: reportedState('r.1', { val: 3, ts: PRUEFMOMENT }),
        });
        expect(valuesOf(container)).toEqual(['3 Min.']);

        pass(MINUTE);
        expect(valuesOf(container)).toEqual(['2 Min.']);
    });

    it('counts from its report, not from when it arrived', async () => {
        const { container } = await mountPoints({
            data: remaining('min'),
            values: reportedState('r.1', { val: 50, ts: PRUEFMOMENT - 8 * MINUTE }),
        });

        expect(valuesOf(container)).toEqual(['42 Min.']);
    });

    it('is fertig once its end has passed, and counts how long ago', async () => {
        const { container } = await mountPoints({
            data: remaining('min'),
            values: reportedState('r.1', { val: 1, ts: PRUEFMOMENT }),
        });

        pass(MINUTE);
        expect(valuesOf(container)).toEqual(['datetime_gerade_eben']);

        pass(12 * MINUTE);
        expect(valuesOf(container)).toEqual(['datetime_fertig_seit(12 Min.)']);
    });

    it.each([
        ['zero', 'min', 0],
        ['„0:00“', 'h:mm', '0:00'],
        ['below zero', 's', -30],
    ])(
        'has run out at %s: fertig since it became zero (lc), never since it was last written',
        async (_case, einheit, val) => {
            const { container } = await mountPoints({
                data: remaining(einheit),
                values: reportedState('r.1', { val, ts: PRUEFMOMENT, lc: PRUEFMOMENT - 12 * MINUTE }),
            });

            expect(valuesOf(container)).toEqual(['datetime_fertig_seit(12 Min.)']);
        },
    );

    it('has run out without a moment when it carries no lc: „fertig“ without a number', async () => {
        const { container } = await mountPoints({
            data: remaining('min'),
            values: reportedState('r.1', { val: 0, ts: PRUEFMOMENT, lc: undefined }),
        });

        expect(valuesOf(container)).toEqual(['datetime_fertig']);
    });

    it.each([
        ['without a unit', remaining(''), { val: 42 }],
        ['in a unit this version does not know', remaining('d'), { val: 42 }],
        ['without ts', remaining('min'), { val: 42, ts: undefined }],
        ['with a value that does not read in its unit', remaining('min'), { val: 'bald' }],
        ['with h:mm that is not H:MM', remaining('h:mm'), { val: '0:75' }],
    ])('is unreadable %s: „–“', async (_case, data, state) => {
        const { container } = await mountPoints({ data, values: reportedState('r.1', state) });

        expect(valuesOf(container)).toEqual(['–']);
    });
});

describe('an entry „seit …“', () => {
    /** One entry reading the state `s.1` by a Deutung. */
    const since = (deutung: string): Record<string, unknown> => ({
        eintragAnzahl: 1,
        bezeichnung1: 'Fenster',
        datenpunkt1: 's.1',
        deutung1: deutung,
    });
    /** A state written just now whose value last changed 12 minutes ago. */
    const window = reportedState('s.1', { val: true, ts: PRUEFMOMENT - 3 * MINUTE, lc: PRUEFMOMENT - 12 * MINUTE });

    it('since the last change reads lc: „seit 12 Min.“', async () => {
        const { container } = await mountPoints({ data: since('aenderung'), values: window });

        expect(valuesOf(container)).toEqual(['datetime_abstand_seit(12 Min.)']);
    });

    it('since the last update reads ts: „vor 3 Min.“', async () => {
        const { container } = await mountPoints({ data: since('aktualisierung'), values: window });

        expect(valuesOf(container)).toEqual(['datetime_abstand_vor(3 Min.)']);
    });

    it.each([
        ['aenderung', 'datetime_abstand_seit(3 Std.)'],
        ['aktualisierung', 'datetime_abstand_vor(3 Std.)'],
    ])('%s has its Bezugspunkt as soon as the state exists, also with val null', async (deutung, shown) => {
        const { container } = await mountPoints({
            data: since(deutung),
            values: reportedState('s.1', { val: null, ts: PRUEFMOMENT - 3 * HOUR, lc: PRUEFMOMENT - 3 * HOUR }),
        });

        expect(valuesOf(container)).toEqual([shown]);
    });

    it('counts on by the minute', async () => {
        const { container } = await mountPoints({ data: since('aenderung'), values: window });

        pass(MINUTE);
        expect(valuesOf(container)).toEqual(['datetime_abstand_seit(13 Min.)']);
    });

    it('counts days in the short form after its word, three calendar days on', async () => {
        const { container } = await mountPoints({
            data: since('aenderung'),
            values: reportedState('s.1', { val: true, lc: PRUEFMOMENT - 3 * 24 * HOUR }),
        });

        expect(valuesOf(container)).toEqual(['datetime_abstand_seit(3 Tg.)']);
    });

    it.each([
        ['aenderung without lc', 'aenderung', { lc: undefined }],
        ['aktualisierung without ts', 'aktualisierung', { ts: undefined }],
    ])('is unreadable as %s: „–“', async (_case, deutung, missing) => {
        const { container } = await mountPoints({
            data: since(deutung),
            values: reportedState('s.1', { val: true, ...missing }),
        });

        expect(valuesOf(container)).toEqual(['–']);
    });
});

describe('the Fortschritt of a Restdauer with a Gesamtdauer', () => {
    /** A Restdauer in minutes with the Gesamtdauer of the state `r.total`. */
    const withTotal = remaining('min', { gesamtdauer1: 'r.total' });

    /** The places of the Fortschritt: per row, its share filled in %, `'leer'` for a place without a track. */
    const progressOf = (container: HTMLElement): (number | 'leer')[] =>
        [...container.querySelectorAll<HTMLElement>('[data-datetime-progress]')].map(place => {
            const fill = place.querySelector<HTMLElement>('[data-datetime-progress-fill]');
            return fill ? Number.parseFloat(fill.style.width) : 'leer';
        });

    it.each([
        ['at the start', 60, [0]],
        ['half way', 30, [50]],
        ['run out', 0, [100]],
    ])('is 1 − Rest/Gesamt %s', async (_case, val, shown) => {
        const { container } = await mountPoints({
            data: withTotal,
            values: { ...reportedState('r.1', { val }), ...reportedState('r.total', { val: 60 }) },
        });

        expect(progressOf(container)).toEqual(shown);
    });

    it('hears the beat: it fills on with the remaining time, and stays full once that has run out', async () => {
        const { container } = await mountPoints({
            data: withTotal,
            values: { ...reportedState('r.1', { val: 30 }), ...reportedState('r.total', { val: 60 }) },
        });

        pass(15 * MINUTE);
        expect(progressOf(container)).toEqual([75]);

        pass(HOUR);
        expect(progressOf(container)).toEqual([100]);
    });

    it('is full for a Restdauer run out without a moment, and never more than full', async () => {
        const ranOut = await mountPoints({
            data: withTotal,
            values: { ...reportedState('r.1', { val: 0, lc: undefined }), ...reportedState('r.total', { val: 60 }) },
        });
        const longer = await mountPoints({
            data: withTotal,
            values: { ...reportedState('r.1', { val: 90 }), ...reportedState('r.total', { val: 60 }) },
        });

        expect(progressOf(ranOut.container)).toEqual([100]);
        expect(progressOf(longer.container)).toEqual([0]);
    });

    it.each([
        ['missing', {}],
        ['unreadable', reportedState('r.total', { val: 'lang' })],
        ['zero', reportedState('r.total', { val: 0 })],
        ['below zero', reportedState('r.total', { val: -60 })],
        ['null', reportedState('r.total', { val: null })],
    ])('keeps its place empty, without a track, when the Gesamtdauer is %s', async (_case, total) => {
        const { container } = await mountPoints({
            data: withTotal,
            values: { ...reportedState('r.1', { val: 30 }), ...total },
        });
        pass(6_000);

        expect(valuesOf(container)).toEqual(['30 Min.']);
        expect(progressOf(container)).toEqual(['leer']);
    });

    it('has no place without a Gesamtdauer, nor for another Deutung', async () => {
        const { container } = await mountPoints({
            data: {
                ...remaining('min'),
                eintragAnzahl: 2,
                datenpunkt2: 'r.1',
                deutung2: 'aenderung',
                gesamtdauer2: 'r.total',
            },
            values: { ...reportedState('r.1', { val: 30 }), ...reportedState('r.total', { val: 60 }) },
        });

        expect(progressOf(container)).toEqual([]);
    });

    /** How a widget lays out its rows: the height of a row's field and the size of the values, in px. */
    const layoutOf = (container: HTMLElement): string =>
        [
            getComputedStyle(container.querySelector<HTMLElement>('[data-datetime-points]')!).gridAutoRows,
            getComputedStyle(container.querySelector<HTMLElement>('[data-datetime-value] > *')!).fontSize,
        ].join(' ');

    it('holds its room in every row by the settings alone: the size never follows the value', async () => {
        const box = { width: 320, height: 160 };
        const two = { ...withTotal, eintragAnzahl: 2, datenpunkt2: 's.1', deutung2: 'aenderung' };
        const states = [
            { ...reportedState('r.1', { val: 30 }), ...reportedState('r.total', { val: 60 }) },
            reportedState('r.1', { val: 30 }),
            reportedState('r.1', { val: 0, lc: undefined }),
            {},
        ];
        const layouts: string[] = [];
        for (const values of states) {
            layouts.push(layoutOf((await mountPoints({ data: two, values, box })).container));
        }
        const [field, font] = layouts[0].split(' ').map(Number.parseFloat);

        expect(new Set(layouts).size).toBe(1);
        // The field holds the value's line and, under it, the Fortschritt with its gap, at least 3 px each.
        expect(field).toBeGreaterThanOrEqual(font * 1.15 + 6);
    });

    it('keeps its place empty while the widget has no time', async () => {
        const { container } = await mountPoints({
            data: { ...withTotal, zeitquelle: 'server' },
            values: { ...reportedState('r.1', { val: 30 }), ...reportedState('r.total', { val: 60 }) },
        });
        pass(6_000);

        expect(progressOf(container)).toEqual(['leer']);
    });
});

describe('the colours of the Fortschritt', () => {
    /** The scene's theme, as the widget resolves it. */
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

    it('draws the track as the Erhöhte Fläche of the first level, the fill in its Werttext at 3:1 or more', async () => {
        const { container } = await mountPoints({
            data: remaining('min', { gesamtdauer1: 'r.total' }),
            values: { ...reportedState('r.1', { val: 30 }), ...reportedState('r.total', { val: 60 }) },
        });
        const track = container.querySelector<HTMLElement>('[data-datetime-progress-track]')!;
        const fill = container.querySelector<HTMLElement>('[data-datetime-progress-fill]')!;
        const filled = getComputedStyle(fill).backgroundColor;

        expect(css(getComputedStyle(track).backgroundColor)).toBe(css(neutralColors(theme).raised.first.surface));
        expect(css(filled)).toBe(css(werttextOn(theme, undefined, 'first', MIN_GRAPHIC_CONTRAST)));
        expect(contrastOrThrow(filled, drawnOnPaper(getComputedStyle(track).backgroundColor))).toBeGreaterThanOrEqual(
            3,
        );
    });

    /** vis-2 without a theme and every Vorlage, dark and light. */
    const THEMES = [{ id: 'no theme', theme: {} }, ...THEME_PRESETS].flatMap(({ id, theme: user }) =>
        (['dark', 'light'] as const).map((mode): [string, MuiTheme] => [
            `${id} (${mode})`,
            resolveCollectionTheme(createChromeTheme(mode), undefined, user),
        ]),
    );

    it.each(THEMES)('holds 3:1 for its fill on every track in %s', (_name, each) => {
        const filled = werttextOn(each, undefined, 'first', MIN_GRAPHIC_CONTRAST);

        for (const track of raisedBackdrops(each, 'first')) {
            expect(contrastOrThrow(filled, track)).toBeGreaterThanOrEqual(3);
        }
    });
});
