/**
 * The Servicemeldungen in their frame: a row opens the Gerätestatus of its device in the entry dialog,
 * and the stages Einfach and tile (stage-3 spec „Servicemeldungen (Typ)“; ADR-0121, ADR-0122 Nr. 10 and
 * Nachtrag 2026-11-28 K6).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/ServiceMessagesContent.test
 * @remarks
 * The body scene: the real CollectionProvider, the frame's Content-Box injected. A row of a listed
 * device is a tap surface (`widgets/families/heating/shared/EntrySurface`) that opens the Gerätestatus-Inhalt of its entry
 * by its dialog description; the dialog's box is fed by a ResizeObserver fake, since happy-dom lays
 * nothing out. The translations are the keys (the dom project's stub).
 */
import { act, type FC } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ContentBox } from '@/hooks/useContentBox';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import { collectionScene, testScopedMount, withContentBox } from '@/testing/collectionScene';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { DEVICE_STATUS_START } from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/deviceStatusStages';
import HeatingServiceMessagesCollection from './HeatingServiceMessagesCollection';

/** The box the ResizeObserver fake reports for a dialog's content area. */
let dialogBox: MeasuredBox | undefined;

installDialogBoxObserver({ box: () => dialogBox });

afterEach(() => {
    dialogBox = undefined;
});

const mountBody = testScopedMount();

/** The frame's Content-Box of the start size: Voll inside the standard Inhaltsabstand. */
const VOLL_BOX: ContentBox = { width: 480, height: 480 };
/** 276 × 156 px inside the Inhaltsabstand: too low for Voll (230 px), Einfach holds. */
const EINFACH_BOX: ContentBox = { width: 300, height: 180 };
/** 276 × 76 px inside the Inhaltsabstand: the tile. */
const TILE_BOX: ContentBox = { width: 300, height: 100 };
/** The Gerätestatus' Voll design size inside the dialog's Inhaltsabstand. */
const DEVICE_DIALOG_BOX: MeasuredBox = { width: 408, height: 748 };

/** Reachability reported as `UNREACH`: `true` is unreachable. */
const UNREACH = { erreichbar: [false], unerreichbar: [true] };

/**
 * Three devices: Bath and entry 3 unreachable, Office quiet; entry 3 with its battery, radio and the
 * valve of its zone, valve 2 in zone 1.
 */
const DATA = {
    inhaltsabstand: 2,
    eintragAnzahl: 3,
    erreichbarkeit1: 'dev.0.e1.unreach',
    erreichbarkeit1Zuordnung: UNREACH,
    bezeichnung1: 'Bath',
    erreichbarkeit2: 'dev.0.e2.unreach',
    erreichbarkeit2Zuordnung: UNREACH,
    bezeichnung2: 'Office',
    erreichbarkeit3: 'dev.0.e3.unreach',
    erreichbarkeit3Zuordnung: UNREACH,
    bezeichnung3: 'Thermostat Bad',
    unterzeile3: 'Bathroom',
    batteriestand3: 'dev.0.e3.voltage',
    batteriestand3Object: { _id: 'dev.0.e3.voltage', type: 'number', unit: 'V' },
    funkGeraet3: 'dev.0.e3.rssi',
    ventilAnzahl: 2,
    ventil1: 'dev.0.e3.valve',
    ventil1Zone: 3,
    ventil2: 'dev.0.e1.valve',
    ventil2Zone: 1,
};

/** The reports: Bath unreachable since 2 000, entry 3 since 1 000 — Bath's row first. */
const VALUES = Object.fromEntries(
    Object.entries({
        'dev.0.e1.unreach': [true, 2_000],
        'dev.0.e2.unreach': [false, 1_000],
        'dev.0.e3.unreach': [true, 1_000],
        'dev.0.e3.voltage': [2.6, 1_000],
        'dev.0.e3.rssi': [-81, 1_000],
        'dev.0.e3.valve': [30, 1_000],
        'dev.0.e1.valve': [90, 1_000],
    } as Record<string, [unknown, number]>).flatMap(([id, [val, lc]]) => [
        [`${id}.val`, val],
        [`${id}.ack`, true],
        [`${id}.lc`, lc],
        [`${id}.ts`, lc],
        [`${id}.q`, 0],
    ]),
);

/** A socket that answers nothing: no device names, no theme state. */
const SOCKET = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: (): Promise<null> => Promise.resolve(null),
};

/**
 * Mounts the Servicemeldungen in their frame.
 *
 * @param box - The frame's Content-Box.
 * @param data - The widget data.
 * @param values - The state values.
 * @returns The container.
 */
const mount = (
    box: ContentBox,
    data: Record<string, unknown> = DATA,
    values: Record<string, unknown> = VALUES,
): HTMLElement => {
    const scene = collectionScene('heating-service-messages', data, null);
    return mountBody(
        HeatingServiceMessagesCollection as FC,
        withContentBox({ ...scene, context: { ...scene.context, values } }, box),
        { socket: SOCKET, lang: 'en' },
    ).container;
};

/** The open dialogs (portalled into the document body), lowest first. */
const dialogs = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')];

/** The tap surface of the row of entry `n` within `root`. */
const surfaceOf = (root: ParentNode, n: number): HTMLButtonElement | null =>
    root.querySelector<HTMLButtonElement>(`[data-heating-message-row][data-entry="${n}"] [data-heating-entry-open]`);

/** The drawn stage within `root`. */
const stageOf = (root: ParentNode): string | null =>
    root.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? null;

const press = async (element: HTMLElement | null): Promise<void> => {
    expect(element).toBeTruthy();
    await act(() => {
        element!.click();
        return Promise.resolve();
    });
};

const escape = async (dialog: HTMLElement): Promise<void> => {
    await act(() => {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        return Promise.resolve();
    });
    // The dialog's exit transition.
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));
};

describe('ServiceMessagesContent: a row opens the Gerätestatus of its device in the entry dialog', () => {
    it("opens entry 3's Gerätestatus-Inhalt on a tap on its row: Kartenkopf, Meldung and rows from the `…3` fields", async () => {
        dialogBox = DEVICE_DIALOG_BOX;
        const container = mount(VOLL_BOX);
        expect(stageOf(container)).toBe('voll');

        await press(surfaceOf(container, 3));

        expect(dialogs()).toHaveLength(1);
        const [dialog] = dialogs();
        expect(dialog.querySelector('[data-widget-family-dialog-title]')?.textContent).toBe(
            'heating_device_status_collection_widget',
        );
        expect(dialog.getAttribute('aria-label')).toBe('Thermostat Bad');
        expect(getComputedStyle(dialog).width).toBe(`${DEVICE_STATUS_START.dialogSize.width}px`);
        expect(stageOf(dialog)).toBe('voll');
        expect(dialog.querySelector('[data-heating-head-name]')?.textContent).toBe('Thermostat Bad');
        expect(dialog.querySelector('[data-heating-head-second]')?.textContent).toBe('Bathroom');
        expect(
            [...dialog.querySelectorAll('[data-heating-message]')].map(m => m.getAttribute('data-heating-message')),
        ).toEqual(['unerreichbar']);
        expect(
            [...dialog.querySelectorAll('[data-heating-row]')].map(row => row.getAttribute('data-heating-row')),
        ).toEqual(['erreichbarkeit', 'funkGeraet', 'batterie', 'ventil1']);
    });

    it("keeps the Servicemeldungen' Inhaltsabstand around the content", async () => {
        dialogBox = DEVICE_DIALOG_BOX;
        const container = mount(VOLL_BOX);
        await press(surfaceOf(container, 1));
        const area = getComputedStyle(dialogs()[0].querySelector<HTMLElement>('[data-widget-family-dialog-box]')!);

        expect(dialogs()[0].querySelector('[data-heating-head-name]')?.textContent).toBe('Bath');
        expect([area.paddingRight, area.paddingBottom, area.paddingLeft]).toEqual(['16px', '16px', '16px']);
    });

    it('is a native button named by its device and its Meldung: focusable, Enter and Space by the platform', () => {
        const container = mount(VOLL_BOX);
        const surface = surfaceOf(container, 3)!;

        expect(surface.tagName).toBe('BUTTON');
        expect(surface.getAttribute('type')).toBe('button');
        expect(surface.getAttribute('aria-haspopup')).toBe('dialog');
        // Its Unterzeile joins its name, as in the row's detail line.
        expect(surface.getAttribute('aria-label')).toBe('Thermostat Bad · Bathroom · heating_hinweis_keine_verbindung');
        act(() => surface.focus());
        expect(document.activeElement).toBe(surface);
    });

    it('closes on Escape and returns the focus to the row', async () => {
        dialogBox = DEVICE_DIALOG_BOX;
        const container = mount(VOLL_BOX);
        const surface = surfaceOf(container, 3)!;
        act(() => surface.focus());
        await press(surface);
        expect(surface.getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).not.toBe(surface);

        await escape(dialogs()[0]);

        expect(dialogs()).toHaveLength(0);
        expect(document.activeElement).toBe(surface);
        expect(surface.getAttribute('aria-expanded')).toBe('false');
    });

    it("stacks: a row in the Servicemeldungen' own Mini-Dialog opens the entry dialog on top, Escape closes only that", async () => {
        dialogBox = DEVICE_DIALOG_BOX;
        const container = mount(TILE_BOX);
        expect(stageOf(container)).toBe('mini');

        await press(container.querySelector<HTMLElement>('[data-widget-family-tile] button'));
        expect(dialogs()).toHaveLength(1);
        const [mini] = dialogs();
        expect(stageOf(mini)).toBe('voll');

        await press(surfaceOf(mini, 3));
        expect(dialogs()).toHaveLength(2);
        expect(dialogs()[1].querySelector('[data-heating-head-name]')?.textContent).toBe('Thermostat Bad');

        await escape(dialogs()[1]);
        expect(dialogs()).toEqual([mini]);
        expect(document.activeElement).toBe(surfaceOf(mini, 3));
    });
});

describe('ServiceMessagesContent: Einfach and the tile', () => {
    it('draws Einfach: Kartenkopf with name and chip, the first row and „und n weitere“', () => {
        const container = mount(EINFACH_BOX);

        expect(stageOf(container)).toBe('einfach');
        expect(container.querySelector('[data-heating-head-name]')?.textContent).toBe(
            'heating_service_messages_collection_widget',
        );
        expect(container.querySelector('[data-heating-head-second]')).toBeNull();
        expect(container.querySelector('[data-heating-chip]')?.getAttribute('data-tone')).toBe('störung');
        expect(
            [...container.querySelectorAll('[data-heating-message-row]')].map(row => row.getAttribute('data-entry')),
        ).toEqual(['1']);
        expect(container.querySelector('[data-heating-more]')?.getAttribute('data-heating-more')).toBe('1');
        expect(container.querySelector('[data-heating-region="footer"]')).toBeNull();
    });

    it('opens the entry dialog from the row in Einfach', async () => {
        dialogBox = DEVICE_DIALOG_BOX;
        const container = mount(EINFACH_BOX);

        await press(surfaceOf(container, 1));

        expect(dialogs()[0]?.querySelector('[data-heating-head-name]')?.textContent).toBe('Bath');
    });

    it('draws no „und n weitere“ with one row, „Keine Meldungen“ without', () => {
        const one = mount(EINFACH_BOX, DATA, { ...VALUES, 'dev.0.e3.unreach.val': false });
        expect(one.querySelectorAll('[data-heating-message-row]')).toHaveLength(1);
        expect(one.querySelector('[data-heating-more]')).toBeNull();

        const none = mount(EINFACH_BOX, DATA, {
            ...VALUES,
            'dev.0.e1.unreach.val': false,
            'dev.0.e3.unreach.val': false,
        });
        expect(none.querySelector('[data-heating-message-row]')).toBeNull();
        expect(none.querySelector('[data-heating-messages-empty]')?.textContent).toBe('heating_keine_meldungen');
    });

    it('draws the tile: the number of open Meldungen in the tone of the worst', () => {
        const container = mount(TILE_BOX);
        const tile = container.querySelector('[data-widget-family-tile]')!;

        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('2');
        expect(tile.querySelector('[data-heating-status="triangle"]')?.getAttribute('data-tone')).toBe('störung');
        expect(tile.querySelector('[data-heating-hint]')?.getAttribute('data-tone')).toBe('störung');
    });

    it('lists the devices without a Meldung in its Mini-Dialog, switched on, while none stands', async () => {
        dialogBox = DEVICE_DIALOG_BOX;
        const container = mount(
            TILE_BOX,
            { ...DATA, geraeteOhneMeldung: true },
            {
                ...VALUES,
                'dev.0.e1.unreach.val': false,
                'dev.0.e3.unreach.val': false,
            },
        );
        expect(container.querySelector('[data-heating-quiet-device]')).toBeNull();

        await press(container.querySelector<HTMLElement>('[data-widget-family-tile] button'));
        const [mini] = dialogs();

        expect(
            [...mini.querySelectorAll('[data-heating-quiet-device]')].map(row => row.getAttribute('data-entry')),
        ).toEqual(['1', '2', '3']);
        expect(mini.querySelector('[data-heating-messages-empty]')).toBeNull();
    });

    it('counts 0 on a quiet tile, without a triangle', () => {
        const container = mount(TILE_BOX, DATA, {
            ...VALUES,
            'dev.0.e1.unreach.val': false,
            'dev.0.e3.unreach.val': false,
        });
        const tile = container.querySelector('[data-widget-family-tile]')!;

        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('0');
        expect(tile.querySelector('[data-heating-status="triangle"]')).toBeNull();
        expect(tile.querySelector('[data-heating-hint]')?.getAttribute('data-tone')).toBeNull();
    });
});
