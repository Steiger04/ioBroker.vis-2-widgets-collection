/**
 * The Platzhinweis of the Wecker (spec „Attributpanel“): what its size or its Ansicht leaves out — the switch, the ±,
 * the Wochentag keys and the lines —, and the Stellwerte that cannot be written.
 *
 * @module DateTimeAlarmCollectionWidget/AlarmPlaceNotes
 * @remarks
 * `platzWecker` ends the group „Wecker“. „Nicht beschreibbar, nur angezeigt“ stands for a Stellwert whose data point
 * says `write: false`, not for one the user chose to be only shown (ADR-0143 no. 3).
 */
import type { ReactElement } from 'react';

import { useTellPanel } from '../lib/datetime/panelReport';
import { listed, noteOf, reasonSentences, useTellsPlace } from '../lib/datetime/placeNote';
import { translate } from '../lib/translate';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { alarmLeftOut, alarmStage, type AlarmInput, type AlarmLine } from './alarmPlan';

/** The words of the lines, in the order they stand. */
const LINE_NAMES: readonly (readonly [AlarmLine, string])[] = [
    ['name', 'datetime_bezeichnung'],
    ['days', 'datetime_wecker_teil_kurztext'],
    ['next', 'datetime_wecker_teil_naechste'],
];

/** Props of {@link AlarmPlaceNotes}. */
interface AlarmPlaceNotesProps {
    /** The stage and the box it is drawn in. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: AlarmInput;
    /** The words of the Stellwerte that cannot be written. */
    readonly readOnly: readonly string[];
}

/** What is left out, by name. */
type LeftOut = ReturnType<typeof alarmLeftOut>;

/** The names of what one leaves out beyond another. */
const namesBeyond = (one: LeftOut, other: LeftOut | undefined): string =>
    listed(
        one.switched && !other?.switched && translate('datetime_wecker_teil_schalter'),
        one.stepped && !other?.stepped && translate('datetime_wecker_teil_steller'),
        one.keyed && !other?.keyed && translate('datetime_wecker_teil_knopfreihe'),
        ...LINE_NAMES.filter(([line]) => one.lines.includes(line) && !other?.lines.includes(line)).map(([, key]) =>
            translate(key),
        ),
    );

/**
 * Tells the panel.
 *
 * @param props - See {@link AlarmPlaceNotesProps}.
 * @param props.stage - The stage it is drawn in.
 * @param props.box - The box it is drawn in.
 * @param props.input - The content and the widths.
 * @param props.readOnly - The Stellwerte that cannot be written.
 * @returns Nothing to see.
 */
function Notes({ stage, box, input, readOnly }: AlarmPlaceNotesProps): null {
    // The tile has a box of its own, larger than the one its stage is found in, and no Ansicht leads to it.
    const bySize = stage === 'mini' ? stage : alarmStage(box, input);
    const sized = alarmLeftOut(bySize, box, input);
    const drawn = alarmLeftOut(stage, box, input);
    const view = namesBeyond(drawn, sized);
    const size = namesBeyond(sized, undefined);

    useTellPanel(
        'platzWecker',
        noteOf(
            ...reasonSentences(view, size),
            readOnly.length > 0 && translate('datetime_platz_nur_angezeigt', listed(...readOnly)),
        ),
    );
    return null;
}

/**
 * The Platzhinweis; told by the widget in the editor, never by its Mini-Dialog.
 *
 * @param props - See {@link AlarmPlaceNotesProps}.
 * @returns Nothing to see.
 */
export default function AlarmPlaceNotes(props: AlarmPlaceNotesProps): ReactElement | null {
    return useTellsPlace() ? <Notes {...props} /> : null;
}
