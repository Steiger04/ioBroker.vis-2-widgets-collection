/**
 * The Gerätestatus' size stages in the body scene: Einfach with name, chip, one line and the values
 * Batterie, Funk, Ventil; the tile with the worst Meldung or „OK“; and the Mini-Dialog the tile opens
 * with Voll, the focus back on the tile when it closes (spec „Gerätestatus (Typ)“, ADR-0122 Nachtrag
 * 2026-11-29).
 *
 * @module HeatingDeviceStatusCollectionWidget/deviceStatusStagesShown.test
 * @remarks
 * The body runs on the real CollectionProvider; the frame publishes the injected Content-Box, a
 * ResizeObserver fake measures the Mini-Dialog's content area at the Voll design size. The data carry
 * their objects and Wertezuordnungen as a pick stores them (the Lese-Naht is the widget seam's).
 */
import { act } from 'react';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    withContentBox,
} from '../lib/testing/collectionScene';
import HeatingDeviceStatusCollection from './HeatingDeviceStatusCollection';
import { DEVICE_STATUS_FULL_SIZE } from './deviceStatusStages';

import type { ContentBox } from '../hooks/useContentBox';

vi.hoisted(() => {
    // The host's `t`: the key, its arguments in brackets.
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string, ...args: string[]): string {
            void this.getI18nPrefix;
            return args.length ? `${key}(${args.join('|')})` : key;
        }
    };
});

const nativeResizeObserver = globalThis.ResizeObserver;

/** Measures the Mini-Dialog's content area at the Voll design size, nothing else. */
class DialogBoxObserver {
    readonly #callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.#callback = callback;
    }

    observe(element: Element): void {
        if (element.hasAttribute('data-heating-dialog-box')) {
            this.#callback([{ contentRect: DEVICE_STATUS_FULL_SIZE } as unknown as ResizeObserverEntry], this);
        }
    }

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    unobserve(): void {}

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    disconnect(): void {}
}

globalThis.ResizeObserver = DialogBoxObserver;
installInertResizeObserver();

afterAll(() => {
    globalThis.ResizeObserver = nativeResizeObserver;
});

/** Einfach's box: below Voll's least height of 303 px, above Einfach's least. */
const EINFACH_BOX: ContentBox = { width: 360, height: 200 };

/**
 * The tile's box: a low strip below Einfach's least height of 110 px, wide enough for the translation
 * keys the stand-in `t` shows in place of the short texts (29 characters).
 */
const TILE_BOX: ContentBox = { width: 600, height: 100 };

/** A device bound with its objects and Wertezuordnungen, one valve with its Ventilzustand. */
const DATA: Record<string, unknown> = {
    bezeichnung: 'Thermostat Bad',
    unterzeile: 'Bathroom',
    erreichbarkeit: 'dev.0.d.unreach',
    erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
    funkGeraet: 'dev.0.d.rssi',
    funkGeraetObject: { _id: 'dev.0.d.rssi', type: 'number', unit: 'dBm' },
    batterieSchwach: 'dev.0.d.lowbat',
    batterieSchwachZuordnung: { schwach: [true], ok: [false] },
    batteriestand: 'dev.0.d.voltage',
    batteriestandObject: { _id: 'dev.0.d.voltage', type: 'number', unit: 'V' },
    ventilAnzahl: 2,
    ventil1: 'dev.0.d.valve1',
    ventil2: 'dev.0.d.valve2',
};

/** The values as the host holds them: each id with `[value, lc]`, reported (`q = 0`). */
const valuesOf = (reported: Record<string, [unknown, number]>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(reported).flatMap(([id, [val, lc]]) => [
            [`${id}.val`, val],
            [`${id}.ack`, true],
            [`${id}.lc`, lc],
            [`${id}.ts`, lc],
            [`${id}.q`, 0],
        ]),
    );

/** 30 Nov 2026, 07:15 local: when the battery went low. */
const LOW_SINCE = new Date(2026, 10, 30, 7, 15).getTime();

/** A quiet device: reachable, battery fine, radio −67 dBm, valves at 40 % and 60 %. */
const QUIET = valuesOf({
    'dev.0.d.unreach': [false, 1_000],
    'dev.0.d.rssi': [-67, 1_000],
    'dev.0.d.lowbat': [false, 1_000],
    'dev.0.d.voltage': [2.8, 1_000],
    'dev.0.d.valve1': [40, 1_000],
    'dev.0.d.valve2': [60, 1_000],
});

/** The same device with its battery low. */
const LOW_BATTERY = { ...QUIET, ...valuesOf({ 'dev.0.d.lowbat': [true, LOW_SINCE] }) };

const mountBody = testScopedMount();

const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: (): Promise<null> => Promise.resolve(null),
    setState: vi.fn((): Promise<void> => Promise.resolve()),
    setObject: vi.fn((): Promise<void> => Promise.resolve()),
};

afterEach(() => {
    socket.setState.mockClear();
    socket.setObject.mockClear();
});

/** Mounts the body in a box with the given values. */
async function mount(box: ContentBox, values: Record<string, unknown>, data = DATA): Promise<HTMLElement> {
    const scene = collectionScene('heating-device-status', data, null);
    const { container } = mountBody(
        HeatingDeviceStatusCollection,
        withContentBox({ ...scene, context: { ...scene.context, values } }, box),
        { socket, lang: 'en' },
    );
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    return container;
}

const stageOf = (root: ParentNode | null): string | null | undefined =>
    root?.querySelector('[data-heating-stage]')?.getAttribute('data-heating-stage');

const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');

/** Einfach's values: key, value, tone (`null` for a quiet one), label. */
const valuesShown = (container: HTMLElement): (string | null)[][] =>
    [...container.querySelectorAll('[data-heating-value]')].map(value => [
        value.getAttribute('data-heating-value'),
        value.querySelector('[data-heating-row-value]')?.textContent ?? '',
        value.querySelector('[data-heating-row-value]')?.getAttribute('data-tone') ?? null,
        value.querySelector('[data-heating-value-label]')?.textContent ?? '',
    ]);

describe('Einfach: name, chip, one line and three values', () => {
    it('says „Alles in Ordnung“ quietly without a Meldung, no chip, no groups, no Unterzeile', async () => {
        const container = await mount(EINFACH_BOX, QUIET);

        expect(stageOf(container)).toBe('einfach');
        expect(container.querySelector('[data-heating-head-name]')?.textContent).toBe('Thermostat Bad');
        expect(container.querySelector('[data-heating-head-second]')).toBeNull();
        expect(container.querySelector('[data-heating-chip]')).toBeNull();
        const line = container.querySelector('[data-heating-region="line"] [data-heating-hint]');
        expect(line?.textContent).toBe('heating_alles_in_ordnung');
        expect(line?.getAttribute('data-tone')).toBeNull();
        expect(container.querySelector('[data-heating-region="groups"]')).toBeNull();
        expect(container.querySelector('[data-heating-messages]')).toBeNull();
    });

    it('shows Batterie, Funk and the valves’ mean level, in this order', async () => {
        const container = await mount(EINFACH_BOX, QUIET);

        expect(valuesShown(container)).toEqual([
            ['batterie', '2.8 V', null, 'heating_messwert_batterie'],
            ['funk', '-67 dBm', null, 'heating_messwert_funk'],
            ['ventil', '50 %', null, 'heating_messwert_ventil'],
        ]);
    });

    it('names the first Meldung in its tone and as the chip, the battery toned as a Hinweis', async () => {
        const container = await mount(EINFACH_BOX, LOW_BATTERY);
        const line = container.querySelector('[data-heating-region="line"] [data-heating-hint]');

        expect(line?.textContent).toBe('heating_hinweis_batterie_schwach');
        expect(line?.getAttribute('data-tone')).toBe('hinweis');
        expect(container.querySelector('[data-heating-chip]')?.textContent).toBe('heating_kurz_batterie_schwach');
        expect(valuesShown(container)[0]).toEqual(['batterie', '2.8 V', 'hinweis', 'heating_messwert_batterie']);
    });

    it('leaves the unbound values out: without radio and valves only the battery', async () => {
        const { funkGeraet: _r, ventil1: _v1, ventil2: _v2, ...data } = DATA;
        const container = await mount(EINFACH_BOX, QUIET, data);

        expect(valuesShown(container).map(([key]) => key)).toEqual(['batterie']);
    });

    it('stays Einfach where `ansicht` caps a Voll-sized box', async () => {
        const container = await mount({ width: 440, height: 780 }, QUIET, { ...DATA, ansicht: 'einfach' });

        expect(stageOf(container)).toBe('einfach');
    });
});

describe('Kachel: the worst Meldung, else „OK“', () => {
    it('says „OK“ in the Neutralstufe without a Meldung, the device’s name in the head, no footer line', async () => {
        const container = await mount(TILE_BOX, QUIET);

        expect(stageOf(container)).toBe('mini');
        expect(container.querySelector('[data-heating-tile-name]')?.textContent).toBe('Thermostat Bad');
        expect(container.querySelector('[data-heating-tile-count]')?.textContent).toBe('heating_neutral_ok');
        expect(container.querySelector('[data-heating-status]')).toBeNull();
        expect(container.querySelector('[data-heating-tile] [data-heating-hint]')).toBeNull();
    });

    it('says the worst Meldung’s short text with its triangle and its „seit“', async () => {
        const container = await mount(TILE_BOX, LOW_BATTERY);

        expect(container.querySelector('[data-heating-tile-count]')?.textContent).toBe('heating_kurz_batterie_schwach');
        expect(container.querySelector('[data-heating-status]')?.getAttribute('data-tone')).toBe('hinweis');
        expect(container.querySelector('[data-heating-tile] [data-heating-hint]')?.textContent).toMatch(
            /^heating_meldung_seit\(.+\)$/,
        );
    });

    it('opens Voll in the Mini-Dialog on a tap and gives the focus back to the tile on closing', async () => {
        const container = await mount(TILE_BOX, LOW_BATTERY);
        const tile = container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!;

        await act(() => {
            tile.focus();
            tile.click();
            return Promise.resolve();
        });

        expect(stageOf(dialog())).toBe('voll');
        expect(dialog()?.querySelector('[data-heating-head-second]')?.textContent).toBe('Bathroom');
        expect(dialog()?.querySelectorAll('[data-heating-message]')).toHaveLength(1);
        expect(dialog()?.querySelector('[data-heating-group="funk"]')).not.toBeNull();

        await act(() => {
            dialog()!.querySelector<HTMLElement>('button[aria-label="heating_dialog_close"]')!.click();
            return Promise.resolve();
        });
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));

        expect(dialog()).toBeNull();
        expect(document.activeElement).toBe(tile);
    });

    it('writes nothing in any stage', async () => {
        await mount(TILE_BOX, LOW_BATTERY);
        await mount(EINFACH_BOX, LOW_BATTERY);

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});
