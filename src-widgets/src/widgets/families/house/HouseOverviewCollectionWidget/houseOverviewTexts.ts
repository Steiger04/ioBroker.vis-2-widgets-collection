/**
 * What the widget „Haus“ says beyond what every widget of the whole house does (`widgets/families/house/shared/houseTexts`):
 * the three counters.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/houseOverviewTexts
 * @remarks
 * Guard rail „no false reassurance“: a counter says that all of its devices are closed only when each has said so and
 * the list names them all, and how many it heard. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import { countedText } from '@/widgets/families/shared/countedText';
import type { House } from '@/widgets/families/house/shared/House';
import { doubtTexts } from '@/widgets/families/house/shared/houseBrief';
import { OPEN_KINDS, type KindCount, type OpenKind } from '@/widgets/families/house/shared/houseSituation';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';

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
    /** Whether something of it can not be relied on, which the short value leaves out. */
    readonly unsure: boolean;
}

/** What a counter counts. */
interface Counted extends KindCount {
    /** How many are on and stay so: not open, but „all off“ is not said of them. */
    readonly staying: number;
}

/** No device of a Geräteart. */
const NONE: Counted = { total: 0, open: 0, unreadable: 0, unknown: 0, unconfirmed: 0, staying: 0 };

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
const closedCount: Readonly<Record<OpenKind, (count: Counted, lang: string) => string>> = {
    window: ({ total }, lang) => countedText('house_alle_zu', total, lang),
    lock: ({ total }, lang) =>
        total === 1 ? translate('house_abgeschlossen') : countedText('house_alle_abgeschlossen', total, lang),
    light: ({ total, staying }, lang) =>
        staying
            ? countedText('house_bleibt_an', staying, lang)
            : translate(total === 1 ? 'house_aus' : 'house_alle_aus'),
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
const closedShort: typeof closedCount = {
    window: ({ total }) => translate(total === 1 ? 'house_zu_kurz' : 'house_alle_zu_kurz'),
    lock: ({ total }) => translate(total === 1 ? 'house_abgeschlossen_kurz' : 'house_alle_abgeschlossen_kurz'),
    light: (count, lang) => {
        const { total, staying } = count;
        if (!staying) {
            return closedCount.light(count, lang);
        }
        return staying < total ? translate('house_rest_aus') : countedText('house_an', staying, lang);
    },
};

/**
 * A counter.
 *
 * @param kind - Its Geräteart.
 * @param count - What its devices report.
 * @param known - Whether that is what holds now; without it nothing is counted.
 * @param incomplete - Whether the list has gaps: then they are not all of their kind.
 * @param lang - The language.
 * @returns The counter.
 */
function counterOf(kind: OpenKind, count: Counted, known: boolean, incomplete: boolean, lang: string): HouseCounter {
    const { total, open, unknown } = count;
    const doubts = doubtTexts({ ...count, incomplete });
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
    if (open) {
        return {
            ...says(openCount[kind](count, lang), openShort[kind](count, lang)),
            ...(doubts.length ? { label: [name, ...doubts].join(' · '), unsure: true } : {}),
        };
    }
    if (doubts.length) {
        return { ...says(doubts.join(' · '), UNKNOWN), unsure: true };
    }
    if (!total) {
        return says(translate('house_kein_geraet'));
    }
    return unknown ? says(UNKNOWN) : says(closedCount[kind](count, lang), closedShort[kind](count, lang));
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
        house.kind === 'missing' || (isList && !house.situation.devices.length && !house.situation.incomplete);
    const known = isEmpty || (isList && house.situation.current);
    const incomplete = isList && house.situation.incomplete;
    return OPEN_KINDS.map(kind =>
        counterOf(
            kind,
            isList
                ? {
                      ...house.situation.counts[kind],
                      staying: kind === 'light' ? house.situation.staying.length : 0,
                  }
                : NONE,
            known,
            incomplete,
            lang,
        ),
    );
}
