/**
 * A widget of the house family at the widget seam: its class rendered from raw data as vis-2 renders it, over an
 * ioBroker that holds the family's device list and its devices — the one scene every type of the family is
 * mounted with.
 *
 * @module testing/houseScene
 * @remarks
 * Import it before the class of the widget type: it brings the host's base class (`testing/hostWidgetClass`).
 * The box is the frame's Content-Box, the widget's size less `STANDARD_FRAME`; the Inhaltsabstand is still in it.
 *
 * {@link HouseServer} behaves as the host's connection (`@iobroker/socket-client`) where the family depends on it:
 * a subscription hands over the current value and swallows an error of that read; a value the user may not read or
 * that never comes is told with {@link HouseServer.refuse} and {@link HouseServer.silence}; a connection that comes
 * back subscribes on, but reads no value again. A written value is told at once, unconfirmed; then the device does it
 * and reports it, unless it is {@link HouseServer.mute}. Its house is invented ({@link DEMO_HOUSE}).
 */
import './hostWidgetClass';

import { act, type ReactElement } from 'react';

import { Theme } from '@iobroker/gui-components';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { DEVICE_LIST_VERSION, HOUSE_STATE_ID, type DeviceList } from '@/widgets/families/house/shared/deviceList';
import { StoredHouse } from '@/widgets/families/house/shared/House';
import type { HouseConnection } from '@/widgets/families/house/shared/houseWatch';
import type { Studio } from '@/widgets/families/house/shared/rendering/studio/studio';
import { StudioContext } from '@/widgets/families/house/shared/rendering/studio/StudioContext';
import { installInertResizeObserver } from './collectionScene';
import { historyOver, type RecordedValue } from './historyRecords';
import { studioStandIn } from './studioStandIn';
import { createTestRoot } from './testRoots';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

installInertResizeObserver();

/** The moment every device of the {@link DEMO_VALUES} changed last. */
export const DEMO_SINCE = Date.UTC(2026, 10, 3, 20, 15);

/** An invented house: three rooms, each Geräteart once or more. */
export const DEMO_HOUSE: DeviceList = {
    version: DEVICE_LIST_VERSION,
    building: 'house',
    emergencyNumber: '112',
    unlockAllowed: false,
    rooms: [
        { id: 'galley', name: 'Galley', places: {} },
        { id: 'library', name: 'Library', places: {} },
        { id: 'porch', name: 'Porch', places: {} },
    ],
    devices: [
        {
            id: 'porthole',
            room: 'galley',
            name: 'Porthole',
            kind: 'window',
            oid: 'demo.0.porthole',
            mapping: { closed: [0], tilted: [1], open: [2] },
        },
        {
            id: 'skylight',
            room: 'library',
            name: 'Skylight',
            kind: 'window',
            oid: 'demo.0.skylight',
            mapping: { closed: [false], open: [true] },
        },
        {
            id: 'lantern',
            room: 'galley',
            name: 'Lantern',
            kind: 'light',
            oid: 'demo.0.lantern',
            mapping: { on: [true], off: [false] },
        },
        {
            id: 'reading',
            room: 'library',
            name: 'Reading lamp',
            kind: 'light',
            oid: 'demo.0.reading',
            mapping: { dimmer: true },
        },
        {
            id: 'detector',
            room: 'galley',
            name: 'Detector',
            kind: 'smoke',
            oid: 'demo.0.detector',
            mapping: { clear: [false], smoke: [true] },
        },
        {
            id: 'lock',
            room: 'porch',
            name: 'Lock',
            kind: 'lock',
            oid: 'demo.0.lock',
            mapping: { locked: ['LOCKED'], unlocked: ['UNLOCKED'] },
        },
        { id: 'sensor', room: 'library', name: 'Sensor', kind: 'temperature', oid: 'demo.0.sensor' },
    ],
    weather: { snowHours: 12 },
};

/** What its devices report while everything is closed and off. */
export const DEMO_VALUES: Readonly<Record<string, ioBroker.StateValue>> = {
    'demo.0.porthole': 0,
    'demo.0.skylight': false,
    'demo.0.lantern': false,
    'demo.0.reading': 0,
    'demo.0.detector': false,
    'demo.0.lock': 'LOCKED',
    'demo.0.sensor': 20.5,
};

/** A version of the device list only a later adapter writes. */
export const NEWER_VERSION = DEVICE_LIST_VERSION + 1;
/** What the objects of its devices say; the lock's names its values, so it may be operated. */
export const DEMO_OBJECTS: Readonly<Record<string, Record<string, unknown>>> = {
    'demo.0.lock': { type: 'string', states: { LOCKED: 'LOCKED', UNLOCKED: 'UNLOCKED' } },
    'demo.0.sensor': { unit: '°C' },
};

/** A house whose lock is mapped otherwise than its data point says, and nobody has checked it at the door. */
export const withUncheckedLock = (list: DeviceList): DeviceList => ({
    ...list,
    devices: list.devices.map(device =>
        device.kind === 'lock' ? { ...device, mapping: { locked: ['UNLOCKED'], unlocked: ['LOCKED'] } } : device,
    ),
});

/** A house whose reading lamp „stays on“, and burns. */
export const withStayingLamp = (list: DeviceList = DEMO_HOUSE): Pick<HouseScene, 'list' | 'values'> => ({
    list: {
        ...list,
        devices: list.devices.map(device =>
            device.kind === 'light' && device.id === 'reading' ? { ...device, staysOn: true } : device,
        ),
    },
    values: { 'demo.0.reading': 40 },
});

/** What the house is mounted with. */
export interface HouseScene {
    /** The stored data of the widget; what is left out reads as the palette's default. */
    data?: Record<string, unknown>;
    /** The vis-2 style of the widget. */
    style?: Record<string, unknown>;
    box?: ContentBox;
    lang?: string;
    /** What the data point of the device list holds: the list, or its raw value; by default {@link DEMO_HOUSE}. */
    list?: DeviceList | ioBroker.StateValue;
    /** What the devices report, over {@link DEMO_VALUES}; `undefined` for a data point without a value. */
    values?: Readonly<Record<string, ioBroker.StateValue | undefined>>;
    /** Changes the server before the widget is mounted. */
    before?: (server: HouseServer) => void;
    /** The location in the system settings; by default none is set. */
    location?: { readonly latitude: number; readonly longitude: number };
    /** The Studio of the page; by default of a device that can render no picture (`testing/studioStandIn`). */
    studio?: Studio;
}

/** A callback of a subscription. */
type Handler<T> = (id: string, value: T | null | undefined) => void;

/** What the data point of the device list holds for a list. */
const storedOf = (list: DeviceList | ioBroker.StateValue): ioBroker.StateValue =>
    typeof list === 'object' && list !== null ? JSON.stringify(list) : list;

/**
 * The recording of a data point, as {@link HouseServer.refuse} and {@link HouseServer.silence} name it.
 *
 * @param id - The data point.
 * @returns Its name.
 */
export const recordingOf = (id: string): string => `recording of ${id}`;

/** Lets what was read arrive and show: the answers of the server, then the widget's effects on them. */
export async function settled(): Promise<void> {
    for (let round = 0; round < 3; round++) {
        await act(async () => {
            for (let step = 0; step < 10; step++) {
                await Promise.resolve();
            }
        });
    }
}

/** The ioBroker behind the host's connection. */
export class HouseServer {
    readonly #states = new Map<string, ioBroker.State>();

    readonly #objects = new Map<string, ioBroker.Object>();

    readonly #stateHandlers = new Map<string, Set<Handler<ioBroker.State>>>();

    readonly #objectHandlers = new Map<string, Set<Handler<ioBroker.Object>>>();

    readonly #recordings: Record<string, readonly RecordedValue[]> = {};

    readonly #connectionHandlers = new Set<(connected: boolean) => void>();

    readonly #refused = new Set<string>();

    readonly #silent = new Set<string>();

    readonly #mute = new Set<string>();

    readonly #refusedWrites = new Set<string>();

    #connected = true;

    #writing: 'taken' | 'silent' | { readonly error: unknown } = 'taken';

    #rooms: Readonly<Record<string, ioBroker.StringOrTranslated>> | 'refused' = {};

    readonly #enums = new Map<string, object>();

    /** The location in the system settings. */
    location: HouseScene['location'];

    /** Every write the widget sent. */
    readonly writes: { readonly id: string; readonly value: unknown }[] = [];

    /** The data points whose recording was read, one entry for each time. */
    readonly recordingsRead: string[] = [];

    /** The host's connection. */
    readonly connection: HouseConnection & object;

    /** Writes a value as a widget's `setValue` does: not without a connection. */
    readonly write = (id: string, value: ioBroker.StateValue): Promise<void> =>
        (this.connection as unknown as { setState: HouseServer['write'] }).setState(id, value);

    constructor() {
        const answer = <T,>(id: string, value: () => T): Promise<T> => {
            if (this.#silent.has(id)) {
                return new Promise<T>(() => undefined);
            }
            if (!this.#connected) {
                return Promise.reject(new Error('notConnectedError'));
            }
            return this.#refused.has(id) ? Promise.reject(new Error('permissionError')) : Promise.resolve(value());
        };
        const subscribe = <T,>(all: Map<string, Set<Handler<T>>>, id: string, handler: Handler<T>): void => {
            all.set(id, (all.get(id) ?? new Set()).add(handler));
        };
        const connection = {
            getState: (id: string) => answer(id, () => this.#states.get(id) ?? null),
            subscribeState: async (id: string, handler: Handler<ioBroker.State>): Promise<void> => {
                subscribe(this.#stateHandlers, id, handler);
                if (!this.#connected) {
                    return;
                }
                let state: ioBroker.State | null;
                try {
                    state = await answer(id, () => this.#states.get(id) ?? null);
                } catch {
                    return;
                }
                handler(id, state);
            },
            unsubscribeState: (id: string, handler: Handler<ioBroker.State>): void =>
                void this.#stateHandlers.get(id)?.delete(handler),
            getSystemConfig: () => Promise.resolve({ common: { ...this.location }, native: {} }),
            getObject: (id: string) => answer(id, () => this.#objects.get(id) ?? null),
            subscribeObject: (id: string, handler: Handler<ioBroker.Object>): Promise<void> => {
                subscribe(this.#objectHandlers, id, handler);
                return Promise.resolve();
            },
            unsubscribeObject: (id: string, handler: Handler<ioBroker.Object>): Promise<void> => {
                this.#objectHandlers.get(id)?.delete(handler);
                return Promise.resolve();
            },
            getHistory: (id: string, options: ioBroker.GetHistoryOptions) => {
                this.recordingsRead.push(id);
                return answer(recordingOf(id), () => historyOver(this.#recordings).getHistory(id, options));
            },
            registerConnectionHandler: (handler: (connected: boolean) => void): void =>
                void this.#connectionHandlers.add(handler),
            unregisterConnectionHandler: (handler: (connected: boolean) => void): void =>
                void this.#connectionHandlers.delete(handler),
            getEnums: (kind: string, update?: boolean) => {
                if (this.#rooms === 'refused') {
                    return Promise.reject(new Error('permissionError'));
                }
                // What was read once is kept until it is asked for anew.
                const enums = (!update && this.#enums.get(kind)) || {
                    ...this.#objectsBetween('enum', `enum.${kind}.`, `enum.${kind}.香`),
                    ...(kind === 'rooms'
                        ? Object.fromEntries(
                              Object.entries(this.#rooms).map(([id, name]) => [id, { _id: id, common: { name } }]),
                          )
                        : {}),
                };
                this.#enums.set(kind, enums);
                return Promise.resolve(enums);
            },
            getObjectViewSystem: (type: string, start: string, end: string) =>
                answer(`view:${type}`, () => this.#objectsBetween(type, start, end)),
            setState: (id: string, value: ioBroker.StateValue): Promise<void> => {
                this.writes.push({ id, value });
                if (!this.#connected) {
                    return Promise.reject(new Error('notConnectedError'));
                }
                if (this.#refusedWrites.has(id)) {
                    return Promise.reject(new Error('permissionError'));
                }
                if (this.#writing === 'silent') {
                    return new Promise<void>(() => undefined);
                }
                if (this.#writing !== 'taken') {
                    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the server's answer is a text
                    return Promise.reject(this.#writing.error);
                }
                this.#tell(id, value, false);
                if (!id.startsWith('0_userdata.') && !this.#mute.has(id)) {
                    void Promise.resolve().then(() => this.#tell(id, value, true));
                }
                return Promise.resolve();
            },
        };
        this.connection = connection as unknown as HouseConnection & object;
    }

    #objectsBetween(type: string, start: string, end: string): Record<string, ioBroker.Object> {
        return Object.fromEntries(
            [...this.#objects].filter(([id, object]) => object.type === type && id >= start && id <= end),
        );
    }

    /** Stores a value and tells who listens. */
    #tell(id: string, value: ioBroker.StateValue, ack: boolean): void {
        this.hold(id, value, { ack, ts: Date.now(), lc: Date.now() });
        this.#stateHandlers.get(id)?.forEach(handler => handler(id, this.#states.get(id) ?? null));
    }

    /** How many subscriptions and connection handlers are open. */
    get open(): number {
        const size = (all: Map<string, Set<unknown>>): number =>
            [...all.values()].reduce((sum, handlers) => sum + handlers.size, 0);
        return size(this.#stateHandlers) + size(this.#objectHandlers) + this.#connectionHandlers.size;
    }

    /** Sets a state without telling anyone: before the widget is there, or while the connection is lost. */
    hold(id: string, value: ioBroker.StateValue | undefined, more: Partial<ioBroker.State> = {}): void {
        if (value === undefined) {
            this.#states.delete(id);
            return;
        }
        this.#states.set(id, {
            val: value,
            ack: true,
            ts: DEMO_SINCE,
            lc: DEMO_SINCE,
            q: 0,
            from: 'system.adapter.demo.0',
            ...more,
        });
    }

    /** Sets an object without telling anyone; `null` takes it away. */
    holdObject(id: string, common: Record<string, unknown> | null): void {
        if (common) {
            this.#objects.set(id, { _id: id, type: 'state', common, native: {} } as unknown as ioBroker.Object);
        } else {
            this.#objects.delete(id);
        }
    }

    /** Records a data point: its object names the instance, which holds these values. */
    holdRecording(id: string, values: readonly RecordedValue[]): void {
        this.#recordings[id] = values;
        this.holdObject(id, { ...this.#objects.get(id)?.common, custom: { 'history.0': { enabled: true } } });
    }

    /** Sets whole objects, as the Gerätesuche reads them: devices and what they consist of, rooms, functions. */
    holdObjects(objects: Readonly<Record<string, ioBroker.Object>>): void {
        Object.entries(objects).forEach(([id, object]) => this.#objects.set(id, object));
    }

    /** A device reports. */
    async report(
        id: string,
        value: ioBroker.StateValue | undefined,
        more: Partial<ioBroker.State> = {},
    ): Promise<void> {
        this.hold(id, value, { ts: Date.now(), lc: Date.now(), ...more });
        await act(async () => {
            this.#stateHandlers.get(id)?.forEach(handler => handler(id, this.#states.get(id) ?? null));
            await Promise.resolve();
        });
    }

    /** The device list is stored anew. */
    async store(list: DeviceList | ioBroker.StateValue): Promise<void> {
        await this.report(HOUSE_STATE_ID, storedOf(list));
        await settled();
    }

    /** The object of a data point changes; `null`: it is deleted. */
    async changeObject(id: string, common: Record<string, unknown> | null): Promise<void> {
        this.holdObject(id, common);
        await act(async () => {
            this.#objectHandlers.get(id)?.forEach(handler => handler(id, this.#objects.get(id) ?? null));
            await Promise.resolve();
        });
    }

    /** The user may not read this data point, or with `view:<type>` the objects of a type. */
    refuse(id: string): void {
        this.#refused.add(id);
    }

    /** The user may read it after all. */
    allow(id: string): void {
        this.#refused.delete(id);
    }

    /** This device takes a command, but does not do it. */
    mute(id: string): void {
        this.#mute.add(id);
    }

    /** The user may not write this data point. */
    refuseWritesOf(id: string): void {
        this.#refusedWrites.add(id);
    }

    /** Every write from now on is refused with this error. */
    refuseWrites(error: unknown): void {
        this.#writing = { error };
    }

    /** No write from now on gets an answer. */
    silenceWrites(): void {
        this.#writing = 'silent';
    }

    /** Writes are taken again. */
    takeWrites(): void {
        this.#writing = 'taken';
    }

    /** The rooms ioBroker has, by the id of their enum; `refused`: the user may not read them. */
    holdRooms(rooms: Readonly<Record<string, ioBroker.StringOrTranslated>> | 'refused'): void {
        this.#rooms = rooms;
    }

    /** Reading this data point, or with `view:<type>` the objects of a type, never gets an answer. */
    silence(id: string): void {
        this.#silent.add(id);
    }

    /** The connection is lost. */
    async disconnect(): Promise<void> {
        this.#connected = false;
        await act(async () => {
            this.#connectionHandlers.forEach(handler => handler(false));
            await Promise.resolve();
        });
    }

    /** The connection is back. */
    async reconnect(): Promise<void> {
        this.#connected = true;
        await act(async () => {
            this.#connectionHandlers.forEach(handler => handler(true));
            await Promise.resolve();
        });
        await settled();
    }
}

/** The class of a widget type of the family, as it is exported. */
export type HouseWidgetType = new (props: never) => object;

/** The widget's class as the host uses it. */
type WidgetClass = new (props: unknown) => { state: unknown; renderWidgetBody: (props: unknown) => ReactElement };

/** A widget of the family on the page. */
export interface MountedHouseWidget {
    container: HTMLElement;
    /** The ioBroker behind it. */
    server: HouseServer;
    /** Takes the widget off the page. */
    unmount: () => void;
}

/** What the page of vis-2 provides around every widget: a theme with colour schemes as CSS variables. */
const PAGE_THEME = createTheme({ cssVariables: { disableCssColorScheme: true } });

/** The ioBroker of a scene. */
function serverOf({ list = DEMO_HOUSE, values, before, location }: HouseScene): HouseServer {
    const server = new HouseServer();
    server.hold(HOUSE_STATE_ID, storedOf(list) ?? undefined);
    for (const [id, value] of Object.entries({ ...DEMO_VALUES, ...values })) {
        server.hold(id, value);
        server.holdObject(id, { name: id, ...DEMO_OBJECTS[id] });
    }
    server.location = location;
    before?.(server);
    return server;
}

/**
 * Renders a field of the attribute panel as vis-2 does: its function called, nothing of a widget around it.
 *
 * @param field - The field.
 * @param scene - The ioBroker it is rendered over, the size of a widget it shows, the theme of the editor
 * and the Studio of the page.
 * @returns The field.
 */
export async function mountHouseField(
    field: RxWidgetInfoAttributesField,
    scene: Pick<HouseScene, 'list' | 'values' | 'before' | 'box' | 'location' | 'studio'> & {
        readonly themeType?: 'light' | 'dark';
    } = {},
): Promise<MountedHouseWidget> {
    const server = serverOf(scene);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const { component } = field as unknown as {
        component: (field: unknown, data: unknown, onDataChange: () => void, props: unknown) => ReactElement;
    };
    const context = { socket: server.connection, theme: Theme(scene.themeType ?? 'light') };
    const { studio = studioStandIn('noWebGl').studio } = scene;
    act(() =>
        root.render(
            <StudioContext.Provider value={studio}>
                <InjectedContentBoxContext.Provider value={scene.box ?? { width: 872, height: 512 }}>
                    {component(field, {}, () => undefined, { context })}
                </InjectedContentBoxContext.Provider>
            </StudioContext.Provider>,
        ),
    );
    await settled();
    return { container, server, unmount: () => act(() => root.unmount()) };
}

/**
 * Renders a content in the stored house, without a widget around it: to see what the family gives every one of them.
 *
 * @param content - The content.
 * @param scene - The ioBroker it is rendered over.
 * @returns The content.
 */
export async function mountInHouse(
    content: ReactElement,
    scene: Pick<HouseScene, 'list' | 'values' | 'before'> = {},
): Promise<MountedHouseWidget> {
    const server = serverOf(scene);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    act(() =>
        root.render(
            <ThemeProvider theme={PAGE_THEME}>
                <StoredHouse
                    connection={server.connection}
                    write={server.write}
                >
                    {content}
                </StoredHouse>
            </ThemeProvider>,
        ),
    );
    await settled();
    return { container, server, unmount: () => act(() => root.unmount()) };
}

/**
 * Renders a widget of the family.
 *
 * @param type - The class of its widget type.
 * @param scene - What it is rendered from; by default the invented house, everything closed and off.
 * @returns The widget, and what gives it other data as the editor does.
 */
export async function mountHouseWidget(
    type: HouseWidgetType,
    scene: HouseScene = {},
): Promise<MountedHouseWidget & { readonly setData: (data: Record<string, unknown>) => Promise<void> }> {
    const { data = {}, style = {}, box = { width: 872, height: 512 }, lang = 'en' } = scene;
    const { studio = studioStandIn('noWebGl').studio } = scene;
    const server = serverOf(scene);

    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const widget = new (type as unknown as WidgetClass)({
        context: { socket: server.connection, themeType: 'light', lang, theme: Theme('light') },
    });
    const setData = async (now: Record<string, unknown>): Promise<void> => {
        widget.state = { rxData: now, rxStyle: style, values: {}, editMode: false };
        act(() =>
            root.render(
                <ThemeProvider theme={PAGE_THEME}>
                    <StudioContext.Provider value={studio}>
                        <InjectedContentBoxContext.Provider value={box}>
                            {widget.renderWidgetBody({
                                id: 'w000001',
                                widget: { data: now, style },
                                style: {},
                                refService: { current: null },
                            })}
                        </InjectedContentBoxContext.Provider>
                    </StudioContext.Provider>
                </ThemeProvider>,
            ),
        );
        await settled();
    };
    await setData(data);
    return { container, server, setData, unmount: () => act(() => root.unmount()) };
}
