/**
 * What the parts of the Tagesblick — its time, its date, its sun … — share.
 *
 * @module DateTimeDayViewCollectionWidget/dayViewPart
 * @remarks
 * A part is two files: what it needs at a Maßstab ({@link PartNeed}, pure, read by the plan) and the
 * component that draws it at that Maßstab ({@link PartProps}). Both get the same {@link DayViewInput}, so a
 * part reads its own settings itself and nothing has to be handed through for it.
 */
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { FieldDefinitions } from '../types';
import type { DayViewText } from './dayViewTexts';

/** The settings of a Tagesblick. */
export interface DayViewSettings {
    /** The widget's data, read through the Lese-Naht: what is unset or unusable is the default. */
    readonly data: FieldDefinitions['dateTimeDayView'];
    readonly lang: string;
    /** The date format of ioBroker; empty while none is set. */
    readonly systemDate?: string;
    /** Whether a Standort is set, in ioBroker or at the widget; without one there is no sun. */
    readonly hasPlace: boolean;
    /** Whether a Terminquelle is chosen. */
    readonly hasAppointments?: boolean;
    /** Whether a holiday is set; without it and a Terminquelle there is no list. */
    readonly hasHoliday?: boolean;
}

/** The widths of its texts in em of the font each is drawn in, by their names. */
export type DayViewTextWidths = TextWidths<DayViewText>;

/**
 * What the sizes of the Tagesblick depend on beside the box: the settings and the font, never what the
 * day holds (ADR-0122).
 */
export interface DayViewInput extends DayViewSettings {
    readonly textWidths: DayViewTextWidths;
    /** Whether the date stands in its short form: the plan says so where the long one has no room. */
    readonly shortDate?: boolean;
    /** How many lines the list has room for, where not for all: the plan says so. */
    readonly listLines?: number;
    /** `false` where there is room for the times of the sun but not for its drawing. */
    readonly sunDrawn?: boolean;
}

/** What a part needs at a Maßstab, in px; nothing while it is switched off. It grows with the Maßstab. */
export type PartNeed = (scale: number, input: DayViewInput) => MeasuredBox | undefined;

/** What the component of a part gets. */
export interface PartProps {
    readonly scale: number;
    readonly input: DayViewInput;
}

/** A part of the box of an arrangement, in px from its top left corner. */
export interface Area extends MeasuredBox {
    readonly left: number;
    readonly top: number;
}
