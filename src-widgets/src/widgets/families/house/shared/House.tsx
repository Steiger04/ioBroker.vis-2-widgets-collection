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

import type { DeviceListReading } from './deviceList';
import { ChoosingRooms, OperatedHouseProvider, type Vacancy } from './HouseOperation';
import { createHouseOperator, IDLE, type DeviceWrite, type HouseOperator } from './houseOperator';
import { houseSituation, type HouseSituation } from './houseSituation';
import {
    followDeviceList,
    watchDevices,
    type DeviceAnswers,
    type DeviceWatch,
    type HouseConnection,
    type StoredDeviceList,
} from './houseWatch';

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

/** Nothing has answered yet. */
const NO_ANSWERS: DeviceAnswers = { reports: {}, current: true };

/**
 * Follows the devices of a list.
 *
 * @param connection - The host's connection.
 * @param list - The list as it was read; `undefined` while it has not been.
 * @param operator - Who operates them: hears every answer at once, and may need them a little longer than the widget.
 * @returns The house.
 */
function useFollowedHouse(
    connection: HouseConnection,
    list: StoredDeviceList | undefined,
    operator?: RefObject<HouseOperator | null>,
): House {
    const [answers, setAnswers] = useState(NO_ANSWERS);
    const watch = useRef<DeviceWatch | null>(null);
    const devices = list?.kind === 'list' ? list.list.devices : [];
    // A changed list that names the same data points follows them on.
    const ids = JSON.stringify([...new Set(devices.map(({ oid }) => oid).filter(Boolean))]);

    useEffect(() => {
        const operates = operator?.current;
        const started = watchDevices(connection, next => {
            operates?.takeAnswers(next);
            setAnswers(next);
        });
        watch.current = started;
        return () => {
            watch.current = null;
            if (operates) {
                operates.end(started.stop);
            } else {
                started.stop();
            }
        };
    }, [connection, operator]);
    useEffect(() => watch.current?.follow(JSON.parse(ids) as string[]), [connection, ids]);

    return useMemo((): House => {
        if (!list) {
            return { kind: 'loading' };
        }
        return list.kind === 'list'
            ? { ...list, situation: houseSituation(list, answers.reports, answers.current) }
            : list;
    }, [list, answers]);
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
    const house = useFollowedHouse(connection, list);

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
    const operator = useRef<HouseOperator | null>(null);
    const latestWrite = useRef(write);
    useEffect(() => {
        latestWrite.current = write;
    }, [write]);

    // Before the devices are followed: they report to it.
    useEffect(() => {
        const operates = createHouseOperator((id, value) => latestWrite.current(id, value), setState);
        operator.current = operates;
        const stop = followDeviceList(connection, next => {
            operates.takeList(next);
            setList(next);
        });
        return () => operates.end(stop);
    }, [connection]);
    const house = useFollowedHouse(connection, list, operator);

    return (
        <HouseContext.Provider value={house}>
            <OperatedHouseProvider
                house={house}
                state={state}
                operator={operator}
            >
                {children}
            </OperatedHouseProvider>
        </HouseContext.Provider>
    );
}
