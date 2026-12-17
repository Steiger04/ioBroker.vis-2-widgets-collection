/**
 * The sun of the day a widget shows, and how high it stands now. The times are the USNO's
 * (`widgets/families/datetime/shared/sun.test`).
 *
 * @module widgets/families/datetime/shared/daySun.test
 */
import { act, createElement, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { renderComponent } from '@/testing/testHarness';
import { useDaySun } from './daySun';
import { DEVICE_ZONE, ZoneContext } from '@/widgets/families/shared/now';
import { LocationContext } from './location';
import type { Reported } from '@/widgets/families/shared/missing';
import type { GeoPoint } from '@/widgets/families/shared/sun';
import type { DaySun } from './sunCore';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const BERLIN: GeoPoint = { latitude: 52.52, longitude: 13.405 };
const TROMSO: GeoPoint = { latitude: 69.65, longitude: 18.96 };

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** What the widget around a part holds: its Standort and its zone. */
interface Around {
    readonly point: Reported<GeoPoint>;
    readonly zone?: Reported<string>;
}

/** Reads the sun of the day inside a widget with that Standort and zone. */
function sunIn(around: Around): {
    readonly seen: { current: Reported<DaySun> };
    readonly change: (next: Around) => void;
} {
    const seen: { current: Reported<DaySun> } = { current: undefined };
    const Probe = (): null => {
        seen.current = useDaySun();
        return null;
    };
    // Without a zone named, the device's; a zone named `undefined` is awaited.
    const Widget = (widget: Around): ReactElement =>
        createElement(
            ZoneContext.Provider,
            { value: 'zone' in widget ? widget.zone : DEVICE_ZONE },
            createElement(
                LocationContext.Provider,
                { value: { source: widget.point === null ? 'none' : 'system', point: widget.point, isMissed: false } },
                createElement(Probe),
            ),
        );
    const { rerender } = renderComponent(Widget, around);
    return { seen, change: rerender };
}

/** The times as clocks in Berlin show them in summer, „06:22“. */
const inBerlin = (times: readonly number[]): string[] =>
    times.map(at => new Date(at + 2 * HOUR).toISOString().slice(11, 16));

describe('the sun of the day', () => {
    it('rises and sets on the calendar day the widget shows, at its Standort', () => {
        const { seen } = sunIn({ point: BERLIN });

        const { day, passed } = seen.current as DaySun;
        expect([day.from, day.to]).toEqual([Date.parse('2026-09-03T22:00Z'), Date.parse('2026-09-04T22:00Z')]);
        expect(inBerlin(day.rises)).toEqual(['06:22']);
        expect(inBerlin(day.sets)).toEqual(['19:48']);
        expect(day.light).toBe(13 * HOUR + 26 * MINUTE);
        expect(day.place).toBe(BERLIN);
        expect(passed).toBeCloseTo((14 * 60 + 5) / (24 * 60), 6);
    });

    it('stands as high as the sun stands now, and moves with the minute', () => {
        // In Berlin the sun culminates at about 13:05 CEST, 44.5° high; an hour later it is about 42.8°.
        const { seen } = sunIn({ point: BERLIN });
        expect(Math.abs((seen.current as DaySun).height - 42.8)).toBeLessThan(1);

        vi.setSystemTime(Date.parse('2026-09-04T19:00Z'));
        pass(1000);
        expect((seen.current as DaySun).height).toBeLessThan(0);
    });

    it.each([
        ['the midnight sun', '2026-06-21T10:00Z', 24 * HOUR, (height: number) => height > 0],
        ['the polar night', '2026-12-21T10:00Z', 0, (height: number) => height < -0.833],
    ])('neither rises nor sets in %s', (_case, at, light, isUp) => {
        setDeviceClock(Date.parse(at), 'Europe/Oslo');
        const { seen } = sunIn({ point: TROMSO });

        const { day, height } = seen.current as DaySun;
        expect([day.rises, day.sets, day.light]).toEqual([[], [], light]);
        expect(isUp(height)).toBe(true);
    });

    it('is that of the calendar day in the zone of the widget, also when it changes', () => {
        // 01:30 on 5 September in Berlin is 19:30 on 4 September in New York.
        setDeviceClock(Date.parse('2026-09-04T23:30Z'));
        const { seen, change } = sunIn({ point: BERLIN });
        expect((seen.current as DaySun).day.from).toBe(Date.parse('2026-09-04T22:00Z'));

        change({ point: BERLIN, zone: 'America/New_York' });
        const { day, now } = seen.current as DaySun;
        expect([day.from, day.to, now.zone]).toEqual([
            Date.parse('2026-09-04T04:00Z'),
            Date.parse('2026-09-05T04:00Z'),
            'America/New_York',
        ]);
        // The Standort stays Berlin: its sun, on that day.
        expect(inBerlin(day.rises)).toEqual(['06:22']);
    });

    it.each([
        ['springs forward', '2026-03-29T10:00Z', 23],
        ['falls back', '2026-10-25T10:00Z', 25],
    ])('spans the whole day when the clock %s', (_case, at, hours) => {
        setDeviceClock(Date.parse(at));
        const { seen } = sunIn({ point: BERLIN });

        const { day, passed } = seen.current as DaySun;
        expect(day.to - day.from).toBe(hours * HOUR);
        expect(day.rises).toHaveLength(1);
        expect(day.sets).toHaveLength(1);
        expect(day.rises[0] - day.from).toBeGreaterThan(5 * HOUR);
        expect(day.to - day.sets[0]).toBeGreaterThan(3 * HOUR);
        expect(passed).toBeCloseTo((Date.parse(at) - day.from) / (hours * HOUR), 6);
    });
});

describe('without a sun', () => {
    it('is missing without a Standort', () => {
        expect(sunIn({ point: null }).seen.current).toBeNull();
    });

    it('is awaited while the Standort is', () => {
        const { seen, change } = sunIn({ point: undefined });
        expect(seen.current).toBeUndefined();

        change({ point: BERLIN });
        expect(seen.current?.day.place).toBe(BERLIN);
    });

    it.each([
        ['awaited', undefined],
        ['missing', null],
    ])('is awaited while the time is %s, with a Standort or without', (_case, zone) => {
        expect(sunIn({ point: BERLIN, zone }).seen.current).toBeUndefined();
        expect(sunIn({ point: null, zone }).seen.current).toBeUndefined();
    });
});

describe('keeping the sun', () => {
    it('keeps the sun of the day while the day and the place stay', () => {
        const { seen, change } = sunIn({ point: BERLIN });
        const { day } = seen.current as DaySun;

        pass(MINUTE);
        change({ point: BERLIN });
        expect(seen.current?.now.at).toBe(PRUEFMOMENT + MINUTE);
        expect(seen.current?.day).toBe(day);
    });

    it('works it out again for a new day and for a new place', () => {
        const { seen, change } = sunIn({ point: BERLIN });
        const { day } = seen.current as DaySun;

        vi.setSystemTime(Date.parse('2026-09-05T12:05Z'));
        pass(1000);
        const next = (seen.current as DaySun).day;
        expect(next).not.toBe(day);
        expect(next.from).toBe(day.to);

        change({ point: TROMSO });
        expect(seen.current?.day.place).toBe(TROMSO);
    });
});
