/**
 * The Studio of the page, as the widgets reach it.
 *
 * @module widgets/families/house/shared/rendering/studio/StudioContext
 */
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';

import { DeviceFindings } from './deviceFindings';
import { BY_THE_PAGE, graphicsRefusal } from './graphics';
import type { Refusal } from './pictureOrder';
import { createStudio, type Studio } from './studio';

/** The Studio; without a provider it is the one of the page. Its workshop is a part of the bundle of its own. */
export const StudioContext = createContext<Studio>(
    createStudio({
        check: () => graphicsRefusal(BY_THE_PAGE),
        load: async () => (await import('../workshop/workshop')).openWorkshop,
        findings: new DeviceFindings(() => localStorage),
    }),
);

/** Why the pictures stay drawn on this device, and the way to try it anew. */
export interface StudioRefusal {
    /** Why; nothing while there are pictures, or it is not known yet. */
    readonly refusal: Refusal | undefined;
    /** Forgets it: every widget of the page that has no picture asks for one again. */
    readonly tryAgain: () => void;
}

/**
 * Why the pictures stay drawn on this device, for whoever tells people. What an earlier visit has found out counts too.
 * What else can go wrong shows with the first picture.
 *
 * @param isAsked - Whether to look at once if the device has the graphics for them, before anybody asks for one.
 * @returns The reason, up to date, and the way to try it anew.
 */
export function useStudioRefusal(isAsked = false): StudioRefusal {
    const { subscribe, refusal, tries, tryAgain, look } = useContext(StudioContext);
    const attempt = useSyncExternalStore(subscribe, tries);
    useEffect(() => {
        if (isAsked) {
            void look();
        }
    }, [isAsked, look, attempt]);
    return { refusal: useSyncExternalStore(subscribe, refusal), tryAgain };
}
