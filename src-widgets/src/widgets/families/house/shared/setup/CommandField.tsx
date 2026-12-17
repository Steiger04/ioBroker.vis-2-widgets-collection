/**
 * The choice of a data point that takes a command, and of the one value that is written to it.
 *
 * @module widgets/families/house/shared/setup/CommandField
 * @remarks
 * Names no device: which command it is, its caption says.
 */
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useState, type ReactElement, type ReactNode } from 'react';

import isOidReadOnly from '@/core/state/isOidReadOnly';
import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import type { ValueCommand } from '../gardenDevices';
import { commandAt, commandValuesOf, deviceValueOf, lacksValue } from './commandDraft';
import DataPointField from './DataPointField';
import SetupField from './SetupField';
import { useCommon } from './useCommon';

/**
 * What keeps a data point from being written to.
 *
 * @param common - The `common` of its object, as {@link useCommon} reads it.
 * @returns The warning; `undefined` while nothing speaks against it.
 */
export const writeWarning = (common: ioBroker.StateCommon | null | undefined): string | undefined =>
    common === null
        ? translate('house_setup_object_missing')
        : common && isOidReadOnly({ write: common.write })
          ? translate('house_setup_command_readonly')
          : undefined;

/** Props of {@link CommandValue}. */
interface CommandValueProps {
    readonly label: string;
    readonly command: ValueCommand;
    readonly common: ioBroker.StateCommon | null;
    readonly onChange: (value: ValueCommand['value']) => void;
}

/** The value that is written: chosen where the data point names its values, else typed. */
function ValueChoice({ label, command, common, onChange }: CommandValueProps): ReactElement {
    const [typed, setTyped] = useState('');
    const values = commandValuesOf(common);
    const { value } = command;
    if (!values.length) {
        // What is typed stays as it is, as long as it says the value.
        const says = deviceValueOf(typed, common?.type) === value;
        return (
            <SetupField
                label={label}
                value={says ? typed : String(value)}
                onChange={text => {
                    setTyped(text);
                    onChange(deviceValueOf(text, common?.type));
                }}
            />
        );
    }
    const isNamed = lacksValue(command) || values.some(([one]) => one === value);
    const options = isNamed ? values : [...values, [value, String(value)] as const];
    return (
        <SetupField
            label={label}
            value={String(value)}
            options={options.map(([one, name]) => [String(one), name])}
            onChange={chosen => onChange(options.find(([one]) => String(one) === chosen)?.[0] ?? value)}
        />
    );
}

/**
 * The value a command writes, with the warning while nobody has said it.
 *
 * @param props - Component props.
 * @param props.label - The caption, which says what the value does.
 * @param props.command - The command.
 * @param props.common - The `common` of its data point; `null` without one.
 * @param props.onChange - Takes another value.
 * @returns The field.
 */
export const CommandValue = ({ label, command, common, onChange }: CommandValueProps): ReactElement => (
    <>
        <ValueChoice
            key={command.oid}
            label={label}
            command={command}
            common={common}
            onChange={onChange}
        />
        {lacksValue(command) && (
            <InfoBox
                tone="warning"
                text={translate('house_setup_command_value_missing')}
            />
        )}
    </>
);

/** Props of {@link CommandField}. */
export interface CommandFieldProps {
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    /** What no other command of the list is called: the typing of one value is one step to undo. */
    readonly name: string;
    readonly label: string;
    /** The caption of the value, which says what it does. */
    readonly valueLabel: string;
    /** The command; none while it is left out. */
    readonly command: ValueCommand | undefined;
    /** What happens without it. */
    readonly without: string;
    /** Takes another data point with the value it prefills, or another value for the same one. */
    readonly onChange: (command: ValueCommand, coalesceKey?: string) => void;
    readonly onRemove: () => void;
    /** What else there is to set or to say of it. */
    readonly children?: ReactNode;
}

/**
 * The field.
 *
 * @param props - Component props, see {@link CommandFieldProps}.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.name - What no other command is called.
 * @param props.label - The caption.
 * @param props.valueLabel - The caption of the value.
 * @param props.command - The command.
 * @param props.without - What happens without it.
 * @param props.onChange - Takes another command.
 * @param props.onRemove - Takes it out.
 * @param props.children - What else there is to set.
 * @returns The field.
 */
export default function CommandField({
    connection,
    theme,
    name,
    label,
    valueLabel,
    command,
    without,
    onChange,
    onRemove,
    children,
}: CommandFieldProps): ReactElement {
    const common = useCommon(connection, command?.oid ?? '');
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={label}
            oid={command?.oid}
            without={without}
            warning={writeWarning(common)}
            onChoose={(oid, said) => onChange(commandAt(oid, said))}
            onRemove={onRemove}
        >
            {command && common !== undefined && (
                <CommandValue
                    label={valueLabel}
                    command={command}
                    common={common}
                    onChange={value => onChange({ oid: command.oid, value }, `command:${name}`)}
                />
            )}
            {command && children}
        </DataPointField>
    );
}
