/**
 * Following the device list and the devices over the host's connection (ADR-0147): what is read now and
 * everything reported later, until it is stopped.
 *
 * @module widgets/families/house/shared/houseWatch
 * @remarks
 * The host subscribes only to data points a widget's own data names; the list names the house's, so the
 * family follows them itself. Three things of the connection (`@iobroker/socket-client`) shape this:
 * - `subscribeState` hands over the current value but swallows an error of that read, and one data point
 *   the user may not read fails a whole batch: every device is subscribed on its own, and one that has
 *   handed over nothing once the subscription stands counts as silent. The list is read with `getState`
 *   beside its subscription, so a failed read is told apart from an empty data point.
 * - After a lost connection it subscribes anew but reads no value again: everything is read once more when
 *   the connection is back, and until then the answers are not `current`.
 * - Nothing has a time limit: what has not answered after {@link ANSWER_TIMEOUT_MS} counts as silent; a
 *   later answer still counts.
 *
 * A value nobody has confirmed (`ack`) is a command: what the device confirmed before it is kept beside it, as long
 * as the connection stands. What happened while it was lost nobody has seen.
 *
 * Reads only. No React.
 */
import { HOUSE_STATE_ID, readDeviceList, type DeviceListReading } from './deviceList';
import type { DeviceReport, DeviceReports } from './deviceReports';

import type { Connection } from '@iobroker/gui-components';

/** How long an answer may take (ms): as long as the heating waits for the central unit's. */
export const ANSWER_TIMEOUT_MS = 12_000;

/** How long the first answers are gathered before they are handed on together (ms). */
const GATHER_MS = 100;

/** The part of the host's connection the house is read over. */
export type HouseConnection = Pick<
    Connection,
    | 'getState'
    | 'subscribeState'
    | 'unsubscribeState'
    | 'getObject'
    | 'subscribeObject'
    | 'unsubscribeObject'
    | 'getHistory'
    | 'registerConnectionHandler'
    | 'unregisterConnectionHandler'
>;

/** The device list as it was read; `failed`: it could not be read (an error, no rights, no answer in time). */
export type StoredDeviceList = DeviceListReading | { readonly kind: 'failed' };

/** Runs what may throw or reject without passing it on: a failed clean-up must not stop the next one. */
function quietly(run: () => unknown): void {
    try {
        void Promise.resolve(run()).catch(() => undefined);
    } catch {
        // nothing to clean up then
    }
}

/**
 * Follows the stored device list.
 *
 * @param connection - The host's connection.
 * @param onList - Takes the list: after the first read, with every change and after a lost connection.
 * @returns Stops following.
 */
export function followDeviceList(connection: HouseConnection, onList: (list: StoredDeviceList) => void): () => void {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const answered = (list: StoredDeviceList): void => {
        if (active) {
            clearTimeout(timer);
            onList(list);
        }
    };
    const take = (state: ioBroker.State | null | undefined): void => answered(readDeviceList(state?.val));
    const onChange = (_id: string, state: ioBroker.State | null | undefined): void => take(state);
    const read = (): void => {
        clearTimeout(timer);
        timer = setTimeout(() => answered({ kind: 'failed' }), ANSWER_TIMEOUT_MS);
        connection.getState(HOUSE_STATE_ID).then(take, () => answered({ kind: 'failed' }));
    };
    const onConnection = (connected: boolean): void => {
        if (connected) {
            read();
        }
    };

    connection.registerConnectionHandler(onConnection);
    read();
    connection.subscribeState(HOUSE_STATE_ID, onChange).catch(() => undefined);
    return () => {
        active = false;
        clearTimeout(timer);
        connection.unregisterConnectionHandler(onConnection);
        quietly(() => connection.unsubscribeState(HOUSE_STATE_ID, onChange));
    };
}

/** What the devices have answered. */
export interface DeviceAnswers {
    /** The answer of each data point; none while it has not answered yet. */
    readonly reports: DeviceReports;
    /** Whether the connection stands and, where it was lost, everything has been read again since: all but what holds nothing else up. */
    readonly current: boolean;
    /** Whether that also holds for the data points that hold nothing else up. */
    readonly allCurrent: boolean;
}

/** Nothing was asked yet. */
export const NO_ANSWERS: DeviceAnswers = { reports: {}, current: true, allCurrent: true };

/** What of a state tells one report from the next. */
const TOLD_APART = ['val', 'ack', 'lc', 'q'] as const;

/** Whether two states say the same; when they were written last says nothing. */
const isSameState = (one: ioBroker.State | null | undefined, other: ioBroker.State | null | undefined): boolean =>
    one === other || (!!one && !!other && TOLD_APART.every(part => Object.is(one[part], other[part])));

const isSameReport = (one: DeviceReport | undefined, other: DeviceReport | undefined): boolean =>
    one === other ||
    (!!one &&
        !!other &&
        isSameState(one.state, other.state) &&
        isSameState(one.confirmed, other.confirmed) &&
        one.exists === other.exists &&
        one.unit === other.unit &&
        one.common === other.common);

/**
 * Whether two answers say the same, so that nothing of the house has changed.
 *
 * @param one - The answers.
 * @param other - Others.
 * @param told - The data points where a command given once more is a new one, though its value is the same.
 * @returns Whether they do. To who waits for an answer the same report again may still be one.
 */
export function isSameAnswer(one: DeviceAnswers, other: DeviceAnswers, told: readonly string[] = []): boolean {
    const ids = Object.keys(one.reports);
    return (
        one.current === other.current &&
        one.allCurrent === other.allCurrent &&
        ids.length === Object.keys(other.reports).length &&
        ids.every(id => id in other.reports && isSameReport(one.reports[id], other.reports[id])) &&
        told.every(id => one.reports[id]?.state?.ts === other.reports[id]?.state?.ts)
    );
}

/** Follows the data points of the devices. */
export interface DeviceWatch {
    /**
     * Follows exactly these data points from now on; those already followed keep their answers.
     *
     * @param ids - The data points.
     * @param aside - Those of them that hold nothing else up: whoever needs none of them need not wait for them.
     */
    readonly follow: (ids: readonly string[], aside?: readonly string[]) => void;
    /** Stops following. */
    readonly stop: () => void;
}

/** One data point that is followed. */
interface Followed {
    /** Its state; `undefined` while it has not answered. */
    state?: ioBroker.State | null;
    /** The last state the device has confirmed. */
    confirmed?: ioBroker.State;
    /** Its object; `undefined` while it has not answered, `null` without one or where it cannot be read. */
    object?: ioBroker.Object | null;
    /** Whether state and object are still to be read (again). */
    awaits: { state: boolean; object: boolean };
    /** Whether its answers are of before the connection was lost. */
    stale?: boolean;
    timer?: ReturnType<typeof setTimeout>;
    /** Whether it is followed no more: an answer on its way counts for nothing then. */
    ended?: true;
    stop: () => void;
}

/** What a followed data point answered, once state and object are there. */
function reportOf({ state, confirmed, object }: Followed): DeviceReport | undefined {
    if (state === undefined || object === undefined) {
        return undefined;
    }
    const common = object?.common as ioBroker.StateCommon | undefined;
    const unit: unknown = common?.unit;
    return {
        state,
        ...(state && !state.ack && confirmed ? { confirmed } : {}),
        exists: object !== null,
        ...(typeof unit === 'string' && unit ? { unit } : {}),
        ...(common ? { common } : {}),
    };
}

/**
 * Follows the data points of the devices.
 *
 * @param connection - The host's connection.
 * @param onAnswers - Takes the answers whenever they change; the first ones gathered.
 * @returns The watch; it follows nothing yet.
 */
export function watchDevices(connection: HouseConnection, onAnswers: (answers: DeviceAnswers) => void): DeviceWatch {
    const followed = new Map<string, Followed>();
    let setAside: ReadonlySet<string> = new Set();
    let connected = true;
    let gathering: ReturnType<typeof setTimeout> | undefined;

    const isAwaited = ({ awaits }: Followed): boolean => awaits.state || awaits.object;
    const handOn = (): void => {
        clearTimeout(gathering);
        gathering = undefined;
        const stale = [...followed].filter(([, point]) => point.stale).map(([id]) => id);
        onAnswers({
            reports: Object.fromEntries([...followed].map(([id, point]) => [id, reportOf(point)])),
            current: connected && stale.every(id => setAside.has(id)),
            allCurrent: connected && !stale.length,
        });
    };
    /** Hands on at once when everything has answered, else gathered with what answers in the same moment. */
    const changed = (): void => {
        if (![...followed.values()].some(isAwaited)) {
            handOn();
        } else {
            gathering ??= setTimeout(handOn, GATHER_MS);
        }
    };

    const answer = (point: Followed, part: Partial<Pick<Followed, 'state' | 'object'>>): void => {
        if (point.ended) {
            return;
        }
        Object.assign(point, part);
        if ('state' in part && (!part.state || part.state.ack)) {
            point.confirmed = part.state ?? undefined;
        }
        point.awaits = {
            state: point.awaits.state && !('state' in part),
            object: point.awaits.object && !('object' in part),
        };
        if (!isAwaited(point)) {
            clearTimeout(point.timer);
            point.stale = false;
        }
        changed();
    };
    /** Waits for state and object of a data point, as long as an answer may take. */
    const expectAnswers = (point: Followed): void => {
        point.awaits = { state: true, object: true };
        clearTimeout(point.timer);
        point.timer = setTimeout(
            () =>
                answer(point, {
                    ...(point.awaits.state ? { state: null } : {}),
                    ...(point.awaits.object ? { object: null } : {}),
                }),
            ANSWER_TIMEOUT_MS,
        );
    };
    const readObject = (id: string, point: Followed): void => {
        connection.getObject(id).then(
            object => answer(point, { object: object ?? null }),
            () => answer(point, { object: null }),
        );
    };

    const start = (id: string): void => {
        const point: Followed = { awaits: { state: true, object: true }, stop: () => undefined };
        const onState = (_id: string, state: ioBroker.State | null | undefined): void =>
            answer(point, { state: state ?? null });
        const onObject = (_id: string, object: ioBroker.Object | null | undefined): void =>
            answer(point, { object: object ?? null });
        const silent = (): void => {
            if (point.awaits.state) {
                answer(point, { state: null });
            }
        };
        point.stop = () => {
            quietly(() => connection.unsubscribeState(id, onState));
            quietly(() => connection.unsubscribeObject(id, onObject));
        };
        followed.set(id, point);
        expectAnswers(point);
        connection.subscribeState(id, onState).then(silent, silent);
        quietly(() => connection.subscribeObject(id, onObject));
        readObject(id, point);
    };
    const end = (id: string, point: Followed): void => {
        point.ended = true;
        clearTimeout(point.timer);
        followed.delete(id);
        point.stop();
    };

    const onConnection = (now: boolean): void => {
        const lost = !connected || !now;
        connected = now;
        for (const [id, point] of followed) {
            point.stale ||= lost;
            if (lost) {
                point.confirmed = undefined;
            }
            if (now) {
                expectAnswers(point);
                connection.getState(id).then(
                    state => answer(point, { state: state ?? null }),
                    () => answer(point, { state: null }),
                );
                readObject(id, point);
            }
        }
        handOn();
    };
    connection.registerConnectionHandler(onConnection);

    return {
        follow: (ids, aside = []) => {
            const wanted = new Set(ids);
            setAside = new Set(aside);
            for (const [id, point] of [...followed]) {
                if (!wanted.has(id)) {
                    end(id, point);
                }
            }
            for (const id of wanted) {
                if (!followed.has(id)) {
                    start(id);
                }
            }
            changed();
        },
        stop: () => {
            clearTimeout(gathering);
            connection.unregisterConnectionHandler(onConnection);
            for (const [id, point] of [...followed]) {
                end(id, point);
            }
        },
    };
}
