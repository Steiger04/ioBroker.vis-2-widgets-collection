/**
 * The blinking of the colon between hours and minutes: when it is lit, for every running clock of the family alike.
 *
 * @module widgets/families/datetime/shared/blink
 * @remarks
 * Read from the device's clock on a beat all clocks share ({@link module:widgets/families/shared/beat}), so they blink as one and
 * a tablet paints a colon twice per blink and nothing in between. The beat sets the element's visibility itself: rendering
 * it through React took more than twice the work. Not a CSS animation: a fade paints every frame, and
 * one in steps still keeps the compositor awake between its steps (ADR-0129, Nachtrag 2026-12-14). No tempo flashes
 * more than three times a second (WCAG 2.3.1).
 *
 * Holds state in the module: its tests belong into the vitest project `dom`.
 */
import { useLayoutEffect, useRef, type RefObject } from 'react';

import type { DateTimeClockFieldsRxData } from '@/types/field-definitions/date-time-fields';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { createBeat, onBeat, type Beat } from '@/widgets/families/shared/beat';
import { SECOND } from '@/widgets/families/shared/durations';

/** How fast a colon blinks, as `blinktempo` stores it. */
export type BlinkTempo = NonNullable<DateTimeClockFieldsRxData['blinktempo']>;

/** How long a colon is lit and how long it is out, in ms, with the beat that goes by it. */
interface Blink {
    readonly half: number;
    readonly beat: Beat;
}

const BLINKS: Readonly<Record<BlinkTempo, Blink>> = {
    ruhig: { half: SECOND, beat: onBeat },
    normal: { half: SECOND / 2, beat: createBeat(SECOND / 2) },
    schnell: { half: SECOND / 4, beat: createBeat(SECOND / 4) },
};

/** What a widget stores about its colon. */
type BlinkData = Pick<DateTimeClockFieldsRxData, 'doppelpunktBlinken' | 'blinktempo'>;

/**
 * How the colon of a widget's running clock blinks.
 *
 * @param data - The widget's fields, read through the Lese-Naht.
 * @param data.doppelpunktBlinken - Whether it blinks.
 * @param data.blinktempo - How fast; an unknown value reads as the default.
 * @returns The tempo; `undefined` while it stands still.
 */
export const colonBlink = ({ doppelpunktBlinken, blinktempo }: BlinkData): BlinkTempo | undefined =>
    doppelpunktBlinken !== true
        ? undefined
        : blinktempo === 'ruhig' || blinktempo === 'schnell'
          ? blinktempo
          : 'normal';

/**
 * Lets an element blink. Each half of a blink begins with a step of the clock, the lit one first.
 *
 * @param tempo - How fast it blinks.
 * @returns The ref of the element, which may set no `visibility` of its own: out, it keeps its room. It always shows
 *   for a user who asked for less motion.
 */
export function useBlink(tempo: BlinkTempo): RefObject<HTMLElement | null> {
    const element = useRef<HTMLElement>(null);
    const still = useReducedMotion();
    // Before the page is painted, so nothing flashes; on the element itself, so no blink renders a component.
    useLayoutEffect(() => {
        const { half, beat } = BLINKS[tempo];
        const show = (): void => {
            if (element.current) {
                const lit = still || Math.floor(Date.now() / half) % 2 === 0;
                element.current.style.visibility = lit ? '' : 'hidden';
            }
        };
        show();
        return still ? undefined : beat(show);
    }, [tempo, still]);
    return element;
}
