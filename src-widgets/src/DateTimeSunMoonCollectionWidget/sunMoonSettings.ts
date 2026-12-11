/**
 * What Sonne & Mond writes and shows by, in every Darstellung: the settings its plans and texts read.
 *
 * @module DateTimeSunMoonCollectionWidget/sunMoonSettings
 */
import type { SunMoonData } from '../lib/datetime/sunMoonFields';
import type { TimeAndDateSettings } from '../lib/datetime/timeAndDate';

/** What Sonne & Mond writes and shows by. */
export interface SunMoonSettings extends TimeAndDateSettings {
    readonly data: SunMoonData;
    /**
     * Whether a Standort is set, at the widget or in ioBroker: only then moonrise and moonset have room. It is set while
     * one at the widget is awaited or cannot be used, so the size never follows the place.
     */
    readonly hasPlace: boolean;
}
