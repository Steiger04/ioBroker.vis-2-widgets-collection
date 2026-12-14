/**
 * A tap on the Weltzeit opens all there is to see, rendered from raw data: only while it shows less of its Zählliste
 * than is set up — fewer places than Orte, the Unterzeile, the Tagesleiste, the name on the tile — in every stage and
 * layout (ADR-0122). Its tile has no head row: the first Ort stands on it.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockTap.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { NARROW_WORLD_CLOCK_WIDTHS } from '@/testing/worldClockTextWidths';
import { mountWorldClock } from '@/testing/worldClockScene';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import { WORLD_CLOCK_START } from './worldClockPlan';

/** The area of the Mini-Dialog: that of its own size. */
const START_AREA = miniDialogAreaOf(WORLD_CLOCK_START.dialogSize);
let dialogBox = START_AREA;
installDialogBoxObserver({ box: () => dialogBox });

beforeEach(() => {
    setDeviceClock();
    dialogBox = START_AREA;
});

/** Four Orte: the own time, Tokio, New York, Kathmandu. */
const FOUR = {
    ortAnzahl: 4,
    bezeichnung1: 'Hier',
    zeitzone2: 'Asia/Tokyo',
    zeitzone3: 'America/New_York',
    zeitzone4: 'Asia/Kathmandu',
};

/** Without an Inhaltsabstand: the box is what the plan reads, the tile's too. */
const BARE = { inhaltsabstand: 0 };

/** Nothing beside name and time. */
const CORE = { tagesleisteZeigen: false, unterzeileZeigen: false };

const mount = (data: Record<string, unknown>, box: DateTimeScene['box']): Promise<MountedDateTimeWidget> =>
    mountWorldClock({ data, box, textWidths: NARROW_WORLD_CLOCK_WIDTHS });

const tapOn = (container: HTMLElement): HTMLButtonElement | null => container.querySelector('button');
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');
const stageOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage;
const placesIn = (container: ParentNode): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].map(line => line.dataset.datetimePlace!);

describe('a tap on the Weltzeit', () => {
    it.each<[string, Record<string, unknown>, DateTimeScene['box'], string]>([
        ['in a Liste with room for everything', { ...FOUR, ...BARE }, { width: 640, height: 700 }, 'voll'],
        [
            'with every Ort in its Kernzeile, nothing else set up',
            { ...FOUR, ...BARE, ...CORE, ansicht: 'einfach' },
            { width: 640, height: 700 },
            'einfach',
        ],
        ['without Orte, in a large box', { ortAnzahl: 0, ...BARE }, { width: 640, height: 400 }, 'voll'],
        ['without Orte, in the tile', { ortAnzahl: 0, ...BARE }, { width: 40, height: 30 }, 'mini'],
    ])('opens nothing %s', async (_case, data, box, stage) => {
        const { container } = await mount(data, box);

        expect(stageOf(container)).toBe(stage);
        expect(container.querySelector('button, [tabindex]')).toBeNull();
    });

    it.each<[string, Record<string, unknown>, DateTimeScene['box'], string]>([
        ['in the canvas strip, without the Tagesleiste', { ...FOUR, ...BARE }, { width: 436, height: 96 }, 'einfach'],
        ['with Orte gone from the end', { ...FOUR, ...BARE, ...CORE }, { width: 90, height: 60 }, 'einfach'],
        [
            'in `ansicht` `einfach`, however large the box',
            { ...FOUR, ...BARE, ansicht: 'einfach' },
            { width: 1280, height: 800 },
            'einfach',
        ],
        ['in the tile', { ...FOUR, ...BARE }, { width: 40, height: 30 }, 'mini'],
        [
            'in the tile of one Ort, whose name has no room there',
            { ortAnzahl: 1, ...BARE, ...CORE },
            { width: 40, height: 30 },
            'mini',
        ],
    ])('opens the rest %s', async (_case, data, box, stage) => {
        const { container } = await mount(data, box);

        expect(stageOf(container)).toBe(stage);
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_weltzeit_oeffnen');
        expect(tapOn(container)?.hasAttribute('aria-describedby')).toBe(false);
    });
});

it.each<[string, Record<string, unknown>]>([
    ['as it is placed', {}],
    ['with the content of the Start-Anordnung', FOUR],
])('a Weltzeit in its start size has nothing to tap, %s', async (_case, data) => {
    const { width, height } = WORLD_CLOCK_START.size;
    const { container } = await mountWorldClock({ data, lang: 'en', box: { width: width - 24, height: height - 64 } });

    expect(container.querySelector('button, [tabindex]')).toBeNull();
});

describe('the tile of the Weltzeit', () => {
    it('has no head row: the first Ort stands on it, without Unterzeile and Tagesleiste', async () => {
        const { container } = await mount({ ...FOUR, ...BARE }, { width: 40, height: 30 });
        const tile = container.querySelector('[data-widget-family-tile]') as HTMLElement;
        const grid = tile.firstElementChild as HTMLElement;

        expect(grid.hasAttribute('data-datetime-places')).toBe(true);
        expect(grid.getAttribute('data-datetime-form')).toBe('raster');
        expect(placesIn(tile)).toEqual(['1']);
        expect(tile.querySelector('[data-datetime-clock]')).not.toBeNull();
        expect(tile.querySelector('[data-datetime-subline], [data-datetime-now]')).toBeNull();
    });

    // With the standard Inhaltsabstand the tile keeps half of it: a band where the name stands on the tile alone.
    it('shows the open symbol beside the name while it opens the rest, where it has room', async () => {
        const { container } = await mount(FOUR, { width: 80, height: 50 });
        const name = container.querySelector('[data-widget-family-tile] [data-datetime-place-name]') as HTMLElement;

        expect(stageOf(container)).toBe('mini');
        expect(name.textContent).toBe('Hier');
        expect(name.nextElementSibling?.hasAttribute('data-datetime-open')).toBe(true);
        expect(tapOn(container)).not.toBeNull();
    });

    it('keeps its name without the open symbol where only the name has room, and still opens', async () => {
        const { container } = await mount(FOUR, { width: 60, height: 50 });

        expect(container.querySelector('[data-datetime-place-name]')?.textContent).toBe('Hier');
        expect(container.querySelector('[data-datetime-open]')).toBeNull();
        expect(tapOn(container)).not.toBeNull();
    });

    it('shows its name and nothing to tap where it leaves out nothing; drops the name where it has no room, and opens', async () => {
        const { container, update } = await mount({ ...FOUR, ...CORE, ortAnzahl: 1 }, { width: 60, height: 50 });
        expect(stageOf(container)).toBe('mini');
        expect(container.querySelector('[data-datetime-place-name]')?.textContent).toBe('Hier');
        expect(container.querySelector('[data-datetime-open], button, [tabindex]')).toBeNull();

        await update({ box: { width: 60, height: 40 } });
        expect(container.querySelector('[data-datetime-place-name]')).toBeNull();
        expect(container.querySelector('[data-datetime-clock]')).not.toBeNull();
        expect(tapOn(container)).not.toBeNull();
    });

    it('stands its Ruhetext without Orte', async () => {
        const { container } = await mount({ ortAnzahl: 0, ...BARE }, { width: 40, height: 30 });

        expect(container.querySelector('[data-widget-family-tile] [data-datetime-quiet]')?.textContent).toBe(
            'datetime_keine_orte',
        );
    });
});

describe('the dialog of the Weltzeit', () => {
    /** Opens it from a tile. */
    const openOn = async (area: typeof dialogBox, data: Record<string, unknown>): Promise<HTMLElement> => {
        dialogBox = area;
        const { container } = await mountWorldClock({ data, box: { width: 40, height: 30 }, lang: 'en' });
        act(() => tapOn(container)?.click());
        return dialog() as HTMLElement;
    };

    it('shows the Start-Anordnung in its own size: a Liste of one column, Voll, every part', async () => {
        const opened = await openOn(START_AREA, FOUR);

        expect(stageOf(opened)).toBe('voll');
        expect(opened.querySelector('[data-datetime-places]')?.getAttribute('data-datetime-form')).toBe('liste');
        expect(placesIn(opened)).toEqual(['1', '2', '3', '4']);
        expect(opened.querySelectorAll('[data-datetime-subline]')).toHaveLength(4);
        expect(opened.querySelectorAll('[data-datetime-now]')).toHaveLength(4);
        expect(opened.querySelector('[data-widget-family-scroll]')).toBeNull();
        expect(opened.querySelectorAll('button')).toHaveLength(1);
        expect(opened.querySelector('[data-datetime-open]')).toBeNull();
    });

    it('shows everything that is set up, also in `ansicht` `einfach`, and scrolls where its area does not hold it', async () => {
        const opened = await openOn({ width: 264, height: 160 }, { ...FOUR, ortAnzahl: 6, ansicht: 'einfach' });

        expect(placesIn(opened)).toEqual(['1', '2', '3', '4', '5', '6']);
        expect(opened.querySelectorAll('[data-datetime-now]')).toHaveLength(6);
        expect(opened.querySelector('[data-widget-family-scroll]')).not.toBeNull();
    });
});
