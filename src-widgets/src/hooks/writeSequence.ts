/**
 * A sequence of several Stellwerte of one action, written through the Schreibkette (ADR-0144 Nr. 6,
 * ADR-0134 Nachtrag „the sequence rides the Schreibkette“).
 *
 * @module hooks/writeSequence
 * @remarks
 * Each step names a chain ({@link module:hooks/useValueState.default} with confirmed writing) and the
 * value it writes. The first step goes as its control writes — at once (`immediate`) or after the
 * chain's rest; each further step goes at once as soon as the step before is taken (the socket
 * answered), never waiting for `ack` or the echo. A step that is not taken — rejected, dropped, past
 * its deadline without an answer, or stopped by the chain's guards — ends the sequence; the steps
 * before it stay written. Each step reports its outcome through its chain and its ticket. Locking the
 * controls while a sequence runs is the caller's (ADR-0134 Nr. 5). The heating's ordered write
 * (`lib/heating/useOrderedWrite`) stays the heating's: it writes past the chain.
 */
import type { UpdateValueOptions, UseValueStateReturn, WriteTicket } from './useValueState';

/** One step: the chain of a Stellwert and the value to write. */
export interface SequenceStep {
    readonly chain: Pick<UseValueStateReturn<true>, 'updateValue'>;
    readonly value: string | number | boolean;
}

/** What a sequence wrote. */
export interface SequenceResult {
    /** The ticket of each step sent, in order. */
    readonly tickets: readonly WriteTicket[];
    /** The index of the step that was not taken; absent when every step was. */
    readonly stoppedAt?: number;
}

/**
 * Writes the steps in order through their chains.
 *
 * @param steps - The steps, in the order the backend shall receive them.
 * @param first - How the first step goes, as its control writes (`{ immediate: true }` for a discrete
 *   action); the further steps always go at once.
 * @returns The tickets of the steps sent and where the sequence stopped.
 */
export default async function writeSequence(
    steps: readonly SequenceStep[],
    first?: UpdateValueOptions,
): Promise<SequenceResult> {
    const tickets: WriteTicket[] = [];
    for (const [index, { chain, value }] of steps.entries()) {
        const ticket = chain.updateValue(value, index === 0 ? first : { immediate: true });
        if (!ticket) {
            return { tickets, stoppedAt: index };
        }
        tickets.push(ticket);
        if (!(await ticket.taken)) {
            return { tickets, stoppedAt: index };
        }
    }
    return { tickets };
}
