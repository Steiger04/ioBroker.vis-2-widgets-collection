/**
 * The natural order of picked ids: a multi-pick appends its entries and circuits in it (ADR-0121
 * Nachtrag 2026-11-28).
 *
 * @module widgets/families/heating/shared/naturalIdOrder.test
 */
import { describe, expect, it } from 'vitest';

import { naturalIdOrder } from './naturalIdOrder';

describe('naturalIdOrder', () => {
    it('puts channel 2 before channel 10', () => {
        expect(
            naturalIdOrder([
                'hm-rpc.0.001B0000000F01:10.LEVEL',
                'hm-rpc.0.001B0000000F01:2.LEVEL',
                'hm-rpc.0.001B0000000F01:1.LEVEL',
            ]),
        ).toEqual([
            'hm-rpc.0.001B0000000F01:1.LEVEL',
            'hm-rpc.0.001B0000000F01:2.LEVEL',
            'hm-rpc.0.001B0000000F01:10.LEVEL',
        ]);
    });

    it('orders the text between the numbers by its characters', () => {
        expect(naturalIdOrder(['b.setpoint', 'a2.setpoint', 'a.setpoint', 'B.setpoint'])).toEqual([
            'B.setpoint',
            'a.setpoint',
            'a2.setpoint',
            'b.setpoint',
        ]);
    });

    it('compares numbers by value, leading zeros not counting before the length', () => {
        expect(naturalIdOrder(['x.010', 'x.9', 'x.10'])).toEqual(['x.9', 'x.10', 'x.010']);
    });

    it('keeps one of each id and drops empty ones', () => {
        expect(naturalIdOrder(['x.2', '', 'x.1', 'x.2'])).toEqual(['x.1', 'x.2']);
    });

    it('leaves its argument as it is', () => {
        const ids = ['x.2', 'x.1'];

        naturalIdOrder(ids);

        expect(ids).toEqual(['x.2', 'x.1']);
    });
});
