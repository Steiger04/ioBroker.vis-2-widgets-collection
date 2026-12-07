/**
 * The plan of the Wecker: what its parts need at Maßstab 1, at which Maßstab they stand in a box, and its stage.
 *
 * @module DateTimeAlarmCollectionWidget/alarmPlan
 * @remarks
 * Voll stands upright: the Bezeichnung with the switch at its end, the Uhrzeit-Steller (± above and below the digits),
 * the short text of the Wochentage, the Nächste-Zeile and the Wochentag keys, in one row or as 4 + 3. Einfach and the
 * tile only show (ADR-0122 Nachtrag „the types one operates“): the time, the lines, no controls. Everything is counted
 * with what is bound and the widest texts of the settings, never with a value: the size never follows a value, a
 * state or the clock. All of Voll grows by one Maßstab up to 2; the ± and the keys never fall below
 * {@link CONTROL_EDGE} px. Pure; all sizes in px.
 */
import { CONTROL_EDGE } from '../lib/datetime/controlEdge';
import { fixedTextWidths } from '../lib/datetime/textWidths';
import { timeTexts, type TimeText } from '../lib/datetime/timeAndDate';
import { weekdayKeysNeed, type WeekdayKeysForm } from '../lib/datetime/WeekdayKeys';
import { pillSizes, type PillSizes } from '../lib/widgetFamily/pillSizes';
import { SCALE_BOUNDS } from '../lib/widgetFamily/scaleRule';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import { boxHolds, type MeasuredBox, type SizeStage } from '../lib/widgetFamily/stageRule';
import { startArrangementOf } from '../lib/widgetFamily/startArrangement';

/** The measures of the Wecker at Maßstab 1, in px; lines in em of their font. */
export const ALARM_DESIGN = {
    /** The Bezeichnung, its line and its least width. */
    label: 15,
    labelLine: 1.3,
    labelLeast: 64,
    /** The switch at the end of the top line. */
    switchWidth: 58,
    /** The short text and the Nächste-Zeile. */
    text: 14,
    textLine: 1.4,
    /** The digits of the Tageszeit, AM or PM beside them. */
    digits: 48,
    digitLine: 1.1,
    period: 16,
    /** The ± keys and their sign. */
    key: CONTROL_EDGE,
    icon: 24,
    /** Between two parts. */
    gap: 8,
} as const;

/**
 * The width of the Nächste-Zeile and of the short text in em of their font: the longest one of the languages
 * („morgen · in 23 Std. 59 Min.“), not measured.
 */
export const LINE_WIDTH = 15;

/** One spacing unit at Maßstab 1, in px: the gap of the pill row. */
const SPACING = 8;

/** What a Wecker shows, by what is bound: never by a value. */
export interface AlarmContent {
    /** A Bezeichnung is set. */
    readonly named: boolean;
    /** Aktiv is bound and may be written: the switch. */
    readonly switched: boolean;
    /** Wochentage are bound and may be written: the keys. */
    readonly keyed: boolean;
    /** The Tageszeit may be written: the ±. */
    readonly stepped: boolean;
    /** AM or PM beside the digits. */
    readonly period: boolean;
}

/** What the plan reads: the content and the widths of a time in em. */
export interface AlarmInput {
    readonly content: AlarmContent;
    readonly textWidths: TextWidths<TimeText>;
}

/** The sizes of the Wecker at a Maßstab. */
export interface AlarmSizes {
    readonly scale: number;
    readonly label: number;
    readonly labelLeast: number;
    readonly text: number;
    readonly digits: number;
    readonly period: number;
    readonly key: number;
    readonly icon: number;
    readonly gap: number;
    readonly pills: PillSizes;
}

/** How the Wecker lies in a box. */
export interface AlarmPlan {
    /** Whether its controls stand: only in Voll. */
    readonly controls: boolean;
    /** The tile: one line below the Tageszeit, no Nächste-Zeile (for now, until the tile's own plan). */
    readonly tile: boolean;
    /** The form of the Wochentag keys. */
    readonly keys: WeekdayKeysForm;
    readonly sizes: AlarmSizes;
}

/**
 * The sizes at a Maßstab.
 *
 * @param scale - The Maßstab.
 * @returns The sizes.
 */
export function alarmSizesAt(scale: number): AlarmSizes {
    const d = ALARM_DESIGN;
    return {
        scale,
        label: d.label * scale,
        labelLeast: d.labelLeast * scale,
        text: d.text * scale,
        digits: d.digits * scale,
        period: d.period * scale,
        key: Math.max(CONTROL_EDGE, d.key * scale),
        icon: d.icon * scale,
        gap: d.gap * scale,
        pills: pillSizes(scale),
    };
}

/**
 * The need of the Wecker at Maßstab 1.
 *
 * @param input - The content and the widths.
 * @param controls - Whether its controls stand.
 * @param keys - The form of the Wochentag keys.
 * @param lines - The lines of text below the Tageszeit: the short text and the Nächste-Zeile, one on the tile.
 * @returns Width and height in px.
 */
export function alarmNeed(input: AlarmInput, controls: boolean, keys: WeekdayKeysForm, lines = 2): MeasuredBox {
    const d = ALARM_DESIGN;
    const { content } = input;
    const { digit, digitLeft, digitRight, colon, period } = input.textWidths;
    const column = (2 * digit + digitLeft + digitRight) * d.digits;
    const stepped = controls && content.stepped;
    const keyed = controls && content.keyed;
    const switched = controls && content.switched;
    const time = {
        width:
            2 * Math.max(column, stepped ? d.key : 0) +
            colon * d.digits +
            (content.period ? period * d.period + SPACING : 0),
        height: d.digits * d.digitLine + (stepped ? 2 * d.key : 0),
    };
    const head =
        content.named || switched
            ? {
                  width: (content.named ? d.labelLeast : 0) + (switched ? d.gap + d.switchWidth : 0),
                  height: Math.max(content.named ? d.label * d.labelLine : 0, switched ? d.key : 0),
              }
            : undefined;
    const text = { width: LINE_WIDTH * d.text, height: lines * d.text * d.textLine };
    const pills = keyed ? weekdayKeysNeed(keys, pillSizes(1), SPACING) : undefined;
    const parts = [head, time, text, pills].filter((part): part is MeasuredBox => part !== undefined);
    return {
        width: Math.max(...parts.map(part => part.width)),
        height: parts.reduce((sum, part) => sum + part.height, 0) + (parts.length - 1) * d.gap,
    };
}

/** The least Maßstab of the parts that only show: the short text keeps 11 px. */
const LEAST_SHOWN = SCALE_BOUNDS.minText / ALARM_DESIGN.text;

/**
 * The Maßstab a need takes in a box, up to 2.
 *
 * @param box - The box.
 * @param need - The need at Maßstab 1.
 * @returns The Maßstab.
 */
const scaleIn = (box: MeasuredBox, need: MeasuredBox): number =>
    Math.min(SCALE_BOUNDS.max, box.width / need.width, box.height / need.height);

/**
 * The form of the keys in a box: one row while it fits at Maßstab 1, else 4 + 3.
 *
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns The form.
 */
const keysFormIn = (box: MeasuredBox, input: AlarmInput): WeekdayKeysForm =>
    boxHolds(box)(alarmNeed(input, true, 'row')) ? 'row' : 'split';

/**
 * The stage of a box: Voll while everything stands at Maßstab 1, Einfach while what shows keeps 11 px, else the tile.
 *
 * @param box - The box.
 * @param input - The content and the widths.
 * @returns The stage.
 */
export function alarmStage(box: MeasuredBox, input: AlarmInput): SizeStage {
    if (boxHolds(box)(alarmNeed(input, true, keysFormIn(box, input)))) {
        return 'voll';
    }
    return scaleIn(box, alarmNeed(input, false, 'row')) >= LEAST_SHOWN ? 'einfach' : 'mini';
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
    const controls = stage === 'voll';
    const tile = stage === 'mini';
    const keys = keysFormIn(box, input);
    const scale = scaleIn(box, alarmNeed(input, controls, keys, tile ? 1 : 2));
    // The tile takes what its box holds; Voll and Einfach keep their least Maßstab.
    return { controls, tile, keys, sizes: alarmSizesAt(tile ? scale : Math.max(controls ? 1 : LEAST_SHOWN, scale)) };
}

/** The content of the Start-Anordnung: Bezeichnung, switch, ± and the keys in one row, the time with AM and PM. */
const START: AlarmInput = {
    content: { named: true, switched: true, keyed: true, stepped: true, period: true },
    textWidths: fixedTextWidths(
        timeTexts({ data: {}, lang: 'en' }, { digits: ALARM_DESIGN.digits, period: ALARM_DESIGN.period }),
    ),
};

/** The Start-Anordnung — upright, Voll, the keys in one row — with the start size. */
export const ALARM_START = startArrangementOf({
    least: alarmNeed(START, true, 'row'),
    stage: box => alarmStage(box, START),
    shows: box => alarmStage(box, START) === 'voll' && keysFormIn(box, START) === 'row',
});
