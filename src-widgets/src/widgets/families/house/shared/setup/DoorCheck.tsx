/**
 * The word of the user that what a lock reports, or is told, is right.
 *
 * @module widgets/families/house/shared/setup/DoorCheck
 * @remarks
 * A lock is more than a wrong picture: with its values swapped „Abschließen“ would unlock it, and nothing at runtime can
 * tell. Where the data point itself names the Wertezuordnung, the window asks to check it at the door; where it names
 * none or another one, the lock is not operated before the user has checked it and says so here (`deviceCommands`).
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { InfoBox, SwitchList, SwitchRow } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import type { LockDevice } from '../deviceList';
import { objectSays, type LockPointUse } from '../deviceRecognition';

/** What is said of the data point that reports the lock, and of the one that takes its commands (literal keys). */
const TEXTS = {
    report: {
        nothing: 'house_setup_lock_unnamed',
        other: 'house_setup_lock_differs',
        checked: 'house_setup_lock_checked',
    },
    command: {
        nothing: 'house_setup_lock_command_check',
        other: 'house_setup_lock_command_check',
        checked: 'house_setup_lock_command_checked',
    },
} as const;

/** Props of {@link DoorCheck}. */
export interface DoorCheckProps {
    /** What the data point is for. */
    readonly use: LockPointUse;
    /** The Wertezuordnung as it stands in the working copy. */
    readonly mapping: NonNullable<LockDevice['mapping']>;
    readonly checked: LockDevice['checked'];
    /** The `common` of the data point. */
    readonly common: ioBroker.StateCommon;
    /** Takes whether the user has checked it. */
    readonly onChange: (checked: true | undefined) => void;
}

/**
 * The check.
 *
 * @param props - Component props, see {@link DoorCheckProps}.
 * @param props.use - What the data point is for.
 * @param props.mapping - The Wertezuordnung.
 * @param props.checked - Whether the user has checked it.
 * @param props.common - The `common` of the data point.
 * @param props.onChange - Takes whether the user has.
 * @returns The check; nothing for commands the data point names itself.
 */
export default function DoorCheck({ use, mapping, checked, common, onChange }: DoorCheckProps): ReactElement | null {
    const says = objectSays(use, mapping, common);
    if (says === 'same') {
        return use === 'report' ? <InfoBox text={translate('house_setup_lock_check')} /> : null;
    }
    return (
        <Box>
            {!checked && (
                <InfoBox
                    tone="warning"
                    text={[translate(TEXTS[use][says]), translate('house_setup_lock_until_checked')].join(' ')}
                />
            )}
            <SwitchList>
                <SwitchRow
                    label={translate(TEXTS[use].checked)}
                    checked={checked === true}
                    onChange={on => onChange(on || undefined)}
                />
            </SwitchList>
        </Box>
    );
}
