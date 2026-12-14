/**
 * The Stellwert fields of the family (ADR-0142 no. 2–5): for each Stellwert an id field named after it, a stored
 * form beside it and a note below, which Wecker, Zeitraum and Kalender put together; and the lock of „Nur anzeigen“.
 *
 * @module widgets/families/datetime/shared/stellwertFields
 * @remarks
 * The id field is a Hilfs-OID: its pick stores `<name>Object` with `type` and `write` and nothing at the root
 * (ADR-0096). It takes every type, so that the widget can tell a form that does not fit (ADR-0142 no. 9), and the
 * Wochentage also an array (ADR-0132). The pick is the family's `onChange` (as the Zeitpunkte' pick): the shared
 * pick, then the form by the hint table of the Stellwerte and else the object's type (`prefilledForm`), overwriting a
 * set one (ADR-0142 no. 5 with its Nachtrag 2026-12-11) — the shared pick itself fills only unset keys and learns no
 * overwriting.
 * An emptied id or one without an object leaves the form. The Lese-Naht (`core/fields/pickedWidgetData`) reads a missing
 * object or form the same way: through the field's own pick derivation where the kind is fixed, through
 * {@link stellwertPickField} in the type's `dataPickFieldsOf` where the type decides the kind by its data (the
 * Zeitraum by its `art`). A missing Wochentage form, which the hint table finds by the id alone, the handle reads
 * itself, without the object (ADR-0132 Nachtrag 2026-12-11). The form field (`type: 'auto'`, the control of the
 * Zeitpunkte' form) shows only while its id field holds an id, read from the raw data; hiding it deletes nothing.
 * What the note says the widget tells (`widgets/families/datetime/shared/panelReport`, {@link useTellStellwertNote}).
 */
import {
    applyOidChangeAsync,
    commitOidChange,
    createIdField,
    type PickDerivation,
    type PickedObject,
} from '@/core/fields/commonObjectFields';
import { createOnlyDisplayField } from '@/core/fields/fieldFactories';
import { useTellPanel } from './panelReport';
import { noteField } from './PanelNote';
import { FORM_OFFERS, prefilledForm, type FormArt, type FormKind } from './stellwertForms';

import type { AllowedType } from '@/core/state/allowedOidTypes';
import type { OidPickField } from '@/core/fields/pickedWidgetData';
import type { Connection } from '@iobroker/gui-components';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The names of the Stellwerte, as their id fields and notes are named (ADR-0142 no. 2). */
export type StellwertName = 'tageszeit' | 'wochentage' | 'aktiv' | 'von' | 'bis' | 'datum';

/** The kind of a Stellwert's form: fixed, or decided by the widget data (the Zeitraum's `art`); none: not known. */
export type FormKindOf = FormArt | ((data: WidgetData) => FormKind | undefined);

/** Every type a Stellwert's data point may have: the widget tells a type that does not fit, it refuses none. */
const STELLWERT_TYPES: readonly AllowedType[] = ['boolean', 'number', 'string', 'mixed', 'json'];

/** The Wochentage take a real array too (ADR-0132); no other Stellwert is stored as one. */
const WOCHENTAGE_TYPES: readonly AllowedType[] = [...STELLWERT_TYPES, 'array'];

/** The types the id field of a Stellwert accepts. */
const typesOf = (name: StellwertName): readonly AllowedType[] =>
    name === 'wochentage' ? WOCHENTAGE_TYPES : STELLWERT_TYPES;

/** The labels of the id fields: the names of the Stellwerte in the panel and in their notes. */
export const STELLWERT_LABELS: Readonly<Record<StellwertName, string>> = {
    tageszeit: 'datetime_stellwert_tageszeit',
    wochentage: 'datetime_stellwert_wochentage',
    aktiv: 'datetime_stellwert_aktiv',
    von: 'datetime_stellwert_von',
    bis: 'datetime_stellwert_bis',
    datum: 'datetime_stellwert_datum',
};

/** The kinds a form may be of, in the order of the Zeitraum's Arten. */
const ALL_KINDS: readonly FormKind[] = ['kalendertag', 'tageszeit', 'zeitpunkt'];

/** The key of a Stellwert's form. */
const formKey = (name: string): string => `${name}Form`;

/**
 * Whether the id field of a Stellwert holds an id, in the raw data.
 *
 * @param data - The widget data.
 * @param name - The Stellwert.
 * @returns Whether it does.
 */
export const holdsId = (data: WidgetData, name: StellwertName): boolean => {
    const id: unknown = data[name];
    return typeof id === 'string' && id.trim() !== '';
};

/** The kind of a form for the data. */
const kindIn = (kind: FormKindOf, data: WidgetData): FormArt | undefined =>
    typeof kind === 'function' ? kind(data) : kind;

/** The pick derivation of a Stellwert's form: the form as the pick prefills it, for the Lese-Naht. */
const formDerivation = (name: string, kind: FormArt): PickDerivation =>
    Object.assign(
        ({ object }: PickedObject) => ({
            [formKey(name)]: prefilledForm(kind, { id: object._id, type: object.common.type }),
        }),
        { keys: [formKey(name)] },
    );

/**
 * The `onChange` of a Stellwert's id field: the shared pick, then the form as {@link prefilledForm} gives it,
 * overwriting.
 *
 * @param name - The Stellwert.
 * @param kind - The kind of its form; none: it has none.
 * @returns The handler.
 */
const pickStellwert =
    (name: StellwertName, kind: FormKindOf | undefined) =>
    async (
        _field: RxWidgetInfoAttributesField,
        data: WidgetData,
        changeData: (newData: WidgetData) => void,
        socket: Connection,
    ): Promise<void> => {
        await applyOidChangeAsync(socket, data, typesOf(name), name, { inventRange: false });
        const object = data[`${name}Object`] as { type?: unknown } | undefined;
        const formKind = kind === undefined ? undefined : kindIn(kind, data);
        if (object && formKind && holdsId(data, name)) {
            data[formKey(name)] = prefilledForm(formKind, { id: data[name], type: object.type });
        }
        commitOidChange(data, changeData);
    };

/**
 * The id field of a Stellwert as the Lese-Naht reads it in a type's `dataPickFieldsOf`, for a kind the type decides
 * by its data: its pick fills an unset form as the pick prefills it.
 *
 * @param name - The Stellwert.
 * @param kind - The kind of its form for the data at hand.
 * @returns The field.
 */
export const stellwertPickField = (name: StellwertName, kind: FormKind): OidPickField => ({
    name,
    allowedTypes: typesOf(name),
    inventRange: false,
    pickDerivation: formDerivation(name, kind),
});

/**
 * The fields of a Stellwert, in the order of the own group: its id field, its form (for a Tageszeit, a Kalendertag,
 * a Zeitpunkt and Wochentage) and its note.
 *
 * @param name - The Stellwert.
 * @param kind - The kind of its form: fixed, or decided by the data; none for Aktiv.
 * @returns The fields, fresh per call.
 */
export function stellwertFields(name: StellwertName, kind?: FormKindOf): RxWidgetInfoAttributesField[] {
    // A missing Wochentage form needs no object: the handle reads it by the id alone (`useStellwert`).
    const derived = typeof kind === 'string' && kind !== 'wochentage';
    const idField = {
        ...createIdField(name, typesOf(name), {
            inventRange: false,
            ...(derived ? { pickDerivation: formDerivation(name, kind) } : {}),
        }),
        label: STELLWERT_LABELS[name],
        onChange: pickStellwert(name, kind),
    } as RxWidgetInfoAttributesField;
    if (kind === undefined) {
        return [idField, noteField(name)];
    }
    const offers = typeof kind === 'string' ? FORM_OFFERS[kind] : ALL_KINDS.flatMap(each => FORM_OFFERS[each]);
    return [
        idField,
        {
            name: formKey(name),
            type: 'auto',
            label: 'datetime_form',
            options: [...offers],
            noTranslation: true,
            hidden: (data: WidgetData) => !holdsId(data, name),
        },
        noteField(name),
    ];
}

/**
 * Whether a bound Stellwert may be written: its id field holds an id and its stored object does not say
 * `write: false` (the Sperre's rule of the core, ADR-0134 no. 9); an object not stored yet does not lock it.
 *
 * @param data - The raw widget data.
 * @param name - The Stellwert.
 * @returns Whether it may.
 */
export const isWritableStellwert = (data: WidgetData, name: StellwertName): boolean =>
    holdsId(data, name) && (data[`${name}Object`] as { write?: unknown } | undefined)?.write !== false;

/**
 * The shared `onlyDisplay` field of the core with the family's lock (ADR-0142 no. 3): locked and hidden while no
 * Stellwert of the type is bound and writable. Read from the raw data.
 *
 * @param names - The Stellwerte of the type.
 * @returns The field, fresh per call.
 */
export const stellwertOnlyDisplayField = (names: readonly StellwertName[]): RxWidgetInfoAttributesField => ({
    ...createOnlyDisplayField(data => !names.some(name => isWritableStellwert(data, name))),
    // It locks the Mini-Dialog too (spec „Attributpanel“, Hilfetexte).
    tooltip: 'datetime_nur_anzeigen_tooltip',
});

/** What a widget found about one Stellwert, each as the text the panel shows; `false` or none for nothing. */
export interface StellwertNotes {
    /** The form does not fit the object's type or the Art: told at once, once the object is known. */
    readonly formPasstNicht?: string | false;
    /** The value does not read in its form: told after the family's five seconds. */
    readonly unlesbar?: string | false;
    /** The data point is missing or has no value yet: mild, told after the family's five seconds. */
    readonly fehlt?: string | false;
}

/** The order of the note's statements (spec „Attributpanel“): the first that says something is told. */
const NOTE_RANK: readonly (keyof StellwertNotes)[] = ['formPasstNicht', 'unlesbar', 'fehlt'];

/**
 * Tells the panel the note of a Stellwert: at most one statement, the first in rank that says something. Empty and
 * „nicht gespeichert“ are no statements; the types choose what they find, the note keeps the order.
 *
 * @param name - The Stellwert, the topic of its note.
 * @param notes - What the widget found.
 */
export function useTellStellwertNote(name: StellwertName, notes: StellwertNotes): void {
    const told = NOTE_RANK.map(key => notes[key]).find(text => !!text) ?? false;
    useTellPanel(name, told);
}
