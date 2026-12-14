/**
 * „Quittieren“ of a row with a Servicemeldung and „Alle quittieren“, and the quiet „Quittiert“ of an
 * acknowledged row (stage-3 spec „Servicemeldungen (Typ)“, „Gerätestatus (Typ)“; ADR-0124: the
 * Bedienakzent marks what the user operates; Nachtrag 2026-11-29: an acknowledged row muted with
 * „Quittiert“).
 *
 * @module widgets/families/heating/shared/AcknowledgeButton
 * @remarks
 * A compact button on the tinted surface of the Bedienakzent, as Boost und Urlaub draw theirs; it
 * acts at once, without asking back, since the row stays, muted to „Quittiert“.
 * {@link RowAcknowledge} is what a row with a Servicemeldung ends in: the button while it is open,
 * „Quittiert“ in the Neutralstufe's label colour once the central unit reports it acknowledged.
 * Their sizes come from the type's sizes; the parts read nothing and write nothing themselves.
 */
import { Box, ButtonBase } from '@mui/material';
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';

import type { ServiceMessageStatus } from './centralServiceMessages';

/** The sizes of the button and of „Quittiert“, scaled by the type. */
export interface AcknowledgeButtonSizes {
    /** The button's height. */
    readonly action: number;
    /** Its font, and the font of „Quittiert“. */
    readonly actionFont: number;
    /** Its side padding, in spacing units. */
    readonly actionPadUnits: number;
}

/** Props of {@link AcknowledgeButton}. */
export interface AcknowledgeButtonProps {
    /** One row's Servicemeldung, or all open ones. */
    kind: 'row' | 'all';
    /** Its text. */
    label: string;
    /** Acknowledges. */
    onClick: () => void;
    /** The type's sizes. */
    sizes: AcknowledgeButtonSizes;
}

/**
 * The button.
 *
 * @param props - See {@link AcknowledgeButtonProps}.
 * @param props.kind - One row or all.
 * @param props.label - Its text.
 * @param props.onClick - Acknowledges.
 * @param props.sizes - The type's sizes.
 * @returns The button.
 */
export default function AcknowledgeButton({ kind, label, onClick, sizes }: AcknowledgeButtonProps): ReactElement {
    const accent = useAccentColors();
    const reducedMotion = useReducedMotion();
    return (
        <ButtonBase
            {...(kind === 'row' ? { 'data-heating-acknowledge': '' } : { 'data-heating-acknowledge-all': '' })}
            disableRipple={reducedMotion}
            onClick={onClick}
            sx={{
                flex: 'none',
                height: sizes.action,
                px: sizes.actionPadUnits,
                borderRadius: `${sizes.action / 2}px`,
                bgcolor: accent.surface,
                color: accent.text,
                fontSize: sizes.actionFont,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                '&:hover': { bgcolor: accent.hover },
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            {label}
        </ButtonBase>
    );
}

/** Props of {@link RowAcknowledge}. */
export interface RowAcknowledgeProps {
    /** The state of the row's Servicemeldung; none for a row without one. */
    status: ServiceMessageStatus | undefined;
    /** Acknowledges the row's Servicemeldung; without it an open one shows no button. */
    onAcknowledge?: () => void;
    /** The type's sizes. */
    sizes: AcknowledgeButtonSizes;
}

/**
 * The end of a row with a Servicemeldung: „Quittieren“ while open, „Quittiert“ once acknowledged.
 *
 * @param props - See {@link RowAcknowledgeProps}.
 * @param props.status - The state of the row's Servicemeldung.
 * @param props.onAcknowledge - Acknowledges it.
 * @param props.sizes - The type's sizes.
 * @returns The button, the quiet text, or nothing.
 */
export function RowAcknowledge({ status, onAcknowledge, sizes }: RowAcknowledgeProps): ReactElement | null {
    const quiet = useNeutralColors();
    if (status === 'offen' && onAcknowledge) {
        return (
            <AcknowledgeButton
                kind="row"
                label={translate('heating_quittieren')}
                onClick={onAcknowledge}
                sizes={sizes}
            />
        );
    }
    if (status === 'quittiert') {
        return (
            <Box
                component="span"
                data-heating-acknowledged=""
                sx={{ flex: 'none', fontSize: sizes.actionFont, color: quiet.label, whiteSpace: 'nowrap' }}
            >
                {translate('heating_quittiert')}
            </Box>
        );
    }
    return null;
}
