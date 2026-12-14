/**
 * The catalogue of Thermostat-Bedeutungen of the heating family (ADR-0119, ADR-0120).
 *
 * @module widgets/families/heating/shared/meaningCatalog.test
 * @remarks
 * Observed through the catalogue's public reading: the Bedeutungen a type's subset offers, with
 * the shape of their Wertezuordnung and the stored keys of the numbering scheme (ADR-0121). The
 * expected values are the stage-1 spec's table „Form der Wertezuordnung“ and its field names, and
 * the stage-3 spec's „Was gespeichert wird“ (its field names and subsets).
 */
import { describe, expect, it } from 'vitest';

import {
    BOOST_HOLIDAY,
    DEVICE,
    HISTORY,
    MEANINGS,
    NEUTRAL_LABELS,
    ROOM_THERMOSTAT,
    meaningKeys,
} from './meaningCatalog';

/** The Wertezuordnung of a Bedeutung as the spec's table reads: neutral keys and additions. */
const mappingOf = (field: string): { keys: readonly string[]; additions: readonly string[] } | undefined => {
    const mapping = MEANINGS[field as keyof typeof MEANINGS].mapping;
    return mapping && { keys: mapping.keys, additions: mapping.additions };
};

describe('meaning catalogue — the subset of the Raumthermostat', () => {
    it('offers exactly the Bedeutungen of the stage-1 spec, the main Bedeutung soll first', () => {
        expect(ROOM_THERMOSTAT.main).toBe('soll');
        expect(ROOM_THERMOSTAT.meanings).toEqual([
            'soll',
            'ist',
            'luftfeuchte',
            'betriebsart',
            'betriebsartSetzen',
            'boost',
            'boostBeenden',
            'boostRestzeit',
            'urlaub',
            'urlaubEnde',
            'fenster',
            'batterieSchwach',
            'batteriestand',
            'erreichbarkeit',
        ]);
    });

    it('carries the neutral keys and additions of the table „Form der Wertezuordnung“', () => {
        const mappings = Object.fromEntries(ROOM_THERMOSTAT.meanings.map(field => [field, mappingOf(field)]));

        expect(mappings).toEqual({
            soll: undefined,
            ist: undefined,
            luftfeuchte: undefined,
            betriebsart: { keys: ['auto', 'manuell', 'aus', 'boost', 'urlaub'], additions: [] },
            betriebsartSetzen: { keys: ['auto', 'manuell', 'aus'], additions: [] },
            boost: { keys: ['an', 'aus'], additions: [] },
            boostBeenden: { keys: ['beenden'], additions: [] },
            boostRestzeit: { keys: [], additions: ['einheit', 'zeitformat'] },
            urlaub: { keys: ['an', 'aus'], additions: [] },
            urlaubEnde: { keys: [], additions: ['zeitformat'] },
            fenster: { keys: ['zu', 'offen'], additions: [] },
            batterieSchwach: { keys: ['schwach', 'ok'], additions: [] },
            batteriestand: undefined,
            erreichbarkeit: { keys: ['erreichbar', 'unerreichbar'], additions: [] },
        });
    });

    it('marks only betriebsartSetzen and boostBeenden as write only', () => {
        const writeOnly = ROOM_THERMOSTAT.meanings.filter(field => MEANINGS[field].writeOnly);

        expect(writeOnly).toEqual(['betriebsartSetzen', 'boostBeenden']);
    });

    it('labels every Bedeutung with a heating_ key', () => {
        for (const field of ROOM_THERMOSTAT.meanings) {
            expect(MEANINGS[field].label).toMatch(/^heating_[a-z_]+$/);
        }
    });
});

describe('meaning catalogue — the subsets of stage 3 (ADR-0119 Nachtrag 2026-11-29)', () => {
    it('binds a device by its reachability, with the maintenance and energy Bedeutungen', () => {
        expect(DEVICE.main).toBe('erreichbarkeit');
        expect(DEVICE.meanings).toEqual([
            'erreichbarkeit',
            'funkausfallFrueher',
            'funkGeraet',
            'funkZentrale',
            'dutyCycle',
            'batterieSchwach',
            'batteriestand',
            'konfigurationAusstehend',
            'firmware',
            'frostschutz',
            'fehlercode',
        ]);
    });

    it('gives Boost und Urlaub the Raumthermostat subset plus duration, start and holiday temperature', () => {
        expect(BOOST_HOLIDAY.main).toBe('soll');
        expect(BOOST_HOLIDAY.meanings.filter(field => !ROOM_THERMOSTAT.meanings.includes(field))).toEqual([
            'boostDauer',
            'urlaubBeginn',
            'urlaubTemperatur',
        ]);
        expect(ROOM_THERMOSTAT.meanings.every(field => BOOST_HOLIDAY.meanings.includes(field))).toBe(true);
    });

    it('gives the Verlauf the actual value as main Bedeutung and the set point', () => {
        expect(HISTORY).toEqual({ main: 'ist', meanings: ['ist', 'soll'] });
    });

    it('carries the neutral keys and additions of the spec „Was gespeichert wird“', () => {
        const fields = [
            'konfigurationAusstehend',
            'funkGeraet',
            'funkZentrale',
            'dutyCycle',
            'firmware',
            'frostschutz',
            'fehlercode',
            'funkausfallFrueher',
            'dutyCycleZentrale',
            'boostDauer',
            'urlaubBeginn',
            'urlaubTemperatur',
        ];

        expect(Object.fromEntries(fields.map(field => [field, mappingOf(field)]))).toEqual({
            konfigurationAusstehend: { keys: ['ausstehend', 'ok'], additions: [] },
            funkGeraet: undefined,
            funkZentrale: undefined,
            dutyCycle: { keys: ['erreicht', 'ok'], additions: [] },
            firmware: { keys: ['verfuegbar', 'aktuell'], additions: [] },
            frostschutz: { keys: ['aktiv', 'aus'], additions: [] },
            fehlercode: { keys: ['keiner'], additions: [] },
            funkausfallFrueher: { keys: ['ja', 'nein'], additions: [] },
            dutyCycleZentrale: undefined,
            boostDauer: { keys: [], additions: ['einheit'] },
            urlaubBeginn: { keys: [], additions: ['zeitformat'] },
            urlaubTemperatur: undefined,
        });
    });

    it('takes numbers for the radio levels, the central duty cycle and the error code', () => {
        for (const field of ['funkGeraet', 'funkZentrale', 'dutyCycleZentrale', 'fehlercode'] as const) {
            expect(MEANINGS[field].valueTypes, field).toEqual(['number']);
        }
    });

    it('leaves only the central duty cycle outside every subset — a widget binding of the Servicemeldungen', () => {
        const subsets = [ROOM_THERMOSTAT, DEVICE, BOOST_HOLIDAY, HISTORY];
        const outside = (Object.keys(MEANINGS) as (keyof typeof MEANINGS)[]).filter(
            field => !subsets.some(subset => subset.meanings.includes(field)),
        );

        expect(outside).toEqual(['dutyCycleZentrale']);
    });

    it('labels every Bedeutung with a heating_ key and every neutral value with a heating_neutral_ key', () => {
        for (const field of Object.values(MEANINGS)) {
            expect(field.label).toMatch(/^heating_[a-z_]+$/);
            for (const key of field.mapping?.keys ?? []) {
                expect(NEUTRAL_LABELS[key], key).toBe(`heating_neutral_${key}`);
            }
        }
    });

    it('names no field with a trailing digit (the host digit rule)', () => {
        for (const field of Object.keys(MEANINGS)) {
            expect(field).not.toMatch(/\d$/);
        }
    });
});

describe('meaning catalogue — stored keys of a Bedeutung', () => {
    it('stores the unnumbered field, its object and its Wertezuordnung', () => {
        expect(meaningKeys('betriebsart')).toEqual({
            field: 'betriebsart',
            object: 'betriebsartObject',
            mapping: 'betriebsartZuordnung',
        });
    });

    it('puts an entry number before every suffix (ADR-0121)', () => {
        expect(meaningKeys('soll', 3)).toEqual({ field: 'soll3', object: 'soll3Object', mapping: 'soll3Zuordnung' });
        expect(meaningKeys('betriebsart', 3).mapping).toBe('betriebsart3Zuordnung');
    });
});
