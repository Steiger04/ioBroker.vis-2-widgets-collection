/**
 * The one rule that settles a zone setting, for the widget's `zeitzone` and for the zone of an Ort, and the
 * time all zones of a widget share (ADR-0129, Nachtrag „a zone per Ort“).
 *
 * @module widgets/families/datetime/shared/zoneSetting.test
 */
import { act, type ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionContext } from '@/core/state/CollectionContext';
import { setDeviceClock, setDeviceZone } from '@/testing/deviceClock';
import { renderComponent } from '@/testing/testHarness';
import { setWebServer } from '@/testing/webServer';
import { useNow, ZoneContext } from '@/widgets/families/shared/now';
import WidgetSources from './WidgetSources';
import { usePlaceZone } from './zoneSetting';

import type { AllCollectionContextProps } from '@/types';

beforeEach(() => setDeviceClock());

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** A time as the clock of its zone shows it, „14:05:00“. */
const clockOf = (at: number, zone: string): string =>
    new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(
        at,
    );

/** One clock: nothing while it waits, „–“ once it has no time, else its time and its zone. */
function Clock(): ReactElement {
    const now = useNow('second');
    return <li>{now === undefined ? '' : now === null ? '–' : `${clockOf(now.at, now.zone)} ${now.zone}`}</li>;
}

/** An Ort with its zone setting, as a line of the Weltzeit stands it around its clock. */
function Place({ zone }: { readonly zone: unknown }): ReactElement {
    return (
        <ZoneContext.Provider value={usePlaceZone(zone, zone)}>
            <Clock />
        </ZoneContext.Provider>
    );
}

/** A widget of the family: its data, as stored and as the host reads it, and its Orte. */
interface Widget {
    readonly data?: Record<string, unknown>;
    readonly stored?: Record<string, unknown>;
    readonly places?: readonly unknown[];
}

/**
 * A widget with a clock in its own zone and one in each Ort.
 *
 * @returns What the clocks show, the widget's first, and how to change the widget.
 */
function mountWidget(widget: Widget): { clocks: () => string[]; change: (next: Widget) => void } {
    const Body = ({ data = {}, stored = data, places = [] }: Widget): ReactElement => (
        <CollectionContext.Provider
            value={{ widget: { data }, values: {}, lang: 'en' } as unknown as AllCollectionContextProps}
        >
            <WidgetSources
                stored={stored}
                system={{}}
            >
                <ul>
                    <Clock />
                    {places.map((zone, index) => (
                        <Place
                            key={index}
                            zone={zone}
                        />
                    ))}
                </ul>
            </WidgetSources>
        </CollectionContext.Provider>
    );
    const { container, rerender } = renderComponent(Body, widget);
    return {
        clocks: () => Array.from(container.querySelectorAll('li'), ({ textContent }) => textContent),
        change: next => act(() => rerender(next)),
    };
}

describe('the zone of an Ort', () => {
    it('is the widget’s while it has none', () => {
        const { clocks, change } = mountWidget({ places: [undefined, ''] });
        expect(clocks()).toEqual(Array(3).fill('14:05:00 Europe/Berlin'));

        change({ data: { zeitzone: 'Asia/Tokyo' }, places: [undefined, ''] });
        expect(clocks()).toEqual(Array(3).fill('21:05:00 Asia/Tokyo'));
    });

    it.each([
        ['Asia/Kathmandu', '17:50:00 Asia/Kathmandu'],
        ['Pacific/Chatham', '00:50:00 Pacific/Chatham'],
        // Old names the browser takes stand for themselves.
        ['US/Eastern', '08:05:00 US/Eastern'],
        ['Asia/Calcutta', '17:35:00 Asia/Calcutta'],
    ])('is %s once it is set to a zone the browser knows', (zone, clock) => {
        const { clocks } = mountWidget({ places: [zone] });

        expect(clocks()).toEqual(['14:05:00 Europe/Berlin', clock]);
    });

    it.each(['Europe/Berln', 'undefined', 'null', 42])(
        'has no time at once when it is set to %s, and leaves the other clocks alone',
        zone => {
            const { clocks } = mountWidget({ places: [zone, 'UTC'] });

            expect(clocks()).toEqual(['14:05:00 Europe/Berlin', '–', '12:05:00 UTC']);
        },
    );

    it('follows the device’s zone while it has none', async () => {
        const { clocks } = mountWidget({ places: [undefined, 'UTC'] });

        setDeviceZone('America/New_York');
        await pass(1000);

        expect(clocks()).toEqual(['08:05:01 America/New_York', '08:05:01 America/New_York', '12:05:01 UTC']);
    });
});

describe('the zone of the widget', () => {
    it.each([
        ['not set', {}, '14:05:00 Europe/Berlin'],
        ['empty', { data: { zeitzone: '' } }, '14:05:00 Europe/Berlin'],
        ['set', { data: { zeitzone: 'Asia/Kathmandu' } }, '17:50:00 Asia/Kathmandu'],
        ['set to an old name the browser takes', { data: { zeitzone: 'US/Eastern' } }, '08:05:00 US/Eastern'],
        [
            'bound to a zone',
            { data: { zeitzone: 'Asia/Tokyo' }, stored: { zeitzone: '{zone.val}' } },
            '21:05:00 Asia/Tokyo',
        ],
    ])('is the right one when it is %s', (_case, widget, clock) => {
        const { clocks } = mountWidget(widget);

        expect(clocks()).toEqual([clock]);
    });

    it.each([
        ['set to a zone the browser does not know', { data: { zeitzone: 'Europe/Berln' } }],
        ['bound to an empty text', { data: { zeitzone: '' }, stored: { zeitzone: '{zone.val}' } }],
        ['bound to nothing yet', { data: { zeitzone: 'undefined' }, stored: { zeitzone: '{zone.val}' } }],
    ])('waits 5 seconds and then has no time when it is %s', async (_case, widget) => {
        const { clocks } = mountWidget(widget);
        await pass(4999);
        expect(clocks()).toEqual(['']);

        await pass(1);
        expect(clocks()).toEqual(['–']);
    });

    it('takes a bound zone that arrives in time', async () => {
        const stored = { zeitzone: '{zone.val}' };
        const { clocks, change } = mountWidget({ data: { zeitzone: 'undefined' }, stored });
        await pass(4000);

        change({ data: { zeitzone: 'Asia/Tokyo' }, stored });
        expect(clocks()).toEqual(['21:05:04 Asia/Tokyo']);
    });

    it('leaves the Orte with a zone of their own their time while it is awaited or unknown', async () => {
        const places = [undefined, 'UTC'];
        const stored = { zeitzone: '{zone.val}' };
        const { clocks, change } = mountWidget({ data: { zeitzone: 'undefined' }, stored, places });
        expect(clocks()).toEqual(['', '', '12:05:00 UTC']);

        await pass(5000);
        expect(clocks()).toEqual(['–', '–', '12:05:05 UTC']);

        change({ data: { zeitzone: 'Europe/Berln' }, places });
        expect(clocks()).toEqual(['–', '–', '12:05:05 UTC']);
    });
});

describe('the time of all zones of a widget', () => {
    // The only test of the module that goes by the server: what the server said stays in the module.
    it('goes by one clock: none before the server’s first answer, then the same difference and beat', async () => {
        const server = setWebServer({ ahead: 3_600_000 + 400, reachable: false });
        const places = [undefined, 'UTC', 'Asia/Kathmandu'];
        const { clocks } = mountWidget({ data: { zeitquelle: 'server' }, places });
        expect(clocks()).toEqual(['', '', '', '']);

        await pass(5000);
        expect(clocks()).toEqual(['–', '–', '–', '–']);

        server.reachable = true;
        await pass(60_000);
        expect(clocks()).toEqual([
            '15:06:05 Europe/Berlin',
            '15:06:05 Europe/Berlin',
            '13:06:05 UTC',
            '18:51:05 Asia/Kathmandu',
        ]);

        await pass(1000);
        expect(clocks()).toEqual([
            '15:06:06 Europe/Berlin',
            '15:06:06 Europe/Berlin',
            '13:06:06 UTC',
            '18:51:06 Asia/Kathmandu',
        ]);
    });
});
