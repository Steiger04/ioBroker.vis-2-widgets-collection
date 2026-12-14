/**
 * The hooks of the Gerätebefund: they enumerate a device's Servicemeldungen behind the Zusatz's switch
 * and hand its Gerätebefund to its caller (ADR-0119 Nachtrag 2026-11-30 K1, ADR-0118 Nachtrag
 * 2026-11-29).
 *
 * @module widgets/families/heating/shared/useDeviceFinding
 * @remarks
 * The rule itself — the rows, the worst row, the name — is `widgets/families/heating/shared/deviceFinding`. The hooks
 * enumerate, behind the Zusatz's switch only (ADR-0118: the core never enumerates):
 * {@link useListedFindings} for a list of devices in its Suchbereich (empty = every hm-rpc instance),
 * {@link useDeviceFinding} for one device in the range of its device. Inside the entry dialog of a list
 * a device's Gerätebefund is the list's ({@link ListedFindingsContext}, {@link useListedFinding}: its
 * enumeration, matched over all ids bound to the device) — the dialog enumerates nothing of its own,
 * so it shows exactly the rows of the list beside it. Nothing is written by reading; only Quittieren
 * writes, on a user's action.
 */
import { createContext, useContext } from 'react';

import { deviceSearchRange } from './centralServiceMessages';
import { CENTRAL_SWITCH, SEARCH_RANGE } from './centralServiceMessagesFields';
import {
    deviceFindings,
    findingDeviceOf,
    mainMeaningIdOf,
    type DeviceFinding,
    type DeviceFindings,
} from './deviceFinding';
import {
    useCentralServiceMessages,
    type CentralServiceMessages,
    type ServiceMessageSocket,
} from './useCentralServiceMessages';
import { useDeviceName, useDeviceNames } from './useDeviceName';

import type { MeaningSource } from './deviceMessages';
import type { WidgetData } from '@iobroker/types-vis-2';

/** What the Zusatz offers beside the Gerätebefunde. */
type ZusatzActions = Pick<CentralServiceMessages, 'acknowledge' | 'acknowledgeAll' | 'unreachable'>;

/** The Zusatz's actions of a source that offers them. */
const zusatzActionsOf = ({ acknowledge, acknowledgeAll, unreachable }: ZusatzActions): ZusatzActions => ({
    acknowledge,
    acknowledgeAll,
    unreachable,
});

/** A listed device: its entry number and its Gerätelesung. */
export interface ListedReading {
    readonly entry: number;
    readonly reading: MeaningSource;
}

/** The Gerätebefunde of a list with Quittieren and whether the central unit answers. */
export type ListedFindings = DeviceFindings & ZusatzActions;

/**
 * The Gerätebefunde of a list of devices — the Servicemeldungen' entries —, with the Zusatz over the
 * list's Suchbereich behind its switch.
 *
 * @param socket - The host's socket.
 * @param data - The widget data.
 * @param listed - The listed devices, in list order.
 * @returns The Gerätebefunde, Quittieren and whether the central unit answers.
 */
export function useListedFindings(
    socket: ServiceMessageSocket,
    data: WidgetData,
    listed: readonly ListedReading[],
): ListedFindings {
    const mainIds = listed.map(({ entry }) => mainMeaningIdOf(data, entry));
    const objectNames = useDeviceNames(socket, mainIds);
    const suchbereich: unknown = data[SEARCH_RANGE];
    const central = useCentralServiceMessages(socket, {
        enabled: data[CENTRAL_SWITCH] === true,
        suchbereich: typeof suchbereich === 'string' && suchbereich ? suchbereich : undefined,
    });
    const devices = listed.map(({ entry, reading }, index) => {
        const mainId = mainIds[index];
        return findingDeviceOf(data, entry, reading, { objectName: mainId ? objectNames.get(mainId) : undefined });
    });
    return { ...deviceFindings(devices, central.messages), ...zusatzActionsOf(central) };
}

/** The Gerätebefund of one device with Quittieren and whether the central unit answers. */
export interface OwnFinding extends ZusatzActions {
    readonly finding: DeviceFinding;
}

/**
 * The Gerätebefund of one device, with the Zusatz over the range of its device behind its switch.
 *
 * @param socket - The host's socket.
 * @param data - The widget data.
 * @param reading - The device's Gerätelesung.
 * @param entry - Its entry number; none for the unnumbered binding.
 * @param typeName - The translated type name: the name of the unnumbered device without Bezeichnung
 *   and device object.
 * @returns The Gerätebefund, Quittieren and whether the central unit answers.
 */
export function useDeviceFinding(
    socket: ServiceMessageSocket,
    data: WidgetData,
    reading: MeaningSource,
    entry: number | undefined,
    typeName: string,
): OwnFinding {
    const mainId = mainMeaningIdOf(data, entry);
    // The Zusatz looks at this device only, and only behind its switch.
    const range = deviceSearchRange(mainId);
    const central = useCentralServiceMessages(socket, {
        enabled: data[CENTRAL_SWITCH] === true && range !== undefined,
        suchbereich: range,
    });
    const objectName = useDeviceName(socket, mainId);
    const device = findingDeviceOf(data, entry, reading, { objectName, typeName });
    // Only this device is listed: what else lies in its range is no foreign device here.
    const [finding] = deviceFindings([device], central.messages).devices;
    return { finding, ...zusatzActionsOf(central) };
}

/**
 * The Gerätebefunde of the list whose entry dialog is open: what a device's content in that dialog
 * shows instead of enumerating on its own. None outside a list's entry dialog.
 */
export const ListedFindingsContext = createContext<ListedFindings | undefined>(undefined);

/**
 * The Gerätebefund of a list's entry, inside that list's entry dialog.
 *
 * @param entry - The entry number; none for the unnumbered binding.
 * @returns The list's Gerätebefund of the entry with the list's Quittieren; none outside a list's
 *   entry dialog (the caller then asks {@link useDeviceFinding}).
 */
export function useListedFinding(entry: number | undefined): OwnFinding | undefined {
    const listed = useContext(ListedFindingsContext);
    const finding = entry === undefined ? undefined : listed?.devices.find(one => one.entry === entry);
    return listed && finding ? { finding, ...zusatzActionsOf(listed) } : undefined;
}
