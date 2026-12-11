/**
 * The Stellwerte of the writing types as plain objects and states (Nachgebildete Stellwerte), for the tests of
 * Wecker, Zeitraum and Kalender and for the dev-server copy: one description for both, row by row as the stage-3
 * spec's table of test data gives them.
 *
 * @module lib/testing/simulatedStellwerte
 * @remarks
 * Values are counted from a given „now“ and the server's zone: fixed days would soon lie in the past. Every state
 * carries `common.type` and `common.write` (the pick and the Sperre read them) and names in `common.desc` its form
 * and that it is simulated („nachgebildet, Form aus …“); the role follows the adapter the form is taken from
 * (alarmclock: `text` for the time, `switch.enable` for Aktiv), else `state`. Every level is a folder. The traps
 * are in it: seconds under a minute form, a time off the minute step, an empty state, Aktiv as text and as a
 * number, Wochentage as a real array, with Cron's 7 and repeats, as unreadable text and as a number. The Echo rows carry
 * the id endings of alexa2 that the pick's hint table recognises (`.Alarm.<id>.time`, `.Reminder.<id>.time`,
 * `.recurringDays`); the Wochentage as codes also on an id the table does not know, writable. The prefill
 * rows of the Zeitpunkte (heatingcontrol's switching time and timer) live in the Nachgebildete Zeitangaben
 * (`lib/testing/simulatedTimes`). Imports nothing but types, so that Node runs it as it is.
 */
import type { SimulatedObject, SimulatedState, SimulatedTime, SimulatedWhen } from './simulatedTimes';

/** Where the dev-server copy lives, beside the Nachgebildete Zeitangaben. */
const P = '0_userdata.0.collection-test-states.zeit-datum.';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The ids of the states, by what they stand for. */
export const SIMULATED_STELLWERT_IDS = {
    wecker: {
        tageszeit: `${P}wecker.tageszeit`,
        minuten: `${P}wecker.minuten`,
        sekunden: `${P}wecker.sekunden`,
        raster: `${P}wecker.raster`,
        leer: `${P}wecker.leer`,
        mixed: `${P}wecker.mixed`,
        nurLesen: `${P}wecker.nurLesen`,
        aktiv: `${P}wecker.aktiv`,
        aktivMixed: `${P}wecker.aktivMixed`,
        aktivZahl: `${P}wecker.aktivZahl`,
    },
    wochentage: {
        werktags: `${P}wochentage.werktags`,
        array: `${P}wochentage.array`,
        cron: `${P}wochentage.cron`,
        keiner: `${P}wochentage.keiner`,
        alle: `${P}wochentage.alle`,
        unlesbar: `${P}wochentage.unlesbar`,
        zahl: `${P}wochentage.zahl`,
        kuerzel: `${P}wochentage.kuerzel`,
    },
    zeitraum: {
        tage: { von: `${P}zeitraum.tage.von`, bis: `${P}zeitraum.tage.bis`, aktiv: `${P}zeitraum.tage.aktiv` },
        tag: { von: `${P}zeitraum.tag.von`, bis: `${P}zeitraum.tag.bis` },
        nacht: {
            von: `${P}zeitraum.nacht.von`,
            bis: `${P}zeitraum.nacht.bis`,
            wochentage: `${P}zeitraum.nacht.wochentage`,
            aktiv: `${P}zeitraum.nacht.aktiv`,
        },
        gleich: { von: `${P}zeitraum.gleich.von`, bis: `${P}zeitraum.gleich.bis` },
        punkte: { von: `${P}zeitraum.punkte.von`, bis: `${P}zeitraum.punkte.bis` },
        iso: { von: `${P}zeitraum.iso.von`, bis: `${P}zeitraum.iso.bis` },
        offen: { von: `${P}zeitraum.offen.von`, bis: `${P}zeitraum.offen.bis` },
    },
    echo: {
        weckzeit: `${P}echo.Alarm.werktags.time`,
        wochentage: `${P}echo.Alarm.werktags.recurringDays`,
        weckzeitMixed: `${P}echo.Alarm.mixed.time`,
        erinnerung: `${P}echo.Reminder.muell.time`,
    },
    kalender: {
        datum: `${P}kalender.datum`,
        tag: `${P}kalender.tag`,
        vergangen: `${P}kalender.vergangen`,
        nurLesen: `${P}kalender.nurLesen`,
        unlesbar: `${P}kalender.unlesbar`,
    },
} as const;

/** How far a zone is ahead of UTC at a time, in ms. */
function offsetOf(at: number, zone: string): number {
    const name = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' }).format(at);
    const [, sign, hours, minutes] = /GMT([+-])(\d\d):(\d\d)/.exec(name) ?? ['', '+', '0', '0'];
    return Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes)) * MINUTE;
}

/** The server's calendar date at a time, as `YYYY-MM-DD`. */
const dateOn = (at: number, zone: string): string =>
    // Swedish writes a date as ISO does.
    new Intl.DateTimeFormat('sv', { timeZone: zone, dateStyle: 'short' }).format(at);

/** The server's date a number of days from today, as `YYYY-MM-DD`. */
const dateFrom = ({ at, zone }: SimulatedWhen, days: number): string =>
    new Date(Date.parse(`${dateOn(at, zone)}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** The server's midnight of a day counted from today, in ms: how a widget in the server's zone writes `tag`. */
function midnightOf(when: SimulatedWhen, days: number): number {
    const shown = Date.parse(`${dateFrom(when, days)}T00:00:00Z`);
    return shown - offsetOf(shown - offsetOf(shown, when.zone), when.zone);
}

/** A moment a whole number of minutes from now, as a widget writes a Zeitpunkt. */
const minutesFrom = (at: number, ms: number): number => Math.floor((at + ms) / MINUTE) * MINUTE;

/** The adapters and sources a form is taken from. */
const SOURCES = {
    alarmclock: 'alarmclock 0.0.6 (Weckzeit als Text)',
    bidcos: 'Homematic BidCos (PARTY_START_TIME, Minuten seit Mitternacht)',
    javascript: 'javascript 10.7.0 (HH:MM:SS)',
    alarmclockAktiv: 'alarmclock 0.0.6 (config.enabled)',
    liste: 'time-switch und dem javascript-Wizard (JSON-Liste, 0 = Sonntag)',
    cron: 'Cron (0–6, 7 = Sonntag)',
    kuerzel: 'RFC 5545 BYDAY, wie alexa2 sie ablegt (Kürzel mit Komma)',
    zeitraum: 'ADR-0137 (Zeitraum; kein Adapter vergibt date.start/date.end)',
    kalender: 'ADR-0137 (Kalendertag des Kalenders)',
    koeder: 'keinem Adapter (Köder)',
    alexa2: 'alexa2 3.28.3 (Echo-Wecker und -Erinnerung, erkannt an der ID-Endung)',
} as const;

/** A folder level. */
const folder = (id: string, name: string): SimulatedTime => ({
    object: { _id: id, type: 'folder', common: { name }, native: {} },
});

/** A writable state with its common and the value it holds; `ts` and `lc` are now. */
function state(
    id: string,
    common: Readonly<Record<string, unknown>> & { readonly name: string; readonly type: string },
    source: keyof typeof SOURCES,
    form: string,
    val: unknown,
    at: number,
): SimulatedTime {
    const object: SimulatedObject = {
        _id: id,
        type: 'state',
        common: {
            role: 'state',
            read: true,
            write: true,
            ...common,
            desc: `${form}; nachgebildet, Form aus ${SOURCES[source]}`,
        },
        native: {},
    };
    const held: SimulatedState = { val, ts: at, lc: at };
    return { object, state: held };
}

/**
 * The data points, levels first.
 *
 * @param when - „Now“ and the zone of the server.
 * @returns Every object, with what each state holds.
 */
export function simulatedStellwerte(when: SimulatedWhen): SimulatedTime[] {
    const { at } = when;
    const W = SIMULATED_STELLWERT_IDS.wecker;
    const T = SIMULATED_STELLWERT_IDS.wochentage;
    const Z = SIMULATED_STELLWERT_IDS.zeitraum;
    const K = SIMULATED_STELLWERT_IDS.kalender;
    const E = SIMULATED_STELLWERT_IDS.echo;
    const time = (name: string): { readonly name: string; readonly type: string; readonly role: string } => ({
        name,
        type: 'string',
        role: 'text',
    });
    const iso = (ms: number): string => new Date(minutesFrom(at, ms)).toISOString();
    return [
        folder(`${P}wecker`, 'Wecker (nachgebildet)'),
        state(W.tageszeit, time('Weckzeit'), 'alarmclock', '`HH:mm`', '06:30', at),
        state(W.minuten, { name: 'Weckzeit in Minuten', type: 'number' }, 'bidcos', '`minuten`', 390, at),
        state(
            W.sekunden,
            { name: 'Weckzeit mit Sekunden', type: 'string' },
            'javascript',
            '`HH:mm:ss`',
            '06:30:15',
            at,
        ),
        state(W.raster, time('Weckzeit neben dem Raster'), 'alarmclock', '`HH:mm`, nicht auf 5 Min.', '06:32', at),
        state(W.leer, time('Weckzeit leer'), 'alarmclock', '`HH:mm`, leer', null, at),
        state(W.mixed, { name: 'Weckzeit mixed', type: 'mixed' }, 'alarmclock', '`HH:mm` in mixed', '06:30', at),
        state(
            W.nurLesen,
            { ...time('Weckzeit nur lesbar'), write: false },
            'alarmclock',
            '`HH:mm`, nicht beschreibbar',
            '06:30',
            at,
        ),
        state(
            W.aktiv,
            { name: 'Wecker aktiv', type: 'boolean', role: 'switch.enable' },
            'alarmclockAktiv',
            'Wahrheitswert',
            false,
            at,
        ),
        state(
            W.aktivMixed,
            { name: 'Wecker aktiv als Text', type: 'mixed', role: 'switch.enable' },
            'alarmclockAktiv',
            'Text "true" in mixed',
            'true',
            at,
        ),
        state(
            W.aktivZahl,
            { name: 'Wecker aktiv als Zahl', type: 'number' },
            'koeder',
            'Zahl 1, Typ passt nicht zu Aktiv',
            1,
            at,
        ),

        folder(`${P}wochentage`, 'Wochentage (nachgebildet)'),
        state(T.werktags, { name: 'Werktags', type: 'string' }, 'liste', 'JSON-Text', '[1,2,3,4,5]', at),
        state(T.array, { name: 'Wochenende als Array', type: 'array' }, 'liste', 'echtes Array', [0, 6], at),
        state(
            T.cron,
            { name: 'Wochentage nach Cron', type: 'string' },
            'cron',
            'JSON-Text mit 7 und Dublette',
            '[7,1,1]',
            at,
        ),
        state(T.keiner, { name: 'An keinem Tag', type: 'string' }, 'liste', 'JSON-Text, leere Liste', '[]', at),
        state(T.alle, { name: 'Alle Tage', type: 'json' }, 'liste', 'JSON-Text in json', '[0,1,2,3,4,5,6]', at),
        state(T.unlesbar, { name: 'Wochentage unlesbar', type: 'string' }, 'koeder', 'Text ohne Liste', 'Mo-Fr', at),
        state(
            T.kuerzel,
            { name: 'Wochentage als Kürzel', type: 'string' },
            'kuerzel',
            'Kürzel, beschreibbar',
            'MO,WE,FR',
            at,
        ),
        state(
            T.zahl,
            { name: 'Wochentage als Zahl', type: 'number' },
            'koeder',
            'Zahl (Bitmaske), Typ passt nicht',
            31,
            at,
        ),

        folder(`${P}zeitraum`, 'Zeitraum (nachgebildet)'),
        folder(`${P}zeitraum.tage`, 'Kalendertage als Text'),
        state(
            Z.tage.von,
            { name: 'Urlaub von', type: 'string' },
            'zeitraum',
            '`YYYY-MM-DD`, gestern',
            dateFrom(when, -1),
            at,
        ),
        state(
            Z.tage.bis,
            { name: 'Urlaub bis', type: 'string' },
            'zeitraum',
            '`YYYY-MM-DD`, morgen',
            dateFrom(when, 1),
            at,
        ),
        state(
            Z.tage.aktiv,
            { name: 'Urlaub aktiv', type: 'boolean', role: 'switch.enable' },
            'alarmclockAktiv',
            'Wahrheitswert',
            true,
            at,
        ),
        folder(`${P}zeitraum.tag`, 'Kalendertage als Zahl'),
        state(
            Z.tag.von,
            { name: 'Abwesend von (Tag)', type: 'number' },
            'zeitraum',
            '`tag`, Mitternacht des Servers in 3 Tagen',
            midnightOf(when, 3),
            at,
        ),
        state(
            Z.tag.bis,
            { name: 'Abwesend bis (Tag)', type: 'number' },
            'zeitraum',
            '`tag`, Mitternacht des Servers in 5 Tagen',
            midnightOf(when, 5),
            at,
        ),
        folder(`${P}zeitraum.nacht`, 'Tageszeiten über Mitternacht'),
        state(Z.nacht.von, time('Nachtruhe von'), 'alarmclock', '`HH:mm`', '22:00', at),
        state(Z.nacht.bis, time('Nachtruhe bis'), 'alarmclock', '`HH:mm`', '06:00', at),
        state(
            Z.nacht.wochentage,
            { name: 'Nachtruhe an', type: 'string' },
            'liste',
            'JSON-Text, Mo–Fr',
            '[1,2,3,4,5]',
            at,
        ),
        state(
            Z.nacht.aktiv,
            { name: 'Nachtruhe aktiv', type: 'boolean', role: 'switch.enable' },
            'alarmclockAktiv',
            'Wahrheitswert',
            true,
            at,
        ),
        folder(`${P}zeitraum.gleich`, 'Gleiche Tageszeiten'),
        state(Z.gleich.von, time('Gleich von'), 'alarmclock', '`HH:mm`, gleich Bis', '10:00', at),
        state(Z.gleich.bis, time('Gleich bis'), 'alarmclock', '`HH:mm`, gleich Von', '10:00', at),
        folder(`${P}zeitraum.punkte`, 'Zeitpunkte als Zahl'),
        state(
            Z.punkte.von,
            { name: 'Abwesend von (ms)', type: 'number' },
            'zeitraum',
            '`timestamp`, vorgestern',
            minutesFrom(at, -2 * DAY),
            at,
        ),
        state(
            Z.punkte.bis,
            { name: 'Abwesend bis (ms)', type: 'number' },
            'zeitraum',
            '`timestamp`, gestern',
            minutesFrom(at, -DAY),
            at,
        ),
        folder(`${P}zeitraum.iso`, 'Zeitpunkte als ISO'),
        state(
            Z.iso.von,
            { name: 'Abwesend von (ISO)', type: 'string' },
            'zeitraum',
            '`iso`, in 2 Std.',
            iso(2 * HOUR),
            at,
        ),
        state(
            Z.iso.bis,
            { name: 'Abwesend bis (ISO)', type: 'string' },
            'zeitraum',
            '`iso`, in 5 Std.',
            iso(5 * HOUR),
            at,
        ),
        folder(`${P}zeitraum.offen`, 'Zeitpunkte ohne Von'),
        state(Z.offen.von, { name: 'Offen von', type: 'string' }, 'zeitraum', '`iso`, leer', null, at),
        state(Z.offen.bis, { name: 'Offen bis', type: 'string' }, 'zeitraum', '`iso`, morgen', iso(DAY), at),

        folder(`${P}echo`, 'Echo (nachgebildet)'),
        folder(`${P}echo.Alarm`, 'Wecker des Echo'),
        folder(`${P}echo.Alarm.werktags`, 'Echo-Wecker werktags'),
        state(E.weckzeit, time('Echo-Weckzeit'), 'alexa2', '`HH:mm:ss`', '06:30:00', at),
        state(
            E.wochentage,
            { name: 'Echo-Wochentage', type: 'string', write: false },
            'alexa2',
            'Kürzel, nicht beschreibbar',
            'MO,TU,WE,TH,FR',
            at,
        ),
        folder(`${P}echo.Alarm.mixed`, 'Echo-Wecker mixed'),
        state(
            E.weckzeitMixed,
            { name: 'Echo-Weckzeit mixed', type: 'mixed' },
            'alexa2',
            '`HH:mm:ss` in mixed',
            '07:15:00',
            at,
        ),
        folder(`${P}echo.Reminder`, 'Erinnerungen des Echo'),
        folder(`${P}echo.Reminder.muell`, 'Echo-Erinnerung Müll'),
        state(E.erinnerung, time('Echo-Erinnerung'), 'alexa2', '`HH:mm:ss`', '19:00:00', at),

        folder(`${P}kalender`, 'Kalender (nachgebildet)'),
        state(
            K.datum,
            { name: 'Gewählter Tag', type: 'string' },
            'kalender',
            '`YYYY-MM-DD`, übermorgen',
            dateFrom(when, 2),
            at,
        ),
        state(
            K.tag,
            { name: 'Gewählter Tag (Zahl)', type: 'number' },
            'kalender',
            '`tag`, Mitternacht des Servers in 4 Tagen',
            midnightOf(when, 4),
            at,
        ),
        state(
            K.vergangen,
            { name: 'Vergangener Tag', type: 'string' },
            'kalender',
            '`YYYY-MM-DD`, vor 10 Tagen',
            dateFrom(when, -10),
            at,
        ),
        state(
            K.nurLesen,
            { name: 'Tag nur lesbar', type: 'string', write: false },
            'kalender',
            '`YYYY-MM-DD`, morgen, nicht beschreibbar',
            dateFrom(when, 1),
            at,
        ),
        state(K.unlesbar, { name: 'Tag unlesbar', type: 'string' }, 'koeder', 'Text ohne Form', 'bald', at),
    ];
}

/**
 * What the host holds of the states, as a widget's values.
 *
 * @param when - „Now“ and the zone of the server.
 * @returns `<id>.val`, `<id>.ts`, `<id>.lc`.
 */
export function simulatedStellwertValues(when: SimulatedWhen): Record<string, unknown> {
    return Object.fromEntries(
        simulatedStellwerte(when).flatMap(({ object, state: held }) =>
            held ? Object.entries(held).map(([field, value]) => [`${object._id}.${field}`, value]) : [],
        ),
    );
}

/** The objects by their ids; they do not change with „now“. */
const OBJECTS: ReadonlyMap<string, SimulatedObject> = new Map(
    simulatedStellwerte({ at: 0, zone: 'UTC' }).map(({ object }) => [object._id, object]),
);

/**
 * The host's `getObject`, as the pick asks it: the objects as in the dev server.
 *
 * @param id - The id.
 * @returns The object, or `null` for any other id.
 */
export const simulatedStellwertObject = (id: string): Promise<SimulatedObject | null> =>
    Promise.resolve(OBJECTS.get(id) ?? null);
