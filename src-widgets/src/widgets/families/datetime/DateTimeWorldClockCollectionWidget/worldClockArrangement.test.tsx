/**
 * How the Weltzeit lays out its lines in its box and how large it draws them, rendered from raw data: it hangs on its
 * box, its settings and its font, never on the time it is (ADR-0122).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockArrangement.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { NARROW_WORLD_CLOCK_WIDTHS } from '@/testing/worldClockTextWidths';
import { mountWorldClock } from '@/testing/worldClockScene';
import { neutralColors } from '@/widgets/families/shared/neutralColors';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** Four Orte: the own time, Tokio, New York, Kathmandu; without an Inhaltsabstand, the box is what the plan reads. */
const FOUR = {
    ortAnzahl: 4,
    zeitzone2: 'Asia/Tokyo',
    zeitzone3: 'America/New_York',
    zeitzone4: 'Asia/Kathmandu',
    inhaltsabstand: 0,
};

/** A Liste of one column, and a Raster of two. */
const LISTE = { width: 200, height: 300 };
const RASTER = { width: 240, height: 400 };

/** Mounts four Orte in a box. */
const mountFour = (box: DateTimeScene['box'], scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> =>
    mountWorldClock({ data: FOUR, box, textWidths: NARROW_WORLD_CLOCK_WIDTHS, ...scene });

/** The stage, the grid and every part of every line that has a size of its own, with the size. */
function sizesOf(container: HTMLElement): string[] {
    const stage = container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
    const grid = container.querySelector<HTMLElement>('[data-datetime-places]');
    const { gridTemplateColumns, gridAutoRows } = grid ? getComputedStyle(grid) : ({} as CSSStyleDeclaration);
    const lines = [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].flatMap(line =>
        ['place-name', 'subline', 'clock'].map(name => {
            const part = line.querySelector<HTMLElement>(`[data-datetime-${name}]`);
            if (!part) {
                return `${name} none`;
            }
            // The time's line: its digits, or the „–“ in their place.
            const sized = name === 'clock' ? (part.querySelector<HTMLElement>(':scope > span') ?? part) : part;
            const { fontSize, height, lineHeight } = getComputedStyle(sized);
            return [name, fontSize, height, lineHeight].join(' ');
        }),
    );
    const strips = [...container.querySelectorAll<HTMLElement>('[data-datetime-place] > :last-child')].map(
        strip => getComputedStyle(strip).height,
    );
    return [
        `${stage}`,
        `${grid?.getAttribute('data-datetime-form')} ${gridTemplateColumns} ${gridAutoRows}`,
        ...lines,
        ...strips,
    ];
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

    it('stands between the lines of a Liste, 1 px in the Neutralstufe', async () => {
        const { container } = await mountFour(LISTE);

        expect(container.querySelector('[data-datetime-places]')?.getAttribute('data-datetime-form')).toBe('liste');
        expect(hairlinesOf(container)).toEqual(Array(3).fill(`across 1px ${hairline}`));
    });

    it('stands between the rows and the columns of a Raster', async () => {
        const { container } = await mountFour(RASTER);

        expect(container.querySelector('[data-datetime-places]')?.getAttribute('data-datetime-form')).toBe('raster');
        expect(hairlinesOf(container).sort()).toEqual(
            [...Array(2).fill(`across 1px ${hairline}`), ...Array(2).fill(`down 1px ${hairline}`)].sort(),
        );
    });

    it('is not there around the Ruhetext', async () => {
        const { container } = await mountFour(LISTE, { data: { ...FOUR, ortAnzahl: 0 } });

        expect(hairlinesOf(container)).toEqual([]);
    });
});

describe.each([
    ['a Liste', LISTE],
    ['a Raster', RASTER],
    ['the canvas strip', { width: 436, height: 96 }],
    ['the tile', { width: 110, height: 110 }],
])('the Weltzeit in %s', (_box, box) => {
    it.each<[string, DateTimeScene, string]>([
        // The host puts an empty text where the binding has no value yet; then the own time is „–“.
        [
            'while the widget’s zone loads',
            { data: { ...FOUR, zeitzone: '' }, stored: { zeitzone: '{zeit-datum.zone}' } },
            'place 1',
        ],
        ['with an Ort whose zone is unknown', { data: { ...FOUR, zeitzone2: 'Mars/Olympus_Mons' } }, 'place 2'],
    ])('keeps its sizes, stage and layout %s', async (_case, scene, without) => {
        const { container, update } = await mountFour(box);
        const sizes = sizesOf(container);
        const clockOf = (entry: string): string | null | undefined =>
            container.querySelector(`[data-datetime-place="${entry.split(' ')[1]}"] [data-datetime-clock]`)
                ?.textContent;

        await update(scene);
        expect(sizesOf(container)).toEqual(sizes);
        pass(5000);
        expect(sizesOf(container)).toEqual(sizes);
        // The case is what it says: that line has no time.
        expect(clockOf(without)).toBe('–');
    });

    it('gives the empty Unterzeile of the own time the height of a full one', async () => {
        const { container } = await mountFour(box);
        const [own, tokio] = [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].map(line =>
            line.querySelector<HTMLElement>('[data-datetime-subline]'),
        );

        if (own && tokio) {
            expect([own.textContent, tokio.textContent]).toEqual(['', '+7 Std.']);
            expect(getComputedStyle(own).height).toBe(getComputedStyle(tokio).height);
        } else {
            expect([own, tokio]).toEqual([null, null]);
        }
    });

    it('stands its Ruhetext in the place and the size of one Ort’s name', async () => {
        const one = await mountFour(box, { data: { ...FOUR, ortAnzahl: 1 } });
        const none = await mountFour(box, { data: { ...FOUR, ortAnzahl: 0 } });
        const [stage, grid, name] = sizesOf(one.container);
        const quiet = none.container.querySelector<HTMLElement>('[data-datetime-quiet]')!;

        expect(sizesOf(none.container).slice(0, 2)).toEqual([stage, grid]);
        expect(`place-name ${getComputedStyle(quiet).fontSize}`).toBe(name.split(' ').slice(0, 2).join(' '));
    });
});
