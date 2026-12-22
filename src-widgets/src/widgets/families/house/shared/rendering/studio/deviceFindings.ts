/**
 * What the Studio has found out about this device, kept in the browser: that it has no WebGL 2 or no graphics chip, takes
 * too long, or loses its graphics again and again. So it is not tried anew with every loading of the page.
 *
 * @module widgets/families/house/shared/rendering/studio/deviceFindings
 * @remarks
 * A finding can be wrong: the device was busy with something else, or the browser had just lost its graphics. So one
 * counts for an hour only. Is it the same when it is tried again after that, it counts for a week. A graphics chip that
 * was taken away comes back, so that counts for an hour every time; and so does a browser that gives no WebGL 2: it may
 * give it again after it was started anew, and nobody is offered to try it (`PicturesSwitch`).
 *
 * Where the browser keeps nothing it is remembered as long as the page lives.
 */
import { EFFORTS } from './effort';
import type { GraphicsRefusal, Setback } from './pictureOrder';

/** Where it is kept in the browser. */
export const FINDINGS_KEY = 'vis-2-widgets-collection:house:pictures';

const HOUR = 3_600_000;

const WEEK = 7 * 24 * HOUR;

/** What may end by itself. */
const PASSING: ReadonlySet<string> = new Set(['noWebGl', 'contextLost']);

/** One finding. */
interface Finding {
    /** When (ms). */
    readonly at: number;
    /** How many times it was found, each time after the last one had run out. */
    readonly times: number;
}

/** All of them. */
interface Findings {
    readonly noWebGl?: Finding;
    readonly noGpu?: Finding;
    readonly contextLost?: Finding;
    /** The effort (`EFFORTS`) that is left for a device that takes too long; none after the last one. */
    readonly tooSlow?: Finding & { readonly effort: number };
}

const isFinding = (value: unknown): value is Finding =>
    typeof value === 'object' &&
    value !== null &&
    'at' in value &&
    typeof value.at === 'number' &&
    'times' in value &&
    typeof value.times === 'number';

/** What was kept, as far as it can be read. */
function parsed(text: string | null): Findings {
    try {
        const { noWebGl, noGpu, contextLost, tooSlow } = (JSON.parse(text ?? '{}') ?? {}) as Record<string, unknown>;
        return {
            ...(isFinding(noWebGl) ? { noWebGl } : {}),
            ...(isFinding(noGpu) ? { noGpu } : {}),
            ...(isFinding(contextLost) ? { contextLost } : {}),
            ...(isFinding(tooSlow) && 'effort' in tooSlow && typeof tooSlow.effort === 'number'
                ? { tooSlow: { ...tooSlow, effort: tooSlow.effort } }
                : {}),
        };
    } catch {
        return {};
    }
}

/** What is known of the device. */
export class DeviceFindings {
    readonly #storage: () => Storage;

    #found: Findings | undefined;

    /**
     * @param storage - Where it is kept; asking for it may throw.
     */
    constructor(storage: () => Storage) {
        this.#storage = storage;
    }

    /** Why this device is not tried at the moment; nothing where it is. */
    get refusal(): GraphicsRefusal | Setback | undefined {
        const known = (['noWebGl', 'noGpu', 'contextLost'] as const).find(what => this.#counts(what));
        if (known) {
            return known;
        }
        return this.effort < EFFORTS.length ? undefined : 'tooSlow';
    }

    /** The effort a picture is made with (`EFFORTS`); beyond the last one it is too slow for any. */
    get effort(): number {
        return this.#counts('tooSlow') ? (this.#all.tooSlow?.effort ?? 0) : 0;
    }

    /** Its browser gives no WebGL 2. */
    noWebGl(): void {
        this.#keep({ ...this.#all, noWebGl: this.#again('noWebGl') });
    }

    /** It has no graphics chip. */
    noGpu(): void {
        this.#keep({ ...this.#all, noGpu: this.#again('noGpu') });
    }

    /** The browser took its graphics away, and again when it was tried anew. */
    contextLost(): void {
        this.#keep({ ...this.#all, contextLost: this.#again('contextLost') });
    }

    /**
     * It takes too long.
     *
     * @param effort - The effort that is left (`EFFORTS`).
     */
    tooSlow(effort: number): void {
        this.#keep({ ...this.#all, tooSlow: { ...this.#again('tooSlow'), effort } });
    }

    /** It makes the best picture in time. */
    fastEnough(): void {
        const { tooSlow, ...others } = this.#all;
        if (tooSlow) {
            this.#keep(others);
        }
    }

    /** Forgets everything: the device is to be tried anew. */
    forget(): void {
        this.#keep({});
    }

    get #all(): Findings {
        if (!this.#found) {
            try {
                this.#found = parsed(this.#storage().getItem(FINDINGS_KEY));
            } catch {
                this.#found = {};
            }
        }
        return this.#found;
    }

    #counts(what: keyof Findings): boolean {
        const finding = this.#all[what];
        if (!finding) {
            return false;
        }
        const age = Date.now() - finding.at;
        // One from the future is of a clock that was wrong.
        return age >= 0 && age < (finding.times > 1 && !PASSING.has(what) ? WEEK : HOUR);
    }

    #again(what: keyof Findings): Finding {
        const times = this.#all[what]?.times ?? 0;
        return { at: Date.now(), times: this.#counts(what) ? times : times + 1 };
    }

    #keep(found: Findings): void {
        this.#found = found;
        try {
            if (Object.keys(found).length) {
                this.#storage().setItem(FINDINGS_KEY, JSON.stringify(found));
            } else {
                this.#storage().removeItem(FINDINGS_KEY);
            }
        } catch {
            // The browser keeps nothing: it is remembered as long as the page lives.
        }
    }
}
