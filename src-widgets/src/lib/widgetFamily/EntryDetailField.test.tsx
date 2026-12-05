/**
 * The detail hull of a list editor with a field set no family declares: it renders the fields of
 * the selected entry through vis-2's Editor and evaluates `hidden` over every selected widget.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import type React from 'react';

import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';

import { renderComponent, type RenderComponentHandle } from '../testing/testHarness';
import { vis2CommonValues, vis2HostTheme } from '../testing/vis2GroupBody';
import EntryDetailField, { entryDetailGroups } from './EntryDetailField';
import { resetEntrySelection } from './entrySelection';
import { useEntryList } from './useEntryList';

import type { NumberedList } from './numberedList';

/** A list of places: a name and a zone per entry. */
const PLACES: NumberedList = {
    counter: 'ortAnzahl',
    max: 20,
    keysOf: n => [`ort${n}`, `zone${n}`],
};

/**
 * The fields of place n: the name, the zone with a note below it that a widget-wide switch hides,
 * and a zone field the widget can switch off.
 *
 * @param n - The entry number; none for the unnumbered names.
 * @returns The fields, in panel order.
 */
const placeFields = (n?: number): RxWidgetInfoAttributesField[] => {
    const at = n ?? '';
    return [
        { name: `ort${at}`, type: 'text', label: 'place' },
        { name: `zone${at}`, type: 'text', label: 'zone', hidden: (data: WidgetData) => data.zonenAus === true },
        {
            name: `zoneHinweis${at}`,
            type: 'custom',
            label: '',
            hidden: (data: WidgetData) => data.hinweisAus === true,
        },
    ];
};

type HostProps = { widgets: Record<string, WidgetData>; group: number };

/** A stand-in of the list field: selects an entry through the shared selection. */
function ListStandIn({
    data,
    props,
}: {
    data: WidgetData;
    props: RxWidgetInfoCustomComponentProperties;
}): React.JSX.Element {
    const { select } = useEntryList({ list: PLACES, data, props });
    return (
        <button
            data-select="2"
            onClick={() => select(2)}
        />
    );
}

/** The attribute panel around one hull, with a fake Editor that names the field it draws. */
function Host({ widgets, group }: HostProps): React.JSX.Element {
    const ids = Object.keys(widgets);
    const data = ids.length > 1 ? vis2CommonValues(widgets) : widgets[ids[0]];
    const Editor = ({ field, disabled }: { field: { name: string }; disabled?: boolean }): React.ReactNode => (
        <input
            data-editor={field.name}
            disabled={disabled}
            readOnly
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
        <>
            <ListStandIn
                data={data}
                props={props}
            />
            <EntryDetailField
                list={PLACES}
                fieldsOf={placeFields}
                group={group}
                data={data}
                onDataChange={() => undefined}
                props={props}
            />
        </>
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (widgets: Record<string, WidgetData>, group: number): HTMLElement => {
    handle = renderComponent(Host, { widgets, group });
    return handle.container;
};

/** The fields the hull draws, in order, each with a mark when locked. */
const drawn = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLInputElement>('[data-editor]')].map(
        input => `${input.dataset.editor}${input.disabled ? ' (locked)' : ''}`,
    );

const TWO_PLACES: WidgetData = {
    ortAnzahl: 2,
    ort1: 'Berlin',
    zone1: 'Europe/Berlin',
    ort2: 'Tokyo',
    zone2: 'Asia/Tokyo',
};

beforeEach(() => {
    resetEntrySelection();
});

afterEach(() => {
    handle?.unmount();
    handle = undefined;
});

describe('detail hull of a list editor', () => {
    it('groups the fields of an entry per hull: a data field and the custom fields below it', () => {
        expect(entryDetailGroups(placeFields).map(group => group.map(field => field.name))).toEqual([
            ['ort'],
            ['zone', 'zoneHinweis'],
        ]);
    });

    it('draws the fields of the selected entry through the Editor', () => {
        const container = mount({ w1: TWO_PLACES }, 1);

        expect(drawn(container)).toEqual(['zone1', 'zoneHinweis1']);

        act(() => container.querySelector<HTMLButtonElement>('[data-select]')?.click());

        expect(drawn(container)).toEqual(['zone2', 'zoneHinweis2']);
    });

    it('draws nothing without an entry', () => {
        expect(drawn(mount({ w1: { ortAnzahl: 0 } }, 0))).toEqual([]);
    });

    it('leaves out a field only while its hidden rule holds for every selected widget', () => {
        const one = mount({ w1: { ...TWO_PLACES, hinweisAus: true }, w2: TWO_PLACES }, 1);
        expect(drawn(one)).toEqual(['zone1', 'zoneHinweis1']);
        handle?.unmount();

        const all = mount({ w1: { ...TWO_PLACES, hinweisAus: true }, w2: { ...TWO_PLACES, hinweisAus: true } }, 1);
        expect(drawn(all)).toEqual(['zone1']);
        handle?.unmount();

        const lead = mount({ w1: { ...TWO_PLACES, zonenAus: true }, w2: { ...TWO_PLACES, zonenAus: true } }, 1);
        expect(drawn(lead)).toEqual([]);
    });

    it('locks its field and leaves the custom fields out while the selected widgets hold different lists', () => {
        const container = mount({ w1: TWO_PLACES, w2: { ...TWO_PLACES, zone2: 'Asia/Seoul' } }, 1);

        expect(drawn(container)).toEqual(['zone1 (locked)']);
    });
});
