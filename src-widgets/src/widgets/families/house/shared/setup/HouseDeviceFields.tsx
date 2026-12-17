/**
 * What can be set of a device of the house in „Haus einrichten“ once its data point is chosen: what its values mean, and
 * what else belongs to its Geräteart.
 *
 * @module widgets/families/house/shared/setup/HouseDeviceFields
 */
import { Box, Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox, SwitchList, SwitchRow } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import type { HouseDevice, LockDevice } from '../deviceList';
import { mappingShapeFor, type DeviceMapping } from '../deviceRecognition';
import { STATE_LABELS } from '../stateLabels';
import DoorCheck from './DoorCheck';
import { withMapping } from './houseDraft';
import LockCommandField from './LockCommandField';
import { readWarning } from './pointWarnings';
import ReportedNow from './ReportedNow';
import { useCommon } from './useCommon';

/** A device whose state comes from a Wertezuordnung. */
type MappedDevice = Exclude<HouseDevice, { kind: 'temperature' }>;

/** What the values of a device's data point mean. */
function DeviceValues({
    device,
    common,
    onChange,
}: {
    readonly device: MappedDevice;
    readonly common: ioBroker.StateCommon | null;
    readonly onChange: (mapping: DeviceMapping | undefined) => void;
}): ReactElement {
    const { kind, mapping } = device;
    const dimmer = mapping !== undefined && 'dimmer' in mapping;
    const values = mapping && !('dimmer' in mapping) ? mapping : undefined;
    return (
        <>
            {kind === 'light' && (dimmer || common?.type !== 'boolean') && (
                <SwitchList>
                    <SwitchRow
                        label={translate('house_setup_dimmer')}
                        checked={dimmer}
                        onChange={on => onChange(on ? { dimmer: true } : undefined)}
                    />
                </SwitchList>
            )}
            {!dimmer && (
                <ValueMappingRows
                    name={device.id}
                    shape={mappingShapeFor(kind, common?.type, values)}
                    labels={STATE_LABELS}
                    missingNotice="house_setup_assign"
                    object={
                        common && { type: common.type, commonStates: Object.fromEntries(valueListOf(common) ?? []) }
                    }
                    mapping={values}
                    onChange={onChange}
                />
            )}
        </>
    );
}

/** Props of {@link HouseDeviceFields}. */
export interface HouseDeviceFieldsProps {
    readonly device: HouseDevice;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    /** Changes the device. */
    readonly onChange: (change: (current: HouseDevice) => HouseDevice) => void;
}

/**
 * The fields of a device of the house.
 *
 * @param props - Component props, see {@link HouseDeviceFieldsProps}.
 * @param props.device - The device.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.onChange - Changes it.
 * @returns The fields.
 */
export default function HouseDeviceFields({
    device,
    connection,
    theme,
    onChange: change,
}: HouseDeviceFieldsProps): ReactElement {
    const { oid } = device;
    const common = useCommon(connection, oid);
    const missing = readWarning(common);
    return (
        <>
            {oid && (
                <Typography
                    variant="caption"
                    color="textSecondary"
                    sx={{ overflowWrap: 'anywhere' }}
                >
                    {oid}
                </Typography>
            )}
            {oid && missing && (
                <InfoBox
                    tone="warning"
                    text={missing}
                />
            )}
            {oid && common !== undefined && device.kind !== 'temperature' && (
                <DeviceValues
                    device={device}
                    common={common}
                    onChange={mapping => change(current => withMapping(current, mapping))}
                />
            )}
            {oid && common && (
                <ReportedNow
                    connection={connection}
                    device={device}
                />
            )}
            {device.kind === 'lock' && device.mapping && common && (
                <DoorCheck
                    use="report"
                    mapping={device.mapping}
                    checked={device.checked}
                    common={common}
                    onChange={checked => change(current => ({ ...(current as LockDevice), checked }))}
                />
            )}
            {device.kind === 'lock' && oid && (
                <LockCommandField
                    lock={device}
                    connection={connection}
                    theme={theme}
                    onChange={next => change(current => next(current as LockDevice))}
                />
            )}
            {device.kind === 'light' && (
                <Box>
                    <SwitchList>
                        <SwitchRow
                            label={translate('house_setup_stays_on')}
                            checked={device.staysOn === true}
                            onChange={on =>
                                change(current => {
                                    const { staysOn: _before, ...rest } = current as typeof device;
                                    return on ? { ...rest, staysOn: true } : rest;
                                })
                            }
                        />
                    </SwitchList>
                    <InfoBox text={translate('house_setup_stays_on_note')} />
                </Box>
            )}
        </>
    );
}
