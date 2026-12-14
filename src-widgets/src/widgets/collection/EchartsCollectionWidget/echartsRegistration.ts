/**
 * echarts v6 tree-shaken registration (v2 multi-type set).
 *
 * @module widgets/collection/EchartsCollectionWidget/echartsRegistration
 * @remarks
 * Side-effect module: importing it registers the chart / component / feature / renderer set
 * on the global echarts core. `use()` is global and idempotent, so importing it once before the
 * first chart mounts is enough — the widget body and the editor preview import it.
 *
 * Since ADR-0083 the registration is split: the shared basis module (`core/history/echartsBasis`,
 * also pulled in by the shared `EChart` hull) owns the chart-wide BASIS set (every family's
 * presentation components + both renderers); each family core registers its own charts and
 * coordinate systems (`echartsUse` — cartesian: line/bar/scatter, grid, dataZoom, marks,
 * visualMap · pie: PieChart). The registered result is globally identical to the former flat
 * list.
 *
 * HARD RULE: never `import * as echarts from 'echarts'` anywhere in the widget source —
 * one stray full import silently restores the full bundle and undoes the tree-shaking.
 */
import '@/core/history/echartsBasis';
import { FAMILY_CORES } from './families/cores';

// The families' own charts + coordinate systems (ADR-0083): cartesian line/bar/scatter, grid,
// dataZoom, marks and visualMap · pie. GaugeChart/RadarChart died with their families (ADR-0071).
for (const core of Object.values(FAMILY_CORES)) {
    core.echartsUse();
}

export {}; // side-effect only
