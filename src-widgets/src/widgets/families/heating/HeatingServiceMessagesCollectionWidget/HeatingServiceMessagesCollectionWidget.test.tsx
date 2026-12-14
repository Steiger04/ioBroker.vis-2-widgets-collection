/**
 * The Servicemeldungen at the widget seam: an instance of its class rendered from raw data with a fake
 * socket, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/HeatingServiceMessagesCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Objects come from the heating
 * test devices behind the socket: a device stored with its ids only reads its objects and mappings the
 * way the pick would store them, up to `eintragAnzahl` (the Lese-Naht for numbered fields). Pinned
 * here: the type's own notice without devices and without the Homematic-Zusatz, its Kartenkopf — the
 * Bezeichnung, else the type name, the Unterzeile and the count of Meldungen as second line, the
 * Meldungs-Chip —, one row per (device, cause) in its order, the device's name, „Keine Meldungen“, the
 * duty-cycle footer, and that nothing is written. With the Homematic-Zusatz (the socket serves the
 * object view and the subscription of the Servicemeldungen, `testing/serviceMessageSocket`): no
 * enumeration while off, the Servicemeldungen of the Suchbereich at listed and foreign devices, one
 * row per cause, Quittieren per row and for all open ones, „Quittiert“, a new enumeration for a new
 * Suchbereich, the line for an unreachable central unit, and the panel group.
 */
import { act, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { formatSince } from '@/widgets/families/heating/shared/readingFormat';
import {
    ANLAGE_FALMOT,
    ANLAGE_WTH2,
    heatingTestDevices,
    NEUTRAL_DEVICE,
    NEUTRAL_MAINTENANCE_DEVICE,
    NEUTRAL_PAIR_DEVICE,
    valuesOf,
} from '@/testing/heatingTestDevices';
import { serviceMessageSocket, type ServiceMessageSocket } from '@/testing/serviceMessageSocket';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { createTestRoot } from '@/testing/testRoots';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import HeatingServiceMessagesCollectionWidget from './HeatingServiceMessagesCollectionWidget';

// The host base class with what renderWidgetBody reaches (as in core/widget/aiRawDataRender.test).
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

// The entry dialog's content area, measured large enough for the Gerätestatus' Voll (happy-dom lays
// nothing out).
installDialogBoxObserver({ box: () => ({ width: 600, height: 900 }) });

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

/**
 * The fake socket: objects from the test devices, their object view, the Zusatz's subscription with
 * its reports; every call is recorded. Fresh for every test.
 */
let faked: ServiceMessageSocket;
let socket: ServiceMessageSocket['socket'] & {
    getState: () => Promise<null>;
    setObject: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
    faked = serviceMessageSocket(PREFIX);
    socket = {
        ...faked.socket,
        getState: (): Promise<null> => Promise.resolve(null),
        setObject: vi.fn((): Promise<void> => Promise.resolve()),
    };
});

type WidgetInstance = {
    state: unknown;
    renderWidgetBody: (props: unknown) => ReactElement;
};

const unmounts: (() => void)[] = [];

afterEach(() => {
    unmounts.splice(0).forEach(unmount => unmount());
});

/** A mounted Servicemeldungen: its container and a render with new data. */
interface Mounted {
    container: HTMLElement;
    rerender: (data: Record<string, unknown>) => Promise<void>;
}

/**
 * Mounts the Servicemeldungen the way vis-2 renders it, inside a frame that publishes {@link BOX}.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @returns The container and a render with new data.
 */
async function mountWidget(data: Record<string, unknown>, values: Record<string, unknown> = {}): Promise<Mounted> {
    const instance = new (HeatingServiceMessagesCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const render = async (next: Record<string, unknown>): Promise<void> => {
        instance.state = { rxData: next, rxStyle: {}, values, editMode: false };
        await act(() => {
            root.render(
                <InjectedContentBoxContext.Provider value={BOX}>
                    {instance.renderWidgetBody({
                        id: 'preview-heating-service-messages',
                        widget: { data: next, style: {} },
                        style: {},
                        refService: { current: null },
                    })}
                </InjectedContentBoxContext.Provider>,
            );
            return Promise.resolve();
        });
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    };
    await render(data);
    unmounts.push(() => {
        act(() => root.unmount());
        container.remove();
    });
    return { container, rerender: render };
}

/**
 * Mounts the Servicemeldungen.
 *
 * @param data - The stored data.
 * @param values - The subscribed state values.
 * @returns The container.
 */
async function mount(data: Record<string, unknown>, values: Record<string, unknown> = {}): Promise<HTMLElement> {
    return (await mountWidget(data, values)).container;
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

// The family rule (ADR-0123 Nr. 5, Nachtrag 2026-11-30): a device's reachability takes every value
// type — no wrong-type sentence, whatever the device's data point is.
describe('HeatingServiceMessagesCollectionWidget: with a reachability of any type', () => {
    it('shows its content for an object data point', async () => {
        const html = (
            await mount({
                eintragAnzahl: 1,
                erreichbarkeit1: 'hz.device.0.UNREACH',
                erreichbarkeit1Object: { _id: 'hz.device.0.UNREACH', type: 'object' },
            })
        ).innerHTML;

        expect(html).toContain('data-heating-region="head"');
        expect(html).not.toMatch(/heating_notice_\w+_not_number/);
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

describe('HeatingServiceMessagesCollectionWidget: the Unterzeile of a device in its rows', () => {
    it('joins the Unterzeile to the name, so two devices of one room read apart', async () => {
        // The pick prefills the room as Bezeichnung and the device's name as Unterzeile (ADR-0123 Nr. 7).
        const container = await mount(
            threeDevices({ bezeichnung1: 'Office', unterzeile1: 'Wall thermostat', bezeichnung2: 'Office' }),
            reporting({ [N.erreichbarkeit]: [false, T1], [P.batterie]: [true, T2] }),
        );

        expect(rowsOf(container).map(([, rowDetail]) => rowDetail)).toEqual([
            detail('Office · Wall thermostat', T1),
            detail('Office', T2),
        ]);
        expect(
            container
                .querySelector('[data-heating-message-row][data-entry="1"] [data-heating-entry-open]')
                ?.getAttribute('aria-label'),
        ).toBe('Office · Wall thermostat · heating_hinweis_keine_verbindung');
    });
});

describe('HeatingServiceMessagesCollectionWidget: the devices without a Meldung', () => {
    /** The devices without a Meldung as listed: [name, detail, entry]. */
    const quietOf = (container: HTMLElement): [string, string, string | null][] =>
        [...container.querySelectorAll('[data-heating-quiet-device]')].map(row => [
            row.querySelector('[data-heating-quiet-name]')?.textContent ?? '',
            row.querySelector('[data-heating-quiet-detail]')?.textContent ?? '',
            row.getAttribute('data-entry'),
        ]);
    const quietData = (extra: Record<string, unknown> = {}): Record<string, unknown> =>
        threeDevices({ unterzeile1: 'Wall thermostat', geraeteOhneMeldung: true, ...extra });

    it('lists no device by default: „Keine Meldungen“ as before', async () => {
        const container = await mount(threeDevices(), reporting());

        expect(quietOf(container)).toEqual([]);
        expect(container.querySelector('[data-heating-quiet-heading]')).toBeNull();
        expect(container.querySelector('[data-heating-messages-empty]')?.textContent).toBe('heating_keine_meldungen');
    });

    it('lists the watched devices in list order under their heading instead of „Keine Meldungen“, switched on', async () => {
        const container = await mount(quietData(), reporting());

        expect(container.querySelector('[data-heating-messages-empty]')).toBeNull();
        expect(container.querySelector('[data-heating-quiet-heading]')?.textContent).toBe(
            'heating_geraete_ohne_meldung',
        );
        expect(quietOf(container)).toEqual([
            ['Bath', 'Wall thermostat', '1'],
            ['Neutral thermostat with mode command', '', '2'],
            ['Neutral maintenance device', '', '3'],
        ]);
        expect(headOf(container).second).toBe('heating_geraete_keine_meldungen(3)');
    });

    it('names each device as a button opening its Gerätestatus in the entry dialog', async () => {
        const container = await mount(quietData(), reporting());
        const surface = container.querySelector<HTMLButtonElement>(
            '[data-heating-quiet-device][data-entry="1"] [data-heating-entry-open]',
        );

        expect(surface?.tagName).toBe('BUTTON');
        expect(surface?.getAttribute('aria-label')).toBe('Bath · Wall thermostat');
        await act(async () => {
            surface?.click();
            await new Promise<void>(resolve => setTimeout(resolve, 0));
        });
        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]');
        expect(dialog?.getAttribute('aria-label')).toBe('Bath');
        expect(dialog?.querySelector('[data-heating-head-name]')?.textContent).toBe('Bath');
        expect(dialog?.querySelector('[data-heating-head-second]')?.textContent).toBe('Wall thermostat');
    });

    it('lists the devices without a Meldung below the Meldungen while one stands', async () => {
        const container = await mount(quietData(), reporting({ [P.batterie]: [true, T2] }));

        expect(rowsOf(container)).toHaveLength(1);
        expect(quietOf(container)).toEqual([
            ['Bath', 'Wall thermostat', '1'],
            ['Neutral maintenance device', '', '3'],
        ]);
        const row = container.querySelector('[data-heating-message-row]');
        const quietList = container.querySelector('[data-heating-quiet-devices]');
        expect(
            row && quietList && row.compareDocumentPosition(quietList) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(container.querySelector('[data-heating-messages-empty]')).toBeNull();
    });

    it('lists no heading while every device has a Meldung', async () => {
        const container = await mount(
            quietData(),
            reporting({ [N.erreichbarkeit]: [false, T1], [P.batterie]: [true, T2], [M.batterie]: [true, T2] }),
        );

        expect(rowsOf(container)).toHaveLength(3);
        expect(quietOf(container)).toEqual([]);
        expect(container.querySelector('[data-heating-quiet-heading]')).toBeNull();
    });

    it('is a checkbox of the widget values, off by default', () => {
        type Field = { name: string; type?: string; default?: unknown; label?: string };
        const fields =
            (
                HeatingServiceMessagesCollectionWidget.getWidgetInfo().visAttrs as { name: string; fields: Field[] }[]
            ).find(group => group.name === 'service_messages')?.fields ?? [];

        expect(fields.find(field => field.name === 'geraeteOhneMeldung')).toEqual({
            name: 'geraeteOhneMeldung',
            type: 'checkbox',
            label: 'heating_geraete_ohne_meldung_zeigen',
            default: false,
        });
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

describe('HeatingServiceMessagesCollectionWidget: Servicemeldungen der Zentrale (Homematic-Zusatz)', () => {
    const WTH2 = at(ANLAGE_WTH2.id);
    const FALMOT = at(ANLAGE_FALMOT.id);
    const zusatz = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
        servicemeldungenZentrale: true,
        suchbereich: PREFIX,
        ...extra,
    });
    /** The rows with their entry and their Quittieren state: [text, entry, acknowledge]. */
    const actionsOf = (container: HTMLElement): [string, string | null, string][] =>
        [...container.querySelectorAll('[data-heating-message-row]')].map(row => [
            row.querySelector('[data-heating-message-text]')?.textContent ?? '',
            row.getAttribute('data-entry'),
            row.querySelector('[data-heating-acknowledge]')
                ? 'quittieren'
                : row.querySelector('[data-heating-acknowledged]')
                  ? 'quittiert'
                  : '',
        ]);
    const click = async (element: Element | null | undefined): Promise<void> => {
        expect(element).toBeTruthy();
        await act(async () => {
            (element as HTMLElement).click();
            await Promise.resolve();
        });
    };

    it('reads no object and subscribes no Servicemeldung while it is off', async () => {
        await mount(threeDevices({ servicemeldungenZentrale: false, suchbereich: PREFIX }), threeReports());

        expect(socket.getObjectViewSystem).not.toHaveBeenCalled();
        expect(faked.subscribed().filter(id => id.endsWith('_ALARM'))).toEqual([]);
    });

    it('lists the Servicemeldungen of both installation devices without an entry, named from the central unit', async () => {
        const { container } = await mountWidget(zusatz(), reporting());
        await faked.report(`${WTH2}.0.UNREACH_ALARM`, 1, T1);
        await faked.report(`${FALMOT}.0.CONFIG_PENDING_ALARM`, 1, T2);

        expect(socket.getObjectViewSystem).toHaveBeenCalledWith('state', PREFIX, `${PREFIX}\u9999`);
        expect(rowsOf(container)).toEqual([
            ['heating_servicemeldung_unreach', detail('Thermostat Bad', T1), 'störung'],
            ['heating_servicemeldung_config_pending', detail('FBZ OG', T2), 'hinweis'],
        ]);
        expect(actionsOf(container).map(([, entry]) => entry)).toEqual([null, null]);
        expect(headOf(container).second).toBe('heating_meldungen_an_geraeten(2|2)');
        expect(chipsOf(container)).toEqual([['heating_meldungen(2)', 'störung']]);
    });

    it('makes a Meldung and the Servicemeldung of the same cause at a listed device one row, since the earlier', async () => {
        const unreach = `${WTH2}.0.UNREACH`;
        const { container } = await mountWidget(
            zusatz({ eintragAnzahl: 1, erreichbarkeit1: unreach }),
            reporting({ [unreach]: [true, T2] }),
        );
        await faked.report(`${unreach}_ALARM`, 1, T1);
        await faked.report(`${WTH2}.0.LOW_BAT_ALARM`, 1, T0);

        expect(rowsOf(container)).toEqual([
            ['heating_hinweis_keine_verbindung', detail('Thermostat Bad', T1), 'störung'],
            ['heating_servicemeldung_low_bat', detail('Thermostat Bad', T0), 'hinweis'],
        ]);
        expect(actionsOf(container)).toEqual([
            ['heating_hinweis_keine_verbindung', '1', 'quittieren'],
            ['heating_servicemeldung_low_bat', '1', 'quittieren'],
        ]);
        expect(headOf(container).second).toBe('heating_meldungen_an_geraet(2)');
    });

    it('opens no dialog on „Quittieren“ in the row of a listed device; a foreign device has no tap surface', async () => {
        const unreach = `${WTH2}.0.UNREACH`;
        const { container } = await mountWidget(
            zusatz({ eintragAnzahl: 1, erreichbarkeit1: unreach }),
            reporting({ [unreach]: [true, T2] }),
        );
        await faked.report(`${unreach}_ALARM`, 1, T1);
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 1, T2);
        const listed = container.querySelector('[data-heating-message-row][data-entry="1"]');
        const foreign = [...container.querySelectorAll('[data-heating-message-row]')].find(
            row => !row.hasAttribute('data-entry'),
        );

        expect(listed?.querySelector('[data-heating-entry-open]')).toBeTruthy();
        expect(foreign?.querySelector('[data-heating-entry-open]')).toBeNull();
        expect(foreign?.querySelector('button:not([data-heating-acknowledge])')).toBeNull();

        // „Quittieren“ stands in a layer above the row's tap surface, so a pointer reaches it, not the surface.
        const surfaceLevel = Number(getComputedStyle(listed!.querySelector('[data-heating-entry-open]')!).zIndex);
        const layer = listed!.querySelector('[data-heating-acknowledge]')!.parentElement!;
        expect(getComputedStyle(layer).position).toBe('relative');
        expect(Number(getComputedStyle(layer).zIndex)).toBeGreaterThan(surfaceLevel);

        await click(listed?.querySelector('[data-heating-acknowledge]'));

        expect(socket.setState.mock.calls).toEqual([[`${unreach}_ALARM`, { val: 2, ack: false }]]);
        expect(document.body.querySelector('[role="dialog"]')).toBeNull();
    });

    /** The open entry dialog (portalled into the document body). */
    const dialogOf = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');
    /** The rows of a device's Gerätebefund in the entry dialog: [text, acknowledge]. */
    const dialogRowsOf = (dialog: HTMLElement | null): [string, string][] =>
        [...(dialog?.querySelectorAll('[data-heating-messages] [data-heating-message]') ?? [])].map(message => [
            message.querySelector('[data-heating-message-text]')?.textContent ?? '',
            message.querySelector('[data-heating-acknowledge]') ? 'quittieren' : '',
        ]);
    /** The rows of entry `n` in the list: [text, acknowledge]. */
    const listRowsOf = (container: HTMLElement, n: number): [string, string][] =>
        actionsOf(container)
            .filter(([, entry]) => entry === String(n))
            .map(([text, , acknowledge]) => [text, acknowledge]);

    it("shows in a device's entry dialog the rows of the list, from the list's Suchbereich, without a second enumeration", async () => {
        const unreach = `${WTH2}.0.UNREACH`;
        // The thermostat's battery Servicemeldung lies outside the list's Suchbereich: the list does not show it.
        await faked.report(`${WTH2}.0.LOW_BAT_ALARM`, 1, T0);
        const { container } = await mountWidget(
            zusatz({
                suchbereich: `${FALMOT}.`,
                eintragAnzahl: 2,
                erreichbarkeit1: unreach,
                erreichbarkeit2: `${FALMOT}.0.UNREACH`,
            }),
            reporting({ [unreach]: [true, T2] }),
        );
        await faked.report(`${FALMOT}.0.CONFIG_PENDING_ALARM`, 1, T1);

        await click(container.querySelector('[data-heating-message-row][data-entry="1"] [data-heating-entry-open]'));

        expect(listRowsOf(container, 1)).toEqual([['heating_hinweis_keine_verbindung', '']]);
        expect(dialogRowsOf(dialogOf())).toEqual(listRowsOf(container, 1));
        expect(socket.getObjectViewSystem.mock.calls.map(([, start]) => start)).toEqual([`${FALMOT}.`, `${FALMOT}.`]);
    });

    it("names a device alike in its row, its entry dialog's label and its Kartenkopf: object name, else „Gerät n“", async () => {
        // Device 1 without a Bezeichnung below the WTH-2's device object; device 2 without a device object.
        const own = 'hz.own.radiator.reachable';
        const { container } = await mountWidget(
            zusatz({
                eintragAnzahl: 2,
                erreichbarkeit1: `${WTH2}.0.UNREACH`,
                erreichbarkeit2: own,
                erreichbarkeit2Zuordnung: { erreichbar: [true], unerreichbar: [false] },
            }),
            reporting({ [`${WTH2}.0.UNREACH`]: [true, T1], [own]: [false, T2] }),
        );
        const namesOf = async (n: number): Promise<[string | undefined, string | null, string | null]> => {
            const row = container.querySelector(`[data-heating-message-row][data-entry="${n}"]`);
            await click(row?.querySelector('[data-heating-entry-open]'));
            const dialog = dialogOf();
            const names: [string | undefined, string | null, string | null] = [
                /\((.*)\|/.exec(row?.querySelector('[data-heating-message-detail]')?.textContent ?? '')?.[1],
                dialog?.getAttribute('aria-label') ?? null,
                dialog?.querySelector('[data-heating-head-name]')?.textContent ?? null,
            ];
            await act(async () => {
                dialog?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
                await new Promise<void>(resolve => setTimeout(resolve, 400));
            });
            return names;
        };

        expect(await namesOf(1)).toEqual(['Thermostat Bad', 'Thermostat Bad', 'Thermostat Bad']);
        expect(await namesOf(2)).toEqual(['heating_geraet(2)', 'heating_geraet(2)', 'heating_geraet(2)']);
    });

    it('acknowledges from the entry dialog the Servicemeldung of its row in the list', async () => {
        const unreach = `${WTH2}.0.UNREACH`;
        const { container } = await mountWidget(
            zusatz({ eintragAnzahl: 1, erreichbarkeit1: unreach }),
            reporting({ [unreach]: [true, T2] }),
        );
        await faked.report(`${unreach}_ALARM`, 1, T1);

        await click(container.querySelector('[data-heating-message-row][data-entry="1"] [data-heating-entry-open]'));
        expect(dialogRowsOf(dialogOf())).toEqual(listRowsOf(container, 1));
        await click(dialogOf()?.querySelector('[data-heating-acknowledge]'));

        expect(socket.setState.mock.calls).toEqual([[`${unreach}_ALARM`, { val: 2, ack: false }]]);
    });

    it('writes 2 with ack false to exactly the one Servicemeldung of a row', async () => {
        const { container } = await mountWidget(zusatz(), reporting());
        await faked.report(`${WTH2}.0.UNREACH_ALARM`, 1, T1);
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 1, T2);

        await click(
            [...container.querySelectorAll('[data-heating-message-row]')]
                .find(row => row.textContent?.includes('FBZ OG'))
                ?.querySelector('[data-heating-acknowledge]'),
        );

        expect(socket.setState.mock.calls).toEqual([[`${FALMOT}.0.UNREACH_ALARM`, { val: 2, ack: false }]]);
    });

    it('acknowledges all open Servicemeldungen from the footer, none acknowledged already', async () => {
        const { container } = await mountWidget(zusatz(), reporting());
        await faked.report(`${WTH2}.0.UNREACH_ALARM`, 1, T1);
        await faked.report(`${WTH2}.0.LOW_BAT_ALARM`, 2, T2);
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 1, T3);

        await click(container.querySelector('[data-heating-region="footer"] [data-heating-acknowledge-all]'));

        expect(socket.setState.mock.calls).toEqual([
            [`${WTH2}.0.UNREACH_ALARM`, { val: 2, ack: false }],
            [`${FALMOT}.0.UNREACH_ALARM`, { val: 2, ack: false }],
        ]);
    });

    it('keeps an acknowledged row in its place, muted with „Quittiert“, and offers „Alle quittieren“ only while one is open', async () => {
        const { container } = await mountWidget(zusatz(), reporting());
        await faked.report(`${WTH2}.0.UNREACH_ALARM`, 1, T1);
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 1, T2);
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 2, T2);

        expect(actionsOf(container)).toEqual([
            ['heating_servicemeldung_unreach', null, 'quittiert'],
            ['heating_servicemeldung_unreach', null, 'quittieren'],
        ]);
        expect(container.querySelector('[data-heating-acknowledged]')?.textContent).toBe('heating_quittiert');
        expect(container.querySelector('[data-heating-acknowledge-all]')).toBeTruthy();

        await faked.report(`${WTH2}.0.UNREACH_ALARM`, 2, T1);
        expect(container.querySelector('[data-heating-acknowledge-all]')).toBeNull();
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it('enumerates anew when the Suchbereich changes', async () => {
        const { container, rerender } = await mountWidget(zusatz({ suchbereich: `${WTH2}.` }), reporting());
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 1, T2);
        expect(rowsOf(container)).toEqual([]);

        await rerender(zusatz({ suchbereich: `${FALMOT}.` }));
        await faked.report(`${FALMOT}.0.UNREACH_ALARM`, 1, T2);

        expect(socket.getObjectViewSystem).toHaveBeenCalledWith('state', `${FALMOT}.`, `${FALMOT}.\u9999`);
        expect(rowsOf(container).map(([text]) => text)).toEqual(['heating_servicemeldung_unreach']);
    });

    it('says the central unit is not reachable instead of a quiet empty list', async () => {
        socket.getObjectViewSystem.mockImplementation(() => Promise.reject(new Error('timeout')));
        const container = await mount(zusatz(), reporting());

        expect(container.querySelector('[data-heating-central-unreachable]')?.textContent).toBe(
            'heating_zentrale_nicht_erreichbar',
        );
        expect(container.querySelector('[data-heating-messages-empty]')).toBeNull();
    });
});

describe('HeatingServiceMessagesCollectionWidget: the example of its KI-Leitfaden, as the assistant writes it', () => {
    const WTH2 = at(ANLAGE_WTH2.id);
    const FALMOT = at(ANLAGE_FALMOT.id);
    /** The guide's example: the installation's WTH-2 as device 1, its FALMOT-C12 as device 2 with circuit 1. */
    const example = (): Record<string, unknown> =>
        aiGuideExampleOf(
            'heating_service_messages_collection_widget_ai_guide',
            key =>
                ({
                    erreichbarkeit1: `${WTH2}.0.UNREACH`,
                    batterieSchwach1: `${WTH2}.0.LOW_BAT`,
                    erreichbarkeit2: `${FALMOT}.0.UNREACH`,
                    konfigurationAusstehend2: `${FALMOT}.0.CONFIG_PENDING`,
                    ventil1: `${FALMOT}.1.LEVEL`,
                    ventilZustand1: `${FALMOT}.1.VALVE_STATE`,
                })[key],
        );
    /** The thermostat's battery low since T1, the distributor's configuration pending since T2, circuit 1 too tight since T3. */
    const reports = (): Record<string, unknown> =>
        reporting({
            [`${WTH2}.0.UNREACH`]: [false, T0],
            [`${WTH2}.0.LOW_BAT`]: [true, T1],
            [`${FALMOT}.0.UNREACH`]: [false, T0],
            [`${FALMOT}.0.CONFIG_PENDING`]: [true, T2],
            [`${FALMOT}.1.VALVE_STATE`]: [5, T3],
        });

    it('lists the Meldungen of both devices and the circuit’s valve state without objects and mappings', async () => {
        const container = await mount(example(), reports());

        expect(rowsOf(container)).toEqual([
            ['heating_meldung_ventil_stoerung', detail('Floor heating distributor', T3), 'störung'],
            ['heating_meldung_konfiguration', detail('Floor heating distributor', T2), 'hinweis'],
            ['heating_hinweis_batterie_schwach', detail('Bath thermostat', T1), 'hinweis'],
        ]);
        expect(headOf(container).second).toBe('heating_meldungen_an_geraeten(3|2)');
        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('acknowledges the Servicemeldung of a listed device with the Zusatz on and the Suchbereich named', async () => {
        // The test devices live under the prefix, not in an hm-rpc instance: the prompt names the range.
        const container = await mount({ ...example(), servicemeldungenZentrale: true, suchbereich: PREFIX }, reports());
        await faked.report(`${WTH2}.0.LOW_BAT_ALARM`, 1, T0);

        const row = [...container.querySelectorAll('[data-heating-message-row]')].find(
            one => one.querySelector('[data-heating-message-text]')?.textContent === 'heating_hinweis_batterie_schwach',
        );
        expect(row?.getAttribute('data-entry')).toBe('1');
        expect(row?.querySelector('[data-heating-message-detail]')?.textContent).toBe(detail('Bath thermostat', T0));
        await act(async () => {
            row!.querySelector<HTMLElement>('[data-heating-acknowledge]')!.click();
            await Promise.resolve();
        });
        expect(socket.setState.mock.calls).toEqual([[`${WTH2}.0.LOW_BAT_ALARM`, { val: 2, ack: false }]]);
    });
});

describe('HeatingServiceMessagesCollectionWidget: the panel group of the Zusatz', () => {
    type Field = {
        name: string;
        type?: string;
        default?: unknown;
        hidden?: (data: Record<string, unknown>) => boolean;
    };
    const group = (): Field[] =>
        (HeatingServiceMessagesCollectionWidget.getWidgetInfo().visAttrs as { name: string; fields: Field[] }[]).find(
            attrs => attrs.name === 'central_service_messages',
        )?.fields ?? [];

    it('holds the switch, off by default, the Suchbereich and the InfoBox', () => {
        expect(group().map(field => [field.name, field.type, field.default])).toEqual([
            ['servicemeldungenZentrale', 'checkbox', false],
            ['suchbereich', 'text', undefined],
            ['servicemeldungenZentrale:hinweis', 'custom', undefined],
        ]);
    });

    it('shows the Suchbereich only while the Zusatz is on', () => {
        const hidden = group().find(field => field.name === 'suchbereich')?.hidden;

        expect([{}, { servicemeldungenZentrale: false }, { servicemeldungenZentrale: true }].map(hidden!)).toEqual([
            true,
            true,
            false,
        ]);
    });
});
