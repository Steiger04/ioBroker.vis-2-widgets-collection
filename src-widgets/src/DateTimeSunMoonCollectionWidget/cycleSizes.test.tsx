/**
 * The Darstellung Mondzyklus in every size, rendered from raw data: with little room the next main phases go first,
 * the later two, then all four, and the arc gives way to the narrow strip, which keeps the age and the phase name as
 * long as it can; the arc or the strip never goes. The panel says what is left out and why. The tile shows the
 * Mondzeichen with the phase name, and a tap opens the Mini-Dialog with everything, only while something is left out
 * (ADR-0122).
 *
 * @module DateTimeSunMoonCollectionWidget/cycleSizes.test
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

/** The Mondzyklus without an Inhaltsabstand: the box is what the plan reads. */
const CYCLE = { darstellung: 'mondzyklus', inhaltsabstand: 0 };

const mount = (scene: DateTimeScene): ReturnType<typeof mountSunMoon> =>
    mountSunMoon({ ...scene, data: { ...CYCLE, ...scene.data } });

const count = (root: ParentNode, selector: string): number => root.querySelectorAll(selector).length;
const stageOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage;
const arrangementOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-datetime-arrangement]')?.dataset.datetimeArrangement;

/** What each size shows: stage, arrangement, small moons, age, phase name, main phases. */
const SIZES: [string, DateTimeScene['box'], string, string, number, number, number, number][] = [
    ['everything', { width: 520, height: 520 }, 'voll', 'bogen', 9, 1, 1, 4],
    ['the two earlier main phases', { width: 440, height: 180 }, 'voll', 'bogen', 9, 1, 1, 2],
    ['no main phase', { width: 300, height: 140 }, 'einfach', 'bogen', 9, 1, 1, 0],
    ['the strip with the age and the phase name', { width: 420, height: 76 }, 'einfach', 'leiste', 9, 1, 1, 0],
    ['the strip with the age', { width: 240, height: 60 }, 'einfach', 'leiste', 9, 1, 0, 0],
    ['the strip alone', { width: 240, height: 34 }, 'einfach', 'leiste', 9, 0, 0, 0],
    // A tall box is no flat one: the arc stands above the main phases, in one column, the age above the phase name.
    ['a tall narrow box', { width: 240, height: 480 }, 'voll', 'bogen', 9, 1, 1, 4],
    ['a tall box as narrow as the arc goes', { width: 200, height: 480 }, 'voll', 'bogen', 9, 1, 1, 4],
    ['the tile with the phase name', { width: 170, height: 60 }, 'mini', 'kachel', 0, 0, 1, 0],
    ['the tile with the Mondzeichen alone', { width: 90, height: 60 }, 'mini', 'kachel', 0, 0, 0, 0],
];

describe.each(SIZES)('in a box for %s', (_case, box, stage, arrangement, stations, age, name, mains) => {
    it('shows what has room', async () => {
        const { container } = await mount({ box });

        expect([stageOf(container), arrangementOf(container)]).toEqual([stage, arrangement]);
        expect([
            count(container, '[data-datetime-cycle-station]'),
            count(container, '[data-datetime-cycle-age]'),
            count(container, '[data-datetime-cycle-name], [data-datetime-moon-name]'),
            count(container, '[data-datetime-cycle-main]'),
        ]).toEqual([stations, age, name, mains]);
    });
});

describe('in a tall narrow box', () => {
    it('stands the main phases in one column below the arc', async () => {
        const { container } = await mount({ box: { width: 240, height: 480 } });
        const mains = container.querySelector<HTMLElement>('[data-datetime-cycle-main]')!.parentElement!;

        expect(getComputedStyle(mains).gridTemplateColumns).toMatch(/^repeat\(1,/);
    });

    it('draws the arc no wider than the box', async () => {
        const { container } = await mount({ box: { width: 200, height: 480 } });
        const drawing = container.querySelector<SVGElement>('[data-datetime-cycle-drawing]')!;

        expect(parseFloat(getComputedStyle(drawing).width)).toBeLessThanOrEqual(200);
    });
});

describe('the note on what is left out', () => {
    const MAINS = 'datetime_platz_hauptphasen';

    it.each<[string, DateTimeScene, string]>([
        [
            'names the later main phases in Voll',
            { box: { width: 440, height: 180 } },
            `datetime_platz_groesse(${MAINS}(2|4))`,
        ],
        [
            'names all of them in the strip',
            { box: { width: 420, height: 76 } },
            `datetime_platz_groesse(${MAINS}(4|4))`,
        ],
        [
            'names the phase name and the age where the strip has no room for them',
            { box: { width: 240, height: 34 } },
            `datetime_platz_groesse(datetime_mondphase, datetime_mondalter, ${MAINS}(4|4))`,
        ],
        [
            'names them in the tile',
            { box: { width: 170, height: 60 } },
            `datetime_platz_groesse(datetime_mondalter, ${MAINS}(4|4))`,
        ],
        [
            'names the main phases by the Ansicht',
            { data: { ansicht: 'einfach' }, box: { width: 520, height: 520 } },
            `datetime_platz_ansicht(widget_family_ansicht_einfach|${MAINS}(4|4))`,
        ],
        [
            'names the main phases by a long own pattern',
            {
                data: { datumsformat: 'muster', datumsmuster: '[Der nächste ist am] dddd, D. MMMM YYYY' },
                box: { width: 440, height: 240 },
                textWidths: { mainDate: 40 },
            },
            `datetime_platz_muster(${MAINS}(4|4))`,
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

    it('opens the Mini-Dialog with everything from the strip', async () => {
        const { container } = await mount({ box: { width: 420, height: 76 } });
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_sonne_mond_oeffnen');

        act(() => tapOn(container)?.click());
        const opened = dialog()!;
        expect(arrangementOf(opened)).toBe('bogen');
        expect(count(opened, '[data-datetime-cycle-main]')).toBe(4);
    });

    it('opens it from the tile as well', async () => {
        const { container } = await mount({ box: { width: 170, height: 60 } });

        expect(tapOn(container)).not.toBeNull();
    });

    it('has nothing to tap where everything stands', async () => {
        const { container } = await mount({ box: { width: 520, height: 520 } });

        expect(tapOn(container)).toBeNull();
    });
});
