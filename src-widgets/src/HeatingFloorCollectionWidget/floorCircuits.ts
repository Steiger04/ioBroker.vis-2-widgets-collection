/**
 * The circuits of the Fußbodenheizung and what its Kartenkopf counts of them (spec „Fußbodenheizung
 * (Typ)“; ADR-0121 Nachtrag 2026-11-28, ADR-0123 Nachtrag 2026-11-28).
 *
 * @module HeatingFloorCollectionWidget/floorCircuits
 * @remarks
 * A circuit is a valve of the flat list (`lib/heating/zoneReading` `readValves`), in circuit-number
 * order; it is only shown, never written. Its state:
 * - `noValve` — no valve id: „–“;
 * - `unassigned` (nicht belegt) — a valve without a zone of the widget: dashed, „–“;
 * - `noValue` — belegt, but its level has not reported (or is no number): „–“ and an empty bar,
 *   never 0 %;
 * - `open` / `closed` — belegt and reported, above 0 or not.
 *
 * Beside its state a circuit carries the Meldung of its Ventilzustand (ADR-0119 Nachtrag
 * 2026-11-29): a valve in fault, else in adaption, by the Meldungs-Regel's table
 * (`lib/heating/deviceMessages` `valveMessagesOf`), named „Kreis m gestört“ / „Kreis m: Ventil-
 * Adaption läuft“ — the circuit number is what the bars show. None without a bound state.
 *
 * A circuit is belegt when its zone reference names one of the zones (1 … `eintragAnzahl`); one
 * beyond the zones reads as nicht belegt, there is no zone to highlight or to control — the rule of
 * the Kreiszuordnung (`lib/heating/valveListShape` `circuitAssignmentOf`). The
 * Kartenkopf counts „n Heizkreise · b belegt“ and the chip „k von b Kreisen geöffnet“ (neutral, a
 * count and not a state) — k from reported levels only: while no belegt circuit has reported, the
 * chip is left out, it would claim what nothing reported. Counted, never stored. Pure; no component.
 */
import { valveMessagesOf, type DeviceMessage, type MessageLevel } from '../lib/heating/deviceMessages';
import { readValves, type StateValues } from '../lib/heating/zoneReading';
import { circuitAssignmentOf, circuitLabelKey } from '../lib/heating/valveListShape';
import { translate } from '../lib/translate';
import type { KartenkopfChip } from '../lib/heating/Kartenkopf';

import type { WidgetData } from '@iobroker/types-vis-2';

/**
 * The number of circuits in words: „1 heating circuit“, „12 heating circuits“.
 *
 * @param count - The number of circuits.
 * @returns The translated text.
 */
const circuitCountText = (count: number): string =>
    count === 1 ? translate('heating_heizkreise_eine') : translate('heating_heizkreise', String(count));

/** What a circuit shows. */
export type CircuitState = 'noValve' | 'unassigned' | 'noValue' | 'open' | 'closed';

/** One circuit as it reads right now. */
export interface Circuit {
    /** The circuit number (the valve number). */
    readonly m: number;
    /** Its Bezeichnung, else „Kreis m“. */
    readonly label: string;
    /** The zone it belongs to; none while nicht belegt. */
    readonly zone: number | undefined;
    readonly state: CircuitState;
    /** The reported level (%), for `open` and `closed`. */
    readonly level: number | undefined;
    /** The Meldung of its Ventilzustand: its level and its text; none while the valve reports none. */
    readonly message?: CircuitMessage;
}

/** The Meldung a circuit's bar marks. */
export interface CircuitMessage {
    readonly level: MessageLevel;
    /** „Kreis m gestört“, „Kreis m: Ventil-Adaption läuft“. */
    readonly text: string;
}

/** The text of a circuit's Meldung: its number in the cause's circuit text. */
const circuitMessageOf = (m: number, message: DeviceMessage | undefined): CircuitMessage | undefined =>
    message && {
        level: message.level,
        text: translate(
            message.cause === 'ventilStoerung' ? 'heating_kreis_stoerung' : 'heating_kreis_adaption',
            String(m),
        ),
    };

/**
 * Reads the circuits.
 *
 * @param data - The widget data.
 * @param values - The host's values map.
 * @param zones - The number of zones (`eintragAnzahl`).
 * @returns Every counted circuit, in circuit order.
 */
export function readCircuits(data: WidgetData, values: StateValues, zones: number): Circuit[] {
    const assignment = circuitAssignmentOf(data, zones);
    return readValves(data, values).map(valve => {
        const stored = data[circuitLabelKey(valve.m)];
        const zone = assignment.zoneOf(valve.m);
        let state: CircuitState;
        if (valve.state.kind === 'unbound') {
            state = 'noValve';
        } else if (zone === undefined) {
            state = 'unassigned';
        } else if (valve.level === undefined) {
            state = 'noValue';
        } else {
            state = valve.level > 0 ? 'open' : 'closed';
        }
        const message = circuitMessageOf(valve.m, valveMessagesOf([valve])[0]);
        return {
            m: valve.m,
            label: typeof stored === 'string' && stored ? stored : translate('heating_kreis', String(valve.m)),
            zone,
            state,
            level: state === 'open' || state === 'closed' ? valve.level : undefined,
            ...(message ? { message } : {}),
        };
    });
}

/** What the Kartenkopf counts. */
export interface CircuitSummary {
    /** The number of circuits. */
    readonly circuits: number;
    /** The circuits belegt (with a zone). */
    readonly assigned: number;
    /** The belegt circuits open; none while no belegt circuit has reported. */
    readonly open?: number;
}

/**
 * Counts the circuits.
 *
 * @param circuits - The circuits.
 * @returns The counts.
 */
export function circuitSummary(circuits: readonly Circuit[]): CircuitSummary {
    const assigned = circuits.filter(({ zone }) => zone !== undefined);
    const reported = assigned.filter(({ state }) => state === 'open' || state === 'closed');
    return {
        circuits: circuits.length,
        assigned: assigned.length,
        ...(reported.length ? { open: reported.filter(({ state }) => state === 'open').length } : {}),
    };
}

/**
 * The Zusammenfassung in words.
 *
 * @param summary - The counts.
 * @returns „12 heating circuits · 6 assigned“.
 */
export const circuitSummaryText = (summary: CircuitSummary): string =>
    `${circuitCountText(summary.circuits)} · ${translate('heating_belegt', String(summary.assigned))}`;

/**
 * The chip „k von b Kreisen geöffnet“.
 *
 * @param summary - The counts.
 * @returns The chip, neutral whatever k — a count, not a state (ADR-0124 Nachtrag 2026-11-29 „the warm
 * tone leaves the family“); none while no belegt circuit has reported.
 */
export function openChip(summary: CircuitSummary): KartenkopfChip | undefined {
    const { open, assigned } = summary;
    if (open === undefined) {
        return undefined;
    }
    return {
        text:
            assigned === 1
                ? translate('heating_kreise_geoeffnet_einer', String(open))
                : translate('heating_kreise_geoeffnet', String(open), String(assigned)),
        tone: 'neutral',
    };
}

/**
 * The circuits of a zone in words: „Kreis 5“, „Kreis 8 und 12“, „Kreise 1, 2, 3“.
 *
 * @param numbers - The circuit numbers, in circuit order.
 * @returns The text; none without a circuit.
 */
export function circuitListText(numbers: readonly number[]): string | undefined {
    switch (numbers.length) {
        case 0:
            return undefined;
        case 1:
            return translate('heating_kreis', String(numbers[0]));
        case 2:
            return translate('heating_kreise_zwei', String(numbers[0]), String(numbers[1]));
        default:
            return translate('heating_kreise_liste', numbers.join(', '));
    }
}
