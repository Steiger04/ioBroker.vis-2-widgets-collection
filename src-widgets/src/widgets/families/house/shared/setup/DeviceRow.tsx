/**
 * A device in „Haus einrichten“: its name and data point, and, opened, what can be changed of it.
 *
 * @module widgets/families/house/shared/setup/DeviceRow
 * @remarks
 * Choosing a data point reads its object and prefills the Wertezuordnung in the same step (ADR-0120). What the
 * object does not say stays open, and the row says so. A garden device has several data points and none that stands for
 * it: its row says how many there are, and each is chosen at its own field.
 */
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ManageSearch from '@mui/icons-material/ManageSearch';
import { Box, ButtonBase, Collapse, IconButton, Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import { isGardenDevice, pointsOf, type HouseDevice, type HouseRoom, type ListedDevice } from '../deviceList';
import type { BarrelDevice, BedDevice, MowerDevice } from '../gardenDevices';
import { KIND_LOOKS } from '../kindLooks';
import BarrelFields from './BarrelFields';
import BedFields from './BedFields';
import DataPointBrowser from './DataPointBrowser';
import { boundTo, withDeviceChanged, withDeviceIn, withoutDevice } from './houseDraft';
import HouseDeviceFields from './HouseDeviceFields';
import MowerFields from './MowerFields';
import SetupField from './SetupField';
import type { EditHouse } from './useHouseSetup';

/** Whether a data point of the device is chosen whose values nobody has assigned yet. */
function isUnassigned(device: ListedDevice): boolean {
    switch (device.kind) {
        case 'bed':
            return (
                (!!device.moisture?.mapping && !Object.keys(device.moisture.mapping).length) ||
                (!!device.valve && !device.valve.mapping)
            );
        case 'mower':
            return [device.state, device.error].some(point => point && !point.mapping);
        case 'barrel':
        case 'temperature':
            return false;
        default:
            return device.oid !== '' && !device.mapping;
    }
}

/** What the row says of the data points of its device: what is missing, else the one there is or how many. */
function PointsLine({ device }: { readonly device: ListedDevice }): ReactElement {
    const points = pointsOf(device);
    const missing = !points.length
        ? 'house_setup_no_data_point'
        : isUnassigned(device)
          ? 'house_setup_unassigned'
          : undefined;
    return (
        <Typography
            component="div"
            variant="caption"
            noWrap
            title={points.join('\n') || undefined}
            sx={{ color: missing ? 'warning.main' : 'text.secondary' }}
        >
            {missing
                ? translate(missing)
                : points.length === 1
                  ? points[0]
                  : countedText('house_setup_data_points', points.length, hostLanguage())}
        </Typography>
    );
}

/** Props of {@link DeviceRow}. */
export interface DeviceRowProps {
    readonly device: ListedDevice;
    /** The devices of the list. */
    readonly devices: readonly ListedDevice[];
    /** The rooms it can stand in, the list's and those of ioBroker. */
    readonly rooms: readonly HouseRoom[];
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    readonly edit: EditHouse;
    readonly open: boolean;
    readonly onToggle: () => void;
    /** Asks the row to take the focus: once for each new object. */
    readonly focus: object | undefined;
    /** Called once the device is removed. */
    readonly onRemoved: () => void;
}

/**
 * The row of a device.
 *
 * @param props - Component props, see {@link DeviceRowProps}.
 * @param props.device - The device.
 * @param props.devices - The devices of the list.
 * @param props.rooms - The rooms it can stand in.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.edit - Changes the working copy.
 * @param props.open - Whether its details are shown.
 * @param props.onToggle - Opens and closes them.
 * @param props.focus - Asks it to take the focus.
 * @param props.onRemoved - Called once it is removed.
 * @returns The row.
 */
export default function DeviceRow({
    device,
    devices,
    rooms,
    connection,
    theme,
    edit,
    open,
    onToggle,
    focus,
    onRemoved,
}: DeviceRowProps): ReactElement {
    const { id, kind, name } = device;
    const isGarden = isGardenDevice(device);
    const { Icon, label } = KIND_LOOKS[kind];
    const [choosing, setChoosing] = useState(false);
    // What there is to do first in a new row: choose its data point, or for a garden device go on to its fields.
    const first = useRef<HTMLButtonElement>(null);
    const details = useId();

    useEffect(() => {
        if (!focus) {
            return undefined;
        }
        first.current?.focus();
        // Room and row have just opened: their place is known with the next frame.
        const frame = requestAnimationFrame(() => first.current?.scrollIntoView({ block: 'center' }));
        return () => cancelAnimationFrame(frame);
    }, [focus]);

    const change = (next: (current: ListedDevice) => ListedDevice, coalesceKey?: string): void =>
        edit(list => withDeviceChanged(list, id, next), coalesceKey);

    return (
        <Box
            component="li"
            data-house-device={id}
            sx={{ listStyle: 'none' }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <ButtonBase
                    ref={isGarden ? first : undefined}
                    onClick={onToggle}
                    aria-expanded={open}
                    aria-controls={details}
                    sx={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        gap: 1,
                        p: 0.75,
                        borderRadius: 1,
                        textAlign: 'left',
                        '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
                    }}
                >
                    <Icon
                        fontSize="small"
                        sx={{ color: 'text.secondary' }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            variant="body2"
                            noWrap
                        >
                            {name || translate(label)}
                        </Typography>
                        <PointsLine device={device} />
                    </Box>
                    <ExpandMore
                        fontSize="small"
                        sx={{ color: 'text.secondary', transform: open ? 'rotate(180deg)' : undefined }}
                    />
                </ButtonBase>
                {!isGarden && (
                    <IconButton
                        ref={first}
                        size="small"
                        onClick={() => setChoosing(true)}
                        aria-label={translate('house_setup_choose_for', name || translate(label))}
                        title={translate('house_setup_choose')}
                    >
                        <ManageSearch fontSize="small" />
                    </IconButton>
                )}
                <IconButton
                    size="small"
                    onClick={() => {
                        edit(list => withoutDevice(list, id));
                        onRemoved();
                    }}
                    aria-label={translate('house_setup_remove_device', name || translate(label))}
                    title={translate('house_setup_remove')}
                >
                    <DeleteOutlined fontSize="small" />
                </IconButton>
            </Box>
            <Collapse
                in={open}
                timeout={0}
                unmountOnExit
                id={details}
            >
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pl: 4.5, pr: 1, pt: 0.5, pb: 1.5 }}>
                    <SetupField
                        label={translate('house_setup_device_name')}
                        value={name}
                        standard={translate(label)}
                        onChange={next => change(current => ({ ...current, name: next }), `device:${id}`)}
                    />
                    <SetupField
                        label={translate('house_setup_room')}
                        // A room the list does not have is no choice: the field stands empty until one is made.
                        value={rooms.some(room => room.id === device.room) ? device.room : ''}
                        options={rooms.map(room => [room.id, room.name])}
                        onChange={chosen => {
                            const room = rooms.find(one => one.id === chosen);
                            if (room) {
                                edit(list => withDeviceIn(list, id, room));
                            }
                        }}
                    />
                    {device.kind === 'bed' && (
                        <BedFields
                            bed={device}
                            devices={devices}
                            connection={connection}
                            theme={theme}
                            onChange={(next, coalesceKey) => change(current => next(current as BedDevice), coalesceKey)}
                        />
                    )}
                    {device.kind === 'mower' && (
                        <MowerFields
                            mower={device}
                            devices={devices}
                            connection={connection}
                            theme={theme}
                            onChange={(next, coalesceKey) =>
                                change(current => next(current as MowerDevice), coalesceKey)
                            }
                        />
                    )}
                    {device.kind === 'barrel' && (
                        <BarrelFields
                            barrel={device}
                            connection={connection}
                            theme={theme}
                            onChange={(next, coalesceKey) =>
                                change(current => next(current as BarrelDevice), coalesceKey)
                            }
                        />
                    )}
                    {!isGardenDevice(device) && (
                        <HouseDeviceFields
                            device={device}
                            connection={connection}
                            theme={theme}
                            onChange={next => change(current => next(current as HouseDevice))}
                        />
                    )}
                </Box>
            </Collapse>
            {choosing && !isGarden && (
                <DataPointBrowser
                    connection={connection}
                    theme={theme}
                    oid={device.oid}
                    title={translate('house_setup_choose_for', name || translate(label))}
                    onClose={() => setChoosing(false)}
                    onChoose={(chosen, said) => change(current => boundTo(current as HouseDevice, chosen, said))}
                />
            )}
        </Box>
    );
}
