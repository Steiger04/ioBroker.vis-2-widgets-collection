/**
 * The Tagesring without a time that could be wrong (ADR-0129): with `server` before the first answer, in a zone the
 * browser does not know and while a bound zone loads, the ring keeps its neutral track and its hours, but shows no
 * Jetzt-Marke, „––:––“ and leaves the room of date, sun, Terminbögen and legend empty; the clock face keeps its ticks
 * and numerals without hands and date. Loading is empty at most 5 s, never „–“. After a pause or a jump of the clock
 * the time is right within a second, and it follows the zone of the device. The size follows none of it.
 *
 * @module DateTimeDayRingCollectionWidget/ringWithoutTime.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import { PRUEFMOMENT, setDeviceClock, setDeviceZone } from '../lib/testing/deviceClock';
import { NARROW_RING_WIDTHS } from '../lib/testing/dayRingTextWidths';
import { drawnAngleOf } from '../lib/testing/drawnAngle';
import { reportedStates } from '../lib/testing/reportedStates';
import { setWebServer } from '../lib/testing/webServer';

import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import type { mountDayRing as mountDayRingOf } from '../lib/testing/dayRingScene';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** Within this time the server has answered, in ms. */
const ANSWER = 20;

/** A page just opened: nothing is known of the server yet. */
let mountDayRing: typeof mountDayRingOf;

beforeEach(async () => {
    vi.resetModules();
    ({ mountDayRing } = await import('../lib/testing/dayRingScene'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** A ring with every part that belongs to the day: date, sunrise and sunset (ioBroker's Standort), Termine. */
const RING: DateTimeScene = {
    data: { termine: APPOINTMENTS_ID, inhaltsabstand: 0 },
    values: reportedStates({ [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) }),
    box: { width: 360, height: 520 },
    textWidths: NARROW_RING_WIDTHS,
};

/** The clock face, with seconds and the date. */
const DIAL: DateTimeScene = {
    data: { darstellung: 'zifferblatt', sekundenZeigen: true },
    box: { width: 300, height: 300 },
};

/** A scene with more data. */
const withData = (scene: DateTimeScene, data: Record<string, unknown>): DateTimeScene => ({
    ...scene,
    data: { ...scene.data, ...data },
});

/** What one sees of a part: nothing while its room is empty, `undefined` where it is not there. */
function partOf(container: HTMLElement, part: string): string | undefined {
    const shown = container.querySelector<HTMLElement>(`[data-datetime-${part}]`);
    return shown?.style.visibility === 'hidden' ? '' : shown?.textContent.replace(/\s+/g, ' ').trim();
}

/** Everything of the ring that belongs to the day, as one sees it. */
const dayOf = (container: HTMLElement): Record<string, unknown> => ({
    clock: partOf(container, 'clock'),
    mark: container.querySelector('[data-datetime-now]') !== null,
    sky: container.querySelector('[data-datetime-sky]') !== null,
    date: partOf(container, 'date'),
    sun: partOf(container, 'sun'),
    arcs: container.querySelectorAll('[data-datetime-arc]').length,
    legend: partOf(container, 'legend'),
});

/** What stays of the ring without a time: its track and its four hours. */
const frameOf = (container: HTMLElement): [boolean, number] => [
    container.querySelector('[data-datetime-track]') !== null,
    container.querySelectorAll('[data-datetime-hour]').length,
];

/** The ring without a time: „––:––“ once it counts as missing, empty while it loads. */
const WITHOUT_TIME = { mark: false, sky: false, date: '', sun: '', arcs: 0, legend: '' };

/** The clock face as one sees it: its ticks, numerals, hands with their angles, centre and date. */
const faceOf = (container: HTMLElement): Record<string, unknown> => ({
    ticks: container.querySelectorAll('[data-datetime-tick]').length,
    numerals: container.querySelectorAll('[data-datetime-numeral]').length,
    hands: ['hour', 'minute', 'second'].map(hand => {
        const drawn = container.querySelector(`[data-datetime-hand="${hand}"]`);
        return drawn ? drawnAngleOf(drawn) : 'none';
    }),
    centre: container.querySelector('[data-datetime-centre]') !== null,
    date: partOf(container, 'date'),
});

/** The clock face without a time. */
const FACE_WITHOUT_TIME = { ticks: 60, numerals: 4, hands: ['none', 'none', 'none'], centre: false, date: '' };

/** Every part of the ring that has a size of its own, with the size. */
function sizesOf(container: HTMLElement): string[] {
    const digit = container.querySelector('[data-datetime-digit]')?.parentElement;
    return [
        container.querySelector('[data-datetime-arrangement]')?.getAttribute('data-datetime-arrangement') ?? 'none',
        digit ? getComputedStyle(digit).fontSize : 'no digits',
        ...[...container.querySelectorAll<HTMLElement>('[data-datetime-numeral]')].map(
            numeral => `numeral ${getComputedStyle(numeral).fontSize}`,
        ),
        ...['ring', 'dial', 'date', 'sun', 'legend'].map(name => {
            const part = container.querySelector<HTMLElement>(`[data-datetime-${name}]`);
            if (!part) {
                return `${name} none`;
            }
            const { width, height, fontSize, top } = getComputedStyle(part);
            return [name, width, height, fontSize, top].join(' ');
        }),
    ];
}

/** A zone the browser does not know. */
const UNKNOWN = 'Mars/Olympus_Mons';

/** A bound zone without a value yet: the host puts an empty text there. */
const LOADING: DateTimeScene = { stored: { zeitzone: '{zeit.zone}' } };

// Every test imports the scene afresh; the first import takes about 2 s alone, more under load.
describe('the Tagesring with the server’s clock', { timeout: 20_000 }, () => {
    it('shows no time before the first answer: empty at most 5 s, then „––:––“ without Jetzt-Marke and day', async () => {
        const server = setWebServer({ reachable: false });
        const { container } = await mountDayRing(withData(RING, { zeitquelle: 'server' }));

        expect(dayOf(container)).toEqual({ ...WITHOUT_TIME, clock: '' });
        expect(frameOf(container)).toEqual([true, 4]);
        await pass(5 * SECOND);
        expect(dayOf(container)).toEqual({ ...WITHOUT_TIME, clock: '––:––' });
        expect(frameOf(container)).toEqual([true, 4]);

        server.reachable = true;
        await pass(55 * SECOND + ANSWER);
        expect(dayOf(container)).toMatchObject({
            clock: '14:06',
            mark: true,
            sky: true,
            date: 'Freitag, 4. September',
        });
        expect(dayOf(container).arcs).toBeGreaterThan(0);
    });

    it('shows the clock face without hands and date before the first answer', async () => {
        const server = setWebServer({ reachable: false });
        const { container } = await mountDayRing(withData(DIAL, { zeitquelle: 'server' }));

        expect(faceOf(container)).toEqual(FACE_WITHOUT_TIME);
        await pass(5 * SECOND);
        expect(faceOf(container)).toEqual(FACE_WITHOUT_TIME);

        server.reachable = true;
        await pass(55 * SECOND + ANSWER);
        // 14:06:00: the hour hand at 63°, the minute hand at 36°, the second hand on the 12.
        expect(faceOf(container)).toMatchObject({ hands: [63, 36, 0], centre: true });
    });
});

describe('the Tagesring in a zone the browser does not know', () => {
    it('shows „––:––“ without Jetzt-Marke and day, its track and hours stay', async () => {
        const { container } = await mountDayRing(withData(RING, { zeitzone: UNKNOWN }));
        await pass(5 * SECOND);

        expect(dayOf(container)).toEqual({ ...WITHOUT_TIME, clock: '––:––' });
        expect(frameOf(container)).toEqual([true, 4]);
    });

    it('shows the clock face without hands and date', async () => {
        const { container } = await mountDayRing(withData(DIAL, { zeitzone: UNKNOWN }));
        await pass(5 * SECOND);

        expect(faceOf(container)).toEqual(FACE_WITHOUT_TIME);
    });
});

describe('the Tagesring while its bound zone loads', () => {
    it('stays empty, not „––:––“, at most 5 s', async () => {
        const { container } = await mountDayRing({ ...withData(RING, { zeitzone: '' }), ...LOADING });

        expect(dayOf(container)).toEqual({ ...WITHOUT_TIME, clock: '' });
        await pass(4_900);
        expect(dayOf(container)).toEqual({ ...WITHOUT_TIME, clock: '' });
        await pass(100);
        expect(dayOf(container)).toEqual({ ...WITHOUT_TIME, clock: '––:––' });
    });

    it('takes the zone once it arrives', async () => {
        const widget = await mountDayRing({ ...withData(RING, { zeitzone: '' }), ...LOADING });
        await pass(SECOND);

        await widget.update({ data: { ...RING.data, zeitzone: 'Asia/Tokyo' } });

        expect(dayOf(widget.container)).toMatchObject({ clock: '21:05', mark: true });
    });

    it('shows the clock face without hands meanwhile', async () => {
        const { container } = await mountDayRing({ ...withData(DIAL, { zeitzone: '' }), ...LOADING });

        expect(faceOf(container)).toEqual(FACE_WITHOUT_TIME);
    });
});

describe('the Tagesring after a pause or a jump of the clock', () => {
    it('is right within a second: the ring', async () => {
        const { container } = await mountDayRing(RING);

        // The page slept: no timer ran while the clock went on by 3 h 17 min.
        vi.setSystemTime(PRUEFMOMENT + 3 * HOUR + 17 * MINUTE);
        await pass(SECOND);

        expect(partOf(container, 'clock')).toBe('17:22');
        // 5 h 22 min past noon of 24 h, clockwise from the top.
        expect(drawnAngleOf(container.querySelector('[data-datetime-now]'))).toBeCloseTo(80.5, 5);
    });

    it('is right within a second: the clock face', async () => {
        const { container } = await mountDayRing(DIAL);

        // The clock was set back by 2 h 5 min 30 s.
        vi.setSystemTime(PRUEFMOMENT - 2 * HOUR - 5 * MINUTE - 30 * SECOND);
        await pass(SECOND);

        // 11:59:31.
        expect(faceOf(container).hands).toEqual([359.5, 354, 186]);
    });
});

describe('the Tagesring when the zone of the device changes', () => {
    it('follows it within a second', async () => {
        const widget = await mountDayRing(RING);

        setDeviceZone('Asia/Tokyo');
        await widget.update({});
        await pass(SECOND);

        expect(partOf(widget.container, 'clock')).toBe('21:05');
    });
});

describe('the size of the Tagesring', { timeout: 20_000 }, () => {
    it.each<[string, DateTimeScene, DateTimeScene]>([
        ['ring', RING, { data: { ...RING.data, zeitzone: UNKNOWN } }],
        ['ring', RING, { data: { ...RING.data, zeitzone: '' }, ...LOADING }],
        ['clock face', DIAL, { data: { ...DIAL.data, zeitzone: UNKNOWN } }],
    ])('of the %s stays without a time, and after 5 s', async (_type, start, scene) => {
        const widget = await mountDayRing(start);
        const sizes = sizesOf(widget.container);

        await widget.update(scene);
        expect(sizesOf(widget.container)).toEqual(sizes);
        await pass(5 * SECOND);
        expect(sizesOf(widget.container)).toEqual(sizes);
    });

    it.each([
        ['ring', RING],
        ['clock face', DIAL],
    ])('of the %s stays before the server’s first answer, and after 5 s', async (_type, start) => {
        setWebServer({ reachable: false });
        const known = sizesOf((await mountDayRing(start)).container);
        const widget = await mountDayRing(withData(start, { zeitquelle: 'server' }));

        expect(sizesOf(widget.container)).toEqual(known);
        await pass(5 * SECOND);
        expect(sizesOf(widget.container)).toEqual(known);
    });
});
