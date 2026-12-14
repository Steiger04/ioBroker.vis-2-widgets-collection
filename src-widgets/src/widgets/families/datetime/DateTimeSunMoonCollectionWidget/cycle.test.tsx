/**
 * The Darstellung Mondzyklus of Sonne & Mond, rendered from raw data: the arc from new moon over full moon back to new
 * moon with its small moons and the mark at today's place — not at the next step —, the age and the phase name above
 * it, the next four main phases with date and time in the Zone des Widgets below it; the narrow strip in a flat box;
 * the widget without a Standort and what a screen reader gets. Without a catalog the keys stand for their texts.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/cycle.test
 * @remarks
 * The main phases against the U.S. Naval Observatory (aa.usno.navy.mil, `moon/phases/date`, as in
 * `widgets/families/datetime/shared/moonPhases.test`): last quarter 2026-09-04 07:51 UTC, new moon 09-11 03:27, first quarter 09-18 20:44,
 * full moon 09-26 16:49, last quarter 10-03 13:25 UTC. The family's calculation is good to two minutes: times are
 * compared so.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { moonInk } from '@/widgets/families/datetime/shared/moon';
import { moonLightOf } from '@/widgets/families/datetime/shared/moonPosition';
import type { DateTimeScene } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { panelNote } from '@/testing/panelNote';
import { readAloud } from '@/testing/readAloud';
import { mountSunMoon } from './sunMoonScene';
import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Mondzyklus without an Inhaltsabstand, in a box that holds everything. */
const CYCLE = { darstellung: 'mondzyklus', inhaltsabstand: 0 };
const LARGE = { width: 520, height: 520 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };

const mount = (scene: DateTimeScene = {}): ReturnType<typeof mountSunMoon> =>
    mountSunMoon({ box: LARGE, ...scene, data: { ...CYCLE, ...scene.data } });

const plain = (text: string | null | undefined): string => (text ?? '').replace(/[\u202f\u00a0]/g, ' ');
const textOf = (container: ParentNode, part: string): string[] =>
    [...container.querySelectorAll(`[data-datetime-cycle-${part}]`)].map(element => plain(element.textContent));
const arrangementOf = (container: ParentNode): string | undefined =>
    container.querySelector<HTMLElement>('[data-datetime-arrangement]')?.dataset.datetimeArrangement;

/** The middles of the small moons along the cycle, from the new moon on the left. */
const stationsOf = (container: ParentNode): number[] =>
    [...container.querySelectorAll('[data-datetime-cycle-station]')].map(
        station => Number(station.getAttribute('x')) + Number(station.getAttribute('width')) / 2,
    );

/** Where the mark stands between the first and the last new moon, 0 to 1. */
function markOf(container: ParentNode): number {
    const stations = stationsOf(container);
    const mark = Number(container.querySelector('[data-datetime-cycle-mark]')?.getAttribute('cx'));
    return (mark - stations[0]) / (stations[stations.length - 1] - stations[0]);
}

/** The minutes of the day of a time in a text („05:27“, „11:27 PM“). */
function minutesIn(text: string): number[] {
    return [...text.matchAll(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/g)].map(([, hours, minutes, period]) => {
        const hour = (Number(hours) % (period ? 12 : 24)) + (period === 'PM' ? 12 : 0);
        return hour * 60 + Number(minutes);
    });
}

/** Whether the time in a text is the one given, to two minutes. */
const expectTime = (text: string, expected: string): void => {
    const [found] = minutesIn(text);
    expect(Math.abs(found - minutesIn(expected)[0])).toBeLessThanOrEqual(2);
};

describe('the arc', () => {
    it('shows nine small moons from new moon over full moon back to new moon', async () => {
        const { container } = await mount();

        expect(arrangementOf(container)).toBe('bogen');
        const stations = stationsOf(container);
        expect(stations).toHaveLength(9);
        expect([...stations].sort((a, b) => a - b)).toEqual(stations);
    });

    it('sets the mark at today’s place in the cycle, not at the next step', async () => {
        const { container } = await mount();
        const { phase } = moonLightOf(Date.now());

        expect(markOf(container)).toBeCloseTo(phase, 3);
        // Last quarter four hours ago: past the step of the last quarter, by a little.
        expect(markOf(container) - 0.75).toBeGreaterThan(0.004);
    });

    it('shows the moon of today in the mark, and no small moon under it', async () => {
        const { container } = await mount();
        const mark = container.querySelector('[data-datetime-cycle-mark]')!;
        const centre = { x: Number(mark.getAttribute('cx')), y: Number(mark.getAttribute('cy')) };
        const moon = container.querySelector('[data-datetime-cycle-moon]')!;
        const box = (element: Element): number[] => ['x', 'y', 'width'].map(name => Number(element.getAttribute(name)));
        const [x, y, width] = box(moon);
        expect([x + width / 2, y + width / 2]).toEqual([centre.x, centre.y].map(at => expect.closeTo(at, 3)));
        const stations = [...container.querySelectorAll('[data-datetime-cycle-station]')].map(box);
        const radius = Number(mark.getAttribute('r'));
        for (const [left, top, size] of stations) {
            const distance = Math.hypot(left + size / 2 - centre.x, top + size / 2 - centre.y);
            expect(size === 0 || distance >= radius + size / 2).toBe(true);
        }
    });

    it('moves the mark with the days', async () => {
        setDeviceClock(Date.parse('2026-09-18T20:44:00Z'));
        const { container } = await mount();

        expect(markOf(container)).toBeCloseTo(0.25, 2);
    });

    it('names the age and the phase of the day above it', async () => {
        const { container } = await mount();

        expect(textOf(container, 'age')).toEqual(['datetime_mond_alter(23|29,5)']);
        expect(textOf(container, 'name')).toEqual(['datetime_mond_letztes_viertel']);
    });
});

describe('the next four main phases', () => {
    it('stand in their order with date and time in the Zone des Widgets', async () => {
        const { container } = await mount();
        const mains = textOf(container, 'main');

        expect(mains).toHaveLength(4);
        expect(mains.map(text => text.split(/\s/)[0])).toEqual([
            'datetime_mond_neumond',
            'datetime_mond_erstes_viertel',
            'datetime_mond_vollmond',
            'datetime_mond_letztes_viertel',
        ]);
        expect(mains.map(text => text.match(/\d{1,2}\.(?= )/)?.[0])).toEqual(['11.', '18.', '26.', '3.']);
        ['05:27', '22:44', '18:49', '15:25'].forEach((time, index) => expectTime(mains[index], time));
    });

    it('follow the Zone des Widgets and its Stundenformat, also to another day', async () => {
        // In New York the new moon comes on the evening of 10 September.
        const { container } = await mount({ data: { zeitzone: 'America/New_York', stundenformat: 'h12' }, lang: 'en' });
        const [newMoon, , full] = textOf(container, 'main');

        expect(newMoon).toMatch(/\b10\b/);
        expectTime(newMoon, '11:27 PM');
        expectTime(full, '12:49 PM');
    });
});

describe('in a flat box', () => {
    it('lies as a narrow strip with the mark at today’s place', async () => {
        const { container } = await mount({ box: { width: 420, height: 76 } });

        expect(arrangementOf(container)).toBe('leiste');
        expect(stationsOf(container)).toHaveLength(9);
        expect(markOf(container)).toBeCloseTo(moonLightOf(Date.now()).phase, 3);
        expect(textOf(container, 'main')).toEqual([]);
    });
});

describe('without a Standort', () => {
    it('shows all of it, and tells the panel nothing', async () => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        const { container } = await mount({ system: {}, editMode: true });
        pass(5000);

        expect(stationsOf(container)).toHaveLength(9);
        expect(textOf(container, 'main')).toHaveLength(4);
        expect(note()).toBeUndefined();
    });

    // Until their pictures stand (happy-dom draws none) the crescents, in dark ink on the light card.
    it('shows the moons as they stand in the north; from Sydney turned round', async () => {
        const inkOf = async (system: DateTimeScene['system']): Promise<string | null | undefined> => {
            const { container } = await mount({ system });
            pass(5000);
            return container.querySelectorAll('[data-datetime-cycle-station] path')[2]?.getAttribute('d');
        };

        expect(await inkOf({})).toBe(moonInk(0.25, { south: false, dark: true }));
        expect(await inkOf(SYDNEY)).toBe(moonInk(0.25, { south: true, dark: true }));
    });
});

it('reads the drawn arc as the age and the next main phases with date and time', async () => {
    const { container } = await mount();
    const heard = readAloud(container).map(plain);
    const cycle = heard.find(text => text.startsWith('datetime_vorlesen_mondzyklus('));

    expect(cycle).toMatch(
        /^datetime_vorlesen_mondzyklus\(datetime_mond_alter\(23\|29,5\)\|datetime_mond_neumond Freitag, 11\. September, \d\d:\d\d; datetime_mond_erstes_viertel .+; datetime_mond_vollmond .+; datetime_mond_letztes_viertel Samstag, 3\. Oktober, \d\d:\d\d\)$/,
    );
    expectTime(cycle!.split('; ')[0], '05:27');
});
