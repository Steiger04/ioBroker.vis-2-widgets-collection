/**
 * What a data point's object says of its values: the Wertezuordnung a pick prefills, and the form in which the
 * window lets it be changed (ADR-0120).
 *
 * @module widgets/families/house/shared/deviceRecognition
 * @remarks
 * Two things make it clear, and nothing else does: a boolean whose role names the Geräteart (by the convention of
 * the ioBroker roles, and of the names they had before, `true` is on, open, smoke, unlocked), and a value list every label of which
 * is known. Anything else stays without a mapping, for the user to set: a device whose values nobody has assigned
 * reads as „meldet nichts Lesbares“, never as closed.
 *
 * Used when a data point is chosen, never at runtime — but for a lock: whether its object says the same as what is
 * stored decides whether it may be operated ({@link followsFromObject}). Pure.
 */
import { mappingOfEncoding } from '@/widgets/families/shared/mappingEncoding';
import { booleanMapping, type MappingShape, type ValueMapping } from '@/widgets/families/shared/valueMapping';
import { DEVICE_STATES, type DeviceStateOf, type DimmerRule, type MappedKind, type WeatherState } from './deviceList';

/** A state of any Geräteart. */
type AnyState = DeviceStateOf<MappedKind>;

/** What is stored with a device: a Wertezuordnung, or the rule of a dimmer. */
export type DeviceMapping = ValueMapping<AnyState> | DimmerRule;

/** What says what the values of a Geräteart mean. */
interface KindKnowledge {
    /** The roles of a boolean that reports it, compared exactly. */
    readonly roles: readonly string[];
    /** The state `true` and the state `false` stand for under those roles. */
    readonly boolean: readonly [whenTrue: AnyState, whenFalse: AnyState];
    /**
     * The labels of value lists; `none` for one that is known to say nothing of the state, so its value
     * reads as „meldet nichts Lesbares“.
     */
    readonly labels: readonly (readonly [label: string, state: AnyState | 'none'])[];
}

const KNOWLEDGE: Readonly<Record<MappedKind, KindKnowledge>> = {
    light: {
        roles: ['switch', 'switch.light', 'state.light', 'sensor.light', 'switch.power'],
        boolean: ['on', 'off'],
        labels: [
            ['ON', 'on'],
            ['OFF', 'off'],
        ],
    },
    window: {
        roles: ['sensor.window', 'state.window', 'value.window', 'sensor.door', 'state.door'],
        boolean: ['open', 'closed'],
        labels: [
            ['CLOSED', 'closed'],
            ['TILTED', 'tilted'],
            ['OPEN', 'open'],
        ],
    },
    smoke: {
        roles: [
            'sensor.alarm.fire',
            'indicator.alarm.fire',
            'state.alarm.fire',
            'sensor.fire',
            'state.fire',
            'indicator.fire',
        ],
        boolean: ['smoke', 'clear'],
        labels: [
            ['IDLE_OFF', 'clear'],
            ['PRIMARY_ALARM', 'smoke'],
            ['SECONDARY_ALARM', 'smoke'],
            // The detector sounds as a burglar alarm: no word about smoke.
            ['INTRUSION_ALARM', 'none'],
        ],
    },
    lock: {
        roles: ['sensor.lock', 'switch.lock', 'switch.lock.door'],
        boolean: ['unlocked', 'locked'],
        labels: [
            ['LOCKED', 'locked'],
            ['UNLOCKED', 'unlocked'],
            ['UNKNOWN', 'none'],
        ],
    },
};

/** The roles of a number that is the brightness of a lamp: above 0 is on. */
const DIMMER_ROLES: readonly string[] = ['level.dimmer', 'level.brightness', 'value.dimmer'];

/** The shape of a boolean data point of a Geräteart: its two states, `true` the first of them. */
const booleanShapeOf = (kind: MappedKind): MappingShape<AnyState> & { readonly trueKey: AnyState } => {
    const states = KNOWLEDGE[kind].boolean;
    return { keys: DEVICE_STATES[kind].filter(key => states.includes(key)), additions: [], trueKey: states[0] };
};

/**
 * The Wertezuordnung a data point prefills for a Geräteart.
 *
 * @param kind - The Geräteart.
 * @param common - The `common` of the data point; `undefined` without one.
 * @returns The mapping; `undefined` when the object does not say what its values mean.
 */
export function recogniseMapping(
    kind: MappedKind,
    common: ioBroker.StateCommon | undefined,
): DeviceMapping | undefined {
    if (!common) {
        return undefined;
    }
    const { roles, labels } = KNOWLEDGE[kind];
    const { role, type } = common;
    if (kind === 'light' && type === 'number' && DIMMER_ROLES.includes(role)) {
        return { dimmer: true };
    }
    if (type === 'boolean') {
        return roles.includes(role) ? booleanMapping(booleanShapeOf(kind), false) : undefined;
    }
    const shape: MappingShape<AnyState | 'none'> = { keys: DEVICE_STATES[kind], additions: [] };
    return mappingOfEncoding({ kind: 'labels', labels }, shape, common);
}

/**
 * The Wertezuordnung a data point prefills for the weather. Only a rain sensor says what its values mean; the codes of
 * a weather adapter are its own.
 *
 * @param common - The `common` of the data point; `undefined` without one.
 * @returns The mapping; `undefined` when the object does not say what its values mean.
 */
export const recogniseWeather = (common: ioBroker.StateCommon | undefined): ValueMapping<WeatherState> | undefined =>
    common?.type === 'boolean' && common.role === 'sensor.rain' ? { clear: [false], rain: [true] } : undefined;

/** A mapping with its keys in the order of the shape. */
const inOrder = (
    mapping: ValueMapping<AnyState> | undefined,
    { keys }: MappingShape<AnyState>,
): Record<string, unknown> => Object.fromEntries(keys.map(key => [key, mapping?.[key]]));

/** Whether two mappings of a Geräteart mean the same, whatever the order and the type of their values. */
function meansTheSame(kind: MappedKind, one: DeviceMapping, other: DeviceMapping): boolean {
    const meaning = (of: DeviceMapping): string =>
        JSON.stringify('dimmer' in of ? of : DEVICE_STATES[kind].map(state => (of[state] ?? []).map(String).sort()));
    return meaning(one) === meaning(other);
}

/**
 * Whether the data point itself says what a mapping says.
 *
 * @param kind - The Geräteart.
 * @param mapping - The mapping; none says nothing.
 * @param common - The `common` of the data point.
 * @returns Whether its object names the same meaning; `false` where it names none.
 */
export function followsFromObject(
    kind: MappedKind,
    mapping: DeviceMapping | undefined,
    common: Partial<ioBroker.StateCommon> | undefined,
): boolean {
    const recognised = recogniseMapping(kind, common as ioBroker.StateCommon | undefined);
    return !!mapping && !!recognised && meansTheSame(kind, mapping, recognised);
}

/**
 * Whether a mapping says something else than the data point itself.
 *
 * @param kind - The Geräteart.
 * @param mapping - The mapping; none says nothing.
 * @param common - The `common` of the data point.
 * @returns Whether they differ; `false` where the object does not say what its values mean.
 */
export function isOtherwiseMapped(
    kind: MappedKind,
    mapping: DeviceMapping | undefined,
    common: ioBroker.StateCommon,
): boolean {
    const recognised = recogniseMapping(kind, common);
    return !!mapping && !!recognised && !meansTheSame(kind, mapping, recognised);
}

/**
 * The form in which the mapping of a data point is changed. A boolean one that is mapped is turned around with
 * „Wert umkehren“; until it is mapped, the user says for each state which value it is.
 *
 * @param kind - The Geräteart.
 * @param type - The type of the data point, as far as it is known.
 * @param mapping - The current mapping.
 * @returns The shape.
 */
export function mappingShapeFor(
    kind: MappedKind,
    type: string | undefined,
    mapping: ValueMapping<AnyState> | undefined,
): MappingShape<AnyState> {
    if (type !== 'boolean') {
        return { keys: DEVICE_STATES[kind], additions: [] };
    }
    const shape = booleanShapeOf(kind);
    const isWhole = [false, true].some(
        inverted => JSON.stringify(inOrder(mapping, shape)) === JSON.stringify(booleanMapping(shape, inverted)),
    );
    return isWhole ? shape : { keys: shape.keys, additions: [] };
}
