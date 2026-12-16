/**
 * A device in „Haus einrichten“: its name and data point, and, opened, what can be changed of it.
 *
 * @module widgets/families/house/shared/setup/DeviceRow
 * @remarks
 * Choosing a data point reads its object and prefills the Wertezuordnung in the same step (ADR-0120). What the
 * object does not say stays open, and the row says so.
 */
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import ExpandMore from '@mui/icons-material/ExpandMore';
import ManageSearch from '@mui/icons-material/ManageSearch';
import { Box, ButtonBase, Collapse, IconButton, Typography } from '@mui/material';
import { SelectID, type Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { InfoBox, SwitchList, SwitchRow } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import { isEmptyMapping } from '@/widgets/families/shared/valueMapping';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import type { DeviceStateOf, HouseDevice, HouseRoom, MappedKind } from '../deviceList';
import { mappingShapeFor, type DeviceMapping } from '../deviceRecognition';
import { KIND_LOOKS } from './deviceKinds';
import { boundTo, withDeviceChanged, withDeviceIn, withoutDevice } from './houseDraft';
import SetupField from './SetupField';
import type { EditHouse } from './useHouseSetup';

/** The key of each neutral state's name (literal keys, complete by type). */
const STATE_LABELS: Readonly<Record<DeviceStateOf<MappedKind>, string>> = {
    on: 'house_setup_state_on',
    off: 'house_setup_state_off',
    closed: 'house_setup_state_closed',
    tilted: 'house_setup_state_tilted',
    open: 'house_setup_state_open',
    clear: 'house_setup_state_clear',
    smoke: 'house_setup_state_smoke',
    locked: 'house_setup_state_locked',
    unlocked: 'house_setup_state_unlocked',
};

/** A device whose state comes from a Wertezuordnung. */
type MappedDevice = Exclude<HouseDevice, { kind: 'temperature' }>;

/** The device with another mapping; an empty one counts as none. */
function withMapping(device: HouseDevice, mapping: DeviceMapping | undefined): HouseDevice {
    const { mapping: _before, ...rest } = device as MappedDevice;
    return { ...rest, ...(mapping && !isEmptyMapping(mapping) ? { mapping } : {}) } as HouseDevice;
}

/**
 * Reads the object of a data point.
 *
 * @param connection - The host's connection.
 * @param oid - The id of the data point.
 * @returns Its `common`; `null` without one, `undefined` while it is read.
 */
function useCommon(connection: Connection, oid: string): ioBroker.StateCommon | null | undefined {
    const [read, setRead] = useState<{ oid: string; common: ioBroker.StateCommon | null }>();
    useEffect(() => {
        let active = true;
        const take = (common: ioBroker.StateCommon | null): void => {
            if (active) {
                setRead({ oid, common });
            }
        };
        if (oid) {
            connection.getObject(oid).then(
                object => take((object?.common as ioBroker.StateCommon | undefined) ?? null),
                () => take(null),
            );
        }
        return () => {
            active = false;
        };
    }, [connection, oid]);
    return read?.oid === oid ? read.common : undefined;
}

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

/** Props of {@link DeviceRow}. */
export interface DeviceRowProps {
    readonly device: HouseDevice;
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
    rooms,
    connection,
    theme,
    edit,
    open,
    onToggle,
    focus,
    onRemoved,
}: DeviceRowProps): ReactElement {
    const { id, kind, name, oid } = device;
    const { Icon, label } = KIND_LOOKS[kind];
    const [choosing, setChoosing] = useState(false);
    const choose = useRef<HTMLButtonElement>(null);
    const details = useId();
    const common = useCommon(connection, open ? oid : '');
    const unassigned = oid !== '' && device.kind !== 'temperature' && !device.mapping;

    useEffect(() => {
        if (!focus) {
            return undefined;
        }
        choose.current?.focus();
        // Room and row have just opened: their place is known with the next frame.
        const frame = requestAnimationFrame(() => choose.current?.scrollIntoView({ block: 'center' }));
        return () => cancelAnimationFrame(frame);
    }, [focus]);

    const change = (next: (current: HouseDevice) => HouseDevice, coalesceKey?: string): void =>
        edit(list => withDeviceChanged(list, id, next), coalesceKey);
    const bind = async (chosen: string): Promise<void> => {
        if (!chosen || chosen === oid) {
            return;
        }
        const object = await connection.getObject(chosen).catch(() => null);
        change(current => boundTo(current, chosen, object?.common as ioBroker.StateCommon | undefined));
    };

    return (
        <Box
            component="li"
            data-house-device={id}
            sx={{ listStyle: 'none' }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <ButtonBase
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
                        <Typography
                            component="div"
                            variant="caption"
                            noWrap
                            title={oid || undefined}
                            sx={{ color: oid && !unassigned ? 'text.secondary' : 'warning.main' }}
                        >
                            {!oid
                                ? translate('house_setup_no_data_point')
                                : unassigned
                                  ? translate('house_setup_unassigned')
                                  : oid}
                        </Typography>
                    </Box>
                    <ExpandMore
                        fontSize="small"
                        sx={{ color: 'text.secondary', transform: open ? 'rotate(180deg)' : undefined }}
                    />
                </ButtonBase>
                <IconButton
                    ref={choose}
                    size="small"
                    onClick={() => setChoosing(true)}
                    aria-label={translate('house_setup_choose_for', name || translate(label))}
                    title={translate('house_setup_choose')}
                >
                    <ManageSearch fontSize="small" />
                </IconButton>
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
                    {oid && (
                        <Typography
                            variant="caption"
                            color="textSecondary"
                            sx={{ overflowWrap: 'anywhere' }}
                        >
                            {oid}
                        </Typography>
                    )}
                    {oid && common === null && (
                        <InfoBox
                            tone="warning"
                            text={translate('house_setup_object_missing')}
                        />
                    )}
                    {oid && common !== undefined && device.kind !== 'temperature' && (
                        <DeviceValues
                            device={device}
                            common={common}
                            onChange={mapping => change(current => withMapping(current, mapping))}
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
                </Box>
            </Collapse>
            {choosing && (
                <SelectID
                    socket={connection}
                    theme={theme}
                    themeType={theme.palette.mode === 'dark' ? 'dark' : 'light'}
                    selected={oid}
                    title={translate('house_setup_choose_for', name || translate(label))}
                    onClose={() => setChoosing(false)}
                    onOk={selected => {
                        setChoosing(false);
                        void bind(typeof selected === 'string' ? selected : (selected?.[0] ?? ''));
                    }}
                />
            )}
        </Box>
    );
}
