/**
 * The next changes of the Lichtphase below or beside the Lichtphasen ring, in place of the Ringlegende: each with its
 * time and the phase that begins.
 *
 * @module DateTimeDayRingCollectionWidget/RingLightChanges
 * @remarks
 * It stands in the room of the Ringlegende and gives way by its rules (`dayRingPlan`): a name gives way, a time never
 * does. After the last change of the day the next day's follow; where the two days have fewer changes than lines, it
 * shows those, and one line says so where they have none (a polar day or night). Times in the Stundenformat in the
 * widget's zone. While the Standort is awaited or cannot be used, the lines stay empty. It reads the sun each minute.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useDaySun } from '../lib/datetime/daySun';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { LightPhase } from '../lib/datetime/lightPhases';
import { timeText } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
import { LEGEND, type DayRingInput } from './dayRingPlan';
import { LABEL_TEXT, PHASE_LINE } from './dayRingTexts';
import { PhaseDot } from './RingLightPhase';
import { LIGHT_PHASE_NAMES, lightPhasesAround, nextChangesOf } from './ringLightPhases';

/** A line: the time and the phase that begins, or a short text alone. */
interface Line {
    readonly when?: string;
    readonly phase?: LightPhase;
    readonly title: string;
}

/** Props of {@link RingLightChanges}. */
export interface RingLightChangesProps {
    /** How many lines it has room for. */
    readonly lines: number;
    /** Its Maßstab. */
    readonly scale: number;
    readonly input: DayRingInput;
}

/**
 * The changes.
 *
 * @param props - See {@link RingLightChangesProps}.
 * @param props.lines - How many lines it has room for.
 * @param props.scale - Its Maßstab.
 * @param props.input - The widget's settings.
 * @returns The changes in the room of their lines.
 */
export default function RingLightChanges({ lines: room, scale, input }: RingLightChangesProps): ReactElement {
    const daySun = useDaySun();
    const changes = daySun
        ? nextChangesOf(lightPhasesAround(daySun.day, daySun.now.zone), daySun.now.at, room)
        : undefined;
    const lines: readonly Line[] = !daySun
        ? []
        : changes?.length
          ? changes.map(({ at, phase }) => ({
                when: timeText(at, daySun.now.zone, input),
                phase,
                title: translate(LIGHT_PHASE_NAMES[phase]),
            }))
          : [{ title: translate('datetime_kein_lichtwechsel') }];

    return (
        <DrawnPart
            value={lines}
            spoken={() =>
                lines.length > 0 && (
                    <div
                        role="list"
                        aria-label={translate('datetime_vorlesen_lichtwechsel')}
                        style={{ lineHeight: `${LEGEND.line * scale}px`, whiteSpace: 'nowrap' }}
                    >
                        {lines.map(({ when, title }, index) => (
                            <div
                                key={index}
                                role="listitem"
                            >
                                {when ? `${when}, ${title}` : title}
                            </div>
                        ))}
                    </div>
                )
            }
            data-datetime-light-changes=""
            sx={{
                ...LABEL_TEXT,
                boxSizing: 'border-box',
                height: room * LEGEND.line * scale,
                maxWidth: '100%',
                display: 'grid',
                gridTemplateColumns: 'max-content minmax(0, max-content)',
                gridAutoRows: LEGEND.line * scale,
                alignItems: 'baseline',
                columnGap: `${LEGEND.gap * scale}px`,
                lineHeight: `${LEGEND.line * scale}px`,
                whiteSpace: 'nowrap',
            }}
        >
            {lines.map(({ when, phase, title }, index) => (
                <Box
                    key={index}
                    data-datetime-light-change=""
                    sx={{ display: 'contents' }}
                >
                    {when && (
                        <>
                            <Typography
                                variant="inherit"
                                component="span"
                                sx={{ fontSize: LEGEND.when * scale }}
                            >
                                {when}
                            </Typography>{' '}
                        </>
                    )}
                    <Typography
                        variant="inherit"
                        component="span"
                        noWrap
                        sx={{ fontSize: LEGEND.title * scale, gridColumn: when ? undefined : '1 / -1' }}
                    >
                        {phase && (
                            <Box
                                component="span"
                                sx={{ mr: `${PHASE_LINE.gap}em` }}
                            >
                                <PhaseDot phase={phase} />
                            </Box>
                        )}
                        {title}
                    </Typography>
                </Box>
            ))}
        </DrawnPart>
    );
}
