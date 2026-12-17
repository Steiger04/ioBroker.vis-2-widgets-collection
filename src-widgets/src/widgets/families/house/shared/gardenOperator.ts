/**
 * Operating the garden (ADR-0147): writes what the user asked for, one device after the other, and hears from each
 * whether it did it.
 *
 * @module widgets/families/house/shared/gardenOperator
 * @remarks
 * It stands beside `houseOperator`, which operates lamps and locks and knows nothing of water: „Alles aus“ touches no
 * valve. What can be done and what says that it is done stands in `gardenActions`; here it is the same for all.
 *
 * - **Only because the user operated something** (ADR-0134), without a retry. What holds is looked up anew before every
 *   single write: a start that has lost its safe end by then is none.
 * - **In order:** what is to be written before the command, such as its duration, is written first and has to be taken by
 *   ioBroker, not confirmed by the device: some never do. Without it the command is not sent — a valve without its
 *   duration would stay open, one closed with it would open again.
 * - **Done** is what the device reports anew after it was told, in {@link REPORT_MS}; that is long, as some are asked
 *   only once a minute. Until then it is `asked`, then in doubt (`silent`) until it says so after all. What else the
 *   user operates changes nothing about that doubt. Nor is there any where the device says that its turn has not come.
 * - **One after the other, none holding up the others:** the next has its turn after {@link PACE_MS} at the latest.
 * - **Stopping never waits for another device.** It goes out beside what is under way, and what has not been opened yet
 *   is not opened. What it takes itself may still have to be read; nothing is sent before, and the others go first.
 * - **A tap counts once**, as in the house; the second of a double tap does not do the opposite either.
 * - A sequence the user started is brought to its end also when the widget goes: every start has its own end.
 *
 * No React.
 */
import type { DeviceCommand } from './commandPoints';
import { isGardenDevice } from './deviceList';
import type { GardenDevice } from './gardenDevices';
import { canBeAsked, GARDEN_DEEDS, REPORT_MS, type DeedReport, type GardenDeed } from './gardenActions';
import { inRain, type GardenSituation } from './gardenSituation';
import { PACE_MS, REPEAT_MS, type DeviceWrite } from './houseOperator';
import { houseSituation } from './houseSituation';
import { NO_ANSWERS, type DeviceAnswers, type StoredDeviceList } from './houseWatch';
import { inTime, NO_ANSWER } from './inTime';

/** How long ioBroker may take to take a value (ms). */
const TAKEN_MS = 5_000;

/** How long after a value the command that goes by it follows (ms): the device has to have it. */
const GAP_MS = 200;

/** How long what became of several devices is gathered before it is said (ms). */
const GATHER_MS = 1_000;

/**
 * What became of a device that was told something: it did, its turn has not come, it did not answer, or it was never told,
 * because that was not possible or ioBroker refused.
 */
export type GardenResult = 'done' | 'waits' | 'silent' | 'refused';

/** What became of something the user did in the garden. */
export interface GardenOutcome {
    readonly told: readonly {
        readonly device: GardenDevice;
        readonly deed: GardenDeed;
        readonly result: GardenResult;
    }[];
}

/** Where operating the garden stands. */
export interface GardenOperatorState {
    /** Whether devices are still being told one after the other. */
    readonly running: boolean;
    /** What the devices were told that have not reported it yet, by their id. */
    readonly asked: ReadonlyMap<string, GardenDeed>;
    /** What the devices were told that did not answer, by their id: nobody knows what they do. */
    readonly silent: ReadonlyMap<string, GardenDeed>;
    readonly outcome?: GardenOutcome;
}

/** Nothing has been operated yet. */
export const GARDEN_IDLE: GardenOperatorState = { running: false, asked: new Map(), silent: new Map() };

/** Operates the garden. */
export interface GardenOperator {
    /** Takes the device list as it was read. */
    readonly takeList: (list: StoredDeviceList) => void;
    /** Takes what the devices have answered. */
    readonly takeAnswers: (answers: DeviceAnswers) => void;
    /** Takes whether it rains: nothing is watered then that has not been told yet. */
    readonly takeRain: (rains: boolean) => void;
    /**
     * Has devices do something, as far as each of them can now.
     *
     * @param does - What they are to do.
     * @param ids - Their ids, in the order they are told.
     */
    readonly run: (does: GardenDeed, ids: readonly string[]) => void;
    /** Ends with the widget; `last` is called once what was started has been brought to its end. */
    readonly end: (last: () => void) => void;
}

/** One device that is to do something. */
interface Order {
    readonly id: string;
    readonly deed: GardenDeed;
    /** What it reported before: the same again is no answer. */
    readonly before: DeedReport;
    /** Whether the command is out. */
    sent: boolean;
    timer?: ReturnType<typeof setTimeout>;
    /** Settles once it is known what became of it, or nobody waits for it any more. */
    readonly settled: Promise<void>;
    /** Takes what became of it; nothing when nobody waits for it any more. */
    readonly settle: (result?: GardenResult) => void;
}

const pause = (ms: number): Promise<void> => new Promise(resolve => void setTimeout(resolve, ms));

/** Whether a device has reported something since. */
const isNew = (before: DeedReport, now: DeedReport): boolean => now.at !== before.at || now.since !== before.since;

/**
 * Operates a garden.
 *
 * @param write - Writes a value.
 * @param onState - Takes where it stands, with every change.
 * @returns The operator; it knows no garden yet.
 */
export function createGardenOperator(
    write: DeviceWrite,
    onState: (state: GardenOperatorState) => void,
): GardenOperator {
    let read: StoredDeviceList | undefined;
    let answers = NO_ANSWERS;
    let rains = false;
    /** The garden as it is now; missing without a list. */
    let garden: GardenSituation | undefined;

    /** How many sequences are under way: one that stops goes beside another. */
    let sequences = 0;
    const orders = new Map<string, Order>();
    const silent = new Map<string, Pick<Order, 'deed' | 'before'>>();
    let lastTap: { readonly at: number; readonly ids: ReadonlySet<string> } | undefined;
    let told: GardenOutcome['told'] = [];
    let gathering: ReturnType<typeof setTimeout> | undefined;
    let outcome: GardenOutcome | undefined;
    /** Who waits for an answer of ioBroker: each is asked whenever there is something new. */
    const listeners = new Set<() => void>();
    /** What is still to be done once the widget has gone; missing while it is there. */
    let lasts: (() => void)[] | undefined;

    const publish = (): void => {
        if (!lasts) {
            onState({
                running: sequences > 0,
                asked: new Map([...orders].map(([id, { deed }]) => [id, deed])),
                silent: new Map([...silent].map(([id, { deed }]) => [id, deed])),
                ...(outcome ? { outcome } : {}),
            });
        }
    };
    const deviceOf = (id: string): GardenDevice | undefined =>
        read?.kind === 'list' ? read.list.devices.filter(isGardenDevice).find(device => device.id === id) : undefined;
    const reportOf = (deed: GardenDeed, id: string): DeedReport | undefined =>
        garden && GARDEN_DEEDS[deed].report(garden, id);

    /** Says what became of the devices: at once when nobody is awaited any more, else with what follows in a moment. */
    const tellOutcome = (): void => {
        clearTimeout(gathering);
        gathering = undefined;
        outcome = { told };
        told = [];
    };
    const became = (id: string, deed: GardenDeed, result: GardenResult): void => {
        const device = deviceOf(id);
        if (!device || lasts) {
            return;
        }
        told = [...told, { device, deed, result }];
        if (!orders.size) {
            tellOutcome();
        } else {
            gathering ??= setTimeout(() => {
                tellOutcome();
                publish();
            }, GATHER_MS);
        }
    };

    /** Has a device do something from now on; what it was told before counts no more. */
    const order = (deed: GardenDeed, id: string, before: DeedReport): Order => {
        orders.get(id)?.settle();
        silent.delete(id);
        let resolve = (): void => undefined;
        const settled = new Promise<void>(done => {
            resolve = done;
        });
        const own: Order = {
            id,
            deed,
            before,
            sent: false,
            settled,
            settle: result => {
                if (orders.get(id) !== own) {
                    return;
                }
                clearTimeout(own.timer);
                orders.delete(id);
                if (result === 'silent' || (result === 'refused' && GARDEN_DEEDS[deed].urgent)) {
                    silent.set(id, { deed, before });
                }
                if (result) {
                    became(id, deed, result);
                }
                publish();
                resolve();
                listeners.forEach(listen => listen());
            },
        };
        orders.set(id, own);
        return own;
    };

    /** Whether what is known for something to do is of now: to stop water nothing but its valve is needed. */
    const isCurrent = (deed: GardenDeed): boolean => (GARDEN_DEEDS[deed].urgent ? answers.current : answers.allCurrent);

    /** Takes in what holds now: who did as told, and who has answered after all. */
    const observe = (): void => {
        garden = read?.kind === 'list' ? inRain(houseSituation(read, answers).garden, rains) : undefined;
        for (const { id, deed, before, settle } of [...orders.values()]) {
            const now = reportOf(deed, id);
            if (now?.point !== before.point) {
                settle();
            } else if (isCurrent(deed) && now.done && isNew(before, now)) {
                settle('done');
            }
        }
        let changed = false;
        for (const [id, { deed, before }] of [...silent]) {
            const now = reportOf(deed, id);
            // That it still runs is no answer to a stop. To anything else whatever a device says is one: it tells.
            const isAnswer = now && (now.done || now.waits || !GARDEN_DEEDS[deed].urgent);
            const answered = isAnswer && isCurrent(deed) && isNew(before, now);
            if (now?.point !== before.point || answered) {
                silent.delete(id);
                changed = true;
            }
        }
        if (changed) {
            publish();
        }
        listeners.forEach(listen => listen());
    };

    /** Whether only an answer is missing for what a device is to do. */
    const isComing = ({ id, deed }: Pick<Order, 'id' | 'deed'>): boolean =>
        !!garden && !!GARDEN_DEEDS[deed].awaits?.(garden, id);

    /**
     * Takes the next order that can be told out of some. While an answer is missing for each of them it waits for the
     * first one, as long as an answer may take.
     */
    const takeNext = async (those: Order[]): Promise<Order | undefined> => {
        const isReady = (one: Order): boolean => orders.get(one.id) !== one || !isComing(one);
        if (those.length && !those.some(isReady)) {
            let listen = (): void => undefined;
            const answered = new Promise<void>(resolve => {
                listen = () => {
                    if (those.some(isReady)) {
                        resolve();
                    }
                };
            });
            listeners.add(listen);
            await inTime(answered).catch(() => undefined);
            listeners.delete(listen);
        }
        const [next] = those.splice(Math.max(0, those.findIndex(isReady)), 1);
        return next;
    };

    /** Writes a value; `late` while ioBroker does not answer. */
    const send = async ({ oid, value }: DeviceCommand): Promise<'taken' | 'refused' | 'late'> => {
        try {
            const answer = write(oid, value);
            if (!answer) {
                return 'refused';
            }
            await inTime(answer, TAKEN_MS);
            return 'taken';
        } catch (error) {
            return error === NO_ANSWER ? 'late' : 'refused';
        }
    };

    /**
     * Tells one device what it is to do.
     *
     * @param own - What it is to do.
     * @param out - What has been written in this sequence: a command that reaches several goes out once.
     */
    const tell = async (own: Order, out: Map<string, ReturnType<typeof send>>): Promise<void> => {
        const { id, deed, settle } = own;
        const isWanted = (): boolean => orders.get(id) === own;
        const commandNow = (): ReturnType<(typeof GARDEN_DEEDS)[GardenDeed]['of']> =>
            garden && isCurrent(deed) ? GARDEN_DEEDS[deed].of(garden, id) : undefined;
        const command = commandNow();
        const text = JSON.stringify(command);
        let written = command && out.get(text);
        if (command?.first && !written) {
            const answer = await send(command.first);
            if (answer === 'taken') {
                await pause(GAP_MS);
            }
            if (!isWanted()) {
                return;
            }
            if (answer !== 'taken' || JSON.stringify(commandNow()) !== text) {
                settle('refused');
                return;
            }
        }
        if (!command) {
            settle('refused');
            return;
        }
        own.sent = true;
        own.timer = setTimeout(() => {
            const now = reportOf(deed, id);
            const hasAnswered = !!now && isNew(own.before, now);
            // It has said since that it did not: there is no doubt then.
            const isKnown = hasAnswered && !GARDEN_DEEDS[deed].urgent;
            settle(hasAnswered && now.waits && isCurrent(deed) ? 'waits' : isKnown ? 'refused' : 'silent');
        }, REPORT_MS);
        if (!written) {
            written = send(command.command);
            out.set(text, written);
        }
        void written.then(answer => {
            if (answer === 'refused') {
                settle('refused');
            }
        });
    };

    /** The last write is out and the widget gone: nobody waits for an answer any more. */
    const close = (): void => {
        clearTimeout(gathering);
        orders.forEach(({ timer }) => clearTimeout(timer));
        orders.clear();
        lasts?.splice(0).forEach(last => last());
    };

    /** Tells the devices one after the other. */
    const runSequence = async (those: readonly Order[]): Promise<void> => {
        const out = new Map<string, ReturnType<typeof send>>();
        sequences += 1;
        publish();
        const rest = [...those];
        for (let own = await takeNext(rest); own; own = await takeNext(rest)) {
            if (orders.get(own.id) === own) {
                await tell(own, out);
                await Promise.race([own.settled, pause(PACE_MS)]);
            }
        }
        sequences -= 1;
        if (lasts && !sequences) {
            close();
        }
        publish();
    };

    return {
        takeList: next => {
            read = next;
            observe();
        },
        takeAnswers: next => {
            answers = next;
            observe();
        },
        takeRain: next => {
            rains = next;
            observe();
        },
        run: (does, ids) => {
            const { reaches, urgent } = GARDEN_DEEDS[does];
            const here = garden;
            const now = performance.now();
            if (!here || !isCurrent(does) || lasts || (sequences && !urgent)) {
                return;
            }
            const able = ids.filter(id => canBeAsked(does, here, id) && orders.get(id)?.deed !== does);
            if (!able.length || (lastTap && now - lastTap.at < REPEAT_MS && able.some(id => lastTap?.ids.has(id)))) {
                return;
            }
            const all = [...new Set([...able, ...able.flatMap(id => reaches?.(here, id) ?? [])])].filter(
                id => orders.get(id)?.deed !== does,
            );
            lastTap = { at: now, ids: new Set(all) };
            if (urgent) {
                for (const { sent, deed, settle } of [...orders.values()]) {
                    if (!sent && !GARDEN_DEEDS[deed].urgent) {
                        settle();
                    }
                }
            }
            void runSequence(
                all.flatMap(id => {
                    const before = reportOf(does, id);
                    return before ? [order(does, id, before)] : [];
                }),
            );
        },
        end: last => {
            lasts = [...(lasts ?? []), last];
            if (!sequences) {
                close();
            }
        },
    };
}
