/**
 * What a screen reader gets of the Tagesblick: what is to be seen, written out, and never of itself.
 *
 * @module DateTimeDayViewCollectionWidget/readAloud.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_IDS } from '../lib/testing/calendarSource';
import { mountDayView, type DayViewScene } from '../lib/testing/dayViewScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { LANGUAGES, speak } from '../lib/testing/hostLanguage';
import { readAloud } from '../lib/testing/readAloud';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The time alone. */
const CLOCK = { datumZeigen: false, sonnendarstellung: 'keine' };

/** Everything one hears of a Tagesblick; `after` so many ms. */
async function heard(scene: DayViewScene, lang = 'de', after = 0): Promise<string[]> {
    speak(lang);
    const { container } = await mountDayView({ ...scene, lang });
    pass(after);
    return readAloud(container);
}

describe('the time of day', () => {
    it.each<[string, DayViewScene]>([
        ['as it is placed', { data: CLOCK }],
        ['with seconds', { data: { ...CLOCK, sekundenZeigen: true } }],
        ['with hours above minutes', { data: CLOCK, box: { width: 216, height: 576 } }],
        ['in the tile', { data: { ...CLOCK, sekundenZeigen: true }, box: { width: 100, height: 40 } }],
    ])('is one text without seconds, %s', async (_case, scene) => {
        expect(await heard(scene)).toEqual(['14:05']);
        expect(await heard(scene, 'en')).toEqual(['2:05 PM']);
    });

    it('is said to be missing, and nothing while it loads', async () => {
        const scene = { data: { zeitzone: 'nowhere' } };

        expect(await heard(scene)).toEqual([]);
        expect(await heard(scene, 'de', 5000)).toEqual(['Keine Uhrzeit']);
        expect(await heard(scene, 'en', 5000)).toEqual(['No time']);
    });
});

describe('the date', () => {
    /** The date and what stands beside it. */
    const DATE = { sonnendarstellung: 'keine', kalenderwocheZeigen: false, mondZeigen: false };

    it.each<[string, DayViewScene]>([
        ['in the format it starts with', {}],
        ['in another', { data: { datumsformat: 'kurz' } }],
        ['by a pattern', { data: { datumsformat: 'muster', datumsmuster: 'DD-MMM' } }],
        ['shortened', { box: { width: 250, height: 400 } }],
    ])('is the whole one, %s', async (_case, scene) => {
        const whole = { ...scene, data: { ...DATE, ...scene.data } };

        expect(await heard(whole)).toEqual(['14:05', 'Freitag, 4. September 2026']);
        expect(await heard(whole, 'en')).toEqual(['2:05 PM', 'Friday, September 4, 2026']);
    });

    it('is followed by the calendar week and the phase of the moon', async () => {
        const scene = { data: { sonnendarstellung: 'keine' } };

        expect((await heard(scene))[1]).toBe('Freitag, 4. September 2026, Kalenderwoche 36, Abnehmender Halbmond');
        expect((await heard(scene, 'en'))[1]).toBe('Friday, September 4, 2026, Calendar week 36, Last quarter moon');
    });
});

describe('the sun', () => {
    /** The time is its own text. */
    const SUN = { datumZeigen: false };
    const TROMSO = { latitude: 69.65, longitude: 18.96 };

    it.each(['tageskurve', 'himmelsband', 'himmel'])(
        'is sunrise, sunset and the length of the day, whatever is drawn (%s)',
        async sonnendarstellung => {
            const scene = { data: { ...SUN, sonnendarstellung } };

            expect(await heard(scene)).toEqual([
                '14:05',
                'Sonnenaufgang 06:22, Sonnenuntergang 19:48, Tageslänge 13 Stunden 26 Minuten',
            ]);
            expect(await heard(scene, 'en')).toEqual([
                '2:05 PM',
                'Sunrise 6:22 AM, sunset 7:48 PM, length of the day 13 hours 26 minutes',
            ]);
        },
    );

    it.each([
        ['2026-05-16T10:00Z', /^Sonnenaufgang 01:3\d, kein Sonnenuntergang, Tageslänge 22 Stunden \d+ Minuten$/],
        ['2026-06-21T10:00Z', /^Polartag$/],
        ['2026-12-21T10:00Z', /^Polarnacht$/],
    ])('is said to be missing in words (%s)', async (at, text) => {
        setDeviceClock(Date.parse(at));

        expect((await heard({ data: SUN, system: TROMSO }))[1]).toMatch(text);
    });

    it('is unknown without a usable place, and nothing while it is awaited', async () => {
        const scene = { data: { ...SUN, standortBreite: '95', standortLaenge: '13' } };

        expect(await heard(scene)).toEqual(['14:05']);
        expect(await heard(scene, 'de', 5000)).toEqual(['14:05', 'Sonnenzeiten unbekannt']);
        expect(await heard(scene, 'en', 5000)).toEqual(['2:05 PM', 'Times of sunrise and sunset unknown']);
    });
});

describe('the appointments and the holiday', () => {
    const CHOSEN = { ...CLOCK, termine: APPOINTMENTS_ID };
    const HOLIDAY = {
        feiertagName: HOLIDAY_IDS.name,
        feiertagDatum: HOLIDAY_IDS.date,
        feiertagHeute: HOLIDAY_IDS.today,
    };
    const listed = (appointments: unknown[]): DayViewScene['values'] => ({
        [`${APPOINTMENTS_ID}.val`]: JSON.stringify(appointments),
        [`${APPOINTMENTS_ID}.ts`]: PRUEFMOMENT,
    });
    const LONG = 'Elternabend der dritten Klasse in der Aula, bitte das Formular für die Klassenfahrt mitbringen';

    /** The list as it is read: its name and its entries. */
    async function listOf(scene: DayViewScene, lang = 'de', after = 0): Promise<(string | null | string[])[]> {
        speak(lang);
        const { container } = await mountDayView({ ...scene, lang });
        pass(after);
        return [...container.querySelectorAll('[role="list"]')].map(list => [
            list.getAttribute('aria-label') ?? '',
            ...Array.from(list.querySelectorAll('[role="listitem"]'), item => readAloud(item).join(' | ')),
        ]);
    }

    it('are one list with their whole titles', async () => {
        const scene = {
            data: { ...CHOSEN, ...HOLIDAY },
            box: { width: 320, height: 480 },
            values: {
                ...listed([
                    { event: LONG, _date: '2026-09-10T07:05:00.000Z' },
                    { event: 'Urlaub', _date: '2026-09-03', _end: '2026-12-11' },
                ]),
                [`${HOLIDAY_IDS.name}.val`]: 'Tag der Deutschen Einheit',
                [`${HOLIDAY_IDS.date}.val`]: '03.10.2026',
                [`${HOLIDAY_IDS.today}.val`]: '',
            },
        };

        expect(await listOf(scene)).toEqual([
            [
                'Termine',
                `Donnerstag, 09:05, ${LONG}`,
                'bis 10. Dezember, Urlaub',
                'Samstag, 3. Oktober, Tag der Deutschen Einheit',
            ],
        ]);
        expect(await listOf(scene, 'en')).toEqual([
            [
                'Appointments',
                `Thursday, 9:05 AM, ${LONG}`,
                'until December 10, Urlaub',
                'Saturday, October 3, Tag der Deutschen Einheit',
            ],
        ]);
    });

    it.each([
        ['nothing is on', listed([]), 'Heute steht nichts an', 'Nothing on today'],
        ['they are unknown', {}, 'Termine unbekannt', 'Appointments unknown'],
    ])('say that %s', async (_case, values, german, english) => {
        const scene = { data: CHOSEN, values };

        expect(await listOf(scene, 'de', 5000)).toEqual([['Termine', german]]);
        expect(await listOf(scene, 'en', 5000)).toEqual([['Appointments', english]]);
    });

    it('are no list while they are awaited', async () => {
        expect(await listOf({ data: CHOSEN })).toEqual([]);
    });
});

describe('the button over the whole surface', () => {
    const SMALL: DayViewScene = { box: { width: 100, height: 40 } };
    const buttonOf = (container: HTMLElement): HTMLElement => container.querySelector('button') as HTMLElement;
    const descriptionOf = (container: HTMLElement): string | undefined =>
        document
            .getElementById(buttonOf(container).getAttribute('aria-describedby') ?? '')
            ?.textContent.replace(/\s/g, ' ');

    it.each<[string, DayViewScene, string, string]>([
        ['', {}, '14:05, Freitag, 4. September 2026', '2:05 PM, Friday, September 4, 2026'],
        [' without a date', { data: { datumZeigen: false } }, '14:05', '2:05 PM'],
        [' without a time', { data: { zeitzone: 'nowhere' } }, 'Keine Uhrzeit', 'No time'],
    ])('is described by the time and the date%s', async (_case, scene, german, english) => {
        for (const [lang, label, description] of [
            ['de', 'Tagesblick öffnen', german],
            ['en', 'Open the day view', english],
        ]) {
            speak(lang);
            const { container } = await mountDayView({ ...SMALL, ...scene, lang });
            pass(5000);
            expect(buttonOf(container).getAttribute('aria-label')).toBe(label);
            expect(descriptionOf(container)).toBe(description);
        }
    });

    it('swallows nothing: what one sees is read beside it', async () => {
        speak('de');
        const { container } = await mountDayView({
            data: { termine: APPOINTMENTS_ID, termineAnzahl: 10 },
            values: {
                [`${APPOINTMENTS_ID}.val`]: '[{"event":"Zahnarzt","_date":"2026-09-04T12:30:00.000Z"}]',
                [`${APPOINTMENTS_ID}.ts`]: PRUEFMOMENT,
            },
            box: { width: 360, height: 400 },
        });

        expect(readAloud(buttonOf(container))).toEqual([]);
        expect(readAloud(container)).toEqual([
            '14:05',
            'Freitag, 4. September 2026, Kalenderwoche 36',
            'Sonnenaufgang 06:22, Sonnenuntergang 19:48, Tageslänge 13 Stunden 26 Minuten',
            '14:30, Zahnarzt',
        ]);
    });

    // NVDA reads the description of a focused element aloud whenever it changes.
    it('does not say the time every minute while it has the focus', async () => {
        speak('de');
        const { container } = await mountDayView(SMALL);
        const button = buttonOf(container);
        act(() => button.focus());
        pass(120_000);
        expect(descriptionOf(container)).toMatch(/^14:05/);

        act(() => button.blur());
        expect(descriptionOf(container)).toMatch(/^14:07/);
        pass(60_000);
        expect(descriptionOf(container)).toMatch(/^14:08/);
    });
});

it.each<[string, DayViewScene]>([
    ['a Tagesblick', {}],
    ['one with seconds and appointments', { data: { sekundenZeigen: true, termine: APPOINTMENTS_ID } }],
    ['one without a time', { data: { zeitzone: 'nowhere' } }],
    ['a small one and its dialog', { box: { width: 100, height: 40 } }],
])('%s never speaks of itself', async (_case, scene) => {
    const { container } = await mountDayView(scene);
    act(() => container.querySelector('button')?.click());
    pass(60_000);

    const speaking = ['aria-live', 'role="status"', 'role="alert"', 'role="timer"', 'role="log"', 'role="marquee"'];
    expect(document.querySelector(speaking.map(one => `[${one}]`).join())).toBeNull();
});

describe.each(LANGUAGES)('in %s', lang => {
    const SIGNS = /[%–]|datetime_/;

    it('every part is written out', async () => {
        const data = { termine: APPOINTMENTS_ID };
        const cases: [Record<string, unknown>, number][] = [
            [data, 4],
            [{ ...data, standortBreite: '95' }, 4],
            [{ zeitzone: 'nowhere' }, 1],
        ];
        for (const [settings, count] of cases) {
            const texts = await heard({ data: settings }, lang, 5000);

            expect(texts).toHaveLength(count);
            expect(texts.join()).not.toMatch(SIGNS);
        }
    });

    it('every phase of the moon has its own name', async () => {
        const names = new Set<string | undefined>();
        // Days of the USNO's phases in 2026 and days between.
        for (const day of ['08-12', '08-15', '09-18', '09-22', '11-24', '11-27', '09-04', '09-07']) {
            setDeviceClock(Date.parse(`2026-${day}T12:00Z`));
            const [, date] = await heard({ data: { sonnendarstellung: 'keine', kalenderwocheZeigen: false } }, lang);
            names.add(date.split(', ').at(-1));
        }
        expect(names.size).toBe(8);
    });
});
