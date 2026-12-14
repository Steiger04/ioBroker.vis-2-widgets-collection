/**
 * The valve list of the heating binding block: a small counted list `ventil1…ventilN` with
 * `ventil{m}Object` and the counter `ventilAnzahl` (ADR-0119, ADR-0121).
 *
 * @module widgets/families/heating/shared/valveListFields.test
 * @remarks
 * Rendered through the vis-2 custom-field API as the attribute panel does (`Vis2GroupBody`). The
 * test plays vis-2's custom-field branch: a patch goes into every selected widget, `null` deletes
 * the key; `props.Editor` is a fake of vis-2's `Editor` that renders the field it gets and keeps
 * it for the test. The object database is faked; a valve's pick runs the field's own `onChange`
 * (editor seam). Observed: the stored widgets, the DOM, what a pick hands to `changeData`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Texts a test sets in place of the key echo `t:<key>`; cleared after each test. */
const texts = vi.hoisted(() => {
    const overrides: Record<string, string> = {};
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static t(key: string): string {
            return overrides[key] ?? `t:${key}`;
        }
    };
    return overrides;
});

import { act, useEffect, useState } from 'react';
import type React from 'react';

import type { Connection } from '@iobroker/gui-components';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    RxWidgetInfoFieldChangeHandler,
    WidgetData,
} from '@iobroker/types-vis-2';

import { oidPickFieldsOf } from '@/core/fields/pickedWidgetData';
import { ANLAGE_FALMOT, HEATING_TEST_PREFIX, heatingTestDevices } from '@/testing/heatingTestDevices';
import { objectViewOver } from '@/testing/objectView';
import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { vis2CommonValues, Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '@/testing/vis2GroupBody';
import { historyBindingFields } from '@/widgets/families/heating/HeatingHistoryCollectionWidget/historyFields';
import { heatingValveListFields } from './valveListFields';

const VALVE_1 = 'hm-rpc.1.0031A0C9A4F0D2.2.LEVEL';
const VALVE_2 = 'hm-rpc.1.0031A0C9A4F0D2.3.LEVEL';
const VALVE_3 = 'hm-rpc.1.0031A0C9A4F0D2.4.LEVEL';

/** A floor-heating actuator's valve level as the object database holds it. */
const valveObject = (id: string): unknown => ({
    _id: id,
    type: 'state',
    common: { name: 'Level', type: 'number', role: 'level', read: true, write: true, min: 0, max: 1, unit: '%' },
});

const fakeSocket = {
    getObject: (id: string): Promise<unknown> => Promise.resolve(valveObject(id)),
} as unknown as Connection;

/** What the fake Editor got, by field name: the fields vis-2 would render natively. */
let editorFields: Record<string, RxWidgetInfoAttributesField>;

type HostProps = { widgets: Record<string, WidgetData>; fields?: RxWidgetInfoAttributesField[] };

/** The stored widgets after the last patch. */
let stored: Record<string, WidgetData>;

/** The attribute panel around the valve list, with vis-2's patch handling. */
function Host({ widgets: initial, fields = heatingValveListFields() }: HostProps): React.JSX.Element {
    const [widgets, setWidgets] = useState(initial);
    useEffect(() => {
        stored = widgets;
    });
    const ids = Object.keys(widgets);
    const data = ids.length > 1 ? vis2CommonValues(widgets) : widgets[ids[0]];
    const onDataChange = (patch: WidgetData): void =>
        setWidgets(previous =>
            Object.fromEntries(
                Object.entries(previous).map(([id, one]) => {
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
            ),
        );
    const Editor = ({ field }: { field: RxWidgetInfoAttributesField & { name: string } }): React.JSX.Element => {
        editorFields[field.name] = field;
        return (
            <input
                data-editor={field.name}
                readOnly
                value={String(data[field.name] ?? '')}
            />
        );
    };
    const props = {
        context: {
            theme: vis2HostTheme,
            socket: fakeSocket,
            views: { v: { widgets: Object.fromEntries(ids.map(id => [id, { data: widgets[id] }])) } },
        },
        selectedView: 'v',
        selectedWidgets: ids,
        selectedWidget: ids[0],
        Editor,
    } as unknown as RxWidgetInfoCustomComponentProperties;
    return (
        <Vis2GroupBody
            fields={fields as Vis2PanelField[]}
            data={data}
            stored={Object.values(widgets)}
            onDataChange={onDataChange}
            props={props}
        />
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (widgets: Record<string, WidgetData>, fields?: RxWidgetInfoAttributesField[]): HTMLElement => {
    handle = renderComponent(Host, { widgets, ...(fields ? { fields } : {}) });
    return handle.container;
};

/** The names of every native field the panel shows, in order. */
const shownEditors = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLInputElement>('[data-editor]')].map(input => input.dataset.editor ?? '');

/** The ids of the valve rows the panel shows, in order (each valve's Ventilzustand field left out). */
const shownValves = (container: HTMLElement): string[] =>
    shownEditors(container).filter(name => /^ventil\d+$/.test(name));

const click = (element: Element | null): void => {
    if (!element) {
        throw new Error('no such button');
    }
    act(() => {
        (element as HTMLElement).click();
    });
};

const addButton = (container: HTMLElement): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>('button[aria-label="t:heating_ventil_hinzufuegen"]');

const removeButtons = (container: HTMLElement): HTMLButtonElement[] => [
    ...container.querySelectorAll<HTMLButtonElement>('button[aria-label="t:heating_ventil_entfernen"]'),
];

/** Three picked valves, each with its object. */
const THREE_VALVES: WidgetData = {
    ventilAnzahl: 3,
    ventil1: VALVE_1,
    ventil1Object: { _id: VALVE_1 },
    ventil2: VALVE_2,
    ventil2Object: { _id: VALVE_2 },
    ventil3: VALVE_3,
    ventil3Object: { _id: VALVE_3 },
};

beforeEach(() => {
    editorFields = {};
});

afterEach(() => {
    handle?.unmount();
    handle = undefined;
    vi.useRealTimers();
    for (const key of Object.keys(texts)) {
        delete texts[key];
    }
});

describe('valve list — declaration', () => {
    it('declares the base field ventil once, hidden, as an id field the host numbers by its digit rule', () => {
        const base = heatingValveListFields().find(field => field.name === 'ventil') as Vis2PanelField;

        expect((base as { type?: string }).type).toBe('id');
        expect(typeof base.hidden === 'function' && (base.hidden as () => boolean)()).toBe(true);
        expect(oidPickFieldsOf([{ name: 'valves', fields: heatingValveListFields() }])).toEqual([
            { name: 'ventil', allowedTypes: ['number'], inventRange: false },
            { name: 'ventilZustand', allowedTypes: ['boolean', 'number', 'string', 'mixed'], inventRange: false },
        ]);
    });

    it('declares the base field ventilZustand, hidden, so the host subscribes ventilZustand1…99', () => {
        const base = heatingValveListFields().find(field => field.name === 'ventilZustand') as Vis2PanelField;

        expect((base as { type?: string }).type).toBe('id');
        expect(typeof base.hidden === 'function' && (base.hidden as () => boolean)()).toBe(true);
    });

    it('declares no zone reference', () => {
        expect(heatingValveListFields().map(field => field.name)).toEqual(['ventil', 'ventilZustand', 'ventilAnzahl']);
    });
});

describe('valve list — add and remove', () => {
    it('shows one id field per valve, up to the counter', () => {
        const container = mount({ w1: THREE_VALVES });

        expect(shownValves(container)).toEqual(['ventil1', 'ventil2', 'ventil3']);
    });

    it('adds an empty valve and counts it', () => {
        const container = mount({ w1: { ventilAnzahl: 1, ventil1: VALVE_1, ventil1Object: { _id: VALVE_1 } } });

        click(addButton(container));

        expect(stored.w1).toEqual({ ventilAnzahl: 2, ventil1: VALVE_1, ventil1Object: { _id: VALVE_1 } });
        expect(shownValves(container)).toEqual(['ventil1', 'ventil2']);
    });

    it.each([
        { name: 'plain', text: 'Add valve' },
        { name: 'with a quote', text: 'Add "valve"' },
    ])('hands the focus to the add after an add, its text $name', ({ text }) => {
        texts.heating_ventil_hinzufuegen = text;
        const container = mount({ w1: { ventilAnzahl: 1, ventil1: VALVE_1, ventil1Object: { _id: VALVE_1 } } });
        const add = (): HTMLButtonElement | undefined =>
            [...container.querySelectorAll('button')].find(button => button.getAttribute('aria-label') === text);

        click(add() ?? null);

        expect(shownValves(container)).toEqual(['ventil1', 'ventil2']);
        expect(document.activeElement).toBe(add());
    });

    it('adds the first valve to a widget without a counter', () => {
        const container = mount({ w1: {} });

        click(addButton(container));

        expect(stored.w1).toEqual({ ventilAnzahl: 1 });
    });

    it('removes a valve, moving the later valves up with their objects', () => {
        const container = mount({ w1: THREE_VALVES });

        click(removeButtons(container)[0]);

        expect(stored.w1).toEqual({
            ventilAnzahl: 2,
            ventil1: VALVE_2,
            ventil1Object: { _id: VALVE_2 },
            ventil2: VALVE_3,
            ventil2Object: { _id: VALVE_3 },
        });
        expect(shownValves(container)).toEqual(['ventil1', 'ventil2']);
    });

    it('removes the last valve without leaving its object behind', () => {
        const container = mount({ w1: THREE_VALVES });

        click(removeButtons(container)[2]);

        expect(stored.w1).toEqual({
            ventilAnzahl: 2,
            ventil1: VALVE_1,
            ventil1Object: { _id: VALVE_1 },
            ventil2: VALVE_2,
            ventil2Object: { _id: VALVE_2 },
        });
    });

    it('removes a valve, moving the zone references of the later valves up with them', () => {
        const container = mount({ w1: { ...THREE_VALVES, ventil1Zone: 1, ventil2Zone: 2, ventil3Zone: 3 } });

        click(removeButtons(container)[0]);

        expect(stored.w1).toEqual({
            ventilAnzahl: 2,
            ventil1: VALVE_2,
            ventil1Object: { _id: VALVE_2 },
            ventil1Zone: 2,
            ventil2: VALVE_3,
            ventil2Object: { _id: VALVE_3 },
            ventil2Zone: 3,
        });
    });

    it('removes a valve without zone reference, so the next valve does not inherit its zone', () => {
        const container = mount({ w1: { ...THREE_VALVES, ventil1Zone: 1, ventil3Zone: 3 } });

        click(removeButtons(container)[0]);

        expect(stored.w1).toEqual({
            ventilAnzahl: 2,
            ventil1: VALVE_2,
            ventil1Object: { _id: VALVE_2 },
            ventil2: VALVE_3,
            ventil2Object: { _id: VALVE_3 },
            ventil2Zone: 3,
        });
    });

    it('adds an empty valve without a zone reference left over under its number', () => {
        const container = mount({ w1: { ventilAnzahl: 1, ventil1: VALVE_1, ventil2Zone: 4 } });

        click(addButton(container));

        expect(stored.w1).toEqual({ ventilAnzahl: 2, ventil1: VALVE_1 });
    });

    it('locks add and remove while the selected widgets hold different valve lists', () => {
        const container = mount({ w1: THREE_VALVES, w2: { ventilAnzahl: 1, ventil1: VALVE_3 } });

        expect(addButton(container)?.disabled).toBe(true);
        expect(removeButtons(container).every(button => button.disabled)).toBe(true);
        expect(container.querySelector('[data-info-box]')?.textContent).toBe('t:heating_ventile_verschieden');
    });

    it('locks add and remove while the selected widgets hold the same valves with different zone references', () => {
        // A remove writes every key it moves into every selected widget: the first widget's zones too.
        const container = mount({
            w1: { ...THREE_VALVES, ventil1Zone: 1, ventil2Zone: 2, ventil3Zone: 3 },
            w2: { ...THREE_VALVES, ventil1Zone: 2, ventil2Zone: 1, ventil3Zone: 3 },
        });

        expect(addButton(container)?.disabled).toBe(true);
        expect(removeButtons(container).every(button => button.disabled)).toBe(true);
        expect(container.querySelector('[data-info-box]')?.textContent).toBe('t:heating_ventile_verschieden');
    });
});

describe('valve list — editor seam: the pick of a valve', () => {
    it('runs the shared pick for that valve alone: it stores ventil{m}Object, nothing else', async () => {
        vi.useFakeTimers();
        mount({ w1: THREE_VALVES });
        const field = editorFields.ventil2 as RxWidgetInfoAttributesField & {
            onChange: RxWidgetInfoFieldChangeHandler;
        };
        const other = 'hm-rpc.1.0031A0C9A4F0D2.7.LEVEL';
        let emitted: WidgetData | undefined;

        await field.onChange(
            field,
            { ...THREE_VALVES, ventil2: other },
            newData => {
                emitted = newData;
            },
            fakeSocket,
        );
        vi.runAllTimers();

        expect((field as { type?: string }).type).toBe('id');
        expect(emitted).toEqual({
            ...THREE_VALVES,
            ventil2: other,
            ventil2Object: expect.objectContaining({ _id: other, maxValue: 1 }),
        });
    });
});

describe('valve list — Ventilzustand (stage-3 spec)', () => {
    const { objects } = heatingTestDevices();
    /** A data point of the FALMOT's circuit channel `channel` in the installation extract. */
    const falmot = (channel: number, name: string): string =>
        `${HEATING_TEST_PREFIX}${ANLAGE_FALMOT.id}.${channel}.${name}`;
    /** The object database of the installation extract, as the host's socket answers it. */
    const anlageSocket = {
        getObject: (id: string): Promise<unknown> => Promise.resolve(objects[id]),
        getObjectView: (start: string, end: string, type: ioBroker.ObjectType) =>
            objectViewOver(objects)(type, start, end),
    } as unknown as Connection;

    /** Picks `id` into valve `m`'s id field and returns what the pick hands to `changeData`. */
    const pickValve = async (m: number, before: WidgetData, id: string): Promise<WidgetData | undefined> => {
        const field = editorFields[`ventil${m}`] as RxWidgetInfoAttributesField & {
            onChange: RxWidgetInfoFieldChangeHandler;
        };
        let emitted: WidgetData | undefined;
        await field.onChange(
            field,
            { ...before, [`ventil${m}`]: id },
            newData => {
                emitted = newData;
            },
            anlageSocket,
        );
        vi.runAllTimers();
        return emitted;
    };

    it("prefills the Ventilzustand from the picked valve's channel, with its object and Wertezuordnung", async () => {
        vi.useFakeTimers();
        mount({ w1: { ventilAnzahl: 1 } });

        const emitted = await pickValve(1, { ventilAnzahl: 1 }, falmot(1, 'LEVEL'));

        expect(emitted).toMatchObject({
            ventil1: falmot(1, 'LEVEL'),
            ventilZustand1: falmot(1, 'VALVE_STATE'),
            ventilZustand1Object: expect.objectContaining({ _id: falmot(1, 'VALVE_STATE') }),
            // 0 („not available“) stays unmapped: it is no Meldung.
            ventilZustand1Zuordnung: { justiert: [4], adaption: [1, 2, 3], stoerung: [5, 6, 7] },
        });
    });

    it('prefills only an empty Ventilzustand: a bound one stays as it is', async () => {
        vi.useFakeTimers();
        const before: WidgetData = { ventilAnzahl: 1, ventilZustand1: falmot(2, 'VALVE_STATE') };
        mount({ w1: before });

        const emitted = await pickValve(1, before, falmot(1, 'LEVEL'));

        expect(emitted?.ventilZustand1).toBe(falmot(2, 'VALVE_STATE'));
        expect(emitted).not.toHaveProperty('ventilZustand1Zuordnung');
    });

    it('shows the Ventilzustand field per valve, its Wertezuordnung only while it is bound', async () => {
        vi.useFakeTimers();
        mount({ w1: { ventilAnzahl: 2 } });
        const picked = await pickValve(1, { ventilAnzahl: 2 }, falmot(1, 'LEVEL'));
        handle?.unmount();
        vi.useRealTimers();

        const container = mount({ w1: { ...picked, ventilAnzahl: 2 } });

        expect(shownEditors(container)).toEqual(['ventil1', 'ventilZustand1', 'ventil2', 'ventilZustand2']);
        expect(
            [...container.querySelectorAll<HTMLElement>('[data-value-mapping]')].map(one => one.dataset.valueMapping),
        ).toEqual(['ventilZustand1']);
    });

    it('offers the value-list texts in the Wertezuordnung, 0 („not available“) among them though unmapped', async () => {
        vi.useFakeTimers();
        mount({ w1: { ventilAnzahl: 1 } });
        const picked = await pickValve(1, { ventilAnzahl: 1 }, falmot(1, 'LEVEL'));
        handle?.unmount();
        vi.useRealTimers();
        const container = mount({ w1: picked ?? {} });
        const row = (neutral: string): HTMLElement => {
            const found = container.querySelector<HTMLElement>(`[data-neutral-key="${neutral}"]`);
            if (!found) {
                throw new Error(`no row ${neutral}`);
            }
            return found;
        };

        expect([...row('justiert').querySelectorAll('.MuiChip-label')].map(chip => chip.textContent)).toEqual([
            'ADAPTION_DONE',
        ]);
        act(() => {
            const input = row('justiert').querySelector<HTMLInputElement>('input');
            input?.focus();
            input?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
        });
        expect(
            [...document.body.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')].map(
                option => option.textContent,
            ),
        ).toContain('STATE_NOT_AVAILABLE');
    });

    it("removes a valve, moving the later valves' Ventilzustand up with them", () => {
        const container = mount({
            w1: {
                ...THREE_VALVES,
                ventilZustand2: falmot(2, 'VALVE_STATE'),
                ventilZustand2Object: { _id: falmot(2, 'VALVE_STATE') },
                ventilZustand2Zuordnung: { stoerung: [5] },
                ventilZustand3: falmot(3, 'VALVE_STATE'),
            },
        });

        click(removeButtons(container)[0]);

        expect(stored.w1).toEqual({
            ventilAnzahl: 2,
            ventil1: VALVE_2,
            ventil1Object: { _id: VALVE_2 },
            ventilZustand1: falmot(2, 'VALVE_STATE'),
            ventilZustand1Object: { _id: falmot(2, 'VALVE_STATE') },
            ventilZustand1Zuordnung: { stoerung: [5] },
            ventil2: VALVE_3,
            ventil2Object: { _id: VALVE_3 },
            ventilZustand2: falmot(3, 'VALVE_STATE'),
        });
    });
});

describe("valve list — without Ventilzustand (the Verlauf draws only the valves' level)", () => {
    const { objects } = heatingTestDevices();
    const falmot = (channel: number, name: string): string =>
        `${HEATING_TEST_PREFIX}${ANLAGE_FALMOT.id}.${channel}.${name}`;
    const anlageSocket = {
        getObject: (id: string): Promise<unknown> => Promise.resolve(objects[id]),
        getObjectView: (start: string, end: string, type: ioBroker.ObjectType) =>
            objectViewOver(objects)(type, start, end),
    } as unknown as Connection;
    const withoutState = (): RxWidgetInfoAttributesField[] => heatingValveListFields({ valveState: false });

    it("declares the Verlauf's valve list without the base field ventilZustand", () => {
        const names = historyBindingFields().map(field => field.name);

        expect(names).toEqual(expect.arrayContaining(['ventil', 'ventilAnzahl']));
        expect(names).not.toContain('ventilZustand');
        expect(withoutState().map(field => field.name)).toEqual(['ventil', 'ventilAnzahl']);
    });

    it('shows one id field per valve and no Ventilzustand field', () => {
        const container = mount({ w1: THREE_VALVES }, withoutState());

        expect(shownEditors(container)).toEqual(['ventil1', 'ventil2', 'ventil3']);
        expect(container.querySelector('[data-value-mapping]')).toBeNull();
    });

    it("stores no Ventilzustand on a valve's pick, though its channel has one", async () => {
        vi.useFakeTimers();
        mount({ w1: { ventilAnzahl: 1 } }, withoutState());
        const field = editorFields.ventil1 as RxWidgetInfoAttributesField & {
            onChange: RxWidgetInfoFieldChangeHandler;
        };
        let emitted: WidgetData | undefined;

        await field.onChange(
            field,
            { ventilAnzahl: 1, ventil1: falmot(1, 'LEVEL') },
            newData => {
                emitted = newData;
            },
            anlageSocket,
        );
        vi.runAllTimers();

        expect(emitted).toMatchObject({ ventil1: falmot(1, 'LEVEL') });
        expect(Object.keys(emitted ?? {}).filter(key => key.startsWith('ventilZustand'))).toEqual([]);
    });
});
