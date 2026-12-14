/**
 * What Sonne & Mond writes and shows by, in every Darstellung: the settings its plans and texts read.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonSettings
 */
import type { SunMoonData } from './sunMoonFields';
import type { TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';

/** What Sonne & Mond writes and shows by. */
export interface SunMoonSettings extends TimeAndDateSettings {
    readonly data: SunMoonData;
    /**
     * Whether a Standort is set, at the widget or in ioBroker: only then moonrise and moonset have room. It is set while
     * one at the widget is awaited or cannot be used, so the size never follows the place.
     */
    readonly hasPlace: boolean;
}
