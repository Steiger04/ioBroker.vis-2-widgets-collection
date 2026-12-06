/**
 * The 24-hour ring in a box, as its plan sizes it (`dayRingPlan`): with a Terminquelle inside the lane of its
 * Terminbögen, the Ringlegende below.
 *
 * @module DateTimeDayRingCollectionWidget/DayRing
 * @remarks
 * Nothing here reads „now“: the Jetzt-Marke, the time, the date, the sky, the sun, the Terminbögen and the legend
 * read it themselves, so a new minute draws them alone and the face stays. The sky lies between the neutral track and
 * the Jetzt-Marke.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import AppointmentArcs from './AppointmentArcs';
import { LEGEND, RING, dayRingPlan, type DayRingInput } from './dayRingPlan';
import NowMark from './NowMark';
import RingDate from './RingDate';
import RingFace, { faceOf } from './RingFace';
import RingLegend from './RingLegend';
import RingSky from './RingSky';
import RingSun from './RingSun';
import RingTime from './RingTime';
import type { RingHour } from './ringAxis';

/** Props of {@link DayRing}. */
export interface DayRingProps {
    readonly box: MeasuredBox;
    readonly input: DayRingInput;
    /** The text of each hour, the same object while the settings are. */
    readonly hourTexts: Readonly<Record<RingHour, string>>;
}

/**
 * The ring with its Jetzt-Marke, its hours, its centre and its Terminbögen, in the middle of the box, the legend
 * below.
 *
 * @param props - See {@link DayRingProps}.
 * @param props.box - The box.
 * @param props.input - The settings and the widths of the texts.
 * @param props.hourTexts - The text of each hour.
 * @returns The ring.
 */
export default function DayRing({ box, input, hourTexts }: DayRingProps): ReactElement {
    const plan = dayRingPlan(box, input);
    const { outer, lane, diameter, band, mark, fonts, legendScale, shown } = plan;
    const inset = lane ? lane.width + lane.gap : 0;

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
            }}
        >
            <Box sx={{ position: 'relative', flex: 'none', width: outer, height: outer }}>
                {lane && (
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
                    <RingSky
                        diameter={diameter}
                        band={band}
                        reach={mark.reach}
                    />
                    <NowMark
                        diameter={diameter}
                        band={band}
                        {...mark}
                    />
                    <Box
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            rowGap: `${RING.dateGap * fonts.date}px`,
                        }}
                    >
                        <Box sx={{ position: 'relative' }}>
                            <RingTime
                                font={fonts.time}
                                seconds={shown.seconds}
                                input={input}
                            />
                        </Box>
                        {shown.date && (
                            <Box sx={{ position: 'relative' }}>
                                <RingDate
                                    font={fonts.date}
                                    short={shown.date === 'short'}
                                    input={input}
                                />
                            </Box>
                        )}
                        {shown.sun && (
                            <Box sx={{ position: 'relative' }}>
                                <RingSun
                                    font={fonts.sun}
                                    input={input}
                                />
                            </Box>
                        )}
                    </Box>
                </Box>
            </Box>
            {shown.legend > 0 && (
                <Box
                    sx={{
                        position: 'relative',
                        flex: 'none',
                        maxWidth: '100%',
                        boxSizing: 'border-box',
                        pt: `${LEGEND.above * legendScale}px`,
                    }}
                >
                    <RingLegend
                        lines={shown.legend}
                        scale={legendScale}
                        input={input}
                    />
                </Box>
            )}
        </Box>
    );
}
