/**
 * The 24-hour ring in a box, as its plan arranges and sizes it (`dayRingPlan`): with a Terminquelle inside the lane
 * of its Terminbögen, the Ringlegende below (Hoch) or on the right (Breit); in a strip a small ring with time, date,
 * sun line and legend in a row beside it (Quer).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/DayRing
 * @remarks
 * Nothing here reads „now“: the Jetzt-Marke, the time, the date, the sky, the sun, the Terminbögen and the legend
 * read it themselves, so a new minute draws them alone and the face stays. The sky lies between the neutral track and
 * the Jetzt-Marke. Which arrangement is drawn stands in the DOM (`data-datetime-arrangement`). The Lichtphasen
 * (ADR-0145) are drawn as the ring, by the same plan: their band in place of the sky, the current Lichtphase in place
 * of the sun line and the next changes in place of the legend; they have no Terminbögen.
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement, type ReactNode } from 'react';

import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import AppointmentArcs from './AppointmentArcs';
import { showsLightPhases } from './dayRingLeftOut';
import { LEGEND, RING, dayRingPlan, type DayRingInput, type DayRingPlan } from './dayRingPlan';
import NowMark from './NowMark';
import RingDate from './RingDate';
import RingFace, { faceOf } from './RingFace';
import RingArcList from './RingArcList';
import RingLegend from './RingLegend';
import RingLightBand from './RingLightBand';
import RingLightChanges from './RingLightChanges';
import RingLightPhase from './RingLightPhase';
import RingSky from './RingSky';
import RingSun from './RingSun';
import RingTime from './RingTime';
import type { RingHour } from './ringAxis';

/** Props of {@link DayRing}. */
export interface DayRingProps {
    readonly box: MeasuredBox;
    /** The stage it is drawn in: Einfach shortens the legend to one line. */
    readonly stage: SizeStage;
    readonly input: DayRingInput;
    /** The text of each hour, the same object while the settings are. */
    readonly hourTexts: Readonly<Record<RingHour, string>>;
}

/** The time of the plan. */
const timeOf = ({ fonts, shown }: DayRingPlan, input: DayRingInput): ReactElement => (
    <RingTime
        font={fonts.time}
        seconds={shown.seconds}
        input={input}
    />
);

/** The date and the sun line (in the Lichtphasen the current one) of the plan, one over the other; nothing where neither stands. */
function linesOf({ fonts, shown }: DayRingPlan, input: DayRingInput): ReactNode[] {
    return [
        shown.date && (
            <Box
                key="date"
                sx={{ position: 'relative' }}
            >
                <RingDate
                    font={fonts.date}
                    short={shown.date === 'short'}
                    open={shown.open}
                    input={input}
                />
            </Box>
        ),
        shown.sun && (
            <Box
                key="sun"
                sx={{ position: 'relative' }}
            >
                {showsLightPhases(input) ? (
                    <RingLightPhase font={fonts.sun} />
                ) : (
                    <RingSun
                        font={fonts.sun}
                        input={input}
                    />
                )}
            </Box>
        ),
    ].filter(Boolean);
}

/**
 * The ring with its Jetzt-Marke, its hours and its Terminbögen in the size of its lane, in Hoch and Breit with time,
 * date and sun line inside it where the plan puts them.
 *
 * @param props - The plan and the settings.
 * @param props.plan - The plan.
 * @param props.input - The settings and the widths of the texts.
 * @param props.hourTexts - The text of each hour.
 * @returns The ring.
 */
function RingWithLane({
    plan,
    input,
    hourTexts,
}: {
    readonly plan: DayRingPlan;
    readonly input: DayRingInput;
    readonly hourTexts: Readonly<Record<RingHour, string>>;
}): ReactElement {
    const { outer, lane, diameter, band, mark, fonts, centre, shown } = plan;
    const inset = lane ? lane.width + lane.gap : 0;
    const middle = diameter / 2;
    const lines = linesOf(plan, input);

    return (
        <Box sx={{ position: 'relative', flex: 'none', width: outer, height: outer }}>
            {lane && shown.arcs && (
                <AppointmentArcs
                    outer={outer}
                    lane={lane.width}
                    data={input.data}
                />
            )}
            <Box
                data-datetime-ring=""
                sx={{ position: 'absolute', top: inset, left: inset, width: diameter, height: diameter }}
            >
                <RingFace
                    {...faceOf(plan)}
                    hourTexts={hourTexts}
                />
                {showsLightPhases(input) ? (
                    <RingLightBand
                        diameter={diameter}
                        band={band}
                        reach={mark.reach}
                    />
                ) : (
                    <RingSky
                        diameter={diameter}
                        band={band}
                        reach={mark.reach}
                    />
                )}
                <NowMark
                    diameter={diameter}
                    band={band}
                    {...mark}
                />
                {centre && (
                    <>
                        <Box
                            sx={{ position: 'absolute', left: 0, right: 0, display: 'flex', justifyContent: 'center' }}
                            style={{ top: middle + centre.time }}
                        >
                            {timeOf(plan, input)}
                        </Box>
                        {lines.length > 0 && (
                            <Box
                                sx={{
                                    position: 'absolute',
                                    left: 0,
                                    right: 0,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                }}
                                style={{ top: middle + centre.lines, rowGap: RING.dateGap * fonts.date }}
                            >
                                {lines}
                            </Box>
                        )}
                    </>
                )}
            </Box>
        </Box>
    );
}

/**
 * The ring with everything that stands in or beside it, in the middle of the box.
 *
 * @param props - See {@link DayRingProps}.
 * @param props.box - The box.
 * @param props.stage - The stage it is drawn in.
 * @param props.input - The settings and the widths of the texts.
 * @param props.hourTexts - The text of each hour.
 * @returns The ring.
 */
export default function DayRing({ box, stage, input, hourTexts }: DayRingProps): ReactElement {
    // In its Mini-Dialog it shows everything and opens nothing.
    const plan = dayRingPlan(box, input, stage, useContext(InMiniDialogContext));
    const { arrangement, fonts, beside, legendScale, shown } = plan;
    const arcs = !!plan.lane && shown.arcs;
    const lines = arrangement === 'quer' ? linesOf(plan, input) : [];
    const legend = shown.legend > 0 && (
        <Box
            sx={{ position: 'relative', flex: '0 1 auto', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}
            style={arrangement === 'hoch' ? { paddingTop: LEGEND.above * legendScale } : undefined}
        >
            {showsLightPhases(input) ? (
                <RingLightChanges
                    lines={shown.legend}
                    scale={legendScale}
                    input={input}
                />
            ) : (
                <RingLegend
                    lines={shown.legend}
                    scale={legendScale}
                    arcs={arcs}
                    input={input}
                />
            )}
        </Box>
    );

    return (
        <Box
            data-datetime-arrangement={arrangement}
            sx={{
                display: 'flex',
                flexDirection: arrangement === 'hoch' ? 'column' : 'row',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
            }}
            style={arrangement === 'hoch' ? undefined : { columnGap: beside }}
        >
            <RingWithLane
                plan={plan}
                input={input}
                hourTexts={hourTexts}
            />
            {arrangement === 'quer' && (
                <>
                    <Box sx={{ position: 'relative', flex: 'none' }}>{timeOf(plan, input)}</Box>
                    {lines.length > 0 && (
                        <Box
                            sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flex: 'none' }}
                            style={{ rowGap: RING.dateGap * fonts.date }}
                        >
                            {lines}
                        </Box>
                    )}
                </>
            )}
            {legend}
            {/* Without a legend the arcs are read after time, date and sun. */}
            {!legend && arcs && <RingArcList input={input} />}
        </Box>
    );
}
