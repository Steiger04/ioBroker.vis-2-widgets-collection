/**
 * The Gerätearten as „Haus einrichten“ counts them.
 *
 * @module widgets/families/house/shared/setup/deviceKinds
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import { pointsOf, type DeviceList, type ListedDevice } from '../deviceList';
import { KIND_LOOKS } from '../kindLooks';
import { DEVICE_KINDS } from './houseDraft';

/**
 * Whether a device has a data point: without one it can not report. A garden device has several and needs none of them.
 *
 * @param device - The device.
 * @returns Whether it has.
 */
export const isBound = (device: ListedDevice): boolean => pointsOf(device).length > 0;

/**
 * The devices by Geräteart in words: „2 Lichter, 1 Fenster“.
 *
 * @param devices - The devices.
 * @returns The text; empty without a device.
 */
export const devicesText = (devices: readonly ListedDevice[]): string =>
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
    const watched = devicesText(devices.filter(isBound));
    return watched
        ? translate('house_setup_monitored', watched)
        : countedText('house_setup_without_data_point', devices.length, hostLanguage());
}
