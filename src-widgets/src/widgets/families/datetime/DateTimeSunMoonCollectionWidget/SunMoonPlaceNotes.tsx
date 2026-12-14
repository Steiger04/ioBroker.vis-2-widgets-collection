/**
 * The Platzhinweise of Sonne & Mond: it tells its panel what is set up but not to be seen, and why.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/SunMoonPlaceNotes
 * @remarks
 * Not told: the picture, the arc, the strip and the diagram, which never go.
 */
import type { ReactElement } from 'react';

import type { LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '@/widgets/families/datetime/shared/placeNote';
import { translate } from '@/core/util/translate';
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
        gone.where && translate('datetime_kompass_richtung'),
        gone.position && translate('datetime_kompass_stand'),
        gone.sides && translate('datetime_kompass_seiten'),
        gone.sunTimes && translate('datetime_sonnenzeiten'),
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
    // Without a Standort in force the Mond has no moonrise and moonset and the Kompass nothing at all, whatever the
    // box; the Mondzyklus needs none.
    const unseen = { mond: 'datetime_mondzeiten', kompass: 'datetime_darstellung_kompass', mondzyklus: undefined }[
        view
    ];
    useTellPanel(
        'platzSonneMond',
        noteOf(
            isMissed && unseen !== undefined && translate('datetime_platz_standort', translate(unseen)),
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
