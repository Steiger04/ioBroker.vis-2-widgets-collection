/**
 * One entry of the Raumübersicht as a card (spec „Raumübersicht (Typ)“ → Eintrag Voll).
 *
 * @module HeatingRoomOverviewCollectionWidget/EntryCard
 * @remarks
 * Name and status chip in one row (the Kartenkopf in its row form, the chip by the status rule), the
 * short line (`lib/heating/ZoneLine`), the actual temperature with its unit and the humidity where it
 * is bound, and the set-point bar with ± (`lib/heating/StepButton`). Every value reads through the
 * entry's Heizzonen-Lesung: „–“ while bound and not reported, nothing for an unbound Bedeutung —
 * the set-point bar stays and shows „–“ without ± for an entry without `soll{n}`. ± writes only the
 * entry's `soll{n}` (`lib/heating/setpointSteps`), locked while it has not reported. An unreachable
 * device draws its values dimmed and stays operable.
 *
 * A tap on the card, or Enter and Space on it, opens the entry in the entry dialog
 * (`lib/heating/EntrySurface`, ADR-0122 Nr. 10); ± stand above that surface and open nothing.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): ± in the Bedienakzent, names and values as Werttext (the
 * widget's text colour), labels and the card's border in the Neutralstufe; no state colour on the
 * border, no dots. The card is no Collection surface: its corners follow the rule of the pills.
 */
import WaterDropOutlined from '@mui/icons-material/WaterDropOutlined';
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import EntrySurface, { Raised } from '../lib/heating/EntrySurface';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { formatReading, NO_VALUE, type ReadingKind } from '../lib/heating/readingFormat';
import { useReducedMotion } from '../lib/heating/motion';
import { setpointSteps, stepSetpoint, useSetpointWrite, type SetpointStepKey } from '../lib/heating/setpointSteps';
import { StepButton } from '../lib/heating/StepButton';
import { neutralColors } from '../lib/heating/tones';
import ZoneLine from '../lib/heating/ZoneLine';
import { translate } from '../lib/translate';
import type { MeaningReading, ZoneReading } from '../lib/heating/zoneReading';
import type { ZoneStatus } from '../lib/heating/zoneStatus';
import { ACTUAL_LINE, type RoomOverviewSizes } from './roomOverviewStages';

/** The opacity of an unreachable device's values (the design's dimming, as the Raumthermostat's). */
export const DIMMED_OPACITY = 0.4;

/** Props of {@link EntryCard}. */
export interface EntryCardProps {
    /** The entry number. */
    entry: number;
    /** The entry's name: its Bezeichnung, else „Heizzone n“. */
    name: string;
    /** The entry's Heizzonen-Lesung. */
    zone: ZoneReading;
    /** The entry's status. */
    status: ZoneStatus;
    /** The host language. */
    lang: string;
    /** The sizes the plan names. */
    sizes: RoomOverviewSizes;
    /** Whether the entry's dialog is open. */
    open: boolean;
    /** Opens the entry's dialog; the focus returns to `opener` on closing. */
    onOpen: (opener: HTMLElement) => void;
}

/**
 * What a reading shows: the reported number in its format, „–“ while bound and not reported, none
 * while unbound.
 *
 * @param reading - The Bedeutung as the Heizzonen-Lesung reads it.
 * @param kind - How its number is written.
 * @param lang - The host language.
 * @returns The text; `undefined` while unbound.
 */
export const readingText = (reading: MeaningReading, kind: ReadingKind, lang: string): string | undefined => {
    if (reading.kind === 'unbound') {
        return undefined;
    }
    return reading.number === undefined ? NO_VALUE : formatReading(reading.number, kind, lang, reading.unit);
};

/**
 * One entry's card.
 *
 * @param props - Component props, see {@link EntryCardProps}.
 * @param props.entry - The entry number.
 * @param props.name - The entry's name.
 * @param props.zone - The entry's Heizzonen-Lesung.
 * @param props.status - The entry's status.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes the plan names.
 * @param props.open - Whether the entry's dialog is open.
 * @param props.onOpen - Opens the entry's dialog.
 * @returns The card.
 */
export default function EntryCard({
    entry,
    name,
    zone,
    status,
    lang,
    sizes,
    open,
    onOpen,
}: EntryCardProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const reducedMotion = useReducedMotion();
    const { card: design } = sizes;

    const setpoint = zone.meaning('soll');
    const steps = setpointSteps(zone);
    const write = useSetpointWrite(zone);
    const step = (direction: SetpointStepKey): void => stepSetpoint(steps, write, direction);
    const actual = readingText(zone.meaning('ist'), 'temperature', lang);
    const humidity = readingText(zone.meaning('luftfeuchte'), 'percent', lang);

    const stepButton = (direction: SetpointStepKey): ReactNode =>
        steps ? (
            <Raised>
                <StepButton
                    direction={direction}
                    size={design.step}
                    iconSize={design.stepIcon}
                    disabled={steps[direction].locked}
                    onClick={() => step(direction)}
                />
            </Raised>
        ) : null;

    // An unreachable device draws its values dimmed and stays operable (no pointer or focus change).
    const dimmed = (content: ReactNode): ReactNode => (
        <Box
            data-heating-dimmed={status.unreachable ? '' : undefined}
            sx={{
                display: 'contents',
                '& > *': {
                    opacity: status.unreachable ? DIMMED_OPACITY : 1,
                    transition: reducedMotion ? 'none' : 'opacity 0.3s',
                },
            }}
        >
            {content}
        </Box>
    );

    return (
        <Box
            data-heating-entry={entry}
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                gap: design.gapUnits,
                minWidth: 0,
                boxSizing: 'border-box',
                p: design.padUnits,
                border: 1,
                borderColor: quiet.line,
                borderRadius: `${design.radius}px`,
            }}
        >
            <Kartenkopf
                form="zeile"
                name={name}
                chips={status.chip ? [status.chip] : []}
                sizes={sizes.cardHead}
            />
            {status.line ? (
                <ZoneLine
                    line={status.line}
                    sizes={sizes.line}
                />
            ) : null}
            {dimmed(
                actual !== undefined || humidity !== undefined ? (
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: design.stepGapUnits, minWidth: 0 }}>
                        {actual !== undefined ? (
                            <Typography
                                component="span"
                                data-heating-entry-actual=""
                                sx={{
                                    fontSize: design.actual,
                                    fontWeight: 500,
                                    lineHeight: ACTUAL_LINE,
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {actual}
                            </Typography>
                        ) : null}
                        {humidity !== undefined ? (
                            <Box
                                component="span"
                                sx={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: design.humidityGapUnits,
                                    ml: 'auto',
                                }}
                            >
                                <WaterDropOutlined
                                    aria-label={translate('heating_messwert_luftfeuchte')}
                                    sx={{ fontSize: design.humidityIcon, color: quiet.label }}
                                />
                                <Typography
                                    component="span"
                                    data-heating-entry-humidity=""
                                    sx={{ fontSize: design.humidity, whiteSpace: 'nowrap' }}
                                >
                                    {humidity}
                                </Typography>
                            </Box>
                        ) : null}
                    </Box>
                ) : null,
            )}
            {dimmed(
                <Box
                    data-heating-setpoint-bar=""
                    sx={{
                        mt: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: design.stepGapUnits,
                    }}
                >
                    {stepButton('down')}
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: design.setpointGapUnits, minWidth: 0 }}>
                        <Typography
                            component="span"
                            data-heating-setpoint-label=""
                            sx={{ fontSize: design.setpointLabel, color: quiet.label }}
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
                </Box>,
            )}
            <EntrySurface
                name={name}
                open={open}
                onOpen={onOpen}
            />
        </Box>
    );
}
