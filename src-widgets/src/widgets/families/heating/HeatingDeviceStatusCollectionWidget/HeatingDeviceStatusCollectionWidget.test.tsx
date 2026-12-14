/**
 * The Gerätestatus at the widget seam: an instance of its class rendered from raw data with a fake
 * socket, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/HeatingDeviceStatusCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Objects come from the heating
 * test devices behind the socket: a Bedeutung stored with its id only reads its object and
 * Wertezuordnung the way the pick would store them (Lese-Naht). Pinned here: the type's own notice
 * without its main Bedeutung `erreichbarkeit`; its Kartenkopf — the Bezeichnung, else the device's
 * name, else the type name, with the Unterzeile as second line and the chip of the worst Meldung;
 * the Meldungsbox; the condition rows of the two groups, only for what is bound; and that reading
 * writes nothing.
 */
import { act, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { formatSince } from '@/widgets/families/heating/shared/readingFormat';
import { installInertResizeObserver } from '@/testing/collectionScene';
import {
    ANLAGE_FALMOT,
    ANLAGE_WTH2,
    heatingTestDevices,
    NEUTRAL_MAINTENANCE_DEVICE,
    valuesOf,
} from '@/testing/heatingTestDevices';
import { DEVICE } from '@/widgets/families/heating/shared/meaningCatalog';
import { serviceMessageSocket, type ServiceMessageSocket } from '@/testing/serviceMessageSocket';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { createTestRoot } from '@/testing/testRoots';
import HeatingDeviceStatusCollectionWidget from './HeatingDeviceStatusCollectionWidget';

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

installInertResizeObserver();

/** A Content-Box that holds the Voll design size. */
const BOX: ContentBox = { width: 440, height: 780 };

/** Where the test devices live in these tests. */
const PREFIX = 'hz.';

/** The test devices: objects behind the socket, states as the host's values. */
const DEVICES = heatingTestDevices(PREFIX);

/** The fake socket: objects from the test devices; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(DEVICES.objects[id])),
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
 * Mounts the Gerätestatus the way vis-2 renders it, inside a frame that publishes {@link BOX}.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @param withSocket - The socket of the host; the plain fake socket where left out.
 * @param box - The Content-Box; {@link BOX} where left out.
 * @returns The container.
 */
async function mount(
    data: Record<string, unknown>,
    values: Record<string, unknown> = {},
    withSocket: unknown = socket,
    box: ContentBox = BOX,
): Promise<HTMLElement> {
    const instance = new (HeatingDeviceStatusCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket: withSocket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    instance.state = { rxData: data, rxStyle: {}, values, editMode: false };
    await act(() => {
        root.render(
            <InjectedContentBoxContext.Provider value={box}>
                {instance.renderWidgetBody({
                    id: 'preview-heating-device-status',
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

describe('HeatingDeviceStatusCollectionWidget: without its device', () => {
    it.each([
        ['no data', {}],
        ['an empty reachability', { erreichbarkeit: '' }],
        ['vis-2’s nothing selected', { erreichbarkeit: 'nothing_selected' }],
    ])('shows its own notice with %s, never the frame’s OID hint', async (_case, data) => {
        const html = (await mount(data)).innerHTML;

        expect(html).toContain('heating_notice_bind_device');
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

// The family rule (ADR-0123 Nr. 5, Nachtrag 2026-11-30): the reachability takes every value type —
// it has no wrong-type sentence, a device of any type shows its content.
describe('HeatingDeviceStatusCollectionWidget: with a reachability of any type', () => {
    it.each(['string', 'number', 'object'])('shows its content for a %s data point', async type => {
        const html = (
            await mount({
                erreichbarkeit: 'hz.device.0.UNREACH',
                erreichbarkeitObject: { _id: 'hz.device.0.UNREACH', type },
            })
        ).innerHTML;

        expect(html).toContain('data-heating-region="head"');
        expect(html).not.toMatch(/heating_notice_\w+_not_number/);
        expect(html).not.toContain('heating_notice_bind_device');
    });
});

describe('HeatingDeviceStatusCollectionWidget: Kartenkopf', () => {
    it('names the type without a Bezeichnung', async () => {
        const container = await mount({ erreichbarkeit: 'hz.device.0.UNREACH' });

        expect(headOf(container)).toEqual({ name: 'heating_device_status_collection_widget', second: '' });
        expect(container.innerHTML).not.toContain('heating_notice_bind_device');
    });

    it('names its Bezeichnung with the Unterzeile as second line', async () => {
        const container = await mount({
            erreichbarkeit: 'hz.device.0.UNREACH',
            bezeichnung: 'Thermostat Bad',
            unterzeile: 'Bathroom',
        });

        expect(headOf(container)).toEqual({ name: 'Thermostat Bad', second: 'Bathroom' });
    });
});

/** A data point of the HmIP-WTH-2 of the installation extract, by `<channel>.<name>`. */
const wth2 = (name: string): string => `${PREFIX}${ANLAGE_WTH2.id}.${name}`;

/** A data point of the HmIP-FALMOT-C12 of the installation extract, by `<channel>.<name>`. */
const falmot = (name: string): string => `${PREFIX}${ANLAGE_FALMOT.id}.${name}`;

/**
 * The test devices' values with the given data points reported (`q = 0`), keyed by id: each with its
 * value, or with `[value, lc]` for its own `lc` (default 1000).
 */
const reports = (reported: Record<string, unknown>): Record<string, unknown> => {
    const values = valuesOf(DEVICES.states);
    for (const [id, report] of Object.entries(reported)) {
        const [val, lc] = Array.isArray(report) ? report : [report, 1_000];
        Object.assign(values, { [`${id}.val`]: val, [`${id}.q`]: 0, [`${id}.lc`]: lc, [`${id}.ts`]: lc });
    }
    return values;
};

/** The HmIP-WTH-2 bound with ids only, as the assistant writes it: no objects, no Wertezuordnungen. */
const WTH2_DATA: Record<string, unknown> = {
    erreichbarkeit: wth2('0.UNREACH'),
    funkGeraet: wth2('0.RSSI_DEVICE'),
    funkZentrale: wth2('0.RSSI_PEER'),
    dutyCycle: wth2('0.DUTY_CYCLE'),
    batterieSchwach: wth2('0.LOW_BAT'),
    batteriestand: wth2('0.OPERATING_VOLTAGE'),
    konfigurationAusstehend: wth2('0.CONFIG_PENDING'),
    firmware: wth2('0.UPDATE_PENDING'),
    frostschutz: wth2('1.FROST_PROTECTION'),
};

/** The WTH-2 reporting a quiet device; `RSSI_PEER` keeps the extract's substitute value. */
const WTH2_QUIET = {
    [wth2('0.UNREACH')]: false,
    [wth2('0.RSSI_DEVICE')]: -67,
    [wth2('0.DUTY_CYCLE')]: false,
    [wth2('0.LOW_BAT')]: false,
    [wth2('0.OPERATING_VOLTAGE')]: 2.8,
    [wth2('0.CONFIG_PENDING')]: false,
    [wth2('0.UPDATE_PENDING')]: false,
    [wth2('1.FROST_PROTECTION')]: false,
};

/** One condition row: its label and its value parts, each with its tone (`null` for a quiet one). */
interface Row {
    readonly key: string;
    readonly label: string;
    readonly values: readonly (readonly [string, string | null])[];
}

/** The condition rows of a group, in order; none for a group not shown. */
const rowsOf = (container: HTMLElement, group: 'funk' | 'ventil'): Row[] =>
    [...container.querySelectorAll(`[data-heating-group="${group}"] [data-heating-row]`)].map(row => ({
        key: row.getAttribute('data-heating-row') ?? '',
        label: row.querySelector('[data-heating-row-label]')?.textContent ?? '',
        values: [...row.querySelectorAll('[data-heating-row-value]')].map(
            value => [value.textContent ?? '', value.getAttribute('data-tone')] as const,
        ),
    }));

describe('HeatingDeviceStatusCollectionWidget: condition rows from raw data (HmIP-WTH-2)', () => {
    it('shows a row per bound Bedeutung, mapped through the read seam, with units and „–“ for not reported', async () => {
        const container = await mount(WTH2_DATA, reports(WTH2_QUIET));

        expect(rowsOf(container, 'funk')).toEqual([
            { key: 'erreichbarkeit', label: 'heating_erreichbarkeit', values: [['heating_neutral_erreichbar', null]] },
            { key: 'funkGeraet', label: 'heating_zeile_funk_geraet', values: [['-67 dBm', null]] },
            { key: 'funkZentrale', label: 'heating_zeile_funk_zentrale', values: [['–', null]] },
            { key: 'dutyCycle', label: 'heating_zeile_duty_cycle', values: [['heating_neutral_ok', null]] },
            { key: 'batterie', label: 'heating_messwert_batterie', values: [['2.8 V', null]] },
        ]);
        expect(rowsOf(container, 'ventil')).toEqual([
            { key: 'frostschutz', label: 'heating_frostschutz', values: [['heating_neutral_aus', null]] },
            {
                key: 'konfigurationAusstehend',
                label: 'heating_zeile_konfiguration',
                values: [['heating_neutral_ok', null]],
            },
            { key: 'firmware', label: 'heating_firmware', values: [['heating_neutral_aktuell', null]] },
        ]);
    });

    it('names the groups and leaves out the unbound rows and a group without one', async () => {
        const container = await mount(
            { erreichbarkeit: wth2('0.UNREACH'), funkGeraet: wth2('0.RSSI_DEVICE') },
            reports(WTH2_QUIET),
        );

        expect(rowsOf(container, 'funk').map(({ key }) => key)).toEqual(['erreichbarkeit', 'funkGeraet']);
        expect(container.querySelector('[data-heating-group="funk"]')?.textContent).toContain(
            'heating_gruppe_funk_energie',
        );
        expect(container.querySelector('[data-heating-group="ventil"]')).toBeNull();
    });

    it('shows the battery as one row: the low flag alone, or the level toned as a Hinweis while low', async () => {
        const flagOnly = await mount(
            { erreichbarkeit: wth2('0.UNREACH'), batterieSchwach: wth2('0.LOW_BAT') },
            reports({ ...WTH2_QUIET, [wth2('0.LOW_BAT')]: true }),
        );
        expect(rowsOf(flagOnly, 'funk').at(-1)).toEqual({
            key: 'batterie',
            label: 'heating_messwert_batterie',
            values: [['heating_neutral_schwach', 'hinweis']],
        });

        const both = await mount(WTH2_DATA, reports({ ...WTH2_QUIET, [wth2('0.LOW_BAT')]: true }));
        expect(rowsOf(both, 'funk').at(-1)?.values).toEqual([['2.8 V', 'hinweis']]);
    });

    it('has no valve part without valves', async () => {
        const container = await mount(WTH2_DATA, reports(WTH2_QUIET));

        expect(container.querySelector('[data-heating-row^="ventil"]')).toBeNull();
    });
});

/** The Kartenkopf's chip: its text and tone; none without a chip. */
const chipOf = (container: HTMLElement): [string, string | null] | null => {
    const chip = container.querySelector('[data-heating-region="head"] [data-heating-chip]');
    return chip ? [chip.textContent ?? '', chip.getAttribute('data-tone')] : null;
};

/** The Meldungen of the box: cause, tone, text and „seit“ line. */
const messagesOf = (container: HTMLElement): [string, string | null, string, string][] =>
    [...container.querySelectorAll('[data-heating-messages] [data-heating-message]')].map(message => [
        message.getAttribute('data-heating-message') ?? '',
        message.getAttribute('data-tone'),
        message.querySelector('[data-heating-message-text]')?.textContent ?? '',
        message.querySelector('[data-heating-message-since]')?.textContent ?? '',
    ]);

describe('HeatingDeviceStatusCollectionWidget: Meldungen (HmIP-WTH-2)', () => {
    /** Unreachable since 1000 and the configuration pending since 2000. */
    const failing = reports({
        ...WTH2_QUIET,
        [wth2('0.UNREACH')]: [true, 1_000],
        [wth2('0.CONFIG_PENDING')]: [true, 2_000],
    });

    it('lists the active Meldungen from the reported values, Störung before Hinweis, each with its „seit“', async () => {
        const container = await mount(WTH2_DATA, failing);

        expect(messagesOf(container)).toEqual([
            [
                'unerreichbar',
                'störung',
                'heating_hinweis_keine_verbindung',
                `heating_meldung_seit(${formatSince(1_000, Date.now(), 'en')})`,
            ],
            [
                'konfigurationAusstehend',
                'hinweis',
                'heating_meldung_konfiguration',
                `heating_meldung_seit(${formatSince(2_000, Date.now(), 'en')})`,
            ],
        ]);
    });

    it('shows the worst Meldung as the Kartenkopf’s chip in its tone', async () => {
        expect(chipOf(await mount(WTH2_DATA, failing))).toEqual(['heating_status_unerreichbar', 'störung']);
        expect(chipOf(await mount(WTH2_DATA, reports({ ...WTH2_QUIET, [wth2('0.DUTY_CYCLE')]: true })))).toEqual([
            'heating_kurz_duty_cycle',
            'hinweis',
        ]);
    });

    it('tones the rows that make a Meldung, and draws the rows dimmed while unreachable', async () => {
        const container = await mount(WTH2_DATA, failing);

        expect(rowsOf(container, 'funk')[0].values).toEqual([['heating_neutral_unerreichbar', 'störung']]);
        expect(rowsOf(container, 'ventil')[1].values).toEqual([['heating_neutral_ausstehend', 'hinweis']]);
        expect(container.querySelector('[data-heating-dimmed] [data-heating-group="funk"]')).not.toBeNull();
        expect(container.querySelector('[data-heating-region="head"] [data-heating-dimmed]')).toBeNull();
    });

    it('shows no chip and a quiet box without a Meldung, also for values not reported yet', async () => {
        for (const values of [reports(WTH2_QUIET), valuesOf(DEVICES.states)]) {
            const container = await mount(WTH2_DATA, values);

            expect(chipOf(container)).toBeNull();
            expect(messagesOf(container)).toEqual([]);
            expect(container.querySelector('[data-heating-messages-quiet]')?.textContent).toBe(
                'heating_alles_in_ordnung',
            );
            expect(container.querySelector('[data-heating-dimmed]')).toBeNull();
        }
    });

    it('marks no value with a dot or a state border', async () => {
        const html = (await mount(WTH2_DATA, failing)).innerHTML;

        expect(html).not.toContain('data-heating-dot');
        expect(html).not.toContain('border-left');
    });
});

describe('HeatingDeviceStatusCollectionWidget: the device’s name', () => {
    it('names the device above the main Bedeutung without a Bezeichnung, not its channel', async () => {
        expect(headOf(await mount(WTH2_DATA, reports(WTH2_QUIET))).name).toBe('Thermostat Bad');
        expect(headOf(await mount({ erreichbarkeit: falmot('0.UNREACH') }, reports({}))).name).toBe('FBZ OG');
    });

    it('keeps its Bezeichnung before the device’s name', async () => {
        const container = await mount({ ...WTH2_DATA, bezeichnung: 'Bad' }, reports(WTH2_QUIET));

        expect(headOf(container).name).toBe('Bad');
    });
});

describe('HeatingDeviceStatusCollectionWidget: valves (HmIP-FALMOT-C12)', () => {
    /** „FBZ OG“ with its twelve circuits and their VALVE_STATE, bound with ids only. */
    const FALMOT_DATA: Record<string, unknown> = {
        erreichbarkeit: falmot('0.UNREACH'),
        ventilAnzahl: 12,
        ...Object.fromEntries(
            Array.from({ length: 12 }, (_, i) => [
                [`ventil${i + 1}`, falmot(`${i + 1}.LEVEL`)],
                [`ventilZustand${i + 1}`, falmot(`${i + 1}.VALVE_STATE`)],
            ]).flat(),
        ),
    };
    /** Every circuit adjusted (4), circuit 3 too tight (5) since 3000. */
    const values = reports({
        ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [falmot(`${i + 1}.VALVE_STATE`), 4])),
        [falmot('3.VALVE_STATE')]: [5, 3_000],
    });

    it('shows a row per circuit with its level and Ventilzustand, the faulty one toned as a Störung', async () => {
        const container = await mount(FALMOT_DATA, values);
        const valveRows = rowsOf(container, 'ventil').filter(({ key }) => key.startsWith('ventil'));

        expect(valveRows).toHaveLength(12);
        expect(valveRows[0]).toEqual({
            key: 'ventil1',
            label: 'heating_zeile_ventil(1)',
            values: [
                ['31 %', null],
                ['heating_neutral_justiert', null],
            ],
        });
        expect(valveRows[2].values[1]).toEqual(['heating_neutral_stoerung', 'störung']);
    });

    it('reports the faulty circuit as a Störung in the box and the chip', async () => {
        const container = await mount(FALMOT_DATA, values);

        expect(messagesOf(container)).toEqual([
            [
                'ventilStoerung',
                'störung',
                'heating_meldung_ventil_stoerung',
                `heating_meldung_seit(${formatSince(3_000, Date.now(), 'en')})`,
            ],
        ]);
        expect(chipOf(container)).toEqual(['heating_kurz_ventil_stoerung', 'störung']);
    });

    it('shows a valve without its Ventilzustand with its level alone', async () => {
        const container = await mount({ ...FALMOT_DATA, ventilZustand1: '' }, values);

        expect(rowsOf(container, 'ventil')[0].values).toEqual([['31 %', null]]);
    });
});

describe('HeatingDeviceStatusCollectionWidget: the neutral maintenance device (role path)', () => {
    /** A state of the neutral maintenance device by the Bedeutung it binds. */
    const neutral = (key: keyof typeof NEUTRAL_MAINTENANCE_DEVICE.binding): string =>
        `${PREFIX}${NEUTRAL_MAINTENANCE_DEVICE.binding[key]}`;
    /**
     * Its ids, and the two Wertezuordnungen no table can know — set in the panel, since the device
     * carries no hint-table name: the configuration's flag and the valve state's value list.
     */
    const NEUTRAL_DATA: Record<string, unknown> = {
        erreichbarkeit: neutral('erreichbarkeit'),
        funkGeraet: neutral('funkGeraet'),
        funkZentrale: neutral('funkZentrale'),
        dutyCycle: neutral('dutyCycle'),
        batterieSchwach: neutral('batterieSchwach'),
        batteriestand: neutral('batteriestand'),
        konfigurationAusstehend: neutral('konfigurationAusstehend'),
        konfigurationAusstehendZuordnung: { ausstehend: [true], ok: [false] },
        fehlercode: neutral('fehlercode'),
        ventilAnzahl: 1,
        ventil1: neutral('ventil1'),
        ventilZustand1: neutral('ventilZustand1'),
        ventilZustand1Zuordnung: { justiert: [0], adaption: [1], stoerung: [2] },
    };

    it('reads its roles, the Fehlercode’s preset and the stored mappings, and shows an unmapped value raw', async () => {
        const container = await mount(NEUTRAL_DATA, valuesOf(DEVICES.states));

        expect(headOf(container).name).toBe('Neutral maintenance device');
        expect(rowsOf(container, 'funk').map(({ key, values }) => [key, values])).toEqual([
            ['erreichbarkeit', [['heating_neutral_erreichbar', null]]],
            ['funkGeraet', [['-67 dBm', null]]],
            ['funkZentrale', [['-72 dBm', null]]],
            // The device's duty-cycle flag carries a generic role: without a mapping it shows as reported.
            ['dutyCycle', [['false', null]]],
            ['batterie', [['75 %', null]]],
        ]);
        expect(rowsOf(container, 'ventil').map(({ key, values }) => [key, values])).toEqual([
            [
                'ventil1',
                [
                    ['40 %', null],
                    ['heating_neutral_stoerung', 'störung'],
                ],
            ],
            ['konfigurationAusstehend', [['heating_neutral_ausstehend', 'hinweis']]],
            ['fehlercode', [['heating_neutral_keiner', null]]],
        ]);
        expect(messagesOf(container).map(([cause, tone]) => [cause, tone])).toEqual([
            ['ventilStoerung', 'störung'],
            ['konfigurationAusstehend', 'hinweis'],
        ]);
    });

    it('writes nothing while it reads and renders', async () => {
        await mount(NEUTRAL_DATA, valuesOf(DEVICES.states));
        await mount(WTH2_DATA, reports({ ...WTH2_QUIET, [wth2('0.UNREACH')]: true }));

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingDeviceStatusCollectionWidget: its panel', () => {
    /** The binding group's fields. */
    const bindingFields = (): { name: string; type?: string }[] =>
        (
            HeatingDeviceStatusCollectionWidget.getWidgetInfo().visAttrs.find(group => group.name === 'binding')
                ?.fields ?? []
        ).map(field => field as { name: string; type?: string });

    it('binds the device subset by its reachability first, then Bezeichnung, Unterzeile and the other Bedeutungen', () => {
        const ids = bindingFields().filter(({ type }) => type === 'id');

        expect(ids[0].name).toBe('erreichbarkeit');
        expect(ids.map(({ name }) => name).filter(name => !name.startsWith('ventil'))).toEqual(DEVICE.meanings);
        expect(bindingFields().map(({ name }) => name)).toEqual(
            expect.arrayContaining(['bezeichnung', 'unterzeile', 'ventilAnzahl', 'ventil', 'ventilZustand']),
        );
    });
});

describe('HeatingDeviceStatusCollectionWidget: Servicemeldungen der Zentrale (Zusatz)', () => {
    /** When the Servicemeldungen occurred in these tests (their `lc`). */
    const T1 = 1_000;
    const T2 = 5_000;

    /** A fresh fake socket with the object view, the Zusatz's subscription and its reports. */
    let faked: ServiceMessageSocket;
    let zentrale: ServiceMessageSocket['socket'] & { getState: () => Promise<null>; setObject: () => Promise<void> };

    beforeEach(() => {
        faked = serviceMessageSocket(PREFIX);
        zentrale = {
            ...faked.socket,
            getState: (): Promise<null> => Promise.resolve(null),
            setObject: (): Promise<void> => Promise.resolve(),
        };
    });

    /** The Meldungsbox's rows with what they end in: „Quittieren“, „Quittiert“ or nothing. */
    const rowsOfBox = (container: HTMLElement): [string, string | null, string, string, string][] =>
        [...container.querySelectorAll('[data-heating-messages] [data-heating-message]')].map(message => [
            message.getAttribute('data-heating-message') ?? '',
            message.getAttribute('data-tone'),
            message.querySelector('[data-heating-message-text]')?.textContent ?? '',
            message.querySelector('[data-heating-message-since]')?.textContent ?? '',
            message.querySelector('[data-heating-acknowledge]')
                ? 'quittieren'
                : message.querySelector('[data-heating-acknowledged]')
                  ? `quittiert${message.hasAttribute('data-acknowledged') ? ' (muted)' : ''}`
                  : '',
        ]);

    const since = (lc: number): string => `heating_meldung_seit(${formatSince(lc, Date.now(), 'en')})`;

    it('reads no object and subscribes no Servicemeldung while it is off', async () => {
        const container = await mount(WTH2_DATA, reports({ ...WTH2_QUIET, [wth2('0.UNREACH')]: [true, T1] }), zentrale);

        expect(zentrale.getObjectViewSystem).not.toHaveBeenCalled();
        expect(faked.subscribed().filter(id => id.endsWith('_ALARM'))).toEqual([]);
        expect(rowsOfBox(container)).toEqual([
            ['unerreichbar', 'störung', 'heating_hinweis_keine_verbindung', since(T1), ''],
        ]);
    });

    /** Clicks an element of the container. */
    const click = async (element: Element | null): Promise<void> => {
        expect(element).toBeTruthy();
        await act(async () => {
            (element as HTMLElement).click();
            await Promise.resolve();
        });
    };

    it('makes „Nicht erreichbar“ and its Servicemeldung one row with „Quittieren“, which writes 2 unacknowledged', async () => {
        const container = await mount(
            { ...WTH2_DATA, servicemeldungenZentrale: true },
            reports({ ...WTH2_QUIET, [wth2('0.UNREACH')]: [true, T2] }),
            zentrale,
        );
        await faked.report(wth2('0.UNREACH_ALARM'), 1, T1);

        expect(rowsOfBox(container)).toEqual([
            ['unerreichbar', 'störung', 'heating_hinweis_keine_verbindung', since(T1), 'quittieren'],
        ]);

        await click(container.querySelector('[data-heating-acknowledge]'));
        expect(zentrale.setState).toHaveBeenCalledTimes(1);
        expect(zentrale.setState).toHaveBeenCalledWith(wth2('0.UNREACH_ALARM'), { val: 2, ack: false });
        // Reported, not claimed: nothing changes until the central unit reports 2.
        expect(rowsOfBox(container)[0][4]).toBe('quittieren');

        await faked.report(wth2('0.UNREACH_ALARM'), 2, T1);
        expect(rowsOfBox(container)).toEqual([
            ['unerreichbar', 'störung', 'heating_hinweis_keine_verbindung', since(T1), 'quittiert (muted)'],
        ]);
        // The cause holds: the chip still counts it.
        expect(chipOf(container)).toEqual(['heating_status_unerreichbar', 'störung']);
    });

    it('gives a Servicemeldung without a bound Bedeutung a row of its own with its translated text', async () => {
        const { konfigurationAusstehend: _unbound, ...data } = WTH2_DATA;
        // Wider than the design: the chip says the translation key, longer than its text.
        const container = await mount({ ...data, servicemeldungenZentrale: true }, reports(WTH2_QUIET), zentrale, {
            width: 640,
            height: 780,
        });
        await faked.report(wth2('0.CONFIG_PENDING_ALARM'), 1, T2);

        expect(rowsOfBox(container)).toEqual([
            [
                `zentrale:${wth2('0.CONFIG_PENDING_ALARM')}`,
                'hinweis',
                'heating_servicemeldung_config_pending',
                since(T2),
                'quittieren',
            ],
        ]);
        expect(chipOf(container)).toEqual(['heating_servicemeldung_config_pending', 'hinweis']);
    });

    it('looks at its own device only and shows only its _ALARM states', async () => {
        const container = await mount({ ...WTH2_DATA, servicemeldungenZentrale: true }, reports(WTH2_QUIET), zentrale);
        await faked.report(falmot('0.UNREACH_ALARM'), 1, T1);
        await faked.report(falmot('0.CONFIG_PENDING_ALARM'), 1, T1);

        expect(zentrale.getObjectViewSystem).toHaveBeenCalledWith('state', wth2(''), `${wth2('')}\u9999`);
        expect(faked.subscribed().filter(id => id.endsWith('_ALARM'))).toEqual([
            wth2('0.CONFIG_PENDING_ALARM'),
            wth2('0.LOW_BAT_ALARM'),
            wth2('0.UNREACH_ALARM'),
            wth2('0.UPDATE_PENDING_ALARM'),
        ]);
        expect(rowsOfBox(container)).toEqual([]);
        expect(container.querySelector('[data-heating-messages-quiet]')).not.toBeNull();
    });

    it('finds a Servicemeldung of a bound data point other than the main one, matched over all its bound ids', async () => {
        // A gateway device whose battery sits in a device of its own below it: the Servicemeldung's
        // device is that inner device, under which only the bound battery lies, not the reachability.
        const object = (id: string, type: ioBroker.ObjectType, common: Record<string, unknown>): ioBroker.Object =>
            ({ _id: id, type, common: { name: id.slice(id.lastIndexOf('.') + 1), ...common }, native: {} }) as never;
        const gateway = 'hz.gw';
        const inner = `${gateway}.sub`;
        const extra = Object.fromEntries(
            [
                object(gateway, 'device', { name: 'Gateway' }),
                object(`${gateway}.0`, 'channel', {}),
                object(`${gateway}.0.UNREACH`, 'state', { type: 'boolean', role: 'indicator.unreach' }),
                object(inner, 'device', { name: 'Inner' }),
                object(`${inner}.0`, 'channel', {}),
                object(`${inner}.0.LOW_BAT`, 'state', { type: 'boolean', role: 'indicator.lowbat' }),
                object(`${inner}.0.LOW_BAT_ALARM`, 'state', {
                    type: 'number',
                    states: { 0: 'NO ALARM', 1: 'ALARM', 2: 'ACKNOWLEDGED' },
                }),
            ].map(one => [one._id, one]),
        );
        const nested = serviceMessageSocket(PREFIX, extra);
        const withNested = {
            ...nested.socket,
            getState: (): Promise<null> => Promise.resolve(null),
            setObject: (): Promise<void> => Promise.resolve(),
        };
        const container = await mount(
            {
                erreichbarkeit: `${gateway}.0.UNREACH`,
                erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
                batterieSchwach: `${inner}.0.LOW_BAT`,
                servicemeldungenZentrale: true,
            },
            reports({ [`${gateway}.0.UNREACH`]: false, [`${inner}.0.LOW_BAT`]: false }),
            withNested,
        );
        await nested.report(`${inner}.0.LOW_BAT_ALARM`, 1, T1);

        expect(rowsOfBox(container)).toEqual([
            ['batterieSchwach', 'hinweis', 'heating_servicemeldung_low_bat', since(T1), 'quittieren'],
        ]);
    });

    it('reads nothing for the Zusatz while its device is unbound', async () => {
        await mount({ servicemeldungenZentrale: true }, {}, zentrale);

        expect(zentrale.getObjectViewSystem).not.toHaveBeenCalled();
        expect(zentrale.setState).not.toHaveBeenCalled();
    });

    it('says the central unit is not reachable instead of a quiet „Alles in Ordnung“', async () => {
        zentrale.getObjectViewSystem.mockImplementation(() => Promise.reject(new Error('timeout')));
        const container = await mount({ ...WTH2_DATA, servicemeldungenZentrale: true }, reports(WTH2_QUIET), zentrale);

        expect(container.querySelector('[data-heating-central-unreachable]')?.textContent).toBe(
            'heating_zentrale_nicht_erreichbar',
        );
        expect(container.querySelector('[data-heating-messages-quiet]')).toBeNull();
    });
});

describe('HeatingDeviceStatusCollectionWidget: the example of its KI-Leitfaden, as the assistant writes it', () => {
    /** The guide's example over the installation's HmIP-FALMOT-C12: no objects, no mappings. */
    const example = (): Record<string, unknown> =>
        aiGuideExampleOf(
            'heating_device_status_collection_widget_ai_guide',
            key =>
                ({
                    erreichbarkeit: falmot('0.UNREACH'),
                    funkGeraet: falmot('0.RSSI_DEVICE'),
                    konfigurationAusstehend: falmot('0.CONFIG_PENDING'),
                    ventil1: falmot('1.LEVEL'),
                    ventilZustand1: falmot('1.VALVE_STATE'),
                })[key],
        );
    /** Circuit 1 too tight (5) since 3000, the configuration pending since 2000. */
    const values = (): Record<string, unknown> =>
        reports({
            [falmot('0.UNREACH')]: false,
            [falmot('0.CONFIG_PENDING')]: [true, 2_000],
            [falmot('1.VALVE_STATE')]: [5, 3_000],
        });

    it('reads the device and its valve state without objects and mappings, and writes nothing', async () => {
        const container = await mount(example(), values());

        expect(headOf(container).name).toBe('Floor heating distributor');
        expect(messagesOf(container).map(([cause, tone]) => [cause, tone])).toEqual([
            ['ventilStoerung', 'störung'],
            ['konfigurationAusstehend', 'hinweis'],
        ]);
        expect(rowsOf(container, 'ventil')[0].values[1]).toEqual(['heating_neutral_stoerung', 'störung']);
        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('acknowledges a Servicemeldung of its device with the Zusatz switched on, as the guide says to set it', async () => {
        const faked = serviceMessageSocket(PREFIX);
        const zentrale = {
            ...faked.socket,
            getState: (): Promise<null> => Promise.resolve(null),
            setObject: (): Promise<void> => Promise.resolve(),
        };
        const container = await mount({ ...example(), servicemeldungenZentrale: true }, values(), zentrale);
        await faked.report(falmot('0.CONFIG_PENDING_ALARM'), 1, 1_000);

        const acknowledge = container.querySelector<HTMLElement>(
            '[data-heating-message="konfigurationAusstehend"] [data-heating-acknowledge]',
        );
        expect(acknowledge).not.toBeNull();
        await act(async () => {
            acknowledge!.click();
            await Promise.resolve();
        });
        expect(zentrale.setState.mock.calls).toEqual([[falmot('0.CONFIG_PENDING_ALARM'), { val: 2, ack: false }]]);
    });
});

describe('HeatingDeviceStatusCollectionWidget: the panel group of the Zusatz', () => {
    type Field = {
        name: string;
        type?: string;
        default?: unknown;
        hidden?: (data: Record<string, unknown>) => boolean;
    };
    const group = (): Field[] =>
        (HeatingDeviceStatusCollectionWidget.getWidgetInfo().visAttrs as { name: string; fields: Field[] }[]).find(
            attrs => attrs.name === 'central_service_messages',
        )?.fields ?? [];

    it('holds the switch, off by default, and the InfoBoxes — no Suchbereich: its device is its binding', () => {
        expect(group().map(field => [field.name, field.type, field.default])).toEqual([
            ['servicemeldungenZentrale', 'checkbox', false],
            ['servicemeldungenZentrale:hinweis', 'custom', undefined],
            ['servicemeldungenZentrale:ohneGeraet', 'custom', undefined],
        ]);
    });

    it('says the Zusatz needs the device only while it is on and the reachability is unbound', () => {
        const hidden = group().find(field => field.name === 'servicemeldungenZentrale:ohneGeraet')?.hidden;

        expect(
            [
                {},
                { servicemeldungenZentrale: true },
                { servicemeldungenZentrale: true, erreichbarkeit: 'nothing_selected' },
                { servicemeldungenZentrale: true, erreichbarkeit: wth2('0.UNREACH') },
                { servicemeldungenZentrale: false },
            ].map(hidden!),
        ).toEqual([true, false, false, true, true]);
    });
});
