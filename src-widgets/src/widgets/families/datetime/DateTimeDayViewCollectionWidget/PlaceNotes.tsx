/**
 * The Platzhinweise of the Tagesblick: it tells its panel what is switched on but not to be seen, and why.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/PlaceNotes
 */
import { useContext } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import useCardSurface, { type CardSurface } from '@/core/widget/useCardSurface';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import type { LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import { listed, noteOf, reasonSentences } from '@/widgets/families/datetime/shared/placeNote';
import { translate, translateFieldLabel } from '@/core/util/translate';
import { appointmentCount } from './appointmentsNeed';
import type { LeftOut } from './dayViewLeftOut';
import type { DayViewInput } from './dayViewPart';
import { SUN_VIEWS } from './dayViewSunFields';
import { sunViewName } from './sunViews';

/** Props of {@link PlaceNotes}. */
interface PlaceNotesProps {
    /** What it leaves out by each Weglassgrund, in the stage and box it is drawn in; of the tile its own. */
    readonly reasons: () => LeftOutByReason<LeftOut>;
    readonly input: DayViewInput;
    /** The sky there is for the card. */
    readonly sky: CardSurface | undefined;
}

/**
 * Tells the panel; stands in the widget, not in its Mini-Dialog.
 *
 * @param props - See {@link PlaceNotesProps}.
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @param props.input - The settings and the widths of the texts.
 * @param props.sky - The sky there is for the card.
 * @returns Nothing to see.
 */
export default function PlaceNotes({ reasons: leftOutReasons, input, sky }: PlaceNotesProps): null {
    const { wrappedContent } = useContext(CollectionContext);
    const surface = useCardSurface();
    const { source, isMissed } = useLocation();

    const wantedSun = sunViewName({ ...input, hasPlace: true });
    const sunName = translateFieldLabel(SUN_VIEWS.find(({ value }) => value === wantedSun)?.label ?? '');

    const times = translate('datetime_sonnenzeiten');
    const reasons = leftOutReasons();
    /** What a group says of its parts, each reason with the parts it costs. */
    const reasonsOf = (namesOf: (gone: LeftOut) => string): (string | false)[] => reasonSentences(reasons, namesOf);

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
            source === 'none' && isMissed && translate('datetime_platz_standort', listed(sunName, times)),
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
