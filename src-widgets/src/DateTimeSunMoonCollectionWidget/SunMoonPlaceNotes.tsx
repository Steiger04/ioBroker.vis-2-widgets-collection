/**
 * The Platzhinweise of Sonne & Mond: it tells its panel what is set up but not to be seen, and why.
 *
 * @module DateTimeSunMoonCollectionWidget/SunMoonPlaceNotes
 * @remarks
 * Not told: the picture, the arc and the strip, which never go. A Darstellung that is not there yet says so instead.
 */
import type { ReactElement } from 'react';

import type { LeftOutByReason } from '../lib/datetime/leftOutReasons';
import { useLocation } from '../lib/datetime/location';
import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '../lib/datetime/placeNote';
import { translate } from '../lib/translate';
import { MAIN_PHASES } from './cycleFacts';
import { NEXT_PHASES } from './moonPlan';
import { viewOf, type SunMoonInput, type SunMoonLeftOut } from './sunMoonLeavingOut';

/** Props of {@link SunMoonPlaceNotes}. */
interface SunMoonPlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<SunMoonLeftOut>;
    readonly input: SunMoonInput;
}

/**
 * The names of what a Darstellung leaves out; each leaves out only its own parts.
 *
 * @param gone - What is left out.
 * @returns The names, one after the other.
 */
const sunMoonNames = (gone: SunMoonLeftOut): string =>
    listed(
        gone.name && translate('datetime_mondphase'),
        gone.age && translate('datetime_mondalter'),
        gone.light && translate('datetime_mond_beleuchtung_alter'),
        gone.times && translate('datetime_mondzeiten'),
        !!gone.phases && translate('datetime_platz_phasen', String(gone.phases), String(NEXT_PHASES)),
        !!gone.mains && translate('datetime_platz_hauptphasen', String(gone.mains), String(MAIN_PHASES)),
    );

/**
 * Tells the panel.
 *
 * @param props - See {@link SunMoonPlaceNotesProps}.
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @param props.input - The settings and the widths of the texts.
 * @returns Nothing to see.
 */
function Notes({ reasons, input }: SunMoonPlaceNotesProps): null {
    const { isMissed } = useLocation();
    const view = viewOf(input);
    useTellPanel(
        'platzSonneMond',
        view === 'kompass'
            ? translate('datetime_darstellung_folgt')
            : noteOf(
                  // Without a Standort in force the Mond has no moonrise and moonset, whatever the box; the Mondzyklus
                  // needs none.
                  view === 'mond' && isMissed && translate('datetime_platz_standort', translate('datetime_mondzeiten')),
                  ...reasonSentences(reasons(), sunMoonNames),
              ),
    );
    return null;
}

/**
 * The Platzhinweise; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link SunMoonPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function SunMoonPlaceNotes(props: SunMoonPlaceNotesProps): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
