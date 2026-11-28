/**
 * One zone of the Fußbodenheizung as a button (spec „Fußbodenheizung (Typ)“ → Voll).
 *
 * @module HeatingFloorCollectionWidget/ZoneButton
 * @remarks
 * Name, actual temperature („–“ while bound and not reported, nothing while unbound) and the
 * triangle when the zone has a Meldung. Pressing it selects the zone — pure view state, nothing is
 * written. The buttons wrap and are not aligned under their circuits (ADR-0121 Nachtrag 2026-11-28);
 * each is as wide as the plan says (`zoneWidth`), a longer name ends with an ellipsis. An unreachable
 * zone draws its name and actual temperature in the family's Abblendung (`DIMMED_OPACITY`); the
 * triangle that reports it and the button's frame stay, the button stays operable.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): the selected button in the Bedienakzent (border and tint,
 * `aria-pressed`), the others with a Neutralstufe border and the values as Werttext; the triangle
 * in the Meldung's tone. No Collection surface: its corners follow the rule of the pills.
 */
import { ButtonBase, Typography, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from '../lib/heating/motion';
import { readingText } from '../lib/heating/readingFormat';
import MessageSign, { messageSignColor } from '../lib/heating/MessageSign';
import { accentColors, neutralColors } from '../lib/heating/tones';
import type { HouseEntry } from '../lib/heating/houseEntries';
import { DIMMED_OPACITY } from '../lib/heating/zoneStatus';
import type { FloorHeatingSizes } from './floorHeatingStages';

/** Props of {@link ZoneButton}. */
export interface ZoneButtonProps {
    readonly zone: HouseEntry;
    readonly selected: boolean;
    readonly onSelect: () => void;
    /** The host language. */
    readonly lang: string;
    /** The sizes of the layout, from the plan. */
    readonly sizes: FloorHeatingSizes;
}

/**
 * One zone's button.
 *
 * @param props - Component props, see {@link ZoneButtonProps}.
 * @param props.zone - The zone.
 * @param props.selected - Whether it is the selected zone.
 * @param props.onSelect - Selects it.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes of the layout.
 * @returns The button.
 */
export default function ZoneButton({ zone, selected, onSelect, lang, sizes }: ZoneButtonProps): ReactElement {
    const theme = useTheme();
    const accent = accentColors(theme);
    const quiet = neutralColors(theme);
    const reducedMotion = useReducedMotion();
    const { design } = sizes;
    const actual = readingText(zone.zone.meaning('ist'), 'temperature', lang);
    const message = zone.status.hint?.message;
    // An unreachable zone fades its name and value (the Abblendung), nothing that reports or operates.
    const fade = {
        opacity: zone.status.unreachable ? DIMMED_OPACITY : 1,
        transition: reducedMotion ? 'none' : 'opacity 0.3s',
    };

    return (
        <ButtonBase
            data-heating-zone={zone.entry}
            data-heating-dimmed={zone.status.unreachable ? '' : undefined}
            aria-pressed={selected}
            disableRipple={reducedMotion}
            onClick={onSelect}
            sx={{
                flex: 'none',
                width: sizes.zoneWidth,
                height: design.zoneHeight,
                justifyContent: 'flex-start',
                boxSizing: 'border-box',
                display: 'inline-flex',
                alignItems: 'center',
                gap: design.zoneInnerGapUnits,
                px: design.zonePadUnits,
                border: 1,
                borderStyle: 'solid',
                borderColor: selected ? accent.line : quiet.line,
                borderRadius: `${design.zoneRadius}px`,
                ...(selected ? { bgcolor: accent.surface, color: accent.text } : { color: 'inherit' }),
                transition: reducedMotion ? 'none' : undefined,
                '&:hover': { bgcolor: selected ? accent.hover : quiet.hover },
            }}
        >
            <Typography
                component="span"
                data-heating-zone-name=""
                noWrap
                sx={{
                    flex: '0 1 auto',
                    minWidth: 0,
                    fontSize: design.zoneName,
                    fontWeight: 600,
                    color: 'inherit',
                    ...fade,
                }}
            >
                {zone.name}
            </Typography>
            {actual !== undefined ? (
                <Typography
                    component="span"
                    data-heating-zone-actual=""
                    sx={{ flex: 'none', fontSize: design.zoneActual, whiteSpace: 'nowrap', color: 'inherit', ...fade }}
                >
                    {actual}
                </Typography>
            ) : null}
            {message ? (
                <MessageSign
                    width={design.zoneSign}
                    height={design.zoneSignHeight}
                    color={messageSignColor(theme, message)}
                    data-heating-zone-sign=""
                />
            ) : null}
        </ButtonBase>
    );
}
