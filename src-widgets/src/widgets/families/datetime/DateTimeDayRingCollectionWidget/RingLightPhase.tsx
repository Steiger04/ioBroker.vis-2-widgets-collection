/**
 * The current Lichtphase in the centre of the Lichtphasen ring, below the time, in place of sunrise and sunset; and
 * the dot in the colour of a phase that stands before its name.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingLightPhase
 * @remarks
 * The phase is the one the band shows at the time (`ringLightPhases`), so name and band never disagree. In the size of
 * the date the 24-hour ring would show. It reads the sun each minute. Without a time or while the Standort is awaited
 * its room stays empty; with a Standort that cannot be used it says „–“. Without any Standort it is not there at all (`dayRingPlan`).
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import type { LightPhase } from './lightPhases';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { translate } from '@/core/util/translate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { LABEL_TEXT, PHASE_LINE, TEXT_LINE } from './dayRingTexts';
import { LIGHT_PHASE_COLORS, LIGHT_PHASE_NAMES, lightPhaseAt, lightPhasesAround } from './ringLightPhases';

/**
 * The dot in the colour of a phase, framed by the Haarlinie as the band is.
 *
 * @param props - Component props.
 * @param props.phase - The phase.
 * @returns The dot, `PHASE_LINE.dot` em wide.
 */
export function PhaseDot({ phase }: { readonly phase: LightPhase }): ReactElement {
    const { hairline } = useNeutralColors();
    return (
        <Box
            component="span"
            data-datetime-phase-dot={phase}
            sx={{
                display: 'inline-block',
                flex: 'none',
                width: `${PHASE_LINE.dot}em`,
                height: `${PHASE_LINE.dot}em`,
                borderRadius: '50%',
                boxSizing: 'border-box',
                border: `1px solid ${hairline}`,
            }}
            style={{ backgroundColor: LIGHT_PHASE_COLORS[phase] }}
        />
    );
}

/** Props of {@link RingLightPhase}. */
export interface RingLightPhaseProps {
    /** The size in px. */
    readonly font: number;
}

/**
 * The line of the current Lichtphase.
 *
 * @param props - See {@link RingLightPhaseProps}.
 * @param props.font - The size.
 * @returns The line.
 */
export default function RingLightPhase({ font }: RingLightPhaseProps): ReactElement {
    const daySun = useDaySun();
    // The days are counted once and kept (`ringLightPhases`): each minute only looks the phase up.
    const phase: Reported<LightPhase> = daySun
        ? lightPhaseAt(lightPhasesAround(daySun.day, daySun.now.zone), daySun.now.at)
        : daySun;

    return (
        <DrawnPart
            value={phase}
            spoken={shown => translate('datetime_vorlesen_lichtphase', translate(LIGHT_PHASE_NAMES[shown]))}
            missing={translate('datetime_vorlesen_lichtphase_unbekannt')}
            data-datetime-light-phase=""
            style={{ fontSize: font }}
            sx={{ ...LABEL_TEXT, lineHeight: TEXT_LINE, whiteSpace: 'pre', textAlign: 'center' }}
        >
            <Typography
                variant="inherit"
                component="span"
                sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    columnGap: `${PHASE_LINE.gap}em`,
                }}
            >
                {phase ? (
                    <>
                        <PhaseDot phase={phase} />
                        {translate(LIGHT_PHASE_NAMES[phase])}
                    </>
                ) : (
                    '–'
                )}
            </Typography>
        </DrawnPart>
    );
}
