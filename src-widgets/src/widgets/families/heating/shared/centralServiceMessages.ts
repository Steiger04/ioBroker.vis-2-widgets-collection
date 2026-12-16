/**
 * The pure rules of the Homematic-Zusatz „Servicemeldungen der Zentrale“ (ADR-0118 Nachtrag
 * 2026-11-29): where it looks, what counts as a Servicemeldung, its device, its name and how it
 * matches a bound Bedeutung or a device of a list.
 *
 * @module widgets/families/heating/shared/centralServiceMessages
 * @remarks
 * A Servicemeldung is a state the central unit keeps about a device — on Homematic an `…_ALARM`
 * state of hm-rega with the values 0 none, 1 open, 2 acknowledged; its `lc` is when it occurred.
 * This is technical knowledge of the Zusatz, not of the neutral core: only the Zusatz's hook
 * (`useCentralServiceMessages`) and the Gerätebefund that calls it (`deviceFinding`) use these rules,
 * and only behind its switch.
 *
 * - **Suchbereich:** empty means every `hm-rpc` instance, otherwise the beginning of an object id.
 * - **Filter:** a state object whose name ends in `_ALARM` and whose value list holds exactly the
 *   values 0, 1 and 2 — the boolean DEW_POINT_ALARM / HUMIDITY_ALARM of a FALMOT fall out.
 * - **Device:** the nearest object above it of type `device`, else the id without channel and data
 *   point; named from the device's `common.name`.
 * - **Matching:** a Servicemeldung belongs to a bound Bedeutung whose id plus `_ALARM` is its id,
 *   and to a device of a list one of whose bound ids lies below its device.
 *
 * Pure; no component, no text — the hook translates the key of a known name.
 */
import { deviceAbove } from '@/widgets/families/shared/objectName';

import type { MessageCause } from './deviceMessages';

/** How the id of a Servicemeldung ends. */
export const SERVICE_MESSAGE_SUFFIX = '_ALARM';

/** Where the Zusatz looks while the Suchbereich is empty: every hm-rpc instance. */
const ALL_HM_RPC = 'hm-rpc.';

/** The last character of an object view's range, as the host and admin use it. */
const RANGE_END = '\u9999';

/** The value of a Servicemeldung that the central unit reports as open. */
const OPEN = 1;

/** The value of a Servicemeldung that is acknowledged — also what Quittieren writes. */
export const ACKNOWLEDGED = 2;

/** The state of a listed Servicemeldung: open (1) or acknowledged (2); 0 is not listed. */
export type ServiceMessageStatus = 'offen' | 'quittiert';

/** The device of a Servicemeldung: its id and its name. */
export interface ServiceMessageDevice {
    id: string;
    name: string;
}

/** Something placed at a device, such as a Servicemeldung. */
export interface WithDevice {
    device: Pick<ServiceMessageDevice, 'id'>;
}

/** The ids of an object view over the Suchbereich. */
export interface SearchRange {
    start: string;
    end: string;
}

/**
 * The range of the object view the Zusatz reads.
 *
 * @param suchbereich - The stored Suchbereich; blank means every hm-rpc instance.
 * @returns Start and end id of the view.
 */
export function searchRangeOf(suchbereich: string | undefined): SearchRange {
    const start = suchbereich?.trim() || ALL_HM_RPC;
    return { start, end: `${start}${RANGE_END}` };
}

/** The device of a data point without its objects: its id without channel and data point. */
const deviceIdWithoutObjects = (id: string): string => id.split('.').slice(0, -2).join('.');

/**
 * The Suchbereich of one device (the Gerätestatus): the device of its bound main data point by the
 * rule without objects — the id without channel and data point —, ending in a dot so a device whose
 * id merely begins alike stays out. The objects then name the device (`serviceMessageDevice`) and a
 * caller keeps only what belongs to it (`belongsToDevice`).
 *
 * @param boundId - The bound main data point; none while unbound.
 * @returns The beginning of the ids to look at; none while unbound or without a device part — never
 *   the empty Suchbereich, which would mean every hm-rpc instance.
 */
export function deviceSearchRange(boundId: string | undefined): string | undefined {
    const deviceId = boundId ? deviceIdWithoutObjects(boundId) : '';
    return deviceId ? `${deviceId}.` : undefined;
}

/** The values of a `common.states` value list, as numbers where they are numbers. */
function listedValues(states: unknown): number[] | undefined {
    if (Array.isArray(states)) {
        return states.map((_, index) => index);
    }
    if (states && typeof states === 'object') {
        return Object.keys(states).map(Number);
    }
    return undefined;
}

/**
 * Whether an object is a Servicemeldung: a state whose name ends in `_ALARM` and whose value list
 * holds exactly the values 0, 1 and 2.
 *
 * @param object - An object of the view.
 */
export function isServiceMessageObject(object: ioBroker.Object | undefined): boolean {
    if (object?.type !== 'state' || !object._id.endsWith(SERVICE_MESSAGE_SUFFIX)) {
        return false;
    }
    const values = listedValues(object.common.states);
    return values?.length === 3 && [0, 1, 2].every(value => values.includes(value));
}

/**
 * The device of a Servicemeldung.
 *
 * @param id - The Servicemeldung's id.
 * @param objects - The objects known above it (a missing one is not a device).
 * @returns The nearest object above of type `device`, named from its `common.name` (else its id's
 *   last part); without one the id without channel and data point, named by its last part.
 */
export function serviceMessageDevice(
    id: string,
    objects: Readonly<Record<string, ioBroker.Object | null | undefined>>,
): ServiceMessageDevice {
    const lastPart = (deviceId: string): string => deviceId.slice(deviceId.lastIndexOf('.') + 1);
    const device = deviceAbove(id, ancestor => objects[ancestor]);
    if (device) {
        return { id: device.id, name: device.name || lastPart(device.id) };
    }
    const deviceId = deviceIdWithoutObjects(id);
    return { id: deviceId, name: lastPart(deviceId) };
}

/**
 * The bound Bedeutung a Servicemeldung belongs to: the one whose id plus `_ALARM` is its id.
 *
 * @param id - The Servicemeldung's id.
 * @param bound - The bound ids by Bedeutung (unbound ones empty).
 * @returns The Bedeutung's key, or `undefined`.
 */
export function meaningOfServiceMessage<K extends string>(
    id: string,
    bound: Readonly<Partial<Record<K, string | undefined>>>,
): K | undefined {
    return (Object.keys(bound) as K[]).find(key => {
        const boundId = bound[key];
        return !!boundId && `${boundId}${SERVICE_MESSAGE_SUFFIX}` === id;
    });
}

/**
 * Whether a Servicemeldung belongs to a device of a list: one of the device's bound ids lies below
 * the Servicemeldung's device (the Geräte-Präfix).
 *
 * @param message - The Servicemeldung, with its device (whose id is the Geräte-Präfix).
 * @param boundIds - The ids bound to the list device (unbound ones empty).
 */
export function belongsToDevice(message: WithDevice, boundIds: readonly (string | undefined)[]): boolean {
    const prefix = `${message.device.id}.`;
    return boundIds.some(id => !!id && id.startsWith(prefix));
}

/**
 * The data point name of a Servicemeldung without `_ALARM` (`….0.CONFIG_PENDING_ALARM` →
 * `CONFIG_PENDING`).
 *
 * @param id - The Servicemeldung's id.
 */
export function serviceMessageName(id: string): string {
    const name = id.slice(id.lastIndexOf('.') + 1);
    return name.endsWith(SERVICE_MESSAGE_SUFFIX) ? name.slice(0, -SERVICE_MESSAGE_SUFFIX.length) : name;
}

/** What the Zusatz knows of a known Servicemeldung name. */
interface KnownName {
    /** The translation key of its text (literal, for the code scan against `en.json`). */
    readonly text: string;
    /** The cause of the Meldungs-Regel it reports, where it reports one: what tones its own row. */
    readonly cause?: MessageCause;
}

/**
 * The known names. Both spellings of a low battery occur: hm-rega knows `LOWBAT_ALARM` and
 * `LOW_BAT_ALARM`.
 */
const KNOWN_NAMES: Readonly<Record<string, KnownName>> = {
    UNREACH: { text: 'heating_servicemeldung_unreach', cause: 'unerreichbar' },
    STICKY_UNREACH: { text: 'heating_servicemeldung_sticky_unreach' },
    LOW_BAT: { text: 'heating_servicemeldung_low_bat', cause: 'batterieSchwach' },
    LOWBAT: { text: 'heating_servicemeldung_low_bat', cause: 'batterieSchwach' },
    CONFIG_PENDING: { text: 'heating_servicemeldung_config_pending', cause: 'konfigurationAusstehend' },
    UPDATE_PENDING: { text: 'heating_servicemeldung_update_pending' },
};

/** What the Zusatz knows of a name, if it knows it. */
const knownName = (name: string): KnownName | undefined =>
    Object.hasOwn(KNOWN_NAMES, name) ? KNOWN_NAMES[name] : undefined;

/**
 * The translation key of a known Servicemeldung name.
 *
 * @param name - The data point name without `_ALARM`.
 * @returns The key, or `undefined` for a name the Zusatz does not know (it shows the name itself).
 */
export function knownServiceMessageKey(name: string): string | undefined {
    return knownName(name)?.text;
}

/**
 * The cause of the Meldungs-Regel a known Servicemeldung name reports — an earlier radio failure or a
 * pending firmware update are state rows of the core, no Meldung, and have none.
 *
 * @param name - The data point name without `_ALARM`.
 * @returns The cause, or `undefined`.
 */
export function knownServiceMessageCause(name: string): MessageCause | undefined {
    return knownName(name)?.cause;
}

/**
 * The state of a Servicemeldung from its reported value.
 *
 * @param val - The reported value.
 * @returns `offen` at 1, `quittiert` at 2, else `undefined` (none — not listed).
 */
export function serviceMessageStatus(val: unknown): ServiceMessageStatus | undefined {
    if (val === OPEN) {
        return 'offen';
    }
    return val === ACKNOWLEDGED ? 'quittiert' : undefined;
}
