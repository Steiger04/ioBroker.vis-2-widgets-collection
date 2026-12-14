/**
 * The type declaration of every heating type against what its class offers and reads (ADR-0121
 * Nachtrag 2026-11-30, K3): what the fields offer under a numbered name, the Lese-Naht reads too —
 * no `ventilZustand{m}` or entry Bedeutung the assistant can set without the object its pick would
 * have stored — and the Lese-Naht reads nothing the fields do not offer.
 *
 * @module widgets/families/heating/shared/typeDeclarationParity.test
 * @remarks
 * Roster over the registry's heating set: a new type is checked without an entry here. Observed
 * at the class's interface only — the fields of `getWidgetInfo()` and the reading it hands `Generic`
 * (`dataPickFieldsOf`) —, not where the declaration sits. A numbered field is offered by its hidden
 * base id field: the host takes `soll1…99` for ids by that declaration (ADR-0121). In the dom
 * project: the classes pull the panel components and `Generic` needs the host stub.
 */
import { describe, expect, it } from 'vitest';

import type { RxWidgetInfo, WidgetData } from '@iobroker/types-vis-2';

import { heatingWidgets } from '@/widgetsRegistry';
import { ENTRY_LIST, VALVE_LIST } from './meaningCatalog';

import type { DataPickFields } from '@/core/fields/pickedWidgetData';

/** What the roster reads from a widget class. */
interface HeatingClass {
    getWidgetInfo(): RxWidgetInfo;
    dataPickFieldsOf?: DataPickFields;
}

/** What the roster reads from a declared field. */
interface DeclaredField {
    readonly name: string;
    readonly type?: string;
    readonly hidden?: unknown;
}

/** Two entries and two valves: every numbered field has a form for n = 1 and n = 2. */
const COUNTED: WidgetData = { [ENTRY_LIST.counter]: 2, [VALVE_LIST.counter]: 2 };

const load = async (name: string): Promise<HeatingClass> =>
    ((await import(`../${name}/${name}.tsx`)) as { default: HeatingClass }).default;

/**
 * The base names of the numbered id fields a class offers: its hidden id fields. Not the valve's
 * level `ventil`: it is only shown, its pick stores an object no reading needs (no derivation).
 */
const offeredBasesOf = (widgetClass: HeatingClass): string[] =>
    (widgetClass.getWidgetInfo().visAttrs ?? [])
        .flatMap(group => (group.fields ?? []) as unknown as DeclaredField[])
        .filter(({ name, type, hidden }) => {
            const isHidden = typeof hidden === 'function' ? (hidden as (data: WidgetData) => boolean)({}) : hidden;
            return type === 'id' && isHidden === true && name !== VALVE_LIST.field;
        })
        .map(field => field.name);

/** The names the class's Lese-Naht builds from the counted data. */
const readNamesOf = (widgetClass: HeatingClass): string[] =>
    (widgetClass.dataPickFieldsOf?.(COUNTED) ?? []).map(field => field.name);

describe.each(heatingWidgets)('%s: the type declaration — fields and Lese-Naht agree', name => {
    it('reads every numbered field its fields offer, up to the counters', async () => {
        const widgetClass = await load(name);

        const read = readNamesOf(widgetClass);

        for (const base of offeredBasesOf(widgetClass)) {
            expect(read).toEqual(expect.arrayContaining([`${base}1`, `${base}2`]));
        }
    });

    it('reads no numbered field its fields do not offer', async () => {
        const widgetClass = await load(name);
        const offered = offeredBasesOf(widgetClass);

        const unoffered = readNamesOf(widgetClass).filter(read => !offered.includes(read.replace(/\d{1,2}$/, '')));

        expect(unoffered).toEqual([]);
    });
});

describe('the type declaration — the roster sees both kinds of valve list', () => {
    it('offers and reads the Ventilzustand in six types, neither in the Verlauf', async () => {
        const withState = [];
        for (const name of heatingWidgets) {
            const widgetClass = await load(name);
            if (offeredBasesOf(widgetClass).includes('ventilZustand')) {
                withState.push(name);
            }
        }

        expect(withState).toEqual(heatingWidgets.filter(name => name !== 'HeatingHistoryCollectionWidget'));
    });
});
