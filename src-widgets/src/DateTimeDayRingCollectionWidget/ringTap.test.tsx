/**
 * A tap on the Tagesring opens all there is to see, rendered from raw data: only while it shows less of its Zählliste
 * than is set up, in every stage, arrangement and Darstellung (ADR-0122). The box never changes the Darstellung.
 *
 * @module DateTimeDayRingCollectionWidget/ringTap.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import { mountDayRing } from '../lib/testing/dayRingScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { NARROW_RING_WIDTHS } from '../lib/testing/dayRingTextWidths';
import { reportedStates } from '../lib/testing/reportedStates';
import { miniDialogAreaOf } from '../lib/widgetFamily/startArrangement';
import { DAY_RING_START } from './dayRingPlan';

/** The area of the Mini-Dialog: that of its own size. */
const START_AREA = miniDialogAreaOf(DAY_RING_START.dialogSize);
let dialogBox = START_AREA;
installDialogBoxObserver({ box: () => dialogBox });

beforeEach(() => {
    setDeviceClock();
    dialogBox = START_AREA;
});

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** Without an Inhaltsabstand: the box is what the plan reads, the tile's too. */
const BARE = { inhaltsabstand: 0 };
const SOURCE = { ...BARE, termine: APPOINTMENTS_ID };
const DIAL = { ...BARE, darstellung: 'zifferblatt' };
const calendar = (val: string): Record<string, unknown> => reportedStates({ [APPOINTMENTS_ID]: val });
const BUSY = calendar(icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }));
const textWidths = NARROW_RING_WIDTHS;

const tapOn = (container: HTMLElement): HTMLButtonElement | null => container.querySelector('button');
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');
const stageOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage;
const arrangementOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-datetime-arrangement]')?.dataset.datetimeArrangement;

/** Stage, arrangement or Darstellung, box, settings that have no room in it, settings that have. */
const SIZES: [string, string, DateTimeScene['box'], Record<string, unknown>, Record<string, unknown>][] = [
    ['voll', 'hoch', { width: 243, height: 243 }, SOURCE, { ...BARE, sonnenzeitenZeigen: false }],
    ['voll', 'breit', { width: 560, height: 200 }, { ...SOURCE, termineAnzahl: 10 }, SOURCE],
    ['einfach', 'hoch', { width: 180, height: 180 }, SOURCE, { ...BARE, ansicht: 'einfach' }],
    ['einfach', 'quer', { width: 436, height: 96 }, SOURCE, { ...SOURCE, ansicht: 'einfach', legendeZeigen: false }],
    ['mini', 'hoch', { width: 110, height: 110 }, SOURCE, { ...BARE, datumZeigen: false, sonnenzeitenZeigen: false }],
    ['voll', 'dial', { width: 400, height: 400 }, { ...DIAL, ansicht: 'einfach' }, DIAL],
    ['einfach', 'dial', { width: 110, height: 110 }, DIAL, { ...DIAL, datumZeigen: false, sekundenZeigen: true }],
    ['mini', 'dial', { width: 60, height: 60 }, DIAL, { ...DIAL, datumZeigen: false }],
];

describe.each(SIZES)('the Tagesring in %s, %s', (stage, arrangement, box, less, all) => {
    const isDial = arrangement === 'dial';

    it('opens by a tap where it shows less than is set up, whatever the day brings', async () => {
        const { container, update } = await mountDayRing({ data: less, values: BUSY, box, textWidths });
        expect([stageOf(container), isDial ? 'dial' : arrangementOf(container)]).toEqual([
            less.ansicht ?? stage,
            arrangement,
        ]);
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_tagesring_oeffnen');

        for (const values of [{}, calendar('[]'), calendar('?')]) {
            await update({ values });
            expect(tapOn(container)).not.toBeNull();
        }
    });

    it('has nothing to tap where it shows everything, whatever the day brings', async () => {
        const { container, update } = await mountDayRing({ data: all, box, textWidths });

        for (const values of [BUSY, calendar('[]'), calendar('?')]) {
            await update({ values });
            expect(container.querySelector('button, [tabindex]')).toBeNull();
        }
    });

    it('keeps its Darstellung', async () => {
        const { container } = await mountDayRing({ data: less, values: BUSY, box, textWidths });

        expect(!!container.querySelector('[data-datetime-dial]')).toBe(isDial);
        expect(!!container.querySelector('[data-datetime-ring]')).toBe(!isDial);
    });
});

describe('the Darstellung', () => {
    /** From the least tile to the wall tablet, every arrangement. */
    const BOXES: DateTimeScene['box'][] = [
        { width: 40, height: 40 },
        { width: 110, height: 110 },
        { width: 140, height: 76 },
        { width: 240, height: 240 },
        { width: 436, height: 96 },
        { width: 320, height: 480 },
        { width: 620, height: 380 },
        { width: 1280, height: 800 },
    ];

    it.each([
        ['ring', SOURCE],
        ['clock face', DIAL],
    ])('of a %s never changes with the box', async (_case, data) => {
        const isDial = data === DIAL;
        const { container, update } = await mountDayRing({ data, values: BUSY, textWidths });
        for (const box of BOXES) {
            await update({ box });
            expect([box, !!container.querySelector('[data-datetime-dial]')]).toEqual([box, isDial]);
            expect([box, !!container.querySelector('[data-datetime-ring]')]).toEqual([box, !isDial]);
        }
    });
});

it.each<[string, Record<string, unknown>]>([
    ['as it is placed', {}],
    ['with a Terminquelle', { termine: APPOINTMENTS_ID }],
    ['as a clock face', { darstellung: 'zifferblatt' }],
])('a Tagesring in its start size has nothing to tap, %s', async (_case, data) => {
    const { width, height } = DAY_RING_START.size;
    const { container } = await mountDayRing({ data, lang: 'en', box: { width: width - 24, height: height - 64 } });

    expect(container.querySelector('button, [tabindex]')).toBeNull();
});

describe('the tile of the Tagesring', () => {
    it('has no head row: the ring fills it, the surface opens it', async () => {
        const { container } = await mountDayRing({ data: SOURCE, values: BUSY, box: { width: 110, height: 110 } });
        const tile = container.querySelector('[data-widget-family-tile]') as HTMLElement;

        expect(tile.firstElementChild?.hasAttribute('data-datetime-arrangement')).toBe(true);
        expect(tapOn(container)).not.toBeNull();
    });

    it('shows the open symbol beside the date while a tap opens more, and none without the date', async () => {
        const { container, update } = await mountDayRing({
            data: SOURCE,
            values: BUSY,
            box: { width: 243, height: 243 },
            textWidths,
        });
        const date = container.querySelector('[data-datetime-date]') as HTMLElement;
        expect(date.querySelector('[data-datetime-open]')).not.toBeNull();

        await update({ box: { width: 110, height: 110 } });
        expect(container.querySelector('[data-datetime-date]')).toBeNull();
        expect(container.querySelector('[data-datetime-open]')).toBeNull();
        expect(tapOn(container)).not.toBeNull();
    });

    it('shows no open symbol where nothing opens', async () => {
        const { container } = await mountDayRing({
            data: SOURCE,
            values: BUSY,
            box: { width: 520, height: 720 },
            textWidths,
        });

        expect(container.querySelector('[data-datetime-open]')).toBeNull();
    });
});

describe('without a Standort', () => {
    it('opens nothing for sunrise and sunset there are none of', async () => {
        const { container } = await mountDayRing({
            data: BARE,
            system: {},
            box: { width: 160, height: 160 },
            textWidths,
        });
        pass(5000);

        expect(container.querySelector('[data-datetime-ring]')).not.toBeNull();
        expect(container.querySelector('button, [tabindex]')).toBeNull();
    });

    it('opens nothing for sunrise and sunset of a Standort of the widget that cannot be used', async () => {
        const { container } = await mountDayRing({
            data: { ...BARE, standortBreite: '95', standortLaenge: '13' },
            box: { width: 160, height: 160 },
            textWidths,
        });
        pass(5000);

        expect(container.querySelector('[data-datetime-ring]')).not.toBeNull();
        expect(container.querySelector('button, [tabindex]')).toBeNull();
    });

    it('opens nothing for sunrise and sunset while the Standort is awaited', async () => {
        const { container } = await mountDayRing({
            data: { ...BARE, standortBreite: 'null', standortLaenge: 'null' },
            stored: { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' },
            box: { width: 160, height: 160 },
            textWidths,
        });

        expect(container.querySelector('[data-datetime-ring]')).not.toBeNull();
        expect(container.querySelector('button, [tabindex]')).toBeNull();
    });

    it('opens for sunrise and sunset once a Standort holds, in the same box', async () => {
        const { container } = await mountDayRing({ data: BARE, box: { width: 160, height: 160 }, textWidths });

        expect(tapOn(container)).not.toBeNull();
    });
});

describe('the button over the Tagesring', () => {
    it('is described by the time and the date', async () => {
        const { container } = await mountDayRing({ data: SOURCE, values: BUSY, box: { width: 110, height: 110 } });
        const described = tapOn(container)?.getAttribute('aria-describedby') ?? '';

        expect(document.getElementById(described)?.textContent).toMatch(/14:05.*2026|14:05.*September/);
    });
});

describe('the dialog of the Tagesring', () => {
    /** Opens it from a tile. */
    const openOn = async (area: typeof dialogBox, scene: DateTimeScene = {}): Promise<HTMLElement> => {
        dialogBox = area;
        const { container } = await mountDayRing({ values: BUSY, box: { width: 110, height: 110 }, ...scene });
        act(() => tapOn(container)?.click());
        return dialog() as HTMLElement;
    };

    it('shows the Start-Anordnung in its own size: Hoch, Voll, three lines, the arcs, the sun and the full date', async () => {
        const opened = await openOn(START_AREA, { data: { termine: APPOINTMENTS_ID }, lang: 'en' });

        expect([stageOf(opened), arrangementOf(opened)]).toEqual(['voll', 'hoch']);
        expect(opened.querySelector('[data-datetime-legend]')?.children).toHaveLength(3);
        expect(opened.querySelectorAll('[data-datetime-arc]')).toHaveLength(3);
        expect(opened.querySelectorAll('[data-datetime-hour]')).toHaveLength(4);
        expect(opened.querySelector('[data-datetime-sun]')).not.toBeNull();
        expect(opened.querySelector('[data-datetime-date]')?.textContent).toBe('Friday, September 4');
        expect(opened.querySelector('[data-widget-family-scroll]')).toBeNull();
        // Nothing further to open: only its close button.
        expect(opened.querySelectorAll('button')).toHaveLength(1);
        expect(opened.querySelector('[data-datetime-open]')).toBeNull();
    });

    it('shows everything that is set up, also in `ansicht` `einfach`, and scrolls where its area does not hold it', async () => {
        const opened = await openOn(
            { width: 264, height: 380 },
            {
                data: { termine: APPOINTMENTS_ID, termineAnzahl: 10, sekundenZeigen: true, ansicht: 'einfach' },
                textWidths,
            },
        );

        // Room for ten lines of 22 px, at least 11 px a text of 12 px.
        const legend = opened.querySelector('[data-datetime-legend]') as HTMLElement;
        expect(parseFloat(getComputedStyle(legend).height)).toBeGreaterThanOrEqual(10 * 22 * (11 / 12) - 0.01);
        expect(opened.querySelector('[data-datetime-sun]')).not.toBeNull();
        expect(opened.querySelector('[data-datetime-clock]')?.textContent).toContain('00');
        expect(opened.querySelector('[data-widget-family-scroll]')).not.toBeNull();
    });

    it('opens nothing further and shows no open symbol where its area is too narrow for everything', async () => {
        const opened = await openOn({ width: 160, height: 200 }, { data: { termine: APPOINTMENTS_ID }, textWidths });

        expect(opened.querySelector('[data-datetime-ring]')).not.toBeNull();
        expect(opened.querySelector('[data-datetime-date]')).not.toBeNull();
        expect(opened.querySelector('[data-datetime-open]')).toBeNull();
        expect(opened.querySelectorAll('button')).toHaveLength(1);
    });

    it('shows the clock face of a clock face, with its date', async () => {
        const opened = await openOn(START_AREA, {
            data: { darstellung: 'zifferblatt' },
            box: { width: 60, height: 60 },
        });

        expect(opened.querySelector('[data-datetime-dial]')).not.toBeNull();
        expect(opened.querySelector('[data-datetime-ring]')).toBeNull();
        expect(opened.querySelector('[data-datetime-date]')).not.toBeNull();
    });
});
