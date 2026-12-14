/**
 * The status rule of a Heizzone at the module's interface: the entry number it reads through
 * (ADR-0121, ADR-0123). The precedence lists themselves are pinned at the Raumthermostat's widget
 * seam.
 *
 * @module widgets/families/heating/shared/zoneStatus.test
 * @remarks
 * Runs in the dom project (`DOM_TS_TESTS`): chip and hint line are translated, and the stub's `t`
 * returns the key. Widget data and values are written by hand, as the pick stores them and as the
 * host spreads them (`<id>.val`, `.q`).
 */
import { describe, expect, it } from 'vitest';

import { readZone, type StateValues } from './zoneReading';
import { zoneStatus } from './zoneStatus';

import type { WidgetData } from '@iobroker/types-vis-2';

const CONTEXT = { now: 0, lang: 'en' };

/** Entry 2 with its window open, the unnumbered binding with its device unreachable. */
const DATA: WidgetData = {
    erreichbarkeit: 'dev.0.room.unreach',
    erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
    fenster2: 'dev.0.e2.window',
    fenster2Zuordnung: { zu: [false], offen: [true] },
};
const VALUES: StateValues = {
    'dev.0.room.unreach.val': true,
    'dev.0.room.unreach.q': 0,
    'dev.0.e2.window.val': true,
    'dev.0.e2.window.q': 0,
};

describe('the entry number', () => {
    it('reads the status of entry 2 from its numbered binding', () => {
        const status = zoneStatus(readZone(DATA, VALUES, 2), CONTEXT);

        expect(status.chip?.tone).toBe('kühl');
        expect(status.unreachable).toBe(false);
        expect(status.tile).toMatchObject({ tone: 'kühl' });
    });

    it('reads the unnumbered binding without a number, as before', () => {
        const status = zoneStatus(readZone(DATA, VALUES), CONTEXT);

        expect(status.chip?.tone).toBe('störung');
        expect(status.unreachable).toBe(true);
        expect(status.hint?.message).toBe('störung');
    });
});

describe('the short line (Kurzzeile): the hint line in short form', () => {
    /** One zone: a set-point, an operating mode with its mapping and a battery, all reported. */
    const ZONE: WidgetData = {
        soll: 'dev.0.z.setpoint',
        betriebsart: 'dev.0.z.mode',
        betriebsartZuordnung: { auto: [0], manuell: [1] },
        batterieSchwach: 'dev.0.z.battery',
        batterieSchwachZuordnung: { schwach: [true], ok: [false] },
        erreichbarkeit: 'dev.0.z.unreach',
        erreichbarkeitZuordnung: { erreichbar: [false], unerreichbar: [true] },
    };
    const reported = (values: Record<string, unknown>): StateValues =>
        Object.fromEntries(
            Object.entries({ setpoint: 21, mode: 1, battery: false, unreach: false, ...values }).flatMap(
                ([name, val]) => [
                    [`dev.0.z.${name}.val`, val],
                    [`dev.0.z.${name}.q`, 0],
                ],
            ),
        ) as unknown as StateValues;
    const lineOf = (data: WidgetData, values: StateValues): ReturnType<typeof zoneStatus>['line'] =>
        zoneStatus(readZone(data, values), CONTEXT).line;

    it('reads the operating mode and the valve in the quiet case', () => {
        const data = { ...ZONE, ventilAnzahl: 1, ventil1: 'dev.0.z.valve' };

        expect(lineOf(data, reported({ valve: 23 }))).toEqual({
            text: 'heating_neutral_manuell · heating_kurz_ventil',
        });
    });

    it('leaves the valve part out without a bound valve, and shows it unreported without a number', () => {
        expect(lineOf(ZONE, reported({}))).toEqual({ text: 'heating_neutral_manuell' });

        const data = { ...ZONE, ventilAnzahl: 1, ventil1: 'dev.0.z.valve' };
        expect(lineOf(data, { ...reported({ valve: 23 }), 'dev.0.z.valve.q': 0x20 })).toEqual({
            text: 'heating_neutral_manuell · heating_kurz_ventil',
        });
    });

    it('shows „–“ for an operating mode that has not reported, and no line without anything to say', () => {
        expect(lineOf(ZONE, { ...reported({}), 'dev.0.z.mode.q': 0x20 })).toEqual({ text: '–' });
        expect(lineOf({ soll: 'dev.0.z.setpoint' }, reported({}))).toBeUndefined();
    });

    it('takes the Meldungen of the hint line, the battery shortened', () => {
        expect(lineOf(ZONE, reported({ battery: true }))).toEqual({
            text: 'heating_kurz_batterie_schwach',
            message: 'hinweis',
        });
        expect(lineOf(ZONE, reported({ battery: true, unreach: true }))).toEqual({
            text: 'heating_hinweis_keine_verbindung',
            message: 'störung',
        });
    });

    it('keeps the hint line itself unchanged in the quiet case', () => {
        expect(zoneStatus(readZone(ZONE, reported({})), CONTEXT).hint).toEqual({ text: 'heating_hinweis_manuell' });
    });
});
