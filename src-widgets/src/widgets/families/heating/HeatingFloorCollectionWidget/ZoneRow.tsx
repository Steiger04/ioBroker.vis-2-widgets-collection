/**
 * One zone of the Fußbodenheizung in Einfach as a row (spec „Fußbodenheizung (Typ)“ → Einfach).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/ZoneRow
 * @remarks
 * Name (with the triangle when the zone has a Meldung), a horizontal bar of the valve mean of its
 * circuits and the mean in % — „–“ while none of them has reported or none is bound, over an empty
 * bar. No ±: the row is narrow, the entry dialog carries the operation. A tap on the row, or Enter
 * and Space on it, opens the zone's Raumthermostat-Inhalt in the entry dialog
 * (`widgets/families/heating/shared/EntrySurface`, ADR-0122 Nr. 10); nothing is written. An unreachable zone draws name,
 * bar and value in the family's Abblendung (`DIMMED_OPACITY`); the triangle that reports it stays, the
 * row stays operable.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): the bar's fill in the Werttext of its track, as the circuit
 * bars (a valve mean is a value, not a Tönung — Nachtrag 2026-11-29 „the warm tone leaves the
 * family“), its track the Erhöhte Fläche of the first level without a line (Nachtrag 2026-11-29
 * design review), name and value as Werttext, the triangle in the Meldung's tone. No Collection surface: its corners follow the rule of the pills.
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import EntrySurface from '@/widgets/families/heating/shared/EntrySurface';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { formatReading, NO_VALUE } from '@/widgets/families/heating/shared/readingFormat';
import { messageSignColor } from '@/widgets/families/heating/shared/tones';
import WarningTriangle from '@/widgets/families/shared/WarningTriangle';
import { useWerttext } from '@/widgets/families/shared/neutralSurface';
import { MIN_GRAPHIC_CONTRAST } from '@/widgets/families/shared/colorStepping';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import type { HouseEntry } from '@/widgets/families/heating/shared/houseEntries';
import { dimmedSx } from '@/widgets/families/heating/shared/zoneStatus';
import type { FloorHeatingSizes } from './floorHeatingStages';

/** Props of {@link ZoneRow}. */
export interface ZoneRowProps {
    readonly zone: HouseEntry;
    /** The host language. */
    readonly lang: string;
    /** The sizes of the layout, from the plan. */
    readonly sizes: FloorHeatingSizes;
    /** Whether the zone's entry dialog is open. */
    readonly open: boolean;
    /** Opens the zone's entry dialog; the row is where the focus returns on closing. */
    readonly onOpen: (opener: HTMLElement) => void;
}

/**
 * One zone's row.
 *
 * @param props - Component props, see {@link ZoneRowProps}.
 * @param props.zone - The zone.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes of the layout.
 * @param props.open - Whether the zone's entry dialog is open.
 * @param props.onOpen - Opens the zone's entry dialog.
 * @returns The row.
 */
export default function ZoneRow({ zone, lang, sizes, open, onOpen }: ZoneRowProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    // The fill lies on the track, the first level of the Erhöhte Fläche, and stands on it as a graphic.
    const fillColor = useWerttext('first', MIN_GRAPHIC_CONTRAST);
    const reducedMotion = useReducedMotion();
    const { design } = sizes;
    const mean = zone.zone.valveMean;
    const reported = typeof mean === 'number';
    const message = zone.status.hint?.message;
    // An unreachable zone fades its name, bar and value (the Abblendung), not the triangle.
    const fade = dimmedSx(zone.status.unreachable, reducedMotion);

    return (
        <EntrySurface
            name={zone.name}
            open={open}
            onOpen={onOpen}
            data-heating-zone-row={zone.entry}
            data-heating-dimmed={zone.status.unreachable ? '' : undefined}
            sx={{
                flex: 'none',
                height: design.rowHeight,
                boxSizing: 'border-box',
                display: 'flex',
                alignItems: 'center',
                gap: design.rowGapUnits,
                px: design.rowPadUnits,
                borderRadius: `${design.rowRadius}px`,
                minWidth: 0,
            }}
        >
            <Box
                sx={{
                    flex: 'none',
                    width: sizes.rowNameWidth,
                    display: 'flex',
                    alignItems: 'center',
                    gap: design.zoneInnerGapUnits,
                    minWidth: 0,
                }}
            >
                <Typography
                    component="span"
                    data-heating-zone-row-name=""
                    noWrap
                    sx={{ flex: '0 1 auto', minWidth: 0, fontSize: design.rowName, ...fade }}
                >
                    {zone.name}
                </Typography>
                {message ? (
                    <WarningTriangle
                        width={design.rowSign}
                        height={design.rowSignHeight}
                        color={messageSignColor(theme, message)}
                        data-heating-zone-row-sign=""
                    />
                ) : null}
            </Box>
            <Box
                data-heating-zone-row-track=""
                sx={{
                    position: 'relative',
                    flex: 1,
                    minWidth: 0,
                    height: design.rowTrack,
                    borderRadius: 999,
                    overflow: 'hidden',
                    bgcolor: quiet.raised.first.surface,
                    boxSizing: 'border-box',
                    ...fade,
                }}
            >
                <Box
                    // Inline style, not sx: the fill is continuous and emotion would mint a class per value
                    style={{ width: `${reported ? Math.min(100, Math.max(0, mean)) : 0}%` }}
                    sx={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        bgcolor: fillColor,
                        transition: reducedMotion ? 'none' : 'width 0.3s',
                    }}
                />
            </Box>
            <Typography
                component="span"
                data-heating-zone-row-value=""
                sx={{
                    flex: 'none',
                    width: sizes.rowValueWidth,
                    textAlign: 'right',
                    fontSize: design.rowValue,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    ...fade,
                }}
            >
                {reported ? formatReading(mean, 'percent', lang) : NO_VALUE}
            </Typography>
        </EntrySurface>
    );
}
