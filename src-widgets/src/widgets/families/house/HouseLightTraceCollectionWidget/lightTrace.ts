/**
 * The lanes of the Lichtspur: when light burnt in a room, a window of it was open and the front door was not locked.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/lightTrace
 * @remarks
 * What is known of a device comes from two sources. What it has reported while the widget was there is known first-hand
 * ({@link observe}): a report tells its value and since when it has stood, so a window closed for days needs no
 * recording at all. Where that leaves a gap — before the last change, while the connection was lost — its recording
 * answers, read as the reports of now are (`stateInReport`): the stored Wertezuordnung alone, and no command is taken
 * for what the device did.
 *
 * Guard rail „no false reassurance“: a stretch of time nobody knows anything of has no state, it is never „off“. A lane
 * of several devices is at its good end only while every one of them is known to be (`together`). Pure.
 */
import type { DeviceStateOf, HouseDevice, HouseRoom } from '@/widgets/families/house/shared/deviceList';
import { stateInReport, type DeviceState } from '@/widgets/families/house/shared/houseSituation';
import type { RecordedPoint } from '@/widgets/families/house/shared/recording';
import { SHOWN_FIRST, together } from '@/widgets/families/house/shared/roomSituations';

/** A span of time, ms. */
export interface Span {
    readonly start: number;
    readonly end: number;
}

/** A stretch of time with one state; without one nobody knows. */
export interface Stretch<State extends DeviceState = DeviceState> {
    readonly from: number;
    readonly to: number;
    readonly state: State | undefined;
}

/** Stretches of time, oldest first; none lies over another. */
export type Track<State extends DeviceState = DeviceState> = readonly Stretch<State>[];

/** What became of the recording of a device. */
export type TrackRecording =
    | {
          readonly kind: 'read';
          readonly track: Track;
          /** Up to when it was read, whether or not it held anything. */
          readonly until: number;
      }
    /** It is not recorded, or its recording could not be read. */
    | { readonly kind: 'none' | 'failed' };

/** What is known of a device. */
export interface Known {
    /** What it has reported itself; the last stretch has no end while the connection stands. */
    readonly observed: Track;
    /** Its recording; none while it has not been read, or is not needed. */
    readonly recording?: TrackRecording;
}

/** Adds a stretch; it ends where the same state goes on. */
function add<State extends DeviceState>(track: Stretch<State>[], next: Stretch<State>): void {
    const last = track[track.length - 1];
    if (next.from >= next.to) {
        return;
    }
    if (last?.to === next.from && last.state === next.state) {
        track[track.length - 1] = { ...last, to: next.to };
    } else {
        track.push(next);
    }
}

/**
 * The recording of a device as stretches of its neutral states.
 *
 * @param device - The device.
 * @param points - The records, oldest first.
 * @param end - Up to when it was read.
 * @returns The stretches, from the first record on.
 */
export function recordedTrack(device: HouseDevice, points: readonly RecordedPoint[], end: number): Track {
    const track: Stretch[] = [];
    let confirmed: ioBroker.State | undefined;
    points.forEach(({ ts, value, command }, index) => {
        const state = { val: value ?? null, ack: !command, ts, lc: ts, q: 0, from: '' } as ioBroker.State;
        if (!command) {
            confirmed = state;
        }
        add(track, {
            from: ts,
            to: points[index + 1]?.ts ?? Math.max(ts, end),
            state: stateInReport(device, { state, confirmed }),
        });
    });
    return track;
}

/**
 * Takes what a device reports now.
 *
 * @param before - What it has reported so far.
 * @param report - What it reports.
 * @param report.state - Its neutral state; `undefined`: nothing readable.
 * @param report.since - When its value changed last.
 * @param now - The time.
 * @returns What it has reported; the same track when that is nothing new.
 */
export function observe(
    before: Track,
    { state, since }: { readonly state: DeviceState | undefined; readonly since?: number },
    now: number,
): Track {
    const last = before[before.length - 1];
    if (last && last.to === Infinity && last.state === state) {
        return before;
    }
    const from = since && since <= now ? since : now;
    const track: Stretch[] = [];
    for (const stretch of before) {
        add(track, { ...stretch, to: Math.min(stretch.to, from) });
    }
    track.push({ from, to: Infinity, state });
    return track;
}

/**
 * Ends what a device has reported: the connection is lost, and nobody hears it any more.
 *
 * @param before - What it has reported so far.
 * @param now - The time.
 * @returns What it has reported; the same track when that has ended already.
 */
export const unobserved = (before: Track, now: number): Track =>
    before.some(({ to }) => to === Infinity)
        ? before.map(stretch => (stretch.to === Infinity ? { ...stretch, to: Math.max(stretch.from, now) } : stretch))
        : before;

/** The stretch of a track at each of some ascending moments. */
function reader<State extends DeviceState>(track: Track<State>): (at: number) => Stretch<State> | undefined {
    let index = 0;
    return at => {
        while (index < track.length && track[index].to <= at) {
            index++;
        }
        return index < track.length && track[index].from <= at ? track[index] : undefined;
    };
}

/**
 * Lays tracks over one another.
 *
 * @param tracks - The tracks.
 * @param span - The span of time.
 * @param span.start - Its start.
 * @param span.end - Its end.
 * @param pick - The state from the stretches of a moment, one for each track; `undefined` where it has none.
 * @returns The track over the whole span.
 */
function overlaid<State extends DeviceState>(
    tracks: readonly Track[],
    { start, end }: Span,
    pick: (stretches: readonly (Stretch | undefined)[]) => State | undefined,
): Track<State> {
    const changes = tracks.flatMap(track => track.flatMap(({ from, to }) => [from, to]));
    const moments = [start, ...new Set(changes.filter(at => at > start && at < end))].sort((a, b) => a - b);
    const read = tracks.map(track => reader(track));
    const track: Stretch<State>[] = [];
    moments.forEach((from, index) =>
        add(track, { from, to: moments[index + 1] ?? end, state: pick(read.map(at => at(from))) }),
    );
    return track;
}

/**
 * Whether the recording of a device is still to be read: there is a gap in what is known of the span.
 *
 * @param known - What is known of the device.
 * @param known.observed - What it has reported itself.
 * @param known.recording - Its recording.
 * @param span - The span of time.
 * @param span.start - Its start.
 * @param span.end - Its end.
 * @returns Whether it is.
 */
export function needsRecording({ observed, recording }: Known, { start, end }: Span): boolean {
    let covered = recording?.kind === 'read' ? Math.max(start, recording.until) : start;
    for (const { from, to } of observed) {
        if (from > covered) {
            return true;
        }
        covered = Math.max(covered, to);
    }
    return covered < end;
}

/** Why a stretch of time is not known: the device is not recorded, or its recording could not be read (yet). */
export type Silence = 'none' | 'failed' | 'loading';

/** A device part of whose day is not known. */
export interface Gap {
    readonly device: HouseDevice;
    readonly why: Silence;
}

/** A lane. */
export interface Lane {
    /** The id of the room; empty for what has none, and for the front door. */
    readonly id: string;
    readonly kind: 'room' | 'roomless' | 'door';
    /** The name of the room. */
    readonly name?: string;
    /** When light burnt; none without a lamp. */
    readonly light?: Track<DeviceStateOf<'light'>>;
    /** When a window was open; none without a window. */
    readonly window?: Track<DeviceStateOf<'window'>>;
    /** When the front door was not locked. */
    readonly door?: Track<DeviceStateOf<'lock'>>;
    /** Its devices part of whose day is not known. */
    readonly gaps: readonly Gap[];
    /** Why it has not all to show of any of its devices; none while it has of one. */
    readonly silent?: Silence;
}

/** The devices a lane is made of. */
const LANE_KINDS: readonly string[] = ['light', 'window', 'lock'] satisfies HouseDevice['kind'][];

/**
 * Whether a device belongs into a lane.
 *
 * @param device - The device.
 * @returns Whether it does.
 */
export const isTraced = (device: HouseDevice): boolean => LANE_KINDS.includes(device.kind);

/** Why nothing is known of a device over the span; `undefined` where something is. */
function silenceOf(known: Known, span: Span): Silence | undefined {
    if (known.recording?.kind === 'read' || !needsRecording(known, span)) {
        return undefined;
    }
    return known.recording?.kind ?? 'loading';
}

/**
 * The lanes of the house.
 *
 * @param rooms - The rooms, in their order.
 * @param known - What is known of each device.
 * @param span - The span of time.
 * @returns A lane for every room with a lamp or a window, one for those without a room, one for the front door.
 */
export function lanesOf(
    rooms: readonly HouseRoom[],
    known: ReadonlyMap<HouseDevice, Known>,
    span: Span,
): readonly Lane[] {
    const ids = new Set(rooms.map(({ id }) => id));
    const devices = [...known].filter(([device]) => isTraced(device));
    const laneOf = (
        about: Pick<Lane, 'id' | 'kind' | 'name'>,
        belongs: (device: HouseDevice) => boolean,
    ): readonly Lane[] => {
        const own = devices.filter(([device]) => belongs(device));
        if (!own.length) {
            return [];
        }
        const trackOf = <State extends DeviceState>(
            kind: HouseDevice['kind'],
            order: readonly State[],
        ): Track<State> | undefined => {
            const ofKind = own.filter(([device]) => device.kind === kind);
            return ofKind.length
                ? overlaid(
                      ofKind.flatMap(([, { observed, recording }]) => [
                          observed,
                          recording?.kind === 'read' ? recording.track : [],
                      ]),
                      span,
                      stretches =>
                          together(
                              // What a device has reported itself counts before its recording.
                              ofKind.map((_, index) => (stretches[2 * index] ?? stretches[2 * index + 1])?.state),
                              order,
                          ),
                  )
                : undefined;
        };
        const light = trackOf('light', SHOWN_FIRST.light);
        const window = trackOf('window', SHOWN_FIRST.window);
        const door = trackOf('lock', ['unlocked', 'locked'] as const);
        const gaps = own.flatMap(([device, one]) => {
            const why = silenceOf(one, span);
            return why ? [{ device, why }] : [];
        });
        const silent =
            gaps.length === own.length
                ? (['loading', 'failed', 'none'] as const).find(silence => gaps.some(({ why }) => why === silence))
                : undefined;
        return [
            {
                ...about,
                ...(light && { light }),
                ...(window && { window }),
                ...(door && { door }),
                gaps,
                ...(silent && { silent }),
            },
        ];
    };
    const inRoom = ({ kind }: HouseDevice): boolean => kind !== 'lock';
    return [
        ...rooms.flatMap(({ id, name }) =>
            laneOf({ id, kind: 'room', name }, device => inRoom(device) && device.room === id),
        ),
        ...laneOf({ id: '', kind: 'roomless' }, device => inRoom(device) && !ids.has(device.room)),
        ...laneOf({ id: '', kind: 'door' }, ({ kind }) => kind === 'lock'),
    ];
}

/** The lanes that are open in a moment, and those nobody knows of. */
export interface MomentOfKind {
    readonly open: readonly Lane[];
    readonly unknown: readonly Lane[];
}

/** What the lanes say of a moment. */
export interface Moment {
    readonly light: MomentOfKind;
    /** Windows open or tilted. */
    readonly window: MomentOfKind;
    /** The front door; none without a lock. */
    readonly door?: DeviceStateOf<'lock'> | 'unknown';
}

/** The state of a track in a moment; at its end the last one. */
const stateAt = <State extends DeviceState>(track: Track<State>, at: number): State | undefined =>
    (track.find(({ to }) => at < to) ?? track[track.length - 1])?.state;

/**
 * What the lanes say of a moment.
 *
 * @param lanes - The lanes.
 * @param at - The moment.
 * @returns Where light burnt, which windows were open and whether the front door was locked.
 */
export function momentOf(lanes: readonly Lane[], at: number): Moment {
    const ofKind = (kind: 'light' | 'window', closed: DeviceState): MomentOfKind => {
        const found = lanes.flatMap(lane => {
            const track = lane[kind];
            return track ? [{ lane, state: stateAt<DeviceState>(track, at) }] : [];
        });
        const lanesWith = (is: (state: DeviceState | undefined) => boolean): readonly Lane[] =>
            found.filter(({ state }) => is(state)).map(({ lane }) => lane);
        return {
            open: lanesWith(state => state !== undefined && state !== closed),
            unknown: lanesWith(state => state === undefined),
        };
    };
    const door = lanes.find(lane => lane.door)?.door;
    return {
        light: ofKind('light', 'off'),
        window: ofKind('window', 'closed'),
        ...(door && { door: stateAt(door, at) ?? 'unknown' }),
    };
}
