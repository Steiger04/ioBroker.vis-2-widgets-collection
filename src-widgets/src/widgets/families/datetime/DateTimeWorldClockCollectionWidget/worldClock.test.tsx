/**
 * The Weltzeit, rendered from raw data: one line per Ort with its name and its time, in the zone of the Ort; an Ort
 * without a name is named after the city of its zone, one without a zone shows the widget's.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClock.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountWorldClock } from '@/testing/worldClockScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** Every line as its name and its time. */
const linesOf = (container: HTMLElement): [string, string][] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].map(line => [
        line.querySelector('[data-datetime-place-name]')?.textContent ?? '',
        line.querySelector('[data-datetime-clock]')?.textContent ?? '',
    ]);

/** The data of Orte, numbered in the order given: `[name, zone]`, empty for none. */
const placesOf = (...places: [string, string][]): Record<string, unknown> =>
    Object.fromEntries([
        ['ortAnzahl', places.length],
        ...places.flatMap(([name, zone], index) => [
            ...(name ? [[`bezeichnung${index + 1}`, name]] : []),
            ...(zone ? [[`zeitzone${index + 1}`, zone]] : []),
        ]),
    ]);

beforeEach(() => setDeviceClock());

/** Whether each colon of a running clock is lit. */
const colonsOf = (container: HTMLElement): boolean[] =>
    Array.from(
        container.querySelectorAll<HTMLElement>('[data-datetime-clock] [data-datetime-colon]'),
        ({ style }) => style.visibility !== 'hidden',
    );

describe('the colons of the Weltzeit', () => {
    it('blink as one where that is set', async () => {
        const data = placesOf(['Oma', 'Asia/Tokyo'], ['', 'America/New_York']);
        const { container, update } = await mountWorldClock({ data });
        pass(500);
        expect(colonsOf(container)).toEqual([true, true]);

        await update({ data: { ...data, doppelpunktBlinken: true } });
        expect(colonsOf(container)).toEqual([false, false]);
        pass(500);
        expect(colonsOf(container)).toEqual([true, true]);
    });
});

describe('a freshly placed Weltzeit', () => {
    it('shows one Ort: the own time with the city of the device’s zone', async () => {
        // The palette stores the count alone: no city, no zone, no language.
        const { container } = await mountWorldClock({ data: { ortAnzahl: 1 } });

        expect(linesOf(container)).toEqual([['Berlin', '14:05']]);
    });

    it('shows the same Ort where the assistant left the count out', async () => {
        const { container } = await mountWorldClock({ data: {} });

        expect(linesOf(container)).toEqual([['Berlin', '14:05']]);
    });

    it('names the city of another device’s zone, in English', async () => {
        // A minute on: the device's zone is read at most once a second.
        setDeviceClock(PRUEFMOMENT + 60_000, 'America/Argentina/Buenos_Aires');

        const { container } = await mountWorldClock({ data: { ortAnzahl: 1 } });

        expect(linesOf(container)).toEqual([['Buenos Aires', '09:06']]);
    });
});

describe('the Orte of a Weltzeit', () => {
    it('show the time of their own zone in the order of the editor', async () => {
        const { container } = await mountWorldClock({
            data: placesOf(['Oma', 'Asia/Tokyo'], ['Büro', ''], ['', 'America/New_York']),
        });

        expect(linesOf(container)).toEqual([
            ['Oma', '21:05'],
            ['Büro', '14:05'],
            ['New York', '08:05'],
        ]);
    });

    it.each<[string, string, string]>([
        ['a city of two words', 'America/Argentina/Buenos_Aires', 'Buenos Aires'],
        ['a renamed zone by its new name', 'Asia/Calcutta', 'Kolkata'],
        ['the new name itself', 'Europe/Kyiv', 'Kyiv'],
        ['an old name the browser resolves', 'US/Eastern', 'New York'],
        ['a name in other letters', 'europe/berlin', 'Berlin'],
        ['a zone without a city', 'UTC', 'UTC'],
        ['an Etc zone', 'Etc/GMT+5', 'Etc/GMT+5'],
    ])('are named after the city of their zone where their name is empty: %s', async (_case, zone, name) => {
        const { container } = await mountWorldClock({ data: placesOf(['', zone]) });

        expect(linesOf(container)[0][0]).toBe(name);
    });

    it('show the widget’s zone and its city where they have no zone', async () => {
        const { container } = await mountWorldClock({
            data: { ...placesOf(['', ''], ['Zuhause', '']), zeitzone: 'Asia/Tokyo' },
        });

        expect(linesOf(container)).toEqual([
            ['Tokyo', '21:05'],
            ['Zuhause', '21:05'],
        ]);
    });

    it('show Kathmandu (+5:45) and Chatham (+12:45, past midnight) to the minute', async () => {
        const { container } = await mountWorldClock({
            data: placesOf(['', 'Asia/Kathmandu'], ['', 'Pacific/Chatham']),
        });

        expect(linesOf(container)).toEqual([
            ['Kathmandu', '17:50'],
            ['Chatham', '00:50'],
        ]);
    });

    it('write the time in the Stundenformat of the widget', async () => {
        const { container } = await mountWorldClock({
            data: { ...placesOf(['', 'Asia/Tokyo']), stundenformat: 'h12' },
        });

        expect(linesOf(container)[0][1].replace(/\s/g, ' ')).toBe('9:05 PM');
    });

    it('keep the name of an Ort whose zone the browser does not know; its time alone is missing', async () => {
        const { container } = await mountWorldClock({
            data: placesOf(['', 'Mars/Olympus_Mons'], ['Oma', 'Asia/Tokyo']),
        });

        expect(linesOf(container)).toEqual([
            ['Olympus Mons', '–'],
            ['Oma', '21:05'],
        ]);
    });

    it('follow the clock each minute', async () => {
        const { container } = await mountWorldClock({ data: placesOf(['', 'Asia/Kathmandu']) });

        pass(60_000);

        expect(linesOf(container)).toEqual([['Kathmandu', '17:51']]);
    });
});

describe('the count of Orte', () => {
    it.each<[string, unknown, number]>([
        ['a number as text', '3', 3],
        ['a fraction, cut', 2.7, 2],
        ['no number, the default', 'viele', 1],
        ['emptied, the default', '', 1],
    ])('reads %s as the panel does', async (_case, counter, count) => {
        const { container } = await mountWorldClock({ data: { ortAnzahl: counter } });

        expect(linesOf(container)).toHaveLength(count);
    });
});

describe('a Weltzeit without Orte', () => {
    it('says so in place of the first line', async () => {
        const { container } = await mountWorldClock({ data: { ortAnzahl: 0 } });

        expect(linesOf(container)).toEqual([]);
        expect(container.querySelector('[data-datetime-quiet]')?.textContent).toBe('datetime_keine_orte');
    });
});
