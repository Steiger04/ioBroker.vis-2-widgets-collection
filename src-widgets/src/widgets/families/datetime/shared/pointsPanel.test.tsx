/**
 * The entries of the Zeitpunkte in the attribute panel: only the fields that act, judged over every selected widget;
 * the label of the Warnschwelle after the Deutung; the note on sources while the list is empty. At the panel seam:
 * the group `entries` in vis-2's group body, with a stand-in for vis-2's `Editor`.
 *
 * @module widgets/families/datetime/shared/pointsPanel.test
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type React from 'react';

import type { RxWidgetInfoCustomComponentProperties, WidgetData } from '@iobroker/types-vis-2';

import '@/testing/hostWidgetClass';
import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { vis2CommonValues, Vis2GroupBody, vis2HostTheme, type Vis2PanelField } from '@/testing/vis2GroupBody';
import { resetEntrySelection } from '@/widgets/families/shared/entrySelection';
import { pointsFieldGroups } from '@/widgets/families/datetime/DateTimePointsCollectionWidget/pointsFields';

const ENTRIES = pointsFieldGroups().find(({ name }) => name === 'entries')?.fields as Vis2PanelField[];

type HostProps = { widgets: Record<string, WidgetData> };

/** The group `entries` of the selected widgets. */
function Host({ widgets }: HostProps): React.JSX.Element {
    const ids = Object.keys(widgets);
    const data = ids.length > 1 ? vis2CommonValues(widgets) : widgets[ids[0]];
    const Editor = ({ field }: { field: { name: string } }): React.ReactNode => (
        <input
            data-editor={field.name}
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
            fields={ENTRIES}
            data={data}
            stored={Object.values(widgets)}
            onDataChange={() => undefined}
            props={props}
        />
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (...widgets: WidgetData[]): HTMLElement => {
    handle = renderComponent(Host, {
        widgets: Object.fromEntries(widgets.map((data, index) => [`w${index + 1}`, data])),
    });
    return handle.container;
};

/** The row of a panel field. */
const rowOf = (container: HTMLElement, name: string): HTMLElement | null =>
    container.querySelector<HTMLElement>(`tr[data-field="${name}"]`);

/** The detail fields the panel shows: a row that stays silent takes no room. */
const shownDetail = (container: HTMLElement): string[] =>
    [...container.querySelectorAll<HTMLElement>('tr[data-field^="eintrag:"]')]
        .filter(row => !row.querySelector('[data-datetime-silent]'))
        .map(row => row.dataset.field?.slice('eintrag:'.length) ?? '');

/** The label the row of the Warnschwelle shows. */
const thresholdLabel = (container: HTMLElement): string | null | undefined =>
    rowOf(container, 'eintrag:warnschwelle')?.querySelector('td [data-datetime-label]')?.textContent;

beforeEach(() => resetEntrySelection());
afterEach(() => {
    handle?.unmount();
    handle = undefined;
});

describe('the detail of an entry', () => {
    it('shows only the fields that act: a row of a hidden field takes no room', () => {
        const container = mount({ eintragAnzahl: 1, datenpunkt1: 'a.b', deutung1: 'aenderung' });

        expect(shownDetail(container)).toEqual([
            'bezeichnung',
            'symbol',
            'datenpunkt',
            'deutung',
            'aufloesung',
            'bedingung',
            'warnschwelle',
        ]);
        expect(rowOf(container, 'eintrag:form')?.querySelector('[data-editor]')).toBeNull();
    });

    it('hides a field only when it acts in none of the selected widgets', () => {
        const container = mount(
            { eintragAnzahl: 1, deutung1: 'aenderung' },
            { eintragAnzahl: 1, deutung1: 'restdauer', warnschwelle1: 5 },
        );

        expect(shownDetail(container)).toEqual([
            'bezeichnung',
            'symbol',
            'datenpunkt',
            'deutung',
            'einheit',
            'gesamtdauer',
            'aufloesung',
            'nachAblauf',
            'bedingung',
            'warnschwelle',
            'warnschwelleEinheit',
        ]);
    });
});

describe('the label of the Warnschwelle', () => {
    it.each<[string, WidgetData[], string]>([
        ['zeitpunkt', [{ deutung1: 'zeitpunkt' }], 'datetime_warnschwelle_noch'],
        ['an unset Deutung', [{}], 'datetime_warnschwelle_noch'],
        ['restdauer', [{ deutung1: 'restdauer' }], 'datetime_warnschwelle_noch'],
        ['termin', [{ deutung1: 'termin' }], 'datetime_warnschwelle_noch'],
        ['aenderung', [{ deutung1: 'aenderung' }], 'datetime_warnschwelle_ab'],
        ['aktualisierung', [{ deutung1: 'aktualisierung' }], 'datetime_warnschwelle_ab'],
        [
            'zeitpunkt and restdauer',
            [{ deutung1: 'zeitpunkt' }, { deutung1: 'restdauer' }],
            'datetime_warnschwelle_noch',
        ],
        ['Deutungen that disagree', [{ deutung1: 'zeitpunkt' }, { deutung1: 'aenderung' }], 'datetime_warnschwelle'],
        ['a bound Deutung', [{ deutung1: '{x.0.d}' }], 'datetime_warnschwelle'],
        ['a Deutung it cannot read', [{ deutung1: 'spaeter' }], 'datetime_warnschwelle'],
    ])('follows %s', (_case, widgets, label) => {
        const container = mount(...widgets.map(data => ({ eintragAnzahl: 1, ...data })));

        expect(thresholdLabel(container)).toBe(label);
    });
});

describe('the line of an entry in the list', () => {
    it.each<[string, WidgetData, string]>([
        ['its data point', { deutung1: 'zeitpunkt', suchwort1: 'Urlaub' }, 'ical.0.data.table'],
        ['of a Termin the Suchwort, too', { deutung1: 'termin', suchwort1: ' Urlaub ' }, 'ical.0.data.table · Urlaub'],
        ['of a Termin without one only the data point', { deutung1: 'termin' }, 'ical.0.data.table'],
    ])('names %s', (_case, data, below) => {
        const container = mount({ eintragAnzahl: 1, datenpunkt1: 'ical.0.data.table', ...data });

        expect(container.querySelector('[data-row-below]')?.textContent?.replace(/[\u200e\u2066-\u2069]/g, '')).toBe(
            below,
        );
    });
});

describe('the note on sources', () => {
    const note = (container: HTMLElement): string | null | undefined =>
        rowOf(container, 'hinweis:quellen')?.textContent;

    it('stands below the empty list, with examples of data points', () => {
        expect(note(mount({ eintragAnzahl: 0 }))).toBe('datetime_quellenhinweis');
    });

    it('stands below a list the data leave uncounted', () => {
        expect(note(mount({}))).toBe('datetime_quellenhinweis');
    });

    it('goes with the first entry', () => {
        expect(note(mount({ eintragAnzahl: 1 }))).toBeUndefined();
    });
});
