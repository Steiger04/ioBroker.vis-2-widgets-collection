/**
 * How the house family shows each Geräteart: in „Haus einrichten“ and in a list of devices.
 *
 * @module widgets/families/house/shared/kindLooks
 */
import AgricultureOutlined from '@mui/icons-material/AgricultureOutlined';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import LocalFloristOutlined from '@mui/icons-material/LocalFloristOutlined';
import LocalFireDepartmentOutlined from '@mui/icons-material/LocalFireDepartmentOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import PropaneTankOutlined from '@mui/icons-material/PropaneTankOutlined';
import ThermostatOutlined from '@mui/icons-material/ThermostatOutlined';
import WindowOutlined from '@mui/icons-material/WindowOutlined';
import type { SvgIconProps } from '@mui/material';
import type { ComponentType } from 'react';

import type { DeviceKind } from './deviceList';

/** How a Geräteart is shown: its symbol, the key of its name and the key of its count. */
interface KindLook {
    readonly Icon: ComponentType<SvgIconProps>;
    readonly label: string;
    readonly counted: string;
}

/** The look of each Geräteart. */
export const KIND_LOOKS: Readonly<Record<DeviceKind, KindLook>> = {
    light: { Icon: LightbulbOutlined, label: 'house_setup_light', counted: 'house_lichter' },
    window: { Icon: WindowOutlined, label: 'house_setup_window', counted: 'house_fenster' },
    smoke: { Icon: LocalFireDepartmentOutlined, label: 'house_setup_smoke', counted: 'house_rauchmelder' },
    lock: { Icon: LockOutlined, label: 'house_setup_lock', counted: 'house_tueren' },
    temperature: { Icon: ThermostatOutlined, label: 'house_setup_temperature', counted: 'house_temperaturen' },
    bed: { Icon: LocalFloristOutlined, label: 'house_setup_bed', counted: 'house_beete' },
    mower: { Icon: AgricultureOutlined, label: 'house_setup_mower', counted: 'house_maeher' },
    barrel: { Icon: PropaneTankOutlined, label: 'house_setup_barrel', counted: 'house_regentonnen' },
};
