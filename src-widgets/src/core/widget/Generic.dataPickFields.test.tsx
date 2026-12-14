/**
 * The Lese-Naht for numbered fields (ADR-0121 Nachtrag 2026-11-28, checkpoint 2): a widget class
 * may build its reading from its data.
 *
 * @module core/widget/Generic.dataPickFields.test
 * @remarks
 * Widget seam (Naht 2 of the KI-Integration): a stand-in list class rendered the way vis-2 renders
 * it — an instance of its class, `renderWidgetBody` with the raw data as `rxData` — over a fake
 * object database built from the heating test devices. Its body shows the widget data it reads
 * from the `CollectionContext`. The stand-in reads, per entry up to `eintragAnzahl`, the set-point
 * and the mode of its subset (`numberedMeaningPickFields`), as the house types do. Observed: what
 * the body reads, the socket's object reads and writes.
 */
import { act, useContext } from 'react';
import type { Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';
import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

import { CollectionContext } from '@/core/state/CollectionContext';
import { entryListDeclarationOf } from '@/widgets/families/heating/shared/entryListShape';
import { numberedMeaningPickFields } from '@/widgets/families/heating/shared/meaningPick';
import {
    ANLAGE_WTH2,
    HEATING_TEST_PREFIX,
    heatingTestDevices,
    NEUTRAL_PAIR_DEVICE,
} from '@/testing/heatingTestDevices';
import { createTestRoot } from '@/testing/testRoots';

// The host base class with what renderWidgetBody reaches: props, state, the signal check.
vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string): string {
            void this.getI18nPrefix;
            return key;
        }

        props: unknown;

        state: unknown = {};

        constructor(props: unknown) {
            this.props = props;
        }

        // eslint-disable-next-line class-methods-use-this
        renderWidgetBody(): null {
            return null;
        }

        // eslint-disable-next-line class-methods-use-this
        isSignalVisible(): boolean {
            return false;
        }

        // eslint-disable-next-line class-methods-use-this
        setState(): void {}
    };
});

import Generic from './Generic';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WTH2 = `${HEATING_TEST_PREFIX}${ANLAGE_WTH2.id}`;
const ENTRY_1 = { soll: `${WTH2}.1.SET_POINT_TEMPERATURE`, betriebsart: `${WTH2}.1.SET_POINT_MODE` };
const ENTRY_2 = {
    soll: `${HEATING_TEST_PREFIX}${NEUTRAL_PAIR_DEVICE.binding.soll}`,
    betriebsart: `${HEATING_TEST_PREFIX}${NEUTRAL_PAIR_DEVICE.binding.betriebsart}`,
};
/** Ids of a third entry: the object database knows them, so only the counter keeps them unread. */
const ENTRY_3 = { soll: `${WTH2}.1.ACTUAL_TEMPERATURE`, betriebsart: `${WTH2}.1.WINDOW_STATE` };

/**
 * The mode as its pick stores it (ADR-0120), for both devices: auto 0, manual 1, holiday 2 (the
 * WTH-2's SET_POINT_MODE; the neutral pair's mode with AUTO, MANUAL, VACATION).
 */
const MODE_MAPPING = { auto: [0], manuell: [1], urlaub: [2] };

/** The raw data the assistant writes for two entries: ids and the counter, nothing the pick adds. */
const TWO_ENTRIES = {
    eintragAnzahl: 2,
    soll1: ENTRY_1.soll,
    betriebsart1: ENTRY_1.betriebsart,
    soll2: ENTRY_2.soll,
    betriebsart2: ENTRY_2.betriebsart,
    soll3: ENTRY_3.soll,
    betriebsart3: ENTRY_3.betriebsart,
};

/** The body: the widget data it reads from the context. */
function ReadData(): React.JSX.Element {
    const { widget } = useContext(CollectionContext);
    return <pre data-read="">{JSON.stringify(widget.data)}</pre>;
}

/** Stand-in list class: no declared field, its reading built from its data up to `eintragAnzahl`. */
class ListStandIn extends Generic<Record<string, unknown>> {
    static dataPickFieldsOf = numberedMeaningPickFields(
        entryListDeclarationOf({ main: 'soll', meanings: ['soll', 'betriebsart'] }),
    );

    static getWidgetInfo(): RxWidgetInfo {
        return { id: 'tplListStandIn', visAttrs: [] } as unknown as RxWidgetInfo;
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element {
        super.renderWidgetBody(props);
        return this.renderWithProvider(<ReadData />, props);
    }
}

/** A fake socket over the test devices; the writes must stay uncalled. */
const fakeSocket = (): {
    getObject: ReturnType<typeof vi.fn>;
    getState: () => Promise<null>;
    subscribeState: () => Promise<void>;
    unsubscribeState: () => void;
    setObject: ReturnType<typeof vi.fn>;
    setState: ReturnType<typeof vi.fn>;
} => {
    const { objects } = heatingTestDevices();
    return {
        getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(objects[id])),
        getState: () => Promise.resolve(null),
        subscribeState: () => Promise.resolve(),
        unsubscribeState: () => undefined,
        setObject: vi.fn(),
        setState: vi.fn(),
    };
};

type FakeSocket = ReturnType<typeof fakeSocket>;

/** The element vis-2 renders for the stand-in: an instance of its class over the raw data. */
const widgetElement = (data: Record<string, unknown>, socket: FakeSocket): React.JSX.Element => {
    const instance = new ListStandIn({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    } as never);
    instance.state = { rxData: data, rxStyle: {}, values: {}, editMode: false } as never;
    return instance.renderWidgetBody({
        id: 'w-list',
        widget: { data, style: {} },
        style: {},
        refService: { current: null },
    } as unknown as RxRenderWidgetProps);
};

const roots: Root[] = [];

afterEach(() => {
    roots.splice(0).forEach(root => act(() => root.unmount()));
});

/** A mounted stand-in that can be re-rendered with other data. */
interface Mounted {
    /** What the body reads now. */
    read(): Record<string, unknown>;
    /** Renders the same widget with new data until its object reads have landed. */
    rerender(data: Record<string, unknown>): Promise<void>;
}

const mount = async (data: Record<string, unknown>, socket: FakeSocket): Promise<Mounted> => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    roots.push(root);
    const rerender = async (next: Record<string, unknown>): Promise<void> => {
        await act(async () => {
            root.render(widgetElement(next, socket));
            // The object, icon and channel reads land.
            await new Promise(resolve => setTimeout(resolve, 0));
        });
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    };
    await rerender(data);
    return {
        read: () => JSON.parse(container.querySelector('[data-read]')!.textContent) as Record<string, unknown>,
        rerender,
    };
};

/** The ids the socket read, each once. */
const readIds = (socket: FakeSocket): string[] => [...new Set(socket.getObject.mock.calls.map(([id]) => id as string))];

describe('Lese-Naht — a list class reads its numbered fields up to its counter', () => {
    it('reads the objects and derived mappings of every entry up to the counter, and nothing beyond', async () => {
        const socket = fakeSocket();
        const data = Object.freeze({ ...TWO_ENTRIES });

        const read = (await mount(data, socket)).read();

        expect(read.soll1Object).toMatchObject({ _id: ENTRY_1.soll });
        expect(read.betriebsart1Object).toMatchObject({ _id: ENTRY_1.betriebsart });
        expect(read.betriebsart1Zuordnung).toEqual(MODE_MAPPING);
        expect(read.soll2Object).toMatchObject({ _id: ENTRY_2.soll });
        expect(read.betriebsart2Object).toMatchObject({ _id: ENTRY_2.betriebsart });
        expect(read.betriebsart2Zuordnung).toEqual(MODE_MAPPING);
        expect(read).not.toHaveProperty('soll3Object');
        expect(read).not.toHaveProperty('betriebsart3Object');
        expect(readIds(socket)).not.toContain(ENTRY_3.soll);
        expect(readIds(socket)).not.toContain(ENTRY_3.betriebsart);
    });

    it('stores nothing and writes no state', async () => {
        const socket = fakeSocket();
        const data = Object.freeze({ ...TWO_ENTRIES });

        await mount(data, socket);

        expect(data).toEqual(TWO_ENTRIES);
        expect(socket.setObject).not.toHaveBeenCalled();
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('reads the new entry when the counter grows, without asking again for the others', async () => {
        const socket = fakeSocket();
        const mounted = await mount({ ...TWO_ENTRIES }, socket);
        const callsBefore = socket.getObject.mock.calls.length;
        const earlier = [ENTRY_1.soll, ENTRY_1.betriebsart, ENTRY_2.soll, ENTRY_2.betriebsart];

        await mounted.rerender({ ...TWO_ENTRIES, eintragAnzahl: 3 });

        const later = socket.getObject.mock.calls.slice(callsBefore).map(([id]) => id as string);
        expect(later).toContain(ENTRY_3.soll);
        expect(later).toContain(ENTRY_3.betriebsart);
        expect(later.filter(id => earlier.includes(id))).toEqual([]);
        expect(mounted.read().soll3Object).toMatchObject({ _id: ENTRY_3.soll });
        expect(mounted.read().betriebsart1Zuordnung).toEqual(MODE_MAPPING);
    });

    it('asks again for nothing when the same data comes back as a new object (an editor move)', async () => {
        const socket = fakeSocket();
        const mounted = await mount({ ...TWO_ENTRIES }, socket);
        const callsBefore = socket.getObject.mock.calls.length;

        await mounted.rerender({ ...TWO_ENTRIES });

        expect(socket.getObject.mock.calls.length).toBe(callsBefore);
    });

    it('lets stored objects and mappings win over the reading', async () => {
        const socket = fakeSocket();
        const ownObject = { _id: ENTRY_1.soll, type: 'number', min: 5, max: 30 };
        const ownMapping = { auto: [1], manuell: [0] };

        const read = (
            await mount(
                { ...TWO_ENTRIES, soll1Object: ownObject, betriebsart1Zuordnung: ownMapping, eintragAnzahl: 1 },
                socket,
            )
        ).read();

        expect(read.soll1Object).toEqual(ownObject);
        expect(read.betriebsart1Zuordnung).toEqual(ownMapping);
        expect(read.betriebsart1Object).toMatchObject({ _id: ENTRY_1.betriebsart });
        expect(readIds(socket)).not.toContain(ENTRY_1.soll);
    });
});
