/**
 * What a new minute draws again in the Zeitpunkte (ADR-0129): only the values of the rows with a moment hear the
 * beat; the rows around them, their names and the plan stay as they are.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointsRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as DigitsModule from '@/widgets/families/datetime/shared/Digits';
import type * as PointsListModule from './PointsList';
import type * as WarnCapsuleModule from './WarnCapsule';

/** How often the rows were drawn, the digits of a value and its Warnkapsel. */
const drawn = vi.hoisted(() => ({ list: 0, digits: 0, capsule: 0 }));

vi.mock('./WarnCapsule', async importOriginal => {
    const original = await importOriginal<typeof WarnCapsuleModule>();
    const Inner = original.default;
    return {
        ...original,
        default: (props: Parameters<typeof Inner>[0]): ReactNode => {
            drawn.capsule += 1;
            return Inner(props);
        },
    };
});

vi.mock('@/widgets/families/datetime/shared/Digits', async importOriginal => {
    const original = await importOriginal<typeof DigitsModule>();
    const Inner = original.default;
    return {
        ...original,
        default: (props: Parameters<typeof Inner>[0]): ReactNode => {
            drawn.digits += 1;
            return Inner(props);
        },
    };
});

vi.mock('./PointsList', async importOriginal => {
    const original = await importOriginal<typeof PointsListModule>();
    // The list is a memo: count what it draws, not what its parent asks.
    const { memo } = await import('react');
    const inner = (original.default as unknown as { type: (props: PointsListModule.PointsListProps) => ReactNode })
        .type;
    return {
        ...original,
        default: memo((props: PointsListModule.PointsListProps): ReactNode => {
            drawn.list += 1;
            return inner(props);
        }),
    };
});

import { mountPoints } from '@/testing/pointsScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { reportedState } from '@/testing/reportedState';

const MINUTE = 60_000;

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const valuesOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-datetime-value]')].map(value => value.textContent ?? '');

beforeEach(() => setDeviceClock());

describe('the beat in the Zeitpunkte', () => {
    it('draws only the values again on a new minute, never the rows around them', async () => {
        const { container } = await mountPoints({
            data: {
                eintragAnzahl: 2,
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                // Without a data point: nothing to count on.
                bezeichnung2: 'leer',
            },
            values: reportedState('p.1', { val: PRUEFMOMENT + 42 * MINUTE }),
        });
        // Past the five seconds a value may take.
        pass(10_000);
        const before = drawn.list;

        pass(MINUTE);
        pass(MINUTE);

        expect(valuesOf(container)).toEqual(['40 Min.', '–']);
        expect(drawn.list).toBe(before);
    });

    /** One entry on `p.1` with more settings, its value at a distance from the Prüfmoment. */
    const one = (
        distance: number,
        more: Record<string, unknown> = {},
    ): { data: Record<string, unknown>; values: Record<string, unknown> } => ({
        data: { eintragAnzahl: 1, datenpunkt1: 'p.1', form1: 'timestamp', ...more },
        values: reportedState('p.1', { val: PRUEFMOMENT + distance }),
    });

    it.each([
        ['by the minute', 0, one(10 * MINUTE)],
        ['counting seconds ahead under 24 hours', 10, one(10 * MINUTE, { aufloesung1: 'sekunden' })],
        ['counting seconds, but a day ahead', 0, one(30 * 60 * MINUTE, { aufloesung1: 'sekunden' })],
        [
            'counting seconds, but over with only its word',
            0,
            one(-MINUTE, { aufloesung1: 'sekunden', nachAblauf1: 'fertig' }),
        ],
    ])('steps each row by itself: a row %s draws its value %i times in ten seconds', async (_case, times, scene) => {
        await mountPoints(scene);
        pass(10_000);
        const before = drawn.digits;

        // Second by second: one act would gather the beats into one drawing.
        for (let second = 0; second < 10; second++) {
            pass(1_000);
        }

        expect(drawn.digits - before).toBe(times);
    });

    it.each([
        ['while it warns', 10 * MINUTE, 0],
        ['while it does not warn yet', 20 * MINUTE, 0],
        // 15 minutes and 15 seconds ahead: the Warnschwelle is reached in the sixth second after the ten it settles in.
        ['once where its Warnschwelle is reached', 15 * MINUTE + 15_000, 1],
    ])('builds the Warnkapsel of a value counting seconds %s, not every second', async (_case, distance, times) => {
        await mountPoints(one(distance, { aufloesung1: 'sekunden', warnschwelle1: 15 }));
        pass(10_000);
        const before = drawn.capsule;

        // Second by second: one act would gather the beats into one drawing.
        for (let second = 0; second < 10; second++) {
            pass(1_000);
        }

        expect(drawn.capsule - before).toBe(times);
    });

    it('draws the rows by time only when their order changes', async () => {
        await mountPoints({
            data: {
                eintragAnzahl: 2,
                reihenfolge: 'zeit',
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                datenpunkt2: 'p.2',
                form2: 'timestamp',
            },
            values: {
                ...reportedState('p.1', { val: PRUEFMOMENT + 42 * MINUTE }),
                ...reportedState('p.2', { val: PRUEFMOMENT + 12 * MINUTE }),
            },
        });
        pass(10_000);
        const before = drawn.list;

        pass(2 * MINUTE);
        expect(drawn.list).toBe(before);

        pass(10 * MINUTE);
        expect(drawn.list).toBe(before + 1);
    });
});
