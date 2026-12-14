/**
 * The plan of the Wecker: what its parts need, in which arrangement and at which Maßstab they stand in a box, and its
 * stage.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmPlan
 * @remarks
 * Voll carries everything bound (ADR-0122 Nachtrag „the types one operates“): the Bezeichnung with the switch at its
 * end, the Tageszeit as wheels, the Nächste-Zeile and the Wochentag keys, in one row or as 4 + 3 — upright (**Hoch**:
 * the keys on the ground, the light of the horizon between them and the texts) or side by side (**Breit**: the wheels
 * on the left, the line and the keys on the right). The short text of the Wochentage stands only where no keys say it.
 * Einfach and the tile only show. Einfach stands upright or in one row and gives up the Nächste-Zeile, then the short
 * text, then the Bezeichnung; the tile shows the Tageszeit, above it the Bezeichnung, below it one line, where they
 * fit (the line goes first). Of two arrangements the one with the larger Tageszeit wins.
 *
 * The Tageszeit is the Hauptanzeige and grows without an upper bound; everything else grows up to 2.0, and the
 * neighbours on the wheels and the keys never fall below {@link CONTROL_EDGE} px. Every line that can carry a Stellmeldung counts the longest
 * one of the language; the Bezeichnung counts it where it is the last line a stage shows. Everything is counted with
 * what is bound and the widest texts, never with a value: the size never follows a value, a state or the clock.
 * Pure; all sizes in px.
 */
import { CONTROL_EDGE } from '@/widgets/families/datetime/shared/controlEdge';
import type { LeavingOut } from '@/widgets/families/datetime/shared/leftOutReasons';
import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import type { MeasuredTexts } from '@/widgets/families/datetime/shared/textWidths';
import { SET_TIME_TEXT, timeTexts, type TimeText } from '@/widgets/families/datetime/shared/timeAndDate';
import { weekdayKeysNeed, type WeekdayKeysForm } from '@/widgets/families/datetime/shared/WeekdayKeys';
import { PILL_DESIGN, pillSizes, type PillSizes } from '@/widgets/families/shared/pillSizes';
import { fittingScale, leastScale, SCALE_BOUNDS } from '@/widgets/families/shared/scaleRule';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import { boxHolds, type MeasuredBox, type SizeStage } from '@/widgets/families/shared/stageRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';

/** The measures of the Wecker at Maßstab 1, in px; lines in em of their font. */
export const ALARM_DESIGN = {
    /** The Bezeichnung, its line and its least width. */
    label: 15,
    labelLine: 1.3,
    labelLeast: 64,
    /** The switch at the end of the top line: MUI's, which does not grow. */
    switchWidth: 58,
    /** The short text and the Nächste-Zeile. */
    text: 14,
    textLine: 1.4,
    /** The digits of the Tageszeit, AM or PM beside them. */
    digits: 48,
    digitLine: 1.1,
    period: 11,
    /** The room of a neighbour on the wheels, and its digits. */
    key: CONTROL_EDGE,
    neighbour: 23,
    /** The light over the horizon, between the texts and the keys on the ground. */
    light: 26,
    /**
     * How much of the height is left to the sky over the horizon before the parts grow on: between the Tageszeit and the
     * keys on the ground, or beneath all parts where none stand there.
     */
    horizon: { ground: 0.1, beneath: 0.14 },
    /** Between two parts. */
    gap: 8,
} as const;

/** One spacing unit at Maßstab 1, in px: the gap of the pill row, the room beside AM and PM. */
const SPACING = 8;

/** The texts of the Wecker the plan counts with: the time, the two lines, the longest Stellmeldung and short name of a day. */
export type AlarmText = TimeText | 'days' | 'next' | 'meldung' | 'key';

/** What a Wecker shows, by what is bound: never by a value. */
export interface AlarmContent {
    /** A Bezeichnung is set. */
    readonly named: boolean;
    /** Aktiv is bound and may be written: the switch. */
    readonly switched: boolean;
    /** Wochentage are bound and may be written: the keys. */
    readonly keyed: boolean;
    /** The Tageszeit may be written: the wheels. */
    readonly stepped: boolean;
    /** AM or PM beside the digits. */
    readonly period: boolean;
}

/** What the plan reads: the content and the widths of its texts in em. */
export interface AlarmInput {
    readonly content: AlarmContent;
    readonly textWidths: TextWidths<AlarmText>;
}

/** A line of text beside the Tageszeit: the Bezeichnung, the short text of the Wochentage, the Nächste-Zeile. */
export type AlarmLine = 'name' | 'days' | 'next';

/** How the parts lie: Voll `hoch` or `breit`, Einfach `stehend` or `reihe`, the tile `kachel`. */
export type AlarmArrangement = 'hoch' | 'breit' | 'stehend' | 'reihe' | 'kachel';

/** The sizes of the Wecker: everything but the Tageszeit at the Maßstab, the Tageszeit at its own. */
export interface AlarmSizes {
    readonly scale: number;
    readonly label: number;
    readonly labelLeast: number;
    readonly text: number;
    readonly digits: number;
    readonly period: number;
    readonly key: number;
    readonly neighbour: number;
    readonly light: number;
    /** The room left to the sky over the horizon, beside the {@link AlarmSizes.light}. */
    readonly horizon: number;
    readonly gap: number;
    readonly pills: PillSizes;
}

/** How the Wecker lies in a box. */
export interface AlarmPlan {
    readonly arrangement: AlarmArrangement;
    /** Whether its controls stand: only in Voll. */
    readonly controls: boolean;
    /** The lines it shows, from the top. */
    readonly lines: readonly AlarmLine[];
    /** The form of the Wochentag keys. */
    readonly keys: WeekdayKeysForm;
    /** Whether the Nächste-Zeile stands beside the switch, under the Bezeichnung; else in a line of its own below. */
    readonly nextBeside: boolean;
    readonly sizes: AlarmSizes;
}

/** The least Maßstab of the parts that only show: the short text keeps 11 px. */
export const LEAST_SHOWN = SCALE_BOUNDS.minText / ALARM_DESIGN.text;

/** The least Maßstab of Voll: the neighbours on the wheels and the keys keep {@link CONTROL_EDGE} px, every text 11 px (Umbau D). */
const LEAST_VOLL = leastScale(
    {
        controls: [ALARM_DESIGN.key, PILL_DESIGN.height],
        texts: [ALARM_DESIGN.label, ALARM_DESIGN.text, PILL_DESIGN.font],
    },
    CONTROL_EDGE,
);

/** On the tile the Tageszeit stays at least twice as large as its lines: it is the Hauptanzeige. */
const TILE_DIGITS = (2 * ALARM_DESIGN.text) / ALARM_DESIGN.digits;

/**
 * The sizes at a Maßstab.
 *
 * @param scale - The Maßstab of everything but the Tageszeit.
 * @param digitScale - The Maßstab of the Tageszeit; left out: the same.
 * @param horizon - The room left to the sky over the horizon; left out: none.
 * @returns The sizes.
 */
export function alarmSizesAt(scale: number, digitScale = scale, horizon = 0): AlarmSizes {
    const d = ALARM_DESIGN;
    return {
        scale,
        label: d.label * scale,
        labelLeast: d.labelLeast * scale,
        text: d.text * scale,
        digits: d.digits * digitScale,
        period: d.period * digitScale,
        key: Math.max(CONTROL_EDGE, d.key * scale),
        neighbour: d.neighbour * scale,
        light: d.light * scale,
        horizon,
        gap: d.gap * scale,
        pills: pillSizes(scale),
    };
}

/** One arrangement with its content: what the plan tries. */
interface Attempt {
    readonly arrangement: AlarmArrangement;
    readonly controls: boolean;
    readonly lines: readonly AlarmLine[];
    readonly keys: WeekdayKeysForm;
    /** The Nächste-Zeile takes a line of its own below the switch. */
    readonly nextBelow?: boolean;
    /** Its least Maßstab, and the least Maßstab of the Tageszeit as a share of it. */
    readonly least: number;
    readonly digitShare: number;
    /** How much larger the Tageszeit grows before the rest grows on; left out: alike. */
    readonly lead?: number;
}

/** A part's need. */
type Need = MeasuredBox;

const column = (parts: readonly (Need | undefined)[], gap: number): Need => {
    const shown = parts.filter((part): part is Need => part !== undefined);
    return {
        width: Math.max(0, ...shown.map(part => part.width)),
        height: shown.reduce((sum, part) => sum + part.height, 0) + Math.max(0, shown.length - 1) * gap,
    };
};

const row = (left: Need, right: Need, gap: number): Need => ({
    width: left.width + gap + right.width,
    height: Math.max(left.height, right.height),
});

/**
 * What an attempt needs.
 *
 * @param attempt - The arrangement and its content.
 * @param input - The content and the widths.
 * @param scale - The Maßstab of everything but the Tageszeit.
 * @param digitScale - The Maßstab of the Tageszeit.
 * @returns Width and height in px.
 */
function needOf(attempt: Attempt, input: AlarmInput, scale: number, digitScale: number): Need {
    const { content, textWidths: widths } = input;
    const s = alarmSizesAt(scale, digitScale);
    const stepped = attempt.controls && content.stepped;
    const switched = attempt.controls && content.switched;
    const keyed = attempt.controls && content.keyed;
    const has = (line: AlarmLine): boolean => attempt.lines.includes(line);
    // The last line a stage shows carries a Stellmeldung that has lost its place.
    const carriesName = has('name') && !has('days') && !has('next');

    const digitColumn = (2 * widths.digit + widths.digitLeft + widths.digitRight) * s.digits;
    const time = {
        width:
            2 * Math.max(digitColumn, stepped ? s.key : 0) +
            widths.colon * s.digits +
            (content.period ? widths.period * s.period + SPACING : 0),
        height: s.digits * ALARM_DESIGN.digitLine + (stepped ? 2 * s.key : 0),
    };
    const nameWidth = Math.max(s.labelLeast, carriesName ? widths.meldung * s.label : 0);
    const head =
        (has('name') && content.named) || switched
            ? {
                  width: (has('name') ? nameWidth : 0) + (switched ? s.gap + ALARM_DESIGN.switchWidth : 0),
                  height: Math.max(has('name') ? s.label * ALARM_DESIGN.labelLine : 0, switched ? s.key : 0),
              }
            : undefined;
    const lineOf = (text: number): Need => ({
        width: Math.max(text, widths.meldung) * s.text,
        height: s.text * ALARM_DESIGN.textLine,
    });
    const days = has('days') ? lineOf(widths.days) : undefined;
    const next = has('next') ? lineOf(widths.next) : undefined;
    const keys = keyed ? weekdayKeysNeed(attempt.keys, s.pills, SPACING, widths.key) : undefined;

    if (attempt.arrangement === 'reihe') {
        return row(time, column([head, days, next], s.gap), s.gap);
    }
    if (attempt.controls) {
        // The Nächste-Zeile stands under the Bezeichnung, the switch beside both or beside the Bezeichnung alone.
        const name = has('name') && content.named;
        const lines = column(
            [
                name ? { width: nameWidth, height: s.label * ALARM_DESIGN.labelLine } : undefined,
                attempt.nextBelow ? undefined : next,
            ],
            0,
        );
        const beside = {
            width: lines.width + (switched ? s.gap + ALARM_DESIGN.switchWidth : 0),
            height: Math.max(lines.height, switched ? s.key : 0),
        };
        const top = attempt.nextBelow ? column([beside, next], 0) : beside;
        if (attempt.arrangement === 'breit') {
            return row(time, column([top, days, keys], s.gap), 2 * s.gap);
        }
        // Between the Tageszeit and the keys on the ground lies the light of the horizon, more than the gap.
        return column([top, time, days, keys && { width: 0, height: s.light - s.gap }, keys], s.gap);
    }
    return column([head, time, days, next], s.gap);
}

/** The Maßstäbe an attempt takes in a box: everything up to 2, the Tageszeit without a bound. */
interface Scales {
    readonly scale: number;
    readonly digits: number;
    /** The room left to the horizon beneath the parts. */
    readonly horizon: number;
}

/**
 * Whether an attempt holds in a box: its need at its least Maßstab fits.
 *
 * @param attempt - The attempt.
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns Whether it holds.
 */
const holds = (attempt: Attempt, box: MeasuredBox, input: AlarmInput): boolean =>
    boxHolds(box)(needOf(attempt, input, attempt.least, attempt.least * attempt.digitShare));

/**
 * The Maßstäbe of an attempt in a box: everything at the largest Maßstab up to 2 that fits with the Tageszeit at its
 * least share, then the Tageszeit as large as the rest of the box allows.
 *
 * @param attempt - The attempt.
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns The Maßstäbe, never below the least.
 */
function scalesOf(attempt: Attempt, box: MeasuredBox, input: AlarmInput): Scales {
    // The parts leave its room to the sky while they are above their least Maßstab.
    const grounded = attempt.arrangement === 'hoch' && input.content.keyed;
    const sky = ALARM_DESIGN.horizon[grounded ? 'ground' : 'beneath'] * box.height;
    const fits = boxHolds({ ...box, height: box.height - sky });
    const share = attempt.digitShare;
    const lead = Math.max(share, attempt.lead ?? 1);
    const scale = Math.max(
        attempt.least,
        fittingScale(at => fits(needOf(attempt, input, at, at * lead)), SCALE_BOUNDS.max),
    );
    const digits = Math.max(
        scale * share,
        fittingScale(at => fits(needOf(attempt, input, scale, at)), Infinity),
    );
    const left = box.height - needOf(attempt, input, scale, digits).height;
    return {
        scale,
        digits,
        horizon: Math.max(0, Math.min(sky, left)),
    };
}

/** The lines of the content at its fullest; beside the keys, which say the days, without their short text. */
const fullLines = ({ named, keyed }: AlarmContent, controls = false): AlarmLine[] => [
    ...(named ? (['name'] as const) : []),
    ...(controls && keyed ? [] : (['days'] as const)),
    'next',
];

/** Voll's attempts in ranks: the keys in one row first, then 4 + 3; in each Hoch and Breit. */
function vollRanks(content: AlarmContent): Attempt[][] {
    const operates = content.stepped || content.switched || content.keyed;
    const least = operates ? LEAST_VOLL : LEAST_SHOWN;
    const forms: WeekdayKeysForm[] = content.keyed ? ['row', 'split'] : ['row'];
    return forms.map(keys =>
        (content.switched ? [false, true] : [false]).flatMap(nextBelow =>
            (['hoch', 'breit'] as const).map(arrangement => ({
                arrangement,
                controls: true,
                lines: fullLines(content, true),
                keys,
                nextBelow,
                least,
                digitShare: 1,
                // The Tageszeit stands against the width of the keys.
                lead: 1.6,
            })),
        ),
    );
}

/** Einfach's attempts in ranks, along its ladder: the Nächste-Zeile, then the short text, then the Bezeichnung go. */
function einfachRanks(content: AlarmContent): Attempt[][] {
    const steps: AlarmLine[][] = [];
    let lines = fullLines(content);
    for (const gone of [undefined, 'next', 'days', 'name'] as const) {
        lines = lines.filter(line => line !== gone);
        if (gone === undefined || steps[steps.length - 1].length !== lines.length) {
            steps.push(lines);
        }
    }
    return steps.map(shown =>
        (shown.length ? (['stehend', 'reihe'] as const) : (['stehend'] as const)).map(arrangement => ({
            arrangement,
            controls: false,
            lines: shown,
            keys: 'row' as const,
            least: LEAST_SHOWN,
            digitShare: 1,
        })),
    );
}

/** The tile's attempts, one per rank: the line under the Tageszeit goes first, then the Bezeichnung. */
function tileRanks(content: AlarmContent): Attempt[][] {
    const steps: AlarmLine[][] = content.named ? [['name', 'days'], ['name'], []] : [['days'], []];
    return steps.map(lines => [
        {
            arrangement: 'kachel',
            controls: false,
            lines,
            keys: 'row',
            // The Tageszeit alone takes what its box holds.
            least: lines.length ? LEAST_SHOWN : 0,
            digitShare: lines.length ? TILE_DIGITS : 1,
        },
    ]);
}

/**
 * The attempt a stage draws in a box: of the first rank with a holding attempt the one with the larger Tageszeit
 * (the earlier on a tie); a box too small for the stage draws its last attempt.
 *
 * @param ranks - The stage's attempts.
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns The attempt and its Maßstäbe.
 */
function chosen(ranks: Attempt[][], box: MeasuredBox, input: AlarmInput): { attempt: Attempt; scales: Scales } {
    for (const rank of ranks) {
        let best: { attempt: Attempt; scales: Scales } | undefined;
        for (const attempt of rank.filter(one => holds(one, box, input))) {
            const scales = scalesOf(attempt, box, input);
            if (!best || scales.digits > best.scales.digits) {
                best = { attempt, scales };
            }
        }
        if (best) {
            return best;
        }
    }
    const last = ranks[ranks.length - 1][0];
    return { attempt: last, scales: scalesOf(last, box, input) };
}

/**
 * The stage of a box: Voll while everything bound stands, Einfach while the Tageszeit at least shows with its lines'
 * least Maßstab, else the tile.
 *
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns The stage.
 */
export function alarmStage(box: MeasuredBox, input: AlarmInput): SizeStage {
    const any = (ranks: Attempt[][]): boolean => ranks.flat().some(attempt => holds(attempt, box, input));
    if (any(vollRanks(input.content))) {
        return 'voll';
    }
    return any(einfachRanks(input.content)) ? 'einfach' : 'mini';
}

/**
 * How the Wecker lies in a box.
 *
 * @param stage - The stage it is drawn in.
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns The plan.
 */
export function alarmPlan(stage: SizeStage, box: MeasuredBox, input: AlarmInput): AlarmPlan {
    const ranks =
        stage === 'voll'
            ? vollRanks(input.content)
            : stage === 'einfach'
              ? einfachRanks(input.content)
              : tileRanks(input.content);
    const { attempt, scales } = chosen(ranks, box, input);
    return {
        arrangement: attempt.arrangement,
        controls: attempt.controls,
        lines: attempt.lines,
        keys: attempt.keys,
        nextBeside: !attempt.nextBelow,
        sizes: alarmSizesAt(scales.scale, scales.digits, scales.horizon),
    };
}

/** What a stage leaves out of the content: the controls, each only where it can be operated, and the lines. */
export interface AlarmLeftOut extends Readonly<Record<AlarmLine, boolean>> {
    readonly switched: boolean;
    readonly stepped: boolean;
    readonly keyed: boolean;
}

/**
 * What the Wecker leaves out, for the reasons and the Mini-Dialog of the family (`widgets/families/datetime/shared/leftOutReasons`): the
 * switch, the wheels and the Wochentag keys are controls, the lines content — the tile never shows the Nächste-Zeile.
 */
export const ALARM_LEFT_OUT: LeavingOut<AlarmInput, AlarmLeftOut> = {
    stage: alarmStage,
    leftOut: (stage, box, input) => {
        const { content } = input;
        const plan = alarmPlan(stage, box, input);
        const lineGone = (line: AlarmLine): boolean =>
            fullLines(content, plan.controls).includes(line) && !plan.lines.includes(line);
        return {
            switched: content.switched && !plan.controls,
            stepped: content.stepped && !plan.controls,
            keyed: content.keyed && !plan.controls,
            name: lineGone('name'),
            days: lineGone('days'),
            next: lineGone('next'),
        };
    },
    parts: {
        switched: 'control',
        stepped: 'control',
        keyed: 'control',
        name: 'content',
        days: 'content',
        next: 'content',
    },
};

/**
 * The texts of the Wecker the plan counts with, measured in the font it shows.
 *
 * @param lang - The language.
 * @param words - The words of the lines: what the language may write in them.
 * @param words.days - Every short text of the Wochentage that may be the longest.
 * @param words.next - Every Nächste-Zeile that may be the longest.
 * @param words.meldungen - Every Stellmeldung of the Wecker.
 * @param words.keys - The short names of the days on the Wochentag keys.
 * @returns The texts.
 */
export const alarmTexts = (
    lang: string,
    words: {
        readonly days: () => readonly string[];
        readonly next: () => readonly string[];
        readonly meldungen: () => readonly string[];
        readonly keys: () => readonly string[];
    } = { days: () => [], next: () => [], meldungen: () => [], keys: () => [] },
): MeasuredTexts<AlarmText> => ({
    ...timeTexts({ data: {}, lang }, { digits: ALARM_DESIGN.digits, period: ALARM_DESIGN.period, text: SET_TIME_TEXT }),
    days: { texts: words.days, font: ALARM_DESIGN.text, fixed: 10 },
    // „morgen · in 23 Std. 59 Min.“
    next: { texts: words.next, font: ALARM_DESIGN.text, fixed: 15 },
    meldung: { texts: words.meldungen, font: ALARM_DESIGN.text, fixed: 10 },
    // „Wed“, the widest in the vis-2 languages: 2.05 em in Roboto at the pill's weight.
    key: { texts: words.keys, font: PILL_DESIGN.font, sx: { fontWeight: 500 }, fixed: 2.2 },
});

/** The content of the Start-Anordnung: Bezeichnung, switch, wheels and the keys in one row, the time with AM and PM. */
const START: AlarmInput = {
    content: { named: true, switched: true, keyed: true, stepped: true, period: true },
    textWidths: fixedTextWidths(alarmTexts('en')),
};

/** The Start-Anordnung — Hoch, Voll, the keys in one row — with the start size. */
export const ALARM_START = startArrangementOf({
    least: needOf(vollRanks(START.content)[0][0], START, LEAST_VOLL, LEAST_VOLL),
    stage: box => alarmStage(box, START),
    shows: box => {
        if (alarmStage(box, START) !== 'voll') {
            return false;
        }
        const plan = alarmPlan('voll', box, START);
        return plan.arrangement === 'hoch' && plan.keys === 'row';
    },
});
