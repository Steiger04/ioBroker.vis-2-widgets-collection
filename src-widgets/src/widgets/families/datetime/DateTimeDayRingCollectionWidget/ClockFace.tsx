/**
 * The clock face in a box, as its plan sizes it (`dialPlan`): the Darstellung `zifferblatt` of the Tagesring.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ClockFace
 * @remarks
 * A calm analogue clock in the middle of the box: ticks and numerals, the small date below the centre, above it the
 * hour and minute hands and, with seconds, the second hand. Nothing of the day: no sky, no arcs, no legend, no sun,
 * no Jetzt-Marke, no digital time (ADR-0127). Only the hands and the date read „now“, each by itself, so a beat draws
 * only what moves.
 */
import { Box } from '@mui/material';
import { useMemo, type ReactElement } from 'react';

import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { spokenTime } from '@/widgets/families/datetime/shared/timeAndDate';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DayRingInput } from './dayRingPlan';
import DialDate, { type DialDateProps } from './DialDate';
import DialFace from './DialFace';
import DialHands from './DialHands';
import { dialPlan } from './dialPlan';
import SecondHand from './SecondHand';

/**
 * The date of today in the widget's zone: it reads „now“ by the minute and hands on only the day, so the date is
 * drawn again only on a new day.
 *
 * @param props - The date's props but its day.
 * @returns The date.
 */
function TodaysDate(props: Omit<DialDateProps, 'day'>): ReactElement {
    const now = useNow('minute');

    return (
        <DialDate
            {...props}
            day={now ? calendarDayOf(now.at, now.zone) : now}
        />
    );
}

/**
 * What a screen reader reads of the hands: the time in the Stundenformat, without seconds; „Keine Uhrzeit“ without
 * one. It lies over the whole face, unseen, and reads „now“ by the minute.
 *
 * @param props - Component props.
 * @param props.input - The widget's settings.
 * @returns The time.
 */
function SpokenTime({ input }: { readonly input: DayRingInput }): ReactElement {
    const now = useNow('minute');

    return (
        <DrawnPart
            value={now}
            spoken={moment => spokenTime(moment, input)}
            missing={spokenTime(null, input)}
        >
            {null}
        </DrawnPart>
    );
}

/** Props of {@link ClockFace}. */
export interface ClockFaceProps {
    readonly box: MeasuredBox;
    /** The stage it is drawn in: Einfach and the tile leave out the date. */
    readonly stage: SizeStage;
    readonly input: DayRingInput;
}

/**
 * The clock face.
 *
 * @param props - See {@link ClockFaceProps}.
 * @param props.box - The box.
 * @param props.stage - The stage it is drawn in.
 * @param props.input - The settings and the widths of the texts.
 * @returns The face.
 */
export default function ClockFace({ box, stage, input }: ClockFaceProps): ReactElement {
    const { width, height } = box;
    const plan = useMemo(() => dialPlan({ width, height }, input, stage), [width, height, input, stage]);
    const { diameter, ticks, hands, numerals, date } = plan;

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
            <Box
                data-datetime-dial=""
                sx={{ position: 'relative', flex: 'none', width: diameter, height: diameter }}
            >
                <SpokenTime input={input} />
                <DialFace
                    diameter={diameter}
                    inset={plan.inset}
                    hourTick={ticks.hour}
                    minuteTick={ticks.minute}
                    numerals={numerals.shown}
                    numeralFont={numerals.font}
                    numeralRadius={numerals.radius}
                />
                {date.form && (
                    <Box
                        sx={{
                            position: 'absolute',
                            left: '50%',
                            top: diameter / 2 + date.at,
                            transform: 'translate(-50%, -50%)',
                        }}
                    >
                        <Box sx={{ position: 'relative' }}>
                            <TodaysDate
                                font={date.font}
                                short={date.form === 'short'}
                                input={input}
                            />
                        </Box>
                    </Box>
                )}
                <DialHands
                    diameter={diameter}
                    hour={hands.hour}
                    minute={hands.minute}
                    centre={plan.centre}
                />
                {input.data.sekundenZeigen && (
                    <SecondHand
                        diameter={diameter}
                        line={hands.second}
                    />
                )}
            </Box>
        </Box>
    );
}
