/**
 * The tones of the Monatsblatt (ADR-0135 no. 4 and its Nachtrag „a viewed day“): only from the rules of ADR-0124.
 *
 * @module widgets/families/datetime/shared/monthSheetColors
 * @remarks
 * - **Chosen day, ends of a range:** a disc in the Bedienakzent's line (3:1 on every card as it paints and on the band
 *   it ends, a graphical object), its number black or white, whichever contrasts more.
 * - **Viewed day, band of a range:** the Bedienakzent's tint, the numbers on it stepped to 4.5:1 from the Werttext.
 * - **Weekend and Feiertag:** the Neutralstufe's label; **foreign and locked days:** its tick, 3:1 on every card as it
 *   paints, the Stellfläche's paper among them, and under Glas too (`widgets/families/datetime/shared/familyTones`), on the band stepped
 *   to 3:1 on the tint.
 * - **Today:** a ring in the Werttext (`currentColor`), not here; **Terminmarke:** the Werttext, on a disc or the band
 *   the number's colour.
 * - **Hover:** the first level of the Erhöhte Fläche; **arrows:** the Bedienakzent's line; **„Heute“:** the
 *   Bedienakzent stepped until it reads as a text on every card.
 *
 * Pure, derived once per theme and Werttext.
 */
import type { Theme } from '@mui/material/styles';

import { accentColors } from '@/widgets/families/shared/accentColors';
import {
    MIN_CONTRAST,
    MIN_GRAPHIC_CONTRAST,
    blackOrWhite,
    colorOf,
    drawnOver,
    groundOf,
    oncePerTheme,
    readableOnAll,
    readableOnGrounds,
} from '@/widgets/families/shared/colorStepping';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { familyTick } from './familyTones';

/** The tones of the sheet. */
export interface MonthSheetColors {
    /** The disc of a chosen day or a range's end, and its number. */
    readonly chosen: { readonly disc: string; readonly number: string };
    /** The tint of a viewed day and a range's band, its numbers and its foreign days. */
    readonly tint: { readonly surface: string; readonly number: string; readonly foreign: string };
    /** Weekend and Feiertag numbers, weekday names and KW numbers. */
    readonly label: string;
    /** Foreign and locked days. */
    readonly foreign: string;
    /** A day under a fine pointer. */
    readonly hover: string;
    /** The arrows. */
    readonly arrow: string;
    /** The text of „Heute“. */
    readonly heute: string;
}

/**
 * The tones of the sheet in a theme.
 *
 * @param theme - The resolved collection theme.
 * @param own - The widget's own text colour (vis-2 „Farbe“); none for the theme's.
 * @returns Its tones, every one opaque but the hover.
 */
export const monthSheetColors = oncePerTheme((theme: Theme, own?: string): MonthSheetColors => {
    const { base, fallback, textCards } = groundOf(theme);
    const accent = accentColors(theme);
    const neutral = neutralColors(theme);
    const werttext = drawnOver(base, colorOf(own ?? theme.palette.text?.primary, fallback.text));
    return {
        chosen: { disc: accent.line, number: blackOrWhite(accent.line) },
        tint: {
            surface: accent.surface,
            number: readableOnAll([accent.surface], werttext, MIN_CONTRAST),
            foreign: readableOnAll([accent.surface], neutral.tick, MIN_GRAPHIC_CONTRAST),
        },
        label: neutral.label,
        foreign: familyTick(theme),
        hover: neutral.raised.first.hover,
        arrow: accent.line,
        heute: readableOnGrounds(textCards, accent.line),
    };
});
