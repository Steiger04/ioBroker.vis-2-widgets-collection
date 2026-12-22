/**
 * The Studio: makes the gerechnete Bilder, one after the other, for every widget of the page (ADR-0148).
 *
 * @module widgets/families/house/shared/rendering/studio/studio
 * @remarks
 * There is one for the page, as a browser gives a page only few graphics contexts. Nothing happens before the first
 * picture is asked for: then it looks whether the device can make one, and only then loads the workshop. It never
 * throws: where there is no picture it says why, and the gezeichnetes Bild stays.
 */
import type { FinishedPicture, PictureOrder, Refusal, StudioAnswer, Workshop } from './pictureOrder';
import { inSlices } from './slices';

/** What the Studio needs. */
export interface StudioParts {
    /** Looks at the graphics of the device; says why it can make no picture, nothing where it can. */
    readonly check: () => Refusal | undefined;
    /** Loads the workshop and opens it. */
    readonly open: () => Promise<Workshop>;
}

/** The Studio as a widget knows it. */
export interface Studio {
    /**
     * Asks for a picture.
     *
     * @param order - The picture.
     * @param signal - Says that nobody waits for it any more.
     * @returns The answer; nothing where it was given up.
     */
    readonly picture: (order: PictureOrder, signal: AbortSignal) => Promise<StudioAnswer | undefined>;
}

/** How many finished pictures are kept: a view that is opened again, two widgets of the same house. */
const KEPT = 6;

/**
 * Opens a Studio.
 *
 * @param parts - What it needs.
 * @param parts.check - Looks at the graphics of the device.
 * @param parts.open - Loads the workshop and opens it.
 * @returns The Studio.
 */
export function createStudio({ check, open }: StudioParts): Studio {
    /** What the graphics are; looked at once. */
    let graphics: { readonly refused?: Refusal } | undefined;
    let workshop: Workshop | undefined;
    /** The last one in the queue. */
    let queue: Promise<unknown> = Promise.resolve();
    /** The finished pictures by their orders, the one used last at the end. */
    const finished = new Map<string, FinishedPicture>();

    async function make(order: PictureOrder, signal: AbortSignal): Promise<StudioAnswer | undefined> {
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                workshop ??= await open();
            } catch {
                return { refused: 'notLoaded' };
            }
            if (signal.aborted) {
                return undefined;
            }
            try {
                const picture = await inSlices(workshop.make(order), signal);
                return picture && { picture };
            } catch {
                // Such as a lost graphics context: a new workshop has a new one.
                workshop.close();
                workshop = undefined;
            }
        }
        return { refused: 'failed' };
    }

    async function answer(order: PictureOrder, signal: AbortSignal): Promise<StudioAnswer | undefined> {
        if (signal.aborted) {
            return undefined;
        }
        const key = JSON.stringify(order);
        const known = finished.get(key);
        if (known) {
            finished.delete(key);
            finished.set(key, known);
            return { picture: known };
        }
        graphics ??= { refused: check() };
        if (graphics.refused) {
            return { refused: graphics.refused };
        }
        const made = await make(order, signal);
        if (made && 'picture' in made) {
            finished.set(key, made.picture);
            if (finished.size > KEPT) {
                finished.delete(finished.keys().next().value!);
            }
        }
        return made;
    }

    return {
        picture: (order, signal) => {
            const next = queue.then(() => answer(order, signal));
            queue = next;
            return next;
        },
    };
}
