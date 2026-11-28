/**
 * The list editor of a house type in the attribute panel: the entries with add, clone, remove and
 * move, below them the detail of the selected entry (ADR-0121 with its Nachtrag 2026-11-28,
 * Zustandseditor pattern of ADR-0104).
 *
 * @module lib/heating/entryListFields.test
 * @remarks
 * Editor seam: the fields rendered through the vis-2 custom-field API as the attribute panel does
 * (`Vis2GroupBody`). The test plays vis-2's custom-field branch — a patch goes into every selected
 * widget, `null` deletes the key — and `props.Editor` is a fake of vis-2's `Editor`: it renders a
 * custom field's component and any other field as an input, and keeps every field it got, so the
 * test can run a field's own `onChange` as vis-2's `applyValue` would. Observed: the stored
 * widgets, the patches, the DOM, what a pick hands to `changeData`.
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

import { act, useEffect, useState } from 'react';
import type React from 'react';

import type { Connection } from '@iobroker/gui-components';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    RxWidgetInfoFieldChangeHandler,
    WidgetData,
} from '@iobroker/types-vis-2';

import { HEATING_TEST_PREFIX, heatingTestDevices, NEUTRAL_DEVICE } from '../testing/heatingTestDevices';
import { renderComponent, type RenderComponentHandle } from '../testing/testHarness';
import { vis2CommonValues, Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '../testing/vis2GroupBody';
import { heatingEntryListFields } from './entryListFields';
import { resetEntrySelection } from './entrySelection';
import { ROOM_THERMOSTAT } from './meaningCatalog';

/** The absolute id of a test-device object. */
const at = (relative: string): string => `${HEATING_TEST_PREFIX}${relative}`;

/** A fake object database over the heating test devices, as the socket's object view answers. */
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

const socket = socketOver(heatingTestDevices().objects);

type ChangeField = RxWidgetInfoAttributesField & { name: string; onChange?: RxWidgetInfoFieldChangeHandler };

/** What the fake Editor got in the last render, by field name. */
let editorFields: Record<string, ChangeField>;
/** The stored widgets after the last patch. */
let stored: Record<string, WidgetData>;
/** Every patch a field wrote. */
let patches: WidgetData[];

type HostProps = { widgets: Record<string, WidgetData> };

/** The attribute panel around the list editor, with vis-2's patch handling. */
function Host({ widgets: initial }: HostProps): React.JSX.Element {
    const [widgets, setWidgets] = useState(initial);
    useEffect(() => {
        stored = widgets;
    });
    const ids = Object.keys(widgets);
    const data = ids.length > 1 ? vis2CommonValues(widgets) : widgets[ids[0]];
    const onDataChange = (patch: WidgetData): void => {
        patches.push(patch);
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
                disabled={disabled}
                readOnly
                value={String(data[field.name] ?? '')}
            />
        );
    };
    return (
        <Vis2GroupBody
            fields={heatingEntryListFields(ROOM_THERMOSTAT) as Vis2PanelField[]}
            data={data}
            stored={Object.values(widgets)}
            onDataChange={onDataChange}
            props={{ ...props, Editor } as RxWidgetInfoCustomComponentProperties}
        />
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (widgets: Record<string, WidgetData>): HTMLElement => {
    handle = renderComponent(Host, { widgets });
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

const button = (container: HTMLElement, key: string): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(`button[aria-label="t:${key}"]`);

/** The entries the list shows, in order. */
const listed = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLElement>('[data-entry]')].map(row => row.textContent ?? '');

/** The selected entry of the list. */
const selectedEntry = (container: HTMLElement): number =>
    Number(container.querySelector<HTMLElement>('[data-entry][aria-selected="true"]')?.dataset.entry ?? 0);

/** The names of the native fields the detail shows. */
const detailFields = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLInputElement>('[data-editor]')].map(input => input.dataset.editor ?? '');

/** One entry as a pick would have stored it. */
const entry = (n: number, name: string): WidgetData => ({
    [`soll${n}`]: `dev.${name}.SET_POINT_TEMPERATURE`,
    [`soll${n}Object`]: { _id: `dev.${name}.SET_POINT_TEMPERATURE` },
    [`bezeichnung${n}`]: name,
});

const THREE: WidgetData = {
    eintragAnzahl: 3,
    ...entry(1, 'Bath'),
    ...entry(2, 'Office'),
    ...entry(3, 'Kitchen'),
    ventilAnzahl: 2,
    ventil1: 'valve.1',
    ventil1Zone: 2,
    ventil2: 'valve.2',
    ventil2Zone: 3,
};

beforeEach(() => {
    editorFields = {};
    patches = [];
    resetEntrySelection();
});

afterEach(() => {
    handle?.unmount();
    handle = undefined;
    vi.useRealTimers();
});

describe('list editor — the list', () => {
    it('lists the entries by their Bezeichnung, an unnamed one by its number', () => {
        const container = mount({ w1: { ...THREE, bezeichnung2: '' } });

        expect(listed(container)).toEqual(['1Bath', '2t:heating_heizzone|2', '3Kitchen']);
        expect(selectedEntry(container)).toBe(1);
    });

    it('adds an entry in one patch: one more counted, the new entry selected', () => {
        const container = mount({ w1: THREE });

        click(button(container, 'heating_eintrag_hinzufuegen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1.eintragAnzahl).toBe(4);
        expect(selectedEntry(container)).toBe(4);
        expect(detailFields(container)).toContain('soll4');
    });

    it('adds the first entry to a fresh widget', () => {
        const container = mount({ w1: {} });

        click(button(container, 'heating_eintrag_hinzufuegen'));

        expect(stored.w1).toEqual({ eintragAnzahl: 1 });
        expect(selectedEntry(container)).toBe(1);
    });

    it('removes the selected entry in one patch, renumbering the later entries and their valves', () => {
        const container = mount({ w1: THREE });
        click(container.querySelector('[data-entry="2"]'));

        click(button(container, 'heating_eintrag_entfernen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            eintragAnzahl: 2,
            ...entry(1, 'Bath'),
            ...entry(2, 'Kitchen'),
            ventilAnzahl: 2,
            ventil1: 'valve.1',
            ventil2: 'valve.2',
            ventil2Zone: 2,
        });
        expect(selectedEntry(container)).toBe(2);
    });

    it('moves the selected entry down and up, each in one patch, the selection following', () => {
        const container = mount({ w1: THREE });
        click(container.querySelector('[data-entry="2"]'));

        click(button(container, 'heating_eintrag_runter'));

        expect(listed(container)).toEqual(['1Bath', '2Kitchen', '3Office']);
        expect(stored.w1).toMatchObject({ ventil1Zone: 3, ventil2Zone: 2 });
        expect(selectedEntry(container)).toBe(3);

        click(button(container, 'heating_eintrag_hoch'));

        expect(patches).toHaveLength(2);
        expect(stored.w1).toEqual(THREE);
        expect(selectedEntry(container)).toBe(2);
    });

    it('offers no move beyond the list', () => {
        const container = mount({ w1: THREE });

        expect(button(container, 'heating_eintrag_hoch')?.disabled).toBe(true);
        expect(button(container, 'heating_eintrag_runter')?.disabled).toBe(false);
    });

    it('clones the selected entry behind it without valves, and selects the copy', () => {
        const container = mount({ w1: THREE });
        click(container.querySelector('[data-entry="2"]'));

        click(button(container, 'heating_eintrag_klonen'));

        expect(patches).toHaveLength(1);
        expect(listed(container)).toEqual(['1Bath', '2Office', '3Office', '4Kitchen']);
        expect(stored.w1).toMatchObject({ ventil1Zone: 2, ventil2Zone: 4 });
        expect(selectedEntry(container)).toBe(3);
    });

    it('locks every edit while the selected widgets hold different lists; the hint is an InfoBox', () => {
        const container = mount({ w1: THREE, w2: { ...THREE, bezeichnung3: 'Hall' } });

        for (const key of [
            'heating_eintrag_hinzufuegen',
            'heating_eintrag_klonen',
            'heating_eintrag_entfernen',
            'heating_eintrag_runter',
        ]) {
            expect(button(container, key)?.disabled, key).toBe(true);
        }
        expect(container.querySelector('[data-info-box]')?.textContent).toBe('t:heating_eintraege_verschieden');
        expect(
            detailFields(container).every(
                name => container.querySelector<HTMLInputElement>(`[data-editor="${name}"]`)?.disabled,
            ),
        ).toBe(true);
    });

    it('edits jointly while the selected widgets hold the same list', () => {
        const container = mount({ w1: THREE, w2: { ...THREE, komfort: 23 } });

        expect(button(container, 'heating_eintrag_hinzufuegen')?.disabled).toBe(false);
        expect(container.querySelector('[data-info-box]')).toBeNull();
    });
});

describe('list editor — the detail of the selected entry', () => {
    it('shows no detail without entries', () => {
        const container = mount({ w1: {} });

        expect(detailFields(container)).toEqual([]);
    });

    it('renders the binding building block of the selected entry through the Editor', () => {
        const container = mount({ w1: { ...THREE, betriebsart2: 'dev.Office.MODE' } });

        click(container.querySelector('[data-entry="2"]'));

        expect(detailFields(container)).toEqual([
            'soll2',
            'bezeichnung2',
            'unterzeile2',
            ...ROOM_THERMOSTAT.meanings.filter(field => field !== 'soll').map(field => `${field}2`),
        ]);
        // The Wertezuordnung of a bound Bedeutung, none of an unbound one.
        expect(Object.keys(editorFields)).toContain('zuordnung:betriebsart2');
        expect(Object.keys(editorFields)).not.toContain('zuordnung:boost2');
    });

    it('switches the entry without writing project data', () => {
        const container = mount({ w1: THREE });

        click(container.querySelector('[data-entry="3"]'));

        expect(patches).toEqual([]);
        expect(detailFields(container)[0]).toBe('soll3');
    });

    it('lets the pick of the set point prefill only the empty fields of that entry', async () => {
        vi.useFakeTimers();
        const container = mount({ w1: { ...THREE, ist2: 'kept.temperature' } });
        click(container.querySelector('[data-entry="2"]'));
        const field = editorFields.soll2;
        const picked = at(NEUTRAL_DEVICE.binding.soll);
        let emitted: WidgetData | undefined;

        await field.onChange?.(
            field,
            { ...stored.w1, soll2: picked },
            newData => {
                emitted = newData;
            },
            socket,
        );
        vi.runAllTimers();

        expect(emitted?.soll2).toBe(picked);
        expect(emitted?.ist2).toBe('kept.temperature');
        expect(emitted?.luftfeuchte2).toBe(at(NEUTRAL_DEVICE.binding.luftfeuchte));
        // The other entries stay as they were.
        expect(emitted?.luftfeuchte1).toBeUndefined();
        expect(emitted?.luftfeuchte3).toBeUndefined();
        expect(emitted?.soll1).toBe(THREE.soll1);
    });
});
