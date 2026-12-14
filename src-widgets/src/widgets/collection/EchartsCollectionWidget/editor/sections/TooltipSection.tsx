/**
 * Tooltip section (ADR-0010) — trigger, decimals, units suffix and the string template.
 *
 * @module widgets/collection/EchartsCollectionWidget/editor/sections/TooltipSection
 * @remarks
 * The `axis` trigger is meaningful only for cartesian charts (ADR-0012 WS2): pie/gauge/radar get
 * `item`/`none`. A non-cartesian that still stores `axis` (e.g. switched from cartesian) displays
 * and renders as `item` (coerced here for the editor, in `toPresentationConfig` for the runtime).
 *
 * The template's token legend + live example teach OUR cartesian dialect (ADR-0052): echarts'
 * own string-template path renders an EMPTY `{b}` on a time axis (no name dimension — verified
 * against the echarts 6.1.0 source), so the cartesian builder resolves the tokens itself, `{b}`
 * being the time in the X-Karte's Time format. Non-cartesian keeps the echarts-native string
 * (real `{b}` category / `{d}` share there).
 */
import type { FC } from 'react';
import { Box } from '@mui/material';

import Generic from '@/core/widget/Generic';
import {
    FieldGrid,
    FieldLabel,
    InfoBox,
    LabeledSelect,
    NumberField,
    SectionTabs,
    SwitchList,
    SwitchRow,
    TextField2,
} from '@/core/ui/controls';
import type { SectionTabsFocus } from '@/core/ui/controls';
import { issueCountsByTab, type ValidationIssue } from '../issueTabs';
import { familyOf } from '../../families/kernel';
import { makeValueFormatter, resolveTooltipTokens } from '../../optionBuilders/tooltip';
import { SAMPLE_TS, resolveHostLang } from '../../timeFormat';
import { TOOLTIP_CATALOG } from '../tooltipTemplates';
import ColorField from '../colorFields';
import { useEditorTheme } from '../useEditorTheme';
import RawJsonSection from './RawJsonSection';
import type { OidPickerCtx } from '../OidPicker';
import type { EditorState, SetEditor } from '../editorState';

/**
 * The tooltip section's field ownership (ADR-0049 slice) — `chartType` for the family-aware
 * trigger coercion, the four flat tooltip fields, the parity Build E cluster (background colour,
 * the two cartesian row filters, the chart-wide comma separator; ADR-0054), the section raw +
 * its template ids, and the X-Karte's Time format (read-only: it drives the `{b}` token + the
 * live example, ADR-0052). The 4 palette/darkMode fields are transitively read via
 * `useEditorTheme` (the background's inherit swatch, the `paper` token).
 */
export type TooltipSlice = Pick<
    EditorState,
    | 'chartType'
    | 'tooltipTrigger'
    | 'tooltipDecimals'
    | 'tooltipUnits'
    | 'tooltipBgColor'
    | 'tooltipNoInterpolate'
    | 'tooltipHideNulls'
    | 'decimalComma'
    | 'tooltipTemplate'
    | 'tooltipRaw'
    | 'tooltipSnippets'
    | 'xAxis'
    | 'paletteSource'
    | 'palettePreset'
    | 'paletteCustom'
    | 'darkMode'
>;

interface TooltipSectionProps {
    /** External tab jump (ADR-0073): the focus request's tab selects once. */
    focusTab?: SectionTabsFocus;
    /** This section's validation findings — the per-tab ⚠ dot feed (the header rollup stays). */
    issues?: ValidationIssue[];
    state: TooltipSlice;
    set: SetEditor<TooltipSlice>;
    /** Drills the socket/theme for the background ColorField (the section's only colour input). */
    pickerCtx: OidPickerCtx;
}

const TooltipSection: FC<TooltipSectionProps> = ({ focusTab, issues, state, set, pickerCtx }) => {
    const isCartesian = familyOf(state.chartType) === 'cartesian';
    // The collection-theme tokens (ADR-0027) — `paper` is the tooltip surface the theme floor paints.
    const { themeTokens } = useEditorTheme(state, pickerCtx.socket, pickerCtx.theme);
    const effectiveTrigger: TooltipSlice['tooltipTrigger'] =
        !isCartesian && state.tooltipTrigger === 'axis' ? 'item' : state.tooltipTrigger;
    const triggerOptions: ReadonlyArray<[string, string]> = isCartesian
        ? [
              ['axis', Generic.t('echarts_tooltip_axis')],
              ['item', Generic.t('echarts_tooltip_item')],
              ['none', Generic.t('echarts_tooltip_none')],
          ]
        : [
              ['item', Generic.t('echarts_tooltip_item')],
              ['none', Generic.t('echarts_tooltip_none')],
          ];

    // Per-tab warning dot feed (ADR-0073): issues placed on their tab; the header rollup stays.
    const dots = issueCountsByTab(issues);

    return (
        // Sektions-Tabs (ADR-0073): Verhalten (trigger + the string template) | Werte (units/
        // decimals/comma/bg/row-filters) | Vorlagen (raw + templates).
        <SectionTabs
            focus={focusTab}
            tabs={[
                { key: 'behavior', label: Generic.t('echarts_tab_behavior'), issueCount: dots.behavior },
                { key: 'values', label: Generic.t('echarts_tab_values'), issueCount: dots.values },
                { key: 'templates', label: Generic.t('echarts_tab_templates'), issueCount: dots.templates },
            ]}
        >
            <Box>
                <FieldGrid sx={{ mb: 1.5 }}>
                    <LabeledSelect
                        label={Generic.t('echarts_tooltip_trigger')}
                        value={effectiveTrigger}
                        onChange={v => set({ tooltipTrigger: v as TooltipSlice['tooltipTrigger'] })}
                        options={triggerOptions}
                    />
                </FieldGrid>
                <TextField2
                    label={Generic.t('echarts_tooltip_template')}
                    value={state.tooltipTemplate}
                    onChange={v => set({ tooltipTemplate: v })}
                    placeholder="{b}: {c}"
                />
                {/* Token legend + live example (ADR-0052) in the renderer-info callout idiom:
                    one InfoBox, code-chip legend (family-aware) + the template rendered
                    against a demo series line with this section's units/decimals and the
                    X-Karte's Time format. One line per series in the rendered chart. */}
                <InfoBox>
                    <Box
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            columnGap: 1.5,
                            rowGap: 0.25,
                        }}
                    >
                        <Box component="code">{'{a}'}</Box>
                        {Generic.t('echarts_tooltip_tpl_a')}
                        <Box component="code">{'{b}'}</Box>
                        {Generic.t(isCartesian ? 'echarts_tooltip_tpl_b_time' : 'echarts_tooltip_tpl_b_cat')}
                        <Box component="code">{'{c}'}</Box>
                        {Generic.t('echarts_tooltip_tpl_c')}
                        {!isCartesian && (
                            <>
                                <Box component="code">{'{d}'}</Box>
                                {Generic.t('echarts_tooltip_tpl_d')}
                            </>
                        )}
                    </Box>
                    {state.tooltipTemplate && isCartesian && (
                        <Box sx={{ mt: 0.5, whiteSpace: 'pre-line' }}>
                            {Generic.t('echarts_tooltip_tpl_example')}:{' '}
                            <Box
                                component="code"
                                sx={{ color: 'text.primary' }}
                            >
                                {resolveTooltipTokens(
                                    state.tooltipTemplate,
                                    { seriesName: 'Temp', ts: SAMPLE_TS, value: 21.56 },
                                    {
                                        format: state.xAxis?.format,
                                        lang: resolveHostLang(),
                                        valueFmt:
                                            state.tooltipUnits || state.tooltipDecimals !== undefined
                                                ? makeValueFormatter(
                                                      state.tooltipUnits,
                                                      state.tooltipDecimals,
                                                      state.decimalComma,
                                                  )
                                                : undefined,
                                    },
                                )}
                            </Box>
                        </Box>
                    )}
                </InfoBox>
            </Box>
            <Box>
                <FieldGrid sx={{ mb: 1.5 }}>
                    <NumberField
                        label={Generic.t('echarts_tooltip_decimals')}
                        value={state.tooltipDecimals}
                        onChange={v => set({ tooltipDecimals: v })}
                    />
                    <TextField2
                        label={Generic.t('echarts_tooltip_units')}
                        value={state.tooltipUnits}
                        onChange={v => set({ tooltipUnits: v })}
                        placeholder="°C / % / h"
                    />
                    <Box>
                        <FieldLabel>{Generic.t('echarts_tooltip_bg')}</FieldLabel>
                        {/* Null = unset → the theme floor's tooltip surface (ADR-0054, ADR-0027 addendum 2026-11-04). */}
                        <ColorField
                            title={Generic.t('echarts_tooltip_bg')}
                            value={state.tooltipBgColor || null}
                            // Inherit swatch = the `paper` surface the theme floor paints without a colour.
                            fallback={themeTokens.paper}
                            onChange={v => set({ tooltipBgColor: v ?? '' })}
                            ctx={pickerCtx}
                        />
                    </Box>
                </FieldGrid>
                {/* The parity Build E switches (ADR-0054): the two cartesian row filters + the
                    chart-wide comma separator (authored here, effective everywhere values render). */}
                <SwitchList sx={{ mb: 1.5 }}>
                    {isCartesian && (
                        <>
                            <SwitchRow
                                label={Generic.t('echarts_tooltip_no_interpolate')}
                                checked={state.tooltipNoInterpolate}
                                onChange={v => set({ tooltipNoInterpolate: v })}
                            />
                            <SwitchRow
                                label={Generic.t('echarts_tooltip_hide_nulls')}
                                checked={state.tooltipHideNulls}
                                onChange={v => set({ tooltipHideNulls: v })}
                            />
                        </>
                    )}
                    <SwitchRow
                        label={Generic.t('echarts_decimal_comma')}
                        checked={state.decimalComma}
                        onChange={v => set({ decimalComma: v })}
                    />
                </SwitchList>
                {state.decimalComma && <InfoBox text={Generic.t('echarts_decimal_comma_hint')} />}
            </Box>
            {/* The Tooltip section's own raw escape hatch (ADR-0044) — deep-merged UNDER
                buildTooltip's output, the GUI wins every collision. */}
            <RawJsonSection
                raw={state.tooltipRaw}
                onChange={v => set({ tooltipRaw: v || '' })}
                catalog={TOOLTIP_CATALOG}
                snippets={state.tooltipSnippets}
                placeholder={'{\n  "axisPointer": { "type": "cross" }\n}'}
                onCommit={r => set({ tooltipRaw: r.text || '', tooltipSnippets: r.ids })}
            />
        </SectionTabs>
    );
};

export default TooltipSection;
