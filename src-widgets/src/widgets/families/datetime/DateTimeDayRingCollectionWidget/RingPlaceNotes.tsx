/**
 * The Platzhinweise of the Tagesring: it tells its panel what is switched on but not to be seen, and why.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingPlaceNotes
 * @remarks
 * Not told: the hours, the numerals and the minute ticks (labels of the drawing). The clock face shows no sun and
 * no Termine and tells nothing of them; the Lichtphasen have no Termine and tell, in the note on the sun, of their
 * current Lichtphase and their next changes.
 */
import type { ReactElement } from 'react';

import { useLocation } from '@/widgets/families/datetime/shared/location';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import type { LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import { listed, noteOf, reasonSentences, useTellsPlace } from '@/widgets/families/datetime/shared/placeNote';
import { translate } from '@/core/util/translate';
import { legendLinesOf, showsLightPhases, type RingLeftOut } from './dayRingLeftOut';
import type { DayRingInput } from './dayRingPlan';

/** Props of {@link RingPlaceNotes}. */
interface RingPlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<RingLeftOut>;
    readonly input: DayRingInput;
}

/**
 * Tells the panel.
 *
 * @param props - See {@link RingPlaceNotesProps}.
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @param props.input - The settings and the widths of the texts.
 * @returns Nothing to see.
 */
function Notes({ reasons: leftOutReasons, input }: RingPlaceNotesProps): null {
    const { isMissed } = useLocation();
    const { data } = input;
    const isRing = data.darstellung !== 'zifferblatt';
    const phases = showsLightPhases(input);
    const reasons = leftOutReasons();
    /** What a group says of its parts, each reason with the parts it costs. */
    const reasonsOf = (namesOf: (gone: RingLeftOut) => string): (string | false)[] => reasonSentences(reasons, namesOf);
    const times = translate('datetime_sonnenzeiten');

    useTellPanel(
        'platzUhr',
        noteOf(
            ...reasonsOf(gone =>
                listed(!!gone.seconds && translate('datetime_sekunden'), !!gone.date && translate('datetime_datum')),
            ),
        ),
    );
    useTellPanel(
        'platzSonne',
        isRing &&
            noteOf(
                // Without a Standort in force the ring shows no day and no night, whatever the box.
                isMissed &&
                    translate(
                        'datetime_platz_standort',
                        phases
                            ? translate('datetime_lichtphasen_am_ring')
                            : listed(translate('datetime_tag_und_nacht_am_ring'), data.sonnenzeitenZeigen && times),
                    ),
                ...reasonsOf(gone =>
                    phases
                        ? listed(
                              !!gone.sun && translate('datetime_aktuelle_lichtphase'),
                              !!gone.legend &&
                                  translate(
                                      'datetime_platz_lichtwechsel',
                                      String(gone.legend),
                                      String(legendLinesOf(input)),
                                  ),
                          )
                        : listed(!!gone.sun && times),
                ),
            ),
    );
    useTellPanel(
        'platzTermine',
        isRing &&
            !phases &&
            noteOf(
                ...reasonsOf(gone =>
                    listed(
                        !!gone.legend &&
                            translate('datetime_platz_termine', String(gone.legend), String(legendLinesOf(input))),
                        !!gone.arcs && translate('datetime_terminboegen'),
                    ),
                ),
            ),
    );
    return null;
}

/**
 * The Platzhinweise; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link RingPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function RingPlaceNotes(props: RingPlaceNotesProps): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
