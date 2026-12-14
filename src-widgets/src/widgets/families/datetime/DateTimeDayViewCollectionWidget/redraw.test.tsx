/**
 * What a new minute or second draws again in the Tagesblick, rendered from raw data (ADR-0129 Nachtrag
 * 2026-12-05 no. 1): only the parts that read „now“, the card as well when it shows the sky.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/redraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as CollectionBaseModule from '@/core/widget/CollectionBase';
import type * as SizeStagesModule from '@/widgets/families/shared/SizeStages';
import type * as ClockFaceModule from './ClockFace';
import type * as DateLineModule from './DateLine';
import type * as DayViewPlanModule from './dayViewPlan';

/** How often each was drawn, or called for the plan. */
const drawn = vi.hoisted(() => ({ frame: 0, stages: 0, plan: 0, clock: 0, date: 0 }));

/** What the plan was last asked with: settings and the widths of the texts. */
const asked = vi.hoisted((): { input?: unknown } => ({}));

/**
 * The component as before, counting each time it is drawn: it runs as the counting one, so a redraw of its
 * own (a new „now“) counts as well as one its parent causes.
 */
const counted = vi.hoisted(
    () =>
        <P,>(name: 'frame' | 'stages' | 'clock' | 'date', component: (props: P) => ReactNode) =>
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
vi.mock('./ClockFace', async importOriginal => {
    const original = await importOriginal<typeof ClockFaceModule>();
    return { ...original, default: counted('clock', original.default) };
});
vi.mock('./DateLine', async importOriginal => {
    const original = await importOriginal<typeof DateLineModule>();
    return { ...original, default: counted('date', original.default) };
});
vi.mock('./dayViewPlan', async importOriginal => {
    const original = await importOriginal<typeof DayViewPlanModule>();
    return {
        ...original,
        dayViewPlan: (...args: Parameters<typeof original.dayViewPlan>) => {
            drawn.plan += 1;
            asked.input = args[2];
            return original.dayViewPlan(...args);
        },
    };
});

import { readGradient } from '@/core/util/gradientReading';
import { APPOINTMENTS_ID, icalTable } from '@/testing/calendarSource';
import { ruleValue } from '@/testing/cssRules';
import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView, type DayViewScene, type MountedDayView } from '@/testing/dayViewScene';
import { reportedStates } from '@/testing/reportedStates';

/** Lets time pass; the Prüfmoment is seven seconds past a minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Tagesblick once what it waits for has come or counts as missing (5 s), still in the same minute. */
async function mountSettled(scene: DayViewScene): Promise<MountedDayView> {
    const mounted = await mountDayView(scene);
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
        plan: drawn.plan - before.plan,
        clock: drawn.clock - before.clock,
        date: drawn.date - before.date,
    };
}

/** The colours of the card from top to bottom. */
function skyOf(container: HTMLElement): { r: number; g: number; b: number }[] {
    const paint = ruleValue(container.querySelector('.BASE-PAPER-0') as HTMLElement, 'background');
    return [...(readGradient(paint ?? '')?.points ?? [])];
}

beforeEach(() => setDeviceClock());

describe('a new minute in the Tagesblick', () => {
    it.each<[string, DayViewScene]>([
        ['the sun as a curve', { data: { sonnendarstellung: 'tageskurve' } }],
        ['no sun', { data: { sonnendarstellung: 'keine' } }],
        // Their source looks at the time for the panel; that stays with it.
        [
            'Termine',
            {
                data: { sonnendarstellung: 'keine', termine: APPOINTMENTS_ID },
                values: reportedStates({
                    [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }),
                }),
            },
        ],
    ])('draws the time and the date again, not the frame, the plan or the size stages (%s)', async (_case, scene) => {
        const { container } = await mountSettled(scene);

        const redrawn = drawnWhile(() => pass(60_000));

        expect(container.textContent).toContain('14:06');
        expect(redrawn).toEqual({ frame: 0, stages: 0, plan: 0, clock: 1, date: 1 });
    });

    it('colours the card on as the sky behind it', async () => {
        setDeviceClock(Date.parse('2026-09-04T19:49:30+02:00'));
        const { container } = await mountDayView({ data: { sonnendarstellung: 'himmel' } });
        const before = skyOf(container);

        pass(60_000);
        const fresh = await mountDayView({ data: { sonnendarstellung: 'himmel' } });

        expect(skyOf(container)).not.toEqual(before);
        expect(skyOf(container)).toEqual(skyOf(fresh.container));
    });

    it('asks the plan with the same settings and widths when the card draws again with the sky', async () => {
        await mountSettled({ data: { sonnendarstellung: 'himmel' } });
        const input = asked.input;

        const redrawn = drawnWhile(() => pass(60_000));

        expect(redrawn.plan).toBeGreaterThan(0);
        expect(asked.input).toBe(input);
    });
});

describe('a new second in the Tagesblick with seconds', () => {
    it('draws the time alone', async () => {
        await mountSettled({ data: { sekundenZeigen: true } });

        const redrawn = drawnWhile(() => pass(1000));

        expect(redrawn).toEqual({ frame: 0, stages: 0, plan: 0, clock: 1, date: 0 });
    });
});
