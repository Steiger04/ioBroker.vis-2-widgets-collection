/**
 * One row of the Servicemeldungen: the symbol of its Meldung, its text and „Gerät · seit“ (spec stage 3
 * „Servicemeldungen (Typ)“; ADR-0124 with its Nachtrag 2026-11-29).
 *
 * @module HeatingServiceMessagesCollectionWidget/ServiceMessageRow
 * @remarks
 * The symbol is a round surface in the tone of the Meldung — a Störung filled, a Hinweis tinted, the
 * family's tone module — with the warning triangle in its text colour, as the Hinweiszeile marks a
 * Meldung. The text stays in the Werttext, the „Gerät · seit“ line in the Neutralstufe's label colour;
 * both end with an ellipsis where they do not fit. No Statuspunkt, no state border, no warning colour.
 * Its sizes come from the type's sizes.
 */
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { useNeutralColors, useToneColors } from '../lib/heating/neutralSurface';
import type { ServiceMessagesPartSizes } from './serviceMessagesStages';
import type { ServiceMessageRow as Row } from './serviceMessageRows';

/** Props of {@link ServiceMessageRow}. */
export interface ServiceMessageRowProps {
    /** The row. */
    row: Row;
    /** „Gerät · seit“. */
    detail: string;
    /** The list's sizes. */
    sizes: ServiceMessagesPartSizes;
}

/** A text on one line, cut with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/**
 * The row.
 *
 * @param props - See {@link ServiceMessageRowProps}.
 * @param props.row - The row.
 * @param props.detail - „Gerät · seit“.
 * @param props.sizes - The list's sizes.
 * @returns The row.
 */
export default function ServiceMessageRow({ row, detail, sizes }: ServiceMessageRowProps): ReactElement {
    const tone = useToneColors(row.level);
    const quiet = useNeutralColors();

    return (
        <Box
            data-heating-message-row=""
            data-tone={row.level}
            data-entry={row.entry}
            sx={{ display: 'flex', alignItems: 'center', gap: sizes.gapUnits, flex: 'none', height: sizes.row }}
        >
            <Box
                aria-hidden
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 'none',
                    width: sizes.symbol,
                    height: sizes.symbol,
                    borderRadius: '50%',
                    bgcolor: tone.surface,
                    color: tone.text,
                }}
            >
                <WarningAmberRounded sx={{ fontSize: sizes.sign, color: 'inherit' }} />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                <Box
                    component="span"
                    data-heating-message-text=""
                    sx={{ ...ONE_LINE, fontSize: sizes.text, fontWeight: 600 }}
                >
                    {row.text}
                </Box>
                <Box
                    component="span"
                    data-heating-message-detail=""
                    sx={{ ...ONE_LINE, fontSize: sizes.detail, color: quiet.label }}
                >
                    {detail}
                </Box>
            </Box>
        </Box>
    );
}
