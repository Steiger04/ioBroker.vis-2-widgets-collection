/**
 * The Lage des Hauses as the house widgets read it (ADR-0147): one source for the widgets on the canvas
 * and for the preview in the window that sets the house up.
 *
 * @module widgets/families/house/shared/House
 * @remarks
 * {@link HouseOfList} follows the devices of a list it is given and hands the Lage down; {@link StoredHouse}
 * reads the stored list of the installation and puts it on top. A preview gives its working copy to
 * {@link HouseOfList} instead: the same widgets, the devices' real values, nothing stored. A widget's content
 * reads {@link useHouse} and what there is to operate (`HouseOperation`).
 *
 * Only {@link StoredHouse} operates devices: it alone is given a way to write. {@link HouseOfList} has none, so
 * nothing in a preview can reach a device, whatever its content does; a tap on a room is the window's there.
 */
import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactElement,
    type ReactNode,
    type RefObject,
} from 'react';

import { asideOf, pointsOf, stopPointsOf, type DeviceListReading } from './deviceList';
import { NOTHING_TOLD, type GardenOrders } from './gardenActions';
import type { BedSituation } from './gardenSituation';
import { createGardenOperator, GARDEN_IDLE, type GardenOperator } from './gardenOperator';
import { ChoosingRooms, OperatedHouseProvider, type Vacancy } from './HouseOperation';
import { createHouseOperator, IDLE, type DeviceWrite, type HouseOperator } from './houseOperator';
import { houseSituation, type HouseSituation } from './houseSituation';
import { followDeviceList, type HouseConnection, type StoredDeviceList } from './houseWatch';
import { useAnswers, type HearsAnswers } from './useAnswers';
import { useLateWater } from './useLateWater';
import { useRain } from './useRain';

/** A list that could be read, with what its devices report. */
type ListedHouse = Extract<DeviceListReading, { kind: 'list' }> & { readonly situation: HouseSituation };

/** What a house widget has to show. */
export type House =
    /** The device list has not been read yet. */
    | { readonly kind: 'loading' }
    /**
     * Why there is no list: `failed` — it could not be read; `unreadable` — its value is no device list;
     * `missing` — nobody has set the house up.
     */
    | { readonly kind: 'failed' | 'unreadable' | 'missing' }
    | ListedHouse;

const HouseContext = createContext<House>({ kind: 'loading' });

/**
 * The house around the calling part.
 *
 * @returns The house.
 */
export const useHouse = (): House => useContext(HouseContext);

/**
 * Whether there is a house to draw: not while nobody knows its Bauform.
 *
 * @param house - The house.
 * @param house.kind - What is known of it.
 * @returns Whether there is.
 */
export const isDrawn = ({ kind }: House): boolean => kind === 'list' || kind === 'missing';

/**
 * Whether the pictures around the calling part may be rendered (ADR-0148): not while the house says that they stay drawn,
 * nor before it was read, as it may.
 *
 * @returns Whether they may.
 */
export function useRendersPictures(): boolean {
    const house = useHouse();
    return house.kind === 'list' ? house.list.renderedPictures !== false : house.kind === 'missing';
}

const NO_BEDS: readonly BedSituation[] = [];

/**
 * Follows the devices of a list.
 *
 * @param connection - The host's connection.
 * @param list - The list as it was read; `undefined` while it has not been.
 * @param rains - Whether it rains on the garden.
 * @param told - What the garden was told.
 * @param operator - Who operates them: hears every answer at once, and may need them a little longer than the widget.
 * @returns The house.
 */
function useFollowedHouse(
    connection: HouseConnection,
    list: StoredDeviceList | undefined,
    rains: boolean,
    told: GardenOrders = NOTHING_TOLD,
    operator?: RefObject<HearsAnswers | null>,
): House {
    const devices = list?.kind === 'list' ? list.list.devices : [];
    const answers = useAnswers(
        connection,
        devices.flatMap(device => pointsOf(device)),
        operator,
        asideOf(devices),
        stopPointsOf(devices),
    );

    const late = useLateWater(list?.kind === 'list' ? houseSituation(list, answers).garden.beds : NO_BEDS);
    return useMemo((): House => {
        if (!list) {
            return { kind: 'loading' };
        }
        return list.kind === 'list'
            ? { ...list, situation: houseSituation(list, answers, { told, late, rains }) }
            : list;
    }, [list, answers, told, late, rains]);
}

/** Props of {@link HouseOfList}. */
export interface HouseOfListProps {
    /** The host's connection; it is only read over. */
    connection: HouseConnection;
    /** The list as it was read; `undefined` while it has not been. */
    list: StoredDeviceList | undefined;
    /** Takes the id of a room the user taps in the picture; without it a tap does nothing. */
    onRoom?: (room: string) => void;
    /** What stands at the free places of the picture; without it they say nothing. */
    vacancy?: Vacancy;
    children: ReactNode;
}

/**
 * Follows the devices of a list and hands the Lage des Hauses to its children. Nothing in it operates a device.
 *
 * @param props - Component props, see {@link HouseOfListProps}.
 * @param props.connection - The host's connection.
 * @param props.list - The list as it was read.
 * @param props.onRoom - Takes the room the user taps.
 * @param props.vacancy - What stands at the free places.
 * @param props.children - The widgets' contents.
 * @returns The children with their house.
 */
export function HouseOfList({ connection, list, onRoom, vacancy, children }: HouseOfListProps): ReactElement {
    const rains = useRain(connection, list?.kind === 'list' ? list.list : undefined);
    const house = useFollowedHouse(connection, list, rains);

    return (
        <HouseContext.Provider value={house}>
            <ChoosingRooms
                onRoom={onRoom}
                vacancy={vacancy}
            >
                {children}
            </ChoosingRooms>
        </HouseContext.Provider>
    );
}

/** Props of {@link StoredHouse}. */
export interface StoredHouseProps {
    /** The host's connection. */
    connection: HouseConnection;
    /** Writes a value to a data point: the `setValue` of the widget's context. */
    write: DeviceWrite;
    children: ReactNode;
}

/**
 * The house of the installation: the stored device list, what its devices report, and the way to operate them.
 *
 * @param props - Component props, see {@link StoredHouseProps}.
 * @param props.connection - The host's connection.
 * @param props.write - Writes a value.
 * @param props.children - The widget's content.
 * @returns The children with their house.
 */
export function StoredHouse({ connection, write, children }: StoredHouseProps): ReactElement {
    const [list, setList] = useState<StoredDeviceList>();
    const [state, setState] = useState(IDLE);
    const [gardenState, setGardenState] = useState(GARDEN_IDLE);
    const operator = useRef<HouseOperator | null>(null);
    const gardener = useRef<GardenOperator | null>(null);
    const both = useRef<HearsAnswers | null>(null);
    const latestWrite = useRef(write);
    useEffect(() => {
        latestWrite.current = write;
    }, [write]);

    // Before the devices are followed: they report to it.
    useEffect(() => {
        const writes: DeviceWrite = (id, value) => latestWrite.current(id, value);
        const house = createHouseOperator(writes, setState);
        const garden = createGardenOperator(writes, setGardenState);
        operator.current = house;
        gardener.current = garden;
        // Both need what they operate until they are through.
        const end = (last: () => void): void => house.end(() => garden.end(last));
        both.current = {
            takeAnswers: next => {
                house.takeAnswers(next);
                garden.takeAnswers(next);
            },
            end,
        };
        const stop = followDeviceList(connection, next => {
            house.takeList(next);
            garden.takeList(next);
            setList(next);
        });
        return () => end(stop);
    }, [connection]);
    const rains = useRain(connection, list?.kind === 'list' ? list.list : undefined);
    useEffect(() => gardener.current?.takeRain(rains), [connection, rains]);
    const house = useFollowedHouse(connection, list, rains, gardenState, both);

    return (
        <HouseContext.Provider value={house}>
            <OperatedHouseProvider
                house={house}
                state={state}
                operator={operator}
                gardenState={gardenState}
                gardener={gardener}
            >
                {children}
            </OperatedHouseProvider>
        </HouseContext.Provider>
    );
}
