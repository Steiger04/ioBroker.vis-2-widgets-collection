/**
 * The open symbol of a list's tile: beside the name while a tap opens the rest (ADR-0122 Nachtrag „the lists at little
 * room“). It goes with the name.
 *
 * @module widgets/families/datetime/shared/OpenSign
 */
import OpenInFull from '@mui/icons-material/OpenInFull';
import type { ReactElement } from 'react';

import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { TILE_OPEN } from './listPlan';

/** Props of {@link OpenSign}. */
export interface OpenSignProps {
    /** The size of the name it stands beside, in px. */
    readonly font: number;
}

/**
 * The open symbol, in the size of the name it stands beside.
 *
 * @param props - See {@link OpenSignProps}.
 * @param props.font - The size of the name.
 * @returns The symbol.
 */
export default function OpenSign({ font }: OpenSignProps): ReactElement {
    const { label } = useNeutralColors();
    return (
        <OpenInFull
            data-datetime-open=""
            sx={{
                flex: 'none',
                width: TILE_OPEN.size * font,
                height: TILE_OPEN.size * font,
                ml: `${TILE_OPEN.gap * font}px`,
                color: label,
            }}
        />
    );
}
