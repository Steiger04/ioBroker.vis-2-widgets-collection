/**
 * The detail bar of the selected zone of the Fußbodenheizung (spec „Fußbodenheizung (Typ)“ → Voll).
 *
 * @module HeatingFloorCollectionWidget/ZoneDetail
 * @remarks
 * Name, its circuits („Kreis 8 und 12“, „Kreise 1, 2, 3“; none without a circuit), the actual
 * temperature, the valve mean of its circuits, ± with the set-point (`lib/heating/StepButton`) and
 * the open symbol of the entry dialog, in one row the plan counts (the name ends with an ellipsis
 * first). ± writes only the zone's `soll{n}` (`lib/heating/setpointSteps`), locked while it has not
 * reported; a zone without `soll{n}` shows „–“ and no ±. The open symbol opens the zone's
 * Raumthermostat-Inhalt in the entry dialog (ADR-0122 Nachtrag 2026-11-28: the zone button selects,
 * the detail bar opens); it writes nothing. Nothing else is written: never a valve.
 *
 * An unreachable zone draws its name, its circuits and its values — actual, valve mean, the last
 * set-point with their labels — in the family's Abblendung (`DIMMED_OPACITY`); ± and the open symbol
 * stay as they are and operable.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): ± in the Bedienakzent, name and values as Werttext,
 * labels, the bar's border and the open symbol in the Neutralstufe (quiet, as the tile's open
 * symbol). No Collection surface: its corners follow the rule of the pills.
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, IconButton, Typography, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { formatReading, NO_VALUE, readingText } from '../lib/heating/readingFormat';
import { setpointSteps, stepSetpoint, useSetpointWrite, type SetpointStepKey } from '../lib/heating/setpointSteps';
import { useReducedMotion } from '../lib/heating/motion';
import { StepButton } from '../lib/heating/StepButton';
import { neutralColors } from '../lib/heating/tones';
import { translate } from '../lib/translate';
import type { HouseEntry } from '../lib/heating/houseEntries';
import { DIMMED_OPACITY } from '../lib/heating/zoneStatus';
import type { FloorHeatingSizes } from './floorHeatingStages';

/** Props of {@link ZoneDetail}. */
export interface ZoneDetailProps {
    readonly zone: HouseEntry;
    /** Its circuits in words; none without a circuit. */
    readonly circuits: string | undefined;
    /** The host language. */
    readonly lang: string;
    /** The sizes of the layout, from the plan. */
    readonly sizes: FloorHeatingSizes;
    /** Whether the zone's entry dialog is open. */
    readonly open: boolean;
    /** Opens the zone's entry dialog; the open symbol is where the focus returns on closing. */
    readonly onOpen: (opener: HTMLElement) => void;
}

/**
 * The selected zone's detail bar.
 *
 * @param props - Component props, see {@link ZoneDetailProps}.
 * @param props.zone - The selected zone.
 * @param props.circuits - Its circuits in words.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes of the layout.
 * @param props.open - Whether the zone's entry dialog is open.
 * @param props.onOpen - Opens the zone's entry dialog.
 * @returns The bar.
 */
export default function ZoneDetail({ zone, circuits, lang, sizes, open, onOpen }: ZoneDetailProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const reducedMotion = useReducedMotion();
    const { design } = sizes;
    const reading = zone.zone;

    const setpoint = reading.meaning('soll');
    const steps = setpointSteps(reading);
    const write = useSetpointWrite(reading);
    const actual = readingText(reading.meaning('ist'), 'temperature', lang);
    const mean = reading.valveMean;
    // An unreachable zone fades its name and values (the Abblendung), not its controls.
    const fade = {
        opacity: zone.status.unreachable ? DIMMED_OPACITY : 1,
        transition: reducedMotion ? 'none' : 'opacity 0.3s',
    };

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
        <Box sx={{ display: 'flex', flex: 'none', alignItems: 'baseline', gap: design.detailLabelGapUnits, ...fade }}>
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
            data-heating-dimmed={zone.status.unreachable ? '' : undefined}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: design.detailGapUnits,
                minWidth: 0,
                boxSizing: 'border-box',
                p: design.detailPadUnits,
                border: 1,
                borderColor: quiet.line,
                borderRadius: `${design.detailRadius}px`,
            }}
        >
            <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto', ...fade }}>
                <Typography
                    component="span"
                    data-heating-detail-name=""
                    noWrap
                    sx={{ fontSize: design.detailName, lineHeight: `${design.detailNameLine}px`, fontWeight: 600 }}
                >
                    {zone.name}
                </Typography>
                {circuits ? (
                    <Typography
                        component="span"
                        data-heating-detail-circuits=""
                        noWrap
                        sx={{
                            fontSize: design.detailLabel,
                            lineHeight: `${design.detailLabelLine}px`,
                            color: quiet.label,
                        }}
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
            <Box sx={{ display: 'flex', flex: 'none', alignItems: 'center', gap: design.stepGapUnits }}>
                {stepButton('down')}
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: design.detailLabelGapUnits, ...fade }}>
                    <Typography
                        component="span"
                        data-heating-setpoint-label=""
                        sx={{ fontSize: design.detailLabel, color: quiet.label, whiteSpace: 'nowrap' }}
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
            <IconButton
                data-heating-detail-open=""
                aria-label={translate('heating_eintrag_oeffnen', zone.name)}
                aria-haspopup="dialog"
                aria-expanded={open}
                disableRipple={reducedMotion}
                onClick={event => onOpen(event.currentTarget)}
                sx={{
                    flex: 'none',
                    width: design.step,
                    height: design.step,
                    color: quiet.label,
                    transition: reducedMotion ? 'none' : undefined,
                    '&:hover': { bgcolor: quiet.hover },
                }}
            >
                <OpenInFull sx={{ fontSize: theme.typography.pxToRem(design.stepIcon) }} />
            </IconButton>
        </Box>
    );
}
