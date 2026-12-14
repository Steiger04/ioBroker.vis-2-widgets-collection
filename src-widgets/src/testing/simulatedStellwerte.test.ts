/**
 * The Nachgebildete Stellwerte: one description for the tests and the dev server, row by row as the spec's table of
 * test data gives them, counted from „now“ and the server's zone.
 *
 * @module testing/simulatedStellwerte.test
 */
import { describe, expect, it } from 'vitest';

import { readCalendarDay, readMoment, readTimeOfDay } from '@/widgets/families/datetime/shared/valueForms';
import { readWeekdays } from '@/widgets/families/datetime/shared/weekdays';
import {
    SIMULATED_STELLWERT_IDS as S,
    simulatedStellwerte,
    simulatedStellwertObject,
    simulatedStellwertValues,
} from './simulatedStellwerte';
import { SIMULATED_IDS, simulatedObject } from './simulatedTimes';

const P = '0_userdata.0.collection-test-states.zeit-datum.';

/** The test moment of the family: Fr. 4. 9. 2026, 14:05 Berlin. */
const WHEN = { at: Date.parse('2026-09-04T12:05:00Z'), zone: 'Europe/Berlin' };

/** A calendar day, counted from 1 January 1970. */
const dayOf = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** Every row of the spec's table: id, `common.type`, `common.write`, the value it holds. */
const TABLE: readonly [string, string, boolean, unknown][] = [
    [`${P}wecker.tageszeit`, 'string', true, '06:30'],
    [`${P}wecker.minuten`, 'number', true, 390],
    [`${P}wecker.sekunden`, 'string', true, '06:30:15'],
    [`${P}wecker.raster`, 'string', true, '06:32'],
    [`${P}wecker.leer`, 'string', true, null],
    [`${P}wecker.mixed`, 'mixed', true, '06:30'],
    [`${P}wecker.nurLesen`, 'string', false, '06:30'],
    [`${P}wecker.aktiv`, 'boolean', true, false],
    [`${P}wecker.aktivMixed`, 'mixed', true, 'true'],
    [`${P}wecker.aktivZahl`, 'number', true, 1],
    [`${P}wochentage.werktags`, 'string', true, '[1,2,3,4,5]'],
    [`${P}wochentage.array`, 'array', true, [0, 6]],
    [`${P}wochentage.cron`, 'string', true, '[7,1,1]'],
    [`${P}wochentage.keiner`, 'string', true, '[]'],
    [`${P}wochentage.alle`, 'json', true, '[0,1,2,3,4,5,6]'],
    [`${P}wochentage.unlesbar`, 'string', true, 'Mo-Fr'],
    [`${P}wochentage.zahl`, 'number', true, 31],
    [`${P}wochentage.kuerzel`, 'string', true, 'MO,WE,FR'],
    [`${P}zeitraum.tage.von`, 'string', true, '2026-09-03'],
    [`${P}zeitraum.tage.bis`, 'string', true, '2026-09-05'],
    [`${P}zeitraum.tage.aktiv`, 'boolean', true, true],
    [`${P}zeitraum.tag.von`, 'number', true, Date.parse('2026-09-06T22:00:00Z')],
    [`${P}zeitraum.tag.bis`, 'number', true, Date.parse('2026-09-08T22:00:00Z')],
    [`${P}zeitraum.nacht.von`, 'string', true, '22:00'],
    [`${P}zeitraum.nacht.bis`, 'string', true, '06:00'],
    [`${P}zeitraum.nacht.wochentage`, 'string', true, '[1,2,3,4,5]'],
    [`${P}zeitraum.nacht.aktiv`, 'boolean', true, true],
    [`${P}zeitraum.gleich.von`, 'string', true, '10:00'],
    [`${P}zeitraum.gleich.bis`, 'string', true, '10:00'],
    [`${P}zeitraum.punkte.von`, 'number', true, Date.parse('2026-09-02T12:05:00Z')],
    [`${P}zeitraum.punkte.bis`, 'number', true, Date.parse('2026-09-03T12:05:00Z')],
    [`${P}zeitraum.iso.von`, 'string', true, '2026-09-04T14:05:00.000Z'],
    [`${P}zeitraum.iso.bis`, 'string', true, '2026-09-04T17:05:00.000Z'],
    [`${P}zeitraum.offen.von`, 'string', true, null],
    [`${P}zeitraum.offen.bis`, 'string', true, '2026-09-05T12:05:00.000Z'],
    [`${P}echo.Alarm.werktags.time`, 'string', true, '06:30:00'],
    [`${P}echo.Alarm.werktags.recurringDays`, 'string', false, 'MO,TU,WE,TH,FR'],
    [`${P}echo.Alarm.mixed.time`, 'mixed', true, '07:15:00'],
    [`${P}echo.Reminder.muell.time`, 'string', true, '19:00:00'],
    [`${P}kalender.datum`, 'string', true, '2026-09-06'],
    [`${P}kalender.tag`, 'number', true, Date.parse('2026-09-07T22:00:00Z')],
    [`${P}kalender.vergangen`, 'string', true, '2026-08-25'],
    [`${P}kalender.nurLesen`, 'string', false, '2026-09-05'],
    [`${P}kalender.unlesbar`, 'string', true, 'bald'],
];

const states = (): Map<string, ReturnType<typeof simulatedStellwerte>[number]> =>
    new Map(simulatedStellwerte(WHEN).map(entry => [entry.object._id, entry]));

describe('the Nachgebildete Stellwerte', () => {
    it.each(TABLE)('hold %s as %s, write %s, with %j', (id, type, write, val) => {
        const entry = states().get(id);

        expect(entry?.object.type).toBe('state');
        expect(entry?.object.common).toMatchObject({ type, write });
        expect(entry?.state?.val).toEqual(val);
    });

    it('hold no state beyond the table', () => {
        const ids = simulatedStellwerte(WHEN)
            .filter(({ object }) => object.type === 'state')
            .map(({ object }) => object._id);

        expect(ids.sort()).toEqual(TABLE.map(([id]) => id).sort());
    });

    it('say in the description of every state that it is simulated and whose form it takes', () => {
        for (const { object } of simulatedStellwerte(WHEN).filter(({ object }) => object.type === 'state')) {
            expect(object.common.desc).toMatch(/nachgebildet, Form aus \S/);
        }
    });

    it('give every level its folder object, before the states below it', () => {
        const entries = simulatedStellwerte(WHEN);
        for (const [index, { object }] of entries.entries()) {
            const parts = object._id.slice(P.length).split('.');
            for (let depth = 1; depth < parts.length; depth++) {
                const level = `${P}${parts.slice(0, depth).join('.')}`;
                const at = entries.findIndex(({ object: other }) => other._id === level);
                expect(at, level).toBeGreaterThanOrEqual(0);
                expect(at, level).toBeLessThan(index);
                expect(entries[at].object.type).toBe('folder');
            }
        }
    });

    it('name their ids as the description holds them', () => {
        expect(S.wecker.tageszeit).toBe(`${P}wecker.tageszeit`);
        expect(S.zeitraum.nacht.wochentage).toBe(`${P}zeitraum.nacht.wochentage`);
        expect(S.kalender.unlesbar).toBe(`${P}kalender.unlesbar`);
    });

    it('read in the forms they stand for', () => {
        const value = (id: string): unknown => simulatedStellwertValues(WHEN)[`${id}.val`];

        expect(readTimeOfDay(value(S.wecker.raster), 'HH:mm')).toEqual({
            kind: 'timeOfDay',
            time: (6 * 60 + 32) * 60_000,
        });
        expect(readTimeOfDay(value(S.wecker.sekunden), 'HH:mm')).toBeUndefined();
        expect(readTimeOfDay(value(S.wecker.minuten), 'minuten')).toEqual({ kind: 'timeOfDay', time: 390 * 60_000 });
        expect(readCalendarDay(value(S.zeitraum.tag.von), 'tag')).toEqual({ kind: 'day', day: dayOf('2026-09-07') });
        expect(readCalendarDay(value(S.kalender.tag), 'tag')).toEqual({ kind: 'day', day: dayOf('2026-09-08') });
        expect(readMoment(value(S.zeitraum.iso.von), 'iso', WHEN.zone)).toEqual({
            kind: 'moment',
            at: WHEN.at + 2 * 3_600_000,
        });
        expect(readWeekdays(value(S.wochentage.cron))).toEqual({ kind: 'days', days: [0, 1] });
        expect(readWeekdays(value(S.wochentage.unlesbar))).toBeUndefined();
    });

    it('count from „now“ on the clock of the server', () => {
        const auckland = new Map(
            simulatedStellwerte({ at: WHEN.at, zone: 'Pacific/Auckland' }).map(({ object, state }) => [
                object._id,
                state?.val,
            ]),
        );

        // In Auckland it is already 5 September, 00:05.
        expect(auckland.get(S.zeitraum.tage.von)).toBe('2026-09-04');
        expect(auckland.get(S.kalender.datum)).toBe('2026-09-07');
        expect(auckland.get(S.zeitraum.tag.von)).toBe(Date.parse('2026-09-07T12:00:00Z'));
    });

    it('carry ts and lc of „now“ in what the host holds', () => {
        const values = simulatedStellwertValues(WHEN);

        expect(values[`${S.wecker.tageszeit}.ts`]).toBe(WHEN.at);
        expect(values[`${S.wecker.tageszeit}.lc`]).toBe(WHEN.at);
    });

    it("answer the host's getObject with the objects, and nothing for another id", async () => {
        expect(await simulatedStellwertObject(S.wecker.minuten)).toMatchObject({ common: { type: 'number' } });
        expect(await simulatedStellwertObject('x.0.y')).toBeNull();
    });

    it('leave the prefill rows of the Zeitpunkte to the Nachgebildete Zeitangaben', async () => {
        expect(await simulatedObject(SIMULATED_IDS.heatingcontrol.zeitpunkt)).toMatchObject({
            common: { type: 'string', role: 'value', unit: 'hh:mm' },
        });
        expect(await simulatedObject(SIMULATED_IDS.heatingcontrol.timer)).toMatchObject({
            common: { type: 'string', role: 'level.timer', unit: 'hh:mm' },
        });
    });
});
