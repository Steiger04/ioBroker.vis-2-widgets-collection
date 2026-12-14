/**
 * The content of the Tagesring: the ring in the sizes of its plan, through the size stages of the family.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DayRingContent
 * @remarks
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand. Settings, the
 * widths of the texts and the texts of the hours stay the same objects over the beats: nothing here follows the time.
 */
import { useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { useAppointments } from '@/widgets/families/datetime/shared/appointmentSource';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { readDayRingData } from './dayRingFields';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import TapDescription from '@/widgets/families/datetime/shared/TapDescription';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { translate } from '@/core/util/translate';
import SizeStages from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeDayRingCollectionContextProps } from '@/types';
import ClockFace from './ClockFace';
import DayRing from './DayRing';
import { DAY_RING_START, dayRingDialogHeight, type DayRingInput, type DayRingSettings } from './dayRingPlan';
import { dayRingTexts, hourText, LIGHT_PHASE_TEXT, ringTexts, type RingText } from './dayRingTexts';
import { showsLightPhases } from './dayRingLeftOut';
import { RING_HOURS, type RingHour } from './ringAxis';
import { DAY_RING_LEFT_OUT } from './ringLeavingOut';
import RingPlaceNotes from './RingPlaceNotes';

/** What the host knows and the widget's data does not. */
export interface DayRingHost {
    /** The date format of ioBroker. */
    readonly systemDate?: string;
}

/**
 * The content of the Tagesring.
 *
 * @param props - See {@link DayRingHost}.
 * @param props.systemDate - The date format of ioBroker.
 * @returns The content (empty before the first measurement).
 */
export default function DayRingContent({ systemDate }: DayRingHost): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeDayRingCollectionContextProps;
    const { data } = widget;
    const hasAppointments = useAppointments().chosen;
    // Where the Standort is set, not whether it has come: the size never follows the place.
    const { source, point } = useLocation();
    const hasPlace = source !== 'none';
    // Whether it has come and can be used: only then sunrise and sunset count for the Mini-Dialog.
    const placeHolds = !!point;
    // The same over the beats while the settings are: the plan never follows the time (ADR-0122).
    const settings = useMemo<DayRingSettings>(
        () => ({ data: readDayRingData(data), lang, systemDate, hasPlace, hasAppointments }),
        [data, lang, systemDate, hasPlace, hasAppointments],
    );
    // The names of the Lichtphasen are measured only where they are shown: no other Darstellung draws a probe for them.
    const showsPhases = showsLightPhases(settings);
    const { textWidths: measured, probes } = useTextWidths<RingText>(
        useMemo(() => (showsPhases ? dayRingTexts(settings) : ringTexts(settings)), [showsPhases, settings]),
    );
    const input = useMemo<DayRingInput>(
        // Unmeasured, the widest Lichtphase keeps its fixed width; measured, it is among the widths.
        () => ({ ...settings, textWidths: { lightPhase: LIGHT_PHASE_TEXT.fixed, ...measured }, placeHolds }),
        [settings, measured, placeHolds],
    );
    const hourTexts = useMemo(
        () => Object.fromEntries(RING_HOURS.map(hour => [hour, hourText(hour, settings)])) as Record<RingHour, string>,
        [settings],
    );
    // No box changes the Darstellung (ADR-0127); an unknown stored one reads as the ring.
    const showsDial = settings.data.darstellung === 'zifferblatt';
    const drawing = (box: MeasuredBox, stage: SizeStage): ReactElement =>
        showsDial ? (
            <ClockFace
                box={box}
                stage={stage}
                input={input}
            />
        ) : (
            <DayRing
                box={box}
                stage={stage}
                input={input}
                hourTexts={hourTexts}
            />
        );

    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweise.
    const leftOutAt = leftOutPer(DAY_RING_LEFT_OUT, input, false);
    const draw = (box: MeasuredBox, stage: SizeStage): ReactElement => (
        <>
            <RingPlaceNotes
                reasons={() => leftOutAt(stage, box).reasons()}
                input={input}
            />
            {drawing(box, stage)}
        </>
    );

    return (
        <>
            {probes}
            <SizeStages
                rule={DAY_RING_LEFT_OUT.stage}
                data={input}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => draw(box, stage)}
                renderTile={box => draw(box, 'mini')}
                // Only while it shows less than is set up, the whole surface opens the rest.
                tap={{
                    opens: (stage, box) => leftOutAt(stage, box).opens,
                    label: translate('datetime_tagesring_oeffnen'),
                    description: <TapDescription settings={settings} />,
                }}
                name={undefined}
                typeName={translate('datetime_day_ring_collection_widget')}
                dialogSize={DAY_RING_START.dialogSize}
                // The face is as large as the area's smaller side: more height shows nothing more.
                dialogContentHeight={area => (showsDial ? area.height : dayRingDialogHeight(area, input))}
            />
        </>
    );
}
