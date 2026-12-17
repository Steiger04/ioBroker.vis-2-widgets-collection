/**
 * The word of a device (ADR-0147): what it has said itself at a data point, never what it was told there. The one place a
 * report is read, for the devices of the house, the garden, the weather and what was recorded of them.
 *
 * @module widgets/families/house/shared/deviceWord
 * @remarks
 * Guard rail „no false reassurance“: a value without `ack` is a command somebody has given. Whether it counts all the
 * same depends on who speaks, and {@link ruleAt} is the whole of it:
 *
 * - A lock has said only what it has confirmed.
 * - A lamp does the same, but one that has confirmed nothing is heard as it was told, so that it can be operated; that it
 *   is so goes with its word (`unconfirmed`).
 * - The valve, the rest and the queue of a Beet count when confirmed. At a data point of the user's own nobody ever
 *   confirms a value, so there it is the report, unless the Beet is told something there.
 * - A mower has said only what it has confirmed where it takes its commands, also where nobody ever does.
 * - Everything else measures and is told nothing: what stands there is its report.
 *
 * Pure.
 */
import type { VisRxWidgetStateValues } from '@iobroker/types-vis-2';

import { readDataPoint } from '@/widgets/families/shared/dataPointReading';
import type { DeviceValue } from '@/widgets/families/shared/valueMapping';
import type { ListedDevice } from './deviceList';
import type { DeviceReport, DeviceReports } from './deviceReports';
import type { BedDevice } from './gardenDevices';

/** Who speaks at a data point: a device of the list, or the weather. */
export type Speaker = ListedDevice | { readonly kind: 'weather' };

/** What a device has said at a data point. */
export type DeviceWord =
    /** The data point has not answered yet. */
    | { readonly kind: 'pending' }
    /** Nothing that can be read: no object, no value, nothing confirmed, not reported yet. */
    | {
          readonly kind: 'silent';
          /** What stands there all the same, such as the substitute value of a device that has not reported yet. */
          readonly said?: ioBroker.State;
      }
    | {
          readonly kind: 'reported';
          readonly value: DeviceValue;
          /** When the value last changed (ms). */
          readonly since?: number;
          /** The unit its object names. */
          readonly unit?: string;
          /** The state it is read from. */
          readonly said: ioBroker.State;
          /** Whether it is only what a lamp was told: it has confirmed nothing. */
          readonly unconfirmed?: true;
      };

/** Whether a value nobody has confirmed counts: always, never, or until something is confirmed. */
type Rule = 'counts' | 'never' | 'untilConfirmed';

/** Where users and scripts keep states of their own: nobody confirms a value there. */
const OWN_STATES = ['0_userdata.', 'javascript.'] as const;

/** Whether a data point is one of the user's own. */
const isOwnState = (oid: string): boolean => OWN_STATES.some(start => oid.startsWith(start));

/**
 * The data points a Beet is told something at.
 *
 * @param bed - The Beet.
 * @param bed.start - What starts its water.
 * @param bed.stop - What stops it.
 * @returns Their ids.
 */
export const toldAt = ({ start, stop }: BedDevice): readonly string[] =>
    [start?.oid, stop?.oid].filter(oid => oid !== undefined);

/** Whether a value nobody has confirmed counts as the word of a device at a data point. */
function ruleAt(speaker: Speaker, oid: string): Rule {
    switch (speaker.kind) {
        case 'lock':
            return 'never';
        case 'light':
            return isOwnState(oid) ? 'counts' : 'untilConfirmed';
        case 'bed': {
            const { moisture, valve } = speaker;
            const measures = oid === moisture?.oid && oid !== valve?.oid;
            return measures || (isOwnState(oid) && !toldAt(speaker).includes(oid)) ? 'counts' : 'never';
        }
        case 'mower': {
            const { go, dock } = speaker;
            return [go?.oid, go?.duration?.oid, dock?.oid].includes(oid) ? 'never' : 'counts';
        }
        default:
            return 'counts';
    }
}

/**
 * Hears a device in one report, of now or of any time: recorded ones are read like those of now.
 *
 * @param speaker - Who speaks.
 * @param oid - The data point.
 * @param report - What it held.
 * @returns What the device has said.
 */
export function wordIn(
    speaker: Speaker,
    oid: string,
    report: Pick<DeviceReport, 'state' | 'confirmed' | 'unit'>,
): DeviceWord {
    const { state, confirmed, unit } = report;
    const rule = ruleAt(speaker, oid);
    const isWord = !state || state.ack || rule === 'counts';
    const said = isWord ? state : (confirmed ?? (rule === 'untilConfirmed' ? state : undefined));
    if (!said) {
        return { kind: 'silent' };
    }
    const values = {
        [`${oid}.val`]: said.val,
        [`${oid}.q`]: said.q ?? 0,
        [`${oid}.lc`]: said.lc,
        [`${oid}.ts`]: said.ts,
    } as VisRxWidgetStateValues;
    const point = readDataPoint(values, oid);
    return point.kind !== 'reported'
        ? { kind: 'silent', said }
        : {
              kind: 'reported',
              value: point.value,
              said,
              ...(point.lc === undefined ? {} : { since: point.lc }),
              ...(unit === undefined ? {} : { unit }),
              ...(!said.ack && rule === 'untilConfirmed' ? { unconfirmed: true } : {}),
          };
}

/**
 * Hears a device at one of its data points.
 *
 * @param speaker - Who speaks.
 * @param oid - The data point.
 * @param reports - What the data points have answered so far.
 * @returns What the device has said.
 */
export function wordOf(speaker: Speaker, oid: string, reports: DeviceReports): DeviceWord {
    const report = reports[oid];
    if (!report) {
        return { kind: 'pending' };
    }
    return report.exists ? wordIn(speaker, oid, report) : { kind: 'silent' };
}
