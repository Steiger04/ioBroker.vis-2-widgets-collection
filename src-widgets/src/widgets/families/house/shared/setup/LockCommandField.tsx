/**
 * The data point a lock takes its commands at, when that is not the one that reports it, and what its values do.
 *
 * @module widgets/families/house/shared/setup/LockCommandField
 * @remarks
 * Optional: most locks are told where they report. What such a data point can do beyond locking and unlocking — above
 * all opening the latch — is not offered, as the widgets never write it (`deviceCommands`).
 */
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import isOidReadOnly from '@/core/state/isOidReadOnly';
import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import type { LockDevice } from '../deviceList';
import { mappingShapeFor, opensLatch } from '../deviceRecognition';
import DataPointField from './DataPointField';
import DoorCheck from './DoorCheck';
import { toldAt, withCommandMapping } from './houseDraft';
import { useCommon } from './useCommon';

/** What a value does to the door, above its values. */
const COMMANDS = { locked: 'house_tipp_abschliessen', unlocked: 'house_aufschliessen' } as const;

/** Props of {@link LockCommandField}. */
export interface LockCommandFieldProps {
    readonly lock: LockDevice;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    /** Changes the lock in the working copy. */
    readonly onChange: (next: (current: LockDevice) => LockDevice) => void;
}

/**
 * The field.
 *
 * @param props - Component props, see {@link LockCommandFieldProps}.
 * @param props.lock - The lock.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.onChange - Changes the lock.
 * @returns The field.
 */
export default function LockCommandField({ lock, connection, theme, onChange }: LockCommandFieldProps): ReactElement {
    const { command } = lock;
    const common = useCommon(connection, command?.oid ?? '');
    const values = (common && valueListOf(common)) || [];
    const offered = values.filter(([value]) => !opensLatch(common ?? undefined, value));
    const warning =
        common === null
            ? translate('house_setup_object_missing')
            : common && isOidReadOnly({ write: common.write })
              ? translate('house_setup_lock_command_readonly')
              : undefined;
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_lock_command')}
            oid={command?.oid}
            without={translate('house_setup_lock_command_without')}
            warning={warning}
            onChoose={(oid, said) => onChange(current => toldAt(current, oid, said))}
            onRemove={() => onChange(({ command: _before, ...rest }) => rest)}
        >
            {command && common && (
                <>
                    <ValueMappingRows
                        name={`${lock.id}-command`}
                        shape={mappingShapeFor('lock', common.type, command.mapping)}
                        labels={COMMANDS as Readonly<Record<string, string>>}
                        missingNotice="house_setup_lock_command_assign"
                        object={{ type: common.type, commonStates: Object.fromEntries(offered) }}
                        mapping={command.mapping}
                        onChange={mapping => onChange(current => withCommandMapping(current, mapping))}
                    />
                    {offered.length < values.length && <InfoBox text={translate('house_setup_lock_command_latch')} />}
                    {command.mapping && (
                        <DoorCheck
                            use="command"
                            mapping={command.mapping}
                            checked={command.checked}
                            common={common}
                            onChange={checked =>
                                onChange(current =>
                                    current.command
                                        ? { ...current, command: { ...current.command, checked } }
                                        : current,
                                )
                            }
                        />
                    )}
                </>
            )}
        </DataPointField>
    );
}
