/**
 * The sky of the 24-hour ring and the sun in its centre, rendered from raw data: day, dusk and night by the height of
 * the sun at the Standort, sunrise and sunset as in the Tagesblick, and what stands without a Standort. The times are
 * the USNO's (`widgets/families/datetime/shared/sun.test`).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringSun.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayRing } from '@/testing/dayRingScene';
import type { DateTimeScene } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { panelNote } from '@/testing/panelNote';
import DateTimeDayRingCollectionWidget from './DateTimeDayRingCollectionWidget';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Himmelstöne at the horizon, nine tenths strong: of the day and of the night. */
const DAY = 'rgba(98, 172, 240, 0.9)';
const NIGHT = 'rgba(36, 56, 140, 0.9)';

/** The colours of the sky around the ring, from midnight at the bottom clockwise; none without a sky. */
function skyOf(container: HTMLElement): string[] | undefined {
    const sky = container.querySelector<HTMLElement>('[data-datetime-sky]');
    return sky ? [...sky.style.backgroundImage.matchAll(/rgba\([^)]*\)/g)].map(([color]) => color) : undefined;
}

/** What one sees of the sun: nothing while its room is empty, `undefined` without a sun line. */
function sunOf(container: HTMLElement): string | undefined {
    const sun = container.querySelector<HTMLElement>('[data-datetime-sun]');
    return sun?.style.visibility === 'hidden' ? '' : sun?.textContent.replace(/\s+/g, ' ').trim();
}

const BERLIN = '06:22 19:48';
const SYDNEY = { standortBreite: '-33.87', standortLaenge: '151.21' };
const TROLL = { latitude: -72.01, longitude: 2.53 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };

describe('the sky of the ring', () => {
    it('is that of the day at noon at the top and of the night at midnight at the bottom, in 96 quarters of an hour', async () => {
        const { container } = await mountDayRing();
        const sky = skyOf(container);

        expect(sky).toHaveLength(97);
        expect([sky?.[0], sky?.[48], sky?.[96]]).toEqual([NIGHT, DAY, NIGHT]);
        // The sun goes down at 19:48: at 18:00 it is still day, at 20:00 no longer.
        expect(sky?.[72]).toBe(DAY);
        expect(sky?.[80]).not.toBe(DAY);
    });

    it('goes by the clock in the zone of the widget, the sun by the Standort', async () => {
        // Berlin seen on a clock in Tokyo: noon there is 5:00 in Berlin, 21:00 there is 14:00 in Berlin.
        const { container } = await mountDayRing({ data: { zeitzone: 'Asia/Tokyo' } });
        const sky = skyOf(container);

        expect(sky?.[48]).not.toBe(DAY);
        expect(sky?.[84]).toBe(DAY);
    });

    it('is that of the Standort of the widget before ioBroker’s', async () => {
        const { container } = await mountDayRing({ data: SYDNEY });
        const sky = skyOf(container);

        // Sydney's day on a clock in Berlin: the sun sets there at 09:39 Berlin time.
        expect(sky?.[8]).toBe(DAY);
        expect(sky?.[48]).toBe(NIGHT);
    });

    it('stays when sunrise and sunset are switched off, and only their line goes', async () => {
        const { container } = await mountDayRing({ data: { sonnenzeitenZeigen: false } });

        expect(skyOf(container)).toHaveLength(97);
        expect(sunOf(container)).toBeUndefined();
    });

    it('keeps the Jetzt-Marke above it', async () => {
        const { container } = await mountDayRing();
        const ring = container.querySelector('[data-datetime-ring]') as HTMLElement;
        const order = [...ring.querySelectorAll('[data-datetime-sky], [data-datetime-now]')].map(element =>
            element.hasAttribute('data-datetime-sky') ? 'sky' : 'mark',
        );

        expect(order).toEqual(['sky', 'mark']);
    });
});

describe('the sun in the centre of the ring', () => {
    it('names sunrise and sunset of the day at the place in ioBroker', async () => {
        const { container } = await mountDayRing();

        expect(sunOf(container)).toBe(BERLIN);
    });

    it('stays that of the day after the sun has set', async () => {
        setDeviceClock(Date.parse('2026-09-04T21:30Z'));
        const { container } = await mountDayRing();

        expect(sunOf(container)).toBe(BERLIN);
    });

    it('is written in the language and the Stundenformat of the widget', async () => {
        const { container } = await mountDayRing({ lang: 'en' });

        expect(sunOf(container)).toBe('6:22 AM 7:48 PM');
    });

    it.each([
        ['the midnight sun', '2026-12-21T10:00Z', 'datetime_polartag'],
        ['the polar night', '2026-06-21T10:00Z', 'datetime_polarnacht'],
    ])('names %s in Antarctica/Troll, under a sky that has it', async (_case, at, name) => {
        setDeviceClock(Date.parse(at));
        const { container } = await mountDayRing({ data: { zeitzone: 'Antarctica/Troll' }, system: TROLL });
        const sky = skyOf(container);

        expect(sunOf(container)).toBe(name);
        // Never night under the midnight sun, never day in the polar night.
        expect(sky).not.toContain(name === 'datetime_polartag' ? NIGHT : DAY);
        expect(sky).toHaveLength(97);
    });

    it('shows the next of two sunsets, then the last', async () => {
        const seen: (string | undefined)[] = [];
        for (const at of ['2026-07-26T22:05Z', '2026-07-27T10:00Z', '2026-07-27T21:59:30Z']) {
            setDeviceClock(Date.parse(at));
            const { container } = await mountDayRing({ system: TROMSO });
            seen.push(sunOf(container)?.split(' ')[1]);
        }

        // USNO: 00:13 and 23:59, good to two minutes where the sun grazes the horizon.
        expect(seen[0]).toMatch(/^00:1\d$/);
        expect(seen.slice(1)).toEqual([expect.stringMatching(/^23:5\d$/), seen[1]]);
    });

    it('says „–“ where only one of them is missing', async () => {
        setDeviceClock(Date.parse('2026-05-16T10:00Z'));
        const { container } = await mountDayRing({ system: TROMSO });

        expect(sunOf(container)).toMatch(/^01:3\d –$/);
    });
});

describe('the ring without a Standort', () => {
    /** What stands of the ring besides its sky and its sun. */
    const restOf = (container: HTMLElement): unknown => ({
        track: !!container.querySelector('[data-datetime-track]'),
        hours: container.querySelectorAll('[data-datetime-hour]').length,
        mark: !!container.querySelector('[data-datetime-now]'),
        clock: container.querySelector('[data-datetime-clock]')?.textContent,
    });
    const REST = { track: true, hours: 4, mark: true, clock: '14:05' };

    it('shows its neutral track and no sun line at all where ioBroker has none', async () => {
        const { container } = await mountDayRing({ system: {} });
        pass(5000);

        expect(skyOf(container)).toBeUndefined();
        expect(sunOf(container)).toBeUndefined();
        expect(restOf(container)).toEqual(REST);
    });

    const invalid: [string, DateTimeScene][] = [
        ['incomplete', { data: { standortBreite: '52.52' } }],
        ['not on the earth', { data: { standortBreite: 52.52, standortLaenge: 181 } }],
        [
            'bound to nothing',
            {
                data: { standortBreite: 'null', standortLaenge: 'null' },
                stored: { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' },
            },
        ],
    ];
    it.each(invalid)(
        'shows its neutral track and „–“ for the sun where that of the widget is %s, never ioBroker’s',
        async (_case, scene) => {
            const { container } = await mountDayRing(scene);
            expect([skyOf(container), sunOf(container)]).toEqual([undefined, '']);

            pass(5000);
            expect([skyOf(container), sunOf(container)]).toEqual([undefined, '– –']);
            expect(restOf(container)).toEqual(REST);
        },
    );

    it('keeps the sizes of what it shows while the Standort of the widget is awaited or cannot be used', async () => {
        const sizes = (container: HTMLElement): string[] =>
            ['clock', 'date', 'sun'].map(
                part => container.querySelector<HTMLElement>(`[data-datetime-${part}]`)?.style.fontSize ?? 'none',
            );
        const clockSize = (container: HTMLElement): string =>
            getComputedStyle(container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement).fontSize;
        const { container, update } = await mountDayRing({ data: SYDNEY, box: { width: 300, height: 300 } });
        const shown = [...sizes(container), clockSize(container)];

        for (const scene of [invalid[0][1], invalid[2][1]]) {
            await update(scene);
            expect([...sizes(container), clockSize(container)]).toEqual(shown);
        }
    });

    it('shows its neutral track and leaves the sun’s room empty while a bound one is awaited', async () => {
        const stored = { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' };
        const { container, update } = await mountDayRing({
            data: { standortBreite: 'undefined', standortLaenge: 'undefined' },
            stored,
        });
        expect([skyOf(container), sunOf(container)]).toEqual([undefined, '']);
        expect(container.querySelector('[data-datetime-track]')).not.toBeNull();

        await update({ data: SYDNEY });
        expect(skyOf(container)).toHaveLength(97);
        expect(sunOf(container)).toMatch(/^22:09 09:39$/);
    });

    it('shows its neutral track and leaves the sun’s room empty without a time', async () => {
        const { container } = await mountDayRing({ data: { zeitzone: 'Mars/Olympus_Mons' } });
        pass(5000);

        expect([skyOf(container), sunOf(container)]).toEqual([undefined, '']);
    });
});

describe('the note on the Standort', () => {
    const noteOn = (): (() => string | undefined) => panelNote(DateTimeDayRingCollectionWidget, 'standort');

    it.each<[string, Record<string, unknown>]>([
        ['the ring', {}],
        ['the ring without sunrise and sunset', { sonnenzeitenZeigen: false }],
    ])('tells the panel of %s that ioBroker has none', async (_case, data) => {
        const note = noteOn();
        await mountDayRing({ data, system: {}, editMode: true });
        pass(5000);

        expect(note()).toBe('datetime_ausfall_standort_fehlt');
    });

    it('is not there for the clock face', async () => {
        const note = noteOn();
        await mountDayRing({ data: { darstellung: 'zifferblatt' }, system: {}, editMode: true });
        pass(5000);

        expect(note()).toBeUndefined();
    });
});
