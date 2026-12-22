/**
 * The Studio of the page, as the widgets reach it.
 *
 * @module widgets/families/house/shared/rendering/studio/StudioContext
 */
import { createContext } from 'react';

import { graphicsRefusal } from './graphics';
import { createStudio, type Studio } from './studio';

/** The Studio; without a provider it is the one of the page. Its workshop is a part of the bundle of its own. */
export const StudioContext = createContext<Studio>(
    createStudio({
        check: () => graphicsRefusal(),
        open: async () => (await import('../workshop/workshop')).openWorkshop(),
    }),
);
