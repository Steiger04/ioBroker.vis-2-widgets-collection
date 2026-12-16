/**
 * The Lage des Hauses as the house widgets read it (ADR-0147): one source for the widgets on the canvas
 * and for the preview in the window that sets the house up.
 *
 * @module widgets/families/house/shared/House
 * @remarks
 * {@link HouseOfList} follows the devices of a list it is given and hands the Lage down; {@link StoredHouse}
 * reads the stored list of the installation and puts it on top. A preview gives its working copy to
 * {@link HouseOfList} instead: the same widgets, the devices' real values, nothing stored. A widget's content
 * reads {@link useHouse} and nothing else, so it cannot tell the two apart.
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
} from 'react';

import type { DeviceListReading } from './deviceList';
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

/** Props of {@link HouseOfList}. */
export interface HouseOfListProps {
    /** The host's connection. */
    connection: HouseConnection;
    /** The list as it was read; `undefined` while it has not been. */
    list: StoredDeviceList | undefined;
    children: ReactNode;
}

/**
 * Follows the devices of a list and hands the Lage des Hauses to its children.
 *
 * @param props - Component props, see {@link HouseOfListProps}.
 * @param props.connection - The host's connection.
 * @param props.list - The list as it was read.
 * @param props.children - The widgets' contents.
 * @returns The children with their house.
 */
export function HouseOfList({ connection, list, children }: HouseOfListProps): ReactElement {
    const [answers, setAnswers] = useState(NO_ANSWERS);
    const watch = useRef<DeviceWatch | null>(null);
    const devices = list?.kind === 'list' ? list.list.devices : [];
    // A changed list that names the same data points follows them on.
    const ids = JSON.stringify([...new Set(devices.map(({ oid }) => oid).filter(Boolean))]);

    useEffect(() => {
        const started = watchDevices(connection, setAnswers);
        watch.current = started;
        return () => {
            watch.current = null;
            started.stop();
        };
    }, [connection]);
    useEffect(() => watch.current?.follow(JSON.parse(ids) as string[]), [connection, ids]);

    const house = useMemo((): House => {
        if (!list) {
            return { kind: 'loading' };
        }
        return list.kind === 'list'
            ? { ...list, situation: houseSituation(list, answers.reports, answers.current) }
            : list;
    }, [list, answers]);

    return <HouseContext.Provider value={house}>{children}</HouseContext.Provider>;
}

/** Props of {@link StoredHouse}. */
export interface StoredHouseProps {
    /** The host's connection. */
    connection: HouseConnection;
    children: ReactNode;
}

/**
 * The house of the installation: the stored device list and what its devices report.
 *
 * @param props - Component props, see {@link StoredHouseProps}.
 * @param props.connection - The host's connection.
 * @param props.children - The widget's content.
 * @returns The children with their house.
 */
export function StoredHouse({ connection, children }: StoredHouseProps): ReactElement {
    const [list, setList] = useState<StoredDeviceList>();

    useEffect(() => followDeviceList(connection, setList), [connection]);

    return (
        <HouseOfList
            connection={connection}
            list={list}
        >
            {children}
        </HouseOfList>
    );
}
