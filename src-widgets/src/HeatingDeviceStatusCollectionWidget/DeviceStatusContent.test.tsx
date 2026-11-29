/**
 * The Gerätestatus-Inhalt in the entry dialog of a list type (stage-3 spec „Gerätestatus (Typ)“,
 * ADR-0121, ADR-0122 Nr. 10 and Nachtrag 2026-11-28 K6).
 *
 * @module HeatingDeviceStatusCollectionWidget/DeviceStatusContent.test
 * @remarks
 * A stand-in list type — the Servicemeldungen to come — draws its own Collection frame and opens the
 * content of its entry 3 through the entry dialog by the content's dialog description, knowing
 * nothing of its sizes. Pinned: the content reads the numbered binding of entry 3 (`erreichbarkeit3`,
 * `bezeichnung3`, the valves of zone 3) and the list type's widget values unnumbered (its
 * Inhaltsabstand, no `ansicht` cap in the dialog), opens at its Voll design size with its type name,
 * and draws nothing of the Collection frame. The dialog's box is fed by a ResizeObserver fake, since
 * happy-dom lays nothing out.
 */
import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { act, useContext, useState, type FC } from 'react';

import { collectionScene, testScopedMount, withContentBox } from '../lib/testing/collectionScene';
import CollectionBase from '../components/CollectionBase';
import { CollectionContext } from '../components/CollectionProvider';
import useData from '../hooks/useData';
import EntryDialog from '../lib/heating/EntryDialog';
import type { MeasuredBox } from '../lib/heating/stageRule';
import { deviceStatusDialog } from './DeviceStatusContent';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The box the ResizeObserver fake reports for the dialog's content area. */
let dialogBox: MeasuredBox | undefined;

const nativeResizeObserver = globalThis.ResizeObserver;

/** Reports {@link dialogBox} for a dialog's content area, nothing for anything else. */
class DialogBoxObserver {
    readonly #callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.#callback = callback;
    }

    observe(element: Element): void {
        if (dialogBox && element.hasAttribute('data-heating-dialog-box')) {
            this.#callback([{ contentRect: dialogBox } as unknown as ResizeObserverEntry], this);
        }
    }

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    unobserve(): void {}

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    disconnect(): void {}
}

globalThis.ResizeObserver = DialogBoxObserver;

afterAll(() => {
    globalThis.ResizeObserver = nativeResizeObserver;
});

afterEach(() => {
    dialogBox = undefined;
});

const mountBody = testScopedMount();

/**
 * The list type's data: its frame lines, its widget values, an unnumbered binding that must not be
 * read, and three entries — entry 3 bound with its battery and radio, valve 1 in its zone, valve 2 in
 * zone 1. `ansicht: einfach` caps the list type in the widget, never the dialog (ADR-0122 Nr. 7).
 */
const LIST_DATA = {
    header: 'Wartung',
    footer: 'Alle Geräte',
    ansicht: 'einfach',
    inhaltsabstand: 2,
    eintragAnzahl: 3,
    erreichbarkeit: 'dev.0.other.unreach',
    bezeichnung: 'Nicht dieses',
    erreichbarkeit1: 'dev.0.e1.unreach',
    bezeichnung1: 'Küche',
    erreichbarkeit3: 'dev.0.e3.unreach',
    erreichbarkeit3Zuordnung: { erreichbar: [false], unerreichbar: [true] },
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

/** The values of entry 3 (reported, `q = 0`) and of entry 1's valve. */
const VALUES = Object.fromEntries(
    Object.entries({
        'dev.0.e3.unreach': true,
        'dev.0.e3.voltage': 2.6,
        'dev.0.e3.rssi': -81,
        'dev.0.e3.valve': 30,
        'dev.0.e1.valve': 90,
        'dev.0.other.unreach': false,
    }).flatMap(([id, val]) => [
        [`${id}.val`, val],
        [`${id}.ack`, true],
        [`${id}.lc`, 1_000],
        [`${id}.ts`, 1_000],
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

/** A stand-in list type: its own frame and entry 3, which opens the entry dialog. */
const ListType: FC = function ListType() {
    const { data } = useData('');
    const { widget } = useContext(CollectionContext);
    const [entry, setEntry] = useState<number | undefined>(undefined);
    const [opener, setOpener] = useState<HTMLElement | null>(null);
    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <button
                type="button"
                data-entry="3"
                onClick={event => {
                    setOpener(event.currentTarget);
                    setEntry(3);
                }}
            >
                Thermostat Bad
            </button>
            <EntryDialog
                description={deviceStatusDialog}
                entry={entry}
                opener={opener}
                inset={(widget.data as WidgetData).inhaltsabstand}
                onClose={() => setEntry(undefined)}
            />
        </CollectionBase>
    );
};

/** Mounts the list type and taps its entry 3; returns the entry dialog. */
const openEntry = (): { container: HTMLElement; dialog: HTMLElement } => {
    const scene = collectionScene('heating-list-stand-in', LIST_DATA, null);
    const { container } = mountBody(
        ListType,
        withContentBox({ ...scene, context: { ...scene.context, values: VALUES } }, { width: 300, height: 200 }),
        { socket: SOCKET, lang: 'en' },
    );
    act(() => {
        document.body.querySelector<HTMLElement>('[data-entry="3"]')!.click();
    });
    return { container, dialog: [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')].at(-1)! };
};

describe('DeviceStatusContent: entry 3 in the entry dialog of a list type', () => {
    it("reads entry 3's numbered binding: its Kartenkopf, its Meldung and its rows", () => {
        dialogBox = { width: 408, height: 748 };
        const { dialog } = openEntry();

        expect(dialog.querySelector('[data-heating-stage]')?.getAttribute('data-heating-stage')).toBe('voll');
        expect(dialog.querySelector('[data-heating-head-name]')?.textContent).toBe('Thermostat Bad');
        expect(dialog.querySelector('[data-heating-head-second]')?.textContent).toBe('Bathroom');
        expect(
            [...dialog.querySelectorAll('[data-heating-message]')].map(m => m.getAttribute('data-heating-message')),
        ).toEqual(['unerreichbar']);
        expect(
            [...dialog.querySelectorAll('[data-heating-row]')].map(row => row.getAttribute('data-heating-row')),
        ).toEqual(['erreichbarkeit', 'funkGeraet', 'batterie', 'ventil1']);
        expect(dialog.querySelector('[data-heating-row="funkGeraet"] [data-heating-row-value]')?.textContent).toBe(
            '-81 dBm',
        );
    });

    it('shows only the valves of its zone', () => {
        dialogBox = { width: 408, height: 748 };
        const { dialog } = openEntry();

        expect(dialog.querySelector('[data-heating-row="ventil1"] [data-heating-row-value]')?.textContent).toBe('30 %');
        expect(dialog.querySelector('[data-heating-row="ventil2"]')).toBeNull();
    });

    it('opens at its Voll design size, titled with its type name, labelled with the Bezeichnung', () => {
        dialogBox = { width: 408, height: 748 };
        const { dialog } = openEntry();

        expect(getComputedStyle(dialog).width).toBe('440px');
        expect(getComputedStyle(dialog.querySelector<HTMLElement>('[data-heating-dialog-box]')!).height).toBe('780px');
        expect(dialog.querySelector('[data-heating-dialog-title]')?.textContent).toBe(
            'heating_device_status_collection_widget',
        );
        expect(dialog.getAttribute('aria-label')).toBe('Thermostat Bad');
    });

    it("reads the list type's widget values: its Inhaltsabstand, no `ansicht` cap", () => {
        dialogBox = { width: 408, height: 748 };
        const { dialog } = openEntry();
        const area = getComputedStyle(dialog.querySelector<HTMLElement>('[data-heating-dialog-box]')!);

        expect([area.paddingRight, area.paddingBottom, area.paddingLeft]).toEqual(['16px', '16px', '16px']);
        expect(dialog.querySelector('[data-heating-stage]')?.getAttribute('data-heating-stage')).toBe('voll');
    });

    it('draws nothing of the Collection frame, and Einfach — never the tile — in a Mini-sized dialog box', () => {
        dialogBox = { width: 200, height: 90 };
        const { container, dialog } = openEntry();

        expect(container.querySelector('.BASE-HEADER')?.textContent).toBe('Wartung');
        expect(dialog.querySelector('.BASE-PAPER-0, .BASE-HEADER, .BASE-PAPER-1')).toBeNull();
        expect(dialog.querySelector('[data-heating-stage]')?.getAttribute('data-heating-stage')).toBe('einfach');
        expect(dialog.querySelector('[data-heating-tile]')).toBeNull();
        expect(dialog.querySelector('[data-heating-head-name]')?.textContent).toBe('Thermostat Bad');
    });
});
