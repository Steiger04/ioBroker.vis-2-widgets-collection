/**
 * What can be set of a robot mower in „Haus einrichten“: what it does, its errors and its battery, and what sends it off
 * and to its station.
 *
 * @module widgets/families/house/shared/setup/MowerFields
 */
import { Box } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox, SliderField } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import type { ListedDevice } from '../deviceList';
import type { Lack } from '../gardenCommands';
import { GARDEN_STATES, MOWING_MINUTES, type MowerDevice, type MowerStart } from '../gardenDevices';
import type { MowerState } from '../mowerSituation';
import CommandField, { writeWarning } from './CommandField';
import CommandLack from './CommandLack';
import { lacksValue } from './commandDraft';
import DataPointField from './DataPointField';
import DurationFields from './DurationFields';
import {
    longestMowing,
    withDuration,
    withDurationAt,
    withGo,
    withoutDuration,
    withoutPart,
    withReportAt,
    type MappedPart,
} from './mowerDraft';
import ReportedNow from './ReportedNow';
import { useCommon } from './useCommon';

/** The name of each state above its values (literal keys, complete by type). */
const STATE_NAMES: Readonly<Record<MowerState, string>> = {
    mowing: 'house_setup_state_mowing',
    returning: 'house_setup_state_returning',
    docked: 'house_setup_state_docked',
    ready: 'house_setup_state_ready',
    paused: 'house_setup_state_paused',
    stuck: 'house_setup_state_stuck',
    off: 'house_setup_state_off',
};

/** What the window says of the two data points with a Wertezuordnung. */
const REPORTS: Readonly<Record<MappedPart, { label: string; without: string; assign: string }>> = {
    state: {
        label: 'house_setup_mower_state',
        without: 'house_setup_mower_state_without',
        assign: 'house_setup_mower_state_assign',
    },
    error: {
        label: 'house_setup_mower_error',
        without: 'house_setup_mower_error_without',
        assign: 'house_setup_mower_error_assign',
    },
};

/** What keeps the widgets from a command, where its own field does not say it already. */
const LACKS: Readonly<Record<'go' | 'dock' | 'duration', Readonly<Partial<Record<Lack, string>>>>> = {
    go: {
        door: 'house_setup_command_door',
        value: 'house_setup_mower_go_value_wrong',
        unreported: 'house_setup_mower_go_unreported',
    },
    dock: {
        door: 'house_setup_command_door',
        value: 'house_setup_mower_dock_value_wrong',
        unreported: 'house_setup_mower_dock_unreported',
    },
    duration: { duration: 'house_setup_mower_no_duration' },
};

/** Props of {@link MowerFields}. */
export interface MowerFieldsProps {
    readonly mower: MowerDevice;
    /** The devices of the list: one of them may be a lock on the same data point. */
    readonly devices: readonly ListedDevice[];
    /** Changes the mower; changes under one key are one step to undo. */
    readonly onChange: (change: (current: MowerDevice) => MowerDevice, coalesceKey?: string) => void;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
}

/** What the mower does, or its errors: the data point, what its values mean and what it reports right now. */
function ReportField({
    mower,
    part,
    onChange,
    connection,
    theme,
}: MowerFieldsProps & { readonly part: MappedPart }): ReactElement {
    const { label, without, assign } = REPORTS[part];
    const point = mower[part];
    const common = useCommon(connection, point?.oid ?? '');
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate(label)}
            oid={point?.oid}
            without={translate(without)}
            warning={common === null ? translate('house_setup_object_missing') : undefined}
            onChoose={oid => onChange(one => withReportAt(one, part, oid))}
            onRemove={() => onChange(one => withoutPart(one, part))}
        >
            {point && common !== undefined && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box>
                        <ValueMappingRows
                            name={`${mower.id}-${part}`}
                            shape={{ keys: GARDEN_STATES.mower, additions: [] }}
                            labels={STATE_NAMES}
                            missingNotice={assign}
                            object={
                                common && {
                                    type: common.type,
                                    commonStates: Object.fromEntries(valueListOf(common) ?? []),
                                }
                            }
                            mapping={point.mapping}
                            onChange={mapping => onChange(one => withReportAt(one, part, point.oid, mapping))}
                        />
                        {part === 'error' && <InfoBox text={translate('house_setup_mower_error_note')} />}
                    </Box>
                    {common && (
                        <ReportedNow
                            connection={connection}
                            device={mower}
                            part={part}
                        />
                    )}
                </Box>
            )}
        </DataPointField>
    );
}

/** How long the mower is to mow, where it is told so at a data point of its own. */
function MowingTimeField({
    mower,
    devices,
    go: { duration },
    onChange,
    connection,
    theme,
}: MowerFieldsProps & { readonly go: MowerStart }): ReactElement {
    const common = useCommon(connection, duration?.oid ?? '');
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_mower_duration')}
            oid={duration?.oid}
            without={translate('house_setup_mower_duration_without')}
            warning={writeWarning(common)}
            onChoose={(oid, said) => onChange(one => withDurationAt(one, oid, said))}
            onRemove={() => onChange(withoutDuration)}
        >
            {duration && common !== undefined && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <DurationFields
                        duration={duration}
                        common={common}
                        onChange={change => onChange(one => withDuration(one, change))}
                    />
                    <SliderField
                        label={translate('house_setup_mower_minutes')}
                        value={duration.minutes}
                        min={MOWING_MINUTES.min}
                        max={longestMowing(duration)}
                        onChange={minutes => onChange(one => withDuration(one, { minutes }), `mowing:${mower.id}`)}
                    />
                    <CommandLack
                        device={mower}
                        devices={devices}
                        connection={connection}
                        commandOf={({ mowers }) => mowers[0]?.go}
                        says={LACKS.duration}
                    />
                </Box>
            )}
        </DataPointField>
    );
}

/**
 * The fields of a robot mower.
 *
 * @param props - Component props, see {@link MowerFieldsProps}.
 * @returns The fields.
 */
export default function MowerFields(props: MowerFieldsProps): ReactElement {
    const { mower, devices, onChange, connection, theme } = props;
    const { battery, go, dock } = mower;
    const batteryCommon = useCommon(connection, battery ?? '');
    const isSame = !!go && !!dock && go.oid === dock.oid && go.value === dock.value && !lacksValue(go);
    return (
        <>
            <ReportField
                {...props}
                part="state"
            />
            <ReportField
                {...props}
                part="error"
            />
            <DataPointField
                connection={connection}
                theme={theme}
                label={translate('house_setup_mower_battery')}
                oid={battery}
                without={translate('house_setup_mower_battery_without')}
                warning={batteryCommon === null ? translate('house_setup_object_missing') : undefined}
                onChoose={oid => onChange(one => ({ ...one, battery: oid }))}
                onRemove={() => onChange(one => withoutPart(one, 'battery'))}
            >
                {battery && batteryCommon && (
                    <ReportedNow
                        connection={connection}
                        device={mower}
                        part="battery"
                    />
                )}
            </DataPointField>
            <CommandField
                connection={connection}
                theme={theme}
                name={`${mower.id}-go`}
                label={translate('house_setup_mower_go')}
                valueLabel={translate('house_setup_mower_go_value')}
                command={go}
                without={translate('house_setup_mower_go_without')}
                onChange={(command, coalesceKey) => onChange(one => withGo(one, command), coalesceKey)}
                onRemove={() => onChange(one => withoutPart(one, 'go'))}
            >
                {go && !isSame && !lacksValue(go) && (
                    <CommandLack
                        device={mower}
                        devices={devices}
                        connection={connection}
                        commandOf={({ mowers }) => mowers[0]?.go}
                        says={LACKS.go}
                    />
                )}
            </CommandField>
            {go && (
                <MowingTimeField
                    {...props}
                    go={go}
                />
            )}
            <CommandField
                connection={connection}
                theme={theme}
                name={`${mower.id}-dock`}
                label={translate('house_setup_mower_dock')}
                valueLabel={translate('house_setup_mower_dock_value')}
                command={dock}
                without={translate('house_setup_mower_dock_without')}
                onChange={(command, coalesceKey) => onChange(one => ({ ...one, dock: command }), coalesceKey)}
                onRemove={() => onChange(one => withoutPart(one, 'dock'))}
            >
                {isSame ? (
                    <InfoBox
                        tone="warning"
                        text={translate('house_setup_mower_same_command')}
                    />
                ) : (
                    dock &&
                    !lacksValue(dock) && (
                        <CommandLack
                            device={mower}
                            devices={devices}
                            connection={connection}
                            commandOf={({ mowers }) => mowers[0]?.dock}
                            says={LACKS.dock}
                        />
                    )
                )}
            </CommandField>
        </>
    );
}
