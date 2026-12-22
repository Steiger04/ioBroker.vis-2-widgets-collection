import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { browserMemory } from '@/testing/studioStandIn';
import { DeviceFindings, FINDINGS_KEY } from './deviceFindings';
import { EFFORTS } from './effort';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** What the page knows that is loaded anew. */
const loaded = (memory: Storage): DeviceFindings => new DeviceFindings(() => memory);
const later = (time: number): void => void vi.setSystemTime(Date.now() + time);

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(2026, 11, 22));
});
afterEach(() => void vi.useRealTimers());

describe('what is known of a device', () => {
    it('is nothing at first: the best picture is tried', () => {
        const findings = loaded(browserMemory());
        expect(findings.refusal).toBeUndefined();
        expect(findings.effort).toBe(0);
    });

    it('outlives the page', () => {
        const memory = browserMemory();
        loaded(memory).noGpu();
        expect(loaded(memory).refusal).toBe('noGpu');
        const other = browserMemory();
        loaded(other).tooSlow(1);
        expect(loaded(other).effort).toBe(1);
        expect(loaded(other).refusal).toBeUndefined();
        loaded(other).tooSlow(EFFORTS.length);
        expect(loaded(other).refusal).toBe('tooSlow');
    });

    it.each(['noGpu', 'tooSlow'] as const)('counts for an hour the first time (%s), then for a week', what => {
        const memory = browserMemory();
        const find = (): void => (what === 'noGpu' ? loaded(memory).noGpu() : loaded(memory).tooSlow(EFFORTS.length));
        find();
        later(HOUR - 1);
        expect(loaded(memory).refusal).toBe(what);
        later(1);
        expect(loaded(memory).refusal).toBeUndefined();

        find();
        later(6 * DAY);
        expect(loaded(memory).refusal).toBe(what);
        later(DAY);
        expect(loaded(memory).refusal).toBeUndefined();
    });

    it('is one finding only where a picture finds one effort after the other too slow', () => {
        const memory = browserMemory();
        const findings = loaded(memory);
        [1, 2, 3].forEach(effort => findings.tooSlow(effort));
        later(HOUR);
        expect(loaded(memory).refusal).toBeUndefined();
        expect(loaded(memory).effort).toBe(0);
    });

    it.each(['contextLost', 'noWebGl'] as const)(
        'counts for an hour every time where it may end by itself: %s',
        what => {
            const findings = loaded(browserMemory());
            for (let time = 0; time < 3; time++) {
                findings[what]();
                expect(findings.refusal).toBe(what);
                later(HOUR);
                expect(findings.refusal).toBeUndefined();
            }
        },
    );

    it('is forgotten where the best picture was made in time: the next time counts as the first one', () => {
        const findings = loaded(browserMemory());
        findings.tooSlow(1);
        later(HOUR);
        findings.fastEnough();
        findings.tooSlow(1);
        later(HOUR);
        expect(findings.effort).toBe(0);
    });

    it('does not count where the clock was wrong, or where it can not be read', () => {
        const memory = browserMemory();
        loaded(memory).noGpu();
        later(-DAY);
        expect(loaded(memory).refusal).toBeUndefined();
        for (const text of ['', 'null', '[]', '{"noGpu":true,"tooSlow":{"at":1}}', 'x']) {
            memory.setItem(FINDINGS_KEY, text);
            expect(loaded(memory).refusal).toBeUndefined();
            expect(loaded(memory).effort).toBe(0);
        }
    });

    it('is remembered as long as the page lives where the browser keeps nothing', () => {
        const findings = new DeviceFindings(() => {
            throw new Error('denied');
        });
        findings.noGpu();
        expect(findings.refusal).toBe('noGpu');
        findings.forget();
        expect(findings.refusal).toBeUndefined();
    });
});
