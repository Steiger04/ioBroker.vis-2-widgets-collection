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
 * In a preview there is nothing to operate: no action exists, and a tap on a room belongs to the window
 * (`chooseRoom`).
 */
import { createContext, useContext, useMemo, type ReactElement, type ReactNode, type RefObject } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import LiveRegion, { DialogLiveRegion, type Announcement } from '@/widgets/families/shared/LiveRegion';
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
import { IDLE, type HouseOperator, type OperatorState } from './houseOperator';
import type { DeviceSituation } from './houseSituation';
import { outcomeText } from './operationTexts';
import UnlockQuestion from './UnlockQuestion';

/** Something the user can do. */
export interface HouseAction {
    readonly does: Deed;
    /** What keeps it from running now; a tap does nothing then. */
    readonly held?: Hindrance;
    /** Does it; unlocking asks first. */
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

/** Works out what can be operated. */
function operationOf(
    house: OperatedHouse,
    { running, awaited, silent, undoable }: OperatorState,
    operator: RefObject<HouseOperator | null>,
): HouseOperation {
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

/** Props of {@link OperatedHouseProvider}. */
export interface OperatedHouseProviderProps {
    readonly house: House;
    readonly state: OperatorState;
    readonly operator: RefObject<HouseOperator | null>;
    readonly children: ReactNode;
}

/**
 * The content of a house that can be operated, with the question before unlocking and what is said aloud.
 *
 * @param props - Component props, see {@link OperatedHouseProviderProps}.
 * @param props.house - The house.
 * @param props.state - Where operating it stands.
 * @param props.operator - Who operates it.
 * @param props.children - The content.
 * @returns The content.
 */
export function OperatedHouseProvider({
    house,
    state = IDLE,
    operator,
    children,
}: OperatedHouseProviderProps): ReactElement {
    const { lang } = useContext(CollectionContext);
    const operation = useMemo(
        () => (house.kind === 'list' ? operationOf(house, state, operator) : NO_OPERATION),
        [house, state, operator],
    );
    const { outcome, asking } = state;
    const announcement = useMemo(
        () => outcome && { text: outcomeText(outcome, lang), count: outcome.count },
        [outcome, lang],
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
