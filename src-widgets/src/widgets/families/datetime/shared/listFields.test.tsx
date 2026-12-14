/**
 * The list field of the date-and-time types in the attribute panel, with two field sets no type
 * declares: entries with a numbered id field, places without one.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useEffect, useState } from 'react';
import type React from 'react';

import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { vis2CommonValues, Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '@/testing/vis2GroupBody';
import { readWidgetData } from '@/testing/widgetReading';
import { resetEntrySelection } from '@/widgets/families/shared/entrySelection';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { familyListFields, type FamilyList } from './listFields';

/** Entries: a name and a data point per entry; the data point is a numbered id field. */
const ENTRIES: FamilyList = {
    list: { counter: 'eintragAnzahl', max: 99, keysOf: n => [`bezeichnung${n}`, `datenpunkt${n}`] },
    counter: { label: 'entries', default: 0 },
    rowText: (entry, data) => {
        const id = String(data[`datenpunkt${entry}`] ?? '');
        return {
            top: String(data[`bezeichnung${entry}`] ?? '') || `Entry ${entry}`,
            below: id || 'no data point',
            belowCut: id ? 'start' : 'end',
        };
    },
    fieldsOf: (n?: number): RxWidgetInfoAttributesField[] => [
        { name: `bezeichnung${n ?? ''}`, type: 'text', label: 'name' },
        { name: `datenpunkt${n ?? ''}`, type: 'id', label: 'data point' },
    ],
};

/** Places: a name and a zone per place, no id field; a fresh widget holds one place. */
const PLACES: FamilyList = {
    list: { counter: 'ortAnzahl', max: 99, keysOf: n => [`bezeichnung${n}`, `zeitzone${n}`] },
    counter: { label: 'places', default: 1 },
    rowText: (entry, data, widgets) => ({
        top: String(data[`bezeichnung${entry}`] ?? '') || `Place ${entry}`,
        below:
            String(data[`zeitzone${entry}`] ?? '') ||
            `as the widget: ${widgets.map(one => String(one.zeitzone ?? '')).join('/')}`,
    }),
    fieldsOf: (n?: number): RxWidgetInfoAttributesField[] => [
        { name: `bezeichnung${n ?? ''}`, type: 'text', label: 'name' },
        { name: `zeitzone${n ?? ''}`, type: 'text', label: 'zone' },
    ],
};

/** The stored widgets after the last patch. */
let stored: Record<string, WidgetData>;
/** Every patch a field wrote. */
let patches: WidgetData[];

type HostProps = { widgets: Record<string, WidgetData>; family: FamilyList; below: Vis2PanelField[] | undefined };

/** The attribute panel around the list field, with vis-2's patch handling and a fake Editor. */
function Host({ widgets: initial, family, below }: HostProps): React.JSX.Element {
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
    const Editor = ({ field, disabled }: { field: { name: string }; disabled?: boolean }): React.ReactNode => (
        <input
            data-editor={field.name}
            disabled={disabled}
            readOnly
            value={String(data[field.name] ?? '')}
        />
    );
    const props = {
        context: {
            theme: vis2HostTheme,
            views: { v: { widgets: Object.fromEntries(ids.map(id => [id, { data: widgets[id] }])) } },
        },
        selectedView: 'v',
        selectedWidgets: ids,
        selectedWidget: ids[0],
        Editor,
    } as unknown as RxWidgetInfoCustomComponentProperties;
    return (
        <Vis2GroupBody
            fields={familyListFields(family, below) as Vis2PanelField[]}
            data={data}
            stored={Object.values(widgets)}
            onDataChange={onDataChange}
            props={props}
        />
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (widgets: Record<string, WidgetData>, family: FamilyList, below?: Vis2PanelField[]): HTMLElement => {
    handle = renderComponent(Host, { widgets, family, below });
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
    container.querySelector<HTMLButtonElement>(`button[aria-label="${key}"]`);

/** Every row as its two lines. */
const rows = (container: HTMLElement): [string, string][] =>
    [...container.querySelectorAll<HTMLElement>('[data-entry]')].map(row => [
        row.querySelector('[data-row-top]')?.textContent ?? '',
        row.querySelector('[data-row-below]')?.textContent ?? '',
    ]);

/** The selected entry of the list. */
const selectedEntry = (container: HTMLElement): number =>
    Number(container.querySelector<HTMLElement>('[data-entry][aria-selected="true"]')?.dataset.entry ?? 0);

/** The numbered fields the detail shows. */
const detailFields = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLInputElement>('[data-editor]')].map(input => input.dataset.editor ?? '');

const THREE_ENTRIES: WidgetData = {
    eintragAnzahl: 3,
    bezeichnung1: 'Bin',
    datenpunkt1: '0_userdata.0.trash.next',
    datenpunkt2: 'javascript.0.astro.sunset',
    bezeichnung3: 'Washer',
};

const TWO_PLACES: WidgetData = {
    ortAnzahl: 2,
    zeitzone: 'Europe/Berlin',
    bezeichnung1: 'Grandma',
    zeitzone1: 'Asia/Tokyo',
};

beforeEach(() => {
    patches = [];
    resetEntrySelection();
});

afterEach(() => {
    handle?.unmount();
    handle = undefined;
});

describe('list field — rows', () => {
    it('shows two lines per entry: the texts the type gives', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);

        expect(rows(container)).toEqual([
            ['Bin', '0_userdata.0.trash.next'],
            ['Entry 2', 'javascript.0.astro.sunset'],
            ['Washer', 'no data point'],
        ]);
        expect(selectedEntry(container)).toBe(1);
    });
});

describe('list field — rows of a list without id field', () => {
    it('hands the row text every selected widget: a place without zone names the widget zone', () => {
        const container = mount({ w1: TWO_PLACES, w2: { ...TWO_PLACES, zeitzone: 'Europe/Paris' } }, PLACES);

        expect(rows(container)).toEqual([
            ['Grandma', 'Asia/Tokyo'],
            ['Place 2', 'as the widget: Europe/Berlin/Europe/Paris'],
        ]);
    });

    it('cuts the lower line at its start only where the type says so', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);
        const below = [...container.querySelectorAll<HTMLElement>('[data-row-below]')];

        expect(below.map(line => line.style.direction || getComputedStyle(line).direction)).toEqual([
            'rtl',
            'rtl',
            'ltr',
        ]);
    });
});

describe('list field — edits', () => {
    it('adds an entry in one patch: one more counted, the new entry selected, its detail shown', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);

        click(button(container, 'datetime_liste_hinzufuegen'));

        expect(patches).toEqual([{ eintragAnzahl: 4, bezeichnung4: null, datenpunkt4: null }]);
        expect(rows(container)[3]).toEqual(['Entry 4', 'no data point']);
        expect(selectedEntry(container)).toBe(4);
        expect(detailFields(container)).toEqual(['bezeichnung4', 'datenpunkt4']);
    });

    it('adds the first entry to an empty list; without entries there is no row and no detail', () => {
        const container = mount({ w1: { eintragAnzahl: 0 } }, ENTRIES);

        expect(rows(container)).toEqual([]);
        expect(detailFields(container)).toEqual([]);

        click(button(container, 'datetime_liste_hinzufuegen'));

        expect(stored.w1).toEqual({ eintragAnzahl: 1 });
        expect(detailFields(container)).toEqual(['bezeichnung1', 'datenpunkt1']);
    });

    it('clones the selected entry behind it and selects the copy', () => {
        const container = mount({ w1: TWO_PLACES }, PLACES);

        click(button(container, 'datetime_liste_klonen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            ortAnzahl: 3,
            zeitzone: 'Europe/Berlin',
            bezeichnung1: 'Grandma',
            zeitzone1: 'Asia/Tokyo',
            bezeichnung2: 'Grandma',
            zeitzone2: 'Asia/Tokyo',
        });
        expect(selectedEntry(container)).toBe(2);
        expect(detailFields(container)).toEqual(['bezeichnung2', 'zeitzone2']);
    });

    it('moves the selected entry down and up, each in one patch; the rows follow the order', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);
        click(container.querySelector('[data-entry="2"]'));

        click(button(container, 'datetime_liste_runter'));

        expect(rows(container).map(([top]) => top)).toEqual(['Bin', 'Washer', 'Entry 3']);
        expect(stored.w1).toEqual({
            eintragAnzahl: 3,
            bezeichnung1: 'Bin',
            datenpunkt1: '0_userdata.0.trash.next',
            bezeichnung2: 'Washer',
            datenpunkt3: 'javascript.0.astro.sunset',
        });
        expect(selectedEntry(container)).toBe(3);

        click(button(container, 'datetime_liste_hoch'));

        expect(patches).toHaveLength(2);
        expect(stored.w1).toEqual(THREE_ENTRIES);
        expect(selectedEntry(container)).toBe(2);
    });

    it('offers no move beyond the list', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);

        expect(button(container, 'datetime_liste_hoch')?.disabled).toBe(true);
        expect(button(container, 'datetime_liste_runter')?.disabled).toBe(false);
    });

    it('removes the selected entry in one patch, the later ones moving up, the next one selected', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);
        click(container.querySelector('[data-entry="1"]'));

        click(button(container, 'datetime_liste_loeschen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1).toEqual({
            eintragAnzahl: 2,
            datenpunkt1: 'javascript.0.astro.sunset',
            bezeichnung2: 'Washer',
        });
        expect(selectedEntry(container)).toBe(1);
        expect(detailFields(container)).toEqual(['bezeichnung1', 'datenpunkt1']);
    });

    it('selects with the keyboard without writing anything', () => {
        const container = mount({ w1: THREE_ENTRIES }, ENTRIES);
        const list = container.querySelector<HTMLElement>('[role="listbox"]');

        act(() => {
            list?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        });

        expect(selectedEntry(container)).toBe(2);
        expect(patches).toEqual([]);
    });
});

describe('list field — the counter as the widget reads it', () => {
    it('counts a counter the widget data leaves unset as its default, as the widget does', () => {
        const container = mount({ w1: { zeitzone: 'Europe/Berlin' } }, PLACES);

        expect(rows(container)).toEqual([['Place 1', 'as the widget: Europe/Berlin']]);
        expect(detailFields(container)).toEqual(['bezeichnung1', 'zeitzone1']);

        click(button(container, 'datetime_liste_hinzufuegen'));

        expect(patches).toEqual([{ ortAnzahl: 2, bezeichnung2: null, zeitzone2: null }]);
    });

    it.each([
        ['a text', 'two'],
        ['a truth value', true],
        ['an emptied one', ''],
    ])('counts a counter that is no number (%s) as its default, as the widget does', (_case, counter) => {
        const container = mount({ w1: { ortAnzahl: counter } }, PLACES);

        expect(rows(container).map(([top]) => top)).toEqual(['Place 1']);
    });

    it.each<[string, unknown, number]>([
        ['a fraction', 2.7, 2],
        ['beyond the limit', 150, 99],
        ['below zero', -2, 0],
    ])('cuts a number (%s) to a whole one within the limit, as the widget does', (_case, counter, count) => {
        const container = mount({ w1: { ortAnzahl: counter } }, PLACES);

        expect(container.querySelectorAll('[data-entry]')).toHaveLength(count);
    });

    it('counts a usable counter as it is, also as a text', () => {
        const container = mount({ w1: { ortAnzahl: '0' } }, PLACES);

        expect(rows(container)).toEqual([]);
        expect(detailFields(container)).toEqual([]);
    });
});

describe('list field — multi-selection', () => {
    it('edits every selected widget with one patch while their lists agree', () => {
        const container = mount({ w1: TWO_PLACES, w2: TWO_PLACES }, PLACES);

        click(button(container, 'datetime_liste_hinzufuegen'));

        expect(patches).toHaveLength(1);
        expect(stored.w1.ortAnzahl).toBe(3);
        expect(stored.w2.ortAnzahl).toBe(3);
        expect(container.querySelector('[data-info-box]')).toBeNull();
    });

    it('locks every edit while the selected widgets hold different lists and says so in an InfoBox', () => {
        const container = mount({ w1: TWO_PLACES, w2: { ...TWO_PLACES, zeitzone2: 'America/Lima' } }, PLACES);

        for (const key of [
            'datetime_liste_hinzufuegen',
            'datetime_liste_klonen',
            'datetime_liste_loeschen',
            'datetime_liste_hoch',
            'datetime_liste_runter',
        ]) {
            expect(button(container, key)?.disabled).toBe(true);
        }
        click(button(container, 'datetime_liste_hinzufuegen')?.parentElement);
        expect(patches).toEqual([]);
        expect(container.querySelector('[data-info-box]')?.textContent).toBe('datetime_liste_verschieden');
        expect(detailFields(container)).toEqual(['bezeichnung1', 'zeitzone1']);
        expect([...container.querySelectorAll<HTMLInputElement>('[data-editor]')].every(input => input.disabled)).toBe(
            true,
        );
    });
});

describe('list field — declaration', () => {
    it('declares the counter with its label and default, then what stands below, then a hull per field', () => {
        const note: Vis2PanelField = { name: 'orte:hinweis', type: 'custom', label: '' };
        const fields = familyListFields(PLACES, [note]);

        expect(fields.map(field => field.name)).toEqual([
            'ortAnzahl',
            'orte:hinweis',
            'eintrag:bezeichnung',
            'eintrag:zeitzone',
        ]);
        expect(fields[0]).toMatchObject({ label: 'places', default: 1, noBinding: true });
        expect(fields.slice(2).map(field => (field as { label?: string }).label)).toEqual(['name', 'zone']);
    });

    it('gives a custom field that stores a value a hull of its own; one that stores nothing joins the field before', () => {
        const zone: Vis2PanelField = {
            name: 'zeitzone',
            type: 'custom',
            label: 'zone',
            storedValue: 'string',
            default: '',
        } as Vis2PanelField;
        const note: Vis2PanelField = { name: 'zone:hinweis', type: 'custom', label: '' };
        const withCustomZone: FamilyList = {
            ...PLACES,
            fieldsOf: (n?: number) => [
                { name: `bezeichnung${n ?? ''}`, type: 'text', label: 'name' },
                { ...zone, name: `zeitzone${n ?? ''}` },
                note,
            ],
        };

        const fields = familyListFields(withCustomZone);

        expect(fields.map(field => field.name)).toEqual(['ortAnzahl', 'eintrag:bezeichnung', 'eintrag:zeitzone']);
        expect(fields.slice(1).map(field => (field as { label?: string }).label)).toEqual(['name', 'zone']);
    });

    it('draws the field below between the list and the detail; the hulls leave with the last entry', () => {
        const note: Vis2PanelField = {
            name: 'orte:hinweis',
            type: 'custom',
            label: '',
            component: () => <p data-note />,
        };
        const container = mount({ w1: TWO_PLACES }, PLACES, [note]);
        const order = [...container.querySelectorAll('tr')].map(row => row.dataset.field);

        expect(order).toEqual(['ortAnzahl', 'orte:hinweis', 'eintrag:bezeichnung', 'eintrag:zeitzone']);

        click(button(container, 'datetime_liste_loeschen'));
        click(button(container, 'datetime_liste_loeschen'));

        expect([...container.querySelectorAll('tr')].map(row => row.dataset.field)).toEqual([
            'ortAnzahl',
            'orte:hinweis',
        ]);
    });

    it.each([
        ['a whole number', 3],
        ['a number as text', '3'],
        ['a fraction', 2.7],
        ['beyond the limit', 150],
        ['below zero', -2],
        ['no number', 'viele'],
    ])('lets the widget count the entries as the panel does, for %s', (_case, counter) => {
        const fields = familyListFields(ENTRIES);
        const read = readWidgetData(fields, { eintragAnzahl: counter }) as WidgetData;

        expect(numberedListCountOf(ENTRIES.list, read)).toBe(
            numberedListCountOf(ENTRIES.list, { eintragAnzahl: counter }),
        );
    });
});
