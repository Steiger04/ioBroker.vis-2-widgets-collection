/**
 * One row of the Servicemeldungen: the symbol of its Meldung, its text and „Gerät · seit“ (spec stage 3
 * „Servicemeldungen (Typ)“; ADR-0124 with its Nachtrag 2026-11-29).
 *
 * @module HeatingServiceMessagesCollectionWidget/ServiceMessageRow
 * @remarks
 * With the Homematic-Zusatz a row with an open Servicemeldung ends in „Quittieren“ — a button in the
 * Bedienakzent, without asking back —, one with an acknowledged one in „Quittiert“: the row stays in
 * its place, its symbol and texts muted at the family's one strength (`DIMMED_OPACITY`), until the
 * central unit no longer reports it (ADR-0124 Nachtrag 2026-11-29 colour rule).
 *
 * The symbol is a round surface in the tone of the Meldung — a Störung filled, a Hinweis tinted, the
 * family's tone module — with the warning triangle in its text colour, as the Hinweiszeile marks a
 * Meldung. The text stays in the Werttext, the „Gerät · seit“ line in the Neutralstufe's label colour;
 * both end with an ellipsis where they do not fit. No Statuspunkt, no state border, no warning colour.
 * Its sizes come from the type's sizes.
 *
 * A row of a listed device is a tap surface (`lib/heating/EntrySurface`, ADR-0122 Nr. 10): a tap, or
 * Enter and Space, opens the Gerätestatus of its entry; „Quittieren“ and „Quittiert“ stand raised above
 * it, so tapping them opens nothing. A row of a foreign device has no surface and opens nothing.
 */
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Box } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import EntrySurface, { Raised } from '../lib/heating/EntrySurface';

import { useReducedMotion } from '../lib/heating/motion';
import { useNeutralColors, useToneColors } from '../lib/heating/neutralSurface';
import { dimmedSx } from '../lib/heating/zoneStatus';
import { translate } from '../lib/translate';
import AcknowledgeButton from './AcknowledgeButton';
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
    /** Acknowledges the row's Servicemeldung; given while it is open. */
    onAcknowledge?: () => void;
    /** Whether the entry dialog of the row's device is open. */
    open?: boolean;
    /** Opens the entry dialog of the row's device; none for a foreign device (no tap surface). */
    onOpen?: (opener: HTMLElement) => void;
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
 * @param props.onAcknowledge - Acknowledges its open Servicemeldung.
 * @param props.open - Whether its device's entry dialog is open.
 * @param props.onOpen - Opens its device's entry dialog.
 * @returns The row.
 */
export default function ServiceMessageRow({
    row,
    detail,
    sizes,
    onAcknowledge,
    open = false,
    onOpen,
}: ServiceMessageRowProps): ReactElement {
    const tone = useToneColors(row.level);
    const quiet = useNeutralColors();
    const reducedMotion = useReducedMotion();
    const acknowledged = row.serviceMessage?.status === 'quittiert';
    const muted = dimmedSx(acknowledged, reducedMotion);

    // „Quittieren“ / „Quittiert“ stand raised above the row's tap surface: a tap on them opens nothing.
    let action: ReactNode = null;
    if (onAcknowledge && row.serviceMessage?.status === 'offen') {
        action = (
            <AcknowledgeButton
                kind="row"
                label={translate('heating_quittieren')}
                onClick={onAcknowledge}
                sizes={sizes}
            />
        );
    } else if (acknowledged) {
        action = (
            <Box
                component="span"
                data-heating-acknowledged=""
                sx={{ flex: 'none', fontSize: sizes.actionFont, color: quiet.label, whiteSpace: 'nowrap' }}
            >
                {translate('heating_quittiert')}
            </Box>
        );
    }
    const rowData = {
        'data-heating-message-row': '',
        'data-tone': row.level,
        'data-entry': row.entry,
        'data-acknowledged': acknowledged ? '' : undefined,
    };
    const rowSx = { display: 'flex', alignItems: 'center', gap: sizes.gapUnits, flex: 'none', height: sizes.row };
    const frame = (children: ReactNode): ReactElement =>
        onOpen ? (
            <EntrySurface
                {...rowData}
                name={[row.device, row.text].join(' · ')}
                open={open}
                onOpen={onOpen}
                sx={rowSx}
            >
                {children}
            </EntrySurface>
        ) : (
            <Box
                {...rowData}
                sx={rowSx}
            >
                {children}
            </Box>
        );

    return frame(
        <>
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
                    ...muted,
                }}
            >
                <WarningAmberRounded sx={{ fontSize: sizes.sign, color: 'inherit' }} />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, ...muted }}>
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
            <Raised>{action}</Raised>
        </>,
    );
}
