/**
 * How the Zeitpunkte lay out their rows in their box and how large they draw them, rendered from raw data: it hangs on
 * the box, the entries set up, their settings and the font, never on what the entries show today (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointsArrangement.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { mountPoints } from '@/testing/pointsScene';
import { NARROW_POINTS_WIDTHS } from '@/testing/pointsTextWidths';
import { reportedState } from '@/testing/reportedState';
import { neutralColors } from '@/widgets/families/shared/neutralColors';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A Symbol: a small picture as a data URL. */
const SYMBOL = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>')}`;

/**
 * Five entries with Symbol and Unterzeile, the third a Restdauer with Gesamtdauer and Warnschwelle (the
 * Start-Anordnung's content); without an Inhaltsabstand, the box is what the plan reads.
 */
const FIVE: Record<string, unknown> = {
    eintragAnzahl: 5,
    inhaltsabstand: 0,
    ...Object.fromEntries(
        [1, 2, 3, 4, 5].flatMap(entry => [
            [`bezeichnung${entry}`, `Eintrag ${entry}`],
            [`datenpunkt${entry}`, `p.${entry}`],
            [`form${entry}`, 'timestamp'],
            [`symbol${entry}`, SYMBOL],
        ]),
    ),
    deutung3: 'restdauer',
    einheit3: 'min',
    gesamtdauer3: 'p.total',
    warnschwelle3: 10,
    warnschwelleEinheit3: 'min',
};

/** What the five entries report: ahead, ahead, a Restdauer of 30 of 60 min, behind, ahead in days. */
const VALUES = {
    ...reportedState('p.1', { val: PRUEFMOMENT + 42 * MINUTE }),
    ...reportedState('p.2', { val: PRUEFMOMENT + 3 * HOUR }),
    ...reportedState('p.3', { val: 30 }),
    ...reportedState('p.total', { val: 60 }),
    ...reportedState('p.4', { val: PRUEFMOMENT - 2 * DAY }),
    ...reportedState('p.5', { val: PRUEFMOMENT + 9 * DAY }),
};

/** A Liste of one column, a Raster of two, the canvas strip and the tile. */
const LISTE = { width: 272, height: 300 };
const RASTER = { width: 436, height: 240 };

/** Mounts the five entries in a box. */
const mountFive = (box: DateTimeScene['box'], scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> =>
    mountPoints({ data: FIVE, values: VALUES, box, textWidths: NARROW_POINTS_WIDTHS, ...scene });

/** The largest font size in an element: a value's digits, whatever stands around them. */
const largestFont = (element: Element): string =>
    `${Math.max(...[element, ...element.querySelectorAll('*')].map(part => parseFloat(getComputedStyle(part).fontSize) || 0))}px`;

/** The stage and the grid, and every part of each row that has a size of its own, by entry. */
function sizesOf(container: HTMLElement): { grid: string[]; rows: Record<string, string[]> } {
    const stage = container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
    const grid = container.querySelector<HTMLElement>('[data-datetime-points]');
    const { gridTemplateColumns, gridAutoRows } = grid ? getComputedStyle(grid) : ({} as CSSStyleDeclaration);
    const rows = Object.fromEntries(
        [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => {
            const part = (name: string): HTMLElement | null =>
                row.querySelector<HTMLElement>(`[data-datetime-${name}]`);
            const name = part('name');
            const value = part('value');
            const subline = part('subline');
            const symbol = row.querySelector<HTMLElement>('[data-datetime-symbol-room]');
            const progress = part('progress');
            return [
                row.getAttribute('data-datetime-entry'),
                [
                    `name ${name ? `${getComputedStyle(name).fontSize} ${getComputedStyle(name).lineHeight}` : 'none'}`,
                    `value ${value ? largestFont(value) : 'none'}`,
                    `subline ${subline ? largestFont(subline) : 'none'}`,
                    `symbol ${symbol ? `${getComputedStyle(symbol).width} ${getComputedStyle(symbol).height}` : 'none'}`,
                    `progress ${progress ? getComputedStyle(progress).height : 'none'}`,
                ],
            ];
        }),
    );
    return {
        grid: [`${stage}`, `${grid?.getAttribute('data-datetime-form')} ${gridTemplateColumns} ${gridAutoRows}`],
        rows,
    };
}

/** The Haarlinien between the fields: across and down, with their thickness and colour. */
const hairlinesOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-hairline]')].map(line => {
        const { height, width, backgroundColor } = getComputedStyle(line);
        const across = line.getAttribute('data-datetime-hairline') === 'across';
        return `${line.getAttribute('data-datetime-hairline')} ${across ? height : width} ${backgroundColor}`;
    });

describe('the Haarlinie between the fields', () => {
    const hairline = neutralColors(Theme('light')).hairline;

    it('stands between the rows of a Liste, 1 px in the Neutralstufe', async () => {
        const { container } = await mountFive(LISTE);

        expect(sizesOf(container).grid[1]).toMatch(/^liste /);
        expect(hairlinesOf(container)).toEqual(Array(4).fill(`across 1px ${hairline}`));
    });

    it('stands between the rows and the columns of a Raster', async () => {
        const { container } = await mountFive(RASTER);

        expect(sizesOf(container).grid[1]).toMatch(/^raster /);
        expect(hairlinesOf(container).sort()).toEqual(
            [...Array(3).fill(`across 1px ${hairline}`), ...Array(2).fill(`down 1px ${hairline}`)].sort(),
        );
    });

    it('is not there around the Ruhetext', async () => {
        const { container } = await mountFive(LISTE, { data: { ...FIVE, eintragAnzahl: 0 } });

        expect(container.querySelector('[data-datetime-rest]')).not.toBeNull();
        expect(hairlinesOf(container)).toEqual([]);
    });
});

/** Whether the sizes stay: the stage and the grid, every row as large as the same entry was, its parts too. */
function expectSameSizes(now: ReturnType<typeof sizesOf>, before: ReturnType<typeof sizesOf>): void {
    expect(now.grid).toEqual(before.grid);
    const [anyRow] = Object.values(before.rows);
    for (const [entry, parts] of Object.entries(now.rows)) {
        // An entry that moved up in place of a hidden one stands as large as the row it replaces.
        const same = before.rows[entry];
        expect([entry, ...parts.slice(0, 4)]).toEqual([entry, ...(same ?? anyRow).slice(0, 4)]);
        if (same) {
            expect([entry, parts[4]]).toEqual([entry, same[4]]);
        }
    }
}

describe.each([
    ['a Liste', LISTE],
    ['a Raster', RASTER],
    ['the canvas strip', { width: 436, height: 96 }],
    ['the tile', { width: 110, height: 110 }],
])('the Zeitpunkte in %s', (_box, box) => {
    it.each<[string, DateTimeScene, number?]>([
        ['while every state loads', { values: {} }],
        ['once every state is missing', { values: {} }, 5000],
        [
            'with entries that report nothing, do not read, have no data point or ran out without a moment',
            {
                data: { ...FIVE, datenpunkt5: '' },
                values: {
                    ...VALUES,
                    ...reportedState('p.1', { val: null }),
                    ...reportedState('p.2', { val: 'bald' }),
                    ...reportedState('p.3', { val: 0, lc: undefined }),
                },
            },
        ],
        ['with the Warnschwelle reached', { values: { ...VALUES, ...reportedState('p.3', { val: 5 }) } }],
        ['with an entry over that shows only its word', { data: { ...FIVE, nachAblauf4: 'fertig' } }],
        ['with an entry over that hides', { data: { ...FIVE, nachAblauf4: 'ausblenden' } }],
        ['with a far moment: „999+“', { values: { ...VALUES, ...reportedState('p.5', { val: 1000 }) } }],
        [
            'with the Ruhetext of entries all hidden',
            {
                data: {
                    ...FIVE,
                    ...Object.fromEntries([1, 2, 3, 4, 5].map(entry => [`nachAblauf${entry}`, 'ausblenden'])),
                },
                values: Object.fromEntries(
                    ['p.1', 'p.2', 'p.3', 'p.4', 'p.5'].flatMap(id => Object.entries(reportedState(id, { val: null }))),
                ),
            },
        ],
    ])('keeps its sizes, stage and layout %s', async (_case, scene, after = 0) => {
        const widget = await mountFive(box);
        const before = sizesOf(widget.container);

        await widget.update(scene);
        pass(after);
        expectSameSizes(sizesOf(widget.container), before);
    });

    it('stands its Ruhetext without entries in the place and the size of one entry’s name', async () => {
        const one = await mountFive(box, { data: { ...FIVE, eintragAnzahl: 1 } });
        const none = await mountFive(box, { data: { ...FIVE, eintragAnzahl: 0 } });
        const rest = none.container.querySelector<HTMLElement>('[data-datetime-rest]')!;
        const [name] = Object.values(sizesOf(one.container).rows)[0];

        expect(sizesOf(none.container).grid).toEqual(sizesOf(one.container).grid);
        // Where the tile has no room for the name, the Ruhetext keeps the least size of one: 11 px.
        expect(`name ${getComputedStyle(rest).fontSize} ${getComputedStyle(rest).lineHeight}`).toBe(
            name === 'name none' ? 'name 11px 1.3' : name,
        );
    });
});

describe('the Warnkapsel at a large value', () => {
    it('grows with the value: 0.4 em and 0.15 em of padding, a triangle of 0.7 em', async () => {
        const { container } = await mountFive(
            { width: 1280, height: 800 },
            {
                data: { ...FIVE, eintragAnzahl: 1, deutung1: 'restdauer', einheit1: 'min', warnschwelle1: 10 },
                values: reportedState('p.1', { val: 5 }),
            },
        );
        const capsule = container.querySelector<HTMLElement>('[data-datetime-warning]')!;
        const sign = container.querySelector<HTMLElement>('[data-datetime-warning-sign]')!;
        const font = parseFloat(largestFont(container.querySelector('[data-datetime-value]')!));
        const { paddingLeft, paddingTop } = getComputedStyle(capsule);

        expect(font).toBeGreaterThan(100);
        expect(parseFloat(paddingLeft)).toBeCloseTo(0.4 * font);
        expect(parseFloat(paddingTop)).toBeCloseTo(0.15 * font);
        expect(parseFloat(getComputedStyle(sign).width)).toBeCloseTo(0.7 * font);
    });
});
