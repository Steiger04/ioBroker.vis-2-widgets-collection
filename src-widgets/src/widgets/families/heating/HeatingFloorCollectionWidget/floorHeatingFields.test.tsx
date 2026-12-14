/**
 * The panel of the Fußbodenheizung: its zones in the list editor and the circuit list of its
 * distributor (ADR-0121 with its Nachtrag 2026-11-28; ADR-0119: nothing is prefilled).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/floorHeatingFields.test
 * @remarks
 * Editor seam: the binding fields rendered through the vis-2 custom-field API as the attribute panel
 * does (`Vis2GroupBody`). The test plays vis-2's custom-field branch — a patch goes into every
 * selected widget, `null` deletes the key — and `props.Editor` is a fake of vis-2's `Editor`: it
 * renders a custom field's component and any other field as an input, and keeps every field it got.
 * A typed circuit label is written as vis-2's `applyValue` writes a native field. The ID dialog of
 * the multi-pick is a stub handing back `string[]`; the objects come from the heating test devices,
 * the circuits are the twelve `LEVEL` data points of „FBZ OG“ (HmIP-FALMOT-C12 of the installation
 * extract). Observed: the stored widgets, the patches, the DOM.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static t(key: string, ...args: string[]): string {
            return [`t:${key}`, ...args].join('|');
        }

        static getLanguage(): string {
            return 'en';
        }
    };
});

/** The props of the open ID dialog (the stub of gui-components' `SelectID`); none while closed. */
const dialog = vi.hoisted(() => ({ props: undefined as SelectIdStubProps | undefined }));

vi.mock('@iobroker/gui-components', async importOriginal => ({
    ...(await importOriginal<object>()),
    SelectID: (props: SelectIdStubProps): React.JSX.Element => {
        dialog.props = props;
        return <div data-select-id />;
    },
}));

import { act, useEffect, useState } from 'react';
import type React from 'react';

import type { Connection } from '@iobroker/gui-components';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

import { ANLAGE_FALMOT, HEATING_TEST_PREFIX, heatingTestDevices } from '@/testing/heatingTestDevices';
import { objectViewOver } from '@/testing/objectView';
import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { vis2CommonValues, Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '@/testing/vis2GroupBody';
import { resetEntrySelection } from '@/widgets/families/shared/entrySelection';
import { floorHeatingBindingFields, heatingCircuitListFields } from './floorHeatingFields';

/** What the circuit list hands the ID dialog, as far as the test reads it. */
interface SelectIdStubProps {
    multiSelect?: boolean;
    customFilter?: unknown;
    title?: string;
    onOk: (selected: string | string[] | undefined, name: string | null) => void;
    onClose: () => void;
}

/** The `LEVEL` data point of circuit (channel) `m` of „FBZ OG“. */
const level = (m: number): string => `${HEATING_TEST_PREFIX}${ANLAGE_FALMOT.id}.${m}.LEVEL`;

const objects = heatingTestDevices().objects;

/** A fake object database over the heating test devices. */
const socket = {
    getObject: (id: string): Promise<unknown> => Promise.resolve(objects[id]),
    getObjectView: (start: string, end: string, type: ioBroker.ObjectType) => objectViewOver(objects)(type, start, end),
} as unknown as Connection;

type ChangeField = RxWidgetInfoAttributesField & { name: string };

/** What the fake Editor got in the last render, by field name. */
let editorFields: Record<string, ChangeField>;
/** The stored widgets after the last patch. */
let stored: Record<string, WidgetData>;
/** Every patch a field wrote. */
let patches: WidgetData[];
/** Writes a native field's value as vis-2's `applyValue` does (into every selected widget). */
let applyValue: (name: string, value: unknown) => void;

type HostProps = { widgets: Record<string, WidgetData>; fields?: RxWidgetInfoAttributesField[] };

/** Applies a vis-2 patch to every widget: `null` deletes the key. */
const patched = (widgets: Record<string, WidgetData>, patch: WidgetData): Record<string, WidgetData> =>
    Object.fromEntries(
        Object.entries(widgets).map(([id, one]) => {
            const next = { ...one };
            for (const [key, value] of Object.entries(patch)) {
                if (value === null) {
                    delete next[key];
                } else {
                    next[key] = value;
                }
            }
            return [id, next];
        }),
    );

/** The attribute panel around the binding fields, with vis-2's patch handling. */
function Host({ widgets: initial, fields = floorHeatingBindingFields() }: HostProps): React.JSX.Element {
    const [widgets, setWidgets] = useState(initial);
    useEffect(() => {
        stored = widgets;
        applyValue = (name, value) => setWidgets(previous => patched(previous, { [name]: value }));
    });
    const ids = Object.keys(widgets);
    const data = ids.length > 1 ? vis2CommonValues(widgets) : widgets[ids[0]];
    const onDataChange = (patch: WidgetData): void => {
        patches.push(patch);
        setWidgets(previous => patched(previous, patch));
    };
    const props = {
        context: {
            theme: vis2HostTheme,
            socket,
            views: { v: { widgets: Object.fromEntries(ids.map(id => [id, { data: widgets[id] }])) } },
        },
        selectedView: 'v',
        selectedWidgets: ids,
        selectedWidget: ids[0],
    } as unknown as RxWidgetInfoCustomComponentProperties;
    const Editor = ({
        field,
        disabled,
    }: {
        field: Vis2PanelField & ChangeField;
        disabled?: boolean;
    }): React.ReactNode => {
        editorFields[field.name] = field;
        if ((field as { type?: string }).type === 'custom') {
            return field.component?.(field, data, onDataChange, props) ?? null;
        }
        return (
            <input
                data-editor={field.name}
                data-type={(field as { type?: string }).type}
                disabled={disabled}
                readOnly
                value={String(data[field.name] ?? '')}
            />
        );
    };
    return (
        <Vis2GroupBody
            fields={fields as Vis2PanelField[]}
            data={data}
            stored={Object.values(widgets)}
            onDataChange={onDataChange}
            props={{ ...props, Editor } as RxWidgetInfoCustomComponentProperties}
        />
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (widgets: Record<string, WidgetData>, fields?: RxWidgetInfoAttributesField[]): HTMLElement => {
    handle = renderComponent(Host, { widgets, ...(fields ? { fields } : {}) });
    return handle.container;
};

const click = (element: Element | null | undefined): void => {
    if (!element) {
        throw new Error('no such element');
    }
    act(() => {
        (element as HTMLElement).click();
    });
};

/** The circuit list. */
const circuitList = (container: HTMLElement): HTMLElement => {
    const list = container.querySelector<HTMLElement>('[data-circuit-list]');
    if (!list) {
        throw new Error('no circuit list');
    }
    return list;
};

/** A button of the circuit list: of circuit `m`, or of the list's head without one. */
const button = (container: HTMLElement, key: string, m?: number): HTMLButtonElement | null =>
    (m === undefined
        ? circuitList(container)
        : circuitList(container).querySelector<HTMLElement>(`[data-circuit="${m}"]`)
    )?.querySelector<HTMLButtonElement>(`button[aria-label^="t:${key}"]`) ?? null;

/** The rows of the circuit list: number, valve field, label field. */
const rows = (container: HTMLElement): [string, string, string][] =>
    [...circuitList(container).querySelectorAll<HTMLElement>('[data-circuit]')].map(row => [
        row.querySelector('[data-circuit-number]')?.textContent ?? '',
        row.querySelector<HTMLInputElement>('[data-type="id"]')?.dataset.editor ?? '',
        row.querySelector<HTMLInputElement>('[data-type="text"]')?.dataset.editor ?? '',
    ]);

/** The zone select of circuit `m`. */
const zoneSelect = (container: HTMLElement, m: number): HTMLElement => {
    const select = circuitList(container).querySelector<HTMLElement>(`[data-circuit="${m}"] [role="combobox"]`);
    if (!select) {
        throw new Error(`no zone select on circuit ${m}`);
    }
    return select;
};

/** Opens the zone menu of circuit `m` (MUI: a mousedown on the combobox) and returns its portalled options. */
const openZones = (container: HTMLElement, m: number): HTMLElement[] => {
    act(() => {
        zoneSelect(container, m).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
    });
    return [...document.body.querySelectorAll<HTMLElement>('.MuiPopover-root [role="option"]')];
};

/** Picks the zone option with `text` on circuit `m`. */
const chooseZone = (container: HTMLElement, m: number, text: string): void => {
    const option = openZones(container, m).find(one => one.textContent === text);
    click(option);
};

/** Two zones: Bath and an unnamed second one. */
const ZONES: WidgetData = {
    eintragAnzahl: 2,
    soll1: 'dev.bath.SET_POINT_TEMPERATURE',
    bezeichnung1: 'Bath',
    soll2: 'dev.office.SET_POINT_TEMPERATURE',
};

/** Three circuits: 1 Bath with a label, 2 not assigned, 3 the second zone. */
const THREE: WidgetData = {
    ...ZONES,
    ventilAnzahl: 3,
    ventil1: level(1),
    ventil1Object: { _id: level(1) },
    ventil1Zone: 1,
    ventil1Bezeichnung: 'Towel rail',
    ventil2: level(2),
    ventil2Object: { _id: level(2) },
    ventil3: level(3),
    ventil3Object: { _id: level(3) },
    ventil3Zone: 2,
};

beforeEach(() => {
    dialog.props = undefined;
    editorFields = {};
    patches = [];
    resetEntrySelection();
});

afterEach(() => {
    handle?.unmount();
    handle = undefined;
});

describe('circuit list — the rows', () => {
    it('lists every circuit in circuit order: number, valve pick and label through the Editor', () => {
        const container = mount({ w1: THREE });

        expect(rows(container)).toEqual([
            ['1', 'ventil1', 'ventil1Bezeichnung'],
            ['2', 'ventil2', 'ventil2Bezeichnung'],
            ['3', 'ventil3', 'ventil3Bezeichnung'],
        ]);
        expect(editorFields.ventil2).toMatchObject({ type: 'id' });
        expect(editorFields.ventil2Bezeichnung).toMatchObject({ type: 'text' });
    });

    it('offers „nicht belegt“ first, then the zones by Bezeichnung or „Heizzone n“', () => {
        const container = mount({ w1: THREE });

        expect(zoneSelect(container, 1).textContent).toBe('Bath');
        expect(zoneSelect(container, 2).textContent).toBe('t:heating_nicht_belegt');
        expect(openZones(container, 2).map(option => option.textContent)).toEqual([
            't:heating_nicht_belegt',
            'Bath',
            't:heating_heizzone|2',
        ]);
    });

    it('reads a zone reference beyond the zones as „nicht belegt“', () => {
        const container = mount({ w1: { ...THREE, ventil3Zone: 7 } });

        expect(zoneSelect(container, 3).textContent).toBe('t:heating_nicht_belegt');
    });

    it('stores a typed label under ventil{m}Bezeichnung', () => {
        const container = mount({ w1: THREE });

        act(() => applyValue('ventil2Bezeichnung', 'Hall'));

        expect(stored.w1.ventil2Bezeichnung).toBe('Hall');
        expect(rows(container)).toHaveLength(3);
    });
});

describe('circuit list — the zone choice', () => {
    it('writes ventil{m}Zone in one patch', () => {
        const container = mount({ w1: THREE });

        chooseZone(container, 2, 't:heating_heizzone|2');

        expect(patches).toEqual([{ ventil2Zone: 2 }]);
        expect(stored.w1.ventil2Zone).toBe(2);
    });

    it('deletes ventil{m}Zone for „nicht belegt“', () => {
        const container = mount({ w1: THREE });

        chooseZone(container, 1, 't:heating_nicht_belegt');

        expect(patches).toEqual([{ ventil1Zone: null }]);
        expect(stored.w1).not.toHaveProperty('ventil1Zone');
    });
});

describe('circuit list — add, move and remove', () => {
    it('adds an empty circuit in one patch, clearing what a former circuit left under its number', () => {
        const container = mount({ w1: { ...THREE, ventil4Zone: 1, ventil4Bezeichnung: 'old' } });

        click(button(container, 'heating_kreis_hinzufuegen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({ ...THREE, ventilAnzahl: 4 });
    });

    it('moves a circuit down and up with its label and zone, each in one patch', () => {
        const container = mount({ w1: THREE });

        click(button(container, 'heating_kreis_runter', 1));

        expect(stored.w1).toMatchObject({
            ventil1: level(2),
            ventil1Object: { _id: level(2) },
            ventil2: level(1),
            ventil2Object: { _id: level(1) },
            ventil2Zone: 1,
            ventil2Bezeichnung: 'Towel rail',
        });
        expect(stored.w1).not.toHaveProperty('ventil1Zone');
        expect(stored.w1).not.toHaveProperty('ventil1Bezeichnung');

        click(button(container, 'heating_kreis_hoch', 2));

        expect(patches).toHaveLength(2);
        expect(stored.w1).toEqual(THREE);
    });

    it('offers no move beyond the list', () => {
        const container = mount({ w1: THREE });

        expect(button(container, 'heating_kreis_hoch', 1)?.disabled).toBe(true);
        expect(button(container, 'heating_kreis_runter', 3)?.disabled).toBe(true);
        expect(button(container, 'heating_kreis_runter', 1)?.disabled).toBe(false);
    });

    it('keeps the focus in the list editor when the last circuit is removed', () => {
        const container = mount({ w1: THREE });

        click(button(container, 'heating_kreis_entfernen', 3));

        expect(container.querySelector('[data-circuit-list]')?.contains(document.activeElement)).toBe(true);
    });

    it('removes a circuit: the later circuits move up with label and zone, in one patch', () => {
        const container = mount({ w1: THREE });

        click(button(container, 'heating_kreis_entfernen', 1));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            ...ZONES,
            ventilAnzahl: 2,
            ventil1: level(2),
            ventil1Object: { _id: level(2) },
            ventil2: level(3),
            ventil2Object: { _id: level(3) },
            ventil2Zone: 2,
        });
    });

    it('locks every edit while the selected widgets hold different circuit lists', () => {
        const container = mount({ w1: THREE, w2: { ...THREE, ventil2Zone: 2 } });

        expect(button(container, 'heating_kreis_hinzufuegen')?.disabled).toBe(true);
        expect(button(container, 'heating_kreise_mehrfach')?.disabled).toBe(true);
        expect(button(container, 'heating_kreis_entfernen', 1)?.disabled).toBe(true);
        expect(button(container, 'heating_kreis_runter', 1)?.disabled).toBe(true);
        expect(zoneSelect(container, 1).getAttribute('aria-disabled')).toBe('true');
        expect(circuitList(container).querySelector('[data-info-box]')?.textContent).toBe(
            't:heating_kreise_verschieden',
        );
    });
});

describe('circuit list — the multi-pick', () => {
    /** Opens the ID dialog of the multi-pick. */
    const openDialog = (container: HTMLElement): SelectIdStubProps => {
        click(button(container, 'heating_kreise_mehrfach'));
        if (!dialog.props) {
            throw new Error('no ID dialog');
        }
        return dialog.props;
    };

    /** Confirms the dialog with `ids`, as gui-components does (`onOk`, then `onClose`). */
    const confirm = async (props: SelectIdStubProps, ids: string[]): Promise<void> => {
        act(() => {
            props.onOk(ids, null);
            props.onClose();
        });
        await vi.waitFor(() => expect(patches.length).toBeGreaterThan(0));
    };

    /** The twelve `LEVEL` data points of „FBZ OG“, in the order the object browser may list them. */
    const TWELVE = [1, 10, 11, 12, 2, 3, 4, 5, 6, 7, 8, 9].map(level);

    it('opens a multi-select dialog of number states', () => {
        const container = mount({ w1: ZONES });

        const props = openDialog(container);

        expect(props.multiSelect).toBe(true);
        expect(props.customFilter).toEqual({ common: { type: ['number'] } });
        expect(props.title).toBe('t:heating_kreise_mehrfach_titel');
    });

    it('turns the twelve LEVEL data points of „FBZ OG“ into circuits 1–12 in channel order, one patch', async () => {
        const container = mount({ w1: ZONES });

        await confirm(openDialog(container), TWELVE);

        expect(patches).toHaveLength(1);
        expect(stored.w1.ventilAnzahl).toBe(12);
        expect(Array.from({ length: 12 }, (_, i) => stored.w1[`ventil${i + 1}`])).toEqual(
            Array.from({ length: 12 }, (_, i) => level(i + 1)),
        );
        expect(stored.w1.ventil8Object).toMatchObject({ _id: level(8), type: 'number', unit: '%', maxValue: 100 });
        expect(rows(container)).toHaveLength(12);
    });

    it('prefills nothing: no zone and no label', async () => {
        const container = mount({ w1: ZONES });

        await confirm(openDialog(container), TWELVE);

        expect(Object.keys(stored.w1).filter(key => /^ventil\d+(Zone|Bezeichnung)$/.test(key))).toEqual([]);
        expect(stored.w1).toMatchObject(ZONES);
    });

    it('appends to existing circuits without touching them', async () => {
        const container = mount({ w1: THREE });

        await confirm(openDialog(container), [level(5), level(4)]);

        expect(patches).toHaveLength(1);
        expect(Object.keys(patches[0]).filter(key => /^ventil[123](\D|$)/.test(key))).toEqual([]);
        expect(stored.w1).toMatchObject({ ...THREE, ventilAnzahl: 5, ventil4: level(4), ventil5: level(5) });
    });

    it('clears what a former circuit left under a new number', async () => {
        const container = mount({ w1: { ...THREE, ventil4Zone: 2, ventil4Bezeichnung: 'old' } });

        await confirm(openDialog(container), [level(4)]);

        expect(stored.w1).not.toHaveProperty('ventil4Zone');
        expect(stored.w1).not.toHaveProperty('ventil4Bezeichnung');
    });

    it('writes nothing when the dialog is cancelled', () => {
        const container = mount({ w1: THREE });
        const props = openDialog(container);

        act(() => props.onClose());

        expect(patches).toEqual([]);
        expect(stored.w1).toEqual(THREE);
    });
});

describe('zones and circuits — the list editor renumbers the circuits’ zones', () => {
    /** Four zones; circuits 1/2 in zone 2, 3 in zone 4, 4 in zone 1. */
    const FOUR: WidgetData = {
        eintragAnzahl: 4,
        bezeichnung1: 'Bath',
        bezeichnung2: 'Office',
        bezeichnung3: 'Kitchen',
        bezeichnung4: 'Hall',
        ventilAnzahl: 4,
        ventil1: level(1),
        ventil1Zone: 2,
        ventil2: level(2),
        ventil2Zone: 2,
        ventil3: level(3),
        ventil3Zone: 4,
        ventil4: level(4),
        ventil4Zone: 1,
    };

    const entryButton = (container: HTMLElement, key: string): HTMLButtonElement | null =>
        container.querySelector<HTMLButtonElement>(`[data-entry-list] button[aria-label="t:${key}"]`);

    it('removing a zone leaves its circuits „nicht belegt“, the later zones’ circuits follow', () => {
        const container = mount({ w1: FOUR });
        click(container.querySelector('[data-entry="2"]'));

        click(entryButton(container, 'heating_eintrag_entfernen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).not.toHaveProperty('ventil1Zone');
        expect(stored.w1).not.toHaveProperty('ventil2Zone');
        expect(stored.w1).toMatchObject({ eintragAnzahl: 3, ventil3Zone: 3, ventil4Zone: 1 });
        expect(zoneSelect(container, 1).textContent).toBe('t:heating_nicht_belegt');
        expect(zoneSelect(container, 3).textContent).toBe('Hall');
    });

    it('moving a zone takes its circuits along', () => {
        const container = mount({ w1: FOUR });

        click(entryButton(container, 'heating_eintrag_runter'));

        expect(stored.w1).toMatchObject({ ventil1Zone: 1, ventil2Zone: 1, ventil3Zone: 4, ventil4Zone: 2 });
        expect(zoneSelect(container, 4).textContent).toBe('Bath');
    });

    it('shows no valve list in a zone’s detail: the circuit list assigns the circuits', () => {
        const container = mount({ w1: FOUR });

        expect(container.querySelectorAll('[data-valve-list]')).toHaveLength(0);
        expect(container.querySelectorAll('[data-circuit-list]')).toHaveLength(1);
    });
});

describe('circuit list — the Ventilzustand of each circuit (stage-3 spec)', () => {
    /** The `VALVE_STATE` data point of circuit (channel) `m` of „FBZ OG“. */
    const valveState = (m: number): string => `${HEATING_TEST_PREFIX}${ANLAGE_FALMOT.id}.${m}.VALVE_STATE`;

    it('shows the Ventilzustand field in every circuit row', () => {
        const container = mount({ w1: THREE });

        expect(
            [1, 2, 3].map(
                m =>
                    circuitList(container).querySelector<HTMLInputElement>(
                        `[data-circuit="${m}"] [data-editor="ventilZustand${m}"]`,
                    ) !== null,
            ),
        ).toEqual([true, true, true]);
    });

    it("prefills each picked circuit's Ventilzustand from its channel in the one patch of the multi-pick", async () => {
        const container = mount({ w1: ZONES });
        click(button(container, 'heating_kreise_mehrfach'));
        const props = dialog.props;
        if (!props) {
            throw new Error('no ID dialog');
        }

        act(() => {
            props.onOk([level(2), level(1)], null);
            props.onClose();
        });
        await vi.waitFor(() => expect(patches.length).toBeGreaterThan(0));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toMatchObject({
            ventilZustand1: valveState(1),
            ventilZustand1Object: { _id: valveState(1) },
            ventilZustand1Zuordnung: { justiert: [4], adaption: [1, 2, 3], stoerung: [5, 6, 7] },
            ventilZustand2: valveState(2),
        });
    });

    it('offers no Ventilzustand per circuit where the type declares its valves without it', () => {
        const container = mount({ w1: THREE }, heatingCircuitListFields({ valveState: false }));

        expect(
            [...circuitList(container).querySelectorAll<HTMLInputElement>('[data-editor]')]
                .map(input => input.dataset.editor ?? '')
                .filter(name => name.startsWith('ventil') && !name.endsWith('Bezeichnung')),
        ).toEqual(['ventil1', 'ventil2', 'ventil3']);
    });

    it('stores no Ventilzustand on a multi-pick where the type declares its valves without it, though each channel has one', async () => {
        const container = mount({ w1: ZONES }, heatingCircuitListFields({ valveState: false }));
        click(button(container, 'heating_kreise_mehrfach'));
        const props = dialog.props;
        if (!props) {
            throw new Error('no ID dialog');
        }

        act(() => {
            props.onOk([level(2), level(1)], null);
            props.onClose();
        });
        await vi.waitFor(() => expect(patches.length).toBeGreaterThan(0));

        expect(stored.w1).toMatchObject({ ventil1: level(1), ventil2: level(2) });
        expect(Object.keys(stored.w1).filter(key => key.startsWith('ventilZustand'))).toEqual([]);
    });

    it('moves a circuit with its Ventilzustand', () => {
        const container = mount({
            w1: { ...THREE, ventilZustand1: valveState(1), ventilZustand1Zuordnung: { stoerung: [5] } },
        });

        click(button(container, 'heating_kreis_runter', 1));

        expect(stored.w1).toMatchObject({ ventilZustand2: valveState(1), ventilZustand2Zuordnung: { stoerung: [5] } });
        expect(stored.w1).not.toHaveProperty('ventilZustand1');
        expect(stored.w1).not.toHaveProperty('ventilZustand1Zuordnung');
    });
});
