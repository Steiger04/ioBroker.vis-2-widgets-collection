/**
 * What a new minute draws again in the Zeitpunkte (ADR-0129): only the values of the rows with a moment hear the
 * beat; the rows around them, their names and the plan stay as they are.
 *
 * @module DateTimePointsCollectionWidget/pointsRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as PointsListModule from './PointsList';

/** How often the rows were drawn. */
const drawn = vi.hoisted(() => ({ list: 0 }));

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

import { mountPoints } from '../lib/testing/pointsScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { reportedState } from '../lib/testing/reportedState';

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
});
