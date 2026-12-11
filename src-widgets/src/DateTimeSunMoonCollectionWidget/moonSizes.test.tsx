/**
 * The Darstellung Mond in every size, rendered from raw data: with little room the Kennzeilen go first — the later of
 * the next phases, then both, moonrise and moonset, the light — and the Mondbild only grows smaller; the panel says
 * what is left out and why (its size, its Ansicht, a long own pattern). The tile shows the picture with the phase
 * name, and a tap opens the Mini-Dialog with everything, only while something is left out (ADR-0122).
 *
 * @module DateTimeSunMoonCollectionWidget/moonSizes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { mountSunMoon } from '../lib/testing/sunMoonScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { panelNote } from '../lib/testing/panelNote';
import { miniDialogAreaOf } from '../lib/widgetFamily/startArrangement';
import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';
import { MOON_START } from './moonPlan';

installDialogBoxObserver({ box: () => miniDialogAreaOf(MOON_START.dialogSize) });

beforeEach(() => setDeviceClock());

/** Without an Inhaltsabstand: the box is what the plan reads, the tile's too. */
const BARE = { inhaltsabstand: 0 };

const count = (root: ParentNode, part: string): number => root.querySelectorAll(`[data-datetime-moon-${part}]`).length;
const stageOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage;
const arrangementOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-datetime-arrangement]')?.dataset.datetimeArrangement;
const pictureOf = (container: ParentNode): number =>
    Number.parseFloat(getComputedStyle(container.querySelector('[data-datetime-moon-view]')!).width);

/** What each size shows: stage, arrangement, phase name, light, times, next phases. */
const SIZES: [string, DateTimeScene['box'], string, string, number, number, number, number][] = [
    ['everything, lines beside the picture', { width: 520, height: 160 }, 'voll', 'breit', 1, 1, 1, 2],
    ['everything, lines below the picture', { width: 320, height: 320 }, 'voll', 'hoch', 1, 1, 1, 2],
    ['the earlier of the next phases', { width: 300, height: 245 }, 'voll', 'hoch', 1, 1, 1, 1],
    ['no next phase', { width: 300, height: 230 }, 'einfach', 'hoch', 1, 1, 1, 0],
    ['the phase name alone', { width: 300, height: 200 }, 'einfach', 'hoch', 1, 0, 0, 0],
    ['the tile with the phase name', { width: 200, height: 100 }, 'mini', 'kachel', 1, 0, 0, 0],
    ['the tile with the picture alone', { width: 90, height: 60 }, 'mini', 'kachel', 0, 0, 0, 0],
];

describe.each(SIZES)('in a box for %s', (_case, box, stage, arrangement, name, light, times, phases) => {
    it('shows the picture and what has room', async () => {
        const { container } = await mountSunMoon({ data: BARE, box });

        expect([stageOf(container), arrangementOf(container)]).toEqual([stage, arrangement]);
        expect(container.querySelector('[data-datetime-moon-view]')).not.toBeNull();
        expect([count(container, 'name'), count(container, 'light'), count(container, 'times')]).toEqual([
            name,
            light,
            times,
        ]);
        expect(count(container, 'phase')).toBe(phases);
    });
});

it('lets the picture grow smaller only once the lines are gone', async () => {
    const { container, update } = await mountSunMoon({ data: BARE, box: { width: 300, height: 200 } });
    const withName = pictureOf(container);

    await update({ box: { width: 200, height: 100 } });
    expect(pictureOf(container)).toBeLessThan(withName);
    expect(count(container, 'name')).toBe(1);
});

describe('the note on what is left out', () => {
    const PHASES = 'datetime_platz_phasen';
    const ALL_LINES = `datetime_mond_beleuchtung_alter, datetime_mondzeiten, ${PHASES}(2|2)`;

    it.each<[string, DateTimeScene, string]>([
        [
            'names the later phase in Voll',
            { box: { width: 300, height: 245 } },
            `datetime_platz_groesse(${PHASES}(1|2))`,
        ],
        [
            'names every line but the phase name',
            { box: { width: 300, height: 200 } },
            `datetime_platz_groesse(${ALL_LINES})`,
        ],
        ['names them in the tile', { box: { width: 200, height: 100 } }, `datetime_platz_groesse(${ALL_LINES})`],
        [
            'names the phase name too where the tile has no room for it',
            { box: { width: 90, height: 60 } },
            `datetime_platz_groesse(datetime_mondphase, ${ALL_LINES})`,
        ],
        [
            'names the next phases by the Ansicht',
            { data: { ansicht: 'einfach' }, box: { width: 520, height: 520 } },
            `datetime_platz_ansicht(widget_family_ansicht_einfach|${PHASES}(2|2))`,
        ],
        [
            'names the next phases by a long own pattern',
            {
                data: { datumsformat: 'muster', datumsmuster: '[Der nächste ist am] dddd, D. MMMM YYYY' },
                box: { width: 300, height: 300 },
                textWidths: { phaseDate: 40 },
            },
            `datetime_platz_muster(${PHASES}(2|2))`,
        ],
    ])('%s', async (_case, scene, text) => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        await mountSunMoon({ ...scene, data: { ...BARE, ...scene.data }, editMode: true });

        expect(note()).toBe(text);
    });

    it('says nothing where everything stands', async () => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        await mountSunMoon({ data: BARE, box: { width: 520, height: 520 }, editMode: true });

        expect(note()).toBeUndefined();
    });
});

describe('the tap', () => {
    const tapOn = (container: HTMLElement): HTMLButtonElement | null => container.querySelector('button');
    const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');

    it('opens the Mini-Dialog with everything from the tile', async () => {
        const { container } = await mountSunMoon({ data: BARE, box: { width: 200, height: 100 } });
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_sonne_mond_oeffnen');

        act(() => tapOn(container)?.click());
        const opened = dialog()!;
        expect(opened).not.toBeNull();
        expect([count(opened, 'name'), count(opened, 'light'), count(opened, 'times'), count(opened, 'phase')]).toEqual(
            [1, 1, 1, 2],
        );
    });

    it('opens it from Einfach as well, where the lines have no room', async () => {
        const { container } = await mountSunMoon({ data: BARE, box: { width: 300, height: 200 } });

        expect(tapOn(container)).not.toBeNull();
    });

    it('has nothing to tap where everything stands', async () => {
        const { container } = await mountSunMoon({ data: BARE, box: { width: 520, height: 520 } });

        expect(tapOn(container)).toBeNull();
    });
});
