/**
 * The Ausfallhinweise: what the attribute panel says about a value the widget on the canvas could not use.
 *
 * @module lib/datetime/outageNotes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, HOLIDAY_IDS, holidayValues, icalTable } from '../testing/calendarSource';
import { PRUEFMOMENT, setDeviceClock } from '../testing/deviceClock';
import { panelNote } from '../testing/panelNote';
import { reportedStates } from '../testing/reportedStates';
import { setWebServer } from '../testing/webServer';

import type DateTimeDayViewCollectionWidget from '../../DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget';
import type { DateTimeScene, mountDateTimeWidget as mountDateTimeWidgetOf } from '../testing/dateTimeScene';

const MINUTE = 60_000;

let mountDateTimeWidget: typeof mountDateTimeWidgetOf;
// The sources are the family's; the Tagesblick is the type that reads all of them.
let widgetType: typeof DateTimeDayViewCollectionWidget;

beforeEach(async () => {
    // A page just opened: nothing is known of the server yet.
    vi.resetModules();
    ({ mountDateTimeWidget } = await import('../testing/dateTimeScene'));
    ({ default: widgetType } = await import('../../DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** What the panel says in its InfoBox beside a field; nothing without one. */
const noteOn = (about: string, selectedWidgets?: string[]): (() => string | undefined) =>
    panelNote(widgetType, about, selectedWidgets);

/** A widget on the canvas of the editor. */
const mountEdited = (scene: DateTimeScene): ReturnType<typeof mountDateTimeWidgetOf> =>
    mountDateTimeWidget(widgetType, { ...scene, editMode: true });

describe('the note on the time zone', () => {
    it.each([
        ['Europe/Berln', undefined, 'datetime_ausfall_zone(Europe/Berln) datetime_ausfall_zone_folge'],
        ['', '{zone.val}', 'datetime_ausfall_zone_bindung'],
        ['undefined', '{zone.val}', 'datetime_ausfall_zone_bindung'],
        ['null', '{zone.val}', 'datetime_ausfall_zone_bindung'],
        ['Mars', '{zone.val}', 'datetime_ausfall_zone(Mars) datetime_ausfall_zone_folge'],
    ])('for „%s“ bound to %s is %s, once it counts as missing', async (zeitzone, binding, text) => {
        const note = noteOn('zeitzone');
        const { update } = await mountEdited({
            data: { zeitzone },
            stored: binding ? { zeitzone: binding } : {},
        });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(text);

        await update({ data: { zeitzone: 'Asia/Tokyo' } });
        expect(note()).toBeUndefined();
    });
});

describe('the note on the server’s clock', () => {
    it('says that there is no time while the server has not answered, and goes once it has', async () => {
        const server = setWebServer({ reachable: false });
        const note = noteOn('zeitquelle');
        await mountEdited({ data: { zeitquelle: 'server' } });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe('datetime_ausfall_server_ohne_zeit datetime_ausfall_server_ohne_zeit_folge');

        server.reachable = true;
        await pass(MINUTE);
        expect(note()).toBeUndefined();
    });

    it.each([
        ['is out of reach', { reachable: false }],
        ['delivers old answers', { headers: { age: '7' } }],
    ])('says that the last known difference holds when the server %s later', async (_case, silence) => {
        const server = setWebServer({ ahead: 60 * MINUTE });
        const note = noteOn('zeitquelle');
        await mountEdited({ data: { zeitquelle: 'server' } });
        await pass(MINUTE);
        expect(note()).toBeUndefined();

        const { headers } = server;
        Object.assign(server, silence);
        await pass(61 * MINUTE);
        expect(note()).toBe('datetime_ausfall_server');

        Object.assign(server, { reachable: true, headers });
        await pass(MINUTE);
        expect(note()).toBeUndefined();
    });

    it('does not count an answer that comes after a newer one', async () => {
        const server = setWebServer({ takes: 30_000 });
        const note = noteOn('zeitquelle');
        await mountEdited({ data: { zeitquelle: 'server' } });
        await pass(2000);

        // The device has slept, so it asks again at once.
        server.takes = 20;
        vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);
        await pass(MINUTE);

        expect(server.asked).toBe(2);
        expect(note()).toBeUndefined();
    });

    it('is not there on a widget that goes by its device', async () => {
        setWebServer({ reachable: false });
        const note = noteOn('zeitquelle');
        const { update } = await mountEdited({ data: { zeitquelle: 'server' } });
        await pass(5000);
        await update({ data: {} });

        expect(note()).toBeUndefined();
    });
});

describe('the notes on the zone and the server of the Tagesring', () => {
    // The ring shows a time of day as the Tagesblick does: it says what the Tagesblick says.
    it('says that there is no time for an unknown zone', async () => {
        const { default: ringType } =
            await import('../../DateTimeDayRingCollectionWidget/DateTimeDayRingCollectionWidget');
        const note = panelNote(ringType, 'zeitzone');
        await mountDateTimeWidget(ringType, { data: { zeitzone: 'Europe/Berln' }, editMode: true });
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_zone(Europe/Berln) datetime_ausfall_zone_folge');
    });

    it('says that there is no time while the server has not answered', async () => {
        setWebServer({ reachable: false });
        const { default: ringType } =
            await import('../../DateTimeDayRingCollectionWidget/DateTimeDayRingCollectionWidget');
        const note = panelNote(ringType, 'zeitquelle');
        await mountDateTimeWidget(ringType, { data: { zeitquelle: 'server' }, editMode: true });
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_server_ohne_zeit datetime_ausfall_server_ohne_zeit_folge');
    });
});

describe('the note on the Standort', () => {
    const OWN = { standortBreite: '52.52', standortLaenge: '13.4' };

    it.each<[string, DateTimeScene, string]>([
        ['ioBroker has none', { system: {} }, 'datetime_ausfall_standort_fehlt'],
        ['ioBroker has 0/0', { system: { latitude: 0, longitude: 0 } }, 'datetime_ausfall_standort_fehlt'],
        ['a half is missing', { data: { ...OWN, standortLaenge: '' } }, 'datetime_ausfall_standort_ungueltig'],
        ['it cannot be', { data: { ...OWN, standortBreite: '95' } }, 'datetime_ausfall_standort_ungueltig'],
        [
            'its binding delivers nothing',
            {
                data: { ...OWN, standortBreite: 'undefined' },
                stored: { standortBreite: '{gps.lat}' },
            },
            'datetime_ausfall_standort_ungueltig',
        ],
    ])('is there when %s, but not while one types', async (_case, scene, text) => {
        const note = noteOn('standort');
        const { update } = await mountEdited(scene);
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(text);

        await update({ data: OWN, stored: {} });
        expect(note()).toBeUndefined();
    });

    it('is not there for a widget without a sun', async () => {
        const note = noteOn('standort');
        await mountEdited({ system: {}, data: { sonnendarstellung: 'keine' } });
        await pass(5000);

        expect(note()).toBeUndefined();
    });
});

describe('the note on the appointments', () => {
    const DAY = 24 * 60 * MINUTE;
    const OVER = { event: 'Zahnarzt', _date: '2026-09-01T12:00:00Z' };
    const listOf = (...entries: unknown[]): string => JSON.stringify(entries);
    const reported = (val: unknown, ts?: number): DateTimeScene['values'] =>
        reportedStates({ [APPOINTMENTS_ID]: val }, ts);
    const data = { termine: APPOINTMENTS_ID };
    const TABLE = reported(icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }));

    it.each<[string, DateTimeScene['values'], string]>([
        ['there is no data point', {}, 'datetime_ausfall_termine_fehlt'],
        ['it has no value', reported(null), 'datetime_ausfall_termine_fehlt'],
        ['it is empty', reported(''), 'datetime_ausfall_termine_fehlt'],
        ['it is no list', reported('{"a":1}'), 'datetime_ausfall_termine_keine_liste'],
        ['it is a number', reported(7), 'datetime_ausfall_termine_keine_liste'],
        ['no entry can be read', reported(listOf({ event: 'a' }, 1)), 'datetime_ausfall_termine_unlesbar(2)'],
    ])('is there when %s, once it counts as missing', async (_case, values, text) => {
        const note = noteOn('termine');
        const { update } = await mountEdited({ data, values });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(text);

        await update({ values: TABLE });
        expect(note()).toBeUndefined();
    });

    it('counts the entries that are left out', async () => {
        const note = noteOn('termine');
        await mountEdited({ data, values: reported(listOf(OVER, { event: 'a' })) });

        expect(note()).toBe('datetime_ausfall_termine_unlesbar(1)');
    });

    it('says since when nobody has written a list in which nothing is to come', async () => {
        const note = noteOn('termine');
        const { update } = await mountEdited({ data, values: reported(listOf(OVER), PRUEFMOMENT - DAY + MINUTE) });
        expect(note()).toBeUndefined();

        await pass(MINUTE);
        expect(note()).toBe('datetime_ausfall_termine_veraltet(Do., 3. Sept.)');

        await update({ values: { ...TABLE, [`${APPOINTMENTS_ID}.ts`]: PRUEFMOMENT - DAY } });
        expect(note()).toBeUndefined();
    });

    it('says that nobody knows how old a list is in which nothing is to come', async () => {
        const note = noteOn('termine');
        const { update } = await mountEdited({ data, values: { [`${APPOINTMENTS_ID}.val`]: listOf(OVER) } });
        expect(note()).toBe('datetime_ausfall_termine_alter');

        await update({ values: { [`${APPOINTMENTS_ID}.val`]: TABLE?.[`${APPOINTMENTS_ID}.val`] } });
        expect(note()).toBeUndefined();
    });

    it('is not there without a list', async () => {
        const note = noteOn('termine');
        await mountEdited({});
        await pass(5000);

        expect(note()).toBeUndefined();
    });
});

describe('the note on the Feiertag', () => {
    const TODAY = '2026-09-04';
    const data = { feiertagName: HOLIDAY_IDS.name, feiertagDatum: HOLIDAY_IDS.date };
    const reported = (date: unknown): DateTimeScene['values'] => ({
        [`${HOLIDAY_IDS.name}.val`]: holidayValues(TODAY).name,
        [`${HOLIDAY_IDS.date}.val`]: date,
    });

    it.each<[string, DateTimeScene]>([
        ['cannot be read', { data, values: reported('Samstag') }],
        ['has not arrived', { data, values: reported(undefined) }],
        // Picking the name fills the date in a moment later.
        ['is not set', { data: { feiertagName: HOLIDAY_IDS.name }, values: reported(undefined) }],
    ])('is there when its date %s, once it counts as missing', async (_case, scene) => {
        const note = noteOn('feiertag');
        const { update } = await mountEdited(scene);
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe('datetime_ausfall_feiertag');

        await update({ data, values: reported(holidayValues(TODAY).date) });
        expect(note()).toBeUndefined();
    });

    it.each([[{}], [{ feiertagHeute: HOLIDAY_IDS.today }]])(
        'is not there where no date is needed: %o',
        async chosen => {
            const note = noteOn('feiertag');
            await mountEdited({ data: chosen });
            await pass(5000);

            expect(note()).toBeUndefined();
        },
    );
});

describe('the note on the text colour', () => {
    const data = { sonnendarstellung: 'himmel' };
    const PALE = { color: '#c8c8c8' };

    it.each<[string, DateTimeScene, string | undefined]>([
        ['of its own that gives way to the sky', { data, style: PALE }, 'datetime_schriftfarbe_angepasst'],
        ['of its own that reads on it', { data, style: { color: '#000000' } }, undefined],
        ['of the theme', { data }, undefined],
        ['without a sky', { style: PALE }, undefined],
        ['on a background of its own', { data: { ...data, background: '#00aa00' }, style: PALE }, undefined],
    ])('is there for a colour %s: %o', async (_case, scene, text) => {
        const note = noteOn('schriftfarbe');
        await mountEdited(scene);

        expect(note()).toBe(text);
    });
});

it('says nothing about several widgets, nor for one that is not being edited', async () => {
    const [note, noteOnBoth] = [noteOn('zeitzone'), noteOn('zeitzone', ['w000001', 'w000002'])];
    const { update } = await mountEdited({ data: { zeitzone: 'Europe/Berln' } });
    await pass(5000);
    expect(note()).toBeDefined();
    expect(noteOnBoth()).toBeUndefined();

    await update({ editMode: false });
    expect(note()).toBeUndefined();
});
