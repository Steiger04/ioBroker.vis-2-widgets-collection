/**
 * echarts v6 tree-shaken registration — the chart-wide BASIS set.
 *
 * @module core/history/echartsBasis
 * @remarks
 * Side-effect module: importing it registers the presentation components, features and both
 * renderers on the global echarts core. `use()` is global and idempotent; the shared `EChart`
 * hull imports it, so every caller of the hull gets a renderer.
 *
 * It also registers every non-series main type of the hull's `replaceMerge` list
 * (`replaceMerge.ts`): echarts REJECTS a `setOption` whose replaceMerge names an unregistered
 * main type, so grid (with its x/y axes), dataZoom and visualMap belong to the hull's own
 * contract, not to the caller. The chart types are NOT part of the basis: each caller registers
 * its own (the ECharts widget through its family cores, ADR-0083 — they register grid, dataZoom
 * and visualMap as well; `use()` is idempotent). The registered result for the ECharts widget is
 * identical to the former flat list.
 *
 * HARD RULE: never `import * as echarts from 'echarts'` anywhere in the widget source —
 * one stray full import silently restores the full bundle and undoes the tree-shaking.
 */
import { use } from 'echarts/core';
import {
    TooltipComponent,
    LegendComponent,
    TitleComponent,
    AxisPointerComponent,
    GraphicComponent,
    ToolboxComponent,
    AriaComponent,
    GridComponent,
    DataZoomComponent,
    VisualMapComponent,
} from 'echarts/components';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';

// echarts' `use` registers components on the global core — NOT React's use() hook,
// so the react-hooks/rules-of-hooks lint rule does not apply here.
// eslint-disable-next-line react-hooks/rules-of-hooks
use([
    // Presentation components (GUI + Advanced JSON) — the chart-wide basis every family reaches
    TooltipComponent,
    LegendComponent,
    TitleComponent,
    AxisPointerComponent,
    GraphicComponent,
    ToolboxComponent,
    AriaComponent,
    // The non-series main types of the hull's replaceMerge list (grid carries xAxis/yAxis)
    GridComponent,
    DataZoomComponent,
    VisualMapComponent,
    // Features + renderer
    LabelLayout,
    UniversalTransition,
    CanvasRenderer,
    SVGRenderer,
]);

export {}; // side-effect only
