/**
 * Types for the preview-image generator.
 *
 * @module preview/types
 */

import type { FC } from 'react';

import type { FieldReadingClass } from '@/core/widget/fieldReading';

/**
 * The per-scene demo data a fixture supplies. {@link module:preview/mockContext.buildPreviewContext}
 * fills in the rest of the {@link AllCollectionContextProps} (host theme, socket
 * stub, noop mutators, …) so fixtures stay small.
 */
export interface PreviewSceneContext {
    /** Demo widget config (oid, oidObject, unit, icon, sizes, flags, …). */
    widget: { data: Record<string, unknown>; style?: Record<string, unknown> };
    /** Demo state values, keyed `${oid}.val` / `${oid}.lc`. */
    values: Record<string, unknown>;
    /** Theme mode passed to the host `Theme()`. */
    mode?: 'light' | 'dark';
    /**
     * Whether the host lets the body carry its framed card — the provider's `hostAllowsCard`, as
     * `Generic` hands it for a widget that is not embedded (absent: the provider's default, allowed);
     * an effective `noCard` still takes it away.
     */
    hostAllowsCard?: boolean;
    /**
     * Socket methods beyond the theme stub, laid over it — for a body that reads through the socket
     * (`getObject` for a binding stored with its id alone, `getHistory` for recorded values). The
     * scenes take them from the fakes of the widget tests, so the image follows the tests' data.
     */
    socket?: Record<string, unknown>;
}

/** Whether the image of a scene is finished; `problem` says why it never will be. */
export interface Completion {
    readonly isComplete: boolean;
    readonly problem?: string;
}

/**
 * A declarative preview scene: which component to render, at what size, with
 * which demo context.
 */
export interface PreviewScene {
    /** URL/fixture slug; also the `<slug>` in the PNG filenames. */
    slug: string;
    /** Widget body component to render (e.g. InputCollection). */
    component: FC;
    /**
     * The widget class whose fields the provider reads, as `Generic` hands them over: the Lese-Naht
     * then reads the object and the Wertezuordnung of an id stored alone through the scene's socket,
     * as for an inserted widget. Absent: the data as the scene stores it.
     */
    widgetClass?: FieldReadingClass;
    /** Screenshot size in CSS pixels (rendered at deviceScaleFactor 2). */
    size: { width: number; height: number };
    /**
     * Padding INSIDE `#scene`, in px (default 24). The carded sibling previews
     * need clearance so their elevation shadow is not clipped at the edge;
     * full-bleed scenes (charts that own their whole surface, e.g. echarts)
     * set 0 so the plot reaches the image border.
     */
    padding?: number;
    /** Demo context (partial; host completes it). */
    context: PreviewSceneContext;
    /**
     * The scene's clock: the page runs as if it were this instant (epoch ms) when it loads, and time
     * flows on from there. For a body whose image depends on the time of day — a curve from midnight
     * until now, a holiday planned from next Friday — so the image is the same whenever the
     * generator runs. Absent: the real clock.
     */
    now?: number;
    /**
     * Whether the body shows all it is to show, as a hook inside the scene's provider — for one that goes on
     * after its fonts are there. The driver waits for it and ends with the problem if there is one. Absent:
     * complete with the fonts.
     */
    useCompletion?: () => Completion;
}
