/**
 * The Verlauf's chart option at its interface: the colour rule (ADR-0124 Nachtrag 2026-11-29), the
 * axes and the series it draws.
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/historyChartOption.test
 */
import { describe, expect, it } from 'vitest';

import { createTheme, decomposeColor } from '@mui/material/styles';

import { contrastOrThrow } from '@/testing/contrastOracle';

import { accentColors } from '@/widgets/families/shared/accentColors';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { historyColors, historyChartOption, todayCurveOption, type HistoryColors } from './historyChartOption';
import { rangeWindow, type HistoryPoint } from './historySeries';

import type { EChartsOption } from 'echarts';

const theme = createTheme({ palette: { mode: 'light', primary: { main: '#1976d2' }, text: { primary: '#222222' } } });

/** 29 Nov 2026, local time. */
const at = (h: number, min = 0, day = 29): number => new Date(2026, 10, day, h, min).getTime();

const COLORS: HistoryColors = {
    ist: '#111111',
    soll: '#2222ff',
    ventil: 'rgba(17, 17, 17, 0.3)',
    raster: '#cccccc',
    label: '#666666',
};

const IST: HistoryPoint[] = [
    [at(6), 19.4],
    [at(9), 21.2],
];
const SOLL: HistoryPoint[] = [
    [at(0), 17],
    [at(6), 21],
];
const VENTIL: HistoryPoint[] = [[at(6), 40]];

type Series = {
    id?: string;
    type?: string;
    step?: string;
    yAxisIndex?: number;
    data?: unknown;
    lineStyle?: Record<string, unknown>;
    itemStyle?: Record<string, unknown>;
};
type Axis = Record<string, unknown> & {
    splitLine?: { show?: boolean; lineStyle?: { color?: string } };
    axisLabel?: { color?: string };
};

const seriesOf = (option: EChartsOption): Series[] => option.series as Series[];
const byId = (option: EChartsOption, id: string): Series | undefined => seriesOf(option).find(s => s.id === id);
const yAxes = (option: EChartsOption): Axis[] => option.yAxis as Axis[];
const xAxis = (option: EChartsOption): Axis => option.xAxis as Axis;

/** A colour as drawn over the opaque `under`. */
const over = (under: string, color: string): string => {
    const [ur, ug, ub] = decomposeColor(under).values;
    const [cr, cg, cb, ca = 1] = decomposeColor(color).values;
    const mix = (u: number, c: number): number => Math.round(u * (1 - ca) + c * ca);
    return `rgb(${mix(ur, cr)}, ${mix(ug, cg)}, ${mix(ub, cb)})`;
};

describe('historyColors (Farbregel)', () => {
    it('draws Ist in the Werttext, Soll in the Bedienakzent, the valve bars in the Neutralstufe tick, the grid in the Neutralstufe', () => {
        expect(historyColors(theme)).toEqual({
            ist: '#222222',
            soll: accentColors(theme).line,
            ventil: neutralColors(theme).tick,
            raster: neutralColors(theme).line,
            label: neutralColors(theme).label,
        });
    });

    it.each([
        ['light', theme],
        ['dark', createTheme({ palette: { mode: 'dark', text: { primary: '#ffffff' } } })],
        [
            'a weak light Werttext (the vis-2 light text #3399CC)',
            createTheme({ palette: { mode: 'light', text: { primary: '#3399CC' } } }),
        ],
        ['MUI default dark', createTheme({ palette: { mode: 'dark' } })],
    ])(
        '%s: the valve bars reach 3:1 on every card as a graphic that carries a value, in no hue of the Ist line',
        (_mode, drawn) => {
            const { ventil, ist } = historyColors(drawn);
            const paper = over('rgb(0, 0, 0)', drawn.palette.background.paper);
            // The card as drawn: the paper, in dark mode also under the strongest elevation overlay.
            const cards = drawn.palette.mode === 'dark' ? [paper, over(paper, 'rgba(255, 255, 255, 0.16)')] : [paper];

            for (const card of cards) {
                expect(contrastOrThrow(over(card, ventil), card)).toBeGreaterThanOrEqual(3);
            }
            expect(ventil).not.toBe(ist);
        },
    );

    it('takes the widget’s text colour as the Werttext; the valve bars stay in the Neutralstufe', () => {
        const colors = historyColors(theme, '#336633');

        expect(colors.ist).toBe('#336633');
        expect(colors.ventil).toBe(neutralColors(theme).tick);
    });
});

describe('historyChartOption', () => {
    const win = rangeWindow('heute', at(10));
    const option = historyChartOption({
        win,
        range: 'heute',
        series: { ist: IST, soll: SOLL, ventil: VENTIL },
        colors: COLORS,
        lang: 'de',
        axisFont: 11.5,
    });

    it('draws Ist as a line in its colour, Soll as a dashed step, the valve as bars on its own axis', () => {
        expect(byId(option, 'ist')).toMatchObject({
            type: 'line',
            data: IST,
            lineStyle: { color: COLORS.ist },
        });
        expect(byId(option, 'soll')).toMatchObject({
            type: 'line',
            step: 'end',
            data: SOLL,
            lineStyle: { color: COLORS.soll, type: 'dashed' },
        });
        expect(byId(option, 'ventil')).toMatchObject({
            type: 'custom',
            yAxisIndex: 1,
            data: VENTIL,
            itemStyle: { color: COLORS.ventil },
        });
    });

    it('scales the temperature axis from the data in whole kelvin with the grid in the Neutralstufe', () => {
        expect(yAxes(option)[0]).toMatchObject({ min: 17, max: 22, interval: 1 });
        expect(yAxes(option)[0].splitLine).toMatchObject({ show: true, lineStyle: { color: COLORS.raster } });
        expect(yAxes(option)[0].axisLabel).toMatchObject({ color: COLORS.label });
    });

    it('holds the valve axis at 0–100 % without a grid of its own', () => {
        expect(yAxes(option)[1]).toMatchObject({ min: 0, max: 100 });
        expect(yAxes(option)[1].splitLine).toMatchObject({ show: false });
    });

    it('runs Heute from midnight to midnight', () => {
        expect(xAxis(option)).toMatchObject({ type: 'time', min: at(0), max: at(0, 0, 30) });
    });

    it('draws day columns over 7 Tage', () => {
        const week = historyChartOption({
            win: rangeWindow('woche', at(10)),
            range: 'woche',
            series: { ist: IST },
            colors: COLORS,
            lang: 'de',
            axisFont: 11.5,
        });

        expect(xAxis(week)).toMatchObject({ min: at(0, 0, 23), max: at(0, 0, 30), interval: 24 * 3_600_000 });
        expect(xAxis(week).splitLine).toMatchObject({ show: true, lineStyle: { color: COLORS.raster } });
    });

    it('leaves out a series without an Aufzeichnung, and without the valve series its axis', () => {
        const only = historyChartOption({
            win,
            range: 'heute',
            series: { ist: IST },
            colors: COLORS,
            lang: 'de',
            axisFont: 11.5,
        });

        expect(seriesOf(only).map(s => s.id)).toEqual(['ist']);
        expect(yAxes(only)).toHaveLength(1);
        expect(yAxes(only)[0]).toMatchObject({ min: 19, max: 22 });
    });

    it('keeps one kelvin of axis for a flat series', () => {
        const flat = historyChartOption({
            win,
            range: 'heute',
            series: { ist: [[at(6), 20]] },
            colors: COLORS,
            lang: 'de',
            axisFont: 11.5,
        });

        expect(yAxes(flat)[0]).toMatchObject({ min: 20, max: 21 });
    });

    it('reads the axis under the mouse or a tap (echarts’ default trigger) without showing a tooltip', () => {
        expect(option.tooltip).toMatchObject({ trigger: 'axis', showContent: false });
        expect((option.tooltip as { triggerOn?: string }).triggerOn).toBeUndefined();
    });

    it('writes the axis labels at the font the plan gives them', () => {
        const big = historyChartOption({
            win,
            range: 'heute',
            series: { ist: IST, ventil: VENTIL },
            colors: COLORS,
            lang: 'de',
            axisFont: 23,
        });

        expect((xAxis(big).axisLabel as { fontSize?: number }).fontSize).toBe(23);
        expect(yAxes(big).map(axis => (axis.axisLabel as { fontSize?: number }).fontSize)).toEqual([23, 23]);
    });
});

describe('todayCurveOption: the small curve of Einfach', () => {
    const today = rangeWindow('heute', at(10));

    it('draws only Ist as a line in the Werttext, without axes, grid margins or pointer', () => {
        const option = todayCurveOption({ points: IST, now: at(10), colors: COLORS });

        expect(seriesOf(option)).toHaveLength(1);
        expect(byId(option, 'ist')).toMatchObject({
            type: 'line',
            data: IST,
            showSymbol: false,
            lineStyle: { color: COLORS.ist },
        });
        expect(xAxis(option)).toMatchObject({ show: false, min: today.start, max: today.axisEnd });
        expect(option.yAxis).toMatchObject({ show: false, min: 19, max: 22 });
        expect(option.grid).toMatchObject({ left: 0, right: 0, top: 2, bottom: 2 });
        expect(option.tooltip).toBeUndefined();
    });

    it('draws today’s part of a fetch over 7 Tage: the points from midnight', () => {
        const week: HistoryPoint[] = [[at(23, 0, 28), 18], ...IST];

        expect(byId(todayCurveOption({ points: week, now: at(10), colors: COLORS }), 'ist')?.data).toEqual(IST);
    });
});
