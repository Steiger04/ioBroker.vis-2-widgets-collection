import type { CSSProperties } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { BLENDING } from './RenderedPicture';

/**
 * Lets something that lies over a gerechnetes Bild come and go with it.
 *
 * @param shown - Whether that picture is the one that is seen.
 * @returns The styles of what lies over it.
 */
export default function useBlendedWith(shown: boolean): CSSProperties {
    const still = useReducedMotion();
    return {
        opacity: shown ? 1 : 0,
        // Hidden it does not pulse either.
        visibility: shown ? 'visible' : 'hidden',
        transition: still ? 'none' : `opacity ${BLENDING}ms ease, visibility ${BLENDING}ms`,
    };
}
