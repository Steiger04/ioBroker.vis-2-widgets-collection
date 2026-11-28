/**
 * The count tile's content of the heating family's house types (ADR-0122 Nr. 5, Nachtrag
 * „Maßstab und Anordnungswahl“ Nr. 9, Nachtrag 2026-11-28): the count as the main value and the
 * footer line, drawn at the count tile's plan (`lib/heating/countTile`).
 *
 * @module lib/heating/CountTileContent
 * @remarks
 * A house type hands over the plan its own plan computed, the count's text — „k of n“ heating
 * zones, „k of b“ open circuits — and what the footer line says (a quiet line or a Meldung, as the
 * status rule's short line in the Hinweiszeile, `lib/heating/HintLine`). The size-stage module draws the hull around it
 * (name, open symbol, the triangle for a Meldung). No size of its own: every one is the plan's.
 */
import { Typography } from '@mui/material';

import { COUNT_TILE_DESIGN, type CountTilePlan } from './countTile';
import HintLine from './HintLine';
import type { TileContent } from './SizeStages';
import type { ZoneHint } from './zoneStatus';

/**
 * What a house type puts into its count tile.
 *
 * @param tile - The count tile's plan for the tile's area.
 * @param main - The count's text.
 * @param line - What the footer line says.
 * @returns The tile's content: the count, the footer line where the plan shows it, the head's factor.
 */
export function countTileContent(tile: CountTilePlan, main: string, line: ZoneHint): TileContent {
    return {
        main: (
            <Typography
                component="span"
                data-heating-tile-count=""
                noWrap
                sx={{
                    fontSize: tile.mainFont,
                    fontWeight: 500,
                    lineHeight: COUNT_TILE_DESIGN.mainLine,
                }}
            >
                {main}
            </Typography>
        ),
        line: tile.footer ? (
            <HintLine
                hint={line}
                sizes={tile.footer}
                align="start"
            />
        ) : undefined,
        headScale: tile.headScale,
    };
}
