/**
 * Loads a widget module by name, for the tests that walk the roster.
 *
 * @module testing/loadWidgetClass
 */
import { widgetFolder } from '@/widgetsRegistry';

/**
 * The default export of a widget module: its class, typed as the calling test needs it.
 *
 * The module's folder comes from the registry (its set's folder below src/), so the path is
 * assembled at run time. Vite's dynamic-import-vars turns a variable into a glob of one path
 * segment only, and `widgetFolder` spans several (`widgets/families/heating/<name>`) — hence
 * `@vite-ignore`: vitest resolves the path relative to this file when the import runs. Mocks the
 * calling test registers for the module's imports apply all the same.
 *
 * @param name - A module of the roster, or the template widget.
 * @returns The module's default export.
 */
export const loadWidgetClass = async <T>(name: string): Promise<T> =>
    ((await import(/* @vite-ignore */ `../${widgetFolder(name)}/${name}.tsx`)) as { default: T }).default;
