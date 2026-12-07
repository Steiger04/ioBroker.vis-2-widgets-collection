/**
 * The Platzhinweise of the Tagesring: it tells its panel what is switched on but not to be seen, and why.
 *
 * @module DateTimeDayRingCollectionWidget/RingPlaceNotes
 * @remarks
 * Not told: the hours, the numerals and the minute ticks (labels of the drawing). The clock face shows no sun and
 * no Termine and tells nothing of them.
 */
import { useContext, type ReactElement } from 'react';

import { useLocation } from '../lib/datetime/location';
import { ReportingWidgetContext, useTellPanel } from '../lib/datetime/panelReport';
import { translate } from '../lib/translate';
import { InMiniDialogContext } from '../lib/widgetFamily/MiniDialog';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { legendLinesOf } from './dayRingLeftOut';
import type { DayRingInput } from './dayRingPlan';
import { ringLeftOutReasons, type RingLeftOutCounts } from './ringLeftOutReasons';

/** Props of {@link RingPlaceNotes}. */
interface RingPlaceNotesProps {
    /** The stage and the box it is drawn in. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: DayRingInput;
}

/** The names of what is there, one after the other. */
const listed = (...names: readonly (string | false)[]): string => names.filter(Boolean).join(', ');

/** What is said in a note; `false` for nothing. */
const noteOf = (...sentences: readonly (string | false | undefined)[]): string | false =>
    sentences.filter(Boolean).join(' ') || false;

/**
 * Tells the panel.
 *
 * @param props - See {@link RingPlaceNotesProps}.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The settings and the widths of the texts.
 * @returns Nothing to see.
 */
function Notes({ stage, box, input }: RingPlaceNotesProps): null {
    const { isMissed } = useLocation();
    const { data } = input;
    const isRing = data.darstellung !== 'zifferblatt';
    const { ansicht, muster, groesse } = ringLeftOutReasons(stage, box, input);
    /** What a group says of its parts, each reason with the parts it costs. */
    const reasonsOf = (namesOf: (gone: RingLeftOutCounts) => string): (string | false)[] => [
        !!namesOf(ansicht) &&
            translate('datetime_platz_ansicht', translate('widget_family_ansicht_einfach'), namesOf(ansicht)),
        !!namesOf(muster) && translate('datetime_platz_muster', namesOf(muster)),
        !!namesOf(groesse) && translate('datetime_platz_groesse', namesOf(groesse)),
    ];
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
                        listed(translate('datetime_tag_und_nacht_am_ring'), data.sonnenzeitenZeigen && times),
                    ),
                ...reasonsOf(gone => listed(!!gone.sun && times)),
            ),
    );
    useTellPanel(
        'platzTermine',
        isRing &&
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
    const reporting = useContext(ReportingWidgetContext);
    const inDialog = useContext(InMiniDialogContext);
    return reporting !== undefined && !inDialog ? <Notes {...props} /> : null;
}
