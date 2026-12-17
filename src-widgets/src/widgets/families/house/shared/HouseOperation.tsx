/**
 * What the content of a house widget can operate (ADR-0147): the lamps of a room, one device, the front door,
 * „Alles aus“ and its undo. One source for every widget of the family.
 *
 * @module widgets/families/house/shared/HouseOperation
 * @remarks
 * A content reads {@link useHouseOperation} and offers the actions it finds there. An action that is missing can not be
 * operated at all — write-protected, nothing to do, not allowed —; one that is `held` can not run at the moment. What
 * a tap does is worked out anew when it comes (`houseOperator`), so an action never does something else than it says.
 *
 * Unlocking has no function of its own: the action of a locked door asks, and the question, shown here over
 * everything, is the only place that lets it happen. What became of an action is said aloud here too; a content in a
 * Mini-Dialog, which hides the rest of the page, puts {@link HouseDialogAnnouncements} into it.
 *
 * The garden is operated beside the house (`gardenOperator`): „Alles aus“ touches no valve, and what a lamp is told has
 * nothing to do with water. A content asks for something to be done with some of its devices and gets an action that does
 * it with those that can do it now.
 *
 * In a preview there is nothing to operate: no action exists, and a tap on a room belongs to the window
 * (`chooseRoom`).
 */
import { createContext, useContext, useMemo, useState, type ReactElement, type ReactNode, type RefObject } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import LiveRegion, { DialogLiveRegion, type Announcement } from '@/widgets/families/shared/LiveRegion';
import { canBeAsked, GARDEN_DEEDS, type GardenDeed } from './gardenActions';
import { GARDEN_IDLE, type GardenOperator, type GardenOperatorState, type GardenOutcome } from './gardenOperator';
import type { House } from './House';
import {
    devicePlan,
    doorPlan,
    hindranceOf,
    offPlan,
    roomPlan,
    type ActionPlan,
    type Deed,
    type Hindrance,
    type OffScope,
    type OperatedHouse,
} from './houseActions';
import { IDLE, type HouseOperator, type OperatorState, type Outcome } from './houseOperator';
import type { DeviceSituation } from './houseSituation';
import { gardenOutcomeText, outcomeText } from './operationTexts';
import UnlockQuestion from './UnlockQuestion';

/** Something the user can do. */
export interface HouseAction {
    readonly does: Deed;
    /** What keeps it from running now; a tap does nothing then. */
    readonly held?: Hindrance;
    /** Does it; unlocking asks first. */
    readonly run: () => void;
}

/** Something the user can have the garden do. */
export interface GardenAction {
    readonly does: GardenDeed;
    /** The ids of the devices that do it: those of the ones asked for that can. */
    readonly ids: readonly string[];
    /** What keeps it from running now; a tap does nothing then. */
    readonly held?: Hindrance;
    readonly run: () => void;
}

/** What can be operated. */
export interface HouseOperation {
    /** The light of a room by its id: out when a lamp is on, else on. */
    readonly room: (id: string) => HouseAction | undefined;
    /** One lamp or one lock by its id. */
    readonly device: (id: string) => HouseAction | undefined;
    /** The front door: lock it, or unlock it where the device list allows it. */
    readonly door: HouseAction | undefined;
    /** „Alles aus“: the lamps one after the other and then the front door, or the lamps only. */
    readonly off: (scope: OffScope) => HouseAction | undefined;
    /** Takes the last „Alles aus“ back while nothing else has changed: the lamps, never the door. */
    readonly undo: (() => void) | undefined;
    /** Whether devices are still being told one after the other. */
    readonly running: boolean;
    /** The devices that did not do what they were told. */
    readonly silent: readonly DeviceSituation[];
    /** Has devices of the garden do something, by their ids; `undefined` where none of them can do it now. */
    readonly garden: (does: GardenDeed, ids: readonly string[]) => GardenAction | undefined;
    /** Where operating the garden stands. */
    readonly gardenState: GardenOperatorState;
    /** In a preview: takes the room the user taps. */
    readonly chooseRoom?: (id: string) => void;
    /** In a preview, while a room is given its place: what stands at the free ones. */
    readonly vacancy?: Vacancy;
}

/** A free place of the drawn house that takes a room: in the preview of „Haus einrichten“ alone. */
export interface Vacancy {
    /** What stands at the place. */
    readonly label: string;
    /** What is read aloud of the place with this id. */
    readonly says: (place: string) => string;
    /** What a tap does, in words. */
    readonly hint: string;
    /** Takes the id of the tapped place. */
    readonly take: (place: string) => void;
}

const nothing = (): undefined => undefined;

/** Nothing can be operated. */
const NO_OPERATION: HouseOperation = {
    room: nothing,
    device: nothing,
    door: undefined,
    off: nothing,
    undo: undefined,
    running: false,
    silent: [],
    garden: nothing,
    gardenState: GARDEN_IDLE,
};

const OperationContext = createContext(NO_OPERATION);
const AnnouncementContext = createContext<Announcement | undefined>(undefined);

/**
 * What the calling part can operate.
 *
 * @returns The operation.
 */
export const useHouseOperation = (): HouseOperation => useContext(OperationContext);

/** Says in a Mini-Dialog what became of an action; nothing outside of one. */
export const HouseDialogAnnouncements = (): ReactElement => (
    <DialogLiveRegion announcement={useContext(AnnouncementContext)} />
);

/**
 * Rooms that can be tapped without anything being operated.
 *
 * @param props - Component props.
 * @param props.onRoom - Takes the id of the tapped room.
 * @param props.vacancy - What stands at the free places.
 * @param props.children - The content.
 * @returns The content.
 */
export function ChoosingRooms({
    onRoom,
    vacancy,
    children,
}: {
    onRoom: ((room: string) => void) | undefined;
    vacancy: Vacancy | undefined;
    children: ReactNode;
}): ReactElement {
    const operation = useMemo(() => ({ ...NO_OPERATION, chooseRoom: onRoom, vacancy }), [onRoom, vacancy]);
    return <OperationContext.Provider value={operation}>{children}</OperationContext.Provider>;
}

/**
 * A part of a widget that only shows: nothing in it can be tapped, whatever stands in it.
 *
 * @param props - Component props.
 * @param props.children - The part.
 * @returns The part.
 */
export const OnlyShown = ({ children }: { children: ReactNode }): ReactElement => (
    <OperationContext.Provider value={NO_OPERATION}>{children}</OperationContext.Provider>
);

/** What the user can have the garden do. */
const gardenActionsOf =
    (
        { situation: { garden, current } }: OperatedHouse,
        { running, asked }: GardenOperatorState,
        operator: RefObject<GardenOperator | null>,
    ): HouseOperation['garden'] =>
    (does, ids) => {
        const { urgent } = GARDEN_DEEDS[does];
        const able = ids.filter(id => canBeAsked(does, garden, id));
        if (!able.length) {
            return undefined;
        }
        const isBusy = (running && !urgent) || able.every(id => asked.get(id) === does);
        const held: Hindrance | undefined = !(urgent ? current : garden.current)
            ? 'connection'
            : isBusy
              ? 'busy'
              : undefined;
        return { does, ids: able, ...(held ? { held } : {}), run: () => operator.current?.run(does, able) };
    };

/** Works out what can be operated in the house. */
function operationOf(
    house: OperatedHouse,
    { running, awaited, silent, undoable }: OperatorState,
    operator: RefObject<HouseOperator | null>,
): Omit<HouseOperation, 'garden' | 'gardenState'> {
    const { situation } = house;
    const actionOf = (planIn: (house: OperatedHouse) => ActionPlan | undefined): HouseAction | undefined => {
        const plan = planIn(house);
        if (!plan) {
            return undefined;
        }
        const { does, targets } = plan;
        const held: Hindrance | undefined =
            hindranceOf(situation, targets[0].to) ??
            (running || targets.every(({ device }) => awaited.has(device.device.id)) ? 'busy' : undefined);
        return { does, ...(held ? { held } : {}), run: () => operator.current?.run(planIn, does) };
    };
    return {
        room: id => actionOf(now => roomPlan(now, id)),
        device: id => actionOf(now => devicePlan(now, id)),
        door: actionOf(doorPlan),
        off: scope => actionOf(now => offPlan(now, scope)),
        undo: undoable && !running && situation.current ? () => operator.current?.undo() : undefined,
        running,
        silent: situation.devices.filter(({ device }) => silent.has(device.id)),
    };
}

/**
 * What became of something last, in the house or in the garden: one region says both, and what became of one is not said
 * again because the other has nothing to say any more.
 */
function useNewest(
    house: Outcome | undefined,
    garden: GardenOutcome | undefined,
): { readonly newest: Outcome | GardenOutcome | undefined; readonly count: number } {
    const [heard, setHeard] = useState({ house, garden, newest: garden ?? house, count: 0 });
    if (house === heard.house && garden === heard.garden) {
        return heard;
    }
    const others = heard.newest === heard.house ? undefined : heard.newest;
    const newest = garden !== heard.garden ? garden : (house ?? others);
    const next = { house, garden, newest, count: heard.count + 1 };
    setHeard(next);
    return next;
}

/** Props of {@link OperatedHouseProvider}. */
export interface OperatedHouseProviderProps {
    readonly house: House;
    readonly state: OperatorState;
    readonly operator: RefObject<HouseOperator | null>;
    /** Where operating the garden stands, and who does it. */
    readonly gardenState: GardenOperatorState;
    readonly gardener: RefObject<GardenOperator | null>;
    readonly children: ReactNode;
}

/**
 * The content of a house that can be operated, with the question before unlocking and what is said aloud.
 *
 * @param props - Component props, see {@link OperatedHouseProviderProps}.
 * @param props.house - The house.
 * @param props.state - Where operating it stands.
 * @param props.operator - Who operates it.
 * @param props.gardenState - Where operating the garden stands.
 * @param props.gardener - Who operates the garden.
 * @param props.children - The content.
 * @returns The content.
 */
export function OperatedHouseProvider({
    house,
    state = IDLE,
    operator,
    gardenState,
    gardener,
    children,
}: OperatedHouseProviderProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const operation = useMemo(
        () =>
            house.kind === 'list'
                ? {
                      ...operationOf(house, state, operator),
                      garden: gardenActionsOf(house, gardenState, gardener),
                      gardenState,
                  }
                : NO_OPERATION,
        [house, state, operator, gardenState, gardener],
    );
    const { outcome, asking } = state;
    const { newest, count } = useNewest(outcome, gardenState.outcome);
    const announcement = useMemo(
        (): Announcement | undefined =>
            newest && {
                text: 'told' in newest ? gardenOutcomeText(newest) : outcomeText(newest, lang),
                count,
            },
        [newest, count, lang],
    );
    const locks =
        house.kind === 'list' && asking
            ? house.situation.devices.filter(({ device }) => asking.includes(device.id))
            : undefined;
    return (
        <OperationContext.Provider value={operation}>
            <AnnouncementContext.Provider value={announcement}>
                {children}
                <LiveRegion announcement={announcement} />
                <UnlockQuestion
                    locks={locks}
                    onAnswer={yes => operator.current?.answer(yes)}
                />
            </AnnouncementContext.Provider>
        </OperationContext.Provider>
    );
}
