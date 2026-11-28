/**
 * The status rule of a Heizzone at the module's interface: the entry number it reads through
 * (ADR-0121, ADR-0123). The precedence lists themselves are pinned at the Raumthermostat's widget
 * seam.
 *
 * @module lib/heating/zoneStatus.test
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
