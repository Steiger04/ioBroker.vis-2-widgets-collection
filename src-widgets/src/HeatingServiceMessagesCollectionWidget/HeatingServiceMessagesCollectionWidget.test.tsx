/**
 * The Servicemeldungen at the widget seam: an instance of its class rendered from raw data with a fake
 * socket, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Objects come from the heating
 * test devices behind the socket: a device stored with its ids only reads its objects and mappings the
 * way the pick would store them, up to `eintragAnzahl` (the Lese-Naht for numbered fields). Pinned
 * here: the type's own notice without devices and without the Homematic-Zusatz, its Kartenkopf — the
 * Bezeichnung, else the type name, the Unterzeile and the count of Meldungen as second line, the
 * Meldungs-Chip —, one row per (device, cause) in its order, the device's name, „Keine Meldungen“, the
 * duty-cycle footer, and that nothing is written.
 */
import { act, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '../hooks/useContentBox';
import { formatSince } from '../lib/heating/readingFormat';
import {
    heatingTestDevices,
    NEUTRAL_DEVICE,
    NEUTRAL_MAINTENANCE_DEVICE,
    NEUTRAL_PAIR_DEVICE,
    valuesOf,
} from '../lib/testing/heatingTestDevices';
import { createTestRoot } from '../lib/testing/testRoots';
import HeatingServiceMessagesCollectionWidget from './HeatingServiceMessagesCollectionWidget';

// The host base class with what renderWidgetBody reaches (as in lib/aiRawDataRender.test).
vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string, ...args: string[]): string {
            void this.getI18nPrefix;
            return args.length ? `${key}(${args.join('|')})` : key;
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

/** Where the test devices live in these tests. */
const PREFIX = 'hz.';

/** The test devices: objects behind the socket, states as the host's values. */
const DEVICES = heatingTestDevices(PREFIX);

/** An id of the test devices, with the prefix. */
const at = (id: string): string => `${PREFIX}${id}`;

/** The neutral device, the neutral pair and the maintenance device: their reachability and battery. */
const N = {
    erreichbarkeit: at(NEUTRAL_DEVICE.binding.erreichbarkeit),
    batterie: at(NEUTRAL_DEVICE.binding.batterieSchwach),
};
/** The same place in the neutral pair device. */
const pairOf = (id: string): string => at(`${NEUTRAL_PAIR_DEVICE.id}${id.slice(NEUTRAL_DEVICE.id.length)}`);
const P = {
    erreichbarkeit: pairOf(NEUTRAL_DEVICE.binding.erreichbarkeit),
    batterie: pairOf(NEUTRAL_DEVICE.binding.batterieSchwach),
};
const M = {
    erreichbarkeit: at(NEUTRAL_MAINTENANCE_DEVICE.binding.erreichbarkeit),
    batterie: at(NEUTRAL_MAINTENANCE_DEVICE.binding.batterieSchwach),
    fehlercode: at(NEUTRAL_MAINTENANCE_DEVICE.binding.fehlercode),
};

/** Points in time the reports changed at, oldest first. */
const T0 = Date.UTC(2026, 10, 20, 7, 0);
const T1 = Date.UTC(2026, 10, 22, 7, 0);
const T2 = Date.UTC(2026, 10, 24, 7, 0);
const T3 = Date.UTC(2026, 10, 25, 7, 0);

/** The values of every test device as the host spreads them, with the given ids reporting `[val, lc]`. */
const reporting = (reports: Record<string, [unknown, number]> = {}): Record<string, unknown> => ({
    ...valuesOf(DEVICES.states),
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([id, [val, lc]]) => [
            [`${id}.val`, val],
            [`${id}.lc`, lc],
            [`${id}.q`, 0],
        ]),
    ),
});

/** The fake socket: objects from the test devices; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(DEVICES.objects[id] ?? null)),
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
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @returns The container.
 */
async function mount(data: Record<string, unknown>, values: Record<string, unknown> = {}): Promise<HTMLElement> {
    const instance = new (HeatingServiceMessagesCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    instance.state = { rxData: data, rxStyle: {}, values, editMode: false };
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

/** The Kartenkopf's chips as [text, tone]. */
const chipsOf = (container: HTMLElement): [string, string | null][] =>
    [...container.querySelectorAll('[data-heating-region="head"] [data-heating-chip]')].map(chip => [
        chip.textContent ?? '',
        chip.getAttribute('data-tone'),
    ]);

/** The rows of the list: [text, detail, tone]. */
const rowsOf = (container: HTMLElement): [string, string, string | null][] =>
    [...container.querySelectorAll('[data-heating-message-row]')].map(row => [
        row.querySelector('[data-heating-message-text]')?.textContent ?? '',
        row.querySelector('[data-heating-message-detail]')?.textContent ?? '',
        row.getAttribute('data-tone'),
    ]);

/** „Gerät · seit“ as a row names it. */
const detail = (device: string, lc: number): string =>
    `heating_meldung_geraet_seit(${device}|${formatSince(lc, Date.now(), 'en')})`;

/** Three devices as the assistant writes them: reachability ids and one name only. */
const threeDevices = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    eintragAnzahl: 3,
    bezeichnung1: 'Bath',
    erreichbarkeit1: N.erreichbarkeit,
    erreichbarkeit2: P.erreichbarkeit,
    batterieSchwach2: P.batterie,
    erreichbarkeit3: M.erreichbarkeit,
    batterieSchwach3: M.batterie,
    fehlercode3: M.fehlercode,
    ...extra,
});

/** Bath not reachable since T1, the pair's battery low since T2, the maintenance device's since T0 with error 3 since T3. */
const threeReports = (): Record<string, unknown> =>
    reporting({
        [N.erreichbarkeit]: [false, T1],
        [P.batterie]: [true, T2],
        [M.batterie]: [true, T0],
        [M.fehlercode]: [3, T3],
    });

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

        expect(headOf(container).name).toBe('heating_service_messages_collection_widget');
        expect(container.innerHTML).not.toContain('heating_notice_add_devices_or_central');
    });

    it('names its Bezeichnung with the Unterzeile as second line', async () => {
        const container = await mount({
            eintragAnzahl: 1,
            erreichbarkeit1: 'hz.device.0.UNREACH',
            bezeichnung: 'Heating',
            unterzeile: 'Whole house',
        });

        expect(headOf(container)).toEqual({ name: 'Heating', second: 'Whole house · heating_geraet_keine_meldungen' });
    });
});

describe('HeatingServiceMessagesCollectionWidget: devices read from raw data (Lese-Naht up to eintragAnzahl)', () => {
    it('lists one row per active Meldung of three devices: Störungen first, then the newest', async () => {
        const container = await mount(threeDevices(), threeReports());

        expect(rowsOf(container)).toEqual([
            ['heating_meldung_fehlercode(3)', detail('Neutral maintenance device', T3), 'störung'],
            ['heating_hinweis_keine_verbindung', detail('Bath', T1), 'störung'],
            ['heating_hinweis_batterie_schwach', detail('Neutral thermostat with mode command', T2), 'hinweis'],
            ['heating_hinweis_batterie_schwach', detail('Neutral maintenance device', T0), 'hinweis'],
        ]);
    });
});

describe('HeatingServiceMessagesCollectionWidget: the count of the Meldungen', () => {
    it('counts the rows and the devices they stand at, the chip in the tone of the worst', async () => {
        const container = await mount(threeDevices(), threeReports());

        expect(headOf(container).second).toBe('heating_meldungen_an_geraeten(4|3)');
        expect(chipsOf(container)).toEqual([['heating_meldungen(4)', 'störung']]);
    });

    it('names one Meldung at one device, and several at one device', async () => {
        const one = await mount(threeDevices(), reporting({ [P.batterie]: [true, T2] }));
        expect(headOf(one).second).toBe('heating_meldungen_an_geraet_eine');
        expect(chipsOf(one)).toEqual([['heating_meldungen_eine', 'hinweis']]);

        const two = await mount(threeDevices(), reporting({ [M.batterie]: [true, T0], [M.fehlercode]: [3, T3] }));
        expect(headOf(two).second).toBe('heating_meldungen_an_geraet(2)');
    });

    it('lists no quiet device: „Keine Meldungen“, the devices watched, no chip', async () => {
        const container = await mount(threeDevices(), reporting());

        expect(rowsOf(container)).toEqual([]);
        expect(container.querySelector('[data-heating-messages-empty]')?.textContent).toBe('heating_keine_meldungen');
        expect(headOf(container).second).toBe('heating_geraete_keine_meldungen(3)');
        expect(chipsOf(container)).toEqual([]);
    });

    it('joins the Unterzeile before the count', async () => {
        const container = await mount(threeDevices({ unterzeile: 'Central unit' }), threeReports());

        expect(headOf(container).second).toBe('Central unit · heating_meldungen_an_geraeten(4|3)');
    });
});

describe('HeatingServiceMessagesCollectionWidget: the name of a device', () => {
    it('takes the Bezeichnung, else the device object, else „Gerät n“', async () => {
        // A data point without a device object above it, mapped by hand.
        const own = 'hz.own.radiator.reachable';
        const container = await mount(
            threeDevices({
                bezeichnung1: '',
                bezeichnung3: 'Hall',
                erreichbarkeit2: own,
                erreichbarkeit2Zuordnung: { erreichbar: [true], unerreichbar: [false] },
            }),
            reporting({ [N.erreichbarkeit]: [false, T1], [own]: [false, T2], [M.fehlercode]: [3, T3] }),
        );

        expect(rowsOf(container).map(([, rowDetail]) => /\((.*)\|/.exec(rowDetail)?.[1])).toEqual([
            'Hall',
            'heating_geraet(2)',
            'Neutral thermostat',
        ]);
    });
});

describe('HeatingServiceMessagesCollectionWidget: the duty cycle of the central unit', () => {
    const central = 'hz.central.dutyCycle';
    const footerOf = (container: HTMLElement): string | null =>
        container.querySelector('[data-heating-region="footer"]')?.textContent ?? null;

    it('shows no footer while unbound', async () => {
        expect(footerOf(await mount(threeDevices(), threeReports()))).toBeNull();
    });

    it('shows the reported value with %, „–“ before it reports', async () => {
        const data = threeDevices({ dutyCycleZentrale: central });

        expect(footerOf(await mount(data, reporting({ [central]: [12, T3] })))).toBe(
            'heating_duty_cycle_zentrale_fuss(12 %)',
        );
        expect(footerOf(await mount(data, reporting()))).toBe('heating_duty_cycle_zentrale_fuss(–)');
    });
});

describe('HeatingServiceMessagesCollectionWidget: reading writes nothing', () => {
    it('writes nothing while it reads and lists', async () => {
        await mount(threeDevices({ dutyCycleZentrale: 'hz.central.dutyCycle' }), threeReports());

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('reads nothing beyond the counter', async () => {
        const fourth = 'hz.own.fourth.reachable';
        const container = await mount(threeDevices({ erreichbarkeit4: fourth, bezeichnung4: 'Cellar' }), {
            ...threeReports(),
            [`${fourth}.val`]: false,
        });

        expect(rowsOf(container)).toHaveLength(4);
        expect(socket.getObject.mock.calls.map(([id]) => id)).not.toContain(fourth);
    });
});
