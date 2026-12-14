/**
 * Series-raw merge analysis — classifies the keys of a series card's raw JSON against the keys
 * the series builders actually emit, STATE-AWARE (the ADR-0037 axis analysis applied to series).
 *
 * @module widgets/collection/EchartsCollectionWidget/editor/seriesRawAnalysis
 * @remarks
 * Since the ADR-0042 addendum the UI chips that surfaced this analysis are RETIRED — the module
 * lives on as the series-catalog audit gate (every Series template must bring ≥1 key the builders
 * do not emit; the guard test enforces it). The classification itself is unchanged: the raw
 * override is deep-merged UNDER the built series entry (`applyRawOverride` — the GUI wins
 * collisions), so a raw key is ✓ effective only where the builder does NOT emit it. Like the axis
 * builder, the series builders' managed sets are partly CONDITIONAL (`symbolSize`/`step`/`areaStyle`
 * only when the card sets them; `roseType` only with
 * a rose mode; `animationEasing` only when the chart-level easing is set), so a static map would
 * false-red free keys — the classifier resolves the managed LEAF paths from the card state.
 *
 * INVARIANT (as with axes): the managed sets here MUST stay in sync with the builders
 * (`buildCartesianSeriesEntry`, `buildPieOption`) — add a
 * leaf here whenever a series card starts owning another subkey. Pinned by tests.
 */

import type { EchartsMarkLine, EchartsSeriesMeta } from '@/types/field-definitions/echarts-fields';
import { normalizeAreaMode, parseBarWidth } from '../optionBuilders/cartesian';
import { factsOfMeta, hasSeriesValueFormat } from '../valueFormat';
import { presentLeaves } from './rawLeaves';
import type { SeriesTemplateSlot } from './seriesTemplates';

/** Same three verdicts as the axis/chart-level analyses so the chips read alike. */
export type SeriesKeyClass = 'effective' | 'partial' | 'ignored';

export interface SeriesKeyChip {
    /** The top-level raw key. */
    key: string;
    /** ✓ effective (works) · ◐ partial (some subkeys eaten by the card) · ✗ ignored (wholly managed). */
    cls: SeriesKeyClass;
    /** Card-owned subkey paths present in the raw value (for the partial tooltip). */
    managed: string[];
}

/**
 * The card state the classifiers need, resolved from what each call site already holds. Every
 * field is optional; absent = the builder does not emit that conditional key (it stays free).
 */
export interface SeriesAnalysisContext {
    slot: SeriesTemplateSlot;
    /** The card's series meta (cartesian + pie-slice): drives the conditional cartesian/pie keys. */
    meta?: EchartsSeriesMeta;
    /** Pie whole-series: a rose mode is active (`roseType` emitted). */
    pieRoseActive?: boolean;
    /** Chart-level easing is set (pie emits `animationEasing`(+`Update`)). */
    animationEasingActive?: boolean;
    /** Cartesian: this card hosts the threshold markLines (`markLine.silent/symbol/data` emitted). */
    markLineHost?: boolean;
    /**
     * Chart-level value knobs (units/decimals/comma) are authored — a card with its label on then
     * also emits `label.formatter` (parity Build D; the same gate as the tooltip's
     * valueFormatter). ADR-0057: the card's OWN unit/decimals facts activate the same leaf
     * without this flag (resolved from `meta` — the builder's per-series Wert-Formatter gate).
     */
    barLabelFormatterActive?: boolean;
}

/** Top-level series keys the card CAN own per slot — everything else is always effective. */
const MANAGED_TOP_KEYS: Record<SeriesTemplateSlot, ReadonlySet<string>> = {
    'cartesian-line': new Set([
        'name',
        'type',
        'yAxisIndex',
        'data',
        'color',
        'itemStyle',
        'label',
        'stack',
        'smooth',
        'showSymbol',
        'symbolSize',
        'connectNulls',
        'step',
        'lineStyle',
        'areaStyle',
        'markLine',
    ]),
    'cartesian-bar': new Set([
        'name',
        'type',
        'yAxisIndex',
        'data',
        'color',
        'itemStyle',
        'label',
        'stack',
        'barGap',
        'barCategoryGap',
        'barWidth',
        'markLine',
    ]),
    // scatter (ADR-0060): a point series — the shared identity/binding keys + label + symbolSize.
    'cartesian-scatter': new Set(['name', 'type', 'yAxisIndex', 'data', 'color', 'itemStyle', 'label', 'markLine']),
    pie: new Set([
        'type',
        'radius',
        'roseType',
        'label',
        'data',
        'animation',
        'animationDuration',
        'animationDurationUpdate',
        'animationEasing',
        'animationEasingUpdate',
    ]),
    // pie-ring (ADR-0082): the ring builder emits the whole-pie set PLUS the ring identity name.
    'pie-ring': new Set([
        'name',
        'type',
        'radius',
        'roseType',
        'label',
        'data',
        'animation',
        'animationDuration',
        'animationDurationUpdate',
        'animationEasing',
        'animationEasingUpdate',
    ]),
    'pie-slice': new Set(['name', 'value', 'itemStyle']),
};

/**
 * Per managed top-level key: child containers whose OWN children are the leaves (so
 * whole `progress` object). Only pie needs
 * two-level leaves; cartesian/pie/radar carry their leaves one level under the top key.
 */
const NESTED_LEAF_KEYS: Record<string, ReadonlySet<string>> = {
    progress: new Set(['itemStyle']),
    axisLine: new Set(['lineStyle']),
    pointer: new Set(['itemStyle']),
};

const ANIMATION_LEAVES = ['animation', 'animationDuration', 'animationDurationUpdate'];

/**
 * The series leaf paths the builder emits for THIS card state, per slot. Mirrors the builders
 * field-by-field (see the module remarks for the invariant).
 */
const managedLeafPaths = (ctx: SeriesAnalysisContext): ReadonlySet<string> => {
    const paths = new Set<string>();
    const m = ctx.meta;

    if (ctx.slot === 'cartesian-line' || ctx.slot === 'cartesian-bar' || ctx.slot === 'cartesian-scatter') {
        paths.add('name');
        paths.add('type');
        paths.add('yAxisIndex');
        paths.add('data');
        paths.add('color');
        paths.add('itemStyle.color');
        if (m?.cornerRadius) {
            paths.add('itemStyle.borderRadius');
        }
        if (m?.label) {
            paths.add('label.show');
            // ADR-0080: a NON-bar label is NEVER emitted colourless (cartesian.ts paints
            // `color: m.labelColor ?? color` — the colourless label falls to echarts' auto
            // contrast, which strokes a halo against the transparent canvas). Bar keeps the
            // leaf conditional on its labelColor field (parity Build D), below.
            if (ctx.slot !== 'cartesian-bar') {
                paths.add('label.color');
            }
            // ADR-0057: the label VALUES ride the per-series Wert-Formatter — the card's own
            // unit/decimals facts emit `label.formatter` like a chart-level knob does (line AND
            // bar: a line label is the bare switch + this formatter).
            if (ctx.barLabelFormatterActive || hasSeriesValueFormat(factsOfMeta(m))) {
                paths.add('label.formatter');
            }
        }
        if (m?.stack && ctx.slot !== 'cartesian-scatter') {
            paths.add('stack');
        }
        if (ctx.slot === 'cartesian-line') {
            paths.add('smooth');
            paths.add('showSymbol');
            paths.add('connectNulls');
            paths.add('lineStyle.width');
            paths.add('lineStyle.type');
            if (m?.shadowBlur) {
                // Line shadow (ADR-0060): sparse inside lineStyle — only while the blur is set.
                paths.add('lineStyle.shadowBlur');
                paths.add('lineStyle.shadowColor');
            }
            if (m?.symbolSize !== undefined) {
                paths.add('symbolSize');
            }
            if (m?.step && m.step !== 'none') {
                paths.add('step');
            }
            const area = normalizeAreaMode(m);
            if (area !== 'off') {
                paths.add('areaStyle.opacity');
                if (area === 'gradient') {
                    paths.add('areaStyle.color');
                }
            }
        } else if (ctx.slot === 'cartesian-scatter') {
            // A point series (ADR-0060): no line/area/bar knobs — symbolSize like a line's.
            if (m?.symbolSize !== undefined) {
                paths.add('symbolSize');
            }
        } else {
            // Bar knobs (parity Build D, ADR-0056) — sparse like their builders' emission.
            if (m?.label) {
                if (m.labelPosition) {
                    paths.add('label.position');
                }
                if (m.labelFontSize !== undefined) {
                    paths.add('label.fontSize');
                }
                if (m.labelColor) {
                    paths.add('label.color');
                }
                if (ctx.barLabelFormatterActive || hasSeriesValueFormat(factsOfMeta(m))) {
                    paths.add('label.formatter');
                }
            }
            if (m?.barGap !== undefined) {
                paths.add('barGap');
            }
            if (m?.barWidth !== undefined && parseBarWidth(m.barWidth) !== undefined) {
                paths.add('barWidth');
            }
        }
        if (m && (ctx.slot === 'cartesian-bar' ? m.barCategoryGap !== undefined : false)) {
            paths.add('barCategoryGap');
        }
        if (ctx.markLineHost) {
            paths.add('markLine.silent');
            paths.add('markLine.symbol');
            paths.add('markLine.data');
        }
        return paths;
    }

    if (ctx.slot === 'pie' || ctx.slot === 'pie-ring') {
        paths.add('type');
        paths.add('radius');
        paths.add('label.show');
        paths.add('label.formatter');
        // ADR-0080 addendum: a pie label is NEVER emitted colourless (pie.ts resolves
        // `labelColor ?? textPrimary` — the colourless label falls to echarts' auto contrast,
        // the white halo against the transparent canvas). A whole-pie raw label.color loses to
        // the GUI; the per-slice raw stays the escape (pie-slice leaves, below).
        paths.add('label.color');
        paths.add('data');
        if (ctx.slot === 'pie-ring') {
            paths.add('name'); // the ring identity (pieSeriesName)
        }
        ANIMATION_LEAVES.forEach(p => paths.add(p));
        if (ctx.pieRoseActive) {
            paths.add('roseType');
        }
        if (ctx.animationEasingActive) {
            paths.add('animationEasing');
            paths.add('animationEasingUpdate');
        }
        return paths;
    }

    if (ctx.slot === 'pie-slice') {
        paths.add('name');
        paths.add('value');
        paths.add('itemStyle.color');
        return paths;
    }

    return paths;
};

/**
 * Classify each top-level raw key against the card state: ✓ effective (the builder does not emit
 * it), ◐ partial (object with both card-owned and free leaves), ✗ ignored (every present leaf —
 * or the scalar value itself — is card-owned). Non-managed keys are always effective.
 */
export const classifySeriesKeys = (rawValue: Record<string, unknown>, ctx: SeriesAnalysisContext): SeriesKeyChip[] => {
    const paths = managedLeafPaths(ctx);
    const managedTop = MANAGED_TOP_KEYS[ctx.slot];
    return Object.keys(rawValue).map(key => {
        if (!managedTop.has(key)) {
            return { key, cls: 'effective', managed: [] };
        }
        const keyLeaves = [...paths].filter(p => p === key || p.startsWith(`${key}.`));
        if (!keyLeaves.length) {
            return { key, cls: 'effective', managed: [] };
        }
        const leaves = presentLeaves(rawValue[key], NESTED_LEAF_KEYS[key] ?? new Set()).map(l => `${key}.${l}`);
        if (leaves.length === 0) {
            return { key, cls: 'ignored', managed: [key] };
        }
        const managed = leaves.filter(l => paths.has(l));
        const nonManaged = leaves.filter(l => !paths.has(l));
        const cls: SeriesKeyClass =
            managed.length && nonManaged.length ? 'partial' : managed.length ? 'ignored' : 'effective';
        return { key, cls, managed };
    });
};

/**
 * Whether series `index` is the HOST the cartesian builder attaches the threshold markLines to —
 * the `markLineHost` context flag. Mirrors the builder's grouping (optionBuilders/cartesian.ts):
 * thresholds group by their `yAxisIndex` (default 0; out-of-range indexes normalise to 0 against
 * the AXIS count, as the builder does) and each group attaches to the FIRST series bound to that
 * axis, falling back to series 0 when the axis has no series.
 *
 * @param markLines - The chart's threshold markLines.
 * @param yAxisIndexes - Each series' effective yAxisIndex (0 default), in card order.
 * @param index - The queried series' index.
 * @param yAxisCount - The chart's configured Y-axis count (the builder's normalisation bound).
 */
export const hostsMarkLines = (
    markLines: readonly EchartsMarkLine[],
    yAxisIndexes: readonly number[],
    index: number,
    yAxisCount: number,
): boolean => {
    if (markLines.length === 0 || yAxisIndexes.length === 0) {
        return false;
    }
    const effective = yAxisIndexes.map(yi => (yi >= yAxisCount ? 0 : yi));
    return markLines.some(ml => {
        const ax = typeof ml.yAxisIndex === 'number' ? ml.yAxisIndex : 0;
        const host = effective.findIndex(yi => yi === ax);
        return (host === -1 ? 0 : host) === index;
    });
};
