/**
 * What the widget „Haus“ says of its house: the Kartenkopf's line and chip, the message over the picture, the
 * notes below it, the three counters and the button „Alles aus“.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/houseOverviewTexts
 * @remarks
 * Guard rail „no false reassurance“: the Lage (`widgets/families/house/shared/houseSituation`) decides whether the
 * house is calm; here it only gets its words. Smoke comes before everything else. A counter says that all of its
 * devices are closed only when each has said so, and how many it heard. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { KartenkopfChip } from '@/widgets/families/shared/Kartenkopf';
import { HOUSE_STATE_ID } from '@/widgets/families/house/shared/deviceList';
import type { House } from '@/widgets/families/house/shared/House';
import type { HouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import {
    OPEN_KINDS,
    type DeviceSituation,
    type HouseSituation,
    type KindCount,
    type OpenKind,
} from '@/widgets/families/house/shared/houseSituation';

/** A message that stands in for the picture or over it. */
export interface HouseMessage {
    readonly title: string;
    readonly text: string;
    /** Whether it is the smoke alarm. */
    readonly alarm?: true;
}

/** A counter: its label and what it counts. */
export interface HouseCounter {
    readonly kind: OpenKind;
    readonly label: string;
    readonly value: string;
}

/** What the widget says. */
export interface HouseTexts {
    /** The Kartenkopf's second line; empty while there is nothing to say. */
    readonly line: string;
    readonly chip?: KartenkopfChip;
    readonly message?: HouseMessage;
    /** What is to know of the list itself. */
    readonly notes: readonly string[];
    readonly counters: readonly HouseCounter[];
}

/** What stands for a count nobody knows. */
const UNKNOWN = '–';

/** No device of a Geräteart. */
const NONE: KindCount = { total: 0, open: 0, unreadable: 0, unknown: 0 };

/** A Geräteart in the line of what is open: „2 Fenster“, „Haustür“, „3 Lichter“. */
const openText: Readonly<Record<OpenKind, (count: number, lang: string) => string>> = {
    window: (count, lang) => countedText('house_fenster', count, lang),
    lock: (count, lang) => (count === 1 ? translate('house_haustuer') : countedText('house_tueren', count, lang)),
    light: (count, lang) => countedText('house_lichter', count, lang),
};

/** The label of a counter. */
const labelOf: Readonly<Record<OpenKind, (total: number) => string>> = {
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

/** „n nicht lesbar“. */
const unreadableCount = (count: number): string => translate('house_n_nicht_lesbar', String(count));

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
    const label = labelOf[kind](total);
    if (!known) {
        return { kind, label, value: UNKNOWN };
    }
    if (!total) {
        return { kind, label, value: translate('house_kein_geraet') };
    }
    if (open) {
        return {
            kind,
            label: unreadable ? `${label} · ${unreadableCount(unreadable)}` : label,
            value: openCount[kind](count, lang),
        };
    }
    if (unreadable) {
        return { kind, label, value: unreadableCount(unreadable) };
    }
    return { kind, label, value: unknown ? UNKNOWN : closedCount[kind](total, lang) };
}

/** Where the smoke is: the rooms, for a detector without one its name. */
const smokeText = (smoke: readonly DeviceSituation[]): string => {
    const places = new Set(smoke.map(({ room, device }) => room?.name || device.name).filter(Boolean));
    return places.size ? translate('house_rauch_in', [...places].join(', ')) : translate('house_rauch');
};

/** The line and the chip of a house whose devices are known. */
function situationTexts(
    { current, smoke, open, counts, unreadable, loading, calm }: HouseSituation,
    complete: boolean,
    lang: string,
): Pick<HouseTexts, 'line' | 'chip'> {
    if (smoke.length) {
        return { line: smokeText(smoke), chip: { text: translate('house_rauch'), tone: 'störung' } };
    }
    if (!current) {
        return {
            line: translate('house_keine_verbindung'),
            chip: { text: translate('house_chip_keine_verbindung'), tone: 'hinweis' },
        };
    }
    const silent = unreadable.length;
    if (open.length) {
        return {
            line: [
                ...OPEN_KINDS.filter(kind => counts[kind].open).map(kind => openText[kind](counts[kind].open, lang)),
                ...(silent ? [unreadableCount(silent)] : []),
            ].join(' · '),
            chip: { text: translate('house_noch', String(open.length)), tone: 'heizt' },
        };
    }
    if (silent) {
        return {
            line: countedText('house_geraete_unlesbar', silent, lang),
            chip: { text: unreadableCount(silent), tone: 'hinweis' },
        };
    }
    if (loading) {
        return { line: translate('house_wird_gelesen') };
    }
    if (!complete) {
        return { line: '', chip: { text: translate('house_unvollstaendig'), tone: 'hinweis' } };
    }
    return calm
        ? { line: translate('house_alles_zu'), chip: { text: translate('house_chip_alles_zu'), tone: 'neutral' } }
        : { line: '' };
}

/** The message of a list that could not be read. */
const unreadableList = (text: string): Pick<HouseTexts, 'line' | 'chip' | 'message'> => {
    const title = translate('house_liste_nicht_lesbar');
    return {
        line: title,
        chip: { text: translate('house_nicht_lesbar'), tone: 'hinweis' },
        message: { title, text },
    };
};

/** A house nobody has set up. */
const notSetUp = (): Pick<HouseTexts, 'line' | 'chip' | 'message'> => ({
    line: translate('house_noch_kein_geraet'),
    chip: { text: translate('house_nicht_eingerichtet'), tone: 'neutral' },
    message: { title: translate('house_nicht_eingerichtet'), text: translate('house_einrichten_weg') },
});

/**
 * What the widget says of its house.
 *
 * @param house - The house.
 * @param lang - The language.
 * @returns The texts.
 */
export function houseTexts(house: House, lang: string): HouseTexts {
    const counters = (counts: HouseSituation['counts'] | undefined, known: boolean): HouseCounter[] =>
        OPEN_KINDS.map(kind => counterOf(kind, counts?.[kind] ?? NONE, known, lang));
    switch (house.kind) {
        case 'loading':
            return { line: translate('house_wird_gelesen'), notes: [], counters: counters(undefined, false) };
        case 'failed':
            return {
                ...unreadableList(translate('house_liste_nicht_geliefert')),
                notes: [],
                counters: counters(undefined, false),
            };
        case 'unreadable':
            return {
                ...unreadableList(translate('house_liste_keine', HOUSE_STATE_ID)),
                notes: [],
                counters: counters(undefined, false),
            };
        case 'missing':
            return { ...notSetUp(), notes: [], counters: counters(undefined, true) };
        case 'list': {
            const { list, newer, dropped, situation } = house;
            const complete = !newer && !dropped;
            if (!list.devices.length && complete) {
                return { ...notSetUp(), notes: [], counters: counters(undefined, true) };
            }
            return {
                ...situationTexts(situation, complete, lang),
                ...(situation.smoke.length
                    ? {
                          message: {
                              title: smokeText(situation.smoke),
                              text: translate('house_rauch_anweisung', list.emergencyNumber),
                              alarm: true,
                          },
                      }
                    : {}),
                notes: [
                    ...(newer ? [translate('house_neuere_version')] : []),
                    ...(dropped ? [countedText('house_eintraege_unbrauchbar', dropped, lang)] : []),
                ],
                counters: counters(situation.counts, situation.current),
            };
        }
    }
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
