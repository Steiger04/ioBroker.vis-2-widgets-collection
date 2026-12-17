/**
 * Whom a command of the garden reaches besides the Beet it was meant for (ADR-0147).
 */
import { describe, expect, it } from 'vitest';

import type { DeviceReport } from './deviceReports';
import { GARDEN_DEEDS } from './gardenActions';
import type { BedDevice, WateringStop } from './gardenDevices';
import { gardenSituation, reportedGarden } from './gardenSituation';

const said = (val: ioBroker.StateValue, type: ioBroker.CommonType = 'boolean'): DeviceReport => ({
    state: { val, ack: true, ts: 1000, lc: 1000, from: 'demo', q: 0 },
    common: { type, write: true, role: 'state' },
    exists: true,
});
const bed = (id: string, stop: WateringStop | undefined): BedDevice => ({
    id,
    room: 'yard',
    name: id,
    kind: 'bed',
    valve: { oid: `demo.0.${id}`, mapping: { open: [true], closed: [false] } },
    ...(stop ? { stop } : {}),
    minutes: 15,
    tooLongAfter: 60,
});
/** Whom the stop of „herbs“ reaches, while the water of both runs. */
const reached = (stops: readonly (WateringStop | undefined)[], reports: Record<string, DeviceReport> = {}): unknown => {
    const devices = stops.map((stop, index) => bed(['herbs', 'salad'][index], stop));
    const garden = gardenSituation(
        reportedGarden(
            devices,
            new Map(),
            { 'demo.0.herbs': said(true), 'demo.0.salad': said(true), ...reports },
            { current: true, incomplete: false },
        ),
    );
    return GARDEN_DEEDS.stop.reaches?.(garden, 'herbs');
};

describe('whom a stop reaches', () => {
    const HALT = 'demo.0.halt';

    it('is whoever is stopped by the same command, however its value is written', () => {
        const stops = [
            { oid: HALT, value: 0 },
            { oid: HALT, value: '0' },
        ];
        expect(reached(stops, { [HALT]: said(1, 'mixed') })).toEqual(['herbs', 'salad']);
        expect(reached([stops[0], { oid: HALT, value: 5 }], { [HALT]: said(1, 'number') })).toEqual(['herbs']);
    });

    it('is nobody while there is no command yet: one without any is not reached by it', () => {
        expect(reached([{ oid: HALT, value: true }, undefined])).toEqual([]);
    });
});
