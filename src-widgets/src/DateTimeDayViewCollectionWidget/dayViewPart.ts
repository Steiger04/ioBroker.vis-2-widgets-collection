/**
 * What the parts of the Tagesblick — its time, its date, its sun … — share.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPart
 * @remarks
 * A part is two files: what it needs at a Maßstab ({@link PartNeed}, pure, read by the plan) and the
 * component that draws it at that Maßstab ({@link PartProps}). Both get the same {@link DayViewInput}, so a
 * part reads its own settings itself and nothing has to be handed through for it.
 */
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { FieldDefinitions } from '../types';

/**
 * What the sizes of the Tagesblick depend on beside the box: the settings, never what the day holds
 * (ADR-0122).
 */
export interface DayViewInput {
    /** The widget's data, read through the Lese-Naht: what is unset or unusable is the default. */
    readonly data: FieldDefinitions['dateTimeDayView'];
    readonly lang: string;
}

/** What a part needs at a Maßstab, in px; nothing while it is switched off. It grows with the Maßstab. */
export type PartNeed = (scale: number, input: DayViewInput) => MeasuredBox | undefined;

/** What the component of a part gets. */
export interface PartProps {
    readonly scale: number;
    readonly input: DayViewInput;
}
