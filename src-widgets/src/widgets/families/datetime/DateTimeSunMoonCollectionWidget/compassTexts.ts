/**
 * The texts of the Darstellung Kompass whose widths its plan counts with, and the line of its height and azimuth.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/compassTexts
 * @remarks
 * Counted with the widest of each, never with the sun of the moment: the size never follows the sky. The time is that
 * of the Darstellung Mond (`moonTexts`), measured once for both.
 */
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import { polarNames } from '@/widgets/families/datetime/shared/sunTimes';
import type { TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import { angleText, bearingText, highText, pointWord, sidesText } from './compassFacts';
import type { MoonText } from './moonTexts';
import { LINE_TEXT, NAME_TEXT } from './textStyles';

/** The sizes of the texts at Maßstab 1, in px: where the sun stands, every other line. */
export const COMPASS_FONTS = { where: 17, line: 13 } as const;

/** The line of where the sun stands and of every other line, in em. */
export const COMPASS_LINES = { where: 1.25, line: 1.35 } as const;

/**
 * The line of sunrise and sunset: the arrow before a time with the gap after it, the gap before the direction, and the
 * gap between the two, in em.
 */
export const SUN_TIMES_LINE = { arrow: 1.1, angleGap: 0.3, gap: 1 } as const;

/** The widths the Darstellung Kompass consists of beyond those of the Darstellung Mond. */
export type CompassText = 'where' | 'position' | 'sides' | 'sunAngle' | 'polar';

/** Every width the Kompass counts with. */
export type CompassWidthName = CompassText | Extract<MoonText, 'time'>;

/**
 * The line of the height and the azimuth.
 *
 * @param high - The height, written.
 * @param bearing - The azimuth, written.
 * @returns E.g. „43,2° hoch · Azimut 199°“.
 */
export const positionLine = (high: string, bearing: string): string => `${high} · ${bearing}`;

/** Every direction a side may face: the eight points of the compass. */
const POINT_AZIMUTHS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * The texts of the Darstellung Kompass.
 *
 * @param settings - What the widget writes by.
 * @returns The texts by name.
 */
export const compassTexts = (settings: TimeAndDateSettings): MeasuredTexts<CompassText> => {
    const { lang } = settings;
    return {
        where: {
            texts: () => [
                ...POINT_AZIMUTHS.map(azimuth => translate('datetime_kompass_sonne_im', pointWord(azimuth))),
                translate('datetime_kompass_unter_horizont'),
            ],
            font: COMPASS_FONTS.where,
            sx: NAME_TEXT,
            fixed: 12,
        },
        position: {
            texts: () => [
                positionLine(highText(88.8, lang), bearingText(358)),
                positionLine(highText(-88.8, lang), bearingText(358)),
            ],
            font: COMPASS_FONTS.line,
            sx: LINE_TEXT,
            fixed: 19,
        },
        // At most two sides have sun, the ones a quarter turn apart.
        sides: {
            texts: () => [
                ...POINT_AZIMUTHS.map(normal =>
                    sidesText(
                        [
                            { normal, lit: true },
                            { normal: normal + 90, lit: true },
                        ],
                        lang,
                    ),
                ),
                translate('datetime_kompass_keine_seite'),
            ],
            font: COMPASS_FONTS.line,
            sx: LINE_TEXT,
            fixed: 21,
        },
        sunAngle: { texts: () => [angleText(358)], font: COMPASS_FONTS.line, sx: LINE_TEXT, fixed: 3.4 },
        polar: { texts: polarNames, font: COMPASS_FONTS.line, sx: LINE_TEXT, fixed: 9 },
    };
};
