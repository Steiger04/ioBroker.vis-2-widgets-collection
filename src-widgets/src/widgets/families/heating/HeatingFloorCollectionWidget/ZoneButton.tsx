/**
 * One zone of the Fußbodenheizung as a button (spec „Fußbodenheizung (Typ)“ → Voll).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/ZoneButton
 * @remarks
 * Name, actual temperature („–“ while bound and not reported, nothing while unbound) and the
 * triangle when the zone has a Meldung. Pressing it selects the zone — pure view state, nothing is
 * written. The buttons wrap and are not aligned under their circuits (ADR-0121 Nachtrag 2026-11-28);
 * each is as wide as the plan says (`zoneWidth`), a longer name ends with an ellipsis. An unreachable
 * zone draws its name and actual temperature in the family's Abblendung (`DIMMED_OPACITY`); the
 * triangle that reports it and the button's frame stay, the button stays operable.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): the selected button in the Bedienakzent (border and tint,
 * `aria-pressed`) — a first-level part too, the accent tint mixed over that level, not against the
 * paper (`stackedTint`), so it never reads darker than the resting buttons beside it; the others stand as the Erhöhte Fläche of the first level with its Haarlinie, the
 * level's hover under the pointer, their values as Werttext stepped against that level (ADR-0124
 * Nachtrag 2026-11-29 design review); the triangle in the Meldung's tone. No Collection surface: its
 * corners follow the rule of the pills.
 */
import { ButtonBase, Typography, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { readingText } from '@/widgets/families/heating/shared/readingFormat';
import WarningTriangle from '@/widgets/families/shared/WarningTriangle';
import { useWerttext } from '@/widgets/families/shared/neutralSurface';
import { messageSignColor, stackedTint } from '@/widgets/families/heating/shared/tones';
import { accentColors } from '@/widgets/families/shared/accentColors';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import type { HouseEntry } from '@/widgets/families/heating/shared/houseEntries';
import { dimmedSx } from '@/widgets/families/heating/shared/zoneStatus';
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
    // The selected button's edge lies on the card; its tint and text on the first level it stands as.
    const line = accentColors(theme).line;
    const accent = accentColors(theme, 'first');
    const quiet = neutralColors(theme);
    const { first } = quiet.raised;
    // A resting button stands as the Erhöhte Fläche: its Werttexte are stepped against that level.
    const werttext = useWerttext('first');
    const ink = selected ? accent.text : werttext;
    const reducedMotion = useReducedMotion();
    const { design } = sizes;
    const actual = readingText(zone.zone.meaning('ist'), 'temperature', lang);
    const message = zone.status.hint?.message;
    // An unreachable zone fades its name and value (the Abblendung), nothing that reports or operates.
    const fade = dimmedSx(zone.status.unreachable, reducedMotion);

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
                borderRadius: `${design.zoneRadius}px`,
                ...(selected
                    ? { borderColor: line, bgcolor: stackedTint(first.surface, accent.surface) }
                    : {
                          borderColor: quiet.hairline,
                          bgcolor: first.surface,
                          // The translucent Haarlinie lies over the card beneath, not over the button's own surface.
                          backgroundClip: 'padding-box',
                      }),
                transition: reducedMotion ? 'none' : undefined,
                '&:hover': { bgcolor: selected ? stackedTint(first.surface, accent.hover) : first.hover },
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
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
                    color: ink,
                    ...fade,
                }}
            >
                {zone.name}
            </Typography>
            {actual !== undefined ? (
                <Typography
                    component="span"
                    data-heating-zone-actual=""
                    sx={{ flex: 'none', fontSize: design.zoneActual, whiteSpace: 'nowrap', color: ink, ...fade }}
                >
                    {actual}
                </Typography>
            ) : null}
            {message ? (
                <WarningTriangle
                    width={design.zoneSign}
                    height={design.zoneSignHeight}
                    color={messageSignColor(theme, message, 'first')}
                    data-heating-zone-sign=""
                />
            ) : null}
        </ButtonBase>
    );
}
