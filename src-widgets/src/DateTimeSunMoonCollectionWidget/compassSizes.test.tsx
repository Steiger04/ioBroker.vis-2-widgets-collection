/**
 * The Darstellung Kompass in every size, rendered from raw data: with little room the Kennzeilen go from the back —
 * sunrise and sunset, the sides in the sun, the height and azimuth —, the diagram only grows smaller; the panel says
 * what is left out and why. The tile shows the diagram with where the sun stands, and a tap opens the Mini-Dialog with
 * everything, only while something is left out (ADR-0122).
 *
 * @module DateTimeSunMoonCollectionWidget/compassSizes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { panelNote } from '../lib/testing/panelNote';
import { mountSunMoon } from '../lib/testing/sunMoonScene';
import { miniDialogAreaOf } from '../lib/widgetFamily/startArrangement';
import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';
import { MOON_START } from './moonPlan';

installDialogBoxObserver({ box: () => miniDialogAreaOf(MOON_START.dialogSize) });

beforeEach(() => setDeviceClock());

/** The Kompass without an Inhaltsabstand: the box is what the plan reads. */
const COMPASS = { darstellung: 'kompass', inhaltsabstand: 0 };

const mount = (scene: DateTimeScene): ReturnType<typeof mountSunMoon> =>
    mountSunMoon({ ...scene, data: { ...COMPASS, ...scene.data } });

const count = (root: ParentNode, part: string): number =>
    root.querySelectorAll(`[data-datetime-compass-${part}]`).length;
const stageOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage;
const arrangementOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-datetime-arrangement]')?.dataset.datetimeArrangement;
const viewSize = (container: ParentNode): number =>
    Number.parseFloat(getComputedStyle(container.querySelector('[data-datetime-compass-view]')!).width);

/** What each size shows: stage, arrangement, where, position, sides, times. */
const SIZES: [string, DateTimeScene['box'], string, string, number, number, number, number][] = [
    ['everything beside the diagram', { width: 500, height: 200 }, 'voll', 'breit', 1, 1, 1, 1],
    ['everything below the diagram', { width: 280, height: 260 }, 'voll', 'hoch', 1, 1, 1, 1],
    ['no sunrise and sunset', { width: 280, height: 230 }, 'voll', 'hoch', 1, 1, 1, 0],
    ['where the sun stands, how high', { width: 280, height: 200 }, 'einfach', 'hoch', 1, 1, 0, 0],
    ['where the sun stands', { width: 280, height: 185 }, 'einfach', 'hoch', 1, 0, 0, 0],
    ['the tile with where the sun stands', { width: 200, height: 60 }, 'mini', 'kachel', 1, 0, 0, 0],
    ['the tile with the diagram alone', { width: 120, height: 60 }, 'mini', 'kachel', 0, 0, 0, 0],
];

describe.each(SIZES)('in a box for %s', (_case, box, stage, arrangement, where, position, sides, times) => {
    it('shows the diagram and what has room', async () => {
        const { container } = await mount({ box });

        expect([stageOf(container), arrangementOf(container)]).toEqual([stage, arrangement]);
        expect(container.querySelector('[data-datetime-compass-view]')).not.toBeNull();
        expect([
            count(container, 'where'),
            count(container, 'position'),
            count(container, 'sides'),
            count(container, 'times'),
        ]).toEqual([where, position, sides, times]);
    });
});

it('lets the diagram grow smaller only once the lines are gone', async () => {
    const { container, update } = await mount({ box: { width: 280, height: 185 } });
    const withWhere = viewSize(container);

    await update({ box: { width: 200, height: 60 } });
    expect(viewSize(container)).toBeLessThan(withWhere);
});

describe('the note on what is left out', () => {
    const LINES = 'datetime_kompass_seiten, datetime_sonnenzeiten';

    it.each<[string, DateTimeScene, string]>([
        [
            'names sunrise and sunset',
            { box: { width: 280, height: 230 } },
            'datetime_platz_groesse(datetime_sonnenzeiten)',
        ],
        ['names the sides too', { box: { width: 280, height: 200 } }, `datetime_platz_groesse(${LINES})`],
        [
            'names the height in the tile',
            { box: { width: 200, height: 60 } },
            `datetime_platz_groesse(datetime_kompass_stand, ${LINES})`,
        ],
        [
            'names where the sun stands where the tile has no room for it',
            { box: { width: 120, height: 60 } },
            `datetime_platz_groesse(datetime_kompass_richtung, datetime_kompass_stand, ${LINES})`,
        ],
        [
            'names the lines by the Ansicht',
            { data: { ansicht: 'einfach' }, box: { width: 520, height: 520 } },
            `datetime_platz_ansicht(widget_family_ansicht_einfach|${LINES})`,
        ],
    ])('%s', async (_case, scene, text) => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        await mount({ ...scene, editMode: true });

        expect(note()).toBe(text);
    });

    it('says nothing where everything stands', async () => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        await mount({ box: { width: 520, height: 520 }, editMode: true });

        expect(note()).toBeUndefined();
    });
});

describe('the tap', () => {
    const tapOn = (container: HTMLElement): HTMLButtonElement | null => container.querySelector('button');
    const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');

    it('opens the Mini-Dialog with everything', async () => {
        const { container } = await mount({ box: { width: 200, height: 60 } });
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_sonne_mond_oeffnen');

        act(() => tapOn(container)?.click());
        const opened = dialog()!;
        expect([
            count(opened, 'where'),
            count(opened, 'position'),
            count(opened, 'sides'),
            count(opened, 'times'),
        ]).toEqual([1, 1, 1, 1]);
    });

    it('has nothing to tap where everything stands, nor without a Standort', async () => {
        const { container } = await mount({ box: { width: 520, height: 520 } });
        expect(tapOn(container)).toBeNull();

        const without = await mount({ system: {}, box: { width: 200, height: 60 } });
        expect(tapOn(without.container)).toBeNull();
    });
});
