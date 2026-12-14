/**
 * The content of the Weltzeit: its lines in the sizes of its plan, through the size stages of the family.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/WorldClockContent
 * @remarks
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand. Settings and
 * the widths of the texts stay the same objects over the beats: nothing here follows the time.
 */
import { useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useListOutageNote } from '@/widgets/families/datetime/shared/listOutage';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { readWorldClockData } from './worldClockFields';
import { translate } from '@/core/util/translate';
import SizeStages from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeWorldClockCollectionContextProps } from '@/types';
import { placeOutageLines } from './placeOutage';
import PlaceLines from './PlaceLines';
import PlaceNotes from './PlaceNotes';
import {
    plannedListOf,
    WORLD_CLOCK_LEFT_OUT,
    WORLD_CLOCK_START,
    worldClockDialogHeight,
    worldClockStage,
    worldClockTexts,
    type WorldClockInput,
    type WorldClockSettings,
} from './worldClockPlan';

/** What the host knows and the widget's data does not. */
export interface WorldClockHost {
    /**
     * The widget's data as the project stores it, its bindings unresolved. Without them (a body rendered on its own)
     * the data as read hold: an Ort's zone is set where it is written.
     */
    readonly stored?: Readonly<Record<string, unknown>>;
}

/** No stored data: nothing stands bound. */
const NOTHING_STORED: Readonly<Record<string, unknown>> = {};

/**
 * The content of the Weltzeit.
 *
 * @param props - See {@link WorldClockHost}.
 * @param props.stored - The stored data.
 * @returns The content (empty before the first measurement).
 */
export default function WorldClockContent({ stored = NOTHING_STORED }: WorldClockHost): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeWorldClockCollectionContextProps;
    const { data } = widget;
    // The same over the beats while the settings are: the plan never follows the time (ADR-0122).
    const settings = useMemo<WorldClockSettings>(() => ({ data: readWorldClockData(data), lang }), [data, lang]);
    const { textWidths, probes } = useTextWidths(useMemo(() => worldClockTexts(settings), [settings]));
    const input = useMemo<WorldClockInput>(() => ({ ...settings, textWidths }), [settings, textWidths]);
    useTellPanel('orte', useListOutageNote(useMemo(() => placeOutageLines(settings.data, stored), [settings, stored])));

    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweis.
    const leftOutAt = leftOutPer(WORLD_CLOCK_LEFT_OUT, plannedListOf(input), false);
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <>
            <PlaceNotes
                reasons={() => leftOutAt(stage, box).reasons()}
                input={input}
                stored={stored}
            />
            <PlaceLines
                stage={stage}
                box={box}
                input={input}
                stored={stored}
            />
        </>
    );

    return (
        <>
            {probes}
            <SizeStages
                rule={worldClockStage}
                data={input}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={draw}
                renderTile={box => draw('mini', box)}
                // Only while it shows less than is set up, the whole surface opens the rest; no description, the lines
                // are read anyway.
                tap={{
                    opens: (stage, box) => leftOutAt(stage, box).opens,
                    label: translate('datetime_weltzeit_oeffnen'),
                }}
                name={undefined}
                typeName={translate('datetime_world_clock_collection_widget')}
                dialogSize={WORLD_CLOCK_START.dialogSize}
                dialogContentHeight={area => worldClockDialogHeight(area, input)}
            />
        </>
    );
}
