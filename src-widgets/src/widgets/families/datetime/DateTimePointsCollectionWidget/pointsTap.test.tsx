/**
 * A tap on the Zeitpunkte opens all there is to see, rendered from raw data: only while they show less of their
 * Zählliste than is set up — fewer places than entries, the Unterzeile, the Fortschritt, the name on the tile — in
 * every stage and layout (ADR-0122). Their tile has no head row: the first entry that shows stands on it.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointsTap.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { mountPoints } from '@/testing/pointsScene';
import { NARROW_POINTS_WIDTHS } from '@/testing/pointsTextWidths';
import { reportedState } from '@/testing/reportedState';
import { miniDialogAreaOf } from '@/widgets/families/shared/startArrangement';
import { POINTS_START } from './pointsPlan';

/** The area of the Mini-Dialog: that of its own size. */
const START_AREA = miniDialogAreaOf(POINTS_START.dialogSize);
let dialogBox = START_AREA;
installDialogBoxObserver({ box: () => dialogBox });

beforeEach(() => {
    setDeviceClock();
    dialogBox = START_AREA;
});

const MINUTE = 60_000;

/** A Symbol: a small picture as a data URL. */
const SYMBOL = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>')}`;

/** Entries 1…n, each a timestamp on its own state with a Symbol. */
const entries = (count: number): Record<string, unknown> => ({
    eintragAnzahl: count,
    ...Object.fromEntries(
        Array.from({ length: count }, (_entry, index) => index + 1).flatMap(entry => [
            [`bezeichnung${entry}`, `Eintrag ${entry}`],
            [`datenpunkt${entry}`, `p.${entry}`],
            [`form${entry}`, 'timestamp'],
            [`symbol${entry}`, SYMBOL],
        ]),
    ),
});

/** The Start-Anordnung's content: five entries, the third a Restdauer with Gesamtdauer and Warnschwelle. */
const FIVE: Record<string, unknown> = {
    ...entries(5),
    deutung3: 'restdauer',
    einheit3: 'min',
    gesamtdauer3: 'p.total',
    warnschwelle3: 10,
    warnschwelleEinheit3: 'min',
};

/** Without an Inhaltsabstand: the box is what the plan reads, the tile's too. */
const BARE = { inhaltsabstand: 0 };

/** Every entry ahead of now; the Restdauer at 30 of 60 min. */
const VALUES = {
    ...Object.fromEntries(
        [1, 2, 4, 5].flatMap(entry =>
            Object.entries(reportedState(`p.${entry}`, { val: PRUEFMOMENT + entry * 7 * MINUTE })),
        ),
    ),
    ...reportedState('p.3', { val: 30 }),
    ...reportedState('p.total', { val: 60 }),
};

/** Entry 1 is over and hides. */
const FIRST_HIDDEN = { nachAblauf1: 'ausblenden' };
const FIRST_OVER = { ...VALUES, ...reportedState('p.1', { val: PRUEFMOMENT - 5 * MINUTE }) };

const mount = (
    data: Record<string, unknown>,
    box: DateTimeScene['box'],
    scene: DateTimeScene = {},
): Promise<MountedDateTimeWidget> =>
    mountPoints({ data, values: VALUES, box, textWidths: NARROW_POINTS_WIDTHS, ...scene });

const tapOn = (container: HTMLElement): HTMLButtonElement | null => container.querySelector('button');
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');
const stageOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage;
const entriesIn = (container: ParentNode): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => row.dataset.datetimeEntry!);

describe('a tap on the Zeitpunkte', () => {
    it.each<[string, Record<string, unknown>, DateTimeScene['box'], string]>([
        ['in a Liste with room for everything', { ...FIVE, ...BARE }, { width: 640, height: 900 }, 'voll'],
        [
            'with all entries in their places, one of them hidden',
            { ...entries(2), ...BARE, unterzeileZeigen: false, ...FIRST_HIDDEN },
            { width: 640, height: 400 },
            'voll',
        ],
        [
            'with one entry in its Kernzeile, nothing else set up',
            { ...entries(1), ...BARE, unterzeileZeigen: false, ansicht: 'einfach' },
            { width: 640, height: 400 },
            'einfach',
        ],
        ['without entries, in a large box', { eintragAnzahl: 0, ...BARE }, { width: 640, height: 400 }, 'voll'],
        ['without entries, in the tile', { eintragAnzahl: 0, ...BARE }, { width: 40, height: 30 }, 'mini'],
    ])('opens nothing %s', async (_case, data, box, stage) => {
        const { container } = await mount(data, box, { values: FIRST_OVER });

        expect(stageOf(container)).toBe(stage);
        expect(container.querySelector('button, [tabindex]')).toBeNull();
    });

    it.each<[string, Record<string, unknown>, DateTimeScene['box'], string]>([
        ['with entries gone from the end', { ...FIVE, ...BARE }, { width: 272, height: 150 }, 'einfach'],
        ['in the canvas strip', { ...FIVE, ...BARE }, { width: 436, height: 96 }, 'einfach'],
        [
            'in `ansicht` `einfach`, however large the box',
            { ...FIVE, ...BARE, ansicht: 'einfach' },
            { width: 1280, height: 800 },
            'einfach',
        ],
        ['in the tile', { ...FIVE, ...BARE }, { width: 110, height: 110 }, 'mini'],
        [
            'in the tile of one entry, whose name has no room there',
            { ...entries(1), ...BARE, unterzeileZeigen: false },
            { width: 40, height: 30 },
            'mini',
        ],
    ])('opens the rest %s', async (_case, data, box, stage) => {
        const { container } = await mount(data, box);

        expect(stageOf(container)).toBe(stage);
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_zeitpunkte_oeffnen');
        // No description: the rows are read anyway.
        expect(tapOn(container)?.hasAttribute('aria-describedby')).toBe(false);
    });
});

it.each<[string, Record<string, unknown>]>([
    ['as it is placed', {}],
    ['with the content of the Start-Anordnung', FIVE],
])('a Zeitpunkte widget in its start size has nothing to tap, %s', async (_case, data) => {
    const { width, height } = POINTS_START.size;
    const { container } = await mountPoints({
        data,
        values: VALUES,
        lang: 'en',
        box: { width: width - 24, height: height - 64 },
    });

    expect(container.querySelector('button, [tabindex]')).toBeNull();
});

describe('the tile of the Zeitpunkte', () => {
    it('has no head row: the first entry that shows stands on it, its name above its value', async () => {
        const { container } = await mount(
            { ...FIVE, ...FIRST_HIDDEN },
            { width: 110, height: 110 },
            { values: FIRST_OVER },
        );
        const tile = container.querySelector('[data-widget-family-tile]') as HTMLElement;
        const grid = tile.firstElementChild as HTMLElement;

        expect(grid.hasAttribute('data-datetime-points')).toBe(true);
        expect(grid.getAttribute('data-datetime-form')).toBe('raster');
        expect(entriesIn(tile)).toEqual(['2']);
        // No Unterzeile, no Fortschritt, no Symbol on the tile.
        expect(
            tile.querySelector('[data-datetime-subline], [data-datetime-progress], [data-datetime-symbol-room]'),
        ).toBeNull();
    });

    // With the standard Inhaltsabstand the tile keeps half of it: a band where the name stands on the tile alone.
    it('shows the open symbol beside the name while it opens the rest', async () => {
        const { container } = await mount(entries(5), { width: 140, height: 50 });
        const name = container.querySelector('[data-widget-family-tile] [data-datetime-name]') as HTMLElement;

        expect(stageOf(container)).toBe('mini');
        expect(name.textContent).toBe('Eintrag 1');
        expect(name.nextElementSibling?.hasAttribute('data-datetime-open')).toBe(true);
        expect(tapOn(container)).not.toBeNull();
    });

    it('shows its name and nothing to tap where it leaves out nothing', async () => {
        const { container } = await mount({ ...entries(1), unterzeileZeigen: false }, { width: 140, height: 50 });

        expect(stageOf(container)).toBe('mini');
        expect(container.querySelector('[data-datetime-name]')?.textContent).toBe('Eintrag 1');
        expect(container.querySelector('[data-datetime-open], button, [tabindex]')).toBeNull();
    });

    it('drops its name with the open symbol where the name has no room, keeps the value and opens the rest', async () => {
        const { container } = await mount({ ...entries(1), unterzeileZeigen: false }, { width: 110, height: 110 });

        expect(stageOf(container)).toBe('mini');
        expect(container.querySelector('[data-datetime-name], [data-datetime-open]')).toBeNull();
        expect(container.querySelector('[data-datetime-value]')).not.toBeNull();
        expect(tapOn(container)).not.toBeNull();
    });

    it('keeps the Warnkapsel of its entry', async () => {
        const { container } = await mount(
            { ...FIVE, deutung1: 'restdauer', einheit1: 'min', warnschwelle1: 10 },
            { width: 110, height: 110 },
            { values: { ...VALUES, ...reportedState('p.1', { val: 5 }) } },
        );

        expect(stageOf(container)).toBe('mini');
        expect(container.querySelector('[data-widget-family-tile] [data-datetime-warning]')).not.toBeNull();
    });

    it('stands its Ruhetext where every entry hides, and still opens the rest', async () => {
        const hidden = Object.fromEntries([1, 2, 3, 4, 5].map(entry => [`nachAblauf${entry}`, 'ausblenden']));
        const none = Object.fromEntries(
            ['p.1', 'p.2', 'p.3', 'p.4', 'p.5'].flatMap(id => Object.entries(reportedState(id, { val: null }))),
        );
        const { container } = await mount({ ...FIVE, ...hidden }, { width: 110, height: 110 }, { values: none });

        expect(container.querySelector('[data-widget-family-tile] [data-datetime-rest]')?.textContent).toBe(
            'datetime_zurzeit_nichts',
        );
        expect(tapOn(container)).not.toBeNull();
        act(() => tapOn(container)?.click());
        expect(dialog()?.querySelector('[data-datetime-rest]')?.textContent).toBe('datetime_zurzeit_nichts');
    });
});

describe('the dialog of the Zeitpunkte', () => {
    /** Opens it from a tile. */
    const openOn = async (area: typeof dialogBox, data: Record<string, unknown>): Promise<HTMLElement> => {
        dialogBox = area;
        const { container } = await mountPoints({
            data,
            values: VALUES,
            box: { width: 110, height: 110 },
            lang: 'en',
        });
        act(() => tapOn(container)?.click());
        return dialog() as HTMLElement;
    };

    it('shows the Start-Anordnung in its own size: a Liste of one column, Voll, every part', async () => {
        const opened = await openOn(START_AREA, FIVE);

        expect(stageOf(opened)).toBe('voll');
        expect(opened.querySelector('[data-datetime-points]')?.getAttribute('data-datetime-form')).toBe('liste');
        expect(entriesIn(opened)).toEqual(['1', '2', '3', '4', '5']);
        expect(opened.querySelectorAll('[data-datetime-symbol]')).toHaveLength(5);
        expect(opened.querySelectorAll('[data-datetime-subline]')).toHaveLength(5);
        expect(opened.querySelectorAll('[data-datetime-progress]')).toHaveLength(1);
        expect(opened.querySelector('[data-widget-family-scroll]')).toBeNull();
        // Nothing further to open: only its close button.
        expect(opened.querySelectorAll('button')).toHaveLength(1);
        expect(opened.querySelector('[data-datetime-open]')).toBeNull();
    });

    it('shows everything that is set up, also in `ansicht` `einfach`, and scrolls where its area does not hold it', async () => {
        const opened = await openOn({ width: 264, height: 160 }, { ...FIVE, ansicht: 'einfach' });

        expect(entriesIn(opened)).toEqual(['1', '2', '3', '4', '5']);
        expect(opened.querySelectorAll('[data-datetime-subline]')).toHaveLength(5);
        expect(opened.querySelectorAll('[data-datetime-progress]')).toHaveLength(1);
        expect(opened.querySelector('[data-widget-family-scroll]')).not.toBeNull();
    });
});
