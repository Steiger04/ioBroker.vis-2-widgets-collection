/**
 * The Platzhinweise of Sonne & Mond: it tells its panel what is set up but not to be seen, and why.
 *
 * @module DateTimeSunMoonCollectionWidget/SunMoonPlaceNotes
 * @remarks
 * Not told: the picture, which never goes. A Darstellung that is not there yet says so instead.
 */
import type { ReactElement } from 'react';

import type { LeftOutByReason } from '../lib/datetime/leftOutReasons';
import { useLocation } from '../lib/datetime/location';
import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '../lib/datetime/placeNote';
import { translate } from '../lib/translate';
import { NEXT_PHASES, type MoonInput, type MoonLeftOut } from './moonPlan';
import { showsMoon } from './sunMoonLeavingOut';

/** Props of {@link SunMoonPlaceNotes}. */
interface SunMoonPlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<MoonLeftOut>;
    readonly input: MoonInput;
}

/**
 * The names of what the Darstellung Mond leaves out.
 *
 * @param gone - What is left out.
 * @returns The names, one after the other.
 */
const moonNames = (gone: MoonLeftOut): string =>
    listed(
        gone.name && translate('datetime_mondphase'),
        gone.light && translate('datetime_mond_beleuchtung_alter'),
        gone.times && translate('datetime_mondzeiten'),
        !!gone.phases && translate('datetime_platz_phasen', String(gone.phases), String(NEXT_PHASES)),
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
    const isMoon = showsMoon(input);
    useTellPanel(
        'platzSonneMond',
        isMoon
            ? noteOf(
                  // Without a Standort in force there are no moonrise and moonset, whatever the box.
                  isMissed && translate('datetime_platz_standort', translate('datetime_mondzeiten')),
                  ...reasonSentences(reasons(), moonNames),
              )
            : translate('datetime_darstellung_folgt'),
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
