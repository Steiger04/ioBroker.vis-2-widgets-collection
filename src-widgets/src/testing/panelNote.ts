/**
 * Reads a note of a date-and-time widget in its attribute panel (`widgets/families/datetime/shared/PanelNote`).
 *
 * @module testing/panelNote
 */
import { createTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { renderComponent } from './testHarness';

/** A field as vis-2 reads it. */
interface Field {
    name: string;
    component: (field: unknown, data: unknown, onDataChange: unknown, props: unknown) => ReactElement;
}

/** The class of a widget type. */
interface WidgetType {
    getWidgetInfo: () => { visAttrs: readonly { fields?: unknown }[] };
}

/**
 * Shows a note as the panel does.
 *
 * @param type - The class of the widget type.
 * @param about - What the note is about.
 * @param selectedWidgets - The selected widgets.
 * @returns What its InfoBox says right now; nothing without one.
 */
export function panelNote(
    type: WidgetType,
    about: string,
    selectedWidgets: readonly string[] = ['w000001'],
): () => string | undefined {
    const fields = type.getWidgetInfo().visAttrs.flatMap(group => group.fields as Field[]);
    const field = fields.find(({ name }) => name === `hinweis:${about}`) as Field;
    const props = { context: { theme: createTheme() }, selectedWidgets };
    const { container } = renderComponent(() => field.component(field, {}, () => undefined, props), {});
    return () => container.querySelector('[data-info-box]')?.textContent ?? undefined;
}
