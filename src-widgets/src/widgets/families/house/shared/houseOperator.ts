/**
 * Operating the house (ADR-0147): writes what the user asked for, one device after the other, and hears from each
 * whether it did it.
 *
 * @module widgets/families/house/shared/houseOperator
 * @remarks
 * Every write of the family to a device goes out here and only because the user operated something (ADR-0134); there
 * is no retry. What holds is looked up anew before every single write, from the last report and not from the last
 * render: while devices go out one after the other, smoke may be reported, the list may change, the lock may report
 * something else or the connection may go.
 *
 * - **One after the other, none holding up the others** (unlike the ordered writes of ADR-0120, whose steps build on
 *   each other): the next device has its turn as soon as the one before did as told or refused, and after
 *   {@link PACE_MS} anyway.
 * - **Did as told** is what the device itself reports after the write, in {@link REACTION_MS}; a refused write or
 *   silence is named (`silent`) until the device does report it or the user operates something else. What a report
 *   counts for is the Lage's to say (`houseSituation`): the answer of ioBroker to the write is none.
 * - **Nobody is passed over:** a device that was to be told and can not be at its turn, for one because it has not
 *   answered yet, is named as well.
 * - **Smoke** ends a sequence at once: what is still on stays on, what is not locked stays so.
 * - **A tap counts once:** while a sequence runs, for a device that has not answered yet, and for the second tap of a
 *   double one ({@link REPEAT_MS}) nothing is written.
 * - **Undo** brings the lamps a sequence switched off back to the value each had. It lasts while nothing else in the
 *   house changes, and never touches a lock.
 * - **Unlocking** happens in {@link HouseOperator.answer} alone, after {@link HouseOperator.run} has asked.
 * - A sequence the user started is brought to its end also when the widget goes, for example because the view
 *   changes: half a house would stay lit and the door unlocked without anyone knowing.
 *
 * No React.
 */
import type { DeviceValue } from '@/widgets/families/shared/valueMapping';
import { commandOf, type CommandedState } from './deviceCommands';
import { pointsOf, type HouseDevice } from './deviceList';
import { hindranceOf, type ActionPlan, type Deed, type OperatedHouse } from './houseActions';
import { houseSituation, type DeviceSituation, type DeviceState, type HouseSituation } from './houseSituation';
import type { DeviceAnswers, StoredDeviceList } from './houseWatch';

/** How long a device may take to report what it was told (ms): a lock has a motor to turn. */
export const REACTION_MS = { light: 5_000, lock: 20_000 } as const;

/** The longest a sequence waits for one device before the next has its turn (ms). */
export const PACE_MS = 400;

/** How long after a tap another one on the same thing is the second of a double tap (ms). */
export const REPEAT_MS = 500;

/** Writes a value; settles with the answer of ioBroker, nothing when nothing was sent. */
export type DeviceWrite = (id: string, value: DeviceValue) => Promise<void> | void;

/** What became of something the user did, once every device has answered or had its time. */
export interface Outcome {
    readonly deed: Deed | 'undo';
    /** The devices that did as told. */
    readonly done: readonly DeviceSituation[];
    /** Those that did not. */
    readonly silent: readonly DeviceSituation[];
    /** Tells one outcome from the next. */
    readonly count: number;
}

/** Where operating the house stands. */
export interface OperatorState {
    /** Whether devices are still being told one after the other. */
    readonly running: boolean;
    /** The ids of the devices that were told and have not reported yet. */
    readonly awaited: ReadonlySet<string>;
    /** The ids of the devices that did not do what they were told. */
    readonly silent: ReadonlySet<string>;
    /** Whether the last „Alles aus“ can be undone. */
    readonly undoable: boolean;
    /** The ids of the locks the user is asked about. */
    readonly asking?: readonly string[];
    readonly outcome?: Outcome;
}

/** Nothing has been operated yet. */
export const IDLE: OperatorState = { running: false, awaited: new Set(), silent: new Set(), undoable: false };

/** Operates the house. */
export interface HouseOperator {
    /** Takes the device list as it was read. */
    readonly takeList: (list: StoredDeviceList) => void;
    /** Takes what the devices have answered. */
    readonly takeAnswers: (answers: DeviceAnswers) => void;
    /**
     * Does what the user tapped, as far as nothing keeps it from being done. Unlocking is asked for instead.
     *
     * @param planIn - The plan in a house: worked out anew from what holds at this moment.
     * @param does - What the widget said it would do; when it would be something else by now, nothing happens.
     */
    readonly run: (planIn: (house: OperatedHouse) => ActionPlan | undefined, does: Deed) => void;
    /** Undoes the last „Alles aus“. */
    readonly undo: () => void;
    /** The user's answer to the question whether to unlock. */
    readonly answer: (yes: boolean) => void;
    /** Ends with the widget; each `last` is called once what was started has been brought to its end. */
    readonly end: (last: () => void) => void;
}

/** One device that was told something. */
interface Told {
    /** Tells it from what the device was told before and after. */
    readonly token: symbol;
    readonly to: CommandedState;
    /** The report before it: the same one again is no answer. */
    readonly before: ioBroker.State | undefined;
    /** Whether it did; `undefined` when nobody waits for it any more. */
    readonly settle: (did: boolean | undefined) => void;
    readonly timer: ReturnType<typeof setTimeout>;
}

/** What an undo brings back, and what must not have changed since. */
interface Undoable {
    readonly list: string;
    /** The state of every device that was not told anything; `null` while it has not answered. */
    readonly others: Map<string, DeviceState | undefined | null>;
    /** What was told to whom. */
    readonly told: ReadonlyMap<string, CommandedState>;
    /** Those who have done it. */
    readonly did: Set<string>;
    /** The lamps, with the value each had. */
    readonly lamps: ReadonlyMap<string, DeviceValue>;
}

/** A step of a sequence. */
interface Step {
    readonly id: string;
    readonly to: CommandedState;
    /** The value to write instead of the stored one. */
    readonly value?: DeviceValue;
}

/** The data points of a device as one text: another one of them is another door. */
const pointsText = (device: HouseDevice): string => pointsOf(device).join(' ');

const pause = (ms: number): Promise<void> => new Promise(resolve => void setTimeout(resolve, ms));

/**
 * Whether the house is as a sequence leaves it, or on its way there: those who were told something did it or have yet
 * to, everything else is as it was. A temperature changes by itself.
 */
function isAsLeft({ told, did, others }: Undoable, { devices }: HouseSituation): boolean {
    return devices.every(({ device: { id, kind }, state, pending }) => {
        if (kind === 'temperature') {
            return true;
        }
        const to = told.get(id);
        if (to !== undefined) {
            if (state === to) {
                did.add(id);
            }
            return state === to || !did.has(id);
        }
        if (others.get(id) === null) {
            // Its first answer tells how it was.
            others.set(id, pending ? null : state);
            return true;
        }
        return state === others.get(id);
    });
}

/**
 * Operates a house.
 *
 * @param write - Writes a value.
 * @param onState - Takes where it stands, with every change.
 * @returns The operator; it knows no house yet.
 */
export function createHouseOperator(write: DeviceWrite, onState: (state: OperatorState) => void): HouseOperator {
    /** What was read last. */
    let house: OperatedHouse | undefined;
    let read: StoredDeviceList | undefined;
    let readText = '';
    let answers: DeviceAnswers = { reports: {}, current: true };

    let running = false;
    /** When the last sequence was through. */
    let endedAt = -Infinity;
    const told = new Map<string, Told>();
    const silent = new Map<string, CommandedState>();
    /** The brightness each dimmer was seen at last. */
    const brightness = new Map<string, number>();
    let undoable: Undoable | undefined;
    /** The question whether to unlock: the data points of each lock, and when it was asked. */
    let question: { readonly locks: ReadonlyMap<string, string>; readonly at: number } | undefined;
    let outcome: Outcome | undefined;
    let outcomes = 0;
    let lastTap: { readonly at: number; readonly ids: ReadonlySet<string> } | undefined;
    /** What is still to be done once the widget has gone; missing while it is there. */
    let lasts: (() => void)[] | undefined;

    /** Whether a lamp went out, or still may: where none did there is nothing to bring back. */
    const canUndo = (): boolean => [...(undoable?.lamps.keys() ?? [])].some(id => !silent.has(id));

    const publish = (): void => {
        if (!lasts) {
            onState({
                running,
                awaited: new Set(told.keys()),
                silent: new Set(silent.keys()),
                undoable: canUndo(),
                ...(question ? { asking: [...question.locks.keys()] } : {}),
                ...(outcome ? { outcome } : {}),
            });
        }
    };
    const deviceOf = (id: string): DeviceSituation | undefined =>
        house?.situation.devices.find(({ device }) => device.id === id);

    /** Whether this lock may be unlocked now: allowed, still the one that was asked about, locked, and operable. */
    const mayUnlock = (id: string, points: string): boolean => {
        const lock = deviceOf(id);
        return (
            !!house?.list.unlockAllowed &&
            house.situation.current &&
            lock?.device.kind === 'lock' &&
            pointsText(lock.device) === points &&
            lock.state === 'locked' &&
            !!commandOf(lock, 'unlocked', house.situation)
        );
    };

    /** Takes in what holds now: who did as told, what can be undone, whether the question still stands. */
    const observe = (): void => {
        house =
            read?.kind === 'list'
                ? { list: read.list, situation: houseSituation(read, answers.reports, answers.current) }
                : undefined;
        const current = !!house?.situation.current;
        for (const [id, { to, before, settle }] of [...told]) {
            const device = deviceOf(id);
            if (!device) {
                settle(undefined);
            } else if (current && device.state === to && device.report !== before) {
                settle(true);
            }
        }
        for (const { device, state, report } of house?.situation.devices ?? []) {
            // On its way out it passes every brightness there is.
            if (device.kind === 'light' && state === 'on' && told.get(device.id)?.to !== 'off') {
                brightness.set(device.id, Number(report?.val));
            }
        }
        let changed = false;
        for (const [id, to] of [...silent]) {
            const device = deviceOf(id);
            if (!device || (current && device.state === to)) {
                silent.delete(id);
                changed = true;
            }
        }
        if (undoable && (!house || readText !== undoable.list || (current && !isAsLeft(undoable, house.situation)))) {
            undoable = undefined;
            changed = true;
        }
        if (question && ![...question.locks].every(([id, points]) => mayUnlock(id, points))) {
            question = undefined;
            changed = true;
        }
        if (changed) {
            publish();
        }
    };

    /**
     * Tells a device something.
     *
     * @returns Whether it did, once that is known; nothing when there is nothing that could be written.
     */
    const tell = (
        device: DeviceSituation,
        to: CommandedState,
        value?: DeviceValue,
    ): Promise<boolean | undefined> | undefined => {
        const { id, kind } = device.device;
        const command = commandOf(device, to, {
            devices: house?.situation.devices ?? [],
            value,
            brightness: brightness.get(id),
        });
        if (!command) {
            return undefined;
        }
        return new Promise(resolve => {
            const token = Symbol(id);
            const settle = (did: boolean | undefined): void => {
                const own = told.get(id);
                if (own?.token !== token) {
                    return;
                }
                clearTimeout(own.timer);
                told.delete(id);
                if (did === false) {
                    silent.set(id, to);
                }
                publish();
                resolve(did);
            };
            const refused = (): void => settle(false);
            // What it was told before counts no more.
            told.get(id)?.settle(undefined);
            silent.delete(id);
            told.set(id, {
                token,
                to,
                before: device.report,
                settle,
                timer: setTimeout(refused, REACTION_MS[kind === 'lock' ? 'lock' : 'light']),
            });
            publish();
            try {
                const answer = write(command.oid, command.value);
                if (answer) {
                    answer.catch(refused);
                } else {
                    refused();
                }
            } catch {
                refused();
            }
        });
    };

    /** The last write is out and the widget gone: nobody waits for an answer any more. */
    const close = (): void => {
        told.forEach(({ timer }) => clearTimeout(timer));
        told.clear();
        lasts?.splice(0).forEach(last => last());
    };

    /** Tells the devices one after the other, each from what holds when its turn comes. */
    const runSequence = async (deed: Outcome['deed'], steps: readonly Step[]): Promise<void> => {
        const answered: { readonly id: string; readonly did: Promise<boolean | undefined> }[] = [];
        running = true;
        outcome = undefined;
        silent.clear();
        publish();
        for (const [index, { id, to, value }] of steps.entries()) {
            const hindrance = house ? hindranceOf(house.situation, to) : 'connection';
            if (hindrance) {
                if (hindrance === 'connection') {
                    for (const left of steps.slice(index)) {
                        silent.set(left.id, left.to);
                        answered.push({ id: left.id, did: Promise.resolve(false) });
                    }
                }
                break;
            }
            const device = deviceOf(id);
            // It may have left the list, or be there already; what an undo brings back is written anyway. A lamp the
            // list lets stay on by now does.
            const staysOn = device?.device.kind === 'light' && device.device.staysOn;
            const isOpen = device && (value !== undefined || (device.state !== to && !(to === 'off' && staysOn)));
            const allowed = to !== 'unlocked' || (device && mayUnlock(id, pointsText(device.device)));
            const did = isOpen && allowed ? tell(device, to, value) : undefined;
            if (did) {
                answered.push({ id, did });
                await Promise.race([did, pause(PACE_MS)]);
            } else if (isOpen && allowed) {
                // It was to be told, and by now there is nothing that could be written: it has not answered, or can
                // not be operated any more.
                silent.set(id, to);
                answered.push({ id, did: Promise.resolve(false) });
                publish();
            }
        }
        running = false;
        endedAt = performance.now();
        if (lasts) {
            close();
            return;
        }
        publish();
        const all = await Promise.all(answered.map(async ({ id, did }) => ({ id, did: await did })));
        const those = (wanted: boolean): DeviceSituation[] =>
            all.flatMap(({ id, did }) => (did === wanted ? (deviceOf(id) ?? []) : []));
        const [done, left] = [those(true), those(false)];
        if (done.length || left.length) {
            outcomes += 1;
            outcome = { deed, done, silent: left, count: outcomes };
            publish();
        }
    };

    /** What an undo of a plan needs; nothing when no lamp goes out by it. */
    const undoableOf = ({ targets }: ActionPlan, { situation }: OperatedHouse): Undoable | undefined => {
        const lamps = new Map(
            targets.flatMap(({ device: { device, state, report } }) =>
                device.kind === 'light' && state === 'on' ? [[device.id, report?.val as DeviceValue] as const] : [],
            ),
        );
        const toldThen = new Map(targets.map(({ device: { device }, to }) => [device.id, to]));
        const others = new Map(
            situation.devices
                .filter(({ device }) => !toldThen.has(device.id))
                .map(({ device, state, pending }) => [device.id, pending ? null : state]),
        );
        return lamps.size ? { list: readText, others, told: toldThen, did: new Set(), lamps } : undefined;
    };

    /** Whether nothing may be started now; remembers the tap otherwise. */
    const isHeld = (ids: readonly string[]): boolean => {
        const now = performance.now();
        if (running || question || lasts) {
            return true;
        }
        if (lastTap && now - lastTap.at < REPEAT_MS && ids.some(id => lastTap?.ids.has(id))) {
            return true;
        }
        lastTap = { at: now, ids: new Set(ids) };
        return false;
    };

    return {
        takeList: next => {
            read = next;
            readText = JSON.stringify(next);
            observe();
        },
        takeAnswers: next => {
            answers = next;
            observe();
        },
        run: (planIn, does) => {
            const plan = house && planIn(house);
            if (!house || !plan || plan.does !== does) {
                return;
            }
            const targets = plan.targets.filter(({ device }) => !told.has(device.device.id));
            const ids = targets.map(({ device }) => device.device.id);
            if (!targets.length || hindranceOf(house.situation, targets[0].to) || isHeld(ids)) {
                return;
            }
            const locks = targets.filter(({ to }) => to === 'unlocked');
            if (locks.length) {
                question = {
                    locks: new Map(locks.map(({ device: { device } }) => [device.id, pointsText(device)])),
                    at: performance.now(),
                };
                publish();
                return;
            }
            undoable = plan.undoable ? undoableOf({ ...plan, targets }, house) : undefined;
            void runSequence(
                does,
                targets.map(({ device, to }) => ({ id: device.device.id, to })),
            );
        },
        undo: () => {
            // Who did not react is still as it was.
            const lamps = [...(undoable?.lamps ?? [])].filter(([id]) => !silent.has(id));
            // Where it stands now there was „Alles aus“ a moment ago: such a tap was meant for that.
            const justThere = performance.now() - endedAt < REPEAT_MS;
            if (justThere || !lamps.length || !house?.situation.current || isHeld(lamps.map(([id]) => id))) {
                return;
            }
            undoable = undefined;
            void runSequence(
                'undo',
                lamps.map(([id, value]) => ({ id, to: 'on', value })),
            );
        },
        answer: yes => {
            const asked = question;
            if (!asked || (yes && performance.now() - asked.at < REPEAT_MS)) {
                return;
            }
            question = undefined;
            publish();
            if (yes && [...asked.locks].every(([id, points]) => mayUnlock(id, points))) {
                void runSequence(
                    'unlock',
                    [...asked.locks.keys()].map(id => ({ id, to: 'unlocked' })),
                );
            }
        },
        end: last => {
            question = undefined;
            lasts = [...(lasts ?? []), last];
            if (!running) {
                close();
            }
        },
    };
}
