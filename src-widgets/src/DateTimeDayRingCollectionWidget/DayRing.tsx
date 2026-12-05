/**
 * The 24-hour ring in a box, as its plan sizes it (`dayRingPlan`).
 *
 * @module DateTimeDayRingCollectionWidget/DayRing
 * @remarks
 * Nothing here reads „now“: the Jetzt-Marke, the time and the date read it themselves, so a new minute draws them
 * alone and the face stays.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import { RING, dayRingPlan, type DayRingInput } from './dayRingPlan';
import NowMark from './NowMark';
import RingDate from './RingDate';
import RingFace, { faceOf } from './RingFace';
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
 * The ring with its Jetzt-Marke, its hours and its centre, in the middle of the box.
 *
 * @param props - See {@link DayRingProps}.
 * @param props.box - The box.
 * @param props.input - The settings and the widths of the texts.
 * @param props.hourTexts - The text of each hour.
 * @returns The ring.
 */
export default function DayRing({ box, input, hourTexts }: DayRingProps): ReactElement {
    const plan = dayRingPlan(box, input);
    const { diameter, band, mark, fonts, shown } = plan;

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
            <Box
                data-datetime-ring=""
                sx={{ position: 'relative', flex: 'none', width: diameter, height: diameter }}
            >
                <RingFace
                    {...faceOf(plan)}
                    hourTexts={hourTexts}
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
                </Box>
            </Box>
        </Box>
    );
}
