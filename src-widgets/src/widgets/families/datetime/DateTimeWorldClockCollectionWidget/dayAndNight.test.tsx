/**
 * Day and night of an Ort in the Weltzeit, rendered from raw data: the sun at the principal place of its zone decides
 * them, never a Standort. At night the time stands in the Neutralstufe; the Tagesleiste shows the Ort's calendar day in
 * the colours of its sky, or a neutral track where its zone has no principal place. Sunrise and sunset are the USNO's
 * („Complete Sun and Moon Data for One Day“, https://aa.usno.navy.mil/api/rstt/oneday, read on 6 December 2026, at the
 * principal places of the zones).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/dayAndNight.test
 */
import { Theme } from '@iobroker/gui-components';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { channelsOf } from '@/lib/helper/colorDerivation';
import { setDeviceClock } from '@/testing/deviceClock';
import { mountWorldClock } from '@/testing/worldClockScene';
import { resolveCollectionTheme } from '@/lib/theme/resolveCollectionTheme';
import { neutralColors } from '@/widgets/families/shared/neutralColors';

/** The Neutralstufe of the theme the widget draws in: the host's light theme without a user theme. */
const QUIET = neutralColors(resolveCollectionTheme(Theme('light'), undefined, {})).label;

const MINUTE = 60_000;

/** The Himmelstöne at the horizon, nine tenths strong: of the day and of the night. */
const DAY = 'rgba(98, 172, 240, 0.9)';
const NIGHT = 'rgba(36, 56, 140, 0.9)';

/** Lets time pass. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => setDeviceClock());

/** Whether the time of the first Ort stands in the Neutralstufe. */
function isDimmed(container: HTMLElement): boolean {
    const time = container.querySelector<HTMLElement>('[data-datetime-place="1"] [data-datetime-clock]');
    return JSON.stringify(channelsOf(getComputedStyle(time!).color)) === JSON.stringify(channelsOf(QUIET));
}

/** A Weltzeit with one Ort in a zone, at a moment. */
async function placeAt(zone: string, at: number, data: Record<string, unknown> = {}): Promise<HTMLElement> {
    setDeviceClock(at);
    const { container } = await mountWorldClock({ data: { ortAnzahl: 1, zeitzone1: zone, ...data } });
    return container;
}

describe('day and night of an Ort, by the sun at the principal place of its zone', () => {
    // 4 September 2026: Tokyo rises 05:15 and sets 18:05 (JST), New York 06:26 and 19:23 (EDT),
    // Sydney 06:10 and 17:39 (AEST); here in UTC.
    it.each<[string, string, string]>([
        ['Asia/Tokyo', '2026-09-03T20:15Z', '2026-09-04T09:05Z'],
        ['America/New_York', '2026-09-04T10:26Z', '2026-09-04T23:23Z'],
        ['Australia/Sydney', '2026-09-03T20:10Z', '2026-09-04T07:39Z'],
    ])('%s: the time is quiet from sunset to sunrise', async (zone, rise, set) => {
        const dimmed = [];
        for (const at of [Date.parse(rise) - MINUTE, Date.parse(rise) + MINUTE]) {
            dimmed.push(isDimmed(await placeAt(zone, at)));
        }
        for (const at of [Date.parse(set) - MINUTE, Date.parse(set) + MINUTE]) {
            dimmed.push(isDimmed(await placeAt(zone, at)));
        }

        expect(dimmed).toEqual([true, false, false, true]);
    });
});

describe('day and night where the sun neither rises nor sets, or where a zone has no principal place', () => {
    it.each<[string, string, string, boolean]>([
        // Troll: below the horizon all day on 21 June, above it all night on 21 December (lower transit 23:48 UTC).
        ['in the polar night, at noon', 'Antarctica/Troll', '2026-06-21T12:00Z', true],
        ['in the polar day, at midnight', 'Antarctica/Troll', '2026-12-21T23:48Z', false],
        // Godthab, the old name of Nuuk: on 21 June it sets 02:04 and rises 04:53, on 21 December 13:22 to 17:28 (UTC).
        ['under an old name, in a short summer night', 'America/Godthab', '2026-06-21T03:30Z', true],
        ['under an old name, on a short winter day', 'America/Godthab', '2026-12-21T15:00Z', false],
        // Without a principal place it is never night, not even at 23:30 there.
        ['in UTC', 'UTC', '2026-09-04T23:30Z', false],
        ['in an Etc zone', 'Etc/GMT+5', '2026-09-05T04:30Z', false],
    ])('%s (%s) the time is quiet: %s', async (_case, zone, at, dimmed) => {
        expect(isDimmed(await placeAt(zone, Date.parse(at)))).toBe(dimmed);
    });

    it('keeps the time in its Werttext at night where dimming is off', async () => {
        expect(isDimmed(await placeAt('Asia/Tokyo', Date.parse('2026-09-04T12:05Z'), { nachtsAbdunkeln: false }))).toBe(
            false,
        );
    });

    it('takes the principal place of the widget’s zone for an Ort without one, never the Standort', async () => {
        // 21:05 in Tokyo is night there, 14:05 in Berlin (the Standort) is day.
        setDeviceClock();
        const { container } = await mountWorldClock({ data: { ortAnzahl: 1, zeitzone: 'Asia/Tokyo' } });

        expect(isDimmed(container)).toBe(true);
    });
});

/** What the Tagesleiste of the first Ort shows: its sky's colours, a track, where the Jetzt-Marke stands (%). */
function stripOf(container: HTMLElement): { sky?: string[]; track: boolean; mark?: number } {
    const line = container.querySelector<HTMLElement>('[data-datetime-place="1"]')!;
    const sky = line.querySelector<HTMLElement>('[data-datetime-sky]');
    const mark = line.querySelector<HTMLElement>('[data-datetime-now]');
    return {
        ...(sky && { sky: [...sky.style.backgroundImage.matchAll(/rgba\([^)]*\)/g)].map(([color]) => color) }),
        track: !!line.querySelector('[data-datetime-track]'),
        ...(mark && { mark: Number.parseFloat(mark.style.left) }),
    };
}

describe('the Tagesleiste of an Ort', () => {
    it('is the calendar day of the Ort in the colours of its sky, the Jetzt-Marke where the day has come to', async () => {
        // 21:05 in Tokyo: its midnight is night, its noon day.
        const { sky, track, mark } = stripOf(await placeAt('Asia/Tokyo', Date.parse('2026-09-04T12:05Z')));

        expect(sky).toHaveLength(97);
        expect([sky?.[0], sky?.[48], sky?.[96]]).toEqual([NIGHT, DAY, NIGHT]);
        // Tokyo sets at 18:05: at 17:00 it is still day, at 19:00 no longer.
        expect(sky?.[68]).toBe(DAY);
        expect(sky?.[76]).not.toBe(DAY);
        expect(track).toBe(false);
        expect(mark).toBeCloseTo(((21 * 60 + 5) / (24 * 60)) * 100, 6);
    });

    it.each<[string, string, number]>([
        ['UTC', '2026-09-04T23:30Z', 23.5],
        ['Etc/GMT+5', '2026-09-04T23:30Z', 18.5],
    ])('is a neutral track with the Jetzt-Marke where %s has no principal place', async (zone, at, hours) => {
        expect(stripOf(await placeAt(zone, Date.parse(at)))).toEqual({ track: true, mark: (hours / 24) * 100 });
    });

    it('is only room where the Ort has no time', async () => {
        expect(stripOf(await placeAt('Mars/Olympus_Mons', Date.parse('2026-09-04T12:05Z')))).toEqual({ track: false });
    });

    it('is not there where it is switched off', async () => {
        const container = await placeAt('Asia/Tokyo', Date.parse('2026-09-04T12:05Z'), { tagesleisteZeigen: false });

        expect(stripOf(container)).toEqual({ track: false });
    });

    it('moves its Jetzt-Marke each minute, and the time turns quiet at the minute the sun sets', async () => {
        // 18:04 in Tokyo, a minute before sunset.
        const container = await placeAt('Asia/Tokyo', Date.parse('2026-09-04T09:04Z'));
        const before = stripOf(container).mark;

        pass(2 * MINUTE);

        expect(stripOf(container).mark).toBeCloseTo(before! + ((2 * MINUTE) / (24 * 60 * MINUTE)) * 100, 6);
        expect(isDimmed(container)).toBe(true);
    });
});
