/**
 * The Stellmeldung of a writing type (ADR-0143 Nr. 4, 5): what its fixed place says when a Stellwert needs the user.
 *
 * @module widgets/families/datetime/shared/stellmeldung
 * @remarks
 * One message per place, the first in rank that says something: nicht gespeichert, unlesbar/ungültig, nicht gesetzt,
 * aus, then the usual text (ADR-0137 Nr. 5 with „nicht gespeichert“ on top). „Nicht gespeichert“ and an unreadable
 * or invalid value are drawn in the palette's error colour stepped to 4.5:1, nicht gesetzt and aus in the
 * Neutralstufe; the usual text keeps its colour. The reason stays in the panel. The words of unlesbar/ungültig, aus
 * and the usual text are the type's; „Nicht gespeichert“ and „Nicht gesetzt“ are the family's.
 */
import { useTheme, type Theme } from '@mui/material/styles';

import {
    MIN_CONTRAST,
    colorOf,
    groundOf,
    oncePerTheme,
    readableOnGrounds,
    readsOn,
    type TextGround,
} from '@/widgets/families/shared/colorStepping';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { translate } from '@/core/util/translate';

/** What a place could say, each `false` or left out for nothing. */
export interface StellmeldungCandidates {
    /** A Stellwert of the place was not saved. */
    readonly notSaved?: boolean;
    /** The type's word for an unreadable or invalid value. */
    readonly unreadable?: string | false;
    /** Nicht gesetzt: `true` for the family's word, or the type's own („Tage nicht gesetzt“). */
    readonly notSet?: string | boolean;
    /** The type's word for aus. */
    readonly off?: string | false;
    /** What the place says otherwise. */
    readonly usual?: string;
}

/** The message of a place and how it is drawn. */
export interface Stellmeldung {
    readonly text: string;
    /** `error`: in the error colour; `neutral`: in the Neutralstufe; `usual`: as the place draws its text. */
    readonly tone: 'error' | 'neutral' | 'usual';
}

/**
 * The message of a place.
 *
 * @param candidates - What it could say.
 * @returns The first in rank that says something; none where nothing does.
 */
export function stellmeldungOf(candidates: StellmeldungCandidates): Stellmeldung | undefined {
    const { notSaved, unreadable, notSet, off, usual } = candidates;
    if (notSaved) {
        return { text: translate('datetime_stellmeldung_nicht_gespeichert'), tone: 'error' };
    }
    if (unreadable) {
        return { text: unreadable, tone: 'error' };
    }
    if (notSet) {
        return { text: notSet === true ? translate('datetime_stellmeldung_nicht_gesetzt') : notSet, tone: 'neutral' };
    }
    if (off) {
        return { text: off, tone: 'neutral' };
    }
    return usual === undefined ? undefined : { text: usual, tone: 'usual' };
}

/** MUI's error colour, should a theme carry none it reads. */
const FALLBACK_ERROR = { dark: '#f44336', light: '#d32f2f' } as const;

/**
 * The palette's error colour, stepped until it holds 4.5:1 on every surface a Stellmeldung may stand on, as it paints
 * (ADR-0143 Nr. 4; spec „Prüfpunkte“: 4.5:1 on Klarglas): every opaque card as it paints, the stops of a Theme-Verlauf
 * and the Mini-Dialog's paper among them (`groundOf` `painted`), and the glass cards at their worst (`textCards`).
 * Where no step of it reaches 4.5:1 on a glass card (a glass the user made thinner than the Vorlagen), it holds there
 * what a text holds on glass, 3:1 (ADR-0126 addendum 2026-12-01).
 *
 * @param theme - The theme.
 * @returns The colour.
 */
export const stellmeldungErrorColour = oncePerTheme((theme: Theme): string => {
    const { mode, painted, textCards } = groundOf(theme);
    const error = colorOf(theme.palette.error?.main, FALLBACK_ERROR[mode]);
    const solid = painted.map((surface): TextGround => ({ surface, minimum: MIN_CONTRAST }));
    // `textCards` adds the glass cards (there 3:1, a text on glass) to the cards `painted` holds already.
    const everywhere = [...solid, ...textCards.map(({ surface }): TextGround => ({ surface, minimum: MIN_CONTRAST }))];
    const stepped = readableOnGrounds(everywhere, error);
    return readsOn(stepped, everywhere) ? stepped : readableOnGrounds([...solid, ...textCards], error);
});

/**
 * The colour a message is drawn in, where it lies.
 *
 * @param meldung - The message.
 * @returns Its colour; none for the usual text, which keeps what the place gives it.
 */
export function useStellmeldungColour(meldung: Stellmeldung | undefined): string | undefined {
    const theme = useTheme();
    const { label } = useNeutralColors();
    if (meldung?.tone === 'error') {
        return stellmeldungErrorColour(theme);
    }
    return meldung?.tone === 'neutral' ? label : undefined;
}
