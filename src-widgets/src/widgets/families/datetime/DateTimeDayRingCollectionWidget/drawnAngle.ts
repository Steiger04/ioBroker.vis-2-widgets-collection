/**
 * The angle a drawing turns a part by, read from the drawing itself: the `rotate(…)` of its SVG `transform` — for the
 * Jetzt-Marke of the ring and the hands of a clock face. No hook in the production code.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/drawnAngle
 */

/**
 * The angle an element is turned by, clockwise from the top.
 *
 * @param element - The drawn part; it must be turned by `rotate(…)`.
 * @returns The angle in degrees, 0 to 360.
 */
export function drawnAngleOf(element: Element | null): number {
    const turn = /rotate\(\s*(-?[\d.]+)/.exec(element?.getAttribute('transform') ?? '');
    if (!turn) {
        throw new Error('The element is not turned by rotate(…).');
    }
    return ((Number(turn[1]) % 360) + 360) % 360;
}
