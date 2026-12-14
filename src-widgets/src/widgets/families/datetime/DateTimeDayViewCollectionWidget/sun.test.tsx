/**
 * Sunrise, sunset and the length of the day in the Tagesblick, rendered from raw data. The times are the
 * USNO's (`widgets/families/datetime/shared/sun.test`).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/sun.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayView, type DayViewScene } from '@/testing/dayViewScene';
import { setDeviceClock } from '@/testing/deviceClock';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** What one sees of the sun: nothing while its place is empty, `undefined` without a place. */
function sunOf(container: HTMLElement): string | undefined {
    const sun = container.querySelector<HTMLElement>('[data-datetime-sun]');
    return sun?.style.visibility === 'hidden' ? '' : sun?.textContent.replace(/\s+/g, ' ').trim();
}

const clockSize = (container: HTMLElement): string =>
    getComputedStyle(container.querySelector('[data-datetime-digit]')?.parentElement as HTMLElement).fontSize;

const BERLIN = '06:22 19:48 13 Std. 26 Min.';
const SYDNEY = { standortBreite: '-33.87', standortLaenge: '151.21' };
const TROMSO = { latitude: 69.65, longitude: 18.96 };

describe('the sun in the Tagesblick', () => {
    it('is that of the place in ioBroker, as a placed widget starts', async () => {
        const { container } = await mountDayView();

        expect(sunOf(container)).toBe(BERLIN);
    });

    it('stays that of the day after the sun has set', async () => {
        setDeviceClock(Date.parse('2026-09-04T21:30Z'));
        const { container } = await mountDayView();

        expect(sunOf(container)).toBe(BERLIN);
    });

    it('is written in the language and the Stundenformat of the widget', async () => {
        const { container } = await mountDayView({ lang: 'en' });

        expect(sunOf(container)).toBe('6:22 AM 7:48 PM 13 hr 26 min');
    });

    it('goes where it would be too small to read, and leaves its room to the time', async () => {
        const box = { width: 360, height: 80 };
        const data = { kalenderwocheZeigen: false };
        const { container, update } = await mountDayView({ data, box });
        const size = clockSize(container);
        expect(sunOf(container)).toBeUndefined();

        await update({ data: { ...data, sonnendarstellung: 'keine' } });
        expect(clockSize(container)).toBe(size);
    });

    it('is gone with its Darstellung', async () => {
        const { container } = await mountDayView({ data: { sonnendarstellung: 'keine' } });

        expect(sunOf(container)).toBeUndefined();
    });
});

describe('a day without a sunrise and a sunset', () => {
    it.each([
        ['the midnight sun', '2026-06-21T10:00Z', 'datetime_polartag'],
        ['the polar night', '2026-12-21T10:00Z', 'datetime_polarnacht'],
    ])('names %s, without the length of the day', async (_case, at, name) => {
        setDeviceClock(Date.parse(at));
        const { container } = await mountDayView({ system: TROMSO });

        expect(sunOf(container)).toBe(name);
    });

    it('says „–“ where only one of them is missing', async () => {
        setDeviceClock(Date.parse('2026-05-16T10:00Z'));
        const { container } = await mountDayView({ system: TROMSO });

        expect(sunOf(container)).toMatch(/^01:3\d – 22 Std\. \d+ Min\.$/);
    });

    it('shows the next of two sunsets, then the last', async () => {
        const seen: (string | undefined)[] = [];
        for (const at of ['2026-07-26T22:05Z', '2026-07-27T10:00Z', '2026-07-27T21:59:30Z']) {
            setDeviceClock(Date.parse(at));
            const { container } = await mountDayView({ system: TROMSO });
            seen.push(sunOf(container)?.split(' ')[1]);
        }

        // USNO: 00:13 and 23:59, good to two minutes where the sun grazes the horizon.
        expect(seen[0]).toMatch(/^00:1\d$/);
        expect(seen.slice(1)).toEqual([expect.stringMatching(/^23:5\d$/), seen[1]]);
    });
});

describe('the Standort', () => {
    it.each([
        ['as text', { latitude: '52.52', longitude: '13.405' }],
        ['with a comma', { latitude: '52,52', longitude: '13,405' }],
    ])('in ioBroker may be stored %s', async (_case, system) => {
        const { container } = await mountDayView({ system });

        expect(sunOf(container)).toBe(BERLIN);
    });

    it.each([
        ['as text', SYDNEY],
        ['with a comma', { standortBreite: '-33,87', standortLaenge: '151,21' }],
        ['as numbers', { standortBreite: -33.87, standortLaenge: 151.21 }],
    ])('of the widget comes first, stored %s', async (_case, data) => {
        const { container } = await mountDayView({ data });

        expect(sunOf(container)).toMatch(/^22:09 09:39 /);
    });

    it('may come from a binding, and nothing flashes up until it arrives', async () => {
        const stored = { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' };
        const { container, update } = await mountDayView({
            data: { standortBreite: 'undefined', standortLaenge: 'undefined' },
            stored,
        });
        expect(sunOf(container)).toBe('');

        await update({ data: SYDNEY });
        expect(sunOf(container)).toMatch(/^22:09 09:39 /);
    });

    it.each([
        ['empty', {}],
        ['emptied', { latitude: '', longitude: '' }],
        ['0/0, as the admin’s assistant stores empty fields', { latitude: 0, longitude: 0 }],
        ['no number', { latitude: 'Berlin', longitude: '' }],
        ['not on the earth', { latitude: 91, longitude: 13 }],
        ['incomplete', { latitude: 52.52 }],
    ])('leaves the sun out, and its room to the time, where ioBroker’s is %s', async (_case, system) => {
        const { container, update } = await mountDayView({ system, box: { width: 480, height: 160 } });
        expect(sunOf(container)).toBeUndefined();
        const alone = parseFloat(clockSize(container));

        await update({ system: TROMSO });
        expect(parseFloat(clockSize(container))).toBeLessThan(alone);
    });

    const without: [string, DayViewScene][] = [
        ['incomplete', { data: { standortBreite: '52.52' } }],
        ['no number', { data: { standortBreite: 'Berlin', standortLaenge: '13' } }],
        ['not on the earth', { data: { standortBreite: 52.52, standortLaenge: 181 } }],
        ['0/0', { data: { standortBreite: 0, standortLaenge: 0 } }],
        [
            'bound to nothing',
            {
                data: { standortBreite: 'null', standortLaenge: 'null' },
                stored: { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' },
            },
        ],
        [
            'bound to empty texts',
            {
                data: { standortBreite: '', standortLaenge: '' },
                stored: { standortBreite: '{gps.lat}', standortLaenge: '{gps.lon}' },
            },
        ],
    ];
    it.each(without)('of the widget never becomes ioBroker’s when it is %s', async (_case, scene) => {
        const box = { width: 480, height: 160 };
        const { container, update } = await mountDayView({ box });
        const size = clockSize(container);

        await update(scene);
        expect([sunOf(container), clockSize(container)]).toEqual(['', size]);

        pass(5000);
        expect([sunOf(container), clockSize(container)]).toEqual(['– –', size]);
    });

    it('does not matter to the time, nor does the sun without one', async () => {
        const { container } = await mountDayView({ data: { zeitzone: 'nowhere' } });
        pass(5000);

        expect(sunOf(container)).toBe('');
    });
});
