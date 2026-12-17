/**
 * The buttons of the widget „Haustür“: the next step of the farewell, and „Rückgängig“ beside it.
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/FarewellButtons
 * @remarks
 * Guard rail „the front door never opens unintentionally“. One button leads through the farewell, so it stands for
 * something else after every step: first the lamps, then the lock, then — where the device list allows it — unlocking.
 * A tap that was meant for one step never does the next, whenever the devices report ({@link useStrayTaps}); nor does
 * one that was meant for „Rückgängig“, which comes and goes beside it. Unlocking steps back in its looks, and asks.
 */
import Undo from '@mui/icons-material/Undo';
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import ActionButton from '@/widgets/families/house/shared/ActionButton';
import KeepsFocus from '@/widgets/families/house/shared/KeepsFocus';
import { useStrayTaps } from '@/widgets/families/house/shared/useStrayTaps';

import type { FarewellStep } from './farewell';
import type { HouseFrontDoorPartSizes, HouseFrontDoorPlan } from './frontDoorPlan';

/** The sizes of both buttons. */
const sizesOf = ({ action, actionRadius, actionPadUnits, actionText }: HouseFrontDoorPartSizes) =>
    ({ height: action, radius: actionRadius, padUnits: actionPadUnits, font: actionText }) as const;

/** „Rückgängig“: the lamps come on again. It takes no tap at first, as it appears where one may just come. */
function UndoButton({
    undo,
    parts,
    shows,
}: {
    undo: () => void;
    parts: HouseFrontDoorPartSizes;
    shows: HouseFrontDoorPlan['undo'];
}): ReactElement {
    const strayTaps = useStrayTaps('undo', { fromStart: true });
    const sizes = sizesOf(parts);
    return (
        <Box
            {...strayTaps}
            sx={{ display: 'flex' }}
        >
            <ActionButton
                data-house-undo=""
                label={translate('house_rueckgaengig')}
                icon={shows === 'icon' ? <Undo sx={{ fontSize: parts.actionIcon }} /> : undefined}
                quiet
                onPress={undo}
                sizes={shows === 'icon' ? { ...sizes, padUnits: 0 } : sizes}
                sx={{ minWidth: parts.action }}
            />
        </Box>
    );
}

/** Props of {@link FarewellButtons}. */
export interface FarewellButtonsProps {
    /** What is read aloud of both together. */
    readonly name: string;
    readonly step: FarewellStep;
    /** Takes the last step back, where that is possible. */
    readonly undo: (() => void) | undefined;
    readonly parts: HouseFrontDoorPartSizes;
    /** Whether „Rückgängig“ has room for its word. */
    readonly undoShows: HouseFrontDoorPlan['undo'];
}

/**
 * The buttons.
 *
 * @param props - Component props, see {@link FarewellButtonsProps}.
 * @param props.name - What is read aloud of both together.
 * @param props.step - The next step.
 * @param props.undo - Takes the last one back.
 * @param props.parts - The sizes.
 * @param props.undoShows - Whether „Rückgängig“ has room for its word.
 * @returns The buttons.
 */
export default function FarewellButtons({ name, step, undo, parts, undoShows }: FarewellButtonsProps): ReactElement {
    const { kind, label, run } = step;
    const strayTaps = useStrayTaps(undo ? `${kind} beside undo` : kind);
    return (
        <Box
            data-house-farewell=""
            role="group"
            aria-label={name}
            tabIndex={-1}
            sx={{ flex: 'none', display: 'flex', gap: parts.gapUnits, '&:focus': { outline: 'none' } }}
        >
            <Box
                {...strayTaps}
                sx={{ flex: 1, minWidth: 0, display: 'flex' }}
            >
                <ActionButton
                    data-house-action={kind}
                    label={label}
                    quiet={kind === 'unlock'}
                    onPress={run}
                    sizes={sizesOf(parts)}
                    sx={{ flex: 1, minWidth: 0 }}
                />
            </Box>
            {undo ? (
                <KeepsFocus home="[data-house-farewell]">
                    <UndoButton
                        undo={undo}
                        parts={parts}
                        shows={undoShows}
                    />
                </KeepsFocus>
            ) : null}
        </Box>
    );
}
