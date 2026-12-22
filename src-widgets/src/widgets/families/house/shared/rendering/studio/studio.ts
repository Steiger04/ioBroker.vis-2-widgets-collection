/**
 * The Studio: makes the gerechnete Bilder, one after the other, for every widget of the page (ADR-0148).
 *
 * @module widgets/families/house/shared/rendering/studio/studio
 * @remarks
 * There is one for the page, as a browser gives a page only few graphics contexts. Nothing happens before the first
 * picture is asked for: then it looks whether the device can make one, and only then loads the workshop. It never
 * throws: where there is no picture it says why, and the gezeichnetes Bild stays.
 *
 * A device that is too slow for a picture gets one that costs less, and none where even the least takes too long. What
 * it has found out about the device it remembers (`deviceFindings`) and asks again only when that has run out, or when
 * somebody wants it to ({@link Studio.tryAgain}).
 *
 * Before it says that a device is too slow for all of them it waits a moment and tries the least once more: a page that is
 * just being opened keeps the device busy.
 *
 * After a while without work it gives the graphics chip back. The finished pictures do not need it.
 */
import type { DeviceFindings } from './deviceFindings';
import { EFFORTS, type Effort } from './effort';
import type { FinishedPicture, GraphicsRefusal, PictureOrder, Refusal, StudioAnswer, Workshop } from './pictureOrder';
import { inSlices } from './slices';

/** What the Studio needs. */
export interface StudioParts {
    /** Looks at the graphics of the device; says why it can make no picture, nothing where it can. */
    readonly check: () => Promise<GraphicsRefusal | undefined>;
    /** Loads the workshop; what it gives opens it. */
    readonly load: () => Promise<() => Workshop>;
    /** What is known of the device. */
    readonly findings: DeviceFindings;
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
    /** Why there are no pictures on this device; nothing while there are, or nobody has asked for one yet. */
    readonly refusal: () => Refusal | undefined;
    /** How many times it was told to try again: whoever got no picture asks anew when it changes. */
    readonly tries: () => number;
    /** Forgets what is known of the device and tries it anew. */
    readonly tryAgain: () => void;
    /**
     * Tells when {@link refusal} or {@link tries} change.
     *
     * @param listener - Told so.
     * @returns Ends it.
     */
    readonly subscribe: (listener: () => void) => () => void;
}

/** How many finished pictures are kept: a view that is opened again, two widgets of the same house. */
const KEPT = 6;

/** How long there has to be nothing to do before the graphics chip is given back (ms). */
export const IDLE = 60_000;

/** How long it lets a device that seems too slow come to rest before it tries once more (ms). */
const REST = 1500;

/** Lets the device come to rest; no longer than somebody waits, as all other pictures wait too. */
const comeToRest = (signal: AbortSignal): Promise<void> =>
    new Promise(resolve => {
        const timer = setTimeout(resolve, signal.aborted ? 0 : REST);
        signal.addEventListener('abort', () => {
            clearTimeout(timer);
            resolve();
        });
    });

/**
 * Opens a Studio.
 *
 * @param parts - What it needs.
 * @param parts.check - Looks at the graphics of the device.
 * @param parts.load - Loads the workshop.
 * @param parts.findings - What is known of the device.
 * @returns The Studio.
 */
export function createStudio({ check, load, findings }: StudioParts): Studio {
    /** Whether the graphics were looked at and are good. */
    let isChecked = false;
    /** Opens the workshop, once it is loaded. */
    let open: (() => Workshop) | undefined;
    let workshop: Workshop | undefined;
    /** Why there was no picture the last time, where the device is not to blame for good. */
    let trouble: Refusal | undefined;
    let tries = 0;
    /** The last one in the queue. */
    let queue: Promise<unknown> = Promise.resolve();
    let resting: ReturnType<typeof setTimeout> | undefined;
    /** The finished pictures by their orders, the one used last at the end. */
    const finished = new Map<string, FinishedPicture>();
    const listeners = new Set<() => void>();

    const refusal = (): Refusal | undefined => findings.refusal ?? trouble;

    /** Does something and tells where that changes why there are no pictures. */
    function telling(change: () => void): void {
        const before = refusal();
        change();
        if (refusal() !== before) {
            listeners.forEach(listener => listener());
        }
    }

    /** Gives back everything. Where that fails there is nothing more to be done with that workshop. */
    function close(): void {
        const closing = workshop;
        workshop = undefined;
        try {
            closing?.close();
        } catch {
            // The next picture opens another one.
        }
    }

    /** Gives back the graphics chip, and everything where that fails. */
    function rest(): void {
        try {
            workshop?.rest();
        } catch {
            close();
        }
    }

    async function make(order: PictureOrder, signal: AbortSignal): Promise<StudioAnswer | undefined> {
        let isSecondLook = false;
        for (let failures = 0; failures < 2;) {
            const effort = EFFORTS[findings.effort] as Effort | undefined;
            if (!effort) {
                close();
                return { refused: 'tooSlow' };
            }
            try {
                open ??= await load();
            } catch {
                return { refused: 'notLoaded' };
            }
            if (signal.aborted) {
                return undefined;
            }
            let isLost = false;
            try {
                workshop ??= open();
                const made = await inSlices(workshop.make(order, effort), signal);
                if (made === 'tooSlow') {
                    if (effort === EFFORTS[EFFORTS.length - 1] && !isSecondLook) {
                        isSecondLook = true;
                        await comeToRest(signal);
                        continue;
                    }
                    telling(() => findings.tooSlow(EFFORTS.indexOf(effort) + 1));
                    continue;
                }
                if (made !== 'contextLost') {
                    if (made && effort === EFFORTS[0]) {
                        findings.fastEnough();
                    }
                    return made && { picture: made };
                }
                isLost = true;
            } catch {
                // It can not make this one, or something went wrong with it.
            }
            failures++;
            if (!isLost) {
                close();
                continue;
            }
            // It takes hold of the graphics anew with the next picture; what it has built is still good.
            rest();
            if (failures === 2) {
                telling(() => findings.contextLost());
                return { refused: 'contextLost' };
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
        if (findings.refusal) {
            return { refused: findings.refusal };
        }
        if (!isChecked) {
            const refused = await check();
            if (refused) {
                telling(() => findings[refused]());
                return { refused };
            }
            isChecked = true;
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

    /** Answers, and gives the graphics chip back once there is nothing more to do. */
    async function work(order: PictureOrder, signal: AbortSignal): Promise<StudioAnswer | undefined> {
        clearTimeout(resting);
        const answered = await answer(order, signal);
        if (answered) {
            telling(() => {
                trouble = 'refused' in answered ? answered.refused : undefined;
            });
        }
        clearTimeout(resting);
        resting = workshop && setTimeout(rest, IDLE);
        return answered;
    }

    return {
        picture: (order, signal) => {
            const next = queue.then(() => work(order, signal)).catch((): StudioAnswer => ({ refused: 'failed' }));
            queue = next;
            return next;
        },
        refusal,
        tries: () => tries,
        tryAgain: () => {
            findings.forget();
            trouble = undefined;
            isChecked = false;
            finished.clear();
            tries++;
            listeners.forEach(listener => listener());
        },
        subscribe: listener => {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
    };
}
