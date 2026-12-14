/**
 * Where a drawn arc of a ring lies, read from the drawing itself: the points of its SVG path and of its dot — for the
 * Terminbögen of the Tagesring. No hook in the production code.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/drawnArc
 */

/** An arc as it is drawn, in degrees clockwise from the top. */
export interface DrawnArc {
    /** Where its dot stands. */
    readonly dot: number;
    /** Where its line begins and ends; none for a dot alone. */
    readonly line?: { readonly from: number; readonly to: number };
}

/** The angle of a point around a middle, clockwise from the top, 0 to 360, to a hundredth of a degree. */
function angleOf(x: number, y: number, middle: number): number {
    const degrees = (Math.atan2(x - middle, middle - y) * 180) / Math.PI;
    return Math.round((((degrees % 360) + 360) % 360) * 100) / 100;
}

/**
 * An arc around the middle of the SVG it is drawn in.
 *
 * @param element - The drawn arc: a group with a `circle` (its dot) and perhaps a `path` (`M x y A … x y`).
 * @returns Where it lies.
 */
export function drawnArcOf(element: Element): DrawnArc {
    const svg = element.closest('svg');
    const middle = Number(svg?.getAttribute('width')) / 2;
    const dot = element.querySelector('circle');
    if (!dot || Number.isNaN(middle)) {
        throw new Error('The element is no arc of a ring.');
    }
    const numbers = (element.querySelector('path')?.getAttribute('d') ?? '').match(/-?[\d.]+(e-?\d+)?/g)?.map(Number);
    return {
        dot: angleOf(Number(dot.getAttribute('cx')), Number(dot.getAttribute('cy')), middle),
        ...(numbers && {
            line: {
                from: angleOf(numbers[0], numbers[1], middle),
                to: angleOf(numbers[numbers.length - 2], numbers[numbers.length - 1], middle),
            },
        }),
    };
}
