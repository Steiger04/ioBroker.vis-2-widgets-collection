/**
 * The question before a door is unlocked (ADR-0147, guard rail „the front door never opens unintentionally“).
 *
 * @module widgets/families/house/shared/UnlockQuestion
 * @remarks
 * A dialog of the page, not of the widget: it finds its place however small the widget is. The focus lies on
 * „Abbrechen“. It names the locks it is about, and closes by itself once it makes no sense any more — the lock
 * reports something else, or unlocking is not allowed any longer (`houseOperator`). A row of quick taps that began on
 * the widget reaches no button in it, however long it goes on (`useStrayTaps`).
 */
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { useId, useState, type ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import type { DeviceSituation } from './houseSituation';
import { deviceName } from './operationTexts';
import { useStrayTaps } from './useStrayTaps';

/** Props of {@link UnlockQuestion}. */
export interface UnlockQuestionProps {
    /** The locks it is about; nothing is asked without any. */
    readonly locks: readonly DeviceSituation[] | undefined;
    readonly onAnswer: (yes: boolean) => void;
}

/**
 * The question.
 *
 * @param props - Component props, see {@link UnlockQuestionProps}.
 * @param props.locks - The locks it is about.
 * @param props.onAnswer - Takes the answer.
 * @returns The dialog.
 */
export default function UnlockQuestion({ locks, onAnswer }: UnlockQuestionProps): ReactElement {
    const reducedMotion = useReducedMotion();
    const id = useId();
    // What it was about stays to be read while it closes.
    const [shown, setShown] = useState(locks);
    if (locks && locks !== shown) {
        setShown(locks);
    }
    const strayTaps = useStrayTaps(locks ? 'question' : undefined);
    const cancel = (): void => onAnswer(false);
    return (
        <Dialog
            open={!!locks}
            onClose={cancel}
            transitionDuration={reducedMotion ? 0 : undefined}
            aria-labelledby={`${id}-title`}
            aria-describedby={`${id}-text`}
            data-house-question=""
            {...strayTaps}
        >
            <DialogTitle id={`${id}-title`}>
                {translate((shown?.length ?? 0) > 1 ? 'house_aufschliessen_frage_n' : 'house_aufschliessen_frage')}
            </DialogTitle>
            <DialogContent>
                <DialogContentText id={`${id}-text`}>{shown?.map(deviceName).join(', ')}</DialogContentText>
            </DialogContent>
            <DialogActions>
                <Button
                    autoFocus
                    color="inherit"
                    onClick={cancel}
                >
                    {translate('cancel')}
                </Button>
                <Button
                    variant="contained"
                    onClick={() => onAnswer(true)}
                >
                    {translate('house_aufschliessen')}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
