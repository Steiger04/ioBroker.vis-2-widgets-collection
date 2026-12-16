/**
 * The Gerätearten as „Haus einrichten“ names and counts them.
 *
 * @module widgets/families/house/shared/setup/deviceKinds
 */
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import LocalFireDepartmentOutlined from '@mui/icons-material/LocalFireDepartmentOutlined';
import LockOutlined from '@mui/icons-material/LockOutlined';
import ThermostatOutlined from '@mui/icons-material/ThermostatOutlined';
import WindowOutlined from '@mui/icons-material/WindowOutlined';
import type { SvgIconProps } from '@mui/material';
import type { ComponentType } from 'react';

import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import type { DeviceKind, DeviceList, HouseDevice } from '../deviceList';
import { DEVICE_KINDS } from './houseDraft';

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
};

/**
 * The devices by Geräteart in words: „2 Lichter, 1 Fenster“.
 *
 * @param devices - The devices.
 * @returns The text; empty without a device.
 */
export const devicesText = (devices: readonly HouseDevice[]): string =>
    DEVICE_KINDS.flatMap(kind => {
        const count = devices.filter(device => device.kind === kind).length;
        return count ? [countedText(KIND_LOOKS[kind].counted, count, hostLanguage())] : [];
    }).join(', ');

/**
 * What the house widgets watch: only a device with a data point can report.
 *
 * @param list - The device list.
 * @returns The text.
 */
export function monitoredText(list: DeviceList): string {
    const { devices } = list;
    if (devices.length === 0) {
        return translate('house_setup_no_device');
    }
    const watched = devicesText(devices.filter(({ oid }) => oid));
    return watched
        ? translate('house_setup_monitored', watched)
        : countedText('house_setup_without_data_point', devices.length, hostLanguage());
}
