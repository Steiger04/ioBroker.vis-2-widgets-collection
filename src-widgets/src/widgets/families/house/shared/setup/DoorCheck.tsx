/**
 * The word of the user that what a lock reports is right.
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
import { followsFromObject, isOtherwiseMapped } from '../deviceRecognition';

/** Props of {@link DoorCheck}. */
export interface DoorCheckProps {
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
 * @param props.mapping - The Wertezuordnung.
 * @param props.checked - Whether the user has checked it.
 * @param props.common - The `common` of the data point.
 * @param props.onChange - Takes whether the user has.
 * @returns The check.
 */
export default function DoorCheck({ mapping, checked, common, onChange }: DoorCheckProps): ReactElement {
    if (followsFromObject('lock', mapping, common)) {
        return <InfoBox text={translate('house_setup_lock_check')} />;
    }
    return (
        <Box>
            {!checked && (
                <InfoBox
                    tone="warning"
                    text={[
                        translate(
                            isOtherwiseMapped('lock', mapping, common)
                                ? 'house_setup_lock_differs'
                                : 'house_setup_lock_unnamed',
                        ),
                        translate('house_setup_lock_until_checked'),
                    ].join(' ')}
                />
            )}
            <SwitchList>
                <SwitchRow
                    label={translate('house_setup_lock_checked')}
                    checked={checked === true}
                    onChange={on => onChange(on || undefined)}
                />
            </SwitchList>
        </Box>
    );
}
