/**
 * The Darstellung Kompass of Sonne & Mond, rendered from raw data: the sun-position diagram — the edge the horizon,
 * the middle straight up, the day's path with its rise and set directions, the sun at its place —, the house turned by
 * the Hausdrehung with its besonnte facades, and its Kennzeilen: where the sun stands, its height and azimuth, the
 * sides in the sun, sunrise and sunset with their directions. The polar day and night, the widget without a Standort
 * and what a screen reader gets. Without a catalog the keys stand for their texts.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/compass.test
 * @remarks
 * Sunrise and sunset in Berlin on 4 September 2026 against the U.S. Naval Observatory (06:22 and 19:48 CEST, as in
 * `widgets/families/datetime/shared/sun.test`); the sun's height and azimuth from the family's calculation, which that test holds to
 * USNO.
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sunAzimuth, sunHeight } from '@/widgets/families/datetime/shared/sun';
import type { DateTimeScene } from '@/testing/dateTimeScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { panelNote } from '@/testing/panelNote';
import { readAloud } from '@/testing/readAloud';
import { mountSunMoon } from './sunMoonScene';
import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';

beforeEach(() => setDeviceClock());

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Kompass without an Inhaltsabstand, in a box that holds everything. */
const COMPASS = { darstellung: 'kompass', inhaltsabstand: 0 };
const LARGE = { width: 520, height: 520 };
const BERLIN = { latitude: 52.52, longitude: 13.405 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };

const mount = (scene: DateTimeScene = {}): ReturnType<typeof mountSunMoon> =>
    mountSunMoon({ box: LARGE, ...scene, data: { ...COMPASS, ...scene.data } });

const plain = (text: string | null | undefined): string => (text ?? '').replace(/[\u202f\u00a0]/g, ' ');
const textOf = (container: ParentNode, part: string): string[] =>
    [...container.querySelectorAll(`[data-datetime-compass-${part}]`)].map(element => plain(element.textContent));
const numberOf = (element: Element | null, name: string): number => Number(element?.getAttribute(name));

/** The minutes of the day of every time in a text. */
const minutesIn = (text: string): number[] =>
    [...text.matchAll(/(\d{1,2}):(\d{2})/g)].map(([, hours, minutes]) => Number(hours) * 60 + Number(minutes));

/** The angles in a text, e.g. „(74°)“. */
const anglesIn = (text: string): number[] => [...text.matchAll(/\((\d+)°\)/g)].map(([, degrees]) => Number(degrees));

/** Where a point of the drawing stands from its middle: its direction clockwise from north, its share of the edge. */
function polarOf(container: ParentNode, point: Element | null): { azimuth: number; share: number } {
    const horizon = container.querySelector('[data-datetime-compass-horizon]');
    const [cx, cy, r] = ['cx', 'cy', 'r'].map(name => numberOf(horizon, name));
    const dx = numberOf(point, 'cx') - cx;
    const dy = numberOf(point, 'cy') - cy;
    return { azimuth: ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360, share: Math.hypot(dx, dy) / r };
}

/** The difference of two directions, 0 to 180. */
const apart = (one: number, other: number): number => 180 - Math.abs(((((one - other) % 360) + 360) % 360) - 180);

describe('the Kennzeilen in Berlin', () => {
    it('say where the sun stands, how high, and its azimuth', async () => {
        const { container } = await mount();
        const height = sunHeight(Date.now(), BERLIN);
        const azimuth = sunAzimuth(Date.now(), BERLIN);

        expect(textOf(container, 'where')).toEqual(['datetime_kompass_sonne_im(datetime_richtung_s)']);
        const [position] = textOf(container, 'position');
        const [, high, degrees] = /^datetime_kompass_hoch\((\d+,\d)°\) · datetime_kompass_azimut\((\d+)°\)$/.exec(
            position,
        )!;
        expect(Number(high.replace(',', '.'))).toBeCloseTo(height, 1);
        expect(Number(degrees)).toBe(Math.round(azimuth));
    });

    it('write sunrise and sunset with their directions', async () => {
        const { container } = await mount();
        const [times] = textOf(container, 'times');

        const [rises, sets] = minutesIn(times);
        expect(Math.abs(rises - (6 * 60 + 22))).toBeLessThanOrEqual(1);
        expect(Math.abs(sets - (19 * 60 + 48))).toBeLessThanOrEqual(1);
        const [rise, set] = anglesIn(times);
        expect(rise).toBeGreaterThan(60);
        expect(rise).toBeLessThan(90);
        expect(set).toBeGreaterThan(270);
        expect(set).toBeLessThan(300);
    });

    it('name the sides in the sun, with the front to the south by default', async () => {
        const { container } = await mount();

        expect(textOf(container, 'sides')).toEqual([
            'datetime_kompass_sonne_auf(datetime_seite_s und datetime_seite_w)',
        ]);
    });
});

describe('the diagram', () => {
    it('sets the sun at its azimuth, the nearer the middle the higher it stands', async () => {
        const { container } = await mount();
        const { azimuth, share } = polarOf(container, container.querySelector('[data-datetime-compass-sun]'));

        expect(apart(azimuth, sunAzimuth(Date.now(), BERLIN))).toBeLessThan(0.5);
        expect(share).toBeCloseTo((90 - sunHeight(Date.now(), BERLIN)) / 90, 2);
    });

    it('draws the day’s path with a mark for the sunrise and the sunset on the horizon', async () => {
        const { container } = await mount();

        expect(container.querySelector('[data-datetime-compass-path]')?.getAttribute('d')).toMatch(/^M/);
        for (const [part, from, to] of [
            ['rise', 60, 90],
            ['set', 270, 300],
        ] as const) {
            const mark = container.querySelector(`[data-datetime-compass-${part}]`);
            const { azimuth, share } = polarOf(container, mark);
            expect(azimuth).toBeGreaterThan(from);
            expect(azimuth).toBeLessThan(to);
            expect(share).toBeCloseTo(1, 1);
        }
    });

    it('turns the house by the Hausdrehung and marks the facades in the sun', async () => {
        const litOf = (container: ParentNode): number[] =>
            [...container.querySelectorAll('[data-datetime-compass-facade][data-lit="true"]')].map(facade =>
                Number(facade.getAttribute('data-normal')),
            );
        const { container, update } = await mount();
        expect(litOf(container)).toEqual([180, 270]);

        await update({ data: { ...COMPASS, hausDrehung: 45 } });
        expect(container.querySelector('[data-datetime-compass-house]')?.getAttribute('transform')).toContain(
            'rotate(45',
        );
        expect(litOf(container)).toEqual([135, 225]);
        expect(textOf(container, 'sides')).toEqual([
            'datetime_kompass_sonne_auf(datetime_seite_so und datetime_seite_sw)',
        ]);
    });
});

describe('near the pole', () => {
    it('draws the path of the midnight sun without a sunrise or sunset', async () => {
        setDeviceClock(Date.parse('2026-06-15T10:00:00Z'), 'Europe/Oslo');
        const { container } = await mount({ system: TROMSO });

        expect(textOf(container, 'times')).toEqual(['datetime_polartag']);
        expect(container.querySelector('[data-datetime-compass-path]')?.getAttribute('d')).toMatch(/^M/);
        expect(container.querySelector('[data-datetime-compass-rise], [data-datetime-compass-set]')).toBeNull();
    });

    it('draws no path in the polar night, the sun below the horizon at its edge', async () => {
        setDeviceClock(Date.parse('2026-12-15T10:00:00Z'), 'Europe/Oslo');
        const { container } = await mount({ system: TROMSO });

        expect(textOf(container, 'times')).toEqual(['datetime_polarnacht']);
        expect(container.querySelector('[data-datetime-compass-path]')).toBeNull();
        expect(textOf(container, 'where')).toEqual(['datetime_kompass_unter_horizont']);
        expect(textOf(container, 'position')[0]).toMatch(/^datetime_kompass_darunter\(\d+,\d°\) · /);
        expect(textOf(container, 'sides')).toEqual(['datetime_kompass_keine_seite']);
        const { share } = polarOf(container, container.querySelector('[data-datetime-compass-sun]'));
        expect(share).toBeCloseTo(1, 2);
    });
});

describe('one horizon with the sun times', () => {
    /** Where the path starts and ends, as directions clockwise from north. */
    function pathEndsOf(container: ParentNode): number[] {
        const horizon = container.querySelector('[data-datetime-compass-horizon]');
        const [cx, cy] = ['cx', 'cy'].map(name => numberOf(horizon, name));
        const points = [
            ...(container.querySelector('[data-datetime-compass-path]')?.getAttribute('d') ?? '').matchAll(
                /[ML](-?[\d.]+) (-?[\d.]+)/g,
            ),
        ].map(([, x, y]) => ((Math.atan2(Number(x) - cx, cy - Number(y)) * 180) / Math.PI + 360) % 360);
        return [points[0], points[points.length - 1]];
    }

    it('has the sun above the horizon from the written sunrise on, with sun on its sides', async () => {
        // Two minutes after the sunrise of 06:22: its centre still under 0°, its edge above the horizon.
        setDeviceClock(Date.parse('2026-09-04T04:24:00Z'));
        const { container } = await mount();

        expect(sunHeight(Date.now(), BERLIN)).toBeLessThan(0);
        expect(textOf(container, 'where')).toEqual(['datetime_kompass_sonne_im(datetime_richtung_o)']);
        expect(textOf(container, 'position')[0]).toMatch(/^datetime_kompass_hoch\(/);
        expect(textOf(container, 'sides')).not.toEqual(['datetime_kompass_keine_seite']);
        expect(container.querySelector('[data-datetime-compass-sun]')?.getAttribute('fill')).not.toBe('none');
    });

    it('ends the day’s path at the marks of the sunrise and the sunset', async () => {
        const { container } = await mount();
        const [start, end] = pathEndsOf(container);
        const { azimuth: rise } = polarOf(container, container.querySelector('[data-datetime-compass-rise]'));
        const { azimuth: set } = polarOf(container, container.querySelector('[data-datetime-compass-set]'));

        expect(apart(start, rise)).toBeLessThan(0.3);
        expect(apart(end, set)).toBeLessThan(0.3);
    });

    it('has the sun above the horizon on a polar day, though its centre dips under 0°', async () => {
        // The midnight sun on the polar circle: its centre 0.4° under 0° at the lowest, its edge never under the horizon.
        setDeviceClock(Date.parse('2026-06-20T22:46:00Z'), 'Europe/Oslo');
        const place = { latitude: 66.2, longitude: 18.96 };
        const { container } = await mount({ system: place });

        expect(sunHeight(Date.now(), place)).toBeLessThan(0);
        expect(textOf(container, 'times')).toEqual(['datetime_polartag']);
        expect(textOf(container, 'where')).toEqual(['datetime_kompass_sonne_im(datetime_richtung_n)']);
        expect(textOf(container, 'sides')[0]).toMatch(/^datetime_kompass_sonne_auf\(.*datetime_seite_n\b/);
    });
});

describe('without a Standort', () => {
    it('shows no diagram and no lines, and tells the panel', async () => {
        const note = panelNote(DateTimeSunMoonCollectionWidget, 'platzSonneMond');
        const { container } = await mount({ system: {}, editMode: true });
        pass(5000);

        expect(container.querySelector('[data-datetime-compass-view]')).toBeNull();
        expect(textOf(container, 'where')).toEqual([]);
        expect(container.querySelector('[data-datetime-compass-missing]')?.textContent).toContain('–');
        expect(note()).toBe('datetime_platz_standort(datetime_darstellung_kompass)');
    });
});

it('reads the drawn diagram as where the sun stands and the sides in the sun', async () => {
    const { container } = await mount();
    const heard = readAloud(container).map(plain);

    expect(heard).toContainEqual(
        expect.stringMatching(
            /^datetime_kompass_sonne_im\(datetime_richtung_s\), datetime_kompass_hoch\(\d+,\d°\), datetime_kompass_azimut\(\d+°\); datetime_kompass_sonne_auf\(datetime_seite_s und datetime_seite_w\)$/,
        ),
    );
});
