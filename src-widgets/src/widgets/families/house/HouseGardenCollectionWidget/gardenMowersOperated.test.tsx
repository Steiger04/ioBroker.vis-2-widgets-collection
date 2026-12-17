/**
 * A mower in the widget „Garten“ as a visitor sends it off and back, sees and hears it. Guard rails: it is shown where it
 * says it is, never where it was sent; one that is stuck can not be operated; one that does not react is named.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEMO_HOUSE, mountHouseWidget, settled, type MountedHouseWidget } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import type { BedDevice, MowerDevice } from '@/widgets/families/house/shared/gardenDevices';

import HouseGardenCollectionWidget from './HouseGardenCollectionWidget';

const MINUTE = 60_000;
const VOLL = { width: 632, height: 552 };

beforeEach(() => {
    speak('en');
    vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

/** The values of the invented mower. */
const VALUES = { mowing: 7, returning: 30, docked: 1, paused: 34, stuck: 9 } as const;
type State = keyof typeof VALUES;
const mower = (part: Partial<MowerDevice> = {}, id = 'dolly'): MowerDevice => ({
    id,
    room: 'yard',
    name: id[0].toUpperCase() + id.slice(1),
    kind: 'mower',
    state: {
        oid: `demo.0.${id}.state`,
        mapping: Object.fromEntries(Object.entries(VALUES).map(([state, value]) => [state, [value]])),
    },
    go: { oid: `demo.0.${id}.action`, value: 1 },
    dock: { oid: `demo.0.${id}.action`, value: 3 },
    ...part,
});
const HERBS: BedDevice = {
    id: 'herbs',
    room: 'yard',
    name: 'Herbs',
    kind: 'bed',
    moisture: { oid: 'demo.0.soil' },
    minutes: 15,
    tooLongAfter: 60,
};

interface Shown extends MountedHouseWidget {
    one: () => HTMLElement;
    heard: () => string | null;
    look: () => string | null;
    plates: () => (string | null)[];
    text: () => string | null;
    tap: () => Promise<void>;
    press: (key: string, more?: KeyboardEventInit) => Promise<void>;
    reports: (state: State) => Promise<void>;
    pass: (ms: number) => Promise<void>;
    written: () => string[];
}

async function show(state: State, device = mower(), winterBreak?: true): Promise<Shown> {
    const mounted = await mountHouseWidget(HouseGardenCollectionWidget, {
        box: VOLL,
        list: { ...DEMO_HOUSE, devices: [HERBS, device], winterBreak },
        values: { 'demo.0.dolly.state': VALUES[state], 'demo.0.soil': 42 },
        before: server => {
            server.holdObject('demo.0.soil', { type: 'number', unit: '%' });
            server.holdObject('demo.0.dolly.action', { type: 'number' });
            server.holdObject('demo.0.dolly.minutes', { type: 'number' });
        },
    });
    const { container, server } = mounted;
    const pass = async (ms: number): Promise<void> => {
        await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    };
    const one = (): HTMLElement => container.querySelector<HTMLElement>('[data-garden-mower]')!;
    const send = async (event: Event): Promise<void> => {
        act(() => void one().dispatchEvent(event));
        await settled();
    };
    // Right after what it does has changed nothing takes a tap.
    await pass(600);
    return {
        ...mounted,
        one,
        heard: () => one().getAttribute('aria-label'),
        look: () => one().getAttribute('data-garden-mower'),
        plates: () => [...container.querySelectorAll('[data-garden-plate]')].map(plate => plate.textContent),
        text: () => container.textContent,
        tap: () => send(new MouseEvent('click', { bubbles: true })),
        press: (key, more) => send(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more })),
        reports: next => server.report('demo.0.dolly.state', VALUES[next]),
        pass,
        written: () => server.writes.map(({ id, value }) => `${id.slice(13)} ${String(value)}`),
    };
}

describe('a tap on a mower', () => {
    it('sends it off and back, and shows it where it says it is', async () => {
        const { tap, heard, look, plates, text, reports, pass, written } = await show('docked');
        expect(heard()).toBe('Dolly: in its station. Send it off');
        await tap();
        expect(written()).toEqual(['action 1']);
        expect(look()).toBe('docked');
        // There is nothing more to do before it has answered.
        expect(heard()).toBe('Dolly: in its station, is being sent off');
        // Whatever the plates speak of: something has come of the tap.
        expect(plates()).toEqual(['42%', 'sent off']);
        expect(text()).toContain('Dolly: in its station, is being sent off');

        await reports('mowing');
        expect(look()).toBe('mowing');
        expect(heard()).toBe('Dolly: mowing. Send it to its station');
        expect(plates()).toEqual(['42%']);

        await pass(1_000);
        await tap();
        expect(written()).toEqual(['action 1', 'action 3']);
        expect(look()).toBe('mowing');
        expect(heard()).toBe('Dolly: mowing, is being sent to its station');
        await reports('returning');
        expect(look()).toBe('returning');
    });

    it('names how long it will mow', async () => {
        const go = {
            ...mower().go!,
            duration: { oid: 'demo.0.dolly.minutes', unit: 'min', written: 'number' } as const,
        };
        const { tap, heard, written, pass } = await show(
            'docked',
            mower({ go: { ...go, duration: { ...go.duration, minutes: 90 } } }),
        );
        expect(heard()).toBe('Dolly: in its station. Send it off for 90 min');
        await tap();
        await pass(1_000);
        expect(written()).toEqual(['minutes 90', 'action 1']);
    });

    it.each<[string, State, Partial<MowerDevice>, string]>([
        ['nothing where it is stuck', 'stuck', {}, 'Dolly: stuck and needs help'],
        ['nothing where what sends it off is not bound', 'docked', { go: undefined }, 'Dolly: in its station'],
        ['nothing where what sends it back is not bound', 'mowing', { dock: undefined }, 'Dolly: mowing'],
    ])('does %s', async (_what, state, part, words) => {
        const { tap, one, heard, written } = await show(state, mower(part));
        expect(heard()).toBe(words);
        expect(one().getAttribute('role')).toBe('img');
        await tap();
        expect(written()).toEqual([]);
    });

    it('sends one that has paused to its station where nothing else is bound', async () => {
        const { tap, written } = await show('paused', mower({ go: undefined }));
        await tap();
        expect(written()).toEqual(['action 3']);
    });

    it('does not send it back when it was meant to send it off', async () => {
        const { tap, reports, pass, written } = await show('docked');
        // A schedule sends it off while the finger is on its way.
        await reports('mowing');
        await tap();
        expect(written()).toEqual([]);
        await pass(1_000);
        await tap();
        expect(written()).toEqual(['action 3']);
    });

    it('can be done with the keyboard, a held key once', async () => {
        const { press, one, written, reports, pass } = await show('docked');
        expect(one().getAttribute('role')).toBe('button');
        expect(one().tabIndex).toBe(0);
        await press('Enter');
        await press('Enter', { repeat: true });
        expect(written()).toEqual(['action 1']);
        await reports('mowing');
        await pass(1_000);
        await press(' ');
        expect(written()).toEqual(['action 1', 'action 3']);
    });
});

describe('a mower that does not react', () => {
    it('is named in the winter break as well: it is the water that rests', async () => {
        const { tap, text, pass } = await show('docked', mower(), true);
        expect(text()).toContain('Winter break');
        await tap();
        await pass(2 * MINUTE);
        expect(text()).toContain('Winter break · Water turned off · No response: Dolly');
    });

    it('is named, is not called well, and can be told again', async () => {
        const { tap, heard, look, plates, text, pass, written } = await show('docked');
        expect(text()).toContain('All is well');
        await tap();
        await pass(2 * MINUTE);
        expect(look()).toBe('docked');
        expect(heard()).toBe('Dolly: in its station, did not respond. Send it off');
        expect(plates()).toEqual(['42%', 'no reply']);
        expect(text()).toContain('No response: Dolly');
        expect(text()).not.toContain('All is well');
        await tap();
        expect(written()).toEqual(['action 1', 'action 1']);
        expect(plates()).toEqual(['42%', 'sent off']);
    });

    it('says rather that it is stuck', async () => {
        const { tap, heard, plates, reports } = await show('docked');
        await tap();
        await reports('stuck');
        expect(heard()).toBe('Dolly: stuck and needs help');
        expect(plates()).toEqual(['42%', 'stuck']);
    });
});
