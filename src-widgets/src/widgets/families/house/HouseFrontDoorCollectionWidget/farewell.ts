/**
 * What the widget „Haustür“ says to who goes (ADR-0147): whether one can, what is still open, and the next step of the
 * farewell — first the lamps, then the lock.
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/farewell
 * @remarks
 * Guard rail „no false reassurance“: only the Lage des Hauses decides that one can go; what is not confirmed or not
 * readable is named and keeps the word back. Of a Geräteart the list has no device of nothing is said, so without a
 * lock there is no word about the door.
 *
 * Guard rail „the front door never opens unintentionally“: a step is an action of the family (`HouseOperation`), which
 * does what it says or nothing, and asks before it unlocks. Unlocking comes last: after every lamp, also one that did
 * not react. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { House } from '@/widgets/families/house/shared/House';
import { calmText, doubtTexts, houseBrief, noLightText, placesOf } from '@/widgets/families/house/shared/houseBrief';
import { doorPlan } from '@/widgets/families/house/shared/houseActions';
import {
    houseMessage,
    listNotes,
    nothingToWatch,
    smokeText,
    uncheckedLocks,
} from '@/widgets/families/house/shared/houseMessages';
import type { HouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import {
    hasValveTrouble,
    isWaterAwaited,
    openCount,
    type HouseSituation,
    type OpenKind,
} from '@/widgets/families/house/shared/houseSituation';
import { houseTexts, type HouseTexts } from '@/widgets/families/house/shared/houseTexts';
import { allOffText } from '@/widgets/families/house/shared/mainAction';
import { deedText, deviceName, silentText } from '@/widgets/families/house/shared/operationTexts';
import { doorSituation, type DoorSituation } from '@/widgets/families/house/shared/roomSituations';
import { doorText } from '@/widgets/families/house/shared/roomTexts';
import { STATE_LABELS } from '@/widgets/families/house/shared/stateLabels';
import { gardenName } from '@/widgets/families/house/shared/gardenTexts';
import { openValvesInFull } from '@/widgets/families/house/shared/valveTexts';
import { countedText } from '@/widgets/families/shared/countedText';

/** What is said to who goes. */
export interface Farewell {
    /** Whether one can go; `message`: there is nothing to say of the house, the title says why. */
    readonly says: 'calm' | 'wait' | 'smoke' | 'message';
    /** The word; the title of a message. */
    readonly word: string;
    /** What is open, where, and who is not readable; may be empty. */
    readonly text: string;
    /** The same in brief. */
    readonly line: string;
}

/** Several names as the language lists them: „Schlafzimmer und Bad“. */
const listed = (names: readonly string[], lang: string): string =>
    new Intl.ListFormat(lang, { type: 'conjunction' }).format(names);

/** What can be said of a Geräteart when every device of it is closed or off. */
const AT_REST: Readonly<Record<OpenKind, (situation: HouseSituation, lang: string) => string>> = {
    window: () => translate('house_spur_kein_fenster'),
    light: noLightText,
    lock: () => doorText('locked'),
};

/** The words for a calm house: of the Gerätearten it has. */
function restText(situation: HouseSituation, lang: string): string {
    const kinds = (['window', 'light', 'lock'] as const).filter(kind => situation.counts[kind].total);
    return kinds.length === 3
        ? calmText(situation, lang)
        : kinds.map(kind => AT_REST[kind](situation, lang)).join('. ');
}

/** What keeps one from going: water that should not run, who did not react, who is not readable, the windows, the lamps, the list itself. */
function waitText(house: Extract<House, { kind: 'list' }>, silent: HouseOperation['silent'], lang: string): string {
    const { open, unreadable, unconfirmed, counts, garden } = house.situation;
    const unread = [...unreadable.map(deviceName), ...garden.valves.unreadable.map(({ device }) => gardenName(device))];
    const ofKind = (kind: OpenKind): string[] => placesOf(open.filter(({ device }) => device.kind === kind));
    const said = [
        ...openValvesInFull(garden.valves),
        ...(silent.length ? [silentText(silent)] : []),
        ...(unread.length ? [translate('house_nicht_lesbar_wo', listed(unread, lang))] : []),
        ...(unconfirmed.length ? [translate('house_unbestaetigt_wo', listed(unconfirmed.map(deviceName), lang))] : []),
        ...(counts.window.open ? [translate('house_spur_fenster', listed(ofKind('window'), lang))] : []),
        ...(counts.light.open ? [translate('house_licht_an_wo', listed(ofKind('light'), lang))] : []),
        ...listNotes(house, lang),
        ...uncheckedLocks(house),
    ];
    return (said.length ? said : [translate('house_nur_noch_abschliessen')]).join('. ');
}

/**
 * What is said to who goes.
 *
 * @param house - The house.
 * @param silent - The devices that did not do what they were told.
 * @param lang - The language.
 * @returns The word and the text to it.
 */
export function farewellOf(house: House, silent: HouseOperation['silent'], lang: string): Farewell {
    const brief = houseBrief(house, lang).line.text;
    if (house.kind === 'list' && house.situation.smoke.length) {
        const where = smokeText(house.situation.smoke);
        const call = translate('house_ruf_draussen', house.list.emergencyNumber);
        // Where there is room for a line or two the number is not the part that is cut off.
        return {
            says: 'smoke',
            word: translate('house_raus_hier'),
            text: `${where}. ${call}`,
            line: `${call} ${where}`,
        };
    }
    const message = houseMessage(house) ?? nothingToWatch(house);
    if (message) {
        return { says: 'message', word: message.title, text: message.text, line: message.text };
    }
    const texts = houseTexts(house, lang);
    if (house.kind !== 'list' || !house.situation.current) {
        return { says: 'message', word: texts.line, text: '', line: '' };
    }
    const { situation } = house;
    if (situation.calm) {
        const line = restText(situation, lang);
        const text = [line, ...uncheckedLocks(house)].join('. ');
        return { says: 'calm', word: translate('house_geh_ruhig'), text, line };
    }
    const { open, unreadable, unconfirmed, incomplete } = situation;
    const isKnown = !unreadable.length && !unconfirmed.length && !incomplete;
    if (!open.length && isKnown && !hasValveTrouble(situation)) {
        return { says: 'message', word: translate('house_wird_gelesen'), text: '', line: '' };
    }
    return {
        says: 'wait',
        word: translate('house_moment_noch'),
        text: waitText(house, silent, lang),
        line: openCount(situation) ? [texts.line, ...doubtTexts({ incomplete })].join(' · ') : brief,
    };
}

/** The state of the front door as a word of its own. */
const doorLabel = (door: DoorSituation, current: boolean): string => {
    if (door === 'unknown') {
        return translate(current ? 'house_wird_gelesen' : 'house_chip_keine_verbindung');
    }
    if (door === 'incomplete') {
        return translate('house_unvollstaendig');
    }
    return translate(door === 'unreadable' ? 'house_nicht_lesbar' : STATE_LABELS[door]);
};

/**
 * What the Kartenkopf says: of the door, and the Lage des Hauses as its chip.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The second line, none without a lock, and the chip; a house without a lock is not called closed.
 */
export function farewellHead(house: House, lang: string): { readonly second?: string } & Pick<HouseTexts, 'chip'> {
    const { chip } = houseTexts(house, lang);
    const door = house.kind === 'list' ? doorSituation(house.situation) : undefined;
    if (house.kind !== 'list' || !door) {
        return house.kind === 'list' && house.situation.calm ? {} : { chip };
    }
    return { second: doorLabel(door, house.situation.current), chip };
}

/** The next step of the farewell. */
export interface FarewellStep {
    /** What the button stands for: a tap meant for one never does another. `rest`: there is nothing to do. */
    readonly kind: 'lights' | 'lock' | 'unlock' | 'rest';
    readonly label: string;
    /** Does it; none while it can not be done. */
    readonly run?: () => void;
}

/**
 * The next step of the farewell.
 *
 * @param house - The house.
 * @param operation - What can be operated.
 * @param lang - The language.
 * @returns The step; none where there is neither a lamp nor a lock.
 */
export function farewellStep(house: House, operation: HouseOperation, lang: string): FarewellStep | undefined {
    if (house.kind !== 'list') {
        return undefined;
    }
    const { situation } = house;
    const { counts, current, incomplete, smoke, devices } = situation;
    const { device, off, running, silent } = operation;
    const state = doorSituation(situation);
    if (!counts.light.total && !state) {
        return undefined;
    }
    const preview = !!operation.chooseRoom;
    const rest = (label: string): FarewellStep => ({ kind: 'rest', label });
    if (!current) {
        return rest(translate('house_chip_keine_verbindung'));
    }
    const doorStep = (kind: 'lock' | 'unlock'): FarewellStep | undefined => {
        const shown = preview ? doorPlan(house) : undefined;
        const door = shown ? { does: shown.does, held: 'busy', run: () => undefined } : operation.door;
        return door?.does === kind
            ? { kind, label: deedText(kind), ...(door.held ? {} : { run: door.run }) }
            : undefined;
    };
    if (smoke.length) {
        // The way out: who comes to help may have to come in.
        return (
            doorStep('unlock') ??
            rest(counts.light.total ? translate('house_licht_bleibt_an') : doorLabel(state!, true))
        );
    }
    const burning = devices.filter(
        ({ device: lamp, state: is }) =>
            lamp.kind === 'light' && is === 'on' && (preview ? !lamp.staysOn : device(lamp.id)?.does === 'off'),
    );
    const left = new Set(silent.map(({ device: { id } }) => id));
    // Who still fades out or did not react does not keep anyone from locking the door.
    const fresh = burning.filter(({ device: { id } }) => !left.has(id) && (running || !device(id)?.held));
    const lights = off('lights');
    const lightStep = (): FarewellStep => ({
        kind: 'lights',
        label: countedText('house_lichter_ausschalten', burning.length, lang),
        ...(lights && !lights.held ? { run: lights.run } : {}),
    });
    if (fresh.length) {
        return lightStep();
    }
    const lock = doorStep('lock');
    if (lock) {
        return lock;
    }
    if (burning.length) {
        return lightStep();
    }
    const { unreadable, unconfirmed, unknown, open } = counts.light;
    const lampsSay = (): string => {
        if (unreadable || unconfirmed || open || hasValveTrouble(situation)) {
            return houseTexts(house, lang).line;
        }
        if (incomplete) {
            return translate('house_unvollstaendig');
        }
        return unknown || isWaterAwaited(situation) ? translate('house_wird_gelesen') : allOffText(house);
    };
    return doorStep('unlock') ?? rest(state ? doorLabel(state, true) : lampsSay());
}
