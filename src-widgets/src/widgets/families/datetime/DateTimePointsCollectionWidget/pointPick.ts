/**
 * The prefill of an entry of the Zeitpunkte from the object of its data point (ADR-0131): the hint table of the
 * family, the pick in the panel and the same reading for an entry that misses what the pick stores.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointPick
 * @remarks
 * Deutung, form, „from the comment“ and unit are stored, prefilled once when the data point is picked, never guessed
 * at runtime. They come from the object's type, role, `common.unit` and id by the {@link pointPickOf hint table},
 * whose first matching row wins. It recognises a data point by its object, never by the adapter namespace of its id
 * (ADR-0120 Nachtrag „Testgrundlage“):
 * 1. an astro time: the id ends on `astro.<key>` with one of the 14 suncalc keys, type `string` (javascript keeps
 *    the time of day in `val` and the moment in `c`);
 * 2. a collection day: role `date`, type `number`, the id ends on `.nextDate`, `.next.date` or `.nextAfter.date`
 *    (trashschedule writes the server's midnight);
 * 3. a rise or set as a time of day: type `string`, the id ends as a forecast of the sun and the moon names it
 *    ({@link FORECAST_TIMES}) — before row 7, since their role may start with `date` though the text is no ISO text;
 * 4. a time of day: type `string` with the unit `hh:mm` and no timer role (heatingcontrol's switching times,
 *    ADR-0142 Nr. 11);
 * 5. a remaining time: `common.unit` is a duration — `hh:mm` only with a timer role (`level.timer`, `value.timer`),
 *    `ms` only where the role names no point in time (`value.time`, `date…`): a moment counts in ms as well;
 * 6. a point in time as a number, 7. as text with a role starting with `date`;
 * 8. a list of Termine: type `array` or `json`, or text with the role `list` or `json` (ical's `data.table`) — none of
 *    them can be a point in time;
 * 9. else a `zeitpunkt` without a form, unreadable until the user picks one.
 *
 * The pick ({@link pickPointAsync}, the `onChange` of `datenpunkt{n}`) writes all four for the new data point —
 * they belong to it — and the object's name into an empty `bezeichnung{n}`; for the collection day of a bin
 * (`type.<bin>.nextDate`) the bin's name, for a list of Termine none: its row shows the title of the next Termin. A set
 * name stays. The Lese-Naht reads what is missing the same way
 * ({@link pointPickField}, through the shared pick of a list type's numbered fields, `core/fields/pickedWidgetData`): only
 * into unset keys, never a name, nothing written.
 */
import { commitOidChange, loadObjectOrNoneAsync, parentIdOf } from '@/core/fields/commonObjectFields';
import { isUnset } from '@/core/util/fieldDefaults';
import { isBinding } from '@/core/util/usableWidgetData';

import type { AllowedType } from '@/core/state/allowedOidTypes';
import type { PickDerivation, PickedObject } from '@/core/fields/commonObjectFields';
import type { OidPickField } from '@/core/fields/pickedWidgetData';
import type { DurationUnit } from '@/widgets/families/shared/timeFormat';
import type { Connection } from '@iobroker/gui-components';
import type { RxWidgetInfoAttributesField, WidgetData } from '@iobroker/types-vis-2';

/** The keys of suncalc's times, as the javascript adapter names its astro states. */
const SUNCALC_KEYS: readonly string[] = [
    'sunrise',
    'sunset',
    'sunriseEnd',
    'sunsetStart',
    'dawn',
    'dusk',
    'nauticalDawn',
    'nauticalDusk',
    'nightEnd',
    'night',
    'goldenHourEnd',
    'goldenHour',
    'solarNoon',
    'nadir',
];

/** The ends of a collection day's id. */
const COLLECTION_DAY_ENDS = ['.nextDate', '.next.date', '.nextAfter.date'];

/**
 * The ends of the ids under which a forecast writes the rises and sets of a day as a time of day, and the pattern each
 * writes: `….forecast.day0.sunrise` as `HH:mm` (open-meteo-weather), `….Sun_in` as `HH:mm:ss` (daswetter).
 */
const FORECAST_TIMES: readonly (readonly [end: RegExp, form: string])[] = [
    [/\.forecast\.day\d+\.(?:sunrise|sunset|moonrise|moonset|solar_noon)$/, 'HH:mm'],
    [/\.(?:Sun_(?:in|mid|out)|Moon_(?:in|out))$/, 'HH:mm:ss'],
];

/** The units of a duration as adapters write them (in lower case), and the unit stored for each. */
const DURATION_UNITS: Readonly<Record<string, DurationUnit>> = {
    ms: 'ms',
    msec: 'ms',
    milliseconds: 'ms',
    s: 's',
    sec: 's',
    seconds: 's',
    min: 'min',
    minutes: 'min',
    h: 'h',
    hours: 'h',
    'hh:mm': 'h:mm',
};

/** The unit of a duration that is one only with a {@link TIMER_ROLES timer role}; else it names a time of day. */
const CLOCK_UNIT = 'hh:mm';

/** The roles that make the unit `hh:mm` a duration (ADR-0142 Nr. 11). */
const TIMER_ROLES: readonly unknown[] = ['level.timer', 'value.timer'];

/** Whether a role names a point in time: its number in ms is a moment, not a duration. */
const isMomentRole = (role: unknown): boolean =>
    role === 'value.time' || (typeof role === 'string' && role.startsWith('date'));

/** Whether the object holds a list: no point in time reads from it, only Termine. */
const isList = ({ common }: PickObject): boolean =>
    common?.type === 'array' ||
    common?.type === 'json' ||
    (common?.type === 'string' && (common.role === 'list' || common.role === 'json'));

/** What the pick of a data point stores for its entry. */
export interface PointPick {
    readonly deutung: 'zeitpunkt' | 'restdauer' | 'termin';
    readonly ausKommentar: boolean;
    /** None: unreadable until the user picks one. */
    readonly form?: string;
    readonly einheit?: DurationUnit;
}

/** An object as far as the hint table reads it. */
interface PickObject {
    readonly _id: string;
    readonly common?: { readonly type?: unknown; readonly role?: unknown; readonly unit?: unknown };
}

/** Whether the object is an astro time of the javascript adapter. */
const isAstroTime = ({ _id, common }: PickObject): boolean => {
    const parts = _id.split('.');
    return common?.type === 'string' && parts.at(-2) === 'astro' && SUNCALC_KEYS.includes(parts.at(-1) ?? '');
};

/** Whether the object is a collection day as trashschedule writes it. */
const isCollectionDay = ({ _id, common }: PickObject): boolean =>
    common?.role === 'date' && common.type === 'number' && COLLECTION_DAY_ENDS.some(end => _id.endsWith(end));

/** The pattern of a rise or set a forecast writes as a time of day; none for any other object. */
const forecastFormOf = ({ _id, common }: PickObject): string | undefined =>
    common?.type === 'string' ? FORECAST_TIMES.find(([end]) => end.test(_id))?.[1] : undefined;

/** Whether the object is the collection day of one bin, below the bin's own object. */
const isCollectionDayOfBin = (object: PickObject): boolean =>
    isCollectionDay(object) && /\.type\.[^.]+\.nextDate$/.test(object._id);

/**
 * The hint table of the family: what the pick of a data point stores, by its object. The first matching row wins.
 *
 * @param object - The object of the data point.
 * @returns Deutung, „from the comment“ and, where a row gives them, form and unit.
 */
export function pointPickOf(object: PickObject): PointPick {
    const { type, role, unit } = object.common ?? {};
    if (isAstroTime(object)) {
        // The pattern acts once the comment is switched off.
        return { deutung: 'zeitpunkt', ausKommentar: true, form: 'HH:mm:ss' };
    }
    if (isCollectionDay(object)) {
        return { deutung: 'zeitpunkt', ausKommentar: false, form: 'tag' };
    }
    const forecastForm = forecastFormOf(object);
    if (forecastForm) {
        return { deutung: 'zeitpunkt', ausKommentar: false, form: forecastForm };
    }
    const unitKey = typeof unit === 'string' ? unit.trim().toLowerCase() : undefined;
    const clockUnit = unitKey === CLOCK_UNIT && !TIMER_ROLES.includes(role);
    if (clockUnit && type === 'string') {
        return { deutung: 'zeitpunkt', ausKommentar: false, form: 'HH:mm' };
    }
    const einheit = unitKey !== undefined && !clockUnit ? DURATION_UNITS[unitKey] : undefined;
    if (einheit && !(einheit === 'ms' && isMomentRole(role))) {
        return { deutung: 'restdauer', ausKommentar: false, einheit };
    }
    if (type === 'number') {
        return { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' };
    }
    if (type === 'string' && typeof role === 'string' && role.startsWith('date')) {
        return { deutung: 'zeitpunkt', ausKommentar: false, form: 'iso' };
    }
    if (isList(object)) {
        return { deutung: 'termin', ausKommentar: false };
    }
    return { deutung: 'zeitpunkt', ausKommentar: false };
}

/**
 * The keys of entry n a pick stores, with their values; `undefined` where it has none.
 *
 * @param pick - The pick.
 * @param n - The entry number.
 * @returns `deutung{n}`, `ausKommentar{n}`, `form{n}`, `einheit{n}`.
 */
const pickedKeys = (pick: PointPick, n: number): Record<string, unknown> => ({
    [`deutung${n}`]: pick.deutung,
    [`ausKommentar${n}`]: pick.ausKommentar,
    [`form${n}`]: pick.form,
    [`einheit${n}`]: pick.einheit,
});

/** The host language, for an object name with one text per language. */
const editorLanguage = (): string => {
    const host = typeof window === 'undefined' ? undefined : window.visRxWidget;
    return (host as { getLanguage?: () => string } | undefined)?.getLanguage?.() ?? 'en';
};

/**
 * An object name as text, in the language of the editor or else English (as the host's `getText`).
 *
 * @param name - The object's `common.name`.
 * @returns The text, or `''` without a name.
 */
const nameText = (name: unknown): string => {
    if (typeof name === 'string') {
        return name;
    }
    if (!name || typeof name !== 'object') {
        return '';
    }
    const texts = name as Partial<Record<string, string>>;
    return texts[editorLanguage()] || texts.en || '';
};

/** The id a data point field holds, if it holds one: a text that is no binding. */
const pickedIdOf = (value: unknown): string | undefined =>
    typeof value === 'string' && value !== '' && !isBinding(value) ? value : undefined;

/**
 * The `onChange` of `datenpunkt{n}`: the pick of a data point. Writes Deutung, form, „from the comment“ and unit
 * of the new data point — what it has none of goes —, and its name into an empty `bezeichnung{n}`. An id without an
 * object changes nothing.
 *
 * @param field - The id field of entry n.
 * @param data - The widget data with the picked id.
 * @param changeData - vis-2's `changeData`.
 * @param socket - The vis-2 connection.
 */
export async function pickPointAsync(
    field: RxWidgetInfoAttributesField,
    data: WidgetData,
    changeData: (newData: WidgetData) => void,
    socket: Connection,
): Promise<void> {
    const name = field.name ?? '';
    const n = Number(/^datenpunkt(\d+)$/.exec(name)?.[1]);
    const id = pickedIdOf(data[name]);
    const object = n && id ? await loadObjectOrNoneAsync(socket, id) : undefined;
    if (!object) {
        return;
    }
    const next: WidgetData = { ...data };
    const pick = pointPickOf(object);
    for (const [key, value] of Object.entries(pickedKeys(pick, n))) {
        if (value === undefined) {
            delete next[key];
        } else {
            next[key] = value;
        }
    }
    const nameKey = `bezeichnung${n}`;
    if (pick.deutung !== 'termin' && !String(next[nameKey] ?? '').trim()) {
        const bin =
            isCollectionDayOfBin(object) && id ? await loadObjectOrNoneAsync(socket, parentIdOf(id)) : undefined;
        const name = nameText(bin?.common?.name) || nameText(object.common?.name);
        if (name) {
            next[nameKey] = name;
        }
    }
    commitOidChange(next, changeData);
}

/**
 * Whether entry n misses what the pick of its data point stores, as far as it reads it: an unset Deutung, a
 * `zeitpunkt` without a form that does not read the comment, a `restdauer` without a unit.
 *
 * @param data - The widget data.
 * @param n - The entry number.
 * @returns Whether the Lese-Naht reads the object of its data point.
 */
export function missesPick(data: WidgetData, n: number): boolean {
    if (!pickedIdOf(data[`datenpunkt${n}`])) {
        return false;
    }
    const deutung: unknown = data[`deutung${n}`];
    if (isUnset(deutung)) {
        return true;
    }
    if (deutung === 'zeitpunkt') {
        return data[`ausKommentar${n}`] !== true && isUnset(data[`form${n}`]);
    }
    return deutung === 'restdauer' && isUnset(data[`einheit${n}`]);
}

/** Every type a data point may have: the hint table decides what it reads. */
const ANY_TYPE: readonly AllowedType[] = ['boolean', 'number', 'string', 'mixed', 'json', 'array'];

/** The pick fields per entry: the same field for the same name. */
const pickFields = new Map<number, OidPickField>();

/**
 * The data point of entry n as the Lese-Naht reads it (`core/fields/pickedWidgetData`): its pick fills the four keys of the
 * hint table where the data leave them unset, never the name.
 *
 * @param n - The entry number.
 * @returns The field, the same for the same entry.
 */
export function pointPickField(n: number): OidPickField {
    let field = pickFields.get(n);
    if (!field) {
        const derive = (picked: PickedObject): Record<string, unknown> => pickedKeys(pointPickOf(picked.object), n);
        const pickDerivation: PickDerivation = Object.assign(derive, {
            keys: Object.keys(pickedKeys({ deutung: 'zeitpunkt', ausKommentar: false }, n)),
        });
        field = { name: `datenpunkt${n}`, allowedTypes: ANY_TYPE, inventRange: false, pickDerivation };
        pickFields.set(n, field);
    }
    return field;
}
