/**
 * The rows of the widget „Noch offen“: smoke first, then water that should not run, then what is open in the order of
 * the family, last what can not be relied on.
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/openRows
 * @remarks
 * What is open and what is readable comes from the Lage des Hauses (`houseSituation`); here it only gets its words. A
 * row is named after its room, after the device itself where the room has more of its kind, so that two lamps of a room
 * are told apart. A device that was open a moment ago keeps its place while it lingers.
 *
 * Water goes by the valves nobody may overlook (`valves`): one that runs as it should is none of the list. It is off only
 * once its valve has said so. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { formatSince } from '@/widgets/families/shared/momentText';
import type { DeviceList, HouseKind } from '@/widgets/families/house/shared/deviceList';
import { OPEN_KINDS, type DeviceSituation, type HouseSituation } from '@/widgets/families/house/shared/houseSituation';
import type { BedSituation, GardenSituation } from '@/widgets/families/house/shared/gardenSituation';
import { gardenName } from '@/widgets/families/house/shared/gardenTexts';
import { KIND_LOOKS } from '@/widgets/families/house/shared/kindLooks';
import { STATE_LABELS } from '@/widgets/families/house/shared/stateLabels';
import type { OpenValve } from '@/widgets/families/house/shared/valves';

/** A row of the list. */
export interface OpenRow {
    /** The id of its device. */
    readonly id: string;
    readonly kind: HouseKind | 'bed';
    /** What it is in the list for; `settled`: no longer open, it lingers. */
    readonly because: 'smoke' | 'open' | 'unreadable' | 'unconfirmed' | 'settled';
    readonly title: string;
    readonly detail: string;
    /** The id of its room. */
    readonly room?: string;
    /** What stopping its water does, in words; only of a Beet whose water is to be stopped. */
    readonly stops?: string;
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

/** Where water stands that should not run, in words. */
function waterState(
    { bed: { water }, status, why }: OpenValve,
    { now, lang }: Pick<OpenRowsInput, 'now' | 'lang'>,
): string {
    return (
        why === 'unclear'
            ? [translate('house_keine_reaktion'), translate('house_laeuft_vielleicht')]
            : [
                  ...(status.kind === 'closing' ? [translate('house_chip_schliesst')] : []),
                  ...('since' in water && water.since
                      ? [translate('house_chip_laeuft_seit', formatSince(water.since, now, lang))]
                      : []),
                  translate('house_zu_lange'),
              ]
    ).join(' · ');
}

/** The rows of the water: those nobody may overlook, and those that were stopped a moment ago. */
function waterRows(
    { beds, valves }: GardenSituation,
    input: OpenRowsInput,
): { readonly open: readonly OpenRow[]; readonly unreadable: readonly OpenRow[] } {
    const rowOf = ({ device, room }: BedSituation, because: OpenRow['because'], state: string): OpenRow => ({
        id: device.id,
        kind: 'bed',
        because,
        title: translate('house_reihe_wasser', gardenName(device)),
        // The room last: what is wrong is not the part that is cut off.
        detail: [state, room?.name.trim()].filter(Boolean).join(' · '),
        ...(room ? { room: room.id } : {}),
        ...(because === 'settled'
            ? {}
            : {
                  stops: [
                      translate(device.stop?.stopsAll ? 'house_tipp_stoppen_alle' : 'house_wasser_stoppen'),
                      gardenName(device),
                  ].join(': '),
              }),
    });
    const isOpen = (bed: BedSituation): OpenValve | undefined => valves.open.find(one => one.bed === bed);
    const stopped = beds.filter(
        bed => input.lingering.has(bed.device.id) && !isOpen(bed) && bed.water.kind === 'closed',
    );
    return {
        open: [
            ...valves.open
                .filter(({ why }) => why === 'unclear')
                .map(one => rowOf(one.bed, 'open', waterState(one, input))),
            ...beds.flatMap(bed => {
                const one = isOpen(bed);
                return one?.why === 'tooLong'
                    ? [rowOf(bed, 'open', waterState(one, input))]
                    : stopped.includes(bed)
                      ? [rowOf(bed, 'settled', translate(STATE_LABELS.off))]
                      : [];
            }),
        ],
        unreadable: valves.unreadable.map(bed => rowOf(bed, 'unreadable', translate('house_nichts_lesbares'))),
    };
}

/** The house the rows are of. */
export interface RowsHouse {
    readonly list: Pick<DeviceList, 'emergencyNumber'>;
    readonly situation: HouseSituation;
}

/** How a row is named after its room. */
const IN_ROOM: Readonly<Record<Exclude<HouseKind, 'lock'>, string>> = {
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
export function openRows({ list, situation }: RowsHouse, input: OpenRowsInput): OpenRow[] {
    const { now, lang, silent, lingering } = input;
    const { devices, open, smoke, unreadable, unconfirmed } = situation;
    const water = waterRows(situation.garden, input);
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
        ...water.open,
        ...OPEN_KINDS.flatMap(kind => devices.filter(({ device }) => device.kind === kind)).flatMap(one => {
            if (open.includes(one)) {
                return [rowOf(one, 'open', stateSince(one, now, lang))];
            }
            return lingering.has(one.device.id) && !unconfirmed.includes(one) && one.state !== undefined
                ? [rowOf(one, 'settled', translate(STATE_LABELS[one.state as keyof typeof STATE_LABELS]))]
                : [];
        }),
        ...water.unreadable,
        ...unreadable.map(one => rowOf(one, 'unreadable', translate('house_nichts_lesbares'))),
        ...unconfirmed.map(one =>
            rowOf(one, 'unconfirmed', [translate(STATE_LABELS.off), translate('house_nicht_bestaetigt')].join(' · ')),
        ),
    ];
}
