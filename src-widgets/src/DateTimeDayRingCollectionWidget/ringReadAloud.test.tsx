/**
 * What a screen reader gets of the Tagesring, rendered from raw data: the drawing is silent; the ring reads its time
 * without seconds, the whole date, the sun as the Tagesblick does and a list „Termine“ with one item per arc it
 * shows, in this order; the clock face reads its time in the Stundenformat and its date. The button is described by
 * time and date; nothing speaks of itself. Without a catalog the keys stand for their texts.
 *
 * @module DateTimeDayRingCollectionWidget/ringReadAloud.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { mountDayRing } from '../lib/testing/dayRingScene';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { LANGUAGES, speak } from '../lib/testing/hostLanguage';
import { readAloud } from '../lib/testing/readAloud';
import { reportedStates } from '../lib/testing/reportedStates';

/** The host's stand-in: without a catalog it writes the key and its values. */
const HOST_T = window.visRxWidget.t;

beforeEach(() => {
    setDeviceClock();
    window.visRxWidget.t = HOST_T;
});

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const CHOSEN = { termine: APPOINTMENTS_ID };
/** Zahnarzt 14:30 to 15:30, Paket abholen at 18:00 without an end, Homeoffice 8:00 to 17:00. */
const TABLE = reportedStates({ [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) });

/** What one hears, text by text, and the lists in it: each its name and its items. */
async function heard(scene: DateTimeScene, after = 0): Promise<{ texts: string[]; lists: string[][] }> {
    const { container } = await mountDayRing(scene);
    pass(after);
    return {
        texts: readAloud(container).map(text => text.replace(/[\u202f\u00a0]/g, ' ')),
        lists: [...container.querySelectorAll('[role="list"]')].map(list => [
            list.getAttribute('aria-label') ?? '',
            ...Array.from(list.querySelectorAll('[role="listitem"]'), item => readAloud(item).join(' | ')),
        ]),
    };
}

describe('the ring', () => {
    it('reads time, date, sun and appointments in this order; the drawing is silent', async () => {
        speak('de');
        const { texts, lists } = await heard({ data: CHOSEN, values: TABLE, box: { width: 480, height: 800 } });

        expect(texts).toEqual([
            '14:05',
            'Freitag, 4. September 2026',
            'Sonnenaufgang 06:22, Sonnenuntergang 19:48',
            '14:30, Zahnarzt',
            '18:00, Paket abholen',
            'bis 17:00, Homeoffice',
        ]);
        expect(lists).toEqual([['Termine', '14:30, Zahnarzt', '18:00, Paket abholen', 'bis 17:00, Homeoffice']]);
    });

    it('reads its time without seconds and in the Stundenformat', async () => {
        speak('en');
        const { texts } = await heard({ lang: 'en', data: { sekundenZeigen: true, sonnenzeitenZeigen: false } });

        expect(texts).toEqual(['2:05 PM', 'Friday, September 4, 2026']);
    });

    it('reads the whole date, also where it shows it short or by a pattern', async () => {
        speak('de');
        const { texts } = await heard({
            data: { datumsformat: 'muster', datumsmuster: 'DD-MMM', sonnenzeitenZeigen: false },
        });

        expect(texts).toEqual(['14:05', 'Freitag, 4. September 2026']);
    });

    it('says „Keine Uhrzeit“ without a time, and nothing of the day', async () => {
        speak('de');
        const { texts } = await heard({ data: { zeitzone: 'nowhere', ...CHOSEN }, values: TABLE }, 5000);

        expect(texts).toEqual(['Keine Uhrzeit']);
    });

    it('says when the sun is unknown, and when it does not set', async () => {
        speak('de');
        const unknown = await heard({ data: { standortBreite: '95', standortLaenge: '13' } }, 5000);
        setDeviceClock(Date.parse('2026-05-16T10:00Z'));
        const tromso = await heard({ system: { latitude: 69.65, longitude: 18.96 } });

        expect(unknown.texts).toEqual(['14:05', 'Freitag, 4. September 2026', 'Sonnenzeiten unbekannt']);
        expect(tromso.texts[2]).toMatch(/^Sonnenaufgang 01:3\d, kein Sonnenuntergang$/);
    });
});

describe('the list „Termine“ of the ring', () => {
    it('has one item per arc: a line of the legend where it has one, else the span alone', async () => {
        const { lists } = await heard({
            data: { ...CHOSEN, inhaltsabstand: 0 },
            values: TABLE,
            box: { width: 300, height: 340 },
        });
        const [label, ...items] = lists[0];
        const spans = ['datetime_vorlesen_spanne(14:30|15:30)', '18:00', 'datetime_vorlesen_spanne(08:00|17:00)'];

        expect(label).toBe('datetime_vorlesen_termine');
        expect(items).toHaveLength(3);
        expect(items[0]).toBe('14:30, Zahnarzt');
        // The legend is cut from the back: the last arcs are read by their span.
        expect(items.slice(-1)).toEqual(spans.slice(-1));
        expect(items.filter(item => spans.includes(item)).length).toBeGreaterThan(0);
    });

    it('reads every arc by its span without the legend, in the order of the arcs', async () => {
        const { texts, lists } = await heard({ data: { ...CHOSEN, legendeZeigen: false }, values: TABLE });

        expect(lists).toEqual([
            [
                'datetime_vorlesen_termine',
                'datetime_vorlesen_spanne(14:30|15:30)',
                '18:00',
                'datetime_vorlesen_spanne(08:00|17:00)',
            ],
        ]);
        // After the sun.
        expect(texts.at(-1)).toBe('datetime_vorlesen_spanne(08:00|17:00)');
        expect(texts.at(-4)).toMatch(/^datetime_vorlesen_sonnenaufgang/);
    });

    it.each([
        ['unknown', reportedStates({ [APPOINTMENTS_ID]: 'kaputt' }), 'Termine unbekannt'],
        ['empty', reportedStates({ [APPOINTMENTS_ID]: '[]' }), 'Heute steht nichts an'],
    ])('has its word as its one item where the Terminquelle is %s', async (_case, values, word) => {
        speak('de');
        const { lists } = await heard({ data: CHOSEN, values }, 5000);

        expect(lists).toEqual([['Termine', word]]);
    });

    it('is no list without legend and without arcs', async () => {
        const unknown = await heard(
            { data: { ...CHOSEN, legendeZeigen: false }, values: reportedStates({ [APPOINTMENTS_ID]: 'kaputt' }) },
            5000,
        );
        const without = await heard({});

        expect(unknown.lists).toEqual([]);
        expect(without.lists).toEqual([]);
    });
});

describe('the clock face', () => {
    const DIAL = { darstellung: 'zifferblatt' };

    it('hides its face and reads the time without seconds, then the date', async () => {
        speak('de');
        const german = await heard({ data: { ...DIAL, sekundenZeigen: true, ziffern: 'alle' } });
        speak('en');
        const english = await heard({ lang: 'en', data: DIAL });

        expect(german.texts).toEqual(['14:05', 'Freitag, 4. September 2026']);
        expect(english.texts).toEqual(['2:05 PM', 'Friday, September 4, 2026']);
    });

    it('reads the time in the Stundenformat of the widget', async () => {
        speak('de');
        const { texts } = await heard({ data: { ...DIAL, stundenformat: 'h12', datumZeigen: false } });

        expect(texts).toEqual(['2:05 PM']);
    });

    it('reads no date where none stands, and „Keine Uhrzeit“ without a time', async () => {
        speak('de');
        const small = await heard({ data: DIAL, box: { width: 90, height: 90 } });
        const without = await heard({ data: { ...DIAL, zeitzone: 'nowhere' } }, 5000);

        expect(small.texts).toEqual(['14:05']);
        expect(without.texts).toEqual(['Keine Uhrzeit']);
    });
});

describe('the button over the Tagesring', () => {
    it.each([
        ['the ring', {}],
        ['the clock face', { darstellung: 'zifferblatt' }],
    ])('is described by time and date over %s', async (_case, data) => {
        speak('de');
        const { container } = await mountDayRing({ data, box: { width: 90, height: 90 } });
        const button = container.querySelector('button');
        const described = button?.getAttribute('aria-describedby') ?? '';

        expect(document.getElementById(described)?.textContent.replace(/\s/g, ' ')).toBe(
            '14:05, Freitag, 4. September 2026',
        );
    });
});

it.each<[string, DateTimeScene]>([
    ['a ring with seconds and appointments', { data: { sekundenZeigen: true, ...CHOSEN }, values: TABLE }],
    ['a clock face with seconds', { data: { darstellung: 'zifferblatt', sekundenZeigen: true } }],
    ['a small ring and its dialog', { box: { width: 90, height: 90 } }],
])('%s never speaks of itself', async (_case, scene) => {
    const { container } = await mountDayRing(scene);
    act(() => container.querySelector('button')?.click());
    pass(60_000);

    const speaking = ['aria-live', 'role="status"', 'role="alert"', 'role="timer"', 'role="log"', 'role="marquee"'];
    expect(document.querySelector(speaking.map(one => `[${one}]`).join())).toBeNull();
});

describe.each(LANGUAGES)('in %s', lang => {
    it('every arc is read with a time, never as a sign', async () => {
        const { lists } = await heard({ lang, data: { ...CHOSEN, legendeZeigen: false }, values: TABLE });

        for (const item of lists[0].slice(1)) {
            expect(item).toMatch(/\d/);
            expect(item).not.toMatch(/[–-]/);
        }
    });
});
