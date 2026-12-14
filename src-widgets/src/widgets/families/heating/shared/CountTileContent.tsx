/**
 * The count tile's content of the heating family's house types (ADR-0122 Nr. 5, Nachtrag
 * „Maßstab und Anordnungswahl“ Nr. 9, Nachtrag 2026-11-28): the count as the main value and the
 * footer line, drawn at the count tile's plan (`widgets/families/heating/shared/countTile`).
 *
 * @module widgets/families/heating/shared/CountTileContent
 * @remarks
 * A house type hands over the plan its own plan computed; it carries what the tile says (`CountTileText`):
 * the count's text — „k of n“ heating zones, „k of b“ open circuits — and the footer line (a quiet
 * line or a Meldung, as the status rule's short line in the Hinweiszeile, `widgets/families/heating/shared/HintLine`).
 * `widgets/families/heating/shared/HeatingSizeStages` draws the head row above it (name, open symbol, the triangle for a
 * Meldung). No size of its own: every one is the plan's.
 */
import { Typography } from '@mui/material';

import { COUNT_TILE_DESIGN, type CountTilePlan } from './countTile';
import HintLine from './HintLine';
import type { TileContent } from './HeatingSizeStages';

/**
 * What a house type puts into its count tile.
 *
 * @param tile - The count tile's plan for the tile's area, with what the tile says.
 * @returns The tile's content: the count, the footer line where the plan shows it, the head's factor.
 */
export function countTileContent(tile: CountTilePlan): TileContent {
    const { main, line } = tile.text;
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
