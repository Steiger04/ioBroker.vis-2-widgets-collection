/**
 * A tap on the Tagesblick opens all there is to see, rendered from raw data: only while the widget shows less than is
 * set up, in every stage and arrangement (ADR-0122).
 *
 * @module DateTimeDayViewCollectionWidget/tap.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_IDS, icalTable } from '../lib/testing/calendarSource';
import { ruleValue } from '../lib/testing/cssRules';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { mountDayView, type DayViewScene } from '../lib/testing/dayViewScene';
import { DAY_VIEW_START } from './dayViewPlan';

/** The area of the Mini-Dialog. */
let dialogBox = { width: 352, height: 380 };
installDialogBoxObserver({ box: () => dialogBox });

beforeEach(() => {
    setDeviceClock();
    dialogBox = { width: 352, height: 380 };
});

const LISTS = {
    termine: APPOINTMENTS_ID,
    feiertagName: HOLIDAY_IDS.name,
    feiertagDatum: HOLIDAY_IDS.date,
    feiertagHeute: HOLIDAY_IDS.today,
};
const TEN = { ...LISTS, termineAnzahl: 10 };
const calendar = (val: string): Record<string, unknown> => ({
    [`${APPOINTMENTS_ID}.val`]: val,
    [`${APPOINTMENTS_ID}.ts`]: PRUEFMOMENT,
});
const BUSY = calendar(icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }));

const tapOn = (container: HTMLElement): HTMLElement | null => container.querySelector('button');
const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role="dialog"]');

/** A font with narrow letters. */
const textWidths = { digit: 0.5, date: 12, dateShort: 8, week: 3, sunTime: 3, polarDay: 5, whenDay: 6, whenTime: 6 };

/** All of it stands in Einfach. */
const SIMPLE = { ansicht: 'einfach', kalenderwocheZeigen: false };

/** Stage, arrangement, box, settings that have no room in it, settings that have. */
const SIZES: [string, string, DayViewScene['box'], Record<string, unknown>, Record<string, unknown>][] = [
    ['voll', 'hoch', { width: 360, height: 480 }, TEN, LISTS],
    ['voll', 'breit', { width: 660, height: 240 }, TEN, LISTS],
    ['voll', 'quer', { width: 1176, height: 136 }, TEN, LISTS],
    ['einfach', 'hoch', { width: 320, height: 200 }, LISTS, SIMPLE],
    ['einfach', 'quer', { width: 676, height: 86 }, LISTS, SIMPLE],
    ['einfach', 'schmal', { width: 216, height: 576 }, { ...LISTS, ansicht: 'einfach' }, SIMPLE],
    ['mini', 'hoch', { width: 100, height: 40 }, {}, { datumZeigen: false, sonnendarstellung: 'keine' }],
];

describe.each(SIZES)('the Tagesblick in %s, %s', (stage, arrangement, box, less, all) => {
    const sizeOf = (container: HTMLElement): (string | undefined)[] => [
        container.querySelector<HTMLElement>('[data-widget-family-stage]')?.dataset.widgetFamilyStage,
        container.querySelector<HTMLElement>('[data-datetime-arrangement]')?.dataset.datetimeArrangement,
    ];

    it('opens by a tap where it shows less than is set up, whatever the day brings', async () => {
        const { container, update } = await mountDayView({ data: less, values: BUSY, box, textWidths });
        expect(sizeOf(container)).toEqual([stage, arrangement]);
        expect(tapOn(container)?.getAttribute('aria-label')).toBe('datetime_tagesblick_oeffnen');

        for (const values of [{}, calendar('[]'), calendar('?')]) {
            await update({ values });
            expect(tapOn(container)).not.toBeNull();
        }
    });

    it('has nothing to tap where it shows everything, whatever the day brings', async () => {
        const { container, update } = await mountDayView({ data: all, box, textWidths });

        for (const values of [BUSY, calendar('[]'), calendar('?')]) {
            await update({ values });
            expect(container.querySelector('button, [tabindex]')).toBeNull();
        }
    });
});

it.each<[string, Record<string, unknown>]>([
    ['as it is placed', {}],
    ['with three appointments and the holiday', LISTS],
])('a Tagesblick in its start size has nothing to tap, %s', async (_case, data) => {
    const { width, height } = DAY_VIEW_START.size;
    const { container } = await mountDayView({ data, box: { width: width - 24, height: height - 64 } });

    expect(container.querySelector('button, [tabindex]')).toBeNull();
});

describe('the dialog of the Tagesblick', () => {
    /** Opens it from a small widget in an area. */
    const openOn = async (area: typeof dialogBox, scene: DayViewScene = {}): Promise<HTMLElement> => {
        dialogBox = area;
        const { container } = await mountDayView({
            values: BUSY,
            box: { width: 100, height: 40 },
            textWidths,
            ...scene,
        });
        act(() => tapOn(container)?.click());
        return dialog() as HTMLElement;
    };
    /** On a screen of 320 × 480 px. */
    const PHONE = { width: 264, height: 380 };

    it('shows everything that is set up and scrolls where its area does not hold it', async () => {
        const opened = await openOn(PHONE, { data: { ...TEN, sekundenZeigen: true, ansicht: 'einfach' } });

        expect(opened.querySelector('[data-datetime-clock]')?.textContent).toContain('00');
        expect(opened.querySelector('[data-datetime-date]')?.textContent).toContain('4. September datetime_kw(36)');
        expect(opened.querySelector('[data-datetime-moon]')).not.toBeNull();
        expect(opened.querySelector('[data-datetime-curve]')).not.toBeNull();
        expect(opened.querySelector('[data-widget-family-scroll]')).not.toBeNull();
        const list = opened.querySelector('[data-datetime-appointments]') as HTMLElement;
        // Ten appointments and the holiday, 26 px each.
        expect(parseFloat(getComputedStyle(list).height)).toBeGreaterThan(11 * 26 * 0.9);
        // Nothing further to open: only its close button.
        expect(opened.querySelectorAll('button')).toHaveLength(1);
        expect(opened.querySelector('[data-datetime-open]')).toBeNull();
    });

    it('scrolls only where it has to', async () => {
        const opened = await openOn(PHONE, { data: LISTS });

        expect(opened.querySelector('[data-widget-family-scroll]')).toBeNull();
    });

    it('puts the week below the date where they are too wide for one line', async () => {
        const system = await openOn(PHONE, {
            data: { datumsformat: 'system' },
            textWidths: { ...textWidths, date: 17 },
        });
        expect(system.querySelector('[data-datetime-date]')?.textContent).toBe('04.09.2026 datetime_kw(36)');
        expect(system.querySelector('[data-datetime-curve]')).not.toBeNull();
    });

    it.each([{ background: '#00aa00' }, { noCard: true }])('has the sky the card does not show with %o', async data => {
        const opened = await openOn({ width: 352, height: 380 }, { data: { ...data, sonnendarstellung: 'himmel' } });

        expect(ruleValue(opened, 'background')).toContain('linear-gradient');
        expect(opened.querySelector('[data-datetime-disc]')).not.toBeNull();
    });

    it.each([1.2, 2, 2.4])('shows a date %d times as wide as its area', async times => {
        const opened = await openOn(PHONE, {
            data: { datumsformat: 'muster', datumsmuster: '[Heute ist] dddd' },
            textWidths: { ...textWidths, date: (times * PHONE.width) / 13.75 },
        });

        expect(opened.querySelector('[data-datetime-date]')?.textContent).toContain('Heute ist Freitag');
        expect(getComputedStyle(opened.querySelector('[data-datetime-date]') as Element).whiteSpace).toBe('pre-wrap');
    });
});
