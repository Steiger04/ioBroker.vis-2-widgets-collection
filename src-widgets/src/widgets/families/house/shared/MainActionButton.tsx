/**
 * The one button of a widget, as it stands there: „Alles aus“ and its undo, or what is to be done in the garden.
 *
 * @module widgets/families/house/shared/MainActionButton
 * @remarks
 * It stands for something else once the lamps are out, so a tap that was meant for „Alles aus“ never brings the light
 * back ({@link useStrayTaps}), also not one of a row of quick taps.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import ActionButton, { type ActionButtonProps } from './ActionButton';
import type { MainAction } from './mainAction';
import { useStrayTaps } from './useStrayTaps';

/** Props of {@link MainActionButton}. */
export interface MainActionButtonProps extends Pick<ActionButtonProps, 'sizes' | 'sx'> {
    readonly action: MainAction;
    /** What it does, in words, where its label does not say it: read aloud after „Alles aus“. */
    readonly does?: string;
}

/**
 * The button.
 *
 * @param props - Component props, see {@link MainActionButtonProps}.
 * @param props.action - What it says and does (`mainAction`).
 * @param props.does - What „Alles aus“ does, in words.
 * @param props.sizes - Its sizes.
 * @param props.sx - Where it stands.
 * @returns The button.
 */
export default function MainActionButton({ action, does, sizes, sx }: MainActionButtonProps): ReactElement {
    const { kind, label, says, run } = action;
    const strayTaps = useStrayTaps(kind);
    return (
        <Box
            {...strayTaps}
            sx={{ flex: 'none', display: 'flex', minWidth: 0, ...sx }}
        >
            <ActionButton
                data-house-action=""
                label={label}
                says={says ?? (kind === 'off' && run && does ? `${label}: ${does}` : undefined)}
                onPress={run}
                sizes={sizes}
                sx={{ flex: 1, minWidth: 0 }}
            />
        </Box>
    );
}
