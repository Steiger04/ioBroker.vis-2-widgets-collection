/**
 * What the widget „Haus“ says beyond what every widget of the whole house does (`widgets/families/house/shared/houseTexts`):
 * the three counters and the button „Alles aus“.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/houseOverviewTexts
 * @remarks
 * Guard rail „no false reassurance“: a counter says that all of its devices are closed only when each has said so, and
 * how many it heard. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { House } from '@/widgets/families/house/shared/House';
import { unreadableCount } from '@/widgets/families/house/shared/houseBrief';
import type { HouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import { OPEN_KINDS, type KindCount, type OpenKind } from '@/widgets/families/house/shared/houseSituation';

/** A counter: its label and what it counts. */
export interface HouseCounter {
    readonly kind: OpenKind;
    /** What it counts. */
    readonly name: string;
    /** The name with what its value leaves out. */
    readonly label: string;
    readonly value: string;
    /** The value where there is room for a few letters only. */
    readonly short: string;
    /** Whether a device of it is not readable, which the short value leaves out. */
    readonly unsure: boolean;
}

/** What stands for a count nobody knows. */
const UNKNOWN = '–';

/** No device of a Geräteart. */
const NONE: KindCount = { total: 0, open: 0, unreadable: 0, unknown: 0 };

/** The name of a counter. */
const nameOf: Readonly<Record<OpenKind, (total: number) => string>> = {
    window: () => translate('house_zaehler_fenster'),
    lock: total => translate(total > 1 ? 'house_zaehler_tueren' : 'house_haustuer'),
    light: () => translate('house_zaehler_licht'),
};

/** How many of a Geräteart are open. */
const openCount: Readonly<Record<OpenKind, (count: KindCount, lang: string) => string>> = {
    window: ({ open }, lang) => countedText('house_offen', open, lang),
    lock: ({ open, total }, lang) =>
        total === 1 ? translate('house_aufgeschlossen') : countedText('house_aufgeschlossen_n', open, lang),
    light: ({ open }, lang) => countedText('house_an', open, lang),
};

/** That all of a Geräteart are closed. */
const closedCount: Readonly<Record<OpenKind, (total: number, lang: string) => string>> = {
    window: (total, lang) => countedText('house_alle_zu', total, lang),
    lock: (total, lang) =>
        total === 1 ? translate('house_abgeschlossen') : countedText('house_alle_abgeschlossen', total, lang),
    light: total => translate(total === 1 ? 'house_aus' : 'house_alle_aus'),
};

/**
 * How many of a Geräteart are open, in a few letters. A lock never borrows the windows' word: a door that is not locked
 * is not an open one, and a closed one not a locked one.
 */
const openShort: Readonly<Record<OpenKind, (count: KindCount, lang: string) => string>> = {
    window: openCount.window,
    lock: (count, lang) => (count.total === 1 ? translate('house_aufgeschlossen_kurz') : openCount.lock(count, lang)),
    light: openCount.light,
};

/** That all of a Geräteart are closed, in a few letters. */
const closedShort: Readonly<Record<OpenKind, (total: number, lang: string) => string>> = {
    window: total => translate(total === 1 ? 'house_zu_kurz' : 'house_alle_zu_kurz'),
    lock: total => translate(total === 1 ? 'house_abgeschlossen_kurz' : 'house_alle_abgeschlossen_kurz'),
    light: closedCount.light,
};

/**
 * A counter.
 *
 * @param kind - Its Geräteart.
 * @param count - What its devices report.
 * @param known - Whether that is what holds now; without it nothing is counted.
 * @param lang - The language.
 * @returns The counter.
 */
function counterOf(kind: OpenKind, count: KindCount, known: boolean, lang: string): HouseCounter {
    const { total, open, unreadable, unknown } = count;
    const name = nameOf[kind](total);
    const says = (value: string, short = value): HouseCounter => ({
        kind,
        name,
        label: name,
        value,
        short,
        unsure: false,
    });
    if (!known) {
        return says(UNKNOWN);
    }
    if (!total) {
        return says(translate('house_kein_geraet'));
    }
    if (open) {
        return {
            ...says(openCount[kind](count, lang), openShort[kind](count, lang)),
            ...(unreadable ? { label: `${name} · ${unreadableCount(unreadable)}`, unsure: true } : {}),
        };
    }
    if (unreadable) {
        return { ...says(unreadableCount(unreadable), UNKNOWN), unsure: true };
    }
    return unknown ? says(UNKNOWN) : says(closedCount[kind](total, lang), closedShort[kind](total, lang));
}

/**
 * The three counters.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The counters, in the order their Gerätearten are named.
 */
export function houseCounters(house: House, lang: string): HouseCounter[] {
    const isList = house.kind === 'list';
    const isEmpty =
        house.kind === 'missing' || (isList && !house.list.devices.length && !house.newer && !house.dropped);
    const known = isEmpty || (isList && house.situation.current);
    return OPEN_KINDS.map(kind => counterOf(kind, (isList && house.situation.counts[kind]) || NONE, known, lang));
}

/** The button „Alles aus“. */
export interface HouseMainAction {
    readonly label: string;
    /** What a tap does; none while it does nothing. */
    readonly run?: () => void;
}

/** Whether every lamp that goes out with the others has reported that it is out, and every lock that it is locked. */
function allIsOff(house: House): boolean {
    if (house.kind !== 'list' || house.newer || house.dropped || !house.situation.current) {
        return false;
    }
    const { light, lock } = house.situation.counts;
    return (
        light.total + lock.total > 0 &&
        [light, lock].every(({ open, unreadable, unknown }) => open + unreadable + unknown === 0)
    );
}

/**
 * What the button says and does: „Alles aus“, then „Rückgängig“ while that is possible. While there is smoke the light
 * stays on.
 *
 * @param house - The house.
 * @param operation - What can be operated in it.
 * @param operation.off - „Alles aus“.
 * @param operation.undo - Takes it back.
 * @param operation.running - Whether devices are still being told.
 * @returns The button.
 */
export function mainAction(house: House, { off, undo, running }: HouseOperation): HouseMainAction {
    if (house.kind === 'list' && house.situation.smoke.length) {
        return { label: translate('house_licht_bleibt_an') };
    }
    if (undo) {
        return { label: translate('house_rueckgaengig'), run: undo };
    }
    const action = off('house');
    if (!action && !running && allIsOff(house)) {
        return { label: translate('house_alles_ist_aus') };
    }
    return { label: translate('house_alles_aus'), ...(action && !action.held ? { run: action.run } : {}) };
}
