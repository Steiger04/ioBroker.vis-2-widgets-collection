/**
 * What the parts of the Tagesblick — its time, its date, its sun … — share.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/dayViewPart
 * @remarks
 * A part is two files: what it needs ({@link PartNeed}, pure, read by the plan) and the component that draws it.
 * Both get the same {@link PartProps}, so a part reads its own settings itself and nothing has to be handed
 * through for it.
 */
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import type { DayViewData } from './dayViewFields';
import type { DayViewText } from './dayViewTexts';

/** What the texts of the date and the list are drawn in. */
export const LINE_TEXT = { fontWeight: 'fontWeightRegular', fontVariantNumeric: 'tabular-nums' } as const;

/** The settings of a Tagesblick. */
export interface DayViewSettings {
    /** The widget's data as it reads them (`readDayViewData`): what is unset or unusable is the default. */
    readonly data: DayViewData;
    readonly lang: string;
    /** The date format of ioBroker; empty while none is set. */
    readonly systemDate?: string;
    /** Whether a Standort is set, in ioBroker or at the widget; without one there is no sun. */
    readonly hasPlace: boolean;
    /** Whether a Terminquelle is chosen. */
    readonly hasAppointments: boolean;
    /** Whether a holiday is set; without it and a Terminquelle there is no list. */
    readonly hasHoliday: boolean;
}

/** The widths of its texts in em of the font each is drawn in, by their names. */
export type DayViewTextWidths = TextWidths<DayViewText>;

/**
 * What the sizes of the Tagesblick depend on beside the box: the settings and the font, never what the
 * day holds (ADR-0122).
 */
export interface DayViewInput extends DayViewSettings {
    readonly textWidths: DayViewTextWidths;
}

/**
 * How the sun is shown, whatever its Sonnendarstellung: the drawing over the line of its times, that line alone,
 * a small drawing beside its times, the times alone.
 */
export type SunForm = 'drawing' | 'line' | 'small' | 'times';

/** What stands in the widget beside the time of day, which always does. */
export interface Content {
    readonly seconds: boolean;
    /** Whether it is the tile: there seconds, AM and PM are larger beside a smaller time. */
    readonly tile?: boolean;
    /** The date, in its long or its short form. */
    readonly date?: 'long' | 'short';
    /** The lines the date is broken into, the week below them; without it date and week share one. */
    readonly dateLines?: number;
    /** The calendar week and the moon, in the line of the date. */
    readonly week: boolean;
    readonly moon: boolean;
    /** The open symbol: it takes the place of the moon. */
    readonly open?: boolean;
    readonly sun?: SunForm;
    /** The lines of the list: the appointments, the last for the holiday. */
    readonly lines: number;
}

/** What a part is counted and drawn with. */
export interface PartProps {
    /** The Maßstab of everything but the time of day. */
    readonly scale: number;
    /** The size of the time of day in px. */
    readonly timeFont: number;
    readonly shown: Content;
    readonly input: DayViewInput;
    /** Whether another part stands above it. */
    readonly below: boolean;
    /** Whether it is broken into short lines, one below the other. */
    readonly stacked: boolean;
}

/** What a drawing of the sun gets; it is as wide as its room. */
export interface SunDrawingProps {
    readonly scale: number;
    /** The height in px. */
    readonly height: number;
}

/** The room of a part in px. */
export interface PartRoom extends MeasuredBox {
    /** How much of it, from the top, nothing is written on. */
    readonly free?: number;
    /** Whether it has use for more width. */
    readonly grows?: boolean;
}

/** What a part needs; nothing while it is not shown. It grows with the Maßstab and the size of the time. */
export type PartNeed = (part: PartProps) => PartRoom | undefined;

/** A part of the box of an arrangement, in px from its top left corner. */
export interface Area extends MeasuredBox {
    readonly left: number;
    readonly top: number;
}
