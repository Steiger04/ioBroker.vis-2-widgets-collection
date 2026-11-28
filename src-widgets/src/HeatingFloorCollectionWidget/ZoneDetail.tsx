/**
 * The detail bar of the selected zone of the Fußbodenheizung (spec „Fußbodenheizung (Typ)“ → Voll).
 *
 * @module HeatingFloorCollectionWidget/ZoneDetail
 * @remarks
 * Name, its circuits („Kreis 8 und 12“, „Kreise 1, 2, 3“; none without a circuit), the actual
 * temperature, the valve mean of its circuits and ± with the set-point (`lib/heating/StepButton`).
 * ± writes only the zone's `soll{n}` (`lib/heating/setpointSteps`), locked while it has not
 * reported; a zone without `soll{n}` shows „–“ and no ±. Nothing else is written: never a valve.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): ± in the Bedienakzent, name and values as Werttext,
 * labels and the bar's border in the Neutralstufe. No Collection surface: its corners follow the
 * rule of the pills.
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { formatReading, NO_VALUE, readingText } from '../lib/heating/readingFormat';
import { setpointSteps, stepSetpoint, useSetpointWrite, type SetpointStepKey } from '../lib/heating/setpointSteps';
import { StepButton } from '../lib/heating/StepButton';
import { neutralColors } from '../lib/heating/tones';
import { translate } from '../lib/translate';
import type { HouseEntry } from '../lib/heating/houseEntries';
import type { FloorHeatingSizes } from './floorHeatingSizes';

/** Props of {@link ZoneDetail}. */
export interface ZoneDetailProps {
    readonly zone: HouseEntry;
    /** Its circuits in words; none without a circuit. */
    readonly circuits: string | undefined;
    /** The host language. */
    readonly lang: string;
    /** The sizes of the layout. */
    readonly sizes: FloorHeatingSizes;
}

/**
 * The selected zone's detail bar.
 *
 * @param props - Component props, see {@link ZoneDetailProps}.
 * @param props.zone - The selected zone.
 * @param props.circuits - Its circuits in words.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes of the layout.
 * @returns The bar.
 */
export default function ZoneDetail({ zone, circuits, lang, sizes }: ZoneDetailProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const { design } = sizes;
    const reading = zone.zone;

    const setpoint = reading.meaning('soll');
    const steps = setpointSteps(reading);
    const write = useSetpointWrite(reading);
    const actual = readingText(reading.meaning('ist'), 'temperature', lang);
    const mean = reading.valveMean;

    const stepButton = (direction: SetpointStepKey): ReactNode =>
        steps ? (
            <StepButton
                direction={direction}
                size={design.step}
                iconSize={design.stepIcon}
                disabled={steps[direction].locked}
                onClick={() => stepSetpoint(steps, write, direction)}
            />
        ) : null;

    const labelled = (label: string, value: string, marker: string): ReactNode => (
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75, minWidth: 0 }}>
            <Typography
                component="span"
                sx={{ fontSize: design.detailLabel, color: quiet.label, whiteSpace: 'nowrap' }}
            >
                {label}
            </Typography>
            <Typography
                component="span"
                {...{ [marker]: '' }}
                sx={{ fontSize: design.detailValue, fontWeight: 600, whiteSpace: 'nowrap' }}
            >
                {value}
            </Typography>
        </Box>
    );

    return (
        <Box
            data-heating-detail={zone.entry}
            sx={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: design.detailGapUnits,
                minWidth: 0,
                boxSizing: 'border-box',
                p: design.detailPadUnits,
                border: 1,
                borderColor: quiet.line,
                borderRadius: `${design.detailRadius}px`,
            }}
        >
            <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto' }}>
                <Typography
                    component="span"
                    data-heating-detail-name=""
                    noWrap
                    sx={{ fontSize: design.detailName, fontWeight: 600 }}
                >
                    {zone.name}
                </Typography>
                {circuits ? (
                    <Typography
                        component="span"
                        data-heating-detail-circuits=""
                        noWrap
                        sx={{ fontSize: design.detailLabel, color: quiet.label }}
                    >
                        {circuits}
                    </Typography>
                ) : null}
            </Box>
            {actual !== undefined
                ? labelled(translate('heating_messwert_ist'), actual, 'data-heating-detail-actual')
                : null}
            {mean !== undefined
                ? labelled(
                      translate('heating_ventil_mittel'),
                      mean === null ? NO_VALUE : formatReading(mean, 'percent', lang),
                      'data-heating-detail-mean',
                  )
                : null}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: design.stepGapUnits }}>
                {stepButton('down')}
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.75 }}>
                    <Typography
                        component="span"
                        data-heating-setpoint-label=""
                        sx={{ fontSize: design.detailLabel, color: quiet.label }}
                    >
                        {translate('heating_soll')}
                    </Typography>
                    <Typography
                        component="span"
                        data-heating-setpoint=""
                        sx={{ fontSize: design.setpointValue, fontWeight: 600, whiteSpace: 'nowrap' }}
                    >
                        {setpoint.number === undefined
                            ? NO_VALUE
                            : formatReading(setpoint.number, 'temperature', lang, setpoint.unit)}
                    </Typography>
                </Box>
                {stepButton('up')}
            </Box>
        </Box>
    );
}
