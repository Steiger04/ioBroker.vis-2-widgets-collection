/**
 * The Lage des Hauses as the widgets read it (ADR-0147): when a widget is drawn anew. A house has many devices, and many
 * of them report the same again and again.
 */
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountInHouse, settled, type HouseServer } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { useHouse, type House } from './House';

beforeEach(() => speak('en'));
afterEach(() => void vi.restoreAllMocks());

/** A content that notes every house it is drawn with. */
async function follow(values: Record<string, ioBroker.StateValue> = {}): Promise<{
    server: HouseServer;
    /** The houses since the last look. */
    drawn: () => House[];
}> {
    const houses: House[] = [];
    const Content = (): ReactElement => {
        houses.push(useHouse());
        return <span />;
    };
    const { server } = await mountInHouse(<Content />, { values });
    await settled();
    houses.splice(0);
    return { server, drawn: () => houses.splice(0) };
}

/** The state of a device in a house. */
const stateIn = (house: House | undefined, id: string): unknown =>
    house?.kind === 'list' ? house.situation.devices.find(({ device }) => device.id === id)?.state : undefined;

describe('what a device reports', () => {
    it('draws a widget anew when something changes', async () => {
        const { server, drawn } = await follow();

        await server.report('demo.0.porthole', 2);

        expect(stateIn(drawn().at(-1), 'porthole')).toBe('open');
    });

    it('draws nothing anew when it is the same again', async () => {
        const { server, drawn } = await follow();
        await server.report('demo.0.porthole', 2, { lc: 1_000 });
        drawn();

        await server.report('demo.0.porthole', 2, { lc: 1_000 });
        await server.report('demo.0.porthole', 2, { lc: 1_000 });

        expect(drawn()).toEqual([]);
    });

    it('draws nothing anew when nobody confirms it and it is the same again', async () => {
        const { server, drawn } = await follow();
        await server.report('demo.0.porthole', 2, { ack: false, ts: 1_000, lc: 1_000 });
        drawn();

        await server.report('demo.0.porthole', 2, { ack: false, ts: 2_000, lc: 1_000 });

        expect(drawn()).toEqual([]);
    });

    it.each<[string, Partial<ioBroker.State>]>([
        ['the lamp confirms what it was told', { ack: true, lc: 1_000 }],
        ['it has changed and changed back meanwhile', { ack: false, lc: 2_000 }],
        ['the adapter calls it doubtful', { ack: false, lc: 1_000, q: 0x42 }],
    ])('counts with the same value too when %s', async (_case, report) => {
        const { server, drawn } = await follow();
        await server.report('demo.0.lantern', false, { ack: false, lc: 1_000 });
        drawn();

        await server.report('demo.0.lantern', false, report);

        expect(drawn()).not.toEqual([]);
    });
});
