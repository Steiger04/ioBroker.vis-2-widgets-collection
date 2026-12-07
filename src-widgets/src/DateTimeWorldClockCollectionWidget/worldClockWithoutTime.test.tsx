/**
 * The Weltzeit without a time that could be wrong (ADR-0129, Nachtrag „a zone per Ort“): with `server` every time and
 * Unterzeile is „–“ before the first answer and the Tagesleiste only room; in a zone of the widget the browser does
 * not know, the Orte without a zone of their own show „–“, those with one their time, no Unterzeile shows a
 * Zeitunterschied; while the bound zone loads, the Orte without a zone stay empty, those with one run at once and
 * their Unterzeile waits; an Ort whose zone is unknown alone shows „–“. After a pause or a jump of the clock the time
 * is right within a second; an Ort without a zone follows the zone of the device. The size follows none of it.
 *
 * @module DateTimeWorldClockCollectionWidget/worldClockWithoutTime.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock, setDeviceZone } from '../lib/testing/deviceClock';
import { setWebServer } from '../lib/testing/webServer';
import { NARROW_WORLD_CLOCK_WIDTHS } from '../lib/testing/worldClockTextWidths';

import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import type { mountWorldClock as mountWorldClockOf } from '../lib/testing/worldClockScene';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

/** Within this time the server has answered, in ms. */
const ANSWER = 20;

/** A page just opened: nothing is known of the server yet. */
let mountWorldClock: typeof mountWorldClockOf;

beforeEach(async () => {
    vi.resetModules();
    ({ mountWorldClock } = await import('../lib/testing/worldClockScene'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** Three Orte: the own time, Tokyo, Kathmandu; a Liste of one column in Voll, with Unterzeile and Tagesleiste. */
const THREE: DateTimeScene = {
    data: {
        ortAnzahl: 3,
        bezeichnung1: 'Zuhause',
        zeitzone2: 'Asia/Tokyo',
        zeitzone3: 'Asia/Kathmandu',
        inhaltsabstand: 0,
    },
    box: { width: 240, height: 400 },
    textWidths: NARROW_WORLD_CLOCK_WIDTHS,
};

/** A scene with more data. */
const withData = (scene: DateTimeScene, data: Record<string, unknown>): DateTimeScene => ({
    ...scene,
    data: { ...scene.data, ...data },
});

/** What one sees of a part of a line: nothing while its room is empty. */
function partOf(line: HTMLElement, part: string): string {
    const shown = line.querySelector<HTMLElement>(`[data-datetime-${part}]`);
    return shown?.style.visibility === 'hidden' ? '' : (shown?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** What its Tagesleiste shows: the sky with the Jetzt-Marke, a neutral track with it, or only room. */
function stripOf(line: HTMLElement): string {
    const marked = line.querySelector('[data-datetime-now]') ? ' + mark' : '';
    return line.querySelector('[data-datetime-sky]')
        ? `sky${marked}`
        : line.querySelector('[data-datetime-track]')
          ? `track${marked}`
          : 'room';
}

/** Every line as one sees it: name, time, Unterzeile, Tagesleiste. */
const linesOf = (container: HTMLElement): string[][] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].map(line => [
        partOf(line, 'place-name'),
        partOf(line, 'clock'),
        partOf(line, 'subline'),
        stripOf(line),
    ]);

/** The lines at the Prüfmoment. */
const AT_PRUEFMOMENT = [
    ['Zuhause', '14:05', '', 'sky + mark'],
    ['Tokyo', '21:05', '+7 Std.', 'sky + mark'],
    ['Kathmandu', '17:50', '+3 Std. 45 Min.', 'sky + mark'],
];

/** The stage, the grid and every part of every line that has a size of its own, with the size. */
function sizesOf(container: HTMLElement): string[] {
    const stage = container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');
    const grid = container.querySelector<HTMLElement>('[data-datetime-places]');
    const { gridTemplateColumns, gridAutoRows } = grid ? getComputedStyle(grid) : ({} as CSSStyleDeclaration);
    const lines = [...container.querySelectorAll<HTMLElement>('[data-datetime-place]')].flatMap(line =>
        ['place-name', 'subline', 'clock'].map(name => {
            const part = line.querySelector<HTMLElement>(`[data-datetime-${name}]`);
            if (!part) {
                return `${name} none`;
            }
            // The time's line: its digits, or the „–“ in their place.
            const sized = name === 'clock' ? (part.querySelector<HTMLElement>(':scope > span') ?? part) : part;
            const { fontSize, height, lineHeight } = getComputedStyle(sized);
            return [name, fontSize, height, lineHeight].join(' ');
        }),
    );
    const strips = [...container.querySelectorAll<HTMLElement>('[data-datetime-place] > :last-child')].map(
        strip => getComputedStyle(strip).height,
    );
    return [
        `${stage}`,
        `${grid?.getAttribute('data-datetime-form')} ${gridTemplateColumns} ${gridAutoRows}`,
        ...lines,
        ...strips,
    ];
}

/** A zone the browser does not know. */
const UNKNOWN = 'Mars/Olympus_Mons';

/** A bound zone of the widget without a value yet: the host puts an empty text there. */
const LOADING: DateTimeScene = { stored: { zeitzone: '{zeit.zone}' } };

// Every test imports the scene afresh; the first import takes about 2 s alone, more under load.
describe('the Weltzeit with the server’s clock', { timeout: 20_000 }, () => {
    it('shows no time before the first answer: empty at most 5 s, then „–“ in every line, the strip only room', async () => {
        const server = setWebServer({ ahead: HOUR, reachable: false });
        const { container } = await mountWorldClock(withData(THREE, { zeitquelle: 'server' }));

        expect(linesOf(container)).toEqual([
            ['Zuhause', '', '', 'room'],
            ['Tokyo', '', '', 'room'],
            ['Kathmandu', '', '', 'room'],
        ]);
        await pass(5 * SECOND);
        expect(linesOf(container)).toEqual([
            ['Zuhause', '–', '–', 'room'],
            ['Tokyo', '–', '–', 'room'],
            ['Kathmandu', '–', '–', 'room'],
        ]);

        server.reachable = true;
        await pass(55 * SECOND + ANSWER);
        // An hour ahead, a minute later.
        expect(linesOf(container)).toEqual([
            ['Zuhause', '15:06', '', 'sky + mark'],
            ['Tokyo', '22:06', '+7 Std.', 'sky + mark'],
            ['Kathmandu', '18:51', '+3 Std. 45 Min.', 'sky + mark'],
        ]);
    });
});

describe('the Weltzeit in a zone of the widget the browser does not know', () => {
    it('shows „–“ for the Orte without a zone, the time of those with one, and no Zeitunterschied', async () => {
        const { container } = await mountWorldClock(withData(THREE, { zeitzone: UNKNOWN }));
        await pass(5 * SECOND);

        expect(linesOf(container)).toEqual([
            ['Zuhause', '–', '–', 'room'],
            ['Tokyo', '21:05', '–', 'sky + mark'],
            ['Kathmandu', '17:50', '–', 'sky + mark'],
        ]);
    });
});

describe('the Weltzeit while its bound zone loads', () => {
    it('leaves the Orte without a zone empty at most 5 s, runs those with one at once, their Unterzeile waits', async () => {
        const { container } = await mountWorldClock({ ...withData(THREE, { zeitzone: '' }), ...LOADING });

        expect(linesOf(container)).toEqual([
            ['Zuhause', '', '', 'room'],
            ['Tokyo', '21:05', '', 'sky + mark'],
            ['Kathmandu', '17:50', '', 'sky + mark'],
        ]);
        await pass(4_900);
        expect(linesOf(container).map(([, time, subline]) => [time, subline])).toEqual([
            ['', ''],
            ['21:05', ''],
            ['17:50', ''],
        ]);
        await pass(100);
        expect(linesOf(container)).toEqual([
            ['Zuhause', '–', '–', 'room'],
            ['Tokyo', '21:05', '–', 'sky + mark'],
            ['Kathmandu', '17:50', '–', 'sky + mark'],
        ]);
    });

    it('takes the zone once it arrives', async () => {
        const widget = await mountWorldClock({ ...withData(THREE, { zeitzone: '' }), ...LOADING });
        await pass(SECOND);

        await widget.update({ data: { ...THREE.data, zeitzone: 'Asia/Tokyo' } });

        expect(linesOf(widget.container)).toEqual([
            ['Zuhause', '21:05', '', 'sky + mark'],
            ['Tokyo', '21:05', '', 'sky + mark'],
            ['Kathmandu', '17:50', '−3 Std. 15 Min.', 'sky + mark'],
        ]);
    });
});

describe('the Weltzeit with an Ort whose zone the browser does not know', () => {
    it('shows „–“ in that line alone; its name stays, its strip is only room', async () => {
        const { container } = await mountWorldClock(withData(THREE, { bezeichnung2: 'Oma', zeitzone2: UNKNOWN }));

        expect(linesOf(container)).toEqual([AT_PRUEFMOMENT[0], ['Oma', '–', '–', 'room'], AT_PRUEFMOMENT[2]]);
    });
});

describe('the Weltzeit after a pause or a jump of the clock', () => {
    it('is right within a second', async () => {
        const { container } = await mountWorldClock(THREE);
        expect(linesOf(container)).toEqual(AT_PRUEFMOMENT);

        // The page slept: no timer ran while the clock went on by 3 h 17 min.
        vi.setSystemTime(PRUEFMOMENT + 3 * HOUR + 17 * MINUTE);
        await pass(SECOND);

        expect(linesOf(container).map(([, time]) => time)).toEqual(['17:22', '00:22', '21:07']);
    });
});

describe('the Weltzeit when the zone of the device changes', () => {
    it('lets the Orte without a zone follow it within a second', async () => {
        const widget = await mountWorldClock(THREE);

        setDeviceZone('America/New_York');
        await widget.update({});
        await pass(SECOND);

        expect(linesOf(widget.container).map(([, time, subline]) => [time, subline])).toEqual([
            ['08:05', ''],
            ['21:05', '+13 Std.'],
            ['17:50', '+9 Std. 45 Min.'],
        ]);
    });
});

describe('the size of the Weltzeit', { timeout: 20_000 }, () => {
    it.each<[string, DateTimeScene]>([
        ['in a zone of the widget the browser does not know', { data: { ...THREE.data, zeitzone: UNKNOWN } }],
        ['while the bound zone loads', { data: { ...THREE.data, zeitzone: '' }, ...LOADING }],
    ])('stays %s, and after 5 s', async (_case, scene) => {
        const widget = await mountWorldClock(THREE);
        const sizes = sizesOf(widget.container);

        await widget.update(scene);
        expect(sizesOf(widget.container)).toEqual(sizes);
        await pass(5 * SECOND);
        expect(sizesOf(widget.container)).toEqual(sizes);
    });

    it('stays before the server’s first answer, and after 5 s', async () => {
        setWebServer({ reachable: false });
        const known = sizesOf((await mountWorldClock(THREE)).container);
        const widget = await mountWorldClock(withData(THREE, { zeitquelle: 'server' }));

        expect(sizesOf(widget.container)).toEqual(known);
        await pass(5 * SECOND);
        expect(sizesOf(widget.container)).toEqual(known);
    });
});
