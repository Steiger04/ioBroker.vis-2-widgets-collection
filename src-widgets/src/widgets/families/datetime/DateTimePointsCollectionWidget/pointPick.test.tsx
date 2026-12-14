/**
 * The prefill on picking the data point of an entry (ADR-0131): Deutung, form, „from the comment“ and unit from the
 * object by the hint table of the family, the name where it is empty — at the panel seam, the field's own
 * `onChange` with the host's `getObject` over the Nachgebildete Zeitangaben.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/pointPick.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '@/testing/hostWidgetClass';
import { SIMULATED_IDS, simulatedObject } from '@/testing/simulatedTimes';
import { pointFieldsOf } from './pointsFields';

type Data = Record<string, unknown>;

/** The id field of entry n as vis-2 calls it. */
interface IdField {
    name: string;
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
}

/** Objects beside the simulated ones, for spellings the adapters there do not write. */
const EXTRA: Record<string, object> = {
    'x.0.seconds': { _id: 'x.0.seconds', type: 'state', common: { name: 'Rest', type: 'number', unit: 'seconds' } },
    'x.0.SEC': { _id: 'x.0.SEC', type: 'state', common: { name: 'Rest', type: 'number', unit: 'SEC' } },
    'x.0.minutes': { _id: 'x.0.minutes', type: 'state', common: { name: 'Rest', type: 'number', unit: 'Minutes' } },
    'x.0.hours': { _id: 'x.0.hours', type: 'state', common: { name: 'Rest', type: 'number', unit: 'hours' } },
    'x.0.ms': { _id: 'x.0.ms', type: 'state', common: { name: 'Rest', type: 'number', unit: 'ms' } },
    'x.0.msTimer': {
        _id: 'x.0.msTimer',
        type: 'state',
        common: { name: 'Rest', type: 'number', role: 'value.timer', unit: 'Milliseconds' },
    },
    'x.0.msMoment': {
        _id: 'x.0.msMoment',
        type: 'state',
        common: { name: 'Last seen', type: 'number', role: 'value.time', unit: 'ms' },
    },
    'x.0.msDate': {
        _id: 'x.0.msDate',
        type: 'state',
        common: { name: 'End', type: 'number', role: 'date.end', unit: 'ms' },
    },
    'x.0.weckzeit': {
        _id: 'x.0.weckzeit',
        type: 'state',
        common: { name: { en: 'Wake-up time', de: 'Weckzeit' }, type: 'string', role: 'text' },
    },
    'x.0.astro.sunset': {
        _id: 'x.0.astro.sunset',
        type: 'state',
        common: { name: 'Sunset', type: 'number', role: 'value' },
    },
    // open-meteo-weather 3.4.0: `HH:mm`, the role `date.sunrise` for today alone.
    'x.0.Home.weather.forecast.day0.sunrise': {
        _id: 'x.0.Home.weather.forecast.day0.sunrise',
        type: 'state',
        common: { name: 'Sunrise', type: 'string', role: 'date.sunrise', unit: '' },
    },
    'x.0.Home.weather.forecast.day0.moonset': {
        _id: 'x.0.Home.weather.forecast.day0.moonset',
        type: 'state',
        common: { name: 'Moonset', type: 'string', role: 'value', unit: '' },
    },
    // daswetter 4.6.1: `HH:mm:ss`, beside it the moment as a number.
    'x.0.location_1.ForecastDaily.Day_1.Sun_in': {
        _id: 'x.0.location_1.ForecastDaily.Day_1.Sun_in',
        type: 'state',
        common: { name: 'sunrise time', type: 'string', role: 'date.sunrise.forecast.0', unit: '' },
    },
    'x.0.location_1.ForecastDaily.Day_1.Moon_out': {
        _id: 'x.0.location_1.ForecastDaily.Day_1.Moon_out',
        type: 'state',
        common: { name: 'moonset time', type: 'string', role: 'date', unit: '' },
    },
    'x.0.location_1.ForecastDaily.Day_1.Sun_in_full': {
        _id: 'x.0.location_1.ForecastDaily.Day_1.Sun_in_full',
        type: 'state',
        common: { name: 'sunrise time', type: 'number', role: 'date', unit: '' },
    },
    // ical 1.21.2: its list as the adapter declares it.
    'x.0.data.table': { _id: 'x.0.data.table', type: 'state', common: { name: 'table', type: 'array', role: 'list' } },
    'x.0.termineJson': {
        _id: 'x.0.termineJson',
        type: 'state',
        common: { name: 'Termine', type: 'string', role: 'json' },
    },
    'x.0.sunrise': {
        _id: 'x.0.sunrise',
        type: 'state',
        common: { name: 'Sunrise', type: 'string', role: 'date.sunrise' },
    },
};

/** The host's `getObject`: the simulated objects and {@link EXTRA}. */
const getObject = async (id: string): Promise<object | null> => EXTRA[id] ?? (await simulatedObject(id));

/** What the widget stores after its user picked `id` for entry n, from `data`. */
async function pick(id: string, data: Data = {}, n = 1): Promise<Data> {
    const field = pointFieldsOf(n).find(({ name }) => name === `datenpunkt${n}`) as IdField;
    let stored: Data = { ...data, [field.name]: id };
    await field.onChange?.(field, { ...stored }, changed => (stored = changed), { getObject });
    await vi.runAllTimersAsync();
    return stored;
}

/** The four fields the pick owns, of entry n. */
const owned = (data: Data, n = 1): Data =>
    Object.fromEntries(
        ['deutung', 'ausKommentar', 'form', 'einheit'].flatMap(key =>
            `${key}${n}` in data ? [[key, data[`${key}${n}`]]] : [],
        ),
    );

const host = window.visRxWidget as unknown as { getLanguage?: () => string };

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    delete host.getLanguage;
});

describe('picking the data point of an entry', () => {
    const Z = SIMULATED_IDS.zeitpunkte;
    const R = SIMULATED_IDS.restdauer;

    it.each<[string, string, Data]>([
        [
            'an astro time under its folder',
            SIMULATED_IDS.astro.sunset,
            { deutung: 'zeitpunkt', ausKommentar: true, form: 'HH:mm:ss' },
        ],
        [
            'the collection day of a bin',
            SIMULATED_IDS.trashschedule.restmuell.nextDate,
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'tag' },
        ],
        [
            'the next collection with the role date',
            SIMULATED_IDS.trashschedule.next,
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'tag' },
        ],
        ['a remaining time in s', R.s, { deutung: 'restdauer', ausKommentar: false, einheit: 's' }],
        ['a remaining time in min', R.min, { deutung: 'restdauer', ausKommentar: false, einheit: 'min' }],
        ['a remaining time in h', R.h, { deutung: 'restdauer', ausKommentar: false, einheit: 'h' }],
        [
            'a remaining time as hh:mm with the role value.timer',
            R.hmm,
            { deutung: 'restdauer', ausKommentar: false, einheit: 'h:mm' },
        ],
        [
            'a duration as hh:mm with the role level.timer',
            SIMULATED_IDS.heatingcontrol.timer,
            { deutung: 'restdauer', ausKommentar: false, einheit: 'h:mm' },
        ],
        [
            'a switching time as hh:mm without a timer role',
            SIMULATED_IDS.heatingcontrol.zeitpunkt,
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'HH:mm' },
        ],
        ['a unit seconds', 'x.0.seconds', { deutung: 'restdauer', ausKommentar: false, einheit: 's' }],
        ['a unit SEC', 'x.0.SEC', { deutung: 'restdauer', ausKommentar: false, einheit: 's' }],
        ['a unit Minutes', 'x.0.minutes', { deutung: 'restdauer', ausKommentar: false, einheit: 'min' }],
        ['a unit hours', 'x.0.hours', { deutung: 'restdauer', ausKommentar: false, einheit: 'h' }],
        ['a unit ms', 'x.0.ms', { deutung: 'restdauer', ausKommentar: false, einheit: 'ms' }],
        ['a unit Milliseconds', 'x.0.msTimer', { deutung: 'restdauer', ausKommentar: false, einheit: 'ms' }],
        [
            'a moment in ms by its role value.time',
            'x.0.msMoment',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' },
        ],
        [
            'a moment in ms by its role date',
            'x.0.msDate',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' },
        ],
        ['a number', Z.ms, { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' }],
        ['a number without a unit', R.ohneEinheit, { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' }],
        [
            'a number whose unit is no duration (decoy)',
            SIMULATED_IDS.koeder.dauer,
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' },
        ],
        ['the list of ical', 'x.0.data.table', { deutung: 'termin', ausKommentar: false }],
        ['a list a script writes as text', 'x.0.termineJson', { deutung: 'termin', ausKommentar: false }],
        ['a text with the role date', Z.iso, { deutung: 'zeitpunkt', ausKommentar: false, form: 'iso' }],
        ['a sunset outside astro (decoy)', SIMULATED_IDS.koeder.sunset, { deutung: 'zeitpunkt', ausKommentar: false }],
        [
            'an astro key that is no text',
            'x.0.astro.sunset',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' },
        ],
        [
            'a sunrise of a forecast day, although its role starts with date',
            'x.0.Home.weather.forecast.day0.sunrise',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'HH:mm' },
        ],
        [
            'a moonset of a forecast day',
            'x.0.Home.weather.forecast.day0.moonset',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'HH:mm' },
        ],
        [
            'a Sun_in with seconds',
            'x.0.location_1.ForecastDaily.Day_1.Sun_in',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'HH:mm:ss' },
        ],
        [
            'a Moon_out with seconds',
            'x.0.location_1.ForecastDaily.Day_1.Moon_out',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'HH:mm:ss' },
        ],
        [
            'the moment beside a Sun_in',
            'x.0.location_1.ForecastDaily.Day_1.Sun_in_full',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'timestamp' },
        ],
        [
            'a sunrise elsewhere with the role date.sunrise',
            'x.0.sunrise',
            { deutung: 'zeitpunkt', ausKommentar: false, form: 'iso' },
        ],
        ['a text of another role', Z.muster, { deutung: 'zeitpunkt', ausKommentar: false }],
        ['a sensor', SIMULATED_IDS.seit.fenster, { deutung: 'zeitpunkt', ausKommentar: false }],
    ])('prefills %s by the first row that matches', async (_case, id, expected) => {
        expect(owned(await pick(id))).toEqual(expected);
    });

    it('brings the new data point’s own Deutung, form, comment and unit: what the old one had goes', async () => {
        const before = { deutung1: 'aenderung', ausKommentar1: true, form1: 'HH:mm', einheit1: 'min' };

        expect(owned(await pick(SIMULATED_IDS.zeitpunkte.iso, before))).toEqual({
            deutung: 'zeitpunkt',
            ausKommentar: false,
            form: 'iso',
        });
        expect(owned(await pick(SIMULATED_IDS.restdauer.hmm, before))).toEqual({
            deutung: 'restdauer',
            ausKommentar: false,
            einheit: 'h:mm',
        });
    });

    it('writes the object’s name into an empty name, the bin’s name for its collection day', async () => {
        expect((await pick(SIMULATED_IDS.astro.sunset)).bezeichnung1).toBe('Astro sunset');
        expect((await pick(SIMULATED_IDS.trashschedule.papier.nextDate, { bezeichnung1: '' })).bezeichnung1).toBe(
            'Papier',
        );
        expect((await pick(SIMULATED_IDS.trashschedule.next)).bezeichnung1).toBe('Nächste Abholung - Datum');
    });

    it('names in the language of the editor, else in English', async () => {
        host.getLanguage = () => 'de';
        expect((await pick('x.0.weckzeit')).bezeichnung1).toBe('Weckzeit');

        host.getLanguage = () => 'fr';
        expect((await pick('x.0.weckzeit')).bezeichnung1).toBe('Wake-up time');
    });

    it('never overwrites a set name', async () => {
        expect((await pick(SIMULATED_IDS.astro.sunset, { bezeichnung1: 'Abend' })).bezeichnung1).toBe('Abend');
    });

    it('leaves the name empty for a list of Termine: the title of the next one stands there', async () => {
        expect((await pick('x.0.data.table')).bezeichnung1 ?? '').toBe('');
    });

    it('touches only its own entry', async () => {
        const others = { eintragAnzahl: 2, deutung1: 'aenderung', bezeichnung1: 'Fenster', form1: 'HH:mm' };

        expect(await pick(SIMULATED_IDS.restdauer.s, others, 2)).toEqual({
            ...others,
            datenpunkt2: SIMULATED_IDS.restdauer.s,
            bezeichnung2: 'Restzeit in s',
            deutung2: 'restdauer',
            ausKommentar2: false,
            einheit2: 's',
        });
    });

    it.each(['x.0.missing', '', '{x.0.bound}'])('changes nothing for %o', async id => {
        const data = { deutung1: 'aenderung', form1: 'iso' };

        expect(await pick(id, data)).toEqual({ ...data, datenpunkt1: id });
    });
});
