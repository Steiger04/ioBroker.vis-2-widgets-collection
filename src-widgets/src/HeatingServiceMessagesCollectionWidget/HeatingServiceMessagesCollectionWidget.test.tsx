/**
 * The Servicemeldungen at the widget seam: an instance of its class rendered from raw data with a fake
 * socket, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Pinned here: the type's own
 * notice without devices and without the Homematic-Zusatz, and its Kartenkopf — the Bezeichnung,
 * else the type name, with the Unterzeile as second line.
 */
import { act, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '../hooks/useContentBox';
import { createTestRoot } from '../lib/testing/testRoots';
import HeatingServiceMessagesCollectionWidget from './HeatingServiceMessagesCollectionWidget';

// The host base class with what renderWidgetBody reaches (as in lib/aiRawDataRender.test).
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

/** A Content-Box that holds the Voll design size. */
const BOX: ContentBox = { width: 480, height: 520 };

/** The fake socket: no objects, no states; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn((): Promise<null> => Promise.resolve(null)),
    setState: vi.fn((): Promise<void> => Promise.resolve()),
    setObject: vi.fn((): Promise<void> => Promise.resolve()),
};

type WidgetInstance = {
    state: unknown;
    renderWidgetBody: (props: unknown) => ReactElement;
};

const unmounts: (() => void)[] = [];

afterEach(() => {
    unmounts.splice(0).forEach(unmount => unmount());
    socket.setState.mockClear();
    socket.setObject.mockClear();
});

/**
 * Mounts the Servicemeldungen the way vis-2 renders it, inside a frame that publishes {@link BOX}.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @returns The container.
 */
async function mount(data: Record<string, unknown>): Promise<HTMLElement> {
    const instance = new (HeatingServiceMessagesCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    instance.state = { rxData: data, rxStyle: {}, values: {}, editMode: false };
    await act(() => {
        root.render(
            <InjectedContentBoxContext.Provider value={BOX}>
                {instance.renderWidgetBody({
                    id: 'preview-heating-service-messages',
                    widget: { data, style: {} },
                    style: {},
                    refService: { current: null },
                })}
            </InjectedContentBoxContext.Provider>,
        );
        return Promise.resolve();
    });
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    unmounts.push(() => {
        act(() => root.unmount());
        container.remove();
    });
    return container;
}

/** The Kartenkopf's name and second line. */
const headOf = (container: HTMLElement): { name: string; second: string } => {
    const head = container.querySelector('[data-heating-region="head"]');
    return {
        name: head?.querySelector('[data-heating-head-name]')?.textContent ?? '',
        second: head?.querySelector('[data-heating-head-second]')?.textContent ?? '',
    };
};

describe('HeatingServiceMessagesCollectionWidget: without devices and without the Zusatz', () => {
    it.each([
        ['no data', {}],
        ['no entries', { eintragAnzahl: 0 }],
        ['a broken entry counter', { eintragAnzahl: 'many', erreichbarkeit1: 'hz.device.0.UNREACH' }],
        ['the Zusatz off', { servicemeldungenZentrale: false }],
    ])('shows its own notice with %s, never the frame’s OID hint', async (_case, data) => {
        const html = (await mount(data)).innerHTML;

        expect(html).toContain('heating_notice_add_devices_or_central');
        expect(html).not.toContain('collection_base_select_oid');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(html).not.toContain('data-heating-region="head"');
    });

    it('writes nothing while it shows the notice', async () => {
        await mount({});

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingServiceMessagesCollectionWidget: Kartenkopf', () => {
    it.each([
        ['a device', { eintragAnzahl: 1, erreichbarkeit1: 'hz.device.0.UNREACH' }],
        ['the Zusatz on', { servicemeldungenZentrale: true }],
    ])('names the type without a Bezeichnung, with %s', async (_case, data) => {
        const container = await mount(data);

        expect(headOf(container)).toEqual({ name: 'heating_service_messages_collection_widget', second: '' });
        expect(container.innerHTML).not.toContain('heating_notice_add_devices_or_central');
    });

    it('names its Bezeichnung with the Unterzeile as second line', async () => {
        const container = await mount({
            eintragAnzahl: 1,
            erreichbarkeit1: 'hz.device.0.UNREACH',
            bezeichnung: 'Heating',
            unterzeile: 'Whole house',
        });

        expect(headOf(container)).toEqual({ name: 'Heating', second: 'Whole house' });
    });
});
