/**
 * Following what the devices of the house did in the last day: what they report, and where that leaves a gap their
 * recording.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/houseTrace
 * @remarks
 * A recording is read once: from then on the reports of the device go on from it. It is read again only after the
 * connection was lost and the device changed meanwhile, and tried again after {@link AGAIN_MS} when it could not be
 * read. The recordings are read {@link AT_A_TIME} at a time: a history instance answers one after the other, and each
 * answer has its own time limit. After one that failed all others are asked for at once, so an instance that does not
 * run is told after two time limits, however many devices it has.
 *
 * Reads only. No React.
 */
import { pickAutoInstance } from '@/core/history/historyFetcher';
import type { HouseDevice } from '@/widgets/families/house/shared/deviceList';
import type { DeviceSituation } from '@/widgets/families/house/shared/houseSituation';
import { readRecording, type RecordingConnection } from '@/widgets/families/house/shared/recording';
import { DAY, MINUTE } from '@/widgets/families/shared/durations';
import { isTraced, needsRecording, observe, recordedTrack, unobserved, type Known, type Span } from './lightTrace';

/** How many recordings are read at a time. */
const AT_A_TIME = 6;

/** When a recording that could not be read is tried again (ms). */
const AGAIN_MS = 10 * MINUTE;

/** How long what was read is gathered before it is handed on together (ms). */
const GATHER_MS = 100;

/** What is known of the devices, and when. */
export interface TraceKnown {
    readonly known: ReadonlyMap<HouseDevice, Known>;
    readonly at: number;
}

/** Follows the devices. */
export interface HouseTrace {
    /** Takes what the devices report now, and whether that is of now: whether the connection stands. */
    readonly take: (devices: readonly DeviceSituation[], current: boolean) => void;
    readonly stop: () => void;
}

/** One device that is followed. */
interface Traced {
    device: HouseDevice;
    known: Known;
    /** Whether its data point can be asked for its recording. */
    recorded: boolean;
    reading?: true;
    /** When its recording could not be read. */
    failedAt?: number;
}

/** The last day. */
const lastDay = (now: number): Span => ({ start: now - DAY, end: now });

/** What a device is followed by: a new Wertezuordnung reads everything anew. */
const keyOf = ({ id, kind, oid, ...device }: HouseDevice): string =>
    JSON.stringify([id, kind, oid, 'mapping' in device ? device.mapping : undefined]);

/** Whether there is a recording to ask for; else why not. */
function sourceOf({ device, common }: DeviceSituation): 'recorded' | 'none' | 'failed' {
    if (!device.oid) {
        return 'none';
    }
    // Without its object nobody knows whether it is recorded.
    return common ? (pickAutoInstance({ common }) ? 'recorded' : 'none') : 'failed';
}

/** That there is no recording to read, and why; the same object while that stays so. */
const unread = (before: Known['recording'], kind: 'none' | 'failed'): Known['recording'] =>
    before?.kind === kind ? before : { kind };

/**
 * Follows the devices of the house.
 *
 * @param connection - The host's connection.
 * @param onKnown - Takes what is known whenever it changes; what was read gathered.
 * @returns The trace; it follows nothing yet.
 */
export function followTrace(connection: RecordingConnection, onKnown: (trace: TraceKnown) => void): HouseTrace {
    let followed = new Map<string, Traced>();
    let connected = false;
    let active = true;
    let gathering: ReturnType<typeof setTimeout> | undefined;
    let handed = false;

    const isReading = (): boolean => [...followed.values()].some(({ reading }) => reading);
    const handOn = (): void => {
        clearTimeout(gathering);
        gathering = undefined;
        handed = true;
        if (active) {
            onKnown({
                known: new Map([...followed.values()].map(({ device, known }) => [device, known])),
                at: Date.now(),
            });
        }
    };

    const read = async (one: Traced): Promise<void> => {
        one.reading = true;
        const span = lastDay(Date.now());
        const { device } = one;
        const recording = await readRecording(connection, device.oid, span);
        one.reading = undefined;
        one.failedAt = recording.kind === 'failed' ? Date.now() : undefined;
        one.recorded = recording.kind !== 'none';
        if (recording.kind === 'read') {
            one.known = {
                ...one.known,
                recording: {
                    kind: 'read',
                    track: recordedTrack(device, recording.points, span.end),
                    until: span.end,
                },
            };
        } else if (one.known.recording?.kind !== 'read') {
            // What was read before still tells more than a read that failed.
            one.known = { ...one.known, recording: { kind: recording.kind } };
        }
        readNext();
        if (isReading()) {
            gathering ??= setTimeout(handOn, GATHER_MS);
        } else {
            handOn();
        }
    };
    /** Asks for the recordings that are needed, as many as may be read at a time. */
    function readNext(): void {
        if (!active || !connected) {
            return;
        }
        const now = Date.now();
        const all = [...followed.values()];
        let free = all.some(({ failedAt }) => failedAt !== undefined)
            ? Infinity
            : AT_A_TIME - all.filter(({ reading }) => reading).length;
        for (const one of all) {
            const waits = one.reading || (one.failedAt !== undefined && now - one.failedAt < AGAIN_MS);
            if (free > 0 && one.recorded && !waits && needsRecording(one.known, lastDay(now))) {
                free--;
                void read(one);
            }
        }
    }
    const again = setInterval(readNext, MINUTE);

    return {
        take: (devices, current) => {
            const now = Date.now();
            const { start } = lastDay(now);
            connected = current;
            const before = followed;
            let changed = false;
            followed = new Map(
                devices
                    .filter(({ device }) => isTraced(device))
                    .map(situation => {
                        const { device, pending } = situation;
                        const one: Traced = followed.get(keyOf(device)) ?? {
                            device,
                            known: { observed: [] },
                            recorded: false,
                        };
                        const { observed, recording } = one.known;
                        changed ||= one.device !== device;
                        one.device = device;
                        if (!current) {
                            one.known = { ...one.known, observed: unobserved(observed, now) };
                        } else if (!pending) {
                            const source = sourceOf(situation);
                            one.recorded = source === 'recorded';
                            const kept =
                                recording?.kind === 'read' || (one.recorded && one.failedAt !== undefined)
                                    ? recording
                                    : undefined;
                            const told = kept ?? (source === 'recorded' ? undefined : unread(recording, source));
                            one.known = {
                                observed: observe(
                                    observed.some(({ to }) => to <= start)
                                        ? observed.filter(({ to }) => to > start)
                                        : observed,
                                    situation,
                                    now,
                                ),
                                ...(told && { recording: told }),
                            };
                        }
                        changed ||=
                            !before.has(keyOf(device)) ||
                            one.known.observed !== observed ||
                            one.known.recording !== recording;
                        return [keyOf(device), one];
                    }),
            );
            readNext();
            // Most reports of a house are of devices that leave no trace.
            if (changed || !handed || followed.size !== before.size) {
                handOn();
            }
        },
        stop: () => {
            active = false;
            clearTimeout(gathering);
            clearInterval(again);
        },
    };
}
