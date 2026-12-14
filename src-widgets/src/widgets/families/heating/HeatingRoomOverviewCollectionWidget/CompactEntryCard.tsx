/**
 * One entry of the Raumübersicht as a compact card (spec „Raumübersicht (Typ)“ → Eintrag Einfach).
 *
 * @module widgets/families/heating/HeatingRoomOverviewCollectionWidget/CompactEntryCard
 * @remarks
 * The name with the status chip (the Kartenkopf's row form, the chip by the status rule) or, with a
 * Meldung, the warning triangle in the Meldungsfarbe — a Störung filled, a Hinweis tinted, as the tile's
 * sign (ADR-0124 Nr. 4) —; below it the actual temperature and the set-point. No ±: a tap on the card,
 * or Enter and Space on it, opens the entry in the entry dialog (`widgets/families/heating/shared/EntrySurface`, ADR-0122
 * Nr. 10). Values read through the entry's Heizzonen-Lesung like the full card („–“ while bound and not
 * reported; no actual temperature while unbound); an unreachable device draws them dimmed. Every size
 * comes from the plan (`roomOverviewStages`). Like the full card it stands as an Erhöhte Fläche with
 * its Haarlinie (ADR-0124 Nachtrag 2026-11-29 design review, `EntrySurface raised`).
 *
 * What the card shows of its entry — chip or triangle, actual temperature — is one rule beside it; the
 * plan reads it for all entries through {@link compactCardsShown} (ADR-0122 Nachtrag 2026-11-29 K7:
 * data, no sizes).
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import EntrySurface from '@/widgets/families/heating/shared/EntrySurface';
import Kartenkopf from '@/widgets/families/heating/shared/Kartenkopf';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { formatReading, NO_VALUE, readingText } from '@/widgets/families/heating/shared/readingFormat';
import { messageSignColor } from '@/widgets/families/heating/shared/tones';
import WarningTriangle from '@/widgets/families/shared/WarningTriangle';
import { useWerttext } from '@/widgets/families/shared/neutralSurface';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { translate } from '@/core/util/translate';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import { dimmedSx, type ZoneChip, type ZoneHint, type ZoneStatus } from '@/widgets/families/heating/shared/zoneStatus';
import type { CardEntry } from './EntryCard';
import { ACTUAL_LINE, type CompactCardShown, type RoomOverviewSizes } from './roomOverviewStages';

/** What the compact card shows of its entry: its chip or the Meldung's triangle, its actual temperature. */
interface CompactCardContent {
    /** The status chip; none where a Meldung's triangle stands in its place. */
    readonly chip: ZoneChip | undefined;
    /** The hint of a Meldung, whose triangle stands beside the name. */
    readonly sign: ZoneHint | undefined;
    /** The actual temperature's text; none while unbound. */
    readonly actual: string | undefined;
}

/**
 * What the compact card shows of one entry.
 *
 * @param entry - The entry.
 * @param entry.zone - Its Heizzonen-Lesung.
 * @param entry.status - Its status.
 * @param lang - The host language.
 * @returns Its chip or triangle and its actual temperature.
 */
function compactCardContent({ zone, status }: CardEntry, lang: string): CompactCardContent {
    const sign = status.hint?.message ? status.hint : undefined;
    return {
        chip: sign ? undefined : status.chip,
        sign,
        actual: readingText(zone.meaning('ist'), 'temperature', lang),
    };
}

/**
 * What the compact cards show for these entries (data, no sizes): the texts of their chips as the plan counts them — a
 * Meldung's triangle takes a chip's place and is not counted, it is narrower and lower than any chip —
 * and whether one shows its actual temperature. The plan's input; the card draws by the same rule.
 *
 * @param entries - The entries.
 * @param lang - The host language.
 * @returns What the cards show.
 */
export function compactCardsShown(entries: readonly CardEntry[], lang: string): CompactCardShown {
    const contents = entries.map(entry => compactCardContent(entry, lang));
    return {
        chips: contents.flatMap(({ chip }) => (chip ? [chip.planText ?? chip.text] : [])),
        actual: contents.some(({ actual }) => actual !== undefined),
    };
}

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
    // The card stands as the Erhöhte Fläche's first level: its own labels take that level's label.
    const { label } = neutralColors(theme).raised.first;
    // Its values are Werttexte on that level, stepped against it (the name in the Kartenkopf likewise).
    const werttext = useWerttext('first');
    const reducedMotion = useReducedMotion();
    const { compact } = sizes;
    const { chip, sign, actual } = compactCardContent({ zone, status }, lang);
    const setpoint = zone.meaning('soll');

    return (
        <EntrySurface
            name={name}
            open={open}
            onOpen={onOpen}
            raised
            data-heating-entry={entry}
            data-heating-compact=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: compact.gapUnits,
                minWidth: 0,
                boxSizing: 'border-box',
                p: compact.padUnits,
                borderRadius: `${compact.radius}px`,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: sizes.cardHead.rowGapUnits, minWidth: 0 }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Kartenkopf
                        form="zeile"
                        name={name}
                        chips={chip ? [chip] : []}
                        sizes={sizes.cardHead}
                    />
                </Box>
                {sign?.message ? (
                    <WarningTriangle
                        width={compact.markWidth}
                        height={compact.markHeight}
                        color={messageSignColor(theme, sign.message, 'first')}
                        label={sign.text}
                        data-heating-entry-sign="triangle"
                        data-tone={sign.message}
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
                    ...dimmedSx(status.unreachable, reducedMotion),
                }}
            >
                {actual !== undefined ? (
                    <Typography
                        component="span"
                        data-heating-entry-actual=""
                        sx={{
                            fontSize: compact.actual,
                            fontWeight: 500,
                            color: werttext,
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
                        sx={{ fontSize: compact.setpointLabel, color: label }}
                    >
                        {translate('heating_soll')}
                    </Typography>
                    <Typography
                        component="span"
                        data-heating-setpoint=""
                        sx={{ fontSize: compact.setpointValue, fontWeight: 600, whiteSpace: 'nowrap', color: werttext }}
                    >
                        {setpoint.number === undefined
                            ? NO_VALUE
                            : formatReading(setpoint.number, 'temperature', lang, setpoint.unit)}
                    </Typography>
                </Box>
            </Box>
        </EntrySurface>
    );
}
