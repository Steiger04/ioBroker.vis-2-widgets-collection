/**
 * The Zeitpunkte without a time that could be wrong (ADR-0129, Nachtrag „the Zeitpunkte, too“): with `server` no
 * value before the first answer; with an unknown zone only what reads the zone shows „–“ — calendar days, times of
 * day, patterns, Abstände in days and every Unterzeile —, an Abstand in minutes and hours stays; a bound zone that
 * loads leaves only those empty. After a pause or a jump of the clock the values are right within a second, and they
 * follow the zone of the device. The size follows none of it.
 *
 * @module DateTimePointsCollectionWidget/pointsWithoutTime.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock, setDeviceZone } from '../lib/testing/deviceClock';
import { reportedState } from '../lib/testing/reportedState';
import { setWebServer } from '../lib/testing/webServer';

import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import type { mountPoints as mountPointsOf } from '../lib/testing/pointsScene';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Within this time the server has answered, in ms. */
const ANSWER = 20;

/** A page just opened: nothing is known of the server yet. */
let mountPoints: typeof mountPointsOf;

beforeEach(async () => {
    vi.resetModules();
    ({ mountPoints } = await import('../lib/testing/pointsScene'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** A part of every row as it stands: its text, empty while its room stays empty. */
const partsOf = (container: HTMLElement, part: 'value' | 'subline'): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => {
        // The drawing, not the text a screen reader finds over it.
        const drawn = row.querySelector<HTMLElement>(
            part === 'value' ? '[data-datetime-value]' : '[data-datetime-subline] > [aria-hidden]',
        );
        return drawn?.style.visibility === 'hidden' ? '' : (drawn?.textContent ?? '');
    });

const valuesOf = (container: HTMLElement): string[] => partsOf(container, 'value');
const sublinesOf = (container: HTMLElement): string[] => partsOf(container, 'subline');

/** The places of the Fortschritt: per row with one, its share filled in %, `'leer'` for a place without a track. */
const progressOf = (container: HTMLElement): (number | 'leer')[] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-progress]')].map(place => {
        const fill = place.querySelector<HTMLElement>('[data-datetime-progress-fill]');
        return fill ? Number.parseFloat(fill.style.width) : 'leer';
    });

/** How the widget lays out its rows: stage, fields and the size of the values. */
const layoutOf = (container: HTMLElement): string[] => {
    const grid = container.querySelector<HTMLElement>('[data-datetime-points]');
    const { gridTemplateColumns, gridAutoRows } = grid ? getComputedStyle(grid) : ({} as CSSStyleDeclaration);
    return [
        container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? 'none',
        `${gridTemplateColumns} ${gridAutoRows}`,
        ...[
            ...container.querySelectorAll<HTMLElement>(
                '[data-datetime-value] > *, [data-datetime-subline] > [aria-hidden]',
            ),
        ].map(part => `${getComputedStyle(part).fontSize} ${getComputedStyle(part).lineHeight}`),
        `${container.querySelectorAll('[data-datetime-progress]').length} progress`,
    ];
};

/** An entry: its fields, unnumbered, and the report of the state it reads. */
interface Entry {
    readonly fields: Record<string, unknown>;
    readonly state: Parameters<typeof reportedState>[1];
}

/** The widget's data and the host's values for entries reading the states `p.1` …, with the Unterzeile on. */
function sceneOf(entries: readonly Entry[]): DateTimeScene {
    return {
        data: Object.fromEntries([
            ['eintragAnzahl', entries.length],
            ['unterzeileZeigen', true],
            ...entries.flatMap(({ fields }, index) => [
                [`datenpunkt${index + 1}`, `p.${index + 1}`],
                ...Object.entries(fields).map(([field, value]) => [`${field}${index + 1}`, value]),
            ]),
        ]),
        values: Object.assign({}, ...entries.map(({ state }, index) => reportedState(`p.${index + 1}`, state))),
    };
}

/**
 * What reads no zone: Abstände in minutes and hours between two moments, ahead, behind, with seconds, and a Restdauer
 * with its Fortschritt and its Warnschwelle reached.
 */
const WITHOUT_ZONE: Entry[] = [
    { fields: { form: 'timestamp' }, state: { val: PRUEFMOMENT + 3 * HOUR } },
    { fields: { deutung: 'aenderung' }, state: { val: true, lc: PRUEFMOMENT - (DAY - MINUTE) } },
    {
        fields: { deutung: 'restdauer', einheit: 'min', gesamtdauer: 'p.total', warnschwelle: 60 },
        state: { val: 42, ts: PRUEFMOMENT },
    },
    { fields: { form: 'timestamp', aufloesung: 'sekunden' }, state: { val: PRUEFMOMENT + 90 * SECOND } },
];

/** What reads the zone: an Abstand in days (`auto` from 24 hours, `tage`), a calendar day, a pattern, a time of day, `tag`. */
const WITH_ZONE: Entry[] = [
    { fields: { form: 'timestamp' }, state: { val: PRUEFMOMENT + 3 * DAY } },
    { fields: { form: 'timestamp', aufloesung: 'tage' }, state: { val: PRUEFMOMENT + 3 * HOUR } },
    { fields: { form: 'iso' }, state: { val: '2026-09-05' } },
    { fields: { form: 'DD.MM.YYYY HH:mm' }, state: { val: '04.09.2026 16:05' } },
    { fields: { form: 'HH:mm' }, state: { val: '16:05' } },
    { fields: { form: 'tag' }, state: { val: Date.parse('2026-09-05T00:00:00+02:00') } },
];

/** Every entry, those without a zone first, and the Gesamtdauer of the Restdauer. */
const ALL: DateTimeScene = (() => {
    const scene = sceneOf([...WITHOUT_ZONE, ...WITH_ZONE]);
    return { ...scene, values: { ...scene.values, ...reportedState('p.total', { val: 60 }) } };
})();

/** What the entries show in Berlin at the Prüfmoment. */
const SHOWN_WITHOUT_ZONE = ['3 Std.', 'datetime_abstand_seit(23 Std. 59 Min.)', '42 Min.', '1:30'];
const SHOWN_WITH_ZONE = ['3 Tage', 'heute', 'morgen', '2 Std.', '2 Std.', 'morgen'];

/** A zone the browser does not know. */
const UNKNOWN = 'Mars/Olympus_Mons';

/** Each entry n times. */
const times = (n: number, text: string): string[] => Array<string>(n).fill(text);

describe('the Zeitpunkte with the server’s clock', { timeout: 20_000 }, () => {
    it('show no value before the first answer, no Unterzeile, no Fortschritt, no Kapsel; then the right ones', async () => {
        const server = setWebServer({ reachable: false });
        const { container } = await mountPoints({ ...ALL, data: { ...ALL.data, zeitquelle: 'server' } });

        expect(valuesOf(container)).toEqual(times(10, ''));
        await pass(5 * SECOND);
        expect(valuesOf(container)).toEqual(times(10, '–'));
        expect(sublinesOf(container)).toEqual(times(10, ''));
        expect(progressOf(container)).toEqual(['leer']);
        expect(container.querySelector('[data-datetime-warning]')).toBeNull();

        server.reachable = true;
        await pass(55 * SECOND + ANSWER);
        await pass(5 * SECOND);
        // A minute later.
        expect(valuesOf(container).slice(0, 3)).toEqual(['2 Std. 59 Min.', 'gestern', '41 Min.']);
        // 41 of 60 minutes left.
        expect(progressOf(container)[0]).toBeCloseTo(100 / 3 - 100 / 60, 5);
        expect(container.querySelector('[data-datetime-warning]')).not.toBeNull();
    });
});

describe('the Zeitpunkte in a zone the browser does not know', { timeout: 20_000 }, () => {
    /** The widget in that zone: like a binding, the zone counts as unknown after the family's wait of 5 s. */
    const mountUnknown = async (): Promise<HTMLElement> => {
        const { container } = await mountPoints({ ...ALL, data: { ...ALL.data, zeitzone: UNKNOWN } });
        await pass(5 * SECOND);
        return container;
    };

    it('show „–“ only for what reads the zone: days, calendar days, patterns, times of day', async () => {
        const container = await mountUnknown();

        // Five seconds on: the clock form with seconds counts down.
        expect(valuesOf(container)).toEqual([...SHOWN_WITHOUT_ZONE.slice(0, 3), '1:25', ...times(6, '–')]);
    });

    it('show „–“ for every Unterzeile, and keep the Fortschritt and the Kapsel of what reads no zone', async () => {
        const container = await mountUnknown();

        expect(sublinesOf(container)).toEqual(times(10, '–'));
        // 42 of 60 minutes left.
        expect(progressOf(container)[0]).toBeCloseTo(30, 5);
        expect(container.querySelectorAll('[data-datetime-warning]')).toHaveLength(1);
    });

    it('turn an entry from its Abstand to „–“ once it passes 24 hours', async () => {
        const container = await mountUnknown();
        expect(valuesOf(container)[1]).toBe('datetime_abstand_seit(23 Std. 59 Min.)');

        await pass(MINUTE - 5 * SECOND);

        expect(valuesOf(container)[1]).toBe('–');
    });

    it('are as they are in Berlin with the zone known, Unterzeilen included', async () => {
        const { container } = await mountPoints(ALL);

        expect(valuesOf(container)).toEqual([...SHOWN_WITHOUT_ZONE, ...SHOWN_WITH_ZONE]);
        expect(sublinesOf(container).every(subline => subline !== '' && subline !== '–')).toBe(true);
    });
});

describe('the Zeitpunkte while their bound zone loads', { timeout: 20_000 }, () => {
    /** The host puts an empty text where the binding has no value yet. */
    const loading: DateTimeScene = { ...ALL, data: { ...ALL.data, zeitzone: '' }, stored: { zeitzone: '{zeit.zone}' } };

    it('leave what reads the zone and the Unterzeilen empty at most 5 s, then „–“; the rest shows at once', async () => {
        const { container } = await mountPoints(loading);

        expect(valuesOf(container)).toEqual([...SHOWN_WITHOUT_ZONE, ...times(6, '')]);
        expect(sublinesOf(container)).toEqual(times(10, ''));

        await pass(4_900);
        expect(valuesOf(container)).toEqual([...SHOWN_WITHOUT_ZONE.slice(0, 3), '1:26', ...times(6, '')]);

        await pass(100);
        expect(valuesOf(container).slice(4)).toEqual(times(6, '–'));
        expect(sublinesOf(container)).toEqual(times(10, '–'));
    });

    it('take the zone once it arrives', async () => {
        const widget = await mountPoints(loading);

        await widget.update({ data: { ...ALL.data, zeitzone: 'Europe/Berlin' } });

        expect(valuesOf(widget.container)).toEqual([...SHOWN_WITHOUT_ZONE, ...SHOWN_WITH_ZONE]);
    });
});

describe('the Zeitpunkte after a pause or a jump of the clock', () => {
    it('are right within a second', async () => {
        const { container } = await mountPoints(ALL);

        // The page slept: no timer ran while the clock went on by 3 hours.
        vi.setSystemTime(PRUEFMOMENT + 3 * HOUR - 30 * MINUTE);
        await pass(SECOND);

        const [ahead, , remaining] = valuesOf(container);
        expect([ahead, remaining]).toEqual(['30 Min.', 'datetime_fertig_seit(1 Std. 48 Min.)']);
    });
});

describe('the Zeitpunkte when the zone of the device changes', () => {
    it('follow it within a second', async () => {
        const widget = await mountPoints(ALL);

        setDeviceZone('Asia/Tokyo');
        await widget.update({});
        await pass(SECOND);

        // 21:05 in Tokyo: the 5th is tomorrow, 16:05 on the 4th was 5 hours ago, the next 16:05 is tomorrow's.
        expect(valuesOf(widget.container).slice(6, 9)).toEqual(['morgen', 'datetime_abstand_vor(5 Std.)', '19 Std.']);
    });
});

describe('the size of the Zeitpunkte', { timeout: 20_000 }, () => {
    it.each<[string, DateTimeScene]>([
        ['in a zone the browser does not know', { data: { ...ALL.data, zeitzone: UNKNOWN } }],
        ['while the bound zone loads', { data: { ...ALL.data, zeitzone: '' }, stored: { zeitzone: '{zeit.zone}' } }],
    ])('stays %s, and after 5 s', async (_case, scene) => {
        const box = { width: 360, height: 640 };
        const widget = await mountPoints({ ...ALL, box });
        const layout = layoutOf(widget.container);

        await widget.update(scene);
        expect(layoutOf(widget.container)).toEqual(layout);
        await pass(5 * SECOND);
        expect(layoutOf(widget.container)).toEqual(layout);
    });

    it('stays before the server’s first answer, and after 5 s', async () => {
        setWebServer({ reachable: false });
        const box = { width: 360, height: 640 };
        const known = layoutOf((await mountPoints({ ...ALL, box })).container);
        const widget = await mountPoints({ ...ALL, box, data: { ...ALL.data, zeitquelle: 'server' } });

        expect(layoutOf(widget.container)).toEqual(known);
        await pass(5 * SECOND);
        expect(layoutOf(widget.container)).toEqual(known);
    });
});
