/**
 * The plan of the Zeitraum (ADR-0138, ADR-0122 Nachtrag „the types one operates“): its face through the size stages
 * of the family, by its Maßstab rule, and the sizes of its Stellfläche.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodPlan
 * @remarks
 * - **Voll:** the Bezeichnung with the switch, the Lagezeile with its second part, Von and Bis as fields, side by side
 *   or stacked; the bar and the Dauer-Pillen while they fit — they do not count, the pills going first. Two
 *   arrangements: **Hoch**, everything below each other, and **Quer**, Lagezeile, fields and switch in one row below
 *   the Bezeichnung. The larger Lagezeile wins; Hoch with the fields side by side on a tie.
 * - **Einfach:** only shows — the Bezeichnung, the Lagezeile, Von–Bis as text and the bar; ladder: the bar, the
 *   second part of the Lagezeile, the Von–Bis text, the Bezeichnung.
 * - **Kachel:** below Einfach's least box: the first part of the Lagezeile, the Bezeichnung above it where it fits.
 *
 * The Lagezeile is the Hauptanzeige: it fills without a bound and keeps 11 px at least; every other part grows to 2.0
 * at most and keeps its texts at 11 px. The plan counts the longest text of each part in the language (measured, or
 * fixed where nothing is measured): the Lagezeile is never cut, and the size never follows a value, the Lage or a
 * Stellmeldung. Where a stage has dropped the second part of the Lagezeile, the place of the Stellmeldung, the plan
 * counts the longest Stellmeldung as the text of the line that carries it then. Pure; all sizes in px.
 */
import { CONTROL_EDGE } from '@/widgets/families/datetime/shared/controlEdge';
import type { LeavingOut } from '@/widgets/families/datetime/shared/leftOutReasons';
import { leastMonthSheetBox, monthSheetNeed } from '@/widgets/families/datetime/shared/monthSheetPlan';
import { PILL_DESIGN } from '@/widgets/families/shared/pillSizes';
import { SCALE_BOUNDS, fittingScale, leastScale } from '@/widgets/families/shared/scaleRule';
import {
    boxHolds,
    type DrawnStage,
    type MeasuredBox,
    type SizeRule,
    type SizeStage,
} from '@/widgets/families/shared/stageRule';
import { startArrangementOf } from '@/widgets/families/shared/startArrangement';

/** The sizes of the face at Maßstab 1 (Startwerte). */
export const PERIOD_DESIGN = {
    /** The name line, beside the switch, and its least width. */
    name: 16,
    nameLine: 1.3,
    nameLeast: 64,
    /** The first part of the Lagezeile, the Hauptanzeige. */
    lage: 20,
    lageLine: 1.25,
    /** Its second part. */
    second: 14,
    secondLine: 1.3,
    /** The bar's room: the now mark stands as high. */
    bar: 16,
    /** A field: its caption, its value, padding and line. */
    caption: 12,
    captionLine: 1.3,
    value: 16,
    valueLine: 1.3,
    fieldPad: 6,
    /** The switch: as wide as its track and room, as high as a control. */
    switchWidth: 52,
    /** Between two parts. */
    gap: 8,
} as const;

const D = PERIOD_DESIGN;

/** The widths of the Zeitraum's texts in em of their own size: the longest of each in the language. */
export interface PeriodTextWidths {
    /** The first part of the Lagezeile of the Art, a Stellmeldung on the tile included. */
    readonly lageFirst: number;
    /** Its second part, the Stellmeldungen included. */
    readonly lageSecond: number;
    /** The value of a field. */
    readonly value: number;
    /** The longest Stellmeldung. */
    readonly meldung: number;
}

/**
 * Fixed widths while nothing is measured, and for the start size: the longest texts of Zeitpunkte, the widest Art, in
 * the longest language.
 */
export const PERIOD_FIXED_WIDTHS: PeriodTextWidths = { lageFirst: 18, lageSecond: 17, value: 11, meldung: 10 };

/** What the face shows of the settings. */
export interface PeriodContentFlags {
    /** A Bezeichnung is set. */
    readonly named: boolean;
    /** The switch: a writable Aktiv. */
    readonly switched: boolean;
    /** The Dauer-Pillen: shown and with a writable Bis. */
    readonly pills: boolean;
}

/** What the plan of a Zeitraum is made from. */
export interface PeriodInput {
    readonly content: PeriodContentFlags;
    /** The widths of its texts as measured; fixed ones where left out. */
    readonly textWidths?: Partial<PeriodTextWidths>;
}

/** Where the parts of Voll stand. */
export type PeriodArrangement = 'hoch' | 'quer';

/** What a stage shows. */
export interface PeriodShows {
    readonly name: boolean;
    readonly switch: boolean;
    /** The second part of the Lagezeile. */
    readonly second: boolean;
    /** Von and Bis as fields (Voll). */
    readonly fields: boolean;
    /** Von–Bis as text (Einfach). */
    readonly span: boolean;
    readonly bar: boolean;
    readonly pills: boolean;
}

/** Where a Stellmeldung of the second part stands in a stage: its place, or a line it takes, or none. */
export type MeldungPlace = 'second' | 'span' | 'name' | 'lage' | 'none';

/** The plan of the Zeitraum in a box. */
export interface PeriodPlan {
    /** Whether the box holds the stage at its least Maßstab. */
    readonly holds: boolean;
    readonly arrangement: PeriodArrangement;
    /** Von and Bis side by side (Hoch; in Quer they always are). */
    readonly fieldsBeside: boolean;
    readonly shows: PeriodShows;
    readonly meldungAt: MeldungPlace;
    /** The Maßstab of every part but the Lagezeile, and the Lagezeile's. */
    readonly scale: number;
    readonly lageScale: number;
}

/**
 * The least Maßstab of the parts: their texts keep 11 px (the caption of a field the smallest), up to the thousandth
 * the Maßstab is found in.
 */
const LEAST_SCALE =
    Math.ceil(leastScale({ controls: [], texts: [D.caption, D.value, D.second, D.name] }) * 1000) / 1000;

/** The least Maßstab of the Lagezeile's first part. */
const LEAST_LAGE = SCALE_BOUNDS.minText / D.lage;

/** The widths of the texts: measured, fixed where left out. */
const widthsOf = (input: PeriodInput): PeriodTextWidths => ({ ...PERIOD_FIXED_WIDTHS, ...input.textWidths });

/** A need: width and height in px. */
type Need = MeasuredBox;

/** Parts one below the other, a gap between two. */
const stacked = (parts: readonly Need[], gap: number): Need => ({
    width: Math.max(0, ...parts.map(part => part.width)),
    height: parts.reduce((sum, part) => sum + part.height, 0) + gap * Math.max(0, parts.length - 1),
});

/** The measures a layout is counted with. */
interface Counting {
    readonly content: PeriodContentFlags;
    readonly widths: PeriodTextWidths;
}

/** A field at a Maßstab. */
const fieldAt = (s: number, widths: PeriodTextWidths): Need => ({
    width: (widths.value * D.value + 2 * D.fieldPad) * s + 2,
    height: (D.caption * D.captionLine + D.value * D.valueLine + 2 * D.fieldPad) * s + 2,
});

/** The Lagezeile at a Maßstab of its first part and of the rest; the second part only where shown. */
const lageAt = (
    s: number,
    l: number,
    widths: PeriodTextWidths,
    second: boolean,
    firstWidth = widths.lageFirst,
): Need => ({
    width: Math.max(firstWidth * D.lage * l, second ? widths.lageSecond * D.second * s : 0),
    height: D.lage * D.lageLine * l + (second ? D.second * D.secondLine * s : 0),
});

/** A layout of Voll: its arrangement, the form of its fields and the optional parts it draws. */
interface VollLayout {
    readonly arrangement: PeriodArrangement;
    readonly beside: boolean;
    readonly bar: boolean;
    readonly pills: boolean;
}

/** The need of Voll in a layout at a Maßstab. */
function vollNeed(layout: VollLayout, s: number, l: number, { content, widths }: Counting): Need {
    const gap = D.gap * s;
    const field = fieldAt(s, widths);
    const lage = lageAt(s, l, widths, true);
    const parts: Need[] = [];
    const nameWidth = content.named ? D.nameLeast * s : 0;
    const nameHeight = content.named ? D.name * D.nameLine * s : 0;
    if (layout.arrangement === 'hoch') {
        if (content.named || content.switched) {
            parts.push({
                width: nameWidth + (content.switched ? (content.named ? gap : 0) + D.switchWidth : 0),
                height: Math.max(nameHeight, content.switched ? CONTROL_EDGE : 0),
            });
        }
        parts.push(lage);
        if (layout.bar) {
            parts.push({ width: 0, height: D.bar * s });
        }
        parts.push(
            layout.beside
                ? { width: 2 * field.width + gap, height: field.height }
                : { width: field.width, height: 2 * field.height + gap },
        );
    } else {
        if (content.named) {
            parts.push({ width: nameWidth, height: nameHeight });
        }
        parts.push({
            width: lage.width + 2 * (field.width + gap) + (content.switched ? gap + D.switchWidth : 0),
            height: Math.max(lage.height, field.height, content.switched ? CONTROL_EDGE : 0),
        });
        if (layout.bar) {
            parts.push({ width: 0, height: D.bar * s });
        }
    }
    if (layout.pills) {
        parts.push({ width: 0, height: PILL_DESIGN.height * s });
    }
    return stacked(parts, gap);
}

/** A step of Einfach: what it still shows. */
interface EinfachStep {
    readonly name: boolean;
    readonly second: boolean;
    readonly span: boolean;
    readonly bar: boolean;
}

/** Where the Stellmeldung of the second part stands in a step of Einfach. */
const einfachMeldung = (step: EinfachStep): MeldungPlace => {
    if (step.second) {
        return 'second';
    }
    if (step.span) {
        return 'span';
    }
    return step.name ? 'name' : 'none';
};

/** The need of a step of Einfach at a Maßstab. */
function einfachNeed(step: EinfachStep, s: number, l: number, { widths }: Counting): Need {
    const place = einfachMeldung(step);
    const parts: Need[] = [];
    if (step.name) {
        const width = Math.max(D.nameLeast * s, place === 'name' ? widths.meldung * D.name * s : 0);
        parts.push({ width, height: D.name * D.nameLine * s });
    }
    parts.push(lageAt(s, l, widths, step.second));
    if (step.span) {
        const span = (2 * widths.value + 1) * D.value * s;
        const width = Math.max(span, place === 'span' ? widths.meldung * D.value * s : 0);
        parts.push({ width, height: D.value * D.valueLine * s });
    }
    if (step.bar) {
        parts.push({ width: 0, height: D.bar * s });
    }
    return stacked(parts, D.gap * s);
}

/** A layout's Maßstäbe in a box: the parts' and the Lagezeile's; none if it holds not. */
interface Scales {
    readonly scale: number;
    readonly lageScale: number;
}

/**
 * The Maßstäbe of a layout in a box (the Maßstab rule, ADR-0122): the Lagezeile, the Hauptanzeige, keeps its design
 * size where the box lets it with the parts at their least; the parts then grow up to 2.0, the Lagezeile never
 * smaller than they are; then the Lagezeile fills what is left, without a bound. In a tight box the parts stay at
 * their least and the Lagezeile takes what is left, down to 11 px.
 *
 * @param box - The box.
 * @param need - The layout's need at a Maßstab of the parts and of the Lagezeile.
 * @param leastParts - The parts' least Maßstab.
 * @returns The Maßstäbe; none where the layout holds not.
 */
function scalesIn(box: MeasuredBox, need: (s: number, l: number) => Need, leastParts: number): Scales | undefined {
    const fits = boxHolds(box);
    const lageAtLeast = fittingScale(l => fits(need(leastParts, l)), Infinity);
    if (lageAtLeast < LEAST_LAGE) {
        return undefined;
    }
    const floor = Math.min(lageAtLeast, 1);
    const scale = fittingScale(s => fits(need(s, Math.max(floor, s))));
    if (scale < leastParts) {
        return { scale: leastParts, lageScale: lageAtLeast };
    }
    return { scale, lageScale: fittingScale(l => fits(need(scale, l)), Infinity) };
}

/** The layouts of Voll by the optional parts, the fullest first: the pills go first, then the bar. */
function vollLayouts(content: PeriodContentFlags): VollLayout[][] {
    const options = [
        { bar: true, pills: content.pills },
        { bar: true, pills: false },
        { bar: false, pills: false },
    ].filter(
        (option, index, all) =>
            all.findIndex(other => other.pills === option.pills && other.bar === option.bar) === index,
    );
    return options.map(option => [
        { arrangement: 'hoch', beside: true, ...option },
        { arrangement: 'hoch', beside: false, ...option },
        { arrangement: 'quer', beside: true, ...option },
    ]);
}

/** The steps of Einfach, the fullest first. */
const EINFACH_STEPS: readonly EinfachStep[] = [
    { name: true, second: true, span: true, bar: true },
    { name: true, second: true, span: true, bar: false },
    { name: true, second: false, span: true, bar: false },
    { name: true, second: false, span: false, bar: false },
    { name: false, second: false, span: false, bar: false },
];

/** The plan of the tile, and of a stage that does not hold. */
const TILE_PLAN: PeriodPlan = {
    holds: false,
    arrangement: 'hoch',
    fieldsBeside: false,
    shows: { name: true, switch: false, second: false, fields: false, span: false, bar: false, pills: false },
    meldungAt: 'lage',
    scale: 1,
    lageScale: 1,
};

/** The plan of Voll in a box; none where it holds not. */
function vollPlan(box: MeasuredBox, counting: Counting): PeriodPlan | undefined {
    for (const layouts of vollLayouts(counting.content)) {
        let best: { layout: VollLayout; scales: Scales } | undefined;
        for (const layout of layouts) {
            const scales = scalesIn(box, (s, l) => vollNeed(layout, s, l, counting), LEAST_SCALE);
            if (scales && (!best || scales.lageScale > best.scales.lageScale)) {
                best = { layout, scales };
            }
        }
        if (best) {
            const { content } = counting;
            return {
                holds: true,
                arrangement: best.layout.arrangement,
                fieldsBeside: best.layout.beside,
                shows: {
                    name: content.named,
                    switch: content.switched,
                    second: true,
                    fields: true,
                    span: false,
                    bar: best.layout.bar,
                    pills: best.layout.pills,
                },
                meldungAt: 'second',
                ...best.scales,
            };
        }
    }
    return undefined;
}

/** The plan of Einfach in a box; none where it holds not. */
function einfachPlan(box: MeasuredBox, counting: Counting): PeriodPlan | undefined {
    for (const full of EINFACH_STEPS) {
        const step = { ...full, name: full.name && counting.content.named };
        const scales = scalesIn(box, (s, l) => einfachNeed(step, s, l, counting), LEAST_SCALE);
        if (scales) {
            return {
                holds: true,
                arrangement: 'hoch',
                fieldsBeside: false,
                shows: { ...step, switch: false, fields: false, pills: false },
                meldungAt: einfachMeldung(step),
                ...scales,
            };
        }
    }
    return undefined;
}

/**
 * The plan of the Zeitraum in a box.
 *
 * @param box - The box inside the Inhaltsabstand.
 * @param input - The content and the widths of the texts.
 * @param stage - The stage it is drawn in.
 * @returns The plan: the fullest of the stage that holds; where none does, Einfach's last step (or the tile's plan).
 */
export function periodPlan(box: MeasuredBox, input: PeriodInput, stage: DrawnStage | 'mini'): PeriodPlan {
    const counting: Counting = { content: input.content, widths: widthsOf(input) };
    if (stage === 'voll') {
        return vollPlan(box, counting) ?? einfachPlan(box, counting) ?? TILE_PLAN;
    }
    if (stage === 'einfach') {
        return (
            einfachPlan(box, counting) ?? {
                ...TILE_PLAN,
                shows: { ...TILE_PLAN.shows, name: false },
                meldungAt: 'none',
            }
        );
    }
    // The tile: the Bezeichnung above the Lagezeile where both lines fit.
    const named = input.content.named && box.height >= D.second * D.secondLine + D.name * D.nameLine;
    return { ...TILE_PLAN, shows: { ...TILE_PLAN.shows, name: named } };
}

/**
 * The stage of a box: Voll where it holds, else Einfach where a step of it does, else the tile.
 *
 * @param box - The box inside the Inhaltsabstand.
 * @param input - The content and the widths of the texts.
 * @returns The stage.
 */
export const periodStage: SizeRule<PeriodInput> = (box, input): SizeStage => {
    const counting: Counting = { content: input.content, widths: widthsOf(input) };
    if (vollPlan(box, counting)) {
        return 'voll';
    }
    return einfachPlan(box, counting) ? 'einfach' : 'mini';
};

/** What a stage leaves out of what Voll shows, the bar and the pills not counted (they do not count). */
export interface PeriodLeftOut {
    readonly name: boolean;
    readonly switch: boolean;
    readonly fields: boolean;
    readonly second: boolean;
}

/**
 * What a stage leaves out of what Voll shows.
 *
 * @param plan - The plan of the stage.
 * @param content - The content.
 * @returns What is left out.
 */
const leftOutOf = (plan: PeriodPlan, content: PeriodContentFlags): PeriodLeftOut => ({
    name: content.named && !plan.shows.name,
    switch: content.switched && !plan.shows.switch,
    fields: !plan.shows.fields,
    second: !plan.shows.second,
});

/**
 * What the Zeitraum leaves out, for the reasons and the Mini-Dialog of the family (`widgets/families/datetime/shared/leftOutReasons`): the
 * switch and the fields Von and Bis are controls, they count while a Stellwert can be written.
 */
export const PERIOD_LEFT_OUT: LeavingOut<PeriodInput, PeriodLeftOut> = {
    stage: periodStage,
    leftOut: (stage, box, input) => leftOutOf(periodPlan(box, input, stage), input.content),
    parts: { name: 'content', switch: 'control', fields: 'control', second: 'content' },
};

/** The sizes of the Stellfläche at Maßstab 1 (Startwerte). */
export const SETTING_DESIGN = {
    /** A head: caption, value, padding and line. */
    head: 52,
    headPad: 6,
    caption: 12,
    captionLine: 1.3,
    value: 16,
    valueLine: 1.3,
    /** The Monatsblatt at Maßstab 1: its head, the weekday row and six weeks of 40 px. */
    sheet: 44 + 20 + 6 * 40,
    /** The hint line: two lines of text beside its actions. */
    hint: 40,
    hintText: 13,
    hintLine: 1.3,
    /** Between two parts. */
    gap: 8,
    /** The content's width (the prototype's ≈ 380 px less the hull's spacing). */
    width: 348,
    /** The column beside the sheet, in the arrangement for a box wider than tall: room for both heads side by side. */
    column: 340,
    /** An Uhrzeit-Steller: the room and digits of its neighbours, the digits, AM/PM and the digits' line height. */
    setterKey: 44,
    setterIcon: 20,
    setterDigits: 28,
    setterPeriod: 14,
    setterLine: 1.2,
} as const;

/** The height of an Uhrzeit-Steller: the earlier neighbour above, the digits, the later one below. */
export const SETTER_HEIGHT = 2 * SETTING_DESIGN.setterKey + SETTING_DESIGN.setterDigits * SETTING_DESIGN.setterLine;

/** What a Stellfläche holds besides the sheet. */
export interface SettingParts {
    /** Heads and Monatsblatt (Kalendertage, Zeitpunkte); none: two Steller side by side (Tageszeiten). */
    readonly sheet: boolean;
    /** The Uhrzeit-Steller of the pressed end (Zeitpunkte). */
    readonly setter: boolean;
    /** The Wochentag keys (Tageszeiten with a writable Wochentage state), in rows of this height. */
    readonly weekdays: number;
    readonly pills: boolean;
}

/** How the Stellfläche stands: everything below each other, or the sheet left and the rest right. */
export type SettingArrangement = 'stacked' | 'beside';

/** The height of a Steller with its caption and outline (Tageszeiten). */
const CAPTIONED_SETTER =
    SETTING_DESIGN.caption * SETTING_DESIGN.captionLine + 2 * SETTING_DESIGN.headPad + 2 + SETTER_HEIGHT;

/**
 * What the Stellfläche needs besides the sheet, at Maßstab 1: the heads, a Steller, the Wochentag keys, the pills and
 * the hint line, below each other with a gap between two, and the gap to the sheet.
 *
 * @param parts - What it holds.
 * @returns The height in px.
 */
export function settingRest(parts: SettingParts): number {
    const S = SETTING_DESIGN;
    const heights = parts.sheet
        ? [S.head, ...(parts.setter ? [SETTER_HEIGHT] : [])]
        : [CAPTIONED_SETTER, ...(parts.weekdays ? [parts.weekdays] : [])];
    const all = [...heights, ...(parts.pills ? [PILL_DESIGN.height] : []), S.hint];
    return all.reduce((sum, height) => sum + height, 0) + S.gap * (all.length - 1) + (parts.sheet ? S.gap : 0);
}

/** The sheet of the Stellfläche at Maßstab 1, and at its lower bound. */
export const SETTING_SHEET = { design: monthSheetNeed(1, false), least: leastMonthSheetBox(false) } as const;

/**
 * The size of the Stellfläche's content at Maßstab 1 (ADR-0122 Nachtrag „the types one operates“ Nr. 6).
 *
 * @param parts - What it holds.
 * @param arrangement - Below each other, or the sheet left.
 * @returns Width and height in px.
 */
export function settingSize(parts: SettingParts, arrangement: SettingArrangement): MeasuredBox {
    const S = SETTING_DESIGN;
    const rest = settingRest(parts);
    if (!parts.sheet) {
        return { width: S.width, height: rest };
    }
    if (arrangement === 'beside') {
        return {
            width: SETTING_SHEET.design.width + S.gap + S.column,
            height: Math.max(SETTING_SHEET.design.height, rest - S.gap),
        };
    }
    return { width: S.width, height: rest + SETTING_SHEET.design.height };
}

/**
 * The arrangement the Stellfläche opens in on a screen: below each other, unless that does not fit the screen's
 * height and the screen is wider than tall — then the sheet left.
 *
 * @param parts - What it holds.
 * @param screen - The room the screen leaves the dialog's content.
 * @returns The arrangement.
 */
export function settingArrangementOn(parts: SettingParts, screen: MeasuredBox): SettingArrangement {
    return parts.sheet && screen.width > screen.height && settingSize(parts, 'stacked').height > screen.height
        ? 'beside'
        : 'stacked';
}

/** The Start-Anordnung's content: Bezeichnung, switch and pills, Zeitpunkte (the widest fields) by the fixed widths. */
const START: PeriodInput = { content: { named: true, switched: true, pills: true } };

/**
 * Whether a box shows the Start-Anordnung: Voll, Hoch, the fields side by side, bar and pills, the Lagezeile at its
 * design size at least.
 */
const showsStart = (box: MeasuredBox): boolean => {
    if (periodStage(box, START) !== 'voll') {
        return false;
    }
    const plan = periodPlan(box, START, 'voll');
    return (
        plan.arrangement === 'hoch' && plan.fieldsBeside && plan.shows.bar && plan.shows.pills && plan.lageScale >= 1
    );
};

/**
 * The Start-Anordnung — Hoch, Voll, Zeitpunkte, with Bezeichnung, switch, bar and pills — with the start size: the
 * parts at their least Maßstab, the Lagezeile, the Hauptanzeige, at its design size.
 */
export const PERIOD_START = startArrangementOf({
    least: vollNeed({ arrangement: 'hoch', beside: true, bar: true, pills: true }, LEAST_SCALE, 1, {
        content: START.content,
        widths: PERIOD_FIXED_WIDTHS,
    }),
    stage: box => periodStage(box, START),
    shows: showsStart,
});
