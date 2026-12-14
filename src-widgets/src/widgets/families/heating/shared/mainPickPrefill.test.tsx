/**
 * Prefill on the pick of the main Bedeutung (ADR-0119 „Prefill on pick only“ with its addenda on
 * ambiguity, Bezeichnung and Unterzeile; ADR-0123 Nr. 7).
 *
 * @module widgets/families/heating/shared/mainPickPrefill.test
 * @remarks
 * Editor seam: the `soll` field's `onChange` over a fake object database built from the heating
 * test devices, observed through what it hands to vis-2's `changeData` (as the Light2 channel
 * detection is tested). The candidates of an ambiguous Bedeutung are observed in the attribute
 * panel through the vis-2 custom-field API (`Vis2GroupBody`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
    // An own host class: `t` marks a translated text, `getLanguage` picks the text of a name.
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static t(key: string, ...args: string[]): string {
            return [`t:${key}`, ...args].join('|');
        }

        static getLanguage(): string {
            return 'de';
        }
    };
});

import type React from 'react';

import type { Connection } from '@iobroker/gui-components';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    RxWidgetInfoFieldChangeHandler,
    WidgetData,
} from '@iobroker/types-vis-2';

import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '@/testing/vis2GroupBody';
import {
    AMBIGUOUS_DEVICE,
    ANLAGE_FALMOT,
    ANLAGE_WTH2,
    HEATING_TEST_PREFIX,
    heatingTestDevices,
    NEUTRAL_DEVICE,
    NEUTRAL_PAIR_DEVICE,
} from '@/testing/heatingTestDevices';
import { mergeStateRowPatch } from '@/core/state/stateRows';
import { heatingBindingFields } from './bindingFields';
import { mainPickPatchAsync } from './mainPickPrefill';
import { BOOST_HOLIDAY, DEVICE, headerKeys, meaningKeys, ROOM_THERMOSTAT } from './meaningCatalog';

import type { MeaningSubset } from './meaningCatalog';
import { openCandidatesOf, resetOpenCandidates } from './prefillCandidates';

/** The absolute id of a test-device object. */
const at = (relative: string): string => `${HEATING_TEST_PREFIX}${relative}`;

/**
 * A fake object database: `getObject` answers from `objects`, `getObjectView` returns the objects
 * of the asked type whose id lies in the asked range — as the socket's object view does.
 */
const socketOver = (objects: Record<string, ioBroker.Object>): Connection =>
    ({
        getObject: (id: string): Promise<unknown> => Promise.resolve(objects[id]),
        getObjectView: (start: string, end: string, type: string): Promise<unknown> =>
            Promise.resolve(
                Object.fromEntries(
                    Object.entries(objects).filter(([id, object]) => object.type === type && id >= start && id <= end),
                ),
            ),
    }) as unknown as Connection;

type ChangeField = RxWidgetInfoAttributesField & { onChange: RxWidgetInfoFieldChangeHandler };

/** The Raumthermostat's id field of the main Bedeutung (or of entry `entry`). */
const mainField = (entry?: number): ChangeField => {
    const name = `soll${entry ?? ''}`;
    const found = heatingBindingFields(ROOM_THERMOSTAT, entry).find(one => one.name === name);
    if (!found) {
        throw new Error(`no field ${name}`);
    }
    return found as ChangeField;
};

/** Picks `id` as the main Bedeutung and returns the data the handler last hands to vis-2. */
async function pickMain(
    id: string,
    data: WidgetData = {},
    objects: Record<string, ioBroker.Object> = heatingTestDevices().objects,
    entry?: number,
): Promise<WidgetData> {
    let emitted: WidgetData | undefined;
    const field = mainField(entry);
    await field.onChange(
        field,
        { ...data, [`soll${entry ?? ''}`]: id },
        newData => {
            emitted = structuredClone(newData);
        },
        socketOver(objects),
    );
    vi.runAllTimers();
    if (!emitted) {
        throw new Error('the main pick did not reach changeData');
    }
    return emitted;
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('main pick on the neutral device — the role path, no hint-table entry', () => {
    it('binds every Bedeutung that has a role, each with its object', async () => {
        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll));

        for (const field of [
            'ist',
            'luftfeuchte',
            'betriebsart',
            'boost',
            'fenster',
            'erreichbarkeit',
            'batterieSchwach',
            'batteriestand',
        ]) {
            expect(picked[field], field).toBe(at(NEUTRAL_DEVICE.binding[field]));
            expect((picked[`${field}Object`] as { _id?: string } | undefined)?._id, field).toBe(
                at(NEUTRAL_DEVICE.binding[field]),
            );
        }
    });

    it('fills the mapping of every bound Bedeutung with fixed values', async () => {
        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll));

        expect(picked.betriebsartZuordnung).toEqual({ auto: [0], manuell: [1], urlaub: [2] });
        expect(picked.boostZuordnung).toEqual({ an: [true], aus: [false] });
        expect(picked.fensterZuordnung).toEqual({ zu: [0], offen: [2, 1] });
        expect(picked.erreichbarkeitZuordnung).toEqual({ erreichbar: [true], unerreichbar: [false] });
        expect(picked.batterieSchwachZuordnung).toEqual({ schwach: [true], ok: [false] });
    });

    it('leaves the baits empty (value.timer, text) and binds no valve', async () => {
        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll));

        expect(picked.boostRestzeit).toBeUndefined();
        expect(picked.urlaubEnde).toBeUndefined();
        expect(Object.values(picked)).not.toContain(at(NEUTRAL_DEVICE.binding.ventil));
        expect(Object.keys(picked).filter(key => key.startsWith('ventil'))).toEqual([]);
    });
});

describe('main pick on the installation extract — role path and hint table', () => {
    const WTH2 = at(ANLAGE_WTH2.id);
    const FALMOT = at(ANLAGE_FALMOT.id);

    it('fills from both channels of the HmIP-WTH-2 with every mapping', async () => {
        const picked = await pickMain(`${WTH2}.1.SET_POINT_TEMPERATURE`);

        const bound = Object.fromEntries(
            ROOM_THERMOSTAT.meanings.filter(field => field !== 'soll').map(field => [field, picked[field]]),
        );
        expect(bound).toEqual({
            ist: `${WTH2}.1.ACTUAL_TEMPERATURE`,
            luftfeuchte: `${WTH2}.1.HUMIDITY`,
            betriebsart: `${WTH2}.1.SET_POINT_MODE`,
            betriebsartSetzen: `${WTH2}.1.CONTROL_MODE`,
            boost: `${WTH2}.1.BOOST_MODE`,
            boostBeenden: undefined,
            boostRestzeit: `${WTH2}.1.BOOST_TIME`,
            urlaub: `${WTH2}.1.PARTY_MODE`,
            urlaubEnde: `${WTH2}.1.PARTY_TIME_END`,
            fenster: `${WTH2}.1.WINDOW_STATE`,
            batterieSchwach: `${WTH2}.0.LOW_BAT`,
            batteriestand: `${WTH2}.0.OPERATING_VOLTAGE`,
            erreichbarkeit: `${WTH2}.0.UNREACH`,
        });
        expect(picked.betriebsartZuordnung).toEqual({ auto: [0], manuell: [1], urlaub: [2] });
        expect(picked.betriebsartSetzenZuordnung).toEqual({ auto: [0], manuell: [1] });
        expect(picked.boostRestzeitZuordnung).toEqual({ einheit: 'min' });
        expect(picked.urlaubZuordnung).toEqual({ an: [true], aus: [false] });
        expect(picked.urlaubEndeZuordnung).toEqual({ zeitformat: 'YYYY_MM_DD HH:mm' });
        expect(picked.boostZuordnung).toEqual({ an: [true], aus: [false] });
        expect(picked.fensterZuordnung).toEqual({ zu: [0], offen: [1] });
        expect(picked.erreichbarkeitZuordnung).toEqual({ erreichbar: [false], unerreichbar: [true] });
        expect(picked.batterieSchwachZuordnung).toEqual({ schwach: [true], ok: [false] });
    });

    it('binds no valve of the HmIP-FALMOT and takes the supply voltage of a device without battery flag for no battery', async () => {
        const picked = await pickMain(`${FALMOT}.1.LEVEL`);

        expect(picked.erreichbarkeit).toBe(`${FALMOT}.0.UNREACH`);
        expect(picked.batteriestand).toBeUndefined();
        const bound = ROOM_THERMOSTAT.meanings.filter(field => field !== 'soll' && picked[field] !== undefined);
        expect(bound).toEqual(['erreichbarkeit']);
        expect(Object.keys(picked).filter(key => key.startsWith('ventil'))).toEqual([]);
    });
});

describe('main pick — set fields stay', () => {
    it('keeps set fields and set mappings unchanged', async () => {
        const own = {
            ist: 'other.0.temperature',
            fensterZuordnung: { zu: [2], offen: [0] },
            boost: 'nothing_selected',
        };

        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll), own);

        expect(picked.ist).toBe('other.0.temperature');
        expect(picked.istObject).toBeUndefined();
        expect(picked.fenster).toBe(at(NEUTRAL_DEVICE.binding.fenster));
        expect(picked.fensterZuordnung).toEqual({ zu: [2], offen: [0] });
        // `nothing_selected` is vis-2's empty id field: it is filled.
        expect(picked.boost).toBe(at(NEUTRAL_DEVICE.binding.boost));
    });

    it('prefills nothing on an emptied or unusable main pick', async () => {
        const emptied = await pickMain('');
        const unusable = await pickMain(at(NEUTRAL_DEVICE.binding.boost));

        expect(Object.keys(emptied)).toEqual(['soll']);
        expect(Object.keys(unusable)).toEqual(['soll']);
    });

    it('prefills nothing on the pick of another Bedeutung', async () => {
        const field = heatingBindingFields(ROOM_THERMOSTAT).find(one => one.name === 'ist') as ChangeField;
        let emitted: WidgetData | undefined;

        await field.onChange(
            field,
            { ist: at(NEUTRAL_DEVICE.binding.ist) },
            newData => {
                emitted = newData;
            },
            socketOver(heatingTestDevices().objects),
        );
        vi.runAllTimers();

        expect(Object.keys(emitted ?? {}).sort()).toEqual(['ist', 'istObject']);
    });
});

describe('main pick of a list entry (ADR-0121 seam)', () => {
    it('fills the numbered keys of the entry', async () => {
        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll), {}, undefined, 3);

        expect(picked.ist3).toBe(at(NEUTRAL_DEVICE.binding.ist));
        expect((picked.ist3Object as { _id?: string })._id).toBe(at(NEUTRAL_DEVICE.binding.ist));
        expect(picked.fenster3Zuordnung).toEqual({ zu: [0], offen: [2, 1] });
        expect(picked.ist).toBeUndefined();
    });
});

type PanelProps = { data: WidgetData };

/** The attribute panel's binding fields of the Raumthermostat over one widget's stored data. */
function Panel({ data }: PanelProps): React.JSX.Element {
    const props = {
        context: { theme: vis2HostTheme, socket: {}, views: { v: { widgets: { w1: { data } } } } },
        selectedView: 'v',
        selectedWidgets: ['w1'],
        selectedWidget: 'w1',
        Editor: () => null,
    } as unknown as RxWidgetInfoCustomComponentProperties;
    // The Wertezuordnung rows are covered elsewhere; this panel shows the prefill's own rows.
    const fields = heatingBindingFields(ROOM_THERMOSTAT).filter(field => !field.name?.startsWith('zuordnung:'));
    return (
        <Vis2GroupBody
            fields={fields as Vis2PanelField[]}
            data={data}
            stored={[data]}
            onDataChange={() => undefined}
            props={props}
        />
    );
}

let panel: RenderComponentHandle<PanelProps> | undefined;

afterEach(() => {
    panel?.unmount();
    panel = undefined;
});

/** The text of every InfoBox the panel shows for `data`. */
const infoBoxesOf = (data: WidgetData): string[] => {
    panel = renderComponent<PanelProps>(Panel, { data });
    return [...panel.container.querySelectorAll('[data-info-box]')].map(box => box.textContent ?? '');
};

describe('main pick — two candidates of one role (ADR-0119 Nachtrag)', () => {
    const SOLL = at(AMBIGUOUS_DEVICE.soll);

    it('takes the one candidate in the channel of the main Bedeutung', async () => {
        const picked = await pickMain(SOLL);

        expect(picked.ist).toBe(at(AMBIGUOUS_DEVICE.resolvedByChannel.inSetPointChannel));
    });

    it('leaves the field empty when the device holds several and its channel none', async () => {
        const picked = await pickMain(SOLL);

        expect(picked.fenster).toBeUndefined();
        expect(picked.fensterObject).toBeUndefined();
        expect(picked.fensterZuordnung).toBeUndefined();
    });

    it('leaves the field empty when the channel of the main Bedeutung holds several', async () => {
        const objects = heatingTestDevices().objects;
        const second = at(`${AMBIGUOUS_DEVICE.id}.thermostat.humidity2`);
        objects[second] = {
            ...objects[at(`${AMBIGUOUS_DEVICE.id}.thermostat.humidity`)],
            _id: second,
        } as ioBroker.Object;

        const picked = await pickMain(SOLL, {}, objects);

        expect(picked.luftfeuchte).toBeUndefined();
        expect(infoBoxesOf(picked).join()).toContain(second);
    });

    it('names the candidates in an InfoBox of the panel', async () => {
        const picked = await pickMain(SOLL);

        const boxes = infoBoxesOf(picked);

        expect(boxes).toHaveLength(1);
        expect(boxes[0]).toContain('t:heating_vorfuellen_mehrdeutig');
        expect(boxes[0]).toContain('t:heating_fenster');
        for (const candidate of AMBIGUOUS_DEVICE.unresolved.candidates) {
            expect(boxes[0]).toContain(at(candidate));
        }
        // The resolved Bedeutung is no candidate.
        expect(boxes[0]).not.toContain('t:heating_ist');
    });

    it('stores no candidate in the widget data', async () => {
        const picked = await pickMain(SOLL);

        expect(JSON.stringify(picked)).not.toContain(AMBIGUOUS_DEVICE.unresolved.candidates[0]);
    });

    it('drops the InfoBox once the field is set, and for another main pick', async () => {
        const picked = await pickMain(SOLL);

        expect(infoBoxesOf({ ...picked, fenster: 'other.0.window' })).toEqual([]);
        panel?.unmount();
        expect(infoBoxesOf({ ...picked, soll: at(NEUTRAL_DEVICE.binding.soll) })).toEqual([]);
    });

    it('shows no InfoBox after an unambiguous pick', async () => {
        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll));

        expect(infoBoxesOf(picked)).toEqual([]);
    });
});

describe('main pick — the operating-mode pair of the role path (ADR-0119 Nachtrag K5)', () => {
    it('binds a further writable state of the mode channel with the mode value list as betriebsartSetzen, mapped by its labels', async () => {
        const picked = await pickMain(at(NEUTRAL_PAIR_DEVICE.binding.soll));

        expect(picked.betriebsart).toBe(at(NEUTRAL_PAIR_DEVICE.binding.betriebsart));
        expect(picked.betriebsartSetzen).toBe(at(NEUTRAL_PAIR_DEVICE.binding.betriebsartSetzen));
        expect((picked.betriebsartSetzenObject as { _id?: string } | undefined)?._id).toBe(
            at(NEUTRAL_PAIR_DEVICE.binding.betriebsartSetzen),
        );
        // VACATION names no neutral value of „Betriebsart setzen“.
        expect(picked.betriebsartSetzenZuordnung).toEqual({ auto: [0], manuell: [1] });
    });

    const COMMAND = at(NEUTRAL_PAIR_DEVICE.binding.betriebsartSetzen);

    /** The test devices with the mode command changed: `common` merged, or moved to `id`. */
    const withCommand = (common: Record<string, unknown>, id = COMMAND): Record<string, ioBroker.Object> => {
        const objects = heatingTestDevices().objects;
        const command = objects[COMMAND];
        delete objects[COMMAND];
        objects[id] = { ...command, _id: id, common: { ...command.common, ...common } } as ioBroker.Object;
        return objects;
    };

    it('binds a mode command without a write flag — ioBroker reads a missing `common.write` as writable', async () => {
        const picked = await pickMain(at(NEUTRAL_PAIR_DEVICE.binding.soll), {}, withCommand({ write: undefined }));

        expect(picked.betriebsartSetzen).toBe(COMMAND);
        expect(picked.betriebsartSetzenZuordnung).toEqual({ auto: [0], manuell: [1] });
    });

    it.each<[string, Record<string, ioBroker.Object>]>([
        ['not writable', withCommand({ write: false })],
        ['in another channel of the device', withCommand({}, at(`${NEUTRAL_PAIR_DEVICE.id}.maintenance.modeCommand`))],
        ['with another value list', withCommand({ states: { 0: 'AUTO', 1: 'MANUAL' } })],
        ['with the labels at other values', withCommand({ states: { 0: 'MANUAL', 1: 'AUTO', 2: 'VACATION' } })],
        ['without a value list', withCommand({ states: undefined })],
    ])('binds no betriebsartSetzen for a mode command %s', async (_case, objects) => {
        const picked = await pickMain(at(NEUTRAL_PAIR_DEVICE.binding.soll), {}, objects);

        expect(picked.betriebsart).toBe(at(NEUTRAL_PAIR_DEVICE.binding.betriebsart));
        expect(picked.betriebsartSetzen).toBeUndefined();
        expect(infoBoxesOf(picked)).toEqual([]);
    });

    it('leaves betriebsartSetzen empty with two fitting states and names both in the InfoBox', async () => {
        const objects = heatingTestDevices().objects;
        const second = at(`${NEUTRAL_PAIR_DEVICE.id}.thermostat.modeCommand2`);
        objects[second] = { ...objects[COMMAND], _id: second } as ioBroker.Object;

        const picked = await pickMain(at(NEUTRAL_PAIR_DEVICE.binding.soll), {}, objects);

        expect(picked.betriebsart).toBe(at(NEUTRAL_PAIR_DEVICE.binding.betriebsart));
        expect(picked.betriebsartSetzen).toBeUndefined();
        const boxes = infoBoxesOf(picked);
        expect(boxes).toHaveLength(1);
        expect(boxes[0]).toContain('t:heating_betriebsart_setzen');
        expect(boxes[0]).toContain(COMMAND);
        expect(boxes[0]).toContain(second);
    });
});

describe('main pick — two operating-mode candidates of one channel (pair rule: a further state)', () => {
    const MODE = at(NEUTRAL_PAIR_DEVICE.binding.betriebsart);
    const COMMAND = at(NEUTRAL_PAIR_DEVICE.binding.betriebsartSetzen);
    const SECOND_MODE = at(`${NEUTRAL_PAIR_DEVICE.id}.thermostat.mode2`);

    /** The test devices with a second writable mode state beside the first, same value list. */
    const withSecondMode = (command: boolean): Record<string, ioBroker.Object> => {
        const objects = heatingTestDevices().objects;
        objects[SECOND_MODE] = { ...objects[MODE], _id: SECOND_MODE } as ioBroker.Object;
        if (!command) {
            delete objects[COMMAND];
        }
        return objects;
    };

    it('takes neither for „Betriebsart setzen“ — the ambiguity stays with „Betriebsart“', async () => {
        const picked = await pickMain(at(NEUTRAL_PAIR_DEVICE.binding.soll), {}, withSecondMode(false));

        expect(picked.betriebsart).toBeUndefined();
        expect(picked.betriebsartSetzen).toBeUndefined();
        const boxes = infoBoxesOf(picked);
        expect(boxes).toHaveLength(1);
        expect(boxes[0]).toContain(MODE);
        expect(boxes[0]).toContain(SECOND_MODE);
        expect(boxes[0]).not.toContain('t:heating_betriebsart_setzen');
    });

    it('still binds the one further state beside them as „Betriebsart setzen“', async () => {
        const picked = await pickMain(at(NEUTRAL_PAIR_DEVICE.binding.soll), {}, withSecondMode(true));

        expect(picked.betriebsartSetzen).toBe(COMMAND);
    });
});

describe('main pick — Bezeichnung and Unterzeile', () => {
    const SOLL = at(NEUTRAL_DEVICE.binding.soll);
    const DEVICE = at(NEUTRAL_DEVICE.id);

    /** The test devices plus room enums: id → [name, members]. */
    const withRooms = (
        rooms: Record<string, [ioBroker.StringOrTranslated, string[]]>,
    ): Record<string, ioBroker.Object> => {
        const objects = heatingTestDevices().objects;
        for (const [id, [name, members]] of Object.entries(rooms)) {
            objects[id] = { _id: id, type: 'enum', common: { name, members }, native: {} };
        }
        return objects;
    };

    it('takes the device name without room membership and leaves the Unterzeile empty', async () => {
        const picked = await pickMain(SOLL);
        const wth2 = await pickMain(`${at(ANLAGE_WTH2.id)}.1.SET_POINT_TEMPERATURE`);

        expect(picked.bezeichnung).toBe('Neutral thermostat');
        expect(picked.unterzeile).toBeUndefined();
        expect(wth2.bezeichnung).toBe('Thermostat Bad');
    });

    it('takes the room of the device, in the editor language, and the device name as Unterzeile', async () => {
        const objects = withRooms({ 'enum.rooms.bath': [{ en: 'Bathroom', de: 'Bad' }, [DEVICE]] });

        const picked = await pickMain(SOLL, {}, objects);

        expect(picked.bezeichnung).toBe('Bad');
        expect(picked.unterzeile).toBe('Neutral thermostat');
    });

    it('looks state, then channel, then device up — the first enum a member is in wins', async () => {
        const objects = withRooms({
            'enum.rooms.attic': ['Attic', [DEVICE]],
            'enum.rooms.hall': ['Hall', [at(`${NEUTRAL_DEVICE.id}.thermostat`)]],
            'enum.rooms.kitchen': ['Kitchen', [SOLL]],
            'enum.rooms.office': ['Office', [SOLL]],
        });

        const picked = await pickMain(SOLL, {}, objects);
        delete objects['enum.rooms.kitchen'];
        delete objects['enum.rooms.office'];
        const byChannel = await pickMain(SOLL, {}, objects);

        expect(picked.bezeichnung).toBe('Kitchen');
        expect(byChannel.bezeichnung).toBe('Hall');
    });

    it('ignores enums outside the rooms', async () => {
        const objects = withRooms({ 'enum.functions.heating': ['Heating', [DEVICE]] });

        const picked = await pickMain(SOLL, {}, objects);

        expect(picked.bezeichnung).toBe('Neutral thermostat');
        expect(picked.unterzeile).toBeUndefined();
    });

    it('keeps a set Bezeichnung and a set Unterzeile', async () => {
        const objects = withRooms({ 'enum.rooms.bath': ['Bath', [DEVICE]] });

        const ownName = await pickMain(SOLL, { bezeichnung: 'Mine' }, objects);
        const ownLine = await pickMain(SOLL, { unterzeile: 'Mine too' }, objects);

        expect(ownName.bezeichnung).toBe('Mine');
        // The Bezeichnung did not come from the room enum on this pick: no Unterzeile either.
        expect(ownName.unterzeile).toBeUndefined();
        expect(ownLine.bezeichnung).toBe('Bath');
        expect(ownLine.unterzeile).toBe('Mine too');
    });

    it('fills the numbered Bezeichnung of a list entry', async () => {
        const picked = await pickMain(SOLL, {}, undefined, 3);

        expect(picked.bezeichnung3).toBe('Neutral thermostat');
        expect(picked.bezeichnung).toBeUndefined();
    });
});

describe('main pick — what counts as the device', () => {
    it('reads the channel alone when no device stands above it', async () => {
        const objects = heatingTestDevices().objects;
        delete objects[at(NEUTRAL_DEVICE.id)];

        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll), {}, objects);

        expect(picked.ist).toBe(at(NEUTRAL_DEVICE.binding.ist));
        // The maintenance channel is another channel: without the device it is not read.
        expect(picked.erreichbarkeit).toBeUndefined();
        expect(picked.bezeichnung).toBe('Thermostat');
    });

    it('prefills nothing for a state without a channel above it', async () => {
        const objects = heatingTestDevices().objects;
        delete objects[at(NEUTRAL_DEVICE.id)];
        objects[at(`${NEUTRAL_DEVICE.id}.thermostat`)] = {
            ...objects[at(`${NEUTRAL_DEVICE.id}.thermostat`)],
            type: 'meta',
        } as ioBroker.Object;

        const picked = await pickMain(at(NEUTRAL_DEVICE.binding.soll), {}, objects);

        expect(Object.keys(picked).sort()).toEqual(['soll', 'sollObject']);
    });
});

describe('main pick — one commit of the prefilled data (ADR-0111 addendum 2026-11-27)', () => {
    /** Longer than the shared handler's 100 ms commit: a device read that outlasts it. */
    const SLOW_READ_MS = 150;

    /** The fake object database, with each object view answering only after `SLOW_READ_MS`. */
    const slowSocketOver = (objects: Record<string, ioBroker.Object>): Connection => {
        const socket = socketOver(objects);
        return {
            getObject: socket.getObject.bind(socket),
            getObjectView: (start: string, end: string, type: string): Promise<unknown> =>
                new Promise(resolve => {
                    setTimeout(
                        () => resolve(socket.getObjectView(start, end, type as ioBroker.ObjectType)),
                        SLOW_READ_MS,
                    );
                }),
        } as unknown as Connection;
    };

    /** One call of `changeData`: the data as handed over, and the object the host keeps. */
    interface Commit {
        readonly handed: WidgetData;
        readonly kept: WidgetData;
    }

    /** Picks `id` as the main Bedeutung with real timers and records every commit to vis-2. */
    async function commitsOfPick(
        id: string,
        objects: Record<string, ioBroker.Object> = heatingTestDevices().objects,
    ): Promise<Commit[]> {
        const commits: Commit[] = [];
        const field = mainField();
        await field.onChange(
            field,
            { soll: id },
            newData => {
                commits.push({ handed: structuredClone(newData), kept: newData });
            },
            slowSocketOver(objects),
        );
        // Past every pending commit of the pick (the shared handler commits after 100 ms).
        await new Promise(resolve => setTimeout(resolve, 300));
        return commits;
    }

    beforeEach(() => {
        vi.useRealTimers();
    });

    it('hands the fully prefilled data over exactly once, and never mutates it afterwards', async () => {
        const commits = await commitsOfPick(at(NEUTRAL_DEVICE.binding.soll));

        expect(commits).toHaveLength(1);
        const [{ handed, kept }] = commits;
        expect(handed.ist).toBe(at(NEUTRAL_DEVICE.binding.ist));
        expect(handed.betriebsartZuordnung).toEqual({ auto: [0], manuell: [1], urlaub: [2] });
        expect(handed.bezeichnung).toBe('Neutral thermostat');
        expect(kept).toEqual(handed);
    });

    it('commits once on an emptied main pick', async () => {
        const commits = await commitsOfPick('');

        expect(commits.map(one => one.handed)).toEqual([{ soll: '' }]);
    });

    it('commits once on an unusable main pick', async () => {
        const commits = await commitsOfPick(at(NEUTRAL_DEVICE.binding.boost));

        expect(commits.map(one => Object.keys(one.handed))).toEqual([['soll']]);
    });

    it('commits once for a state without a device to read', async () => {
        const objects = heatingTestDevices().objects;
        delete objects[at(NEUTRAL_DEVICE.id)];
        objects[at(`${NEUTRAL_DEVICE.id}.thermostat`)] = {
            ...objects[at(`${NEUTRAL_DEVICE.id}.thermostat`)],
            type: 'meta',
        } as ioBroker.Object;

        const commits = await commitsOfPick(at(NEUTRAL_DEVICE.binding.soll), objects);

        expect(commits.map(one => Object.keys(one.handed).sort())).toEqual([['soll', 'sollObject']]);
    });
});

describe('the prefill as a computation: the patch of one main pick (ADR-0121 Nachtrag 2026-11-28)', () => {
    const SOLL = at(NEUTRAL_DEVICE.binding.soll);
    const AMBIGUOUS_SOLL = at(AMBIGUOUS_DEVICE.soll);
    const WTH2_SOLL = `${at(ANLAGE_WTH2.id)}.1.SET_POINT_TEMPERATURE`;

    /** Every key a binding of the Raumthermostat may store for `entry`. */
    const bindingKeysOf = (entry?: number): Set<string> =>
        new Set([
            ...ROOM_THERMOSTAT.meanings.flatMap(field => Object.values(meaningKeys(field, entry))),
            ...Object.values(headerKeys(entry)),
        ]);

    /** The computation over the test devices. */
    const patchOf = (
        id: string,
        data: WidgetData = {},
        entry?: number,
        objects: Record<string, ioBroker.Object> = heatingTestDevices().objects,
    ): ReturnType<typeof mainPickPatchAsync> =>
        mainPickPatchAsync(socketOver(objects), ROOM_THERMOSTAT, data, id, entry);

    it('writes the numbered keys of entry n, the number before every suffix', async () => {
        const { patch } = await patchOf(SOLL, {}, 3);

        const allowed = bindingKeysOf(3);
        expect(Object.keys(patch).filter(key => !allowed.has(key))).toEqual([]);
        expect(patch.soll3).toBe(SOLL);
        expect((patch.soll3Object as { _id?: string })._id).toBe(SOLL);
        expect(patch.ist3).toBe(at(NEUTRAL_DEVICE.binding.ist));
        expect(patch.fenster3Zuordnung).toEqual({ zu: [0], offen: [2, 1] });
        expect(patch.bezeichnung3).toBe('Neutral thermostat');
    });

    it('writes the unnumbered keys without an entry number', async () => {
        const { patch } = await patchOf(SOLL);

        const allowed = bindingKeysOf();
        expect(Object.keys(patch).filter(key => !allowed.has(key))).toEqual([]);
        expect(patch.ist).toBe(at(NEUTRAL_DEVICE.binding.ist));
        expect(patch.bezeichnung).toBe('Neutral thermostat');
    });

    it.each<[string, string, WidgetData, number | undefined]>([
        ['the neutral device', SOLL, {}, undefined],
        ['the installation extract', WTH2_SOLL, {}, undefined],
        ['an ambiguous device', AMBIGUOUS_SOLL, {}, undefined],
        ['set fields', SOLL, { ist: 'other.0.temperature', fensterZuordnung: { zu: [2], offen: [0] } }, undefined],
        ['a list entry', SOLL, { bezeichnung3: 'Mine' }, 3],
        ['an unusable pick', at(NEUTRAL_DEVICE.binding.boost), { sollObject: { _id: 'old' } }, undefined],
        ['an emptied pick', '', { soll: SOLL, sollObject: { _id: SOLL }, ist: 'x' }, undefined],
    ])("gives the host path's result for %s", async (_case, id, data, entry) => {
        const { patch } = await patchOf(id, data, entry);
        const host = await pickMain(id, data, undefined, entry);

        expect(mergeStateRowPatch({ ...data, [`soll${entry ?? ''}`]: id }, patch)).toEqual(host);
    });

    it('deletes the object of an unusable pick with null, as the vis-2 patch contract wants', async () => {
        const { patch } = await patchOf(at(NEUTRAL_DEVICE.binding.boost), { soll: SOLL, sollObject: { _id: SOLL } });

        expect(patch).toEqual({ soll: at(NEUTRAL_DEVICE.binding.boost), sollObject: null });
    });

    it('merges the patches of two entries into one, neither overwriting the other', async () => {
        const first = await patchOf(SOLL, {}, 1);
        const second = await patchOf(WTH2_SOLL, {}, 2);

        expect(Object.keys(first.patch).filter(key => key in second.patch)).toEqual([]);
        const merged = mergeStateRowPatch({}, { ...first.patch, ...second.patch });
        expect(merged.soll1).toBe(SOLL);
        expect(merged.ist1).toBe(at(NEUTRAL_DEVICE.binding.ist));
        expect(merged.bezeichnung1).toBe('Neutral thermostat');
        expect(merged.soll2).toBe(WTH2_SOLL);
        expect(merged.ist2).toBe(`${at(ANLAGE_WTH2.id)}.1.ACTUAL_TEMPERATURE`);
        expect(merged.bezeichnung2).toBe('Thermostat Bad');
    });

    it('returns the candidates of an ambiguous Bedeutung beside the patch, and records nothing itself', async () => {
        // The store is keyed by the device: forget the host-path picks of the same device above.
        resetOpenCandidates();
        const { patch, open } = await patchOf(AMBIGUOUS_SOLL, {}, 7);

        expect(patch.fenster7).toBeUndefined();
        expect(open?.fenster).toEqual(
            expect.arrayContaining(AMBIGUOUS_DEVICE.unresolved.candidates.map(candidate => at(candidate))),
        );
        expect(openCandidatesOf({ soll7: AMBIGUOUS_SOLL }, 'soll', 7)).toBeUndefined();
    });

    it('returns no candidates when no device was read (emptied or unusable pick)', async () => {
        expect((await patchOf('')).open).toBeUndefined();
        expect((await patchOf(at(NEUTRAL_DEVICE.binding.boost))).open).toBeUndefined();
        expect((await patchOf(SOLL)).open).toEqual({});
    });
});

describe('main pick of a device — prefill over the reachability (stage 3, ADR-0119 Nachtrag 2026-11-29)', () => {
    const WTH2 = at(ANLAGE_WTH2.id);
    const FALMOT = at(ANLAGE_FALMOT.id);

    /** The patch of a main pick of `subset` over all test devices. */
    const prefillOf = (subset: MeaningSubset, id: string): ReturnType<typeof mainPickPatchAsync> =>
        mainPickPatchAsync(socketOver(heatingTestDevices().objects), subset, {}, id);

    /** The bound id of every Bedeutung of the subset but the main one. */
    const boundOf = (subset: MeaningSubset, patch: WidgetData): Record<string, unknown> =>
        Object.fromEntries(subset.meanings.filter(field => field !== subset.main).map(field => [field, patch[field]]));

    it('fills the maintenance data points of the HmIP-WTH-2 from channel 0 and its frost protection from channel 1', async () => {
        const { patch, open } = await prefillOf(DEVICE, `${WTH2}.0.UNREACH`);

        expect(boundOf(DEVICE, patch)).toEqual({
            funkausfallFrueher: undefined,
            funkGeraet: `${WTH2}.0.RSSI_DEVICE`,
            funkZentrale: `${WTH2}.0.RSSI_PEER`,
            dutyCycle: `${WTH2}.0.DUTY_CYCLE`,
            batterieSchwach: `${WTH2}.0.LOW_BAT`,
            batteriestand: `${WTH2}.0.OPERATING_VOLTAGE`,
            konfigurationAusstehend: `${WTH2}.0.CONFIG_PENDING`,
            firmware: `${WTH2}.0.UPDATE_PENDING`,
            frostschutz: `${WTH2}.1.FROST_PROTECTION`,
            fehlercode: undefined,
        });
        expect(patch.erreichbarkeitZuordnung).toEqual({ erreichbar: [false], unerreichbar: [true] });
        expect(patch.konfigurationAusstehendZuordnung).toEqual({ ausstehend: [true], ok: [false] });
        expect(patch.dutyCycleZuordnung).toEqual({ erreicht: [true], ok: [false] });
        expect(patch.firmwareZuordnung).toEqual({ verfuegbar: [true], aktuell: [false] });
        expect(patch.frostschutzZuordnung).toEqual({ aktiv: [true], aus: [false] });
        expect(patch.batterieSchwachZuordnung).toEqual({ schwach: [true], ok: [false] });
        expect((patch.funkGeraetObject as { _id?: string })._id).toBe(`${WTH2}.0.RSSI_DEVICE`);
        expect(patch.bezeichnung).toBe('Thermostat Bad');
        expect(open).toEqual({});
    });

    it('binds nothing of another device', async () => {
        const { patch } = await prefillOf(DEVICE, `${WTH2}.0.UNREACH`);

        const ids = DEVICE.meanings.map(field => patch[field]).filter((id): id is string => typeof id === 'string');
        expect(ids.length).toBeGreaterThan(5);
        expect(ids.filter(id => !id.startsWith(`${WTH2}.`))).toEqual([]);
    });

    it('fills the maintenance channel of the HmIP-FALMOT and leaves its per-circuit frost protection open', async () => {
        const { patch, open } = await prefillOf(DEVICE, `${FALMOT}.0.UNREACH`);

        expect(boundOf(DEVICE, patch)).toEqual({
            funkausfallFrueher: undefined,
            funkGeraet: `${FALMOT}.0.RSSI_DEVICE`,
            funkZentrale: `${FALMOT}.0.RSSI_PEER`,
            dutyCycle: `${FALMOT}.0.DUTY_CYCLE`,
            batterieSchwach: undefined,
            batteriestand: undefined,
            konfigurationAusstehend: `${FALMOT}.0.CONFIG_PENDING`,
            firmware: `${FALMOT}.0.UPDATE_PENDING`,
            frostschutz: undefined,
            fehlercode: undefined,
        });
        // Twelve circuits, none in the reachability's channel: the ambiguity rule names them all.
        expect([...(open?.frostschutz ?? [])].sort()).toEqual(
            Array.from({ length: 12 }, (_, index) => `${FALMOT}.${index + 1}.FROST_PROTECTION`).sort(),
        );
    });

    it('fills a neutral device only along the role path — nothing from the hint table', async () => {
        const { patch } = await prefillOf(DEVICE, at(NEUTRAL_DEVICE.binding.erreichbarkeit));

        const bound = DEVICE.meanings.filter(field => field !== 'erreichbarkeit' && patch[field] !== undefined);
        expect(bound).toEqual(['batterieSchwach', 'batteriestand']);
        expect(patch.erreichbarkeitZuordnung).toEqual({ erreichbar: [true], unerreichbar: [false] });
    });
});

describe('main pick of Boost und Urlaub — prefill over the set point (stage 3)', () => {
    const WTH2 = at(ANLAGE_WTH2.id);

    it('fills the Urlaub start with its time format and the holiday temperature beside the Raumthermostat subset', async () => {
        const objects = heatingTestDevices().objects;
        const thermostat = await mainPickPatchAsync(
            socketOver(objects),
            ROOM_THERMOSTAT,
            {},
            `${WTH2}.1.SET_POINT_TEMPERATURE`,
        );
        const { patch } = await mainPickPatchAsync(
            socketOver(objects),
            BOOST_HOLIDAY,
            {},
            `${WTH2}.1.SET_POINT_TEMPERATURE`,
        );

        expect(patch.urlaubBeginn).toBe(`${WTH2}.1.PARTY_TIME_START`);
        expect(patch.urlaubBeginnZuordnung).toEqual({ zeitformat: 'YYYY_MM_DD HH:mm' });
        expect(patch.urlaubTemperatur).toBe(`${WTH2}.1.PARTY_SET_POINT_TEMPERATURE`);
        expect(patch.urlaubTemperaturZuordnung).toBeUndefined();
        // BOOST_TIME_PERIOD is a MASTER parameter: no writable duration on HmIP.
        expect(patch.boostDauer).toBeUndefined();
        const added = [
            'urlaubBeginn',
            'urlaubBeginnObject',
            'urlaubBeginnZuordnung',
            'urlaubTemperatur',
            'urlaubTemperaturObject',
        ];
        expect(Object.fromEntries(Object.entries(patch).filter(([key]) => !added.includes(key)))).toEqual(
            thermostat.patch,
        );
    });

    it('leaves the Raumthermostat prefill without the Urlaub start and temperature', async () => {
        const { patch } = await mainPickPatchAsync(
            socketOver(heatingTestDevices().objects),
            ROOM_THERMOSTAT,
            {},
            `${WTH2}.1.SET_POINT_TEMPERATURE`,
        );

        expect(
            Object.keys(patch).filter(key => key.startsWith('urlaubBeginn') || key.startsWith('urlaubTemperatur')),
        ).toEqual([]);
    });
});
