/**
 * The candidate store keyed by the picked device (ADR-0121 Nachtrag 2026-11-29, K4): recorded under
 * the unnumbered main Bedeutung and the picked id, read for entry n through the id at that entry's
 * main field, filtered to the entry's still-empty fields.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import {
    openCandidatesOf,
    recordOpenCandidates,
    resetOpenCandidates,
    stillOpenCandidatesOf,
} from './prefillCandidates';

const DEVICE = 'hm.0.DEV.1.SET_POINT_TEMPERATURE';
const OPEN = {
    fenster: ['hm.0.DEV.3.STATE', 'hm.0.DEV.4.STATE'],
    luftfeuchte: ['hm.0.DEV.1.HUMIDITY', 'hm.0.DEV.2.HUMIDITY'],
};

beforeEach(() => {
    resetOpenCandidates();
});

describe('prefill candidates — keyed by the picked device', () => {
    it('reads the record of an entry through the id at its main field, whatever its number', () => {
        recordOpenCandidates('soll', DEVICE, OPEN);

        expect(openCandidatesOf({ soll2: DEVICE }, 'soll', 2)).toEqual(OPEN);
        // Renumbered without any list editor (a vis-2 undo): the record goes with the device.
        expect(openCandidatesOf({ soll5: DEVICE }, 'soll', 5)).toEqual(OPEN);
        expect(openCandidatesOf({ soll2: 'other.0.SET' }, 'soll', 2)).toBeUndefined();
    });

    it('reads the single-room type under the same key, without a number', () => {
        recordOpenCandidates('soll', DEVICE, OPEN);

        expect(openCandidatesOf({ soll: DEVICE }, 'soll')).toEqual(OPEN);
    });

    it('filters to the entry’s still-empty fields, each entry on its own', () => {
        recordOpenCandidates('soll', DEVICE, OPEN);
        const data = { soll1: DEVICE, fenster1: 'chosen.0.STATE', soll2: DEVICE };

        expect(stillOpenCandidatesOf(data, 'soll', 1)).toEqual([['luftfeuchte', OPEN.luftfeuchte]]);
        expect(stillOpenCandidatesOf(data, 'soll', 2)).toEqual([
            ['fenster', OPEN.fenster],
            ['luftfeuchte', OPEN.luftfeuchte],
        ]);
    });

    it('has nothing for an empty main field or an unrecorded device', () => {
        recordOpenCandidates('soll', DEVICE, OPEN);

        expect(stillOpenCandidatesOf({}, 'soll', 1)).toEqual([]);
        expect(stillOpenCandidatesOf({ soll1: '' }, 'soll', 1)).toEqual([]);
        expect(stillOpenCandidatesOf({ soll1: 'other.0.SET' }, 'soll', 1)).toEqual([]);
    });

    it('lets the next pick of the device replace the record, a pick without open Bedeutungen remove it', () => {
        recordOpenCandidates('soll', DEVICE, OPEN);
        recordOpenCandidates('soll', DEVICE, { fenster: OPEN.fenster });

        expect(openCandidatesOf({ soll: DEVICE }, 'soll')).toEqual({ fenster: OPEN.fenster });

        recordOpenCandidates('soll', DEVICE, {});

        expect(openCandidatesOf({ soll: DEVICE }, 'soll')).toBeUndefined();
    });
});
