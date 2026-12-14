/**
 * Whether the stage drawn in the widget shows the Stellmeldung in a line (ADR-0143 no. 4): only where no line of the
 * stage carries it does the name of the tap surface carry it (spec „Wenn etwas fehlt“), so it is never read twice.
 *
 * @module widgets/families/datetime/shared/meldungLine
 * @remarks
 * The tap surface is the size stages' and has one description for every stage; the stage the widget draws tells it
 * after drawing whether one of its lines shows the Stellmeldung. The Mini-Dialog, which draws a stage once more,
 * tells nothing.
 */
import { useContext, useEffect, useState, type ReactElement } from 'react';

import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';

/** What a type learns from its stage: whether a line shows the Stellmeldung, and how the stage tells it. */
export interface MeldungLine {
    /** A line of the stage drawn in the widget shows the Stellmeldung; before the first drawing: yes. */
    readonly shown: boolean;
    /** Drawn with the stage: tells whether a line of it shows the Stellmeldung. */
    readonly tell: (shows: boolean) => ReactElement;
}

/**
 * Tells after drawing whether the stage drawn in the widget shows the Stellmeldung in a line.
 *
 * @param props - Component props.
 * @param props.shows - Whether a line of the stage shows it.
 * @param props.onChange - Takes it.
 * @returns Nothing.
 */
function TellMeldungLine({ shows, onChange }: { shows: boolean; onChange: (shows: boolean) => void }): null {
    const inDialog = useContext(InMiniDialogContext);
    useEffect(() => {
        if (!inDialog) {
            onChange(shows);
        }
    }, [shows, inDialog, onChange]);
    return null;
}

/**
 * Whether the stage drawn in the widget shows the Stellmeldung in a line.
 *
 * @returns What the type learns, and how its stage tells it.
 */
export function useMeldungLine(): MeldungLine {
    const [shown, setShown] = useState(true);
    return {
        shown,
        tell: shows => (
            <TellMeldungLine
                shows={shows}
                onChange={setShown}
            />
        ),
    };
}
