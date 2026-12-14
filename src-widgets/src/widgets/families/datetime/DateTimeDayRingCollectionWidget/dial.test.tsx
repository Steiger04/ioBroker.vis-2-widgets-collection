/**
 * The clock face of the Tagesring, rendered from raw data: its hands by the clock in the widget's zone, its 60 ticks,
 * its numerals and its small date, and nothing of the day.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dial.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import { mountDayRing } from '@/testing/dayRingScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { drawnAngleOf } from './drawnAngle';
import { setWebServer } from '@/testing/webServer';
import { channelsOf } from '@/core/util/colorDerivation';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { neutralColors } from '@/widgets/families/shared/neutralColors';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const DIAL = { darstellung: 'zifferblatt' };

const handOf = (container: HTMLElement, hand: 'hour' | 'minute' | 'second'): Element | null =>
    container.querySelector(`[data-datetime-hand="${hand}"]`);

const angleOf = (container: HTMLElement, hand: 'hour' | 'minute' | 'second'): number =>
    drawnAngleOf(handOf(container, hand));

beforeEach(() => setDeviceClock());

describe('the hands of the clock face', () => {
    it('stand at 14:05: the hour hand past the 2, the minute hand on the 1, no second hand', async () => {
        const { container } = await mountDayRing({ data: DIAL });

        expect(container.querySelector('[data-datetime-dial]')).not.toBeNull();
        expect(angleOf(container, 'hour')).toBeCloseTo(62.5, 5);
        expect(angleOf(container, 'minute')).toBeCloseTo(30, 5);
        expect(handOf(container, 'second')).toBeNull();
    });

    it('jump each minute: the minute hand onto the next tick, the hour hand by half a degree', async () => {
        const { container } = await mountDayRing({ data: DIAL });

        pass(59_000);

        expect(angleOf(container, 'minute')).toBeCloseTo(30, 5);

        pass(1_000);

        expect(angleOf(container, 'hour')).toBeCloseTo(63, 5);
        expect(angleOf(container, 'minute')).toBeCloseTo(36, 5);
    });

    it('show a second hand with seconds that jumps onto the next tick each second', async () => {
        const { container } = await mountDayRing({ data: { ...DIAL, sekundenZeigen: true } });

        expect(angleOf(container, 'second')).toBeCloseTo(0, 5);

        pass(13_000);

        expect(angleOf(container, 'second')).toBeCloseTo(78, 5);
        expect(angleOf(container, 'minute')).toBeCloseTo(30, 5);
    });

    it.each([
        ['midnight', '2026-09-03T22:00:00Z', 0, 0],
        ['noon', '2026-09-04T10:00:00Z', 0, 0],
        ['23:30', '2026-09-04T21:30:00Z', 345, 180],
        ['6:00', '2026-09-04T04:00:00Z', 180, 0],
    ])('stand on a 12-hour face at %s', async (_case, at, hour, minute) => {
        setDeviceClock(Date.parse(at));
        const { container } = await mountDayRing({ data: { ...DIAL, stundenformat: 'h24' } });

        expect(angleOf(container, 'hour')).toBeCloseTo(hour, 5);
        expect(angleOf(container, 'minute')).toBeCloseTo(minute, 5);
    });

    it('go by the clock in the zone of the widget', async () => {
        const { container } = await mountDayRing({ data: { ...DIAL, zeitzone: 'America/New_York' } });

        expect(angleOf(container, 'hour')).toBeCloseTo(242.5, 5);
        expect(angleOf(container, 'minute')).toBeCloseTo(30, 5);
    });
});

describe('the hands after the server’s clock', () => {
    it('stand none before the first answer, then as far off as the server is', async () => {
        // 1 h 20 min 7 s ahead of the device: 15:25:07.
        setWebServer({ ahead: 80 * 60_000 + 7_000 });
        const { container } = await mountDayRing({ data: { ...DIAL, zeitquelle: 'server', sekundenZeigen: true } });

        expect(handOf(container, 'hour')).toBeNull();
        expect(handOf(container, 'second')).toBeNull();

        await act(async () => void (await vi.advanceTimersByTimeAsync(20)));

        expect(angleOf(container, 'hour')).toBeCloseTo(102.5, 5);
        expect(angleOf(container, 'minute')).toBeCloseTo(150, 5);
        expect(angleOf(container, 'second')).toBeCloseTo(42, 5);
    });
});

const numeralsOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-datetime-numeral]')].map(numeral => numeral.textContent ?? '');

describe('the face of the clock', () => {
    it('has 60 ticks, the twelve hour ticks longer and stronger, and no circle at the edge', async () => {
        const { container } = await mountDayRing({ data: DIAL, box: { width: 240, height: 240 } });
        const ticks = [...container.querySelectorAll('[data-datetime-tick]')];
        const hours = ticks.filter(tick => tick.getAttribute('data-datetime-tick') === 'hour');
        const minutes = ticks.filter(tick => tick.getAttribute('data-datetime-tick') === 'minute');
        const lengthOf = (tick: Element): number => Number(tick.getAttribute('y2')) - Number(tick.getAttribute('y1'));
        const widthOf = (tick: Element): number => Number(tick.getAttribute('stroke-width'));

        expect(ticks).toHaveLength(60);
        expect(hours.map(tick => drawnAngleOf(tick))).toEqual([0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]);
        expect(Math.min(...hours.map(lengthOf))).toBeGreaterThan(Math.max(...minutes.map(lengthOf)));
        expect(Math.min(...hours.map(widthOf))).toBeGreaterThan(Math.max(...minutes.map(widthOf)));
        expect(container.querySelector('[data-datetime-dial] circle:not([data-datetime-centre])')).toBeNull();
    });

    // Stepped further only where a card as it paints asks for it (Glas, a Theme-Verlauf): widgets/families/datetime/shared/familyContrast.
    it('draws its ticks in the Neutralstufe’s tick where that holds 3:1 on every card', async () => {
        const { container } = await mountDayRing({ data: DIAL });
        const { tick } = neutralColors(resolveCollectionTheme(Theme('light'), undefined, {}));
        const strokes = new Set(
            [...container.querySelectorAll('[data-datetime-tick]')].map(line =>
                JSON.stringify(channelsOf(line.getAttribute('stroke') ?? '')),
            ),
        );

        expect([...strokes]).toEqual([JSON.stringify(channelsOf(tick))]);
    });

    it.each([
        ['keine', []],
        ['vier', ['12', '3', '6', '9']],
        ['alle', ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']],
        ['an unknown value as vier', ['12', '3', '6', '9']],
    ])('shows the numerals by Ziffern: %s', async (ziffern, numerals) => {
        const { container } = await mountDayRing({ data: { ...DIAL, ziffern } });

        expect(numeralsOf(container)).toEqual(numerals);
    });

    it('shows 12, 3, 6 and 9 by default, 1 to 12 in every language and hour format, without AM and PM', async () => {
        for (const [lang, stundenformat] of [
            ['de', undefined],
            ['en', 'h12'],
            ['zh-cn', 'h12'],
            ['ar', undefined],
        ]) {
            const { container } = await mountDayRing({ data: { ...DIAL, stundenformat }, lang });

            expect(numeralsOf(container)).toEqual(['12', '3', '6', '9']);
            container.remove();
        }
    });

    it('shows the date small below the centre, and nothing of the day', async () => {
        const { container } = await mountDayRing({ data: DIAL, box: { width: 528, height: 528 } });
        const date = container.querySelector<HTMLElement>('[data-datetime-date]');
        const clockFont = 64;

        expect(date?.textContent).toBe('Freitag, 4. September');
        expect(Number.parseFloat(date?.style.fontSize ?? '')).toBeLessThan(clockFont / 2);
        for (const part of ['ring', 'track', 'now', 'clock', 'hour']) {
            expect(container.querySelector(`[data-datetime-${part}]`)).toBeNull();
        }
    });

    it('shows the date in its short form where the full one has no room', async () => {
        const { container } = await mountDayRing({ data: DIAL, box: { width: 240, height: 240 } });

        expect(container.querySelector('[data-datetime-date]')?.textContent).toBe('Fr., 4. Sept.');
    });

    it('leaves out the date when it is switched off', async () => {
        const { container } = await mountDayRing({ data: { ...DIAL, datumZeigen: false } });

        expect(container.querySelector('[data-datetime-date]')).toBeNull();
        expect(handOf(container, 'minute')).not.toBeNull();
    });

    it('keeps its ticks and numerals without a time, without hands, centre and date', async () => {
        const { container } = await mountDayRing({ data: { ...DIAL, zeitzone: 'Mars/Olympus_Mons' } });

        expect(container.querySelectorAll('[data-datetime-tick]')).toHaveLength(60);
        expect(numeralsOf(container)).toEqual(['12', '3', '6', '9']);
        expect(handOf(container, 'hour')).toBeNull();
        expect(handOf(container, 'minute')).toBeNull();
        expect(container.querySelector('[data-datetime-centre]')).toBeNull();
        expect(container.querySelector<HTMLElement>('[data-datetime-date]')?.style.visibility).toBe('hidden');
    });
});

describe('the clock face in a small box', () => {
    it('keeps its hands, its twelve hour ticks and its centre, without numerals and minute ticks', async () => {
        const { container } = await mountDayRing({
            data: { ...DIAL, ziffern: 'alle' },
            box: { width: 84, height: 84 },
        });
        const ticks = [...container.querySelectorAll('[data-datetime-tick]')];

        expect(ticks.map(tick => tick.getAttribute('data-datetime-tick'))).toEqual(Array(12).fill('hour'));
        expect(numeralsOf(container)).toEqual([]);
        expect(handOf(container, 'hour')).not.toBeNull();
        expect(handOf(container, 'minute')).not.toBeNull();
        expect(container.querySelector('[data-datetime-centre]')).not.toBeNull();
    });
});
