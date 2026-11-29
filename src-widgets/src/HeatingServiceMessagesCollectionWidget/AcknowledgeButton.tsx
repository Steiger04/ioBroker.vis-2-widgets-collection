/**
 * „Quittieren“ of a row and „Alle quittieren“ of the footer (stage-3 spec „Servicemeldungen (Typ)“;
 * ADR-0124: the Bedienakzent marks what the user operates).
 *
 * @module HeatingServiceMessagesCollectionWidget/AcknowledgeButton
 * @remarks
 * A compact button on the tinted surface of the Bedienakzent, as Boost und Urlaub draw theirs; it
 * acts at once, without asking back (Protokoll Q7). Its sizes come from the type's sizes.
 */
import { ButtonBase } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from '../lib/heating/motion';
import { useAccentColors } from '../lib/heating/neutralSurface';
import type { ServiceMessagesPartSizes } from './serviceMessagesStages';

/** Props of {@link AcknowledgeButton}. */
export interface AcknowledgeButtonProps {
    /** One row's Servicemeldung, or all open ones. */
    kind: 'row' | 'all';
    /** Its text. */
    label: string;
    /** Acknowledges. */
    onClick: () => void;
    /** The list's sizes. */
    sizes: ServiceMessagesPartSizes;
}

/**
 * The button.
 *
 * @param props - See {@link AcknowledgeButtonProps}.
 * @param props.kind - One row or all.
 * @param props.label - Its text.
 * @param props.onClick - Acknowledges.
 * @param props.sizes - The list's sizes.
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
