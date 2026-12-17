/**
 * What the Lichtspur says: the moment in words, what is not known, and each lane as it is read aloud.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/lightTraceTexts
 * @remarks
 * Guard rail „no false reassurance“: that no light is on is said only of a moment every lamp is known of, and never on
 * a device list with gaps; whoever is not known is named. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { House } from '@/widgets/families/house/shared/House';
import { doubtTexts, houseBrief } from '@/widgets/families/house/shared/houseBrief';
import type { HouseTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { deviceName } from '@/widgets/families/house/shared/operationTexts';
import type { HouseSituation } from '@/widgets/families/house/shared/houseSituation';
import { doorText } from '@/widgets/families/house/shared/roomTexts';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { countedText } from '@/widgets/families/shared/countedText';
import { formatterOf } from '@/widgets/families/shared/formatters';
import { momentOf, type Lane, type MomentOfKind, type Silence, type Span, type Track } from './lightTrace';

/** The time of the clock as the language writes it. */
export const timeText = (at: number, zone: string, lang: string): string =>
    formatterOf(lang, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(at);

/** The name of a lane. */
export const laneName = ({ kind, name }: Lane): string =>
    name ?? translate(kind === 'door' ? 'house_haustuer' : 'house_setup_no_room');

const names = (lanes: readonly Lane[]): string => lanes.map(laneName).join(', ');

/** The keys of what is said of a moment, by what the lanes show. */
const MOMENT_TEXTS = {
    light: { open: 'house_spur_licht', closed: 'house_spur_kein_licht', unknown: 'house_spur_licht_unbekannt' },
    window: {
        open: 'house_spur_fenster',
        closed: 'house_spur_kein_fenster',
        unknown: 'house_spur_fenster_unbekannt',
    },
} as const;

/** What there is of the day: its lanes, and whether the device list they come from has gaps. */
export interface Traced {
    readonly lanes: readonly Lane[];
    readonly incomplete: boolean;
}

/** „Licht: Küche, Bad · nicht bekannt: Flur“. */
function kindText(kind: 'light' | 'window', { open, unknown }: MomentOfKind): string {
    const texts = MOMENT_TEXTS[kind];
    if (open.length) {
        return [
            translate(texts.open, names(open)),
            ...(unknown.length ? [translate('house_spur_unbekannt', names(unknown))] : []),
        ].join(' · ');
    }
    return unknown.length ? translate(texts.unknown, names(unknown)) : translate(texts.closed);
}

/**
 * What the lanes say of a moment: the light, the windows and the front door, as far as there are any.
 *
 * @param trace - What there is of the day.
 * @param trace.lanes - The lanes.
 * @param trace.incomplete - Whether the device list has gaps.
 * @param at - The moment.
 * @returns The texts, in this order.
 */
export function momentTexts({ lanes, incomplete }: Traced, at: number): readonly string[] {
    const { light, window, door } = momentOf(lanes, at);
    // On a list with gaps the good ends are left out: what is missing in it may have been on or open.
    const isSaid = ({ open, unknown }: MomentOfKind): boolean => !incomplete || open.length + unknown.length > 0;
    return [
        ...(lanes.some(lane => lane.light) && isSaid(light) ? [kindText('light', light)] : []),
        ...(lanes.some(lane => lane.window) && isSaid(window) ? [kindText('window', window)] : []),
        ...(door && !(incomplete && door === 'locked') ? [doorText(door)] : []),
        ...doubtTexts({ incomplete }),
    ];
}

/** What a lane says aloud of one of its tracks. */
const TRACK_TEXTS = {
    light: { closed: 'off', is: 'house_spur_licht_an', never: 'house_spur_licht_nie', about: 'house_spur_licht' },
    window: {
        closed: 'closed',
        is: 'house_spur_fenster_offen',
        never: 'house_spur_fenster_nie',
        about: 'house_spur_fenster_je',
    },
    door: { closed: 'locked', is: 'house_spur_aufgeschlossen', never: 'house_spur_immer_zu', about: undefined },
} as const;

/** The kinds of a lane's tracks. */
export type TrackKind = keyof typeof TRACK_TEXTS;

/** The kinds in the order they are drawn and read. */
export const TRACK_KINDS = Object.keys(TRACK_TEXTS) as readonly TrackKind[];

/** What the widget speaks of first: the light; without a lamp the windows, else the front door. */
function firstOf(lanes: readonly Lane[], at: number): { readonly kind: TrackKind } & MomentOfKind {
    const moment = momentOf(lanes, at);
    const kind = TRACK_KINDS.find(one => lanes.some(lane => lane[one])) ?? 'light';
    if (kind !== 'door') {
        return { kind, ...moment[kind] };
    }
    const door = lanes.filter(lane => lane.door);
    return {
        kind,
        open: moment.door === 'unlocked' ? door : [],
        unknown: moment.door === 'unknown' ? door : [],
    };
}

/**
 * The line of the Kartenkopf for a moment.
 *
 * @param trace - What there is of the day.
 * @param at - The moment.
 * @returns The light, without a lamp the windows, else the front door.
 */
export function momentLine(trace: Traced, at: number): string {
    const { open, unknown } = firstOf(trace.lanes, at);
    return trace.incomplete && !open.length && !unknown.length
        ? translate('house_unvollstaendig')
        : momentTexts(trace, at)[0];
}

/**
 * What the tile says: in how many rooms light is on now, and in which.
 *
 * @param house - The house.
 * @param lanes - Its lanes; `undefined` while there are none yet.
 * @param now - The end of the day.
 * @param lang - The language.
 * @returns The tile; it says that no light is on only once every lamp has said so.
 */
export function traceTile(house: House, lanes: readonly Lane[] | undefined, now: number, lang: string): HouseTile {
    const { says, line } = houseBrief(house, lang);
    if (says === 'smoke') {
        return { value: translate('house_rauch'), line, alarm: true };
    }
    if (house.kind !== 'list' || !house.situation.current || !house.situation.devices.length || !lanes) {
        return { value: UNKNOWN, line: says === 'unknown' ? line : { text: translate('house_wird_gelesen') } };
    }
    if (!lanes.length) {
        return { value: UNKNOWN, line: { text: translate('house_spur_nichts') } };
    }
    const { kind, open, unknown } = firstOf(lanes, now);
    const { incomplete } = house.situation;
    if (!open.length && (unknown.length || incomplete)) {
        return { value: UNKNOWN, line: { text: momentLine({ lanes, incomplete }, now), message: 'hinweis' } };
    }
    if (kind === 'door') {
        return {
            value: translate(open.length ? 'house_aufgeschlossen' : 'house_abgeschlossen'),
            line: { text: translate('house_haustuer') },
        };
    }
    const doubts = [
        ...(unknown.length ? [translate('house_spur_unbekannt', names(unknown))] : []),
        ...doubtTexts({ incomplete }),
    ];
    return {
        value: countedText(kind === 'light' ? 'house_an' : 'house_offen', open.length, lang),
        line: open.length
            ? {
                  text: [...doubts, names(open)].join(' · '),
                  ...(doubts.length ? { message: 'hinweis' } : {}),
              }
            : { text: translate(MOMENT_TEXTS[kind].closed) },
    };
}

/** The date of a moment, to tell one day of the calendar from the other. */
const dateAt = (at: number, zone: string): string =>
    formatterOf('en', { dateStyle: 'short', timeZone: zone }).format(at);

/**
 * A moment of the day as it is read aloud: „gestern 23:10. Licht: Küche. Alle Fenster zu“.
 *
 * @param trace - What there is of the day, and its zone.
 * @param trace.lanes - The lanes.
 * @param trace.incomplete - Whether the device list has gaps.
 * @param trace.span - The day.
 * @param trace.zone - The zone.
 * @param at - The moment.
 * @param lang - The language.
 * @returns The text.
 */
export function spokenMoment(
    { lanes, incomplete, span, zone }: Traced & { readonly span: Span; readonly zone: string },
    at: number,
    lang: string,
): string {
    const time = timeText(at, zone, lang);
    const when =
        at >= span.end
            ? translate('house_spur_jetzt', time)
            : dateAt(at, zone) === dateAt(span.end, zone)
              ? time
              : `${new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-1, 'day')} ${time}`;
    return [when, ...momentTexts({ lanes, incomplete }, at)].join('. ');
}

/** Why nobody knows. */
const SILENCE_TEXTS: Readonly<Record<Silence, string>> = {
    none: 'house_spur_nicht_aufgezeichnet',
    failed: 'house_spur_nicht_abrufbar',
    loading: 'house_spur_wird_gelesen',
};

/**
 * Why nobody knows.
 *
 * @param why - Why.
 * @returns The text: „nicht aufgezeichnet“.
 */
export const silenceText = (why: Silence): string => translate(SILENCE_TEXTS[why]);

/** Whose day nobody knows. */
const GAP_TEXTS = { none: 'house_spur_nicht_aufgezeichnet_wer', failed: 'house_spur_nicht_abrufbar_wer' } as const;

/**
 * The devices part of whose day is not known, where their lane shows something else.
 *
 * @param lanes - The lanes whose own text does not say it.
 * @param devices - What the devices report, for their rooms.
 * @returns A note for each reason; none while they are being read.
 */
export function gapNotes(lanes: readonly Lane[], devices: HouseSituation['devices']): readonly string[] {
    const gaps = lanes.flatMap(lane => lane.gaps);
    return (['none', 'failed'] as const).flatMap(reason => {
        const ids = new Set(gaps.filter(({ why }) => why === reason).map(({ device }) => device.id));
        const named = devices.filter(({ device }) => ids.has(device.id)).map(deviceName);
        return named.length ? [translate(GAP_TEXTS[reason], named.join(', '))] : [];
    });
}

/** How many stretches of a lane are read aloud: the last ones. */
const READ_ALOUD = 5;

/** A stretch of a lane to be drawn: nobody knows, or it is not at its good end. */
export interface DrawnStretch {
    readonly from: number;
    readonly to: number;
    readonly known: boolean;
}

/**
 * The stretches of a track that are to be seen: where light burnt, a window was open or the door was not locked, and
 * where nobody knows.
 *
 * @param track - The track.
 * @param kind - Its kind.
 * @returns The stretches; a window open and then tilted is one.
 */
export function drawnStretches(track: Track, kind: TrackKind): readonly DrawnStretch[] {
    const drawn: DrawnStretch[] = [];
    for (const { from, to, state } of track) {
        const last = drawn[drawn.length - 1];
        const known = state !== undefined;
        if (state === TRACK_TEXTS[kind].closed) {
            continue;
        }
        if (last?.to === from && last.known === known) {
            drawn[drawn.length - 1] = { ...last, to };
        } else {
            drawn.push({ from, to, known });
        }
    }
    return drawn;
}

/** The day a lane is of, and whether the device list has gaps. */
type DayOfLane = Pick<Traced, 'incomplete'> & { readonly span: Span; readonly zone: string };

/** „Licht an 06:30–07:10, seit 18:00“. */
function trackText(
    lane: Lane,
    kind: TrackKind,
    { span: { end }, incomplete }: DayOfLane,
    time: (at: number) => string,
): string | undefined {
    const track = lane[kind];
    if (!track) {
        return undefined;
    }
    const { is, never, about } = TRACK_TEXTS[kind];
    const drawn = drawnStretches(track, kind);
    const open = drawn.filter(({ known }) => known);
    const periods = open
        .slice(-READ_ALOUD)
        .map(({ from, to }) => (to >= end ? translate('house_spur_seit', time(from)) : `${time(from)}–${time(to)}`));
    const said = [
        ...(open.length > READ_ALOUD ? [translate('house_spur_zuletzt')] : []),
        ...(periods.length ? [translate(is, periods.join(', '))] : []),
    ].join(' ');
    const named = (why: string): string => (about ? translate(about, why) : why);
    if (open.length === drawn.length) {
        // Something that is missing in the list may have been on or open.
        return said || (incomplete ? named(translate('house_unvollstaendig')) : translate(never));
    }
    const reasons = lane.gaps.filter(({ device }) => (kind === 'door' ? 'lock' : kind) === device.kind);
    const unknown = reasons.length
        ? [...new Set(reasons.map(({ why }) => silenceText(why)))].join(', ')
        : translate('house_spur_teils_unbekannt');
    return said ? `${said}, ${unknown}` : named(unknown);
}

/**
 * A lane as it is read aloud.
 *
 * @param lane - The lane.
 * @param day - The day and its zone.
 * @param lang - The language.
 * @returns The text: „Küche: Licht an 06:30–07:10. Fenster nie offen“.
 */
export function laneText(lane: Lane, day: DayOfLane, lang: string): string {
    const said = TRACK_KINDS.map(kind => trackText(lane, kind, day, at => timeText(at, day.zone, lang)));
    return `${laneName(lane)}: ${said.filter(Boolean).join('. ')}`;
}
