/**
 * The Darstellung Mond of Sonne & Mond, rendered from raw data: the Mondbild with its Kennzeilen — the phase name of
 * the day, the light and the age, moonrise and moonset of the calendar day in the Zone des Widgets and its
 * Stundenformat, the next full and new moon in its Datumsformat —, the days without a moonrise or moonset, the widget
 * without a Standort and what a screen reader gets. Without a catalog the keys stand for their texts.
 *
 * @module DateTimeSunMoonCollectionWidget/moon.test
 * @remarks
 * Moonrise, moonset and the main phases against the U.S. Naval Observatory (aa.usno.navy.mil, `rstt/oneday` and
 * `moon/phases/date`, fetched 2026-12-11): Berlin 52.52° N 13.405° E on 4 September 2026 — last quarter 07:51 UTC,
 * moonset 15:57 and moonrise 22:28 CEST, 49 % lit; new moon 11 September, full moon 26 September —, Berlin on
 * 6 September 2026 — no moonrise, moonset 17:50 CEST —, Tromsø 69.65° N 18.96° E on 15 June 2026 — continuously above
 * the horizon. The family's calculation is good to three minutes (`lib/datetime/moonTimes`): times are compared so.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { moonInk, moonPhase } from '../lib/datetime/moon';
import { mountSunMoon } from '../lib/testing/sunMoonScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { readAloud } from '../lib/testing/readAloud';
import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** Without an Inhaltsabstand, in a box that holds everything. */
const BARE = { inhaltsabstand: 0 };
const LARGE = { width: 520, height: 520 };

const TROMSO = { latitude: 69.65, longitude: 18.96 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };

const textOf = (container: ParentNode, part: string): string[] =>
    [...container.querySelectorAll(`[data-datetime-moon-${part}]`)].map(element =>
        (element.textContent ?? '').replace(/[\u202f\u00a0]/g, ' '),
    );

/** The minutes of the day of a time in a text („22:28“, „4:28 PM“). */
function minutesIn(text: string): number[] {
    return [...text.matchAll(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/g)].map(([, hours, minutes, period]) => {
        const hour = (Number(hours) % (period ? 12 : 24)) + (period === 'PM' ? 12 : 0);
        return hour * 60 + Number(minutes);
    });
}

/** Whether the times in a text are those given, to three minutes. */
const expectTimes = (text: string, ...expected: string[]): void => {
    const found = minutesIn(text);
    const wanted = expected.flatMap(minutesIn);
    expect(found).toHaveLength(wanted.length);
    found.forEach((minutes, index) => expect(Math.abs(minutes - wanted[index])).toBeLessThanOrEqual(3));
};

const mount = (scene: DateTimeScene = {}): ReturnType<typeof mountSunMoon> =>
    mountSunMoon({ box: LARGE, ...scene, data: { ...BARE, ...scene.data } });

describe('the Kennzeilen of a day in Berlin', () => {
    it('name the phase of the day, the light and the age', async () => {
        const { container } = await mount();

        expect(textOf(container, 'name')).toEqual(['datetime_mond_letztes_viertel']);
        const [light] = textOf(container, 'light');
        // Last quarter at 07:51 UTC: half of it lit then, a little less four hours later.
        expect(light).toMatch(/^datetime_mond_beleuchtet\(4[6-9] %\) · datetime_mond_alter\(23\|29,5\)$/);
    });

    it('show moonrise and moonset of the calendar day', async () => {
        const { container } = await mount();
        const [times] = textOf(container, 'times');

        expectTimes(times, '22:28', '15:57');
    });

    it('name the next new and full moon, the earlier first, in the Datumsformat of the widget', async () => {
        const { container, update } = await mount();
        expect(textOf(container, 'phase')).toEqual([
            'datetime_mond_neumondFreitag, 11. September',
            'datetime_mond_vollmondSamstag, 26. September',
        ]);

        await update({ data: { ...BARE, datumsformat: 'langJahr' } });
        expect(textOf(container, 'phase')[1]).toContain('26. September 2026');
    });

    it('write the times in the Zone des Widgets and its Stundenformat, of its calendar day', async () => {
        // 08:05 in New York: its day runs from 04:00 to 04:00 UTC; the moon over Berlin sets at 13:57 and rises at
        // 20:28 UTC on it.
        const { container } = await mount({
            data: { zeitzone: 'America/New_York', stundenformat: 'h12' },
            lang: 'en',
        });
        const [times] = textOf(container, 'times');

        expect(times).toMatch(/AM/);
        expectTimes(times, '4:28 PM', '9:57 AM');
    });
});

describe('a day without moonrise or moonset', () => {
    it('says that there is no moonrise instead of a time', async () => {
        setDeviceClock(Date.parse('2026-09-06T10:00:00Z'));
        const { container } = await mount();
        const [times] = textOf(container, 'times');

        expect(times).toContain('datetime_kein_mondaufgang');
        expectTimes(times, '17:50');
    });

    it('says that the moon stays above the horizon all day near the pole', async () => {
        setDeviceClock(Date.parse('2026-06-15T10:00:00Z'), 'Europe/Oslo');
        const { container } = await mount({ system: TROMSO });

        expect(textOf(container, 'times')).toEqual(['datetime_mond_ganztags_auf']);
    });
});

describe('without a Standort', () => {
    it('shows the moon, its phase, its light and the next phases, but no moonrise and moonset', async () => {
        const { container } = await mount({ system: {} });
        pass(5000);

        expect(container.querySelector('[data-datetime-moon-view]')).not.toBeNull();
        expect(textOf(container, 'name')).toEqual(['datetime_mond_letztes_viertel']);
        expect(textOf(container, 'light')).toHaveLength(1);
        expect(textOf(container, 'phase')).toHaveLength(2);
        expect(container.querySelector('[data-datetime-moon-times]')).toBeNull();
    });

    it('tells the panel that moonrise and moonset need one, but not while one types', async () => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        await mount({ system: {}, editMode: true });
        expect(note()).toBeUndefined();

        pass(5000);
        expect(note()).toBe('datetime_platz_standort(datetime_mondzeiten)');
    });

    // Until its picture stands (happy-dom draws none) the crescent, in dark ink on the light card.
    it('shows the moon as it stands in the north; from Sydney turned round', async () => {
        const phase = moonPhase(Date.now());
        const inkOf = async (system: DateTimeScene['system']): Promise<string | null | undefined> => {
            const { container } = await mount({ system });
            pass(5000);
            return container.querySelector('[data-datetime-moon-view] path')?.getAttribute('d');
        };

        expect(await inkOf({})).toBe(moonInk(phase, { south: false, dark: true }));
        expect(await inkOf(SYDNEY)).toBe(moonInk(phase, { south: true, dark: true }));
    });
});

it('reads the drawn picture as the phase with its light, and moonrise and moonset in words', async () => {
    const { container } = await mount();
    const heard = readAloud(container).map(text => text.replace(/[\u202f\u00a0]/g, ' '));

    expect(heard[0]).toMatch(/^datetime_mond_letztes_viertel, datetime_mond_beleuchtet\(4[6-9] %\)$/);
    const times = heard.find(text => text.startsWith('datetime_vorlesen_mondaufgang'));
    expect(times).toMatch(/^datetime_vorlesen_mondaufgang\(.+\), datetime_vorlesen_monduntergang\(.+\)$/);
    expectTimes(times!, '22:28', '15:57');
});

it('reads a day without moonrise in words', async () => {
    setDeviceClock(Date.parse('2026-09-06T10:00:00Z'));
    const { container } = await mount();

    expect(readAloud(container).some(text => text.startsWith('datetime_vorlesen_kein_mondaufgang, '))).toBe(true);
});

describe.each(['mondzyklus', 'kompass'])('the Darstellung %s, which is not there yet', darstellung => {
    it('shows a dash and tells the panel', async () => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        const { container } = await mount({ data: { darstellung }, editMode: true });

        expect(container.querySelector('[data-datetime-view-to-come]')?.textContent).toBe('–');
        expect(container.querySelector('[data-datetime-moon-view]')).toBeNull();
        expect(note()).toBe('datetime_darstellung_folgt');
    });
});
