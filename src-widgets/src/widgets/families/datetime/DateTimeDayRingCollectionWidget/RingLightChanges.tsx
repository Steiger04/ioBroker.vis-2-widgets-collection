/**
 * The next changes of the Lichtphase below or beside the Lichtphasen ring, in place of the Ringlegende: each with its
 * time and the phase that begins.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingLightChanges
 * @remarks
 * It stands in the room of the Ringlegende, drawn as its lines (`RingLines`), and gives way by its rules
 * (`dayRingPlan`): a name gives way, a time never does. After the last change of the day the next day's follow; where the two days have fewer changes than lines, it
 * shows those, and one line says so where they have none (a polar day or night). Times in the Stundenformat in the
 * widget's zone. While the Standort is awaited or cannot be used, the lines stay empty. It reads the sun each minute.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import { timeText } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import type { DayRingInput } from './dayRingPlan';
import { PHASE_LINE } from './dayRingTexts';
import { PhaseDot } from './RingLightPhase';
import RingLines, { type RingLine } from './RingLines';
import { LIGHT_PHASE_NAMES, lightPhasesAround, nextChangesOf } from './ringLightPhases';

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
    // Each change with the time and the phase that begins, its colour before its name.
    const lines: readonly RingLine[] = !daySun
        ? []
        : changes?.length
          ? changes.map(({ at, phase }) => ({
                when: timeText(at, daySun.now.zone, input),
                title: translate(LIGHT_PHASE_NAMES[phase]),
                before: (
                    <Box
                        component="span"
                        sx={{ mr: `${PHASE_LINE.gap}em` }}
                    >
                        <PhaseDot phase={phase} />
                    </Box>
                ),
            }))
          : [{ title: translate('datetime_kein_lichtwechsel') }];

    return (
        <RingLines
            mark="data-datetime-light-changes"
            lineMark="data-datetime-light-change"
            room={room}
            scale={scale}
            lines={lines}
            spoken={{
                label: translate('datetime_vorlesen_lichtwechsel'),
                items: lines.map(({ when, title }) => (when ? `${when}, ${title}` : title)),
            }}
        />
    );
}
