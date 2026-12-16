/**
 * Builds the full CollectionContext for a preview scene from its partial demo data.
 *
 * @module preview/mockContext
 * @remarks
 * Reuses the real {@link module:core/widget/CollectionProvider.default}, which runs
 * {@link module:core/theme/useCollectionTheme.useCollectionTheme} on the supplied host
 * theme — so the palette derivations (`withPrimaryAsText` → blue text,
 * `withDerivedSecondary`) apply exactly as in production. The socket is touched
 * by that hook's mount effect and by the house widgets, which follow their device
 * list; the stub below (getState → null) keeps them from crashing and yields the
 * clean host theme with no persisted user theme.
 */

import { Theme } from '@iobroker/gui-components';

import type { AllCollectionContextProps } from '@/types';
import type { PreviewScene } from './types';

/**
 * Stub `Connection`: enough for useCollectionTheme's
 * getState().then().catch() / subscribeState().catch() / unsubscribeState().
 * getState resolves null → no persisted user theme → host theme used as-is.
 */
const stubSocket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    registerConnectionHandler: (): void => undefined,
    unregisterConnectionHandler: (): void => undefined,
    getSystemConfig: (): Promise<object> => Promise.resolve({ common: {}, native: {} }),
} as unknown as AllCollectionContextProps['socket'];

const noop = (): void => undefined;

/**
 * Assembles the CollectionContext for a scene, as `Generic` does: without the card decision, which
 * the provider makes from the scene's `hostAllowsCard` and the effective `noCard`.
 */
export function buildPreviewContext(scene: PreviewScene): AllCollectionContextProps {
    const { values, widget } = scene.context;
    const data = widget.data;
    const mode = scene.context.mode ?? 'light';

    // Mirrors Generic.getPropertyValue: values[`${data[stateName]}.val`].
    const getPropertyValue = (stateName: string): unknown => {
        const oid = data[stateName] as string | undefined;
        return oid ? values[`${oid}.val`] : undefined;
    };

    return {
        id: `preview-${scene.slug}`,
        refService: { current: null },
        style: {},
        widget: { data, style: widget.style ?? {} },
        // As `Generic` does: only a scene whose devices can be operated brings a way to write.
        setValue: scene.context.socket?.setState ?? noop,
        setState: noop,
        values,
        isSignalVisible: () => false,
        getPropertyValue,
        mode,
        // A scene whose body reads objects or history adds those methods over the stub.
        socket: scene.context.socket
            ? ({ ...stubSocket, ...scene.context.socket } as unknown as AllCollectionContextProps['socket'])
            : stubSocket,
        // Host theme: Theme('light') → palette.primary.main #3399CC. CollectionProvider
        // re-merges this through useCollectionTheme.
        theme: Theme(mode) as AllCollectionContextProps['theme'],
    } as unknown as AllCollectionContextProps;
}
