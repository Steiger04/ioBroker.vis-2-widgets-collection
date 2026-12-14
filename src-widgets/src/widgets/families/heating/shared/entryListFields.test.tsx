/**
 * The list editor of a house type in the attribute panel: the entries with add, clone, remove and
 * move, below them the detail of the selected entry (ADR-0121 with its Nachtrag 2026-11-28,
 * Zustandseditor pattern of ADR-0104).
 *
 * @module widgets/families/heating/shared/entryListFields.test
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
    RxWidgetInfoFieldChangeHandler,
    WidgetData,
} from '@iobroker/types-vis-2';

import {
    AMBIGUOUS_DEVICE,
    HEATING_TEST_PREFIX,
    heatingTestDevices,
    NEUTRAL_DEVICE,
    NEUTRAL_MAINTENANCE_DEVICE,
    STUMP_DEVICE,
} from '@/testing/heatingTestDevices';
import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { vis2CommonValues, Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '@/testing/vis2GroupBody';
import { heatingEntryListFields, type EntryListOptions } from './entryListFields';
import { entryListDeclarationOf, type EntryListDeclaration } from './entryListShape';
import { resetEntrySelection } from '@/widgets/families/shared/entrySelection';
import { floorHeatingBindingFields } from '@/widgets/families/heating/HeatingFloorCollectionWidget/floorHeatingFields';
import { ROOM_THERMOSTAT } from './meaningCatalog';
import { resetOpenCandidates } from './prefillCandidates';
import { roomOverviewBindingFields } from '@/widgets/families/heating/HeatingRoomOverviewCollectionWidget/roomOverviewFields';
import { SERVICE_MESSAGES_ENTRIES, serviceMessagesBindingFields } from './serviceMessagesFields';

/** What the list editor hands the ID dialog, as far as the test reads it. */
interface SelectIdStubProps {
    multiSelect?: boolean;
    customFilter?: unknown;
    onOk: (selected: string | string[] | undefined, name: string | null) => void;
    onClose: () => void;
}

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

type HostProps = {
    widgets: Record<string, WidgetData>;
    options: EntryListOptions | undefined;
    declaration?: EntryListDeclaration<unknown>;
};

/** The attribute panel around the list editor, with vis-2's patch handling. */
function Host({
    widgets: initial,
    options,
    declaration = entryListDeclarationOf(ROOM_THERMOSTAT),
}: HostProps): React.JSX.Element {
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
            fields={heatingEntryListFields(declaration, options) as Vis2PanelField[]}
            data={data}
            stored={Object.values(widgets)}
            onDataChange={onDataChange}
            props={{ ...props, Editor } as RxWidgetInfoCustomComponentProperties}
        />
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (widgets: Record<string, WidgetData>, options?: EntryListOptions): HTMLElement => {
    handle = renderComponent(Host, { widgets, options });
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
    dialog.props = undefined;
    editorFields = {};
    patches = [];
    resetEntrySelection();
    resetOpenCandidates();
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
            'heating_eintraege_mehrfach',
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

describe('list editor — the multi-pick', () => {
    /** Opens the ID dialog of the multi-pick. */
    const openDialog = (container: HTMLElement): SelectIdStubProps => {
        click(button(container, 'heating_eintraege_mehrfach'));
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

    const NEUTRAL_SOLL = at(NEUTRAL_DEVICE.binding.soll);
    const AMBIGUOUS_SOLL = at(AMBIGUOUS_DEVICE.soll);
    const STUMP_SOLL = at(STUMP_DEVICE.binding.soll);

    it('opens a multi-select dialog of number states and closes it', () => {
        const container = mount({ w1: {} });

        const props = openDialog(container);

        expect(props.multiSelect).toBe(true);
        expect(props.customFilter).toEqual({ common: { type: ['number'] } });
        expect(container.ownerDocument.querySelector('[data-select-id]')).not.toBeNull();

        act(() => props.onClose());

        expect(container.ownerDocument.querySelector('[data-select-id]')).toBeNull();
    });

    it('turns three picked set points into three prefilled entries in one patch', async () => {
        const container = mount({ w1: {} });

        await confirm(openDialog(container), [STUMP_SOLL, NEUTRAL_SOLL, AMBIGUOUS_SOLL]);

        expect(patches).toHaveLength(1);
        expect(stored.w1.eintragAnzahl).toBe(3);
        // Natural id order: ambiguous, neutral, stump.
        expect([stored.w1.soll1, stored.w1.soll2, stored.w1.soll3]).toEqual([AMBIGUOUS_SOLL, NEUTRAL_SOLL, STUMP_SOLL]);
        expect(stored.w1.soll2Object).toMatchObject({ _id: NEUTRAL_SOLL });
        expect(stored.w1.luftfeuchte2).toBe(at(NEUTRAL_DEVICE.binding.luftfeuchte));
        expect(stored.w1.ist3).toBe(at(STUMP_DEVICE.binding.ist));
        expect(stored.w1.bezeichnung3).toBeTruthy();
        expect(listed(container)).toHaveLength(3);
        // The first new entry is selected.
        expect(selectedEntry(container)).toBe(1);
    });

    it('appends to an existing list without touching its entries or valves', async () => {
        const container = mount({ w1: THREE });

        await confirm(openDialog(container), [NEUTRAL_SOLL]);

        expect(patches).toHaveLength(1);
        const [patch] = patches;
        expect(Object.keys(patch).filter(key => /^\D+[123](\D|$)/.test(key) || key.startsWith('ventil'))).toEqual([]);
        expect(stored.w1).toMatchObject({ ...THREE, eintragAnzahl: 4 });
        expect(stored.w1.soll4).toBe(NEUTRAL_SOLL);
        expect(stored.w1.luftfeuchte4).toBe(at(NEUTRAL_DEVICE.binding.luftfeuchte));
        expect(selectedEntry(container)).toBe(4);
    });

    it('leaves an ambiguous field of an entry empty and names its candidates in the detail', async () => {
        const container = mount({ w1: {} });

        await confirm(openDialog(container), [NEUTRAL_SOLL, AMBIGUOUS_SOLL]);

        expect(stored.w1.fenster1).toBeUndefined();
        expect(stored.w1.fenster2).toBe(at(NEUTRAL_DEVICE.binding.fenster));
        const boxes = [...container.querySelectorAll('[data-info-box]')].map(box => box.textContent ?? '');
        expect(boxes).toHaveLength(1);
        expect(boxes[0]).toContain('t:heating_fenster');
        for (const candidate of AMBIGUOUS_DEVICE.unresolved.candidates) {
            expect(boxes[0]).toContain(at(candidate));
        }
    });

    describe('the candidates belong to the picked device, whatever number its entry has (ADR-0121 Nachtrag 2026-11-29, K4)', () => {
        /** The prefill notices of the detail. */
        const infoBoxes = (container: HTMLElement): string[] =>
            [...container.querySelectorAll('[data-info-box]')]
                .map(box => box.textContent ?? '')
                .filter(text => text.includes('t:heating_vorfuellen_mehrdeutig'));

        /** Ambiguous as entry 1, neutral as entry 2 (natural id order); entry 1 selected. */
        const pickBoth = async (container: HTMLElement): Promise<void> => {
            await confirm(openDialog(container), [NEUTRAL_SOLL, AMBIGUOUS_SOLL]);
            expect(stored.w1.soll1).toBe(AMBIGUOUS_SOLL);
            expect(infoBoxes(container)).toHaveLength(1);
        };

        it('moved: the entry shows its candidates under its new number', async () => {
            const container = mount({ w1: {} });
            await pickBoth(container);

            click(button(container, 'heating_eintrag_runter'));

            expect([stored.w1.soll2, selectedEntry(container)]).toEqual([AMBIGUOUS_SOLL, 2]);
            expect(infoBoxes(container)).toHaveLength(1);
            expect(infoBoxes(container)[0]).toContain('t:heating_fenster');
            // The entry now at number 1 (neutral) has none.
            click(container.querySelector('[data-entry="1"]'));
            expect(infoBoxes(container)).toEqual([]);
        });

        it('cloned: the copy holds the same device, so it shows the same candidates', async () => {
            const container = mount({ w1: {} });
            await pickBoth(container);

            click(button(container, 'heating_eintrag_klonen'));

            expect([stored.w1.soll2, selectedEntry(container)]).toEqual([AMBIGUOUS_SOLL, 2]);
            expect(infoBoxes(container)).toHaveLength(1);
            click(container.querySelector('[data-entry="1"]'));
            expect(infoBoxes(container)).toHaveLength(1);
        });

        it('an entry before it removed: the entry shows its candidates under its new number', async () => {
            const container = mount({ w1: { ...THREE, eintragAnzahl: 1 } });
            await confirm(openDialog(container), [AMBIGUOUS_SOLL]);
            expect([stored.w1.soll2, selectedEntry(container)]).toEqual([AMBIGUOUS_SOLL, 2]);

            click(container.querySelector('[data-entry="1"]'));
            click(button(container, 'heating_eintrag_entfernen'));

            expect([stored.w1.soll1, selectedEntry(container)]).toEqual([AMBIGUOUS_SOLL, 1]);
            expect(infoBoxes(container)).toHaveLength(1);
        });

        it('removed: no entry left shows its candidates', async () => {
            const container = mount({ w1: {} });
            await pickBoth(container);

            click(button(container, 'heating_eintrag_entfernen'));

            expect(stored.w1.soll1).toBe(NEUTRAL_SOLL);
            expect(infoBoxes(container)).toEqual([]);
        });

        it('renumbered without the list editor (a vis-2 undo): the entry still shows its candidates', async () => {
            const container = mount({ w1: {} });
            await pickBoth(container);
            // The data as an undo hands them back: every key of entries 1 and 2 swapped, no edit of the list.
            const swappedData = Object.fromEntries(
                Object.entries(stored.w1).map(([key, value]) => [
                    key.replace(
                        /^([a-z]+)([12])(?=[A-Z]|$)/,
                        (_all, base: string, n: string) => `${base}${n === '1' ? 2 : 1}`,
                    ),
                    value,
                ]),
            );
            expect(swappedData.soll2).toBe(AMBIGUOUS_SOLL);
            handle?.unmount();

            const swapped = mount({ w1: swappedData });
            click(swapped.querySelector('[data-entry="2"]'));

            expect(infoBoxes(swapped)).toHaveLength(1);
            expect(infoBoxes(swapped)[0]).toContain('t:heating_fenster');
        });

        it('two entries with the same device: the same candidates, each filtered by its own empty fields', async () => {
            const container = mount({ w1: {} });
            await confirm(openDialog(container), [AMBIGUOUS_SOLL]);
            handle?.unmount();

            // Entry 2 holds the device with its field empty, entry 3 with its field chosen.
            const same = mount({
                w1: {
                    ...stored.w1,
                    eintragAnzahl: 3,
                    soll2: AMBIGUOUS_SOLL,
                    soll3: AMBIGUOUS_SOLL,
                    fenster3: 'chosen.0.window',
                },
            });

            expect(infoBoxes(same)).toHaveLength(1);
            click(same.querySelector('[data-entry="2"]'));
            expect(infoBoxes(same)).toHaveLength(1);
            expect(infoBoxes(same)[0]).toContain('t:heating_fenster');
            click(same.querySelector('[data-entry="3"]'));
            expect(infoBoxes(same)).toEqual([]);
        });

        it('an adopted candidate (field set) is no longer named', async () => {
            const container = mount({ w1: {} });
            await confirm(openDialog(container), [AMBIGUOUS_SOLL]);
            handle?.unmount();

            const adopted = mount({ w1: { ...stored.w1, fenster1: at(AMBIGUOUS_DEVICE.unresolved.candidates[0]) } });

            expect(infoBoxes(adopted)).toEqual([]);
        });

        it('stores no candidate in the widget data (ADR-0119)', async () => {
            const container = mount({ w1: {} });
            await pickBoth(container);
            click(button(container, 'heating_eintrag_runter'));

            expect(JSON.stringify(stored.w1)).not.toContain(AMBIGUOUS_DEVICE.unresolved.candidates[0]);
        });
    });

    it('writes nothing when the dialog is cancelled', () => {
        const container = mount({ w1: THREE });
        const props = openDialog(container);

        act(() => props.onClose());

        expect(patches).toEqual([]);
        expect(stored.w1).toEqual(THREE);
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

describe('list editor — the valves in the detail of an entry', () => {
    /** The list editor of the Raumübersicht: the detail lists the valves of the entry's zone. */
    const WITH_VALVES: EntryListOptions = { valves: true };

    /** The valve rows the detail shows, in order (each valve's Ventilzustand field left out). */
    const valveRows = (container: HTMLElement): string[] =>
        [...container.querySelectorAll<HTMLInputElement>('[data-valve-list] [data-editor]')]
            .map(input => input.dataset.editor ?? '')
            .filter(name => /^ventil\d+$/.test(name));

    it('shows in the detail of entry n only the valves with zone n', () => {
        const container = mount({ w1: { ...THREE, ventilAnzahl: 3, ventil3: 'valve.3', ventil3Zone: 2 } }, WITH_VALVES);

        expect(valveRows(container)).toEqual([]);
        click(container.querySelector('[data-entry="2"]'));
        expect(valveRows(container)).toEqual(['ventil1', 'ventil3']);
        click(container.querySelector('[data-entry="3"]'));
        expect(valveRows(container)).toEqual(['ventil2']);
        expect(patches).toEqual([]);
    });

    it('adds a valve to entry n: zone n in the same patch as the valve', () => {
        const container = mount({ w1: THREE }, WITH_VALVES);
        click(container.querySelector('[data-entry="2"]'));

        click(button(container, 'heating_ventil_hinzufuegen'));

        expect(patches).toEqual([{ ventilAnzahl: 3, ventil3: null, ventil3Object: null, ventil3Zone: 2 }]);
        expect(stored.w1).toEqual({ ...THREE, ventilAnzahl: 3, ventil3Zone: 2 });
        expect(valveRows(container)).toEqual(['ventil1', 'ventil3']);
    });

    it('removes a valve of entry n, moving every later valve up, the zones of other entries too', () => {
        const container = mount(
            {
                w1: {
                    ...THREE,
                    ventilAnzahl: 3,
                    ventil3: 'valve.3',
                    ventil3Object: { _id: 'valve.3' },
                    ventil3Zone: 2,
                },
            },
            WITH_VALVES,
        );
        click(container.querySelector('[data-entry="2"]'));

        click(container.querySelectorAll('button[aria-label="t:heating_ventil_entfernen"]')[0]);

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            ...THREE,
            ventilAnzahl: 2,
            ventil1: 'valve.2',
            ventil1Zone: 3,
            ventil2: 'valve.3',
            ventil2Object: { _id: 'valve.3' },
            ventil2Zone: 2,
        });
        expect(valveRows(container)).toEqual(['ventil2']);
    });

    describe('the focus stays in the list editor when a valve is removed', () => {
        /** The remove buttons of the entry's valves, in order. */
        const removeButtons = (container: HTMLElement): HTMLButtonElement[] => [
            ...container.querySelectorAll<HTMLButtonElement>(
                '[data-valve-list] button[aria-label="t:heating_ventil_entfernen"]',
            ),
        ];

        it('on the following valve’s remove, else the previous one’s, else on „Ventil hinzufügen“', () => {
            const container = mount(
                { w1: { ...THREE, ventilAnzahl: 3, ventil3: 'valve.3', ventil3Zone: 2 } },
                WITH_VALVES,
            );
            click(container.querySelector('[data-entry="2"]'));
            click(button(container, 'heating_ventil_hinzufuegen'));
            expect(valveRows(container)).toEqual(['ventil1', 'ventil3', 'ventil4']);

            // The first of three: the following one, now in its place.
            click(removeButtons(container)[0]);
            expect(valveRows(container)).toEqual(['ventil2', 'ventil3']);
            expect(document.activeElement).toBe(removeButtons(container)[0]);

            // The last: the previous one.
            click(removeButtons(container)[1]);
            expect(valveRows(container)).toEqual(['ventil2']);
            expect(document.activeElement).toBe(removeButtons(container)[0]);

            // None left: the add.
            click(removeButtons(container)[0]);
            expect(valveRows(container)).toEqual([]);
            expect(document.activeElement).toBe(button(container, 'heating_ventil_hinzufuegen'));
        });

        it('on the entry list when the last valve without a zone is removed', () => {
            const container = mount({ w1: { ...THREE, ventil2Zone: 9 } }, WITH_VALVES);

            click(container.querySelector('[data-unassigned-valves] button[aria-label="t:heating_ventil_entfernen"]'));

            expect(container.querySelector('[data-unassigned-valves]')).toBeNull();
            expect(document.activeElement).toBe(container.querySelector('[role="listbox"]'));
        });
    });

    it('locks the valves while the selected widgets hold different lists', () => {
        const container = mount({ w1: THREE, w2: { ...THREE, ventil2Zone: 1 } }, WITH_VALVES);
        click(container.querySelector('[data-entry="2"]'));

        expect(button(container, 'heating_ventil_hinzufuegen')?.disabled).toBe(true);
        expect(button(container, 'heating_ventil_entfernen')?.disabled).toBe(true);
        expect(container.querySelector<HTMLInputElement>('[data-valve-list] [data-editor="ventil1"]')?.disabled).toBe(
            true,
        );
    });

    it('offers no Ventilzustand per valve where the type declares its valves without it', () => {
        const container = mount({ w1: THREE }, { valves: true, valveState: false });
        click(container.querySelector('[data-entry="2"]'));
        const editors = [...container.querySelectorAll<HTMLInputElement>('[data-valve-list] [data-editor]')].map(
            input => input.dataset.editor ?? '',
        );

        expect(editors).toEqual(['ventil1']);
    });

    it('shows no valves without entries, and none without the option', () => {
        expect(
            mount({ w1: { ventilAnzahl: 1, ventil1: 'valve.1' } }, WITH_VALVES).querySelector('[data-valve-list]'),
        ).toBeNull();
        handle?.unmount();

        const container = mount({ w1: THREE });
        click(container.querySelector('[data-entry="2"]'));
        expect(container.querySelector('[data-valve-list]')).toBeNull();
        expect(container.querySelector('[data-field="ventilAnzahl"]')).toBeNull();
    });

    describe('the valves without a heating zone, below the entry list', () => {
        /** The block of the valves without a zone; none while every valve has one. */
        const unassigned = (container: HTMLElement): HTMLElement | null =>
            container.querySelector<HTMLElement>('[data-unassigned-valves]');
        /** Its rows: the valve's id. */
        const unassignedRows = (container: HTMLElement): string[] =>
            [...container.querySelectorAll<HTMLElement>('[data-unassigned-valve]')].map(row => row.textContent ?? '');

        it('shows none while every valve belongs to an entry', () => {
            expect(unassigned(mount({ w1: THREE }, WITH_VALVES))).toBeNull();
        });

        it('lists the valves of a removed entry with a hint, and removes one in one patch', () => {
            const container = mount({ w1: THREE }, WITH_VALVES);
            click(container.querySelector('[data-entry="3"]'));
            click(button(container, 'heating_eintrag_entfernen'));
            // Valve 2 belonged to entry 3: it keeps its id, its zone reference is gone (spec rule).
            expect(stored.w1.ventil2).toBe('valve.2');
            expect(stored.w1.ventil2Zone).toBeUndefined();

            const block = unassigned(container)!;
            expect(block.querySelector('[data-info-box]')?.textContent).toBe('t:heating_ventile_ohne_zone');
            expect(unassignedRows(container)).toEqual(['valve.2']);

            patches = [];
            click(block.querySelector('button[aria-label="t:heating_ventil_entfernen"]'));

            expect(patches).toEqual([{ ventilAnzahl: 1, ventil2: null, ventil2Object: null, ventil2Zone: null }]);
            expect(unassigned(container)).toBeNull();
        });

        it('counts a zone reference beyond the entries or none at all as without zone, also without entries', () => {
            const valves = {
                ventilAnzahl: 3,
                ventil1: 'valve.1',
                ventil1Zone: 7,
                ventil2: 'valve.2',
                ventil3: 'valve.3',
            };

            expect(
                unassignedRows(
                    mount({ w1: { ...THREE, ...valves, ventil2Zone: undefined, ventil3Zone: 1 } }, WITH_VALVES),
                ),
            ).toEqual(['valve.1', 'valve.2']);
            handle?.unmount();
            expect(unassignedRows(mount({ w1: valves }, WITH_VALVES))).toEqual(['valve.1', 'valve.2', 'valve.3']);
        });

        it('locks the remove while the selected widgets hold different valves', () => {
            const orphan = { ...THREE, ventil2Zone: 9 };
            const container = mount({ w1: orphan, w2: { ...orphan, ventil2: 'valve.other' } }, WITH_VALVES);

            expect(
                unassigned(container)!.querySelector<HTMLButtonElement>(
                    'button[aria-label="t:heating_ventil_entfernen"]',
                )?.disabled,
            ).toBe(true);
        });

        it('is not part of the Fußbodenheizung, whose circuit list shows unassigned circuits', () => {
            expect(unassigned(mount({ w1: { ...THREE, ventil2Zone: 9 } }))).toBeNull();
        });
    });

    it('is on in the Raumübersicht and off in the Fußbodenheizung, whose circuit list assigns the valves', () => {
        const valveFields = (fields: RxWidgetInfoAttributesField[]): RxWidgetInfoAttributesField[] =>
            fields.filter(field => field.name === 'ventilAnzahl');
        const entryFields = heatingEntryListFields(entryListDeclarationOf(ROOM_THERMOSTAT), WITH_VALVES).map(
            field => field.name,
        );

        expect(valveFields(roomOverviewBindingFields())).toEqual([expect.objectContaining({ type: 'custom' })]);
        // Right after the detail hulls, before the hidden base fields.
        expect(entryFields.indexOf('ventilAnzahl')).toBe(entryFields.indexOf('soll') - 1);
        expect(entryFields[entryFields.indexOf('ventilAnzahl') - 1]).toMatch(/^eintrag:/);
        expect(valveFields(floorHeatingBindingFields())).toHaveLength(1);
        expect(valveFields(heatingEntryListFields(entryListDeclarationOf(ROOM_THERMOSTAT)))).toEqual([]);
    });
});

describe('list editor — a declaration without Heizzonen (stage 3: devices as entries)', () => {
    /** A stand-in list of devices: its own default name, no zone reference of the valves. */
    const DEVICES = entryListDeclarationOf(
        { main: 'erreichbarkeit', meanings: ['erreichbarkeit', 'batterieSchwach'] },
        { defaultName: 'heating_test_device', valveZone: false, readEntry: () => undefined },
    );
    const TWO_DEVICES: WidgetData = {
        eintragAnzahl: 2,
        erreichbarkeit1: 'dev.A.UNREACH',
        bezeichnung1: 'Hall',
        erreichbarkeit2: 'dev.B.UNREACH',
        ventilAnzahl: 1,
        ventil1: 'valve.1',
        ventil1Zone: 2,
    };

    it('names an unnamed entry by the declaration, edits the list and leaves every valve alone', () => {
        const props: HostProps = { widgets: { w1: TWO_DEVICES }, options: undefined, declaration: DEVICES };
        const mounted = renderComponent(Host, props);
        handle = mounted;
        const { container } = mounted;

        expect(listed(container)).toEqual(['1Hall', '2t:heating_test_device|2']);

        click(container.querySelector('[data-entry="1"]'));
        click(button(container, 'heating_eintrag_hoch'));
        expect(patches).toEqual([]);
        click(button(container, 'heating_eintrag_runter'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            eintragAnzahl: 2,
            erreichbarkeit1: 'dev.B.UNREACH',
            erreichbarkeit2: 'dev.A.UNREACH',
            bezeichnung2: 'Hall',
            ventilAnzahl: 1,
            ventil1: 'valve.1',
            ventil1Zone: 2,
        });
        expect(listed(container)).toEqual(['1t:heating_test_device|1', '2Hall']);
        expect(detailFields(container)).toEqual(expect.arrayContaining(['erreichbarkeit2', 'batterieSchwach2']));
    });
});

describe('list editor — the devices of the Servicemeldungen', () => {
    const N_REACH = at(NEUTRAL_DEVICE.binding.erreichbarkeit);
    const P_REACH = at(`neutral-pair${NEUTRAL_DEVICE.binding.erreichbarkeit.slice(NEUTRAL_DEVICE.id.length)}`);
    const M_REACH = at(NEUTRAL_MAINTENANCE_DEVICE.binding.erreichbarkeit);

    /** Mounts the list editor of the Servicemeldungen with the valves of each device. */
    const mountDevices = (widgets: Record<string, WidgetData>): HTMLElement => {
        const props: HostProps = { widgets, options: { valves: true }, declaration: SERVICE_MESSAGES_ENTRIES };
        handle = renderComponent(Host, props);
        return handle.container;
    };

    /** One device as a pick would have stored it. */
    const device = (n: number, name: string): WidgetData => ({
        [`erreichbarkeit${n}`]: `dev.${name}.UNREACH`,
        [`bezeichnung${n}`]: name,
    });

    it('labels its list by devices and names an unnamed one „Gerät n“', () => {
        const container = mountDevices({
            w1: { eintragAnzahl: 2, ...device(1, 'Hall'), erreichbarkeit2: 'dev.B.UNREACH' },
        });

        expect(container.querySelector('[role="listbox"]')?.getAttribute('aria-label')).toBe('t:heating_geraete');
        expect(listed(container)).toEqual(['1Hall', '2t:heating_geraet|2']);
        // Selecting a device writes nothing.
        click(container.querySelector('[data-entry="2"]'));
        expect(selectedEntry(container)).toBe(2);
        expect(patches).toEqual([]);
        expect(serviceMessagesBindingFields().find(field => field.name === 'eintragAnzahl')).toMatchObject({
            label: 'heating_geraete',
        });
    });

    it('turns three picked reachability data points into three prefilled devices in one patch', async () => {
        const container = mountDevices({ w1: {} });
        click(button(container, 'heating_eintraege_mehrfach'));
        act(() => {
            dialog.props!.onOk([N_REACH, M_REACH, P_REACH], null);
            dialog.props!.onClose();
        });
        await vi.waitFor(() => expect(patches.length).toBeGreaterThan(0));

        expect(patches).toHaveLength(1);
        expect(stored.w1.eintragAnzahl).toBe(3);
        // Natural id order: neutral-maintenance, neutral-pair, neutral.
        expect([stored.w1.erreichbarkeit1, stored.w1.erreichbarkeit2, stored.w1.erreichbarkeit3]).toEqual([
            M_REACH,
            P_REACH,
            N_REACH,
        ]);
        // Each prefilled from its own device: the battery beside the reachability, the name.
        expect(stored.w1.batterieSchwach1).toBe(at(NEUTRAL_MAINTENANCE_DEVICE.binding.batterieSchwach));
        expect(stored.w1.batterieSchwach3).toBe(at(NEUTRAL_DEVICE.binding.batterieSchwach));
        expect(stored.w1.erreichbarkeit3Zuordnung).toEqual({ erreichbar: [true], unerreichbar: [false] });
        expect(stored.w1.bezeichnung1).toBe('Neutral maintenance device');
        expect(listed(container)).toHaveLength(3);
    });

    it('removes a device in one patch, renumbering the later devices and their valves’ entry', () => {
        const container = mountDevices({
            w1: {
                eintragAnzahl: 3,
                ...device(1, 'Hall'),
                ...device(2, 'Bath'),
                ...device(3, 'Attic'),
                ventilAnzahl: 2,
                ventil1: 'valve.1',
                ventil1Zone: 2,
                ventil2: 'valve.2',
                ventil2Zone: 3,
            },
        });
        click(container.querySelector('[data-entry="2"]'));

        click(button(container, 'heating_eintrag_entfernen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            eintragAnzahl: 2,
            ...device(1, 'Hall'),
            ...device(2, 'Attic'),
            ventilAnzahl: 2,
            ventil1: 'valve.1',
            ventil2: 'valve.2',
            ventil2Zone: 2,
        });
    });

    it('clones a device without its valves', () => {
        const container = mountDevices({
            w1: { eintragAnzahl: 1, ...device(1, 'Hall'), ventilAnzahl: 1, ventil1: 'valve.1', ventil1Zone: 1 },
        });

        click(button(container, 'heating_eintrag_klonen'));

        expect(stored.w1).toEqual({
            eintragAnzahl: 2,
            ...device(1, 'Hall'),
            ...device(2, 'Hall'),
            ventilAnzahl: 1,
            ventil1: 'valve.1',
            ventil1Zone: 1,
        });
    });
});
