/**
 * The Unterzeile of the Weltzeit: under each name how far the Ort is from the widget's zone, to the minute and right on
 * the days the clocks change, and „morgen“ or „gestern“ only where its day differs. Expected texts are worked out by
 * hand from the zones' offsets.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockSubline.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountWorldClock } from '@/testing/worldClockScene';
import { setDeviceClock } from '@/testing/deviceClock';

/** Lets time pass. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Unterzeile of every line; `undefined` where a line has none. */
const sublinesOf = (container: HTMLElement): (string | undefined)[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].map(
        line => line.querySelector('[data-datetime-subline]')?.textContent ?? undefined,
    );

/** The data of Orte, numbered in the order given, each by its zone; empty for none. */
const placesOf = (...zones: string[]): Record<string, unknown> =>
    Object.fromEntries([
        ['ortAnzahl', zones.length],
        ...zones.flatMap((zone, index) => (zone ? [[`zeitzone${index + 1}`, zone]] : [])),
    ]);

beforeEach(() => setDeviceClock());

describe('the Unterzeile of a Weltzeit', () => {
    it('shows the time difference to the widget’s zone, with two units where the hours are not full', async () => {
        // Prüfmoment: 14:05 in Berlin (UTC+2) on 4 September 2026.
        const { container } = await mountWorldClock({
            data: placesOf('Asia/Tokyo', 'Asia/Kolkata', 'America/New_York'),
        });

        expect(sublinesOf(container)).toEqual(['+7 Std.', '+3 Std. 30 Min.', '−6 Std.']);
    });

    it.each<[string, string, string, string]>([
        // EU: 29 March, 01:00 UTC from UTC+1 to UTC+2; New York is on UTC−4 since 8 March.
        ['before the EU springs forward', '2026-03-29T00:59:00Z', 'America/New_York', '−5 Std. · gestern'],
        ['when the EU springs forward', '2026-03-29T01:00:00Z', 'America/New_York', '−6 Std. · gestern'],
        // EU: 25 October, 01:00 UTC back to UTC+1; New York stays on UTC−4 until 1 November.
        ['before the EU falls back', '2026-10-25T00:59:00Z', 'America/New_York', '−6 Std. · gestern'],
        ['when the EU falls back', '2026-10-25T01:00:00Z', 'America/New_York', '−5 Std. · gestern'],
        // USA: 8 March, 07:00 UTC from UTC−5 to UTC−4; Berlin on UTC+1.
        ['before the USA springs forward', '2026-03-08T06:59:00Z', 'America/New_York', '−6 Std.'],
        ['when the USA springs forward', '2026-03-08T07:00:00Z', 'America/New_York', '−5 Std.'],
        // USA: 1 November, 06:00 UTC back to UTC−5; Berlin on UTC+1.
        ['before the USA falls back', '2026-11-01T05:59:00Z', 'America/New_York', '−5 Std.'],
        ['when the USA falls back', '2026-11-01T06:00:00Z', 'America/New_York', '−6 Std.'],
        // Australia: 5 April, 16:00 UTC from UTC+11 to UTC+10; Berlin on UTC+2.
        ['before Australia falls back', '2026-04-04T15:59:00Z', 'Australia/Sydney', '+9 Std. · morgen'],
        ['when Australia falls back', '2026-04-04T16:00:00Z', 'Australia/Sydney', '+8 Std. · morgen'],
        // Australia: 4 October, 16:00 UTC from UTC+10 to UTC+11; Berlin on UTC+2.
        ['before Australia springs forward', '2026-10-03T15:59:00Z', 'Australia/Sydney', '+8 Std. · morgen'],
        ['when Australia springs forward', '2026-10-03T16:00:00Z', 'Australia/Sydney', '+9 Std. · morgen'],
    ])('is right on the days the clocks change: %s', async (_case, moment, zone, subline) => {
        setDeviceClock(Date.parse(moment));

        const { container } = await mountWorldClock({ data: { zeitzone: 'Europe/Berlin', ...placesOf(zone) } });

        expect(sublinesOf(container)).toEqual([subline]);
    });

    it.each<[string, string, string, string, string]>([
        ['Kathmandu, 45 minutes off the hour', '2026-07-01T12:00:00Z', 'UTC', 'Asia/Kathmandu', '+5 Std. 45 Min.'],
        ['Chatham, past midnight', '2026-07-01T12:00:00Z', 'UTC', 'Pacific/Chatham', '+12 Std. 45 Min. · morgen'],
        // Pago Pago 23:30 on 30 June, Kiritimati 00:30 on 2 July.
        [
            'Kiritimati from Pago Pago',
            '2026-07-01T10:30:00Z',
            'Pacific/Pago_Pago',
            'Pacific/Kiritimati',
            '+25 Std. · übermorgen',
        ],
        [
            'Pago Pago from Kiritimati',
            '2026-07-01T10:30:00Z',
            'Pacific/Kiritimati',
            'Pacific/Pago_Pago',
            '−25 Std. · vorgestern',
        ],
        // Pago Pago 01:00 on 1 July, Kiritimati 02:00 on 2 July.
        [
            'Kiritimati from Pago Pago, a day ahead',
            '2026-07-01T12:00:00Z',
            'Pacific/Pago_Pago',
            'Pacific/Kiritimati',
            '+25 Std. · morgen',
        ],
    ])('counts the far and the odd zones: %s', async (_case, moment, widgetZone, zone, subline) => {
        setDeviceClock(Date.parse(moment));

        const { container } = await mountWorldClock({ data: { zeitzone: widgetZone, ...placesOf(zone) } });

        expect(sublinesOf(container)).toEqual([subline]);
    });

    it('is empty for the own time and keeps its line; a seconds hand never shows', async () => {
        setDeviceClock(Date.parse('2026-09-04T12:05:30Z'));

        const { container } = await mountWorldClock({
            data: placesOf('', 'Europe/Berlin', 'Europe/Rome', 'Asia/Tokyo'),
        });

        expect(sublinesOf(container)).toEqual(['', '', '', '+7 Std.']);
        const [own, , , tokyo] = container.querySelectorAll<HTMLElement>('[data-datetime-subline]');
        expect(getComputedStyle(own).height).toBe(getComputedStyle(tokyo).height);
        expect(getComputedStyle(own).height).not.toBe('0px');
    });

    it('is written in the widget’s language', async () => {
        // 22:05 in Berlin is 05:05 tomorrow in Tokyo, 01:35 tomorrow in Kolkata.
        setDeviceClock(Date.parse('2026-09-04T20:05:00Z'));

        const { container } = await mountWorldClock({ data: placesOf('Asia/Tokyo', 'Asia/Kolkata'), lang: 'en' });

        expect(sublinesOf(container)).toEqual(['+7 hr · tomorrow', '+3 hr 30 min · tomorrow']);
    });

    it('is worked out anew at the change of the minute', async () => {
        // 16:59 in Berlin, 23:59 in Tokyo.
        setDeviceClock(Date.parse('2026-09-04T14:59:00Z'));
        const { container } = await mountWorldClock({ data: placesOf('Asia/Tokyo') });
        expect(sublinesOf(container)).toEqual(['+7 Std.']);

        pass(60_000);

        expect(sublinesOf(container)).toEqual(['+7 Std. · morgen']);
    });

    it('is not there where it is switched off', async () => {
        const { container } = await mountWorldClock({
            data: { ...placesOf('Asia/Tokyo'), unterzeileZeigen: false },
        });

        expect(sublinesOf(container)).toEqual([undefined]);
    });

    it('is the first to go where the box is short', async () => {
        // Without the Tagesleiste, which goes before it (ADR-0122 Nachtrag „the lists at little room“).
        const data = {
            ...placesOf('Asia/Tokyo', 'Asia/Kolkata', 'America/New_York', 'Australia/Sydney'),
            tagesleisteZeigen: false,
        };
        const tall = await mountWorldClock({ data, box: { width: 320, height: 200 } });
        const short = await mountWorldClock({ data, box: { width: 320, height: 120 } });

        expect(sublinesOf(tall.container)).toEqual(['+7 Std.', '+3 Std. 30 Min.', '−6 Std.', '+8 Std.']);
        expect(sublinesOf(short.container)).toEqual([undefined, undefined, undefined, undefined]);
    });

    it('goes where the box is too narrow for its widest text, never cut short', async () => {
        const data = placesOf('Asia/Tokyo', 'Asia/Kolkata');
        const wide = await mountWorldClock({ data, box: { width: 320, height: 600 } });
        const narrow = await mountWorldClock({ data, box: { width: 120, height: 600 } });

        expect(sublinesOf(wide.container)).toEqual(['+7 Std.', '+3 Std. 30 Min.']);
        expect(sublinesOf(narrow.container)).toEqual([undefined, undefined]);
    });
});

describe('the Unterzeile without a sure time', () => {
    it('is „–“ where the widget’s zone is unknown, while an Ort with its own zone keeps its time', async () => {
        const { container } = await mountWorldClock({ data: { zeitzone: 'Mars/Olympus', ...placesOf('Asia/Tokyo') } });

        // The widget's zone waits its 5 s like any setting.
        pass(5_000);

        expect(sublinesOf(container)).toEqual(['–']);
        expect(container.querySelector('[data-datetime-clock]')?.textContent).toBe('21:05');
    });

    it('waits while the bound zone of the widget loads, then is „–“', async () => {
        const { container } = await mountWorldClock({
            data: { zeitzone: '', ...placesOf('Asia/Tokyo') },
            stored: { zeitzone: '{a.b.zone}' },
        });
        expect(sublinesOf(container)).toEqual(['']);

        pass(5_000);

        expect(sublinesOf(container)).toEqual(['–']);
    });

    it('is „–“ in the line of an Ort whose zone is unknown', async () => {
        const { container } = await mountWorldClock({ data: placesOf('Mars/Olympus', 'Asia/Tokyo') });

        expect(sublinesOf(container)).toEqual(['–', '+7 Std.']);
    });
});
