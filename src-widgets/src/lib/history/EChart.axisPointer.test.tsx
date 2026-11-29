/**
 * EChart — the axis-pointer reporting seam: a caller that reads values under the pointer (the
 * heating Verlauf's legend) gets the x-axis value the pointer stands on, and none once it leaves.
 * echarts itself runs (SVG renderer, happy-dom); the event is the one echarts' axis pointer emits
 * (echarts registers listeners lowercased, so the raw trigger names it so).
 *
 * @module lib/history/EChart.axisPointer.test
 */
import { describe, expect, it, vi } from 'vitest';
import { getInstanceByDom, use } from 'echarts/core';
import type { ECharts } from 'echarts/core';
import { LineChart } from 'echarts/charts';

import { renderComponent } from '../testing/testHarness';
import EChart, { type EChartProps } from './EChart';

// eslint-disable-next-line react-hooks/rules-of-hooks
use([LineChart]);

const OPTION: EChartProps['option'] = {
    tooltip: { trigger: 'axis', showContent: false },
    xAxis: { type: 'time' },
    yAxis: { type: 'value' },
    series: [{ name: 'A', type: 'line', data: [[1, 2]] }],
};

/** The mounted chart instance — EChart inits on its inner Box div. */
const chartOf = (container: HTMLDivElement): ECharts =>
    getInstanceByDom(container.querySelector('div') as HTMLElement) as ECharts;

describe('EChart — onAxisPointer', () => {
    it('reports the x value under the pointer, and none once the pointer leaves', () => {
        const onAxisPointer = vi.fn();
        const handle = renderComponent(EChart, { option: OPTION, renderer: 'svg', onAxisPointer });
        const chart = chartOf(handle.container);

        chart.trigger('updateaxispointer', { axesInfo: [{ axisDim: 'x', axisIndex: 0, value: 1234 }] });
        expect(onAxisPointer).toHaveBeenLastCalledWith(1234);

        chart.trigger('updateaxispointer', { axesInfo: [] });
        expect(onAxisPointer).toHaveBeenLastCalledWith(undefined);
        handle.unmount();
    });

    it('stays silent without the callback', () => {
        const handle = renderComponent(EChart, { option: OPTION, renderer: 'svg' });
        expect(() => chartOf(handle.container).trigger('updateaxispointer', { axesInfo: [] })).not.toThrow();
        handle.unmount();
    });
});
