/**
 * Unit tests for the time-window request options (range→options math, ADR-0063/0064).
 *
 * @module core/history/historyOptions.test
 */
import { describe, expect, it } from 'vitest';

import { windowToOptions } from './historyOptions';

describe('windowToOptions (ADR-0063: the window arrives RESOLVED)', () => {
    it('passes the resolved start/end through, with defaults', () => {
        const o = windowToOptions({ start: 40000, end: 100000 });
        expect(o.start).toBe(40000);
        expect(o.end).toBe(100000);
        expect(o.aggregate).toBe('average');
        expect(o.count).toBe(500);
        expect(o).not.toHaveProperty('step');
        expect(o).not.toHaveProperty('instance');
    });

    it('passes aggregate/count and omits step unless provided', () => {
        const o = windowToOptions({ start: 0, end: 1000 }, { aggregate: 'minmax', count: 250 });
        expect(o.aggregate).toBe('minmax');
        expect(o.count).toBe(250);
        expect(o).not.toHaveProperty('step');
    });

    it('includes step and instance when provided', () => {
        const o = windowToOptions({ start: 0, end: 1000 }, { step: 60000, instance: 'sql.0' });
        expect(o.step).toBe(60000);
        expect(o.instance).toBe('sql.0');
    });
});

describe('windowToOptions — resolution + aggregate params (parity Build A, ADR-0064)', () => {
    const win = { start: 0, end: 1000 };

    it('a step (ms) REPLACES count in the request (ioBroker: count ignored when step set)', () => {
        const o = windowToOptions(win, { step: 60_000 });
        expect(o.step).toBe(60_000);
        expect(o).not.toHaveProperty('count');
    });

    it('no step ⇒ count as before', () => {
        const o = windowToOptions(win, { count: 250 });
        expect(o.count).toBe(250);
        expect(o).not.toHaveProperty('step');
    });

    it('percentile rides ONLY under the percentile aggregate (sparse elsewhere)', () => {
        const on = windowToOptions(win, { aggregate: 'percentile', percentile: 75 });
        expect(on.aggregate).toBe('percentile');
        expect(on.percentile).toBe(75);
        const off = windowToOptions(win, { aggregate: 'average', percentile: 75 });
        expect(off).not.toHaveProperty('percentile');
    });

    it('integral rides unit + interpolation ONLY under the integral aggregate', () => {
        const on = windowToOptions(win, { aggregate: 'integral', integralUnit: 3600, integralInterpolation: 'linear' });
        expect(on.integralUnit).toBe(3600);
        expect(on.integralInterpolation).toBe('linear');
        const off = windowToOptions(win, { aggregate: 'total', integralUnit: 3600, integralInterpolation: 'linear' });
        expect(off).not.toHaveProperty('integralUnit');
        expect(off).not.toHaveProperty('integralInterpolation');
    });
});
