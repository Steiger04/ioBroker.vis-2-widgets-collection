/**
 * What a screen reader gets of the Weltzeit, rendered from raw data: one list „Orte“, a row per Ort that shows — its
 * name, its time in the Stundenformat as one text, the Zeitunterschied written out („8 Stunden später“, nothing at
 * zero), the word of its day, and „Tag“ or „Nacht“ while the Tagesleiste stands or the night dims, where the zone
 * has a principal place. Without a time „Tokio, keine Uhrzeit“. The button has no description, nothing speaks of
 * itself. Without a catalog the keys stand for their texts.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockReadAloud.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DateTimeScene } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { LANGUAGES, speak } from '@/testing/hostLanguage';
import { readAloud } from '@/testing/readAloud';
import { mountWorldClock } from '@/testing/worldClockScene';

/** The host's stand-in: without a catalog it writes the key and its values. */
const HOST_T = window.visRxWidget.t;

beforeEach(() => {
    setDeviceClock();
    window.visRxWidget.t = HOST_T;
});

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The data of Orte, numbered in the order given: `[name, zone]`, empty for none. */
const placesOf = (...places: [string, string][]): Record<string, unknown> =>
    Object.fromEntries([
        ['ortAnzahl', places.length],
        ...places.flatMap(([name, zone], index) => [
            ...(name ? [[`bezeichnung${index + 1}`, name]] : []),
            ...(zone ? [[`zeitzone${index + 1}`, zone]] : []),
        ]),
    ]);

/** A Raster with room for everything. */
const ROOMY = { width: 640, height: 900 };

/** The lists as they are read: each its name and its rows, the texts of a row joined by „ | “. */
async function listsOf(scene: DateTimeScene, after = 0): Promise<string[][]> {
    const { container } = await mountWorldClock(scene);
    pass(after);
    return [...container.querySelectorAll('[role="list"]')].map(list => [
        list.getAttribute('aria-label') ?? '',
        ...Array.from(list.querySelectorAll('[role="listitem"]'), item =>
            readAloud(item)
                .join(' | ')
                .replace(/[\u202f\u00a0]/g, ' '),
        ),
    ]);
}

describe('the list of the Orte', () => {
    it('is one list „Orte“, a row per Ort: name, time, Zeitunterschied, day or night', async () => {
        const lists = await listsOf({
            data: placesOf(['Oma', 'Asia/Tokyo'], ['Büro', ''], ['', 'America/New_York']),
            box: ROOMY,
        });

        expect(lists).toEqual([
            [
                'datetime_vorlesen_orte',
                'Oma | 21:05 | datetime_vorlesen_spaeter(datetime_vorlesen_gerahmt_stunde_other(7)) | datetime_vorlesen_nacht',
                'Büro | 14:05 | datetime_vorlesen_tag',
                'New York | 08:05 | datetime_vorlesen_frueher(datetime_vorlesen_gerahmt_stunde_other(6)) | datetime_vorlesen_tag',
            ],
        ]);
    });

    it('writes the Zeitunterschied with two units and the word of the day after it', async () => {
        const lists = await listsOf({
            data: {
                ...placesOf(['', 'Asia/Kathmandu'], ['', 'Pacific/Chatham']),
                tagesleisteZeigen: false,
                nachtsAbdunkeln: false,
            },
            box: ROOMY,
        });

        expect(lists[0].slice(1)).toEqual([
            'Kathmandu | 17:50 | datetime_vorlesen_spaeter(datetime_vorlesen_gerahmt_stunde_other(3) datetime_vorlesen_gerahmt_minute_other(45))',
            'Chatham | 00:50 | datetime_vorlesen_spaeter(datetime_vorlesen_gerahmt_stunde_other(10) datetime_vorlesen_gerahmt_minute_other(45)), morgen',
        ]);
    });

    it('says neither day nor night where the zone has no principal place, nor without strip and dimming', async () => {
        const lists = await listsOf({
            data: { ...placesOf(['', 'UTC'], ['', 'Etc/GMT+5']), tagesleisteZeigen: true },
            box: ROOMY,
        });
        const quiet = await listsOf({
            data: { ...placesOf(['', 'Asia/Tokyo']), tagesleisteZeigen: false, nachtsAbdunkeln: false },
            box: ROOMY,
        });

        expect(lists[0].slice(1)).toEqual([
            'UTC | 12:05 | datetime_vorlesen_frueher(datetime_vorlesen_gerahmt_stunde_other(2))',
            'Etc/GMT+5 | 07:05 | datetime_vorlesen_frueher(datetime_vorlesen_gerahmt_stunde_other(7))',
        ]);
        expect(quiet[0][1]).toBe(
            'Tokyo | 21:05 | datetime_vorlesen_spaeter(datetime_vorlesen_gerahmt_stunde_other(7))',
        );
    });

    it('says day or night while only the night dims, without a Tagesleiste', async () => {
        const lists = await listsOf({
            data: { ...placesOf(['', 'Asia/Tokyo']), tagesleisteZeigen: false },
            box: ROOMY,
        });

        expect(lists[0][1]).toBe(
            'Tokyo | 21:05 | datetime_vorlesen_spaeter(datetime_vorlesen_gerahmt_stunde_other(7)) | datetime_vorlesen_nacht',
        );
    });

    it('says „keine Uhrzeit“ after the name of an Ort without a time, and nothing else', async () => {
        const lists = await listsOf({ data: placesOf(['Tokio', 'Mars/Olympus_Mons']), box: ROOMY });

        expect(lists[0][1]).toBe('Tokio | datetime_vorlesen_keine_uhrzeit');
    });

    it('says its Ruhetext as its one item without Orte', async () => {
        expect(await listsOf({ data: { ortAnzahl: 0 } })).toEqual([['datetime_vorlesen_orte', 'datetime_keine_orte']]);
    });

    it('reads only what the box shows: no Unterzeile and no Tagesleiste it has no room for', async () => {
        const places = placesOf(['', 'Asia/Tokyo'], ['', 'America/New_York'], ['', 'Europe/London']);
        const simple = await mountWorldClock({
            data: { ...places, ansicht: 'einfach', nachtsAbdunkeln: false },
            box: { width: 1280, height: 800 },
        });
        const small = await mountWorldClock({ data: { ...places, inhaltsabstand: 0 }, box: { width: 90, height: 60 } });
        const itemsOf = (container: HTMLElement): string[] =>
            [...container.querySelectorAll('[role="listitem"]')].map(item => readAloud(item).join(' | '));
        const rows = small.container.querySelectorAll('[data-datetime-place]').length;

        expect(simple.container.querySelector('[data-datetime-subline]')).toBeNull();
        expect(itemsOf(simple.container)).toEqual(['Tokyo | 21:05', 'New York | 08:05', 'London | 13:05']);
        expect(rows).toBeLessThan(3);
        expect(itemsOf(small.container)).toHaveLength(rows);
    });
});

describe('in English, through its catalog', () => {
    it('reads every part written out', async () => {
        speak('en');
        const lists = await listsOf({
            lang: 'en',
            data: placesOf(
                ['', 'Asia/Tokyo'],
                ['', 'Asia/Kolkata'],
                ['', 'Europe/Berlin'],
                ['Mars', 'Mars/Olympus_Mons'],
            ),
            box: ROOMY,
        });

        expect(lists).toEqual([
            [
                'Places',
                'Tokyo | 9:05 PM | 7 hours later | night',
                'Kolkata | 5:35 PM | 3 hours 30 minutes later | day',
                'Berlin | 2:05 PM | day',
                'Mars | No time',
            ],
        ]);
    });

    it('says „earlier“ and the word of the day before', async () => {
        speak('en');
        const lists = await listsOf({
            lang: 'en',
            data: {
                ...placesOf(['', 'Pacific/Pago_Pago']),
                tagesleisteZeigen: false,
                nachtsAbdunkeln: false,
                zeitzone: 'Pacific/Kiritimati',
            },
            box: ROOMY,
        });

        expect(lists[0][1]).toBe('Pago Pago | 1:05 AM | 25 hours earlier, yesterday');
    });
});

describe('the button over the Weltzeit', () => {
    it('has no description: the rows are read anyway', async () => {
        const { container } = await mountWorldClock({
            data: placesOf(['', 'Asia/Tokyo'], ['', 'America/New_York'], ['', 'Europe/London']),
            box: { width: 120, height: 60 },
        });
        const button = container.querySelector('button');

        expect(button).not.toBeNull();
        expect(button?.hasAttribute('aria-describedby')).toBe(false);
    });
});

it.each<[string, DateTimeScene]>([
    ['a Weltzeit', { data: placesOf(['', 'Asia/Tokyo'], ['', 'America/New_York']) }],
    [
        'a small one and its dialog',
        { data: placesOf(['', 'Asia/Tokyo'], ['', 'America/New_York']), box: { width: 120, height: 60 } },
    ],
])('%s never speaks of itself', async (_case, scene) => {
    const { container } = await mountWorldClock(scene);
    act(() => container.querySelector('button')?.click());
    pass(60_000);

    const speaking = ['aria-live', 'role="status"', 'role="alert"', 'role="timer"', 'role="log"', 'role="marquee"'];
    expect(document.querySelector(speaking.map(one => `[${one}]`).join())).toBeNull();
});

describe('the Zeitunterschied after its framing word, in the case it asks for, through the catalog', () => {
    it.each([
        ['de', '1 Stunde später', '1 Stunde früher'],
        ['en', '1 hour later', '1 hour earlier'],
        ['ru', 'на 1 час позже', 'на 1 час раньше'],
        ['uk', 'на 1 годину пізніше', 'на 1 годину раніше'],
        ['pl', '1 godzinę później', '1 godzinę wcześniej'],
    ])('in %s says „%s“ and „%s“', async (lang, later, earlier) => {
        speak(lang);
        const lists = await listsOf({
            lang,
            data: {
                ...placesOf(['A', 'Europe/Athens'], ['B', 'Europe/Lisbon']),
                tagesleisteZeigen: false,
                nachtsAbdunkeln: false,
            },
            box: ROOMY,
        });

        expect(lists[0].slice(1).map(row => row.split(' | ')[2])).toEqual([later, earlier]);
    });
});

describe.each(LANGUAGES)('in %s', lang => {
    it('writes the Zeitunterschied out in long units, after „später“ or „früher“', async () => {
        speak(lang);
        const lists = await listsOf({
            lang,
            data: {
                ...placesOf(['A', 'Asia/Kathmandu'], ['B', 'America/New_York']),
                tagesleisteZeigen: false,
                nachtsAbdunkeln: false,
            },
            box: ROOMY,
        });
        const [later, earlier] = lists[0].slice(1).map(row => row.split(' | ')[2]);

        expect(later).toMatch(/3\s?\p{L}.*45\s?\p{L}/u);
        expect(earlier).toMatch(/6\s?\p{L}/u);
        for (const text of [later, earlier]) {
            // Written out: no abbreviation, no sign.
            expect(text).not.toMatch(/\.|[+\u2212]/);
        }
    });

    it('says day and night', async () => {
        const lists = await listsOf({ lang, data: placesOf(['A', 'Asia/Tokyo'], ['B', 'Europe/Berlin']), box: ROOMY });

        expect(lists[0].slice(1).map(row => row.split(' | ').at(-1))).toEqual([
            'datetime_vorlesen_nacht',
            'datetime_vorlesen_tag',
        ]);
    });
});
