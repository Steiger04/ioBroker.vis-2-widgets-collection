/**
 * The time data of adapters as plain objects and states (Nachgebildete Zeitangaben), for the tests of the Zeitpunkte
 * and for the dev-server copy: one description for both (ADR-0131).
 *
 * @module lib/testing/simulatedTimes
 * @remarks
 * Derived from the source code of javascript 10.7.0 (astro), alarmclock 0.0.6, homeconnect, heatingcontrol,
 * mielecloudservice, trashschedule 6.0.0 and open-meteo-weather 3.4.0, not from a running installation. Values are
 * counted from a given „now“ and the server's zone: fixed ones would soon be over. Every level has an object of the
 * type the real adapter gives it (the astro states lie under a `folder`, a trashschedule bin is a `channel` named after
 * the bin), because the prefill on picking recognises data points by their object. Each state names its form and that
 * it is simulated in `common.desc`.
 *
 * The traps of the real ones are in it: a time of day in `val` with the moment in `c`, a `sunset` outside `astro`, a
 * number with a unit that is no duration, a switching time with the unit `hh:mm` beside a duration with the same unit
 * and a timer role (heatingcontrol), a collection day on the server's midnight that stays today until 18:00, „no date“
 * as `0` with `q` 0x02, and the placeholder `--:--` of open-meteo-weather on a day without the event. The remaining
 * time as text (`restdauer.hmm`) writes `H:MM` as mielecloudservice does; its unit `hh:mm` and its role `value.timer`
 * are not miele's, which gives neither: they make it a duration by the hint table. Imports nothing, so that Node runs
 * it as it is.
 */

/** Where the dev-server copy lives. */
export const SIMULATED_TIMES_PREFIX = '0_userdata.0.collection-test-states.zeit-datum.';

const P = SIMULATED_TIMES_PREFIX;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The ids of the states, by what they stand for. */
export const SIMULATED_IDS = {
    astro: { sunset: `${P}astro.sunset`, sunrise: `${P}astro.sunrise` },
    koeder: { sunset: `${P}koeder.sunset`, dauer: `${P}koeder.dauer` },
    zeitpunkte: {
        ms: `${P}zeitpunkte.ms`,
        s: `${P}zeitpunkte.s`,
        iso: `${P}zeitpunkte.iso`,
        isoTag: `${P}zeitpunkte.isoTag`,
        muster: `${P}zeitpunkte.muster`,
        tageszeit: `${P}zeitpunkte.tageszeit`,
        fern: `${P}zeitpunkte.fern`,
        zukunft: `${P}zeitpunkte.zukunft`,
        null: `${P}zeitpunkte.null`,
        null0: `${P}zeitpunkte.null0`,
        unlesbar: `${P}zeitpunkte.unlesbar`,
        platzhalter: `${P}zeitpunkte.platzhalter`,
    },
    restdauer: {
        s: `${P}restdauer.s`,
        min: `${P}restdauer.min`,
        h: `${P}restdauer.h`,
        hmm: `${P}restdauer.hmm`,
        gesamt: `${P}restdauer.gesamt`,
        abgelaufen: `${P}restdauer.abgelaufen`,
        ohneEinheit: `${P}restdauer.ohneEinheit`,
    },
    seit: { fenster: `${P}seit.fenster`, bewegung: `${P}seit.bewegung` },
    heatingcontrol: { zeitpunkt: `${P}heatingcontrol.zeitpunkt`, timer: `${P}heatingcontrol.timer` },
    trashschedule: {
        restmuell: {
            nextDate: `${P}trashschedule.type.restmuell.nextDate`,
            daysLeft: `${P}trashschedule.type.restmuell.daysLeft`,
        },
        papier: {
            nextDate: `${P}trashschedule.type.papier.nextDate`,
            daysLeft: `${P}trashschedule.type.papier.daysLeft`,
        },
        bio: { nextDate: `${P}trashschedule.type.bio.nextDate`, daysLeft: `${P}trashschedule.type.bio.daysLeft` },
        gelb: { nextDate: `${P}trashschedule.type.gelb.nextDate`, daysLeft: `${P}trashschedule.type.gelb.daysLeft` },
        next: `${P}trashschedule.next.date`,
    },
} as const;

/** When the data are written: „now“, and where the server stands. */
export interface SimulatedWhen {
    /** „Now“ in ms. */
    readonly at: number;
    /** The IANA name of the server's zone. */
    readonly zone: string;
}

/** What the host holds of a state; `ts` and `lc` in ms. */
export interface SimulatedState {
    readonly val: unknown;
    readonly ts: number;
    readonly lc: number;
    readonly c?: string;
    readonly q?: number;
}

/** An object as ioBroker stores it. */
export interface SimulatedObject {
    readonly _id: string;
    readonly type: 'folder' | 'channel' | 'state';
    readonly common: Readonly<Record<string, unknown>> & { readonly name: ioBroker.StringOrTranslated };
    readonly native: Readonly<Record<string, never>>;
}

/** One data point: its object and, for a state, what it holds. */
export interface SimulatedTime {
    readonly object: SimulatedObject;
    readonly state?: SimulatedState;
}

/** How far a zone is ahead of UTC at a time, in ms. */
function offsetOf(at: number, zone: string): number {
    const name = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' }).format(at);
    const [, sign, hours, minutes] = /GMT([+-])(\d\d):(\d\d)/.exec(name) ?? ['', '+', '0', '0'];
    return Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes)) * MINUTE;
}

/** What the server's clock shows at a time: `YYYY-MM-DD`, `HH:mm:ss`. */
function clockOf(at: number, zone: string): { date: string; time: string } {
    // Swedish writes date and time as ISO does.
    const [date, time] = new Intl.DateTimeFormat('sv', {
        timeZone: zone,
        dateStyle: 'short',
        timeStyle: 'medium',
    })
        .format(at)
        .split(' ');
    return { date, time };
}

/** The server's midnight of a day counted from today, in ms: how trashschedule writes a collection day. */
function midnightOf({ at, zone }: SimulatedWhen, days: number): number {
    const shown = Date.parse(`${clockOf(at, zone).date}T00:00:00Z`) + days * DAY;
    const near = shown - offsetOf(shown, zone);
    return shown - offsetOf(near, zone);
}

/** A time a whole number of seconds from now, so the written texts match it. */
const fromNow = (at: number, ms: number): number => Math.floor((at + ms) / SECOND) * SECOND;

/** The source code a state is simulated from. */
const SOURCES = {
    javascript: 'javascript 10.7.0',
    alarmclock: 'alarmclock 0.0.6',
    homeconnect: 'homeconnect',
    heatingcontrol: 'heatingcontrol',
    miele: 'mielecloudservice',
    json2iob: 'json2iob',
    trashschedule: 'trashschedule 6.0.0',
    sensor: 'einem Melder mit der Rolle sensor.window bzw. sensor.motion',
    openMeteo: 'open-meteo-weather 3.4.0',
    none: 'keinem Adapter (Köder)',
} as const;

/** A container level. */
const level = (id: string, type: 'folder' | 'channel', name: ioBroker.StringOrTranslated): SimulatedTime => ({
    object: { _id: id, type, common: { name }, native: {} },
});

/** A state with its common and what it holds; `ts` and `lc` are now unless set. */
function state(
    id: string,
    common: Readonly<Record<string, unknown>> & { readonly name: string; readonly type: string },
    source: keyof typeof SOURCES,
    form: string,
    held: Partial<SimulatedState> & { readonly val: unknown },
    at: number,
): SimulatedTime {
    return {
        object: {
            _id: id,
            type: 'state',
            common: {
                role: 'value',
                read: true,
                write: false,
                ...common,
                desc: `${form}; nachgebildet, aus dem Quelltext von ${SOURCES[source]}`,
            },
            native: {},
        },
        state: { ts: at, lc: at, ...held },
    };
}

/** An astro state as javascript writes it: the time of day on the server's clock in `val`, the moment in UTC in `c`. */
function astro(
    id: string,
    key: string,
    moment: number,
    when: SimulatedWhen,
    source: 'javascript' | 'none',
): SimulatedTime {
    return state(
        id,
        { name: `Astro ${key}`, type: 'string', role: 'value' },
        source,
        '`HH:mm:ss` auf der Serveruhr, `c` ISO in UTC',
        { val: clockOf(moment, when.zone).time, c: new Date(moment).toISOString() },
        when.at,
    );
}

/** A collection bin as trashschedule writes it: the server's midnight of the day and the days left. */
function bin(
    key: 'restmuell' | 'papier' | 'bio' | 'gelb',
    name: string,
    days: number | undefined,
    when: SimulatedWhen,
): SimulatedTime[] {
    const ids = SIMULATED_IDS.trashschedule[key];
    const none = days === undefined;
    return [
        level(`${P}trashschedule.type.${key}`, 'channel', name),
        state(
            ids.nextDate,
            { name: `Nächste Abholung - Datum (${name})`, type: 'number', role: 'date' },
            'trashschedule',
            'ms, Mitternacht des Servers; ohne Termin 0 mit q 0x02',
            none ? { val: 0, q: 0x02 } : { val: midnightOf(when, days) },
            when.at,
        ),
        state(
            ids.daysLeft,
            { name: `Nächste Abholung - Tage (${name})`, type: 'number', role: 'value', unit: 'days' },
            'trashschedule',
            'ganze Tage, 0 = heute (bis 18 Uhr); ohne Termin null mit q 0x02',
            none ? { val: null, q: 0x02 } : { val: days },
            when.at,
        ),
    ];
}

/**
 * The data points, levels first.
 *
 * @param when - „Now“ and the zone of the server.
 * @returns Every object, with what each state holds.
 */
export function simulatedTimes(when: SimulatedWhen): SimulatedTime[] {
    const { at, zone } = when;
    const Z = SIMULATED_IDS.zeitpunkte;
    const R = SIMULATED_IDS.restdauer;
    const later = (ms: number): number => fromNow(at, ms);
    return [
        level(`${P}astro`, 'folder', { en: 'Astro times', de: 'Astrozeiten' }),
        astro(SIMULATED_IDS.astro.sunset, 'sunset', later(4 * HOUR), when, 'javascript'),
        astro(SIMULATED_IDS.astro.sunrise, 'sunrise', later(-6 * HOUR), when, 'javascript'),

        level(`${P}koeder`, 'folder', 'Köder'),
        astro(SIMULATED_IDS.koeder.sunset, 'sunset', later(4 * HOUR), when, 'none'),
        state(
            SIMULATED_IDS.koeder.dauer,
            { name: 'Köder: Zahl mit Einheit °C', type: 'number', unit: '°C' },
            'none',
            'Zahl, Einheit keine Dauer',
            { val: 21.5 },
            at,
        ),

        level(`${P}zeitpunkte`, 'folder', 'Zeitpunkt-Formen'),
        state(
            Z.ms,
            { name: 'Zeitpunkt in ms', type: 'number', role: 'value.time' },
            'json2iob',
            'ms, in 3 Std.',
            { val: later(3 * HOUR) },
            at,
        ),
        state(
            Z.s,
            { name: 'Zeitpunkt in s', type: 'number', role: 'value.time' },
            'json2iob',
            's (unter 10¹¹), in 2 Tagen',
            { val: later(2 * DAY) / SECOND },
            at,
        ),
        state(
            Z.iso,
            { name: 'Zeitpunkt als ISO', type: 'string', role: 'date' },
            'json2iob',
            'ISO in UTC, in 9 Tagen',
            { val: new Date(later(9 * DAY)).toISOString() },
            at,
        ),
        state(
            Z.isoTag,
            { name: 'Kalendertag als ISO', type: 'string', role: 'date' },
            'json2iob',
            'ISO ohne Uhrzeit, in 5 Tagen',
            { val: clockOf(midnightOf(when, 5) + HOUR, zone).date },
            at,
        ),
        state(
            Z.muster,
            { name: 'Zeitpunkt als Muster', type: 'string', role: 'text' },
            'json2iob',
            '`DD.MM.YYYY HH:mm` auf der Serveruhr, in 1 Std. 30 Min.',
            { val: patternText(later(90 * MINUTE), zone) },
            at,
        ),
        state(
            Z.tageszeit,
            { name: 'Weckzeit', type: 'string', role: 'text' },
            'alarmclock',
            '`HH:mm` ohne Datum, vor 1 Std. (also morgen wieder)',
            { val: clockOf(later(-HOUR), zone).time.slice(0, 5) },
            at,
        ),
        state(
            Z.fern,
            { name: 'Ferner Zeitpunkt', type: 'number', role: 'value.time' },
            'json2iob',
            'Zahl 1000 → 1970',
            { val: 1000 },
            at,
        ),
        state(
            Z.zukunft,
            { name: 'Zeitpunkt 2099', type: 'string', role: 'date' },
            'json2iob',
            'ISO, 2099',
            { val: '2099-01-01T00:00:00.000Z' },
            at,
        ),
        state(
            Z.null,
            { name: 'Zeitpunkt null', type: 'number', role: 'value.time' },
            'json2iob',
            'null',
            { val: null },
            at,
        ),
        state(Z.null0, { name: 'Zeitpunkt 0', type: 'number', role: 'value.time' }, 'json2iob', '0', { val: 0 }, at),
        state(
            Z.unlesbar,
            { name: 'Zeitpunkt unlesbar', type: 'string', role: 'date' },
            'json2iob',
            'Text, der keine Form hat',
            { val: 'bald' },
            at,
        ),
        state(
            Z.platzhalter,
            { name: 'Mondaufgang ohne Ereignis', type: 'string', role: 'value' },
            'openMeteo',
            'Platzhalter `--:--` an einem Tag ohne Mondereignis',
            { val: '--:--' },
            at,
        ),

        level(`${P}restdauer`, 'folder', 'Restdauern'),
        state(R.s, { name: 'Restzeit in s', type: 'number', unit: 's' }, 'homeconnect', 's, ab ts', { val: 754 }, at),
        state(
            R.min,
            { name: 'Restzeit in min', type: 'number', unit: 'min' },
            'heatingcontrol',
            'min, ab ts',
            { val: 42 },
            at,
        ),
        state(R.h, { name: 'Restzeit in h', type: 'number', unit: 'h' }, 'heatingcontrol', 'h, ab ts', { val: 2 }, at),
        state(
            R.hmm,
            { name: 'Restzeit als H:MM', type: 'string', role: 'value.timer', unit: 'hh:mm' },
            'miele',
            'Text H:MM, ab ts',
            { val: '1:25' },
            at,
        ),
        state(
            R.gesamt,
            { name: 'Gesamtdauer in min', type: 'number', unit: 'min' },
            'heatingcontrol',
            'min, Gesamtdauer zu restdauer.min',
            { val: 90 },
            at,
        ),
        state(
            R.abgelaufen,
            { name: 'Restzeit abgelaufen', type: 'number', unit: 'min' },
            'heatingcontrol',
            '0, seit 20 Min. (lc)',
            { val: 0, lc: later(-20 * MINUTE) },
            at,
        ),
        state(
            R.ohneEinheit,
            { name: 'Restzeit ohne Einheit', type: 'number' },
            'heatingcontrol',
            'Zahl ohne Einheit',
            { val: 30 },
            at,
        ),

        level(`${P}seit`, 'folder', 'seit …'),
        state(
            SIMULATED_IDS.seit.fenster,
            { name: 'Fenster', type: 'boolean', role: 'sensor.window' },
            'sensor',
            'bool, lc vor 3 Tagen',
            { val: true, ts: later(-HOUR), lc: later(-3 * DAY) },
            at,
        ),
        state(
            SIMULATED_IDS.seit.bewegung,
            { name: 'Bewegung', type: 'boolean', role: 'sensor.motion' },
            'sensor',
            'bool, ts jetzt, lc vor 12 Min.',
            { val: false, lc: later(-12 * MINUTE) },
            at,
        ),

        level(`${P}heatingcontrol`, 'folder', 'heatingcontrol (nachgebildet)'),
        state(
            SIMULATED_IDS.heatingcontrol.zeitpunkt,
            { name: 'Schaltzeit einer Periode', type: 'string', role: 'value', unit: 'hh:mm', write: true },
            'heatingcontrol',
            '`HH:mm` ohne Datum, Schaltzeit (Periods.<n>.time), in 2 Std.',
            { val: clockOf(later(2 * HOUR), zone).time.slice(0, 5) },
            at,
        ),
        state(
            SIMULATED_IDS.heatingcontrol.timer,
            {
                name: 'Dauer der Temperaturüberschreibung',
                type: 'string',
                role: 'level.timer',
                unit: 'hh:mm',
                write: true,
            },
            'heatingcontrol',
            '`HH:mm` als Dauer (TemperaturOverrideTime), ab ts',
            { val: '01:30' },
            at,
        ),

        level(`${P}trashschedule`, 'folder', 'trashschedule (nachgebildet)'),
        level(`${P}trashschedule.type`, 'folder', 'Tonnen'),
        ...bin('restmuell', 'Restmüll', 1, when),
        ...bin('papier', 'Papier', 12, when),
        ...bin('bio', 'Biotonne', 0, when),
        ...bin('gelb', 'Gelber Sack', undefined, when),
        level(`${P}trashschedule.next`, 'channel', 'Nächste Abholung'),
        state(
            SIMULATED_IDS.trashschedule.next,
            { name: 'Nächste Abholung - Datum', type: 'number', role: 'date' },
            'trashschedule',
            'ms, Mitternacht des Servers',
            { val: midnightOf(when, 0) },
            at,
        ),
    ];
}

/** A time on the server's clock as `DD.MM.YYYY HH:mm`. */
function patternText(at: number, zone: string): string {
    const { date, time } = clockOf(at, zone);
    return `${date.split('-').reverse().join('.')} ${time.slice(0, 5)}`;
}

/**
 * What the host holds of the states, as a widget's values.
 *
 * @param when - „Now“ and the zone of the server.
 * @returns `<id>.val`, `<id>.ts`, `<id>.lc` and, where set, `<id>.c`, `<id>.q`.
 */
export function simulatedValues(when: SimulatedWhen): Record<string, unknown> {
    return Object.fromEntries(
        simulatedTimes(when).flatMap(({ object, state: held }) =>
            held ? Object.entries(held).map(([field, value]) => [`${object._id}.${field}`, value]) : [],
        ),
    );
}

/** The objects by their ids; they do not change with „now“. */
const OBJECTS: ReadonlyMap<string, SimulatedObject> = new Map(
    simulatedTimes({ at: 0, zone: 'UTC' }).map(({ object }) => [object._id, object]),
);

/**
 * The host's `getObject`, as the prefill on picking asks it: the objects as in the dev server.
 *
 * @param id - The id.
 * @returns The object, or `null` for any other id.
 */
export const simulatedObject = (id: string): Promise<SimulatedObject | null> =>
    Promise.resolve(OBJECTS.get(id) ?? null);
