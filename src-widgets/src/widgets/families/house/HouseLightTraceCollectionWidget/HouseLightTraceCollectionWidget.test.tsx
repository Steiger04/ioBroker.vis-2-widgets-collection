/**
 * The widget „Lichtspur“ over the family's test scene: the lanes of the last 24 hours from what the devices recorded
 * and report, and what it says where nobody knows.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    DEMO_HOUSE,
    mountHouseWidget,
    recordingOf,
    type HouseScene,
    type HouseServer,
    type MountedHouseWidget,
    NEWER_VERSION,
} from '@/testing/houseScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import { DAY, HOUR, MINUTE } from '@/widgets/families/shared/durations';

import HouseLightTraceCollectionWidget from './HouseLightTraceCollectionWidget';

/** Tuesday, 3 November 2026, 22:40 in Berlin. */
const NOW = Date.parse('2026-11-03T22:40:00+01:00');
const START = NOW - DAY;

beforeEach(() => {
    speak('en');
    setDeviceClock(NOW);
});
afterEach(() => void vi.restoreAllMocks());

/** Records a device by hours after the start of the day, and lets it report the last value now. */
const record = (server: HouseServer, id: string, ...values: readonly [number, ioBroker.StateValue][]): void => {
    server.holdRecording(
        id,
        values.map(([hour, val]) => ({ ts: START + hour * HOUR, val })),
    );
    const [hour, val] = values[values.length - 1];
    server.hold(id, val, { ts: START + hour * HOUR, lc: START + hour * HOUR });
};
/** A day: the lantern burnt from 4 to 8, the skylight was open from 10 to 12, the door not locked from 20 to 22. */
const aDay = (server: HouseServer): void => {
    record(server, 'demo.0.lantern', [-100, false], [4, true], [8, false]);
    record(server, 'demo.0.porthole', [-200, 0]);
    record(server, 'demo.0.reading', [-300, 0]);
    record(server, 'demo.0.skylight', [-20, false], [10, true], [12, false]);
    record(server, 'demo.0.lock', [-9, 'LOCKED'], [20, 'UNLOCKED'], [22, 'LOCKED']);
};

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const mount = async (scene: HouseScene = {}): Promise<MountedHouseWidget> => {
    const mounted = await mountHouseWidget(HouseLightTraceCollectionWidget, {
        location: { latitude: 52.52, longitude: 13.405 },
        ...scene,
    });
    await pass(200);
    return mounted;
};

const lane = (container: HTMLElement, id: string): HTMLElement | null =>
    container.querySelector<HTMLElement>(`[data-house-lane="${id}"]`);
/** The stretches of a lane as hours after the start of the day. */
const bars = (container: HTMLElement, id: string): unknown[] =>
    [...(lane(container, id)?.querySelectorAll<HTMLElement>('[data-house-bar]') ?? [])].map(bar => {
        const hours = (percent: string): number => Math.round((parseFloat(percent) / 100) * 24 * 100) / 100;
        const from = hours(bar.style.left);
        return [bar.dataset.houseBar, from, Math.round((from + hours(bar.style.width)) * 100) / 100];
    });
const laneIds = (container: HTMLElement): unknown[] =>
    [...container.querySelectorAll<HTMLElement>('[data-house-lane]')].map(({ dataset }) => dataset.houseLane);
const laneText = (container: HTMLElement, id: string): string | undefined =>
    lane(container, id)?.querySelector('[data-house-lane-text]')?.textContent ?? undefined;
const line = (container: HTMLElement): string | undefined =>
    container.querySelector('[data-heating-head-second]')?.textContent ?? undefined;
const notes = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-house-note]')].map(note => note.textContent ?? '');
/** What is read aloud of each lane. */
const read = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-house-lanes-read] li')].map(item => item.textContent ?? '');

describe('the lanes of the last 24 hours', () => {
    it('show when light burnt, a window was open and the door was not locked', async () => {
        const { container } = await mount({ before: aDay });

        expect(laneIds(container)).toEqual(['galley', 'library', 'door']);
        expect(bars(container, 'galley')).toEqual([['light', 4, 8]]);
        expect(bars(container, 'library')).toEqual([['window', 10, 12]]);
        expect(bars(container, 'door')).toEqual([['door', 20, 22]]);
        expect(line(container)).toBe('No light on');
        expect(read(container)).toEqual([
            'Galley: Light on 2:40 AM–6:40 AM. Window never open',
            'Library: Light never on. Window open 8:40 AM–10:40 AM',
            'Front door: unlocked 6:40 PM–8:40 PM',
        ]);
    });

    it('claim nothing good aloud on a device list with gaps', async () => {
        const { container } = await mount({ before: aDay, list: { ...DEMO_HOUSE, version: NEWER_VERSION } });

        expect(read(container)).toEqual([
            'Galley: Light on 2:40 AM–6:40 AM. Window: Incomplete',
            'Library: Light: Incomplete. Window open 8:40 AM–10:40 AM',
            'Front door: unlocked 6:40 PM–8:40 PM',
        ]);
        expect(container.querySelector('input[type="range"]')!.getAttribute('aria-valuetext')).toBe(
            'Now, 10:40 PM. Incomplete',
        );
    });

    it('start right where nothing has changed for days', async () => {
        const { container, server } = await mount({
            before: at => {
                aDay(at);
                record(at, 'demo.0.lantern', [-200, true]);
                record(at, 'demo.0.reading', [-100, 60], [3, 0]);
            },
        });

        expect(bars(container, 'galley')).toEqual([['light', 0, 24]]);
        expect(bars(container, 'library')).toEqual([
            ['light', 0, 3],
            ['window', 10, 12],
        ]);
        expect(line(container)).toBe('Light: Galley');
        // Since when it has burnt its report says itself.
        expect(server.recordingsRead).not.toContain('demo.0.lantern');
    });

    it('tell not recorded, recording not available and never on apart', async () => {
        const { container } = await mount({
            before: at => {
                aDay(at);
                at.hold('demo.0.lantern', false, { lc: START + 23 * HOUR });
                at.hold('demo.0.porthole', 0, { lc: START + 23 * HOUR });
                at.holdObject('demo.0.lantern', { name: 'Lantern' });
                at.holdObject('demo.0.porthole', { name: 'Porthole' });
                at.refuse(recordingOf('demo.0.lock'));
            },
        });

        expect(laneText(container, 'galley')).toBe('not recorded');
        expect(laneText(container, 'door')).toBe('recording not available');
        expect(laneText(container, 'library')).toBeUndefined();
        expect(read(container)).toEqual([
            'Galley: Light: not recorded. Window: not recorded',
            'Library: Light never on. Window open 8:40 AM–10:40 AM',
            'Front door: recording not available',
        ]);
        expect(notes(container)).toEqual([]);
    });

    it('show what is known of the other devices of a room and name the one that is not recorded', async () => {
        const { container } = await mount({
            before: at => {
                aDay(at);
                at.hold('demo.0.porthole', 0, { lc: START + 23 * HOUR });
                at.holdObject('demo.0.porthole', { name: 'Porthole' });
            },
        });

        expect(bars(container, 'galley')).toEqual([
            ['light', 4, 8],
            ['window-unknown', 0, 23],
        ]);
        expect(laneText(container, 'galley')).toBeUndefined();
        expect(notes(container)).toEqual(['Not recorded: Porthole (Galley)']);
    });

    it('go on with every report, without asking for a recording again', async () => {
        const { container, server } = await mount({ before: aDay });
        const asked = server.recordingsRead.length;

        await pass(30 * MINUTE);
        await server.report('demo.0.lantern', true);
        await pass(30 * MINUTE);

        expect(bars(container, 'galley')).toEqual([
            ['light', 3, 7],
            ['light', 23.5, 24],
        ]);
        expect(line(container)).toBe('Light: Galley');
        expect(server.recordingsRead).toHaveLength(asked);
    });

    it('know nothing of the time without a connection until it is back', async () => {
        const { container, server } = await mount({ before: aDay });

        await server.disconnect();
        await pass(2 * HOUR);
        expect(bars(container, 'galley').slice(-2)).toEqual([
            ['light-unknown', 22, 24],
            ['window-unknown', 22, 24],
        ]);
        expect(line(container)).toBe('No connection to ioBroker');

        await server.reconnect();
        await pass(200);
        expect(bars(container, 'galley')).toEqual([['light', 2, 6]]);
        expect(line(container)).toBe('No light on');
    });
});

describe('what stands above the lanes', () => {
    it('is the smoke alarm before everything else', async () => {
        const { container } = await mount({ before: aDay, values: { 'demo.0.detector': true } });

        expect(container.querySelector('[role="alert"]')?.textContent).toBe('Smoke: GalleyGet out, call 112.');
        expect(line(container)).toBe('Smoke: Galley');
        expect(laneIds(container)).toHaveLength(3);
    });

    it.each([
        ['is not set up', null, 'Not set up yet'],
        ['cannot be read', 'no list', 'Device list not readable'],
        [
            'has no lamp, window or lock',
            { ...DEMO_HOUSE, devices: DEMO_HOUSE.devices.filter(({ kind }) => kind === 'temperature') },
            'Nothing to trace',
        ],
    ])('says that the house %s', async (_what, list, said) => {
        const { container } = await mount({ list });

        expect(container.textContent).toContain(said);
        expect(laneIds(container)).toEqual([]);
        expect(container.querySelector('input[type="range"]')).toBeNull();
    });
});
