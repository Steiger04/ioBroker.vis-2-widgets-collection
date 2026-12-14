/**
 * The runtime context of the Collection widgets.
 *
 * @module core/state/CollectionContext
 * @remarks
 * `Generic` builds it from the vis-2 widget context; {@link module:core/widget/CollectionProvider}
 * hands it down with the widget data read in (Lese-Naht) and the effective theme. The hooks that read
 * and write values (`useValueState`, `useDebounce`, `useData`) take it from here, without the provider
 * and what the provider builds on.
 */

import { createContext } from 'react';

import type { AllCollectionContextProps } from '@/types';

/**
 * Runtime context used by all Collection widgets.
 */
const CollectionContext = createContext<AllCollectionContextProps>({} as AllCollectionContextProps);

export { CollectionContext };
