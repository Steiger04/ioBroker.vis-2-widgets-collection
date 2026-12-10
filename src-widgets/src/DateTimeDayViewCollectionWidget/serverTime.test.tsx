/**
 * The Tagesblick on a device that goes wrong, after the clock of the ioBroker server.
 *
 * @module DateTimeDayViewCollectionWidget/serverTime.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { setWebServer } from '../lib/testing/webServer';

import type { mountDayView as mountDayViewOf } from '../lib/testing/dayViewScene';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** Within this time the server has answered, in ms. */
const ANSWER = 20;

const data = { zeitquelle: 'server', sekundenZeigen: true };

/** A page just opened: nothing is known of the server yet. */
let mountDayView: typeof mountDayViewOf;

beforeEach(async () => {
    vi.resetModules();
    ({ mountDayView } = await import('../lib/testing/dayViewScene'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** What one sees as the time: nothing while its place is empty. */
const timeOf = (container: HTMLElement): string => {
    const clock = container.querySelector<HTMLElement>('[data-datetime-clock]') as HTMLElement;
    return clock.style.visibility === 'hidden' ? '' : clock.textContent.replace(/\s+/g, ' ').trim();
};

// Every test imports the scene afresh; the first import takes about 2 s alone, more under load.
describe('the Tagesblick after the server’s clock', { timeout: 20_000 }, () => {
    it.each([
        ['goes right', 0, '14:05 00'],
        ['is behind', 3 * HOUR + 7 * SECOND, '17:05 07'],
        ['is ahead', -(2 * MINUTE + 30 * SECOND), '14:02 30'],
    ])('shows the right time on a device that %s', async (_case, ahead, time) => {
        setWebServer({ ahead });
        const { container } = await mountDayView({ data });
        await pass(ANSWER);

        expect(timeOf(container)).toBe(time);
    });

    it('shows no time before the first answer, and asks for it every minute', async () => {
        const server = setWebServer({ ahead: HOUR, reachable: false });
        const { container } = await mountDayView({ data });
        const seen = new Set([timeOf(container)]);
        for (let second = 0; second < 150; second++) {
            await pass(SECOND);
            seen.add(timeOf(container));
        }
        expect([...seen]).toEqual(['', '––:–– ––']);
        expect(server.asked).toBe(3);

        server.reachable = true;
        await pass(30 * SECOND + ANSWER);
        expect(timeOf(container)).toBe('15:08 00');
    });

    it('keeps the last known difference when the server falls silent', async () => {
        const server = setWebServer({ ahead: HOUR });
        const { container } = await mountDayView({ data });
        await pass(ANSWER);

        server.reachable = false;
        await pass(2 * HOUR);

        expect(timeOf(container)).toBe('17:05 00');
    });

    it('is set by the server every hour', async () => {
        const server = setWebServer({ ahead: HOUR });
        const { container } = await mountDayView({ data });
        await pass(ANSWER);

        // The device loses time.
        server.ahead += 10 * SECOND;
        await pass(HOUR);

        expect(timeOf(container)).toBe('16:05 10');
        expect(server.asked).toBe(2);
    });

    it('never takes an answer somebody has kept', async () => {
        const server = setWebServer({ ahead: HOUR });
        const { container } = await mountDayView({ data });
        await pass(ANSWER);

        // A cache between the server and the page.
        Object.assign(server, { ahead: 0, headers: { age: '3600' } });
        await pass(HOUR);

        expect(timeOf(container)).toBe('16:05 00');
        expect(server.asked).toBe(2);
    });

    it.each([
        ['the device has slept', 8 * HOUR, 8 * HOUR],
        ['the device’s clock has been put right', 3 * HOUR, 0],
        ['the device’s clock has been set back', -3 * HOUR, 0],
    ])('asks at once when %s', async (_case, jump, slept) => {
        const server = setWebServer({ ahead: 3 * HOUR });
        const { container } = await mountDayView({ data });
        await pass(ANSWER);

        vi.setSystemTime(Date.now() + jump);
        server.ahead -= jump - slept;
        await pass(SECOND);

        expect(server.asked).toBe(2);
        expect(timeOf(container)).toBe(slept ? '01:05 01' : '17:05 01');
    });

    it('asks once for all widgets, and they tick with those that go by the device', async () => {
        const server = setWebServer({ ahead: HOUR + 400 });
        const widgets = [
            await mountDayView({ data }),
            await mountDayView({ data }),
            await mountDayView({ data: { ...data, zeitquelle: 'geraet' } }),
        ];
        await pass(ANSWER);
        const times = (): string[] => widgets.map(({ container }) => timeOf(container));

        await pass(SECOND - ANSWER - 1);
        expect(times()).toEqual(['15:05 00', '15:05 00', '14:05 00']);
        await pass(1);
        expect(times()).toEqual(['15:05 01', '15:05 01', '14:05 01']);
        expect(server.asked).toBe(1);
    });

    it.each([0, 300, 700, 999])('leaves a device that goes right alone, asked %i ms into a second', async into => {
        vi.setSystemTime(PRUEFMOMENT + into);
        setWebServer();
        const { container } = await mountDayView({ data: { ...data, sekundenZeigen: false } });
        const { container: device } = await mountDayView({ data: { sekundenZeigen: false } });
        await pass(MINUTE - into - 1);
        expect([timeOf(container), timeOf(device)]).toEqual(['14:05', '14:05']);

        await pass(1);
        expect([timeOf(container), timeOf(device)]).toEqual(['14:06', '14:06']);
    });

    it('never takes an answer the device has slept over', async () => {
        const server = setWebServer({ ahead: HOUR, takes: SECOND });
        const { container } = await mountDayView({ data });
        await pass(600);

        vi.setSystemTime(Date.now() + 8 * HOUR);
        const seen = new Set<string>();
        for (let tenth = 0; tenth < 30; tenth++) {
            await pass(100);
            seen.add(timeOf(container).slice(0, 5));
        }

        expect([...seen]).toEqual(['', '23:05']);
        expect(server.asked).toBe(2);
    });

    it('takes a slow answer for now and asks again after a minute', async () => {
        const server = setWebServer({ ahead: 3 * HOUR, takes: 5 * SECOND });
        const { container } = await mountDayView({ data });
        await pass(5 * SECOND);
        expect(timeOf(container)).toBe('17:05 05');

        await pass(55 * SECOND);
        expect(server.asked).toBe(2);
    });
});
