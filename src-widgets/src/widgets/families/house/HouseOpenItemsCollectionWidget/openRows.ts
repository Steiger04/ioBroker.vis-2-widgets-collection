/**
 * The rows of the widget „Noch offen“: smoke first, then what is open in the order of the family, last what can
 * not be relied on.
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/openRows
 * @remarks
 * What is open and what is readable comes from the Lage des Hauses (`houseSituation`); here it only gets its words. A
 * row is named after its room, after the device itself where the room has more of its kind, so that two lamps of a room
 * are told apart. A device that was open a moment ago keeps its place while it lingers. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { formatSince } from '@/widgets/families/shared/momentText';
import type { DeviceKind, DeviceList } from '@/widgets/families/house/shared/deviceList';
import { OPEN_KINDS, type DeviceSituation, type HouseSituation } from '@/widgets/families/house/shared/houseSituation';
import { KIND_LOOKS } from '@/widgets/families/house/shared/setup/deviceKinds';
import { STATE_LABELS } from '@/widgets/families/house/shared/stateLabels';

/** A row of the list. */
export interface OpenRow {
    /** The id of its device. */
    readonly id: string;
    readonly kind: DeviceKind;
    /** What it is in the list for; `settled`: no longer open, it lingers. */
    readonly because: 'smoke' | 'open' | 'unreadable' | 'unconfirmed' | 'settled';
    readonly title: string;
    readonly detail: string;
    /** The id of its room. */
    readonly room?: string;
}

/** What the rows are written with, beyond the house. */
export interface OpenRowsInput {
    /** The current time (ms). */
    readonly now: number;
    readonly lang: string;
    /** The ids of the devices that did not do what they were told. */
    readonly silent: ReadonlySet<string>;
    /** The ids of the devices that keep their row though they are no longer open. */
    readonly lingering: ReadonlySet<string>;
}

/** The house the rows are of. */
export interface ListedHouse {
    readonly list: Pick<DeviceList, 'emergencyNumber'>;
    readonly situation: HouseSituation;
}

/** How a row is named after its room. */
const IN_ROOM: Readonly<Record<Exclude<DeviceKind, 'lock'>, string>> = {
    window: 'house_reihe_fenster',
    light: 'house_reihe_licht',
    smoke: 'house_reihe_rauchmelder',
    temperature: 'house_reihe_temperatur',
};

/** How far a value may have changed ahead of this device's clock before the moment is not believed (ms). */
const CLOCK_SKEW = 5 * 60_000;

/** The name of a row, and the room where the name does not say it. */
interface RowName {
    readonly title: string;
    readonly room?: string;
}

/** The room of a device by its name; empty without one. */
const roomOf = ({ room }: DeviceSituation): string => room?.name.trim() ?? '';

/**
 * How every device of the house is named in a row, open or not: a row keeps its name whatever the others do.
 *
 * @param devices - The devices.
 * @returns The names by the id of the device.
 */
function rowNames(devices: readonly DeviceSituation[]): ReadonlyMap<string, RowName> {
    const nameOf = ({ device }: DeviceSituation): string =>
        device.name.trim() || translate(KIND_LOOKS[device.kind].label);
    return new Map(
        devices.map(one => {
            const { kind, id } = one.device;
            const room = roomOf(one);
            const ofKind = devices.filter(({ device }) => device.kind === kind);
            const inRoom = ofKind.filter(other => roomOf(other) === room);
            if (kind === 'lock' && ofKind.length === 1) {
                return [id, { title: translate('house_haustuer') }];
            }
            if (kind !== 'lock' && room && inRoom.length === 1) {
                return [id, { title: translate(IN_ROOM[kind], room) }];
            }
            const name = nameOf(one);
            const namesakes = inRoom.filter(other => nameOf(other) === name);
            const title = namesakes.length > 1 ? `${name} ${namesakes.indexOf(one) + 1}` : name;
            return [id, { title, ...(room ? { room } : {}) }];
        }),
    );
}

/**
 * The state of a device with since when it holds.
 *
 * @param one - The device.
 * @param one.state - Its state.
 * @param one.since - When its value last changed (ms).
 * @param now - The current time (ms).
 * @param lang - The language.
 * @returns The text; without a moment where nobody knows it, or where it is still to come.
 */
function stateSince({ state, since }: DeviceSituation, now: number, lang: string): string {
    const label = translate(STATE_LABELS[state as keyof typeof STATE_LABELS]);
    return since !== undefined && since > 0 && since <= now + CLOCK_SKEW
        ? translate('house_zustand_seit', label, formatSince(since, now, lang))
        : label;
}

/**
 * The rows of the list.
 *
 * @param house - The house.
 * @param house.list - Its device list.
 * @param house.situation - Its Lage.
 * @param input - What they are written with.
 * @param input.now - The current time (ms).
 * @param input.lang - The language.
 * @param input.silent - The devices that did not do what they were told.
 * @param input.lingering - The devices that keep their row.
 * @returns The rows.
 */
export function openRows({ list, situation }: ListedHouse, { now, lang, silent, lingering }: OpenRowsInput): OpenRow[] {
    const { devices, open, smoke, unreadable, unconfirmed } = situation;
    const names = rowNames(devices);
    const rowOf = (one: DeviceSituation, because: OpenRow['because'], state: string): OpenRow => {
        const { id, kind } = one.device;
        const { title, room } = names.get(id)!;
        return {
            id,
            kind,
            because,
            title,
            detail: [
                ...(room ? [room] : []),
                ...(silent.has(id) && because !== 'settled' ? [translate('house_keine_reaktion')] : []),
                state,
            ].join(' · '),
            ...(one.room ? { room: one.room.id } : {}),
        };
    };
    const placeOf = (one: DeviceSituation): string => roomOf(one) || one.device.name.trim();
    const places = smoke.map(placeOf);
    return [
        // One row for a place, however many detectors it has.
        ...smoke
            .filter((_one, index) => places.indexOf(places[index]) === index)
            .map(one => ({
                ...rowOf(one, 'smoke', ''),
                title: placeOf(one) ? translate('house_rauch_in', placeOf(one)) : translate('house_rauch'),
                detail: translate('house_rauch_anweisung', list.emergencyNumber),
            })),
        ...OPEN_KINDS.flatMap(kind => devices.filter(({ device }) => device.kind === kind)).flatMap(one => {
            if (open.includes(one)) {
                return [rowOf(one, 'open', stateSince(one, now, lang))];
            }
            return lingering.has(one.device.id) && !unconfirmed.includes(one) && one.state !== undefined
                ? [rowOf(one, 'settled', translate(STATE_LABELS[one.state as keyof typeof STATE_LABELS]))]
                : [];
        }),
        ...unreadable.map(one => rowOf(one, 'unreadable', translate('house_nichts_lesbares'))),
        ...unconfirmed.map(one =>
            rowOf(one, 'unconfirmed', [translate(STATE_LABELS.off), translate('house_nicht_bestaetigt')].join(' · ')),
        ),
    ];
}
