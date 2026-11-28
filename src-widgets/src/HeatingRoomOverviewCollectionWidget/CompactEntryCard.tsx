/**
 * One entry of the Raumübersicht as a compact card (spec „Raumübersicht (Typ)“ → Eintrag Einfach).
 *
 * @module HeatingRoomOverviewCollectionWidget/CompactEntryCard
 * @remarks
 * The name with the status chip (the Kartenkopf's row form, the chip by the status rule) or, with a
 * Meldung, the warning triangle in the Meldungsfarbe — a Störung filled, a Hinweis tinted, as the tile's
 * sign (ADR-0124 Nr. 4) —; below it the actual temperature and the set-point. No ±: a tap on the card,
 * or Enter and Space on it, opens the entry in the entry dialog (`lib/heating/EntrySurface`, ADR-0122
 * Nr. 10). Values read through the entry's Heizzonen-Lesung like the full card („–“ while bound and not
 * reported; no actual temperature while unbound); an unreachable device draws them dimmed. Every size
 * comes from the plan (`roomOverviewStages`).
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import EntrySurface from '../lib/heating/EntrySurface';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { useReducedMotion } from '../lib/heating/motion';
import { formatReading, NO_VALUE, readingText } from '../lib/heating/readingFormat';
import { neutralColors, toneColors } from '../lib/heating/tones';
import { translate } from '../lib/translate';
import type { ZoneReading } from '../lib/heating/zoneReading';
import type { ZoneStatus } from '../lib/heating/zoneStatus';
import { DIMMED_OPACITY } from './EntryCard';
import { ACTUAL_LINE, type RoomOverviewSizes } from './roomOverviewStages';

/** Props of {@link CompactEntryCard}. */
export interface CompactEntryCardProps {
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
 * One entry's compact card.
 *
 * @param props - Component props, see {@link CompactEntryCardProps}.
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
export default function CompactEntryCard({
    entry,
    name,
    zone,
    status,
    lang,
    sizes,
    open,
    onOpen,
}: CompactEntryCardProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const reducedMotion = useReducedMotion();
    const { compact } = sizes;
    const message = status.hint?.message;
    const signColors = message ? toneColors(theme, message) : undefined;
    const actual = readingText(zone.meaning('ist'), 'temperature', lang);
    const setpoint = zone.meaning('soll');

    return (
        <Box
            data-heating-entry={entry}
            data-heating-compact=""
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: compact.gapUnits,
                minWidth: 0,
                boxSizing: 'border-box',
                p: compact.padUnits,
                border: 1,
                borderColor: quiet.line,
                borderRadius: `${compact.radius}px`,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: sizes.cardHead.rowGapUnits, minWidth: 0 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Kartenkopf
                        form="zeile"
                        name={name}
                        chips={!message && status.chip ? [status.chip] : []}
                        sizes={sizes.cardHead}
                    />
                </Box>
                {message && signColors ? (
                    <Box
                        component="span"
                        role="img"
                        aria-label={status.hint?.text}
                        data-heating-entry-sign="triangle"
                        data-tone={message}
                        sx={{
                            width: compact.markWidth,
                            height: compact.markHeight,
                            flex: 'none',
                            // A Störung fills the triangle, a Hinweis tints it.
                            bgcolor: message === 'störung' ? signColors.surface : signColors.text,
                            clipPath: 'polygon(50% 0, 100% 100%, 0 100%)',
                        }}
                    />
                ) : null}
            </Box>
            <Box
                data-heating-dimmed={status.unreachable ? '' : undefined}
                sx={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: compact.valueGapUnits,
                    minWidth: 0,
                    opacity: status.unreachable ? DIMMED_OPACITY : 1,
                    transition: reducedMotion ? 'none' : 'opacity 0.3s',
                }}
            >
                {actual !== undefined ? (
                    <Typography
                        component="span"
                        data-heating-entry-actual=""
                        sx={{
                            fontSize: compact.actual,
                            fontWeight: 500,
                            lineHeight: ACTUAL_LINE,
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {actual}
                    </Typography>
                ) : null}
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: compact.setpointGapUnits,
                        minWidth: 0,
                        ml: 'auto',
                    }}
                >
                    <Typography
                        component="span"
                        data-heating-setpoint-label=""
                        sx={{ fontSize: compact.setpointLabel, color: quiet.label }}
                    >
                        {translate('heating_soll')}
                    </Typography>
                    <Typography
                        component="span"
                        data-heating-setpoint=""
                        sx={{ fontSize: compact.setpointValue, fontWeight: 600, whiteSpace: 'nowrap' }}
                    >
                        {setpoint.number === undefined
                            ? NO_VALUE
                            : formatReading(setpoint.number, 'temperature', lang, setpoint.unit)}
                    </Typography>
                </Box>
            </Box>
            <EntrySurface
                name={name}
                open={open}
                onOpen={onOpen}
            />
        </Box>
    );
}
