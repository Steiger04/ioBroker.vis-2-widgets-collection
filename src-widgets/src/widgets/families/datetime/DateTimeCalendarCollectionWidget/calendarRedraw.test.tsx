/**
 * What a new minute draws again in the Kalender (ADR-0129, Nachtrag 2026-12-08 no. 1): above its parts only today,
 * whether the Terminquelle is stale and the Feiertage stand, so a new minute draws neither the Monatsblatt nor the
 * Tagesdetails — only a new day, or a Termin that is over, draws them again.
 *
 * @module widgets/families/datetime/DateTimeCalendarCollectionWidget/calendarRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as CollectionBaseModule from '@/core/widget/CollectionBase';
import type * as MonthSheetModule from '@/widgets/families/datetime/shared/MonthSheet';
import type * as SizeStagesModule from '@/widgets/families/shared/SizeStages';
import type * as DayDetailsModule from './DayDetails';

/** How often each was drawn. */
const drawn = vi.hoisted(() => ({ frame: 0, stages: 0, sheet: 0, details: 0 }));

/**
 * The component as before, counting each time it is drawn: it runs as the counting one, so a redraw of its own (a new
 * „now“) counts as well as one its parent causes.
 */
const counted = vi.hoisted(
    () =>
        <P,>(name: keyof typeof drawn, component: (props: P) => ReactNode) =>
        (props: P): ReactNode => {
            drawn[name] += 1;
            return component(props);
        },
);

vi.mock('@/core/widget/CollectionBase', async importOriginal => {
    const original = await importOriginal<typeof CollectionBaseModule>();
    return { ...original, default: counted('frame', original.default) };
});
vi.mock('@/widgets/families/shared/SizeStages', async importOriginal => {
    const original = await importOriginal<typeof SizeStagesModule>();
    return { ...original, default: counted('stages', original.default) };
});
vi.mock('@/widgets/families/datetime/shared/MonthSheet', async importOriginal => {
    const original = await importOriginal<typeof MonthSheetModule>();
    return { ...original, default: counted('sheet', original.default) };
});
vi.mock('./DayDetails', async importOriginal => {
    const original = await importOriginal<typeof DayDetailsModule>();
    return { ...original, default: counted('details', original.default) };
});

import { APPOINTMENTS_ID, holidayStates, HOLIDAY_FIELDS, icalTable } from '@/testing/calendarSource';
import { mountCalendar, type CalendarScene, type MountedCalendar } from './calendarScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { reportedStates } from '@/testing/reportedStates';

const MINUTE = 60_000;

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Kalender once what it waits for has come or counts as missing (5 s), still in the same minute. */
async function mountSettled(scene: CalendarScene): Promise<MountedCalendar> {
    const mounted = await mountCalendar(scene);
    pass(10_000);
    return mounted;
}

/** What was drawn while `step` ran. */
function drawnWhile(step: () => void): typeof drawn {
    const before = { ...drawn };
    step();
    return {
        frame: drawn.frame - before.frame,
        stages: drawn.stages - before.stages,
        sheet: drawn.sheet - before.sheet,
        details: drawn.details - before.details,
    };
}

/** Taps a day of the sheet. */
const tap = (container: HTMLElement, iso: string): void =>
    act(() => void container.querySelector<HTMLElement>(`[data-sheet-day="${iso}"]`)!.click());

/** Today's Termine at the Prüfmoment, its server in Berlin: the Zahnarzt from 14:30 to 15:30 among them. */
const TERMINE: CalendarScene = {
    data: { termine: APPOINTMENTS_ID, termineAnzahl: 10 },
    values: reportedStates({ [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) }),
    box: { width: 480, height: 800 },
};

/** The rows of the Tagesdetails marked as over. */
const overOf = (container: HTMLElement): number => container.querySelectorAll('[data-calendar-row][data-over]').length;

beforeEach(() => setDeviceClock());

describe('a new minute in the Kalender', () => {
    it.each<[string, CalendarScene]>([
        ['without a Terminquelle', {}],
        // Their source looks at the time for the panel; that stays with it.
        ['with Termine', TERMINE],
        [
            'with Feiertage',
            {
                data: { ...HOLIDAY_FIELDS },
                values: reportedStates(holidayStates('2026-09-04')),
            },
        ],
    ])('draws neither the sheet nor the Tagesdetails, nor the frame or the size stages (%s)', async (_case, scene) => {
        await mountSettled(scene);

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(redrawn).toEqual({ frame: 0, stages: 0, sheet: 0, details: 0 });
    });

    it('draws nothing while a tapped Blicktag waits to come back', async () => {
        const { container } = await mountSettled(TERMINE);
        tap(container, '2026-09-20');

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(redrawn).toEqual({ frame: 0, stages: 0, sheet: 0, details: 0 });
    });

    it('draws the Tagesdetails alone where a Termin is over', async () => {
        // 15:29 in Berlin: the Zahnarzt ends at 15:30.
        setDeviceClock(PRUEFMOMENT + 84 * MINUTE);
        const { container } = await mountSettled(TERMINE);
        const before = overOf(container);

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(overOf(container)).toBe(before + 1);
        expect(redrawn).toEqual({ frame: 0, stages: 0, sheet: 0, details: 1 });
    });

    it('draws the sheet and the Tagesdetails again on a new day', async () => {
        // 23:59 in Berlin.
        setDeviceClock(PRUEFMOMENT + (9 * 60 + 54) * MINUTE);
        const { container } = await mountSettled({});

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(container.querySelector('[aria-current="date"]')?.getAttribute('data-sheet-day')).toBe('2026-09-05');
        expect(redrawn.sheet).toBeGreaterThan(0);
        expect(redrawn.details).toBeGreaterThan(0);
    });
});
