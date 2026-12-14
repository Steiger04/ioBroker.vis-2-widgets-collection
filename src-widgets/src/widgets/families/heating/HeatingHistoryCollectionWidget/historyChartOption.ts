/**
 * The chart option of the Verlauf and its colours (stage-3 spec „Verlauf (Typ)“, ADR-0124
 * Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/historyChartOption
 * @remarks
 * Ist is a line in the Werttext, Soll a dashed step in the Bedienakzent, the valve bars in the
 * Neutralstufe's tick (at least 3:1 on every card, in no hue of the Ist line; ADR-0124 Nachtrag
 * 2026-11-30) on an axis of its own (0–100 %, only beside its bars; each as wide as its step), the grid and the axis labels in the Neutralstufe — no new
 * palette role, no warning colour. The temperature axis runs from the data in whole kelvin with a
 * 1-K grid; Heute spans midnight to midnight, 7 Tage draws a column per day. A series without an
 * Aufzeichnung is left out. The axis pointer reads the chart under the pointer or a tap; the values
 * show in the type's own legend, so the tooltip draws no content. No fields for axes, colours or
 * the Verdichtung (spec „Out of Scope“). Pure; the type renders it through the shared `EChart` hull.
 */
import type { Theme } from '@mui/material/styles';

import { accentColors } from '@/widgets/families/shared/accentColors';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { rangeWindow, type HistoryPoint, type HistoryRange, type RangeWindow } from './historySeries';

import type { CustomSeriesRenderItem, EChartsOption } from 'echarts';

/** The colours of the chart. */
export interface HistoryColors {
    /** The Ist line: the Werttext. */
    readonly ist: string;
    /** The Soll step: the Bedienakzent's line. */
    readonly soll: string;
    /** The valve bars: the Neutralstufe's tick, at least 3:1 on every card. */
    readonly ventil: string;
    /** The grid and the day columns: the Neutralstufe's line. */
    readonly raster: string;
    /** The axis labels and the pointer: the Neutralstufe's label. */
    readonly label: string;
}

/**
 * The colours of the chart in a theme.
 *
 * @param theme - The resolved collection theme.
 * @param widgetColor - The widget's text colour (vis-2 „Farbe“); none: the theme's text colour.
 * @returns The colours of the colour rule.
 */
export function historyColors(theme: Theme, widgetColor?: string): HistoryColors {
    const werttext = widgetColor ?? theme.palette.text.primary;
    const quiet = neutralColors(theme);
    return {
        ist: werttext,
        soll: accentColors(theme).line,
        ventil: quiet.tick,
        raster: quiet.line,
        label: quiet.label,
    };
}

/** The series the chart draws; a missing one has no Aufzeichnung. */
export interface HistorySeriesSet {
    readonly ist?: readonly HistoryPoint[];
    readonly soll?: readonly HistoryPoint[];
    readonly ventil?: readonly HistoryPoint[];
}

/** What the option is built from. */
export interface HistoryChartOptionInput {
    readonly win: RangeWindow;
    readonly range: HistoryRange;
    readonly series: HistorySeriesSet;
    readonly colors: HistoryColors;
    /** The host language, for the time labels. */
    readonly lang: string;
    /** The axis labels' font in px, from the type's plan. */
    readonly axisFont: number;
}

const DAY = 24 * 3_600_000;

/** The gap between two valve bars: at most this many px, at most this share of a step. */
const BAR_GAP = { px: 2, share: 0.3 };

/**
 * Draws a valve bar over its whole step, whatever the number of bars: echarts' own bars take their
 * width from the data's spacing and stretch the time axis around a lone bar (one value at 00:04
 * drew half a day wide and shifted 0:00 off the edge). The step is the window's; a point stands at
 * its step's middle or, in the open step, at the fetch's end, so its step is counted from the
 * window's start.
 *
 * @param win - The window of the fetch.
 * @returns The custom series' renderItem.
 */
const valveBar =
    (win: RangeWindow): CustomSeriesRenderItem =>
    (_params, api) => {
        const time = Number(api.value(0));
        const level = Number(api.value(1));
        const stepStart = win.start + Math.floor((time - win.start) / win.step) * win.step;
        const [left, top] = api.coord([stepStart, level]);
        const [right, bottom] = api.coord([stepStart + win.step, 0]);
        const step = right - left;
        const gap = Math.min(BAR_GAP.px, step * BAR_GAP.share);
        return {
            type: 'rect',
            shape: { x: left + gap / 2, y: top, width: Math.max(step - gap, 0), height: bottom - top },
            style: { fill: api.visual('color') as string },
        };
    };

/** Writes a time label in the host language. */
const timeLabel = (lang: string, options: Intl.DateTimeFormatOptions): ((value: number) => string) => {
    let format: Intl.DateTimeFormat;
    try {
        format = new Intl.DateTimeFormat(lang, options);
    } catch {
        format = new Intl.DateTimeFormat(undefined, options);
    }
    return value => format.format(value);
};

/** The temperature axis' bounds: the data's range in whole kelvin, at least one kelvin. */
function temperatureBounds(series: HistorySeriesSet): { min: number; max: number } | undefined {
    const values = [...(series.ist ?? []), ...(series.soll ?? [])].map(([, value]) => value);
    if (!values.length) {
        return undefined;
    }
    const min = Math.floor(Math.min(...values));
    const max = Math.ceil(Math.max(...values));
    return { min, max: max > min ? max : min + 1 };
}

/**
 * The chart option of the Verlauf.
 *
 * @param input - What the option is built from.
 * @param input.win - The window of the fetch.
 * @param input.range - Heute or 7 Tage.
 * @param input.series - The series; a missing one has no Aufzeichnung.
 * @param input.colors - The colours of the colour rule.
 * @param input.lang - The host language, for the time labels.
 * @param input.axisFont - The axis labels' font in px.
 * @returns The option for the `EChart` hull.
 */
export function historyChartOption({
    win,
    range,
    series,
    colors,
    lang,
    axisFont,
}: HistoryChartOptionInput): EChartsOption {
    const label = { color: colors.label, fontSize: axisFont };
    const week = range === 'woche';
    return {
        animation: false,
        grid: { left: 0, right: 0, top: 8, bottom: 0, outerBoundsMode: 'same', outerBoundsContain: 'all' },
        tooltip: {
            trigger: 'axis',
            showContent: false,
            // echarts' default trigger `mousemove|click`: a tap sets the pointer on touch, a tap outside lifts it.
            axisPointer: { type: 'line', lineStyle: { color: colors.label, width: 1 } },
        },
        xAxis: {
            type: 'time',
            min: win.start,
            max: win.axisEnd,
            ...(week ? { interval: DAY } : { interval: 6 * 3_600_000 }),
            axisLine: { lineStyle: { color: colors.raster } },
            axisTick: { show: false },
            axisLabel: {
                ...label,
                hideOverlap: true,
                formatter: week
                    ? timeLabel(lang, { weekday: 'short' })
                    : timeLabel(lang, { hour: '2-digit', minute: '2-digit' }),
            },
            // 7 Tage: a column per day; Heute only the temperature grid.
            splitLine: { show: week, lineStyle: { color: colors.raster } },
        },
        yAxis: [
            {
                type: 'value',
                ...temperatureBounds(series),
                interval: 1,
                axisLabel: label,
                splitLine: { show: true, lineStyle: { color: colors.raster } },
            },
            // The valve axis only beside its bars.
            ...(series.ventil
                ? [
                      {
                          type: 'value' as const,
                          min: 0,
                          max: 100,
                          position: 'right' as const,
                          axisLabel: { ...label, formatter: '{value} %' },
                          splitLine: { show: false },
                      },
                  ]
                : []),
        ],
        series: [
            ...(series.ventil
                ? [
                      {
                          id: 'ventil',
                          type: 'custom' as const,
                          yAxisIndex: 1,
                          encode: { x: 0, y: 1 },
                          clip: true,
                          data: series.ventil.map(([time, value]) => [time, value]),
                          renderItem: valveBar(win),
                          itemStyle: { color: colors.ventil },
                      },
                  ]
                : []),
            ...(series.ist
                ? [
                      {
                          id: 'ist',
                          type: 'line' as const,
                          data: series.ist.map(([time, value]) => [time, value]),
                          showSymbol: false,
                          lineStyle: { color: colors.ist, width: 2 },
                          itemStyle: { color: colors.ist },
                      },
                  ]
                : []),
            ...(series.soll
                ? [
                      {
                          id: 'soll',
                          type: 'line' as const,
                          step: 'end' as const,
                          data: series.soll.map(([time, value]) => [time, value]),
                          showSymbol: false,
                          lineStyle: { color: colors.soll, width: 1.5, type: 'dashed' as const },
                          itemStyle: { color: colors.soll },
                      },
                  ]
                : []),
        ],
    };
}

/** What the small curve of Einfach is built from. */
export interface TodayCurveInput {
    /** The Ist series of the landed fetch, its live end included (Heute or 7 Tage). */
    readonly points: readonly HistoryPoint[];
    /** Now, ms: today is the day it lies in. */
    readonly now: number;
    readonly colors: HistoryColors;
}

/** The small curve's room above and below the line, so a flat stretch does not lie on the edge. */
const CURVE_EDGE = 2;

/**
 * The small curve of Einfach: today's Ist as a line in the Werttext, from midnight to midnight,
 * without axes, grid, legend or pointer — the same hull and colour rule as the chart, reduced. A fetch
 * over 7 Tage gives its part from today's midnight, so the curve needs no fetch of its own.
 *
 * @param input - What the curve is built from.
 * @param input.points - The Ist series.
 * @param input.now - Now, ms.
 * @param input.colors - The colours of the colour rule.
 * @returns The option for the `EChart` hull.
 */
export function todayCurveOption({ points, now, colors }: TodayCurveInput): EChartsOption {
    const today = rangeWindow('heute', now);
    const ist = points.filter(([time]) => time >= today.start);
    return {
        animation: false,
        grid: { left: 0, right: 0, top: CURVE_EDGE, bottom: CURVE_EDGE },
        xAxis: { type: 'time', show: false, min: today.start, max: today.axisEnd },
        yAxis: { type: 'value', show: false, ...temperatureBounds({ ist }) },
        series: [
            {
                id: 'ist',
                type: 'line',
                data: ist.map(([time, value]) => [time, value]),
                showSymbol: false,
                silent: true,
                lineStyle: { color: colors.ist, width: 2 },
                itemStyle: { color: colors.ist },
            },
        ],
    };
}
