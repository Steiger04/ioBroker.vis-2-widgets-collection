/**
 * What the Fußbodenheizung's circuit bars show for their circuits, at the bars' derivation (ADR-0122
 * Nachtrag 2026-11-29 K7): the plan's input, by the rule the bars draw with.
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/circuitBarsShown.test
 * @remarks
 * The dom project's stub translates to the key: the default label „Kreis n“ reads `heating_kreis`
 * (13 characters) whatever the number. The drawing itself is pinned at the widget seam.
 */
import { describe, expect, it } from 'vitest';

import { circuitBarsShown } from './CircuitBar';
import type { Circuit } from './floorCircuits';

/** Circuit `m` with a Bezeichnung longer than its default label. */
const circuit = (m: number): Circuit => ({
    m,
    label: 'Living room by the terrace door',
    zone: 1,
    state: 'open',
    level: 40,
});

describe('circuitBarsShown: one bar per circuit, the widest label the default one', () => {
    it.each<[string, Circuit[], ReturnType<typeof circuitBarsShown>]>([
        ['no circuit', [], { circuits: 0, labelChars: 13 }],
        [
            'three circuits with long Bezeichnungen: they end with an ellipsis',
            [1, 2, 3].map(circuit),
            {
                circuits: 3,
                labelChars: 13,
            },
        ],
    ])('%s', (_case, circuits, shown) => {
        expect(circuitBarsShown(circuits)).toEqual(shown);
    });
});
