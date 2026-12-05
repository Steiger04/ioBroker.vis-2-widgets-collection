/**
 * The Platzhinweise of the Tagesblick: it tells its panel what is switched on but not to be seen, and why.
 *
 * @module DateTimeDayViewCollectionWidget/PlaceNotes
 */
import { useContext } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import useCardSurface, { type CardSurface } from '../hooks/useCardSurface';
import { useLocation } from '../lib/datetime/location';
import { useTellPanel } from '../lib/datetime/panelReport';
import { SUN_VIEWS } from '../lib/datetime/sunFields';
import { translate, translateFieldLabel } from '../lib/translate';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { appointmentCount } from './appointmentsNeed';
import type { LeftOut } from './dayViewLeftOut';
import type { DayViewInput } from './dayViewPart';
import { leftOutReasons, type LeftOutCounts } from './leftOutReasons';
import { sunViewOf } from './sunNeed';

/** Props of {@link PlaceNotes}. */
interface PlaceNotesProps {
    /** The stage and the box it is drawn in. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: DayViewInput;
    /** What is set up and has no room. */
    readonly leftOut: LeftOut;
    /** The sky there is for the card. */
    readonly sky: CardSurface | undefined;
}

/** The names of what is there, one after the other. */
const listed = (...names: readonly (string | false)[]): string => names.filter(Boolean).join(', ');

/** What is said in a note; `false` for nothing. */
const noteOf = (...sentences: readonly (string | false | undefined)[]): string | false =>
    sentences.filter(Boolean).join(' ') || false;

/**
 * Tells the panel; stands in the widget, not in its Mini-Dialog.
 *
 * @param props - See {@link PlaceNotesProps}.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The settings and the widths of the texts.
 * @param props.leftOut - What is set up and has no room.
 * @param props.sky - The sky there is for the card.
 * @returns Nothing to see.
 */
export default function PlaceNotes({ stage, box, input, leftOut, sky }: PlaceNotesProps): null {
    const { wrappedContent } = useContext(CollectionContext);
    const surface = useCardSurface();
    const { source, point } = useLocation();

    const wantedSun = sunViewOf({ ...input, hasPlace: true });
    const sunName = translateFieldLabel(SUN_VIEWS.find(({ value }) => value === wantedSun)?.label ?? '');
    // As the Ausfallhinweis beside it: not while a place is typed.
    const isPlaceMissing = source === 'none' && point === null && wantedSun !== 'keine';

    const times = translate('datetime_sonnenzeiten');
    const { ansicht, muster, groesse } = leftOutReasons(leftOut, stage, box, input);
    /** What a group says of its parts, each reason with the parts it costs. */
    const reasonsOf = (namesOf: (gone: LeftOutCounts) => string): (string | false)[] => [
        !!namesOf(ansicht) &&
            translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), namesOf(ansicht)),
        !!namesOf(muster) && translate('datetime_platz_muster', namesOf(muster)),
        !!namesOf(groesse) && translate('datetime_platz_groesse', namesOf(groesse)),
    ];

    useTellPanel(
        'platzUhr',
        noteOf(
            ...reasonsOf(gone =>
                listed(
                    !!gone.seconds && translate('datetime_sekunden'),
                    !!gone.date && translate('datetime_datum'),
                    !!gone.week && translate('datetime_kalenderwoche'),
                    !!gone.moon && translate('datetime_mondphase'),
                ),
            ),
        ),
    );
    useTellPanel(
        'platzSonne',
        noteOf(
            isPlaceMissing && translate('datetime_platz_standort', listed(sunName, times)),
            ...reasonsOf(gone => listed(!!gone.drawing && sunName, !!gone.times && times)),
            sky && !surface && translate(wrappedContent ? 'datetime_platz_hintergrund' : 'datetime_platz_karte'),
        ),
    );
    useTellPanel(
        'platzTermine',
        noteOf(
            ...reasonsOf(gone =>
                listed(
                    !!gone.appointments &&
                        translate('datetime_platz_termine', String(gone.appointments), String(appointmentCount(input))),
                    !!gone.holiday && translate('datetime_feiertag'),
                ),
            ),
        ),
    );
    return null;
}
