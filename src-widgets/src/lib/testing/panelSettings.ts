/**
 * Makes the settings of a date-and-time widget in its attribute panel, as someone does who took it from the palette:
 * what they chose, then each data point picked in its field, which stores its object and prefills its form (ADR-0142
 * no. 5). The assistant tests of the writing types compare the assistant's data with it.
 *
 * @module lib/testing/panelSettings
 */
import { vi } from 'vitest';

import type { RxWidgetInfoAttributesField, RxWidgetInfoGroup } from '@iobroker/types-vis-2';

import { paletteInsertData } from './aiSeams';
import { setDeviceClock } from './deviceClock';
import { simulatedStellwertObject } from './simulatedStellwerte';

type Data = Record<string, unknown>;

/** A field as vis-2 calls it. */
type Field = RxWidgetInfoAttributesField & {
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
};

/** The class of a widget type. */
interface WidgetType {
    getWidgetInfo: () => { visAttrs: readonly RxWidgetInfoGroup[] };
}

/**
 * The same settings made in the panel of a widget from the palette: each data point picked in its field, with the
 * host's `getObject` over the Nachgebildete Stellwerte. Sets the device's clock (`setDeviceClock`).
 *
 * @param type - The class of the widget type.
 * @param chosen - What the user set besides the data points.
 * @param picks - The data points, by their field.
 * @returns What the widget stores.
 */
export async function fromPanel(
    type: WidgetType,
    chosen: Data,
    picks: Readonly<Record<string, string>>,
): Promise<Data> {
    setDeviceClock();
    const { visAttrs } = type.getWidgetInfo();
    let stored = paletteInsertData(visAttrs, chosen);
    for (const [name, id] of Object.entries(picks)) {
        const field = visAttrs.flatMap(group => group.fields ?? []).find(each => each.name === name) as Field;
        stored = { ...stored, [name]: id };
        await field.onChange?.(field, { ...stored }, changed => (stored = changed), {
            getObject: simulatedStellwertObject,
        });
        await vi.advanceTimersByTimeAsync(0);
    }
    return stored;
}
