/**
 * The calendar adapters as plain states (Nachgebildete Terminquelle), for the tests of the date-and-time
 * family and for the dev-server copy.
 *
 * @module lib/testing/calendarSource
 * @remarks
 * Derived from the source code of ical 1.21.2 and feiertage 1.4.0, not from a running installation. Appointments are counted
 * from a given day: fixed ones would soon be over. The list is JSON text with every field the adapter
 * writes; what lasts all day lies on midnight of the server.
 *
 * In it are the traps of the real one: `location` as an object, HTML in `date`, no `_section`, no end, and an
 * appointment from midnight to midnight, which ical takes for an all-day one. Imports nothing, so that Node
 * runs it as it is.
 */

/** Where the dev-server copy lives. */
export const CALENDAR_SOURCE_PREFIX = '0_userdata.0.collection-test-states.zeit-datum.';

/** The id of the list of appointments. */
export const APPOINTMENTS_ID = `${CALENDAR_SOURCE_PREFIX}ical.data.table`;

/**
 * The ids of two more lists, as of two more ical instances: one over months (`P.icalMonate`, the month before to two
 * months ahead, with the entries of a holiday calendar) and one of seven days (`P.icalWoche`, ical's default window).
 */
export const MONTHS_ID = `${CALENDAR_SOURCE_PREFIX}icalMonate.data.table`;
export const WEEK_ID = `${CALENDAR_SOURCE_PREFIX}icalWoche.data.table`;

/** The name (`_calName`) of the holiday calendar in the list over months. */
export const HOLIDAY_CALENDAR = 'Feiertage';

/** The ids of the holidays: the next one's name and date, and the name of today's. */
export const HOLIDAY_IDS = {
    name: `${CALENDAR_SOURCE_PREFIX}feiertage.next.name`,
    date: `${CALENDAR_SOURCE_PREFIX}feiertage.next.date`,
    today: `${CALENDAR_SOURCE_PREFIX}feiertage.today.name`,
} as const;

/** The holidays as a widget's data name them. */
export const HOLIDAY_FIELDS = {
    feiertagName: HOLIDAY_IDS.name,
    feiertagDatum: HOLIDAY_IDS.date,
    feiertagHeute: HOLIDAY_IDS.today,
} as const;

const MINUTE = 60_000;
const DAY = 1440 * MINUTE;

/** A state with its object and the value it has on a day. */
export interface CalendarState {
    readonly id: string;
    readonly common: ioBroker.StateCommon;
    readonly val: string;
}

/** When the adapter writes: which day it is, and where the server stands. */
export interface CalendarDayInZone {
    /** The day as `YYYY-MM-DD`. */
    readonly today: string;
    /** The IANA name of the server's zone. */
    readonly zone: string;
}

/** An appointment: its days from today on, its times of day; without them it lasts all day. */
interface Described {
    readonly event: string;
    /** The calendar it stands in; `privat` by default. */
    readonly calendar?: string;
    readonly from: readonly [day: number, time?: string];
    /** Of one that lasts all day the last day; none for one without an end. */
    readonly to?: readonly [day: number, time?: string];
    /** What else the adapter writes differently. */
    readonly fields?: Readonly<Record<string, unknown>>;
}

const APPOINTMENTS: readonly Described[] = [
    { event: 'Urlaub Anna', from: [-2], to: [3] },
    { event: 'Frühstück mit Jan', from: [0, '07:30'], to: [0, '08:15'] },
    { event: 'Homeoffice', from: [0, '08:00'], to: [0, '17:00'], fields: { date: '&#8594; 17:00' } },
    { event: 'Zahnarzt', from: [0, '14:30'], to: [0, '15:30'], fields: { _section: 'Karte mitbringen' } },
    { event: 'Paket abholen', from: [0, '18:00'] },
    { event: 'Geburtstag Oma', from: [0], to: [0] },
    {
        event: 'Elternabend',
        from: [1, '19:00'],
        to: [1, '20:30'],
        fields: { location: { params: { LANGUAGE: 'de' }, val: 'Aula' } },
    },
    { event: 'Flohmarkt', from: [2], to: [2] },
    // Written as all day, though the calendar has times for it.
    { event: 'Rufbereitschaft', from: [4], to: [4] },
    { event: 'Auto in die Werkstatt bringen und den Leihwagen abholen', from: [6, '09:05'], to: [6, '09:30'] },
    { event: 'Konzert', from: [9, '20:00'], to: [9, '22:30'] },
];

/** How far a zone is ahead of UTC at a time, in ms. */
function offsetOf(at: number, zone: string): number {
    const name = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' }).format(at);
    const [, sign, hours, minutes] = /GMT([+-])(\d\d):(\d\d)/.exec(name) ?? ['', '+', '0', '0'];
    return Number(`${sign}1`) * (Number(hours) * 60 + Number(minutes)) * MINUTE;
}

/** The moment a clock on the server shows a time of day, as the adapter writes it. */
function written({ today, zone }: CalendarDayInZone, day: number, time = '00:00'): string {
    const shown = Date.parse(`${today}T${time}Z`) + day * DAY;
    const near = shown - offsetOf(shown, zone);
    return new Date(shown - offsetOf(near, zone)).toISOString();
}

/** The list of described appointments as ical writes it. */
function tableOf(described: readonly Described[], when: CalendarDayInZone): string {
    const entries = described.map(({ event, calendar = 'privat', from, to, fields }, index) => {
        const allDay = from[1] === undefined;
        return {
            date: allDay ? 'Heute  ' : `Heute ${from[1]}`,
            event,
            location: '',
            _date: written(when, ...from),
            // The end of an all-day appointment is the midnight after its last day.
            ...(to && { _end: written(when, to[0] + (allDay ? 1 : 0), to[1]) }),
            _IDID: `termin-${index}@nachgebildet`,
            _allDay: allDay,
            _private: false,
            _rule: ' ',
            _calName: calendar,
            _calColor: '#FF0000',
            _class: `ical_${calendar} ${allDay ? 'ical_allday' : ''}`,
            _object: { type: 'VEVENT', summary: event },
            ...fields,
        };
    });
    return JSON.stringify(entries.sort((a, b) => Date.parse(a._date) - Date.parse(b._date)));
}

/**
 * The list of appointments as ical writes it.
 *
 * @param when - The day and the zone of the server.
 * @returns The JSON text.
 */
export const icalTable = (when: CalendarDayInZone): string => tableOf(APPOINTMENTS, when);

/**
 * How many days from today a day of a month lies.
 *
 * @param today - Today as `YYYY-MM-DD`.
 * @param months - The month from today's on: -1 the one before.
 * @param date - Its day of the month; 0 the last day of the month before.
 * @returns The days from today.
 */
function daysTo(today: string, months: number, date: number): number {
    const [year, month] = today.split('-').map(Number);
    return (Date.UTC(year, month - 1 + months, date) - Date.parse(today)) / DAY;
}

/**
 * The list of the instance over months: from the month before to two months ahead, a Termin of several days across
 * the end of this month, an all-day and a timed Termin on one day, and one entry of the holiday calendar in this month
 * and in the next.
 *
 * @param when - The day and the zone of the server.
 * @returns The JSON text.
 */
export function icalMonateTable(when: CalendarDayInZone): string {
    const day = (months: number, date: number): number => daysTo(when.today, months, date);
    return tableOf(
        [
            { event: 'Zahnarzt-Kontrolle', from: [day(-1, 15), '10:00'], to: [day(-1, 15), '10:30'] },
            // Anchored at the end of this month: its last days and the first two of the next.
            { event: 'Urlaub an der Ostsee', from: [day(1, -1)], to: [day(1, 2)] },
            { event: 'Gartentag', from: [day(0, 20)], to: [day(0, 20)] },
            { event: 'Elternsprechtag', from: [day(0, 20), '16:00'], to: [day(0, 20), '17:00'] },
            { event: 'Kirchweih', calendar: HOLIDAY_CALENDAR, from: [day(0, 12)], to: [day(0, 12)] },
            { event: 'Martinstag', calendar: HOLIDAY_CALENDAR, from: [day(1, 11)], to: [day(1, 11)] },
            { event: 'Konzert', from: [day(2, 5), '20:00'], to: [day(2, 5), '22:30'] },
            { event: 'Monatsabschluss', from: [day(3, 0), '09:00'], to: [day(3, 0), '10:00'] },
        ],
        when,
    );
}

/**
 * The list of the instance with ical's default window: seven days from today on, the last one the seventh.
 *
 * @param when - The day and the zone of the server.
 * @returns The JSON text.
 */
export const icalWocheTable = (when: CalendarDayInZone): string =>
    tableOf(
        [
            { event: 'Training', from: [0, '18:00'], to: [0, '19:30'] },
            { event: 'Arzttermin', from: [2, '09:00'], to: [2, '09:30'] },
            { event: 'Kinoabend', from: [6, '20:00'], to: [6, '22:00'] },
        ],
        when,
    );

/** Holidays as feiertage names them, by their month and day. */
const HOLIDAYS: Readonly<Record<string, string>> = {
    '01-01': 'Neujahr',
    '05-01': 'Tag der Arbeit',
    '10-03': 'Tag der Deutschen Einheit',
    '12-25': '1. Weihnachtstag',
    '12-26': '2. Weihnachtstag',
};

/**
 * What feiertage writes on a day, which it does once, at midnight: the next holiday is never today's.
 *
 * @param today - The day as `YYYY-MM-DD`.
 * @returns The name and the date of the next holiday, in the first date format of ioBroker, and the name of
 *   today's, empty on any other day.
 */
export function holidayValues(today: string): Readonly<Record<keyof typeof HOLIDAY_IDS, string>> {
    let at = Date.parse(today);
    let day: string;
    do {
        at += DAY;
        day = new Date(at).toISOString().slice(0, 10);
    } while (!(day.slice(5) in HOLIDAYS));
    return {
        name: HOLIDAYS[day.slice(5)],
        date: day.split('-').reverse().join('.'),
        today: HOLIDAYS[today.slice(5)] ?? '',
    };
}

/** The same by the ids of their states. */
export function holidayStates(today: string): Readonly<Record<string, string>> {
    const { name, date, today: todays } = holidayValues(today);
    return { [HOLIDAY_IDS.name]: name, [HOLIDAY_IDS.date]: date, [HOLIDAY_IDS.today]: todays };
}

/** What the adapter says its states are. */
const HOLIDAY_COMMON = {
    name: { name: 'Nächster Feiertag: Name (nachgebildet)', role: 'state' },
    date: { name: 'Nächster Feiertag: Datum (nachgebildet)', role: 'value.date' },
    today: { name: 'Heutiger Feiertag (nachgebildet)', role: 'state' },
} as const;

/**
 * The states of the source, for the dev-server copy: no test calls them, a script outside the tests writes them into
 * the dev-server by them.
 *
 * @param when - The day and the zone of the server.
 * @returns The states.
 */
export const calendarStates = (when: CalendarDayInZone): CalendarState[] => [
    {
        id: APPOINTMENTS_ID,
        common: { name: 'Termine (nachgebildet)', type: 'array', role: 'list', read: true, write: false },
        val: icalTable(when),
    },
    {
        id: MONTHS_ID,
        common: { name: 'Termine über Monate (nachgebildet)', type: 'array', role: 'list', read: true, write: false },
        val: icalMonateTable(when),
    },
    {
        id: WEEK_ID,
        common: { name: 'Termine einer Woche (nachgebildet)', type: 'array', role: 'list', read: true, write: false },
        val: icalWocheTable(when),
    },
    ...(['name', 'date', 'today'] as const).map(key => ({
        id: HOLIDAY_IDS[key],
        common: { ...HOLIDAY_COMMON[key], type: 'string' as const, read: true, write: false },
        val: holidayValues(when.today)[key],
    })),
];
