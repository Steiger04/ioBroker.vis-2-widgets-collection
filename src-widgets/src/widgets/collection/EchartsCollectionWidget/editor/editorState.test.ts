/**
 * editorState — the Apply (save → load) round-trip for every persisted blob.
 *
 * @module widgets/collection/EchartsCollectionWidget/editor/editorState.test
 * @remarks
 * Pinned after a `jsonHidden` double-stringify bug silently lost every hidden JSON series on
 * Apply+reopen (`encodeBlob(JSON.stringify(JSON.stringify(...)))` → load parsed a string, not an
 * array → `[]`). This test round-trips the full editor state so any future break in the encode/decode
 * symmetry surfaces immediately.
 */
import { describe, expect, it, vi } from 'vitest';

// DOM pool since ADR-0083: this suite transitively loads the family profiles' section
// modules — they pull the adapter-react barrel (FileBrowser → icons — the focusTabs stub).
vi.mock('@iobroker/gui-components', () => ({ SelectID: () => null }));

import { decodeBlob, encodeBlob } from '@/core/util/encoding';
import { DEFAULT_EDITOR_STATE, loadEditorState, saveEditorState } from './editorState';
import echartsFields from '../echartsFields';
import { fieldDefaultsOf } from '@/core/util/fieldDefaults';
import { fullDataPathReset } from '../families/dataPath';
import { composeActiveSnippets } from './snippetComposition';
import { SERIES_TEMPLATES } from './seriesTemplates';
import { AXIS_TEMPLATES } from './axisTemplates';
import { X_AXIS_TEMPLATES } from './xAxisTemplates';
import { TITLE_TEMPLATES } from './titleTemplates';
import type { EditorSeries, EditorState } from './editorState';
import type { EchartsFontWeight, EchartsPieConfig } from '@/types/field-definitions/echarts-fields';
import { buildTitleOption } from '../presentation';

const baseState = (): EditorState => ({
    ...DEFAULT_EDITOR_STATE,
    chartType: 'line',
    mode: 'json',
});

describe('editorState — Apply round-trip (save → load)', () => {
    it('jsonHidden survives (was double-stringified → lost on reload)', () => {
        const state = { ...baseState(), jsonHidden: ['Schlafzimmer', 'Küche'] };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.jsonHidden).toEqual(['Schlafzimmer', 'Küche']);
    });

    it('jsonSeriesStyle survives', () => {
        const state = {
            ...baseState(),
            jsonSeriesStyle: { Temp: { color: '#f00', yAxisIndex: 1 }, Power: { name: 'Leistung' } },
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.jsonSeriesStyle.Temp).toMatchObject({ color: '#f00', yAxisIndex: 1 });
        expect(reloaded.jsonSeriesStyle.Power).toMatchObject({ name: 'Leistung' });
    });

    it('yAxes survive (per-axis config incl. the stable id) while their binders exist', () => {
        // baseState runs JSON mode — the axes bind through the overlay there (the payload owns
        // the series), so the fixture names the binders in jsonSeriesStyle.
        const state: EditorState = {
            ...baseState(),
            jsonSeriesStyle: { A: { yAxisIndex: 0 }, B: { yAxisIndex: 1 } },
            yAxes: [
                { id: 'a1', position: 'left', splitLine: true, min: 0, max: 100, name: 'kW' },
                { id: 'a2', position: 'right', splitLine: false, color: '#abc' },
            ],
        };
        const reloaded = loadEditorState(saveEditorState(state, 2));
        expect(reloaded.yAxes).toHaveLength(2);
        expect(reloaded.yAxes[0]).toMatchObject({ position: 'left', min: 0, max: 100, name: 'kW' });
        expect(reloaded.yAxes[1]).toMatchObject({ position: 'right', color: '#abc' });
    });

    it('axisSlotMemory survives; an empty/fresh state round-trips to undefined (ADR-0079 addendum 2)', () => {
        const state: EditorState = {
            ...baseState(),
            jsonSeriesStyle: { A: { yAxisIndex: 0 }, B: { yAxisIndex: 1 } },
            yAxes: [
                { id: 'a1', position: 'left', offset: 0 },
                { id: 'a2', position: 'left', offset: 100 },
            ],
            axisSlotMemory: { left: [0, 100], right: [5] },
        };
        const reloaded = loadEditorState(saveEditorState(state, 2));
        expect(reloaded.axisSlotMemory).toEqual({ left: [0, 100], right: [5] });
        // Fresh state: the always-emitted {} blob decodes to NO memory (the plain raster).
        const fresh = loadEditorState(saveEditorState(baseState(), 0));
        expect(fresh.axisSlotMemory).toBeUndefined();
    });

    it('markLines survive (legacy dashed migrates to lineStyle, ADR-0061; the retired one-text label drops, ADR-0081)', () => {
        const state = {
            ...baseState(),
            markLines: [{ id: 'm1', value: 50, label: 'Grenze', color: '#f00', dashed: true }],
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.markLines).toHaveLength(1);
        expect(reloaded.markLines[0]).toMatchObject({ upper: 50, color: '#f00', lineStyle: 'dashed' });
        expect(reloaded.markLines[0].dashed).toBeUndefined(); // the boolean is gone after the round-trip
        expect('label' in reloaded.markLines[0]).toBe(false); // the retired key drops (ADR-0081 green cut)
    });

    it('legacy timeRange keys migrate on load; the window scalars round-trip (ADR-0063)', () => {
        expect(loadEditorState({ ...baseState(), timeRange: '24h' }).timeRange).toBe('1d');
        expect(loadEditorState({ ...baseState(), timeRange: '30d' }).timeRange).toBe('1m');
        expect(loadEditorState({ ...baseState(), timeRange: '7d' }).timeRange).toBe('7d'); // native
        const state: EditorState = {
            ...baseState(),
            timeType: 'static',
            relativeEnd: 'month',
            staticStart: '2026-01-01T00:00',
            staticEnd: '2026-02-01T00:00',
        };
        const re = loadEditorState(saveEditorState(state, 0));
        expect(re).toMatchObject({
            timeType: 'static',
            relativeEnd: 'month',
            staticStart: '2026-01-01T00:00',
            staticEnd: '2026-02-01T00:00',
        });
    });

    it('percentile 0 survives the round-trip — it is a valid level, not unset (ADR-0064)', () => {
        const state: EditorState = { ...baseState(), aggregate: 'percentile', percentileValue: 0 };
        const re = loadEditorState(saveEditorState(state, 0));
        expect(re.percentileValue).toBe(0);
        // Unset stays unset (no rxData key yet → the server default 50 applies).
        expect(loadEditorState({ ...baseState() }).percentileValue).toBeUndefined();
    });

    it('barInterval/barDiff round-trip sparse (ADR-0065: auto/off persist the null delete)', () => {
        const state: EditorState = { ...baseState(), barInterval: '1d', barDiff: true };
        const re = loadEditorState(saveEditorState(state, 0));
        expect(re).toMatchObject({ barInterval: '1d', barDiff: true });
        const auto = loadEditorState(saveEditorState({ ...baseState() }, 0));
        expect(auto.barInterval).toBe('auto');
        expect(auto.barDiff).toBe(false);
        // The unset form rides as null — vis-2's custom-field patch contract DELETES the key
        // on null (a missing key would keep a previously stored value alive forever).
        expect(saveEditorState({ ...baseState() }, 0)).toMatchObject({
            barInterval: null,
            barDiff: null,
        });
    });

    it('stackMode/stackSum round-trip sparse in the chartConfig blob (ADR-0084: none/off write no key)', () => {
        const state: EditorState = { ...baseState(), stackMode: 'percent', stackSum: true };
        const re = loadEditorState(saveEditorState(state, 0));
        expect(re.stackMode).toBe('percent');
        expect(re.stackSum).toBe(true);
        // Blob-lean sparse: the default writes NO key (the whole blob is rewritten on Apply, so
        // there is no null-deletes contract here — absent IS cleared).
        const defaultBlob = JSON.parse(
            decodeBlob(saveEditorState({ ...baseState() }, 0).chartConfig as string),
        ) as Record<string, unknown>;
        expect('stackMode' in defaultBlob).toBe(false);
        expect('stackSum' in defaultBlob).toBe(false);
        const clearedBlob = JSON.parse(
            decodeBlob(saveEditorState({ ...state, stackMode: 'none', stackSum: false }, 0).chartConfig as string),
        ) as Record<string, unknown>;
        expect('stackMode' in clearedBlob).toBe(false);
        expect('stackSum' in clearedBlob).toBe(false);
    });

    it('stackMode heals decode-and-tolerate: unknown/absent → none; stackSum absent → off (ADR-0084)', () => {
        const bogus = {
            ...baseState(),
            chartConfig: encodeBlob(JSON.stringify({ stackMode: 'bogus', stackSum: 'yes' })),
        };
        expect(loadEditorState(bogus).stackMode).toBe('none');
        expect(loadEditorState(bogus).stackSum).toBe(false);
        expect(loadEditorState({ ...baseState() }).stackMode).toBe('none');
        expect(loadEditorState({ ...baseState() }).stackSum).toBe(false);
    });

    it('per-series stack heal: the legacy "" sentinel and garbage fall to undefined (erben, ADR-0084)', () => {
        const data = {
            ...baseState(),
            mode: 'history',
            chartType: 'bar',
            series_count: 4,
            oid1: 'a.0',
            oid2: 'b.0',
            oid3: 'c.0',
            oid4: 'd.0',
            seriesConfig: encodeBlob(
                JSON.stringify([{ stack: '' }, { stack: 'bogus' }, { stack: 'none' }, { stack: 'A' }]),
            ),
        };
        const re = loadEditorState(data);
        expect(re.series.map(s => s.stack)).toEqual([undefined, undefined, 'none', 'A']);
        // A widget without the new fields starts honest: none / off.
        expect(re.stackMode).toBe('none');
        expect(re.stackSum).toBe(false);
    });

    it('clearing a previously stored sparse field sends null — vis-2 deletes the key (K1)', () => {
        // vis-2's custom-field merge (WidgetField.tsx): a MISSING patch key keeps the stored
        // value, only `null` deletes it. A field the user resets must therefore ride as null,
        // or the runtime keeps fetching with the stale step/interval/diff after Apply.
        const stored: EditorState = {
            ...baseState(),
            resolutionStep: 60,
            percentileValue: 75,
            integralUnit: 30,
            integralInterpolation: 'linear',
            barInterval: '1d',
            barDiff: true,
        };
        const cleared = saveEditorState(
            {
                ...stored,
                resolutionStep: undefined,
                percentileValue: undefined,
                integralUnit: undefined,
                integralInterpolation: undefined,
                barInterval: 'auto',
                barDiff: false,
            },
            0,
        );
        expect(cleared).toMatchObject({
            resolutionStep: null,
            percentileValue: null,
            integralUnit: null,
            integralInterpolation: null,
            barInterval: null,
            barDiff: null,
        });
        // Through the vis-2 contract (null deletes, value sets) the stale stored values die:
        const rxData: Record<string, unknown> = { ...saveEditorState(stored, 0) };
        for (const [k, v] of Object.entries(cleared)) {
            if (v === null) {
                delete rxData[k];
            } else {
                rxData[k] = v;
            }
        }
        const healed = loadEditorState(rxData);
        expect(healed.resolutionStep).toBeUndefined();
        expect(healed.percentileValue).toBeUndefined();
        expect(healed.integralUnit).toBeUndefined();
        expect(healed.integralInterpolation).toBeUndefined();
        expect(healed.barInterval).toBe('auto');
        expect(healed.barDiff).toBe(false);
    });

    it('per-series history instance survives the seriesConfig blob (ADR-0039)', () => {
        const state = {
            ...baseState(),
            series: [
                { id: 's1', oid: 'a.0', name: 'A', yAxisIndex: 0, instance: 'sql.0' },
                { id: 's2', oid: 'b.0', name: 'B', yAxisIndex: 1 },
            ],
        };
        const reloaded = loadEditorState(saveEditorState(state, 2));
        expect(reloaded.series[0]).toMatchObject({ oid: 'a.0', instance: 'sql.0' });
        expect(reloaded.series[1]).toMatchObject({ oid: 'b.0' });
        expect(reloaded.series[1].instance).toBeUndefined();
    });

    it('per-series data-source overrides ride the seriesConfig blob verbatim — no migration, none invented (ADR-0072)', () => {
        const state = {
            ...baseState(),
            series: [
                {
                    id: 's1',
                    oid: 'a.0',
                    name: 'A',
                    aggregate: 'percentile',
                    percentileValue: 90,
                },
                {
                    id: 's2',
                    oid: 'b.0',
                    name: 'B',
                    aggregate: 'integral',
                    integralUnit: 3600,
                    integralInterpolation: 'linear',
                },
                { id: 's3', oid: 'c.0', name: 'C', diffMode: 'raw', xOffset: '-6m' },
                { id: 's4', oid: 'd.0', name: 'D', xOffset: 120 },
                { id: 's5', oid: 'e.0', name: 'E' }, // unconfigured — inherits everything
            ] as EditorSeries[],
        };
        const reloaded = loadEditorState(saveEditorState(state, 5));
        expect(reloaded.series[0]).toMatchObject({ aggregate: 'percentile', percentileValue: 90 });
        expect(reloaded.series[1]).toMatchObject({
            aggregate: 'integral',
            integralUnit: 3600,
            integralInterpolation: 'linear',
        });
        expect(reloaded.series[2]).toMatchObject({ diffMode: 'raw', xOffset: '-6m' });
        expect(reloaded.series[3]).toMatchObject({ xOffset: 120 });
        // Nothing invented on the unconfigured series — unset stays unset (Erben-Override).
        expect(reloaded.series[4]).not.toHaveProperty('aggregate');
        expect(reloaded.series[4]).not.toHaveProperty('percentileValue');
        expect(reloaded.series[4]).not.toHaveProperty('integralUnit');
        expect(reloaded.series[4]).not.toHaveProperty('integralInterpolation');
        expect(reloaded.series[4]).not.toHaveProperty('diffMode');
        expect(reloaded.series[4]).not.toHaveProperty('xOffset');
    });

    it('per-series valueMap rides the seriesConfig blob; a cleared map leaves NO stale key behind (ticket 02)', () => {
        const withMap = loadEditorState(
            saveEditorState(
                {
                    ...baseState(),
                    series: [{ id: 's1', oid: 'a.0', valueMap: { Sonne: 3, 9999: null } }] as EditorSeries[],
                },
                1,
            ),
        );
        expect(withMap.series[0]).toMatchObject({ valueMap: { Sonne: 3, 9999: null } });
        // The cleared state (the editor patches valueMap: undefined): the blob is always written
        // WHOLE and JSON.stringify drops the undefined — the persisted field cannot keep a stale
        // map behind the editor's back (the vis-2 patch contract's intent, pinned at the blob).
        const cleared = loadEditorState(
            saveEditorState({ ...baseState(), series: [{ id: 's1', oid: 'a.0' }] as EditorSeries[] }, 1),
        );
        expect(cleared.series[0]).not.toHaveProperty('valueMap');
    });

    it('the blob of a legacy configuration (no ADR-0072 fields) is BYTE-stable across load→save', () => {
        // `area: 'off'` included because load's normalizeArea injects it — a real stored legacy
        // config carries it (this pins the ADR-0072 fields, not that pre-existing normalization).
        const legacy = {
            ...baseState(),
            series: [
                { id: 's1', oid: 'a.0', name: 'A', color: '#f00', area: 'off', yAxisIndex: 0, xOffset: 90 },
                { id: 's2', oid: 'b.0', name: 'B', area: 'off', yAxisIndex: 1 },
            ] as EditorSeries[],
        };
        const first = saveEditorState(legacy, 2);
        const reloaded = loadEditorState(first);
        const second = saveEditorState(reloaded, 2);
        expect(second.seriesConfig).toBe(first.seriesConfig); // no field injected, none dropped
    });

    it('a configuration WITH ADR-0072 overrides is BYTE-stable across load→save (Phase A round-trip)', () => {
        const configured = {
            ...baseState(),
            mode: 'history',
            series: [
                {
                    id: 's1',
                    oid: 'a.0',
                    name: 'A',
                    area: 'off',
                    yAxisIndex: 0,
                    aggregate: 'percentile',
                    percentileValue: 90,
                },
                { id: 's2', oid: 'b.0', name: 'B', area: 'off', yAxisIndex: 1, diffMode: 'diff', xOffset: '2y' },
            ] as EditorSeries[],
        };
        const first = saveEditorState(configured as EditorState, 2);
        const reloaded = loadEditorState(first);
        const second = saveEditorState(reloaded, 2);
        expect(second.seriesConfig).toBe(first.seriesConfig); // overrides survive verbatim, no rewrite
    });

    it('empty jsonHidden round-trips to empty (not lost, not garbled)', () => {
        const state = { ...baseState(), jsonHidden: [] };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.jsonHidden).toEqual([]);
    });

    it('xAxis survives the blob round-trip (ADR-0035) incl. raw + activations (ADR-0037 addendum)', () => {
        const raw = JSON.stringify(composeActiveSnippets(X_AXIS_TEMPLATES, ['axisline']));
        const state = {
            ...baseState(),
            xAxis: {
                name: 'Zeit',
                format: '{HH}:{mm}',
                color: '#0af',
                axisTick: false,
                splitLine: true,
                offset: 18,
                raw,
                snippets: ['axisline'],
            },
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.xAxis).toEqual(state.xAxis);
    });

    it('xAxis activations heal against the raw text — dropped template content + retired chart-level ids prune silently', () => {
        // A widget saved before the X catalog: the activation references content the raw no
        // longer carries AND a retired chart-level id — both drop on load, never re-add.
        const reloaded = loadEditorState({
            ...baseState(),
            xAxis: encodeBlob(JSON.stringify({ raw: '{ "z": 4 }', snippets: ['axisline', 'xaxis-arrow'] })),
        });
        expect(reloaded.xAxis.snippets).toBeUndefined();
        expect(reloaded.xAxis.raw).toBe('{ "z": 4 }');
    });

    it('legacy xSplit=true loads as splitLine; the blob wins once saved (ADR-0035)', () => {
        expect(loadEditorState({ ...baseState(), xSplit: true }).xAxis).toEqual({ splitLine: true });
        expect(loadEditorState({ ...baseState(), xSplit: false }).xAxis).toEqual({});
        // After an Apply, the blob is authoritative — a stale legacy xSplit no longer applies.
        const saved = saveEditorState({ ...baseState(), xAxis: {} }, 0);
        expect(loadEditorState({ ...saved, xSplit: true }).xAxis).toEqual({});
    });
});

describe('editorState — load heal enforces the derived-citizen invariant (ADR-0069)', () => {
    // Resting-era pollution (ADR-0066 blobs, pre-ADR-0033 ghosts): an axis no visible binder
    // binds cannot exist — the load drops it SILENTLY, re-indexing series + marking anchors
    // around the holes. Never re-arranges (stored geometry survives verbatim). No shipped
    // Bestand exists — only dev blobs carry these shapes.
    const polluted = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
        chartType: 'line',
        mode: 'history',
        series_count: 1,
        oid1: 'dev.temp',
        seriesConfig: encodeBlob(JSON.stringify([{ name: 'Temp' }])),
        yAxes: encodeBlob(
            JSON.stringify([
                { id: 'a0', position: 'left' },
                { id: 'a1', position: 'right' },
                { id: 'a2', position: 'left', offset: 80 },
                { id: 'a3', position: 'right', offset: 80 },
                { id: 'a4', position: 'left', offset: 160 },
                { id: 'a5', position: 'right', offset: 160 },
            ]),
        ),
        ...overrides,
    });

    it('heals a polluted live blob down to the bound axis — unbound axes are gone, not resting', () => {
        const reloaded = loadEditorState(polluted());
        expect(reloaded.mode).toBe('history');
        expect(reloaded.series).toHaveLength(1);
        expect(reloaded.yAxes.map(a => a.id)).toEqual(['a0']); // Temp binds axis 0 implicitly
    });

    it('heals a JSON blob over the overlay-key sight (the reconcile refines on payload arrival)', () => {
        // No overlay entries ⇒ nothing binds ⇒ every resting-era axis drops; the modal reconcile
        // rebuilds 1:1 from the payload on open.
        const reloaded = loadEditorState(polluted({ mode: 'json', jsonOid: 'dev.payload' }));
        expect(reloaded.yAxes).toHaveLength(0);
    });

    it('heals the whole set away when no live series exists (no binder, no axis)', () => {
        const reloaded = loadEditorState(polluted({ series_count: 0 }));
        expect(reloaded.yAxes).toHaveLength(0);
        expect(reloaded.series).toHaveLength(0);
    });

    it('does not touch a clean live widget (every axis bound)', () => {
        // Real cartesian series carry an explicit yAxisIndex (addWithOid writes `idx` on creation,
        // ADR-0018), so a 2-series / 2-axis widget has both axes bound and loads untouched.
        const data = polluted({
            series_count: 2,
            oid2: 'dev.power',
            seriesConfig: encodeBlob(
                JSON.stringify([
                    { name: 'Temp', yAxisIndex: 0 },
                    { name: 'Power', yAxisIndex: 1 },
                ]),
            ),
            yAxes: encodeBlob(
                JSON.stringify([
                    { id: 'a0', position: 'left', name: '°C' },
                    { id: 'a1', position: 'right', name: 'kW' },
                ]),
            ),
        });
        const reloaded = loadEditorState(data);
        expect(reloaded.yAxes).toHaveLength(2);
        expect(reloaded.yAxes[0]).toMatchObject({ name: '°C' });
        expect(reloaded.yAxes[1]).toMatchObject({ name: 'kW' });
    });

    it('an unbound axis in the blob is healed away on load (ADR-0069 — save writes, load enforces)', () => {
        const state = {
            ...baseState(),
            chartType: 'line' as const,
            mode: 'history' as const,
            series: [{ oid: 'dev.temp', name: 'Temp', yAxisIndex: 0 }],
            yAxes: [
                { id: 'ax-1', position: 'left' as const, splitLine: true, min: 0, max: 40, name: '°C' },
                { id: 'ax-2', position: 'right' as const, splitLine: false, min: 0, max: 5000, name: 'W' },
            ],
        };
        const reloaded = loadEditorState(saveEditorState(state, 1));
        expect(reloaded.yAxes).toHaveLength(1); // axis 1 is unbound — the load heal drops it
        expect(reloaded.yAxes[0]).toMatchObject({ min: 0, max: 40, name: '°C' });
        expect(reloaded.series[0]?.yAxisIndex).toBe(0); // the binder stays put
    });

    it('the load heal re-indexes a binder above the dropped axis (marks follow)', () => {
        const state = {
            ...baseState(),
            chartType: 'line' as const,
            mode: 'history' as const,
            series: [
                { oid: 'dev.temp', name: 'Temp', yAxisIndex: 0 },
                { oid: 'dev.hum', name: 'Hum', yAxisIndex: 2 },
            ],
            yAxes: [
                { id: 'ax-1', position: 'left' as const, splitLine: true },
                { id: 'ax-2', position: 'right' as const, splitLine: false }, // unbound hole
                { id: 'ax-3', position: 'right' as const, offset: 80, splitLine: false },
            ],
            markLines: [{ id: 'm1', upper: 50, yAxisIndex: 2 }],
        };
        const reloaded = loadEditorState(saveEditorState(state, 2));
        expect(reloaded.yAxes.map(a => a.id)).toEqual(['ax-1', 'ax-3']);
        expect(reloaded.series[1]?.yAxisIndex).toBe(1); // compacted around the hole
        expect(reloaded.markLines[0]?.yAxisIndex).toBe(1);
    });

    it('the axis OWNER („Namensgeber", ADR-0068) survives the round-trip', () => {
        const state = {
            ...baseState(),
            chartType: 'line' as const,
            mode: 'history' as const,
            series: [
                { id: 'sr-1', oid: 'dev.temp', name: 'Temp', yAxisIndex: 0 },
                { id: 'sr-2', oid: 'dev.hum', name: 'Hum', yAxisIndex: 0 },
            ],
            yAxes: [{ id: 'ax-1', position: 'left' as const, owner: 'sr-1' }],
        };
        const reloaded = loadEditorState(saveEditorState(state, 2));
        expect(reloaded.yAxes[0]?.owner).toBe('sr-1'); // rides the yAxes blob (no whitelist)
    });
});

describe('editorState — 0-axes start (ADR-0067)', () => {
    it('the DEFAULT_EDITOR_STATE carries zero axes', () => {
        expect(DEFAULT_EDITOR_STATE.yAxes).toEqual([]);
    });

    it('a fresh widget (no yAxes blob, no series) loads with ZERO axes — no ghost "Achse 1"', () => {
        const reloaded = loadEditorState({ chartType: 'line' });
        expect(reloaded.yAxes).toEqual([]);
    });

    it('a legacy CARTESIAN widget with series still synthesises axis 0 from the legacy scalars (ADR-0012)', () => {
        const reloaded = loadEditorState({
            chartType: 'line',
            series_count: 1,
            oid1: 'dev.temp',
            yName: '°C',
            yMin: 0,
            yMax: 40,
        });
        expect(reloaded.yAxes).toHaveLength(1);
        expect(reloaded.yAxes[0]).toMatchObject({ name: '°C', min: 0, max: 40, position: 'left' });
    });

    it('a legacy widget WITHOUT series starts at zero axes too — there is nothing bound to axis 0', () => {
        const reloaded = loadEditorState({ chartType: 'line', series_count: 0, yName: '°C' });
        expect(reloaded.yAxes).toEqual([]);
    });

    it('pie never synthesises an axis (yAxes is cartesian-only state)', () => {
        expect(loadEditorState({ chartType: 'pie', series_count: 1, oid1: 'dev.p' }).yAxes).toEqual([]);
    });

    it('an empty-yAxes round-trip stays empty (Apply writes [], load keeps [])', () => {
        const state = { ...baseState(), chartType: 'line' as const, series: [], yAxes: [] };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.yAxes).toEqual([]);
    });
});

describe('editorState — ADR-0071 legacy heal (live mode + gauge/radar families)', () => {
    it("heals mode:'live' to history on load", () => {
        const reloaded = loadEditorState({ chartType: 'line', mode: 'live', series_count: 1, oid1: 'dev.temp' });
        expect(reloaded.mode).toBe('history');
    });

    it("heals chartType:'gauge' to line — the scalar oid1 becomes the line series", () => {
        const reloaded = loadEditorState({ chartType: 'gauge', mode: 'live', series_count: 1, oid1: 'dev.temp' });
        expect(reloaded.chartType).toBe('line');
        expect(reloaded.mode).toBe('history');
        expect(reloaded.series).toHaveLength(1);
        expect(reloaded.series[0]?.oid).toBe('dev.temp');
    });

    it("heals chartType:'radar' to line — every indicator oidN becomes a line series", () => {
        const reloaded = loadEditorState({
            chartType: 'radar',
            series_count: 2,
            oid1: 'dev.temp',
            oid2: 'dev.hum',
        });
        expect(reloaded.chartType).toBe('line');
        expect(reloaded.series.map(s => s.oid)).toEqual(['dev.temp', 'dev.hum']);
    });

    it('a healed gauge/radar config synthesises one legacy axis (the 0-axes minimum)', () => {
        const reloaded = loadEditorState({ chartType: 'gauge', series_count: 1, oid1: 'dev.temp' });
        expect(reloaded.yAxes).toHaveLength(1);
    });
});

describe('editorState — ADR-0042 snippet activations', () => {
    // Since the ADR-0042 addendum an activation canonically rides WITH its composed raw text
    // (the load path heals ids whose template has no leaf path left in the text), so every
    // fixture below carries the composition the UI toggle would have written.
    it('series activations survive per-slot and stale slot ids are pruned on Apply (line → pie slice)', () => {
        const state = {
            ...baseState(),
            chartType: 'pie' as const,
            series: [
                {
                    oid: 'a',
                    name: 'A',
                    raw: JSON.stringify(composeActiveSnippets(SERIES_TEMPLATES['pie-slice'], ['slice-itemstyle'])),
                    snippets: ['line-sampling', 'slice-itemstyle'],
                },
            ],
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.series[0]?.snippets).toEqual(['slice-itemstyle']);
    });

    it('empty activations stay lean: series meta carries no snippets key', () => {
        const patch = saveEditorState(
            { ...baseState(), chartType: 'line' as const, series: [{ oid: 'a', name: 'A' }] },
            0,
        );
        const reloaded = loadEditorState(patch);
        expect(reloaded.series[0]?.snippets).toBeUndefined();
        expect(reloaded.pie.snippets).toBeUndefined();
    });

    it('json-mode overlay activations prune to their slot catalog on Apply', () => {
        const state = {
            ...baseState(),
            chartType: 'line' as const,
            jsonSeriesStyle: {
                Temp: {
                    color: '#f00',
                    raw: JSON.stringify(composeActiveSnippets(SERIES_TEMPLATES['cartesian-line'], ['line-sampling'])),
                    snippets: ['line-sampling', 'slice-radius'],
                },
                Power: { name: 'Leistung' },
            },
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.jsonSeriesStyle.Temp?.snippets).toEqual(['line-sampling']);
        expect(reloaded.jsonSeriesStyle.Power?.snippets).toBeUndefined();
    });

    it('pie whole-series activations round-trip', () => {
        const raw = JSON.stringify(composeActiveSnippets(SERIES_TEMPLATES.pie, ['pie-label']));
        const state = {
            ...baseState(),
            chartType: 'pie' as const,
            pie: {
                aggregate: 'latest',
                innerRadius: 0,
                rose: 'none',
                label: 'namePercent',
                raw,
                snippets: ['pie-label'],
            } as EchartsPieConfig,
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.pie.snippets).toEqual(['pie-label']);
        expect(reloaded.pie.raw).toBe(raw);
    });

    it('pie labelColor round-trips sparse in the chartConfig blob (ADR-0080 addendum)', () => {
        const authored = {
            ...baseState(),
            chartType: 'pie' as const,
            pie: {
                aggregate: 'latest',
                innerRadius: 0,
                rose: 'none',
                label: 'namePercent',
                labelColor: '#f00',
            } as EchartsPieConfig,
        };
        const blob = JSON.parse(decodeBlob(saveEditorState(authored, 0).chartConfig as string)) as {
            pie?: { labelColor?: string };
        };
        expect(blob.pie?.labelColor).toBe('#f00'); // authored rides
        expect(loadEditorState(saveEditorState(authored, 0)).pie.labelColor).toBe('#f00');
        // Erbt (unset) stays blob-lean — the whole pie object spreads, JSON drops undefined.
        const erbt = loadEditorState(saveEditorState({ ...baseState(), chartType: 'pie' as const }, 0));
        expect(erbt.pie.labelColor).toBeUndefined();
    });

    it('the load heal drops activations whose template has no leaf path left in the text (ADR-0042 addendum)', () => {
        // A widget saved before the addendum: the user deleted the template content inside the
        // editor, the ids stayed — the badge lied. Loading heals keep-only.
        const state = {
            ...baseState(),
            series: [{ oid: 'a', name: 'A', raw: '', snippets: ['line-sampling'] }],
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.series[0]?.snippets).toBeUndefined();
    });

    it('component-section raws + activations ride the chartConfig blob and heal (ADR-0044)', () => {
        const raw = JSON.stringify(composeActiveSnippets(TITLE_TEMPLATES, ['frame']));
        const state = {
            ...baseState(),
            titleRaw: raw,
            titleSnippets: ['frame'],
            legendRaw: '',
            legendSnippets: [],
            tooltipRaw: '{ "confine": true }',
            tooltipSnippets: ['nope'], // unknown/retired id — prunes at load, never re-adds
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.titleRaw).toBe(raw);
        expect(reloaded.titleSnippets).toEqual(['frame']);
        expect(reloaded.tooltipRaw).toBe('{ "confine": true }');
        expect(reloaded.tooltipSnippets).toEqual([]);
    });
});

describe('editorState — toolbox blob round-trip (ADR-0045)', () => {
    it('the full toolbox config survives the toolboxConfig blob', () => {
        const state: EditorState = {
            ...baseState(),
            toolbox: {
                show: true,
                pos: 'bottomLeft',
                orient: 'vertical',
                itemSize: 18,
                itemGap: 8,
                showTitle: false,
                iconColor: '#123',
                iconHoverColor: '#456',
                borderWidth: 2,
                borderColor: '#789',
                borderRadius: 4,
                padding: 10,
                backgroundColor: '#abc',
                features: {
                    saveAsImage: { show: true, type: 'svg', name: 'chart', pixelRatio: 2 },
                    restore: { show: false },
                    dataView: { show: true, readOnly: false },
                    dataZoom: { show: true, filterMode: 'weakFilter' },
                },
            },
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.toolbox).toEqual(state.toolbox);
    });

    it('an absent/empty blob loads as {} (master off — no toolbox block)', () => {
        expect(loadEditorState({}).toolbox).toEqual({});
        expect(loadEditorState({ toolboxConfig: '' }).toolbox).toEqual({});
        expect(loadEditorState({ toolboxConfig: 'not-base64!' }).toolbox).toEqual({});
    });
});

describe('editorState — ADR-0043 silent load-prune of retired template ids', () => {
    it('persisted activations referencing retired catalog ids drop silently on load', () => {
        const state = { ...baseState(), chartType: 'line' as const, series: [{ oid: 'a', name: 'A' }] };
        const patch = saveEditorState(state, 0);
        // Simulate a widget saved before the ADR-0043 catalog rework: the persisted blobs carry
        // retired ids (saveEditorState would prune them — the LOAD path must too, silently) —
        // riding with the composed raw text of the ids that are supposed to SURVIVE.
        patch.seriesConfig = encodeBlob(
            JSON.stringify([
                {
                    name: 'A',
                    raw: JSON.stringify(composeActiveSnippets(SERIES_TEMPLATES['cartesian-line'], ['line-sampling'])),
                    snippets: ['line-sampling', 'line-lineopacity'],
                },
            ]),
        );
        const reloaded = loadEditorState(patch);
        expect(reloaded.series[0]?.snippets).toEqual(['line-sampling']);
    });

    it('axis activations prune against the axis catalog on load too', () => {
        const state = { ...baseState(), chartType: 'line' as const };
        const patch = saveEditorState(state, 0);
        // JSON mode (baseState): the axis needs an overlay binder to survive the ADR-0069 load heal.
        patch.jsonSeriesStyle = encodeBlob(JSON.stringify({ Temp: { yAxisIndex: 0 } }));
        patch.yAxes = encodeBlob(
            JSON.stringify([
                {
                    raw: JSON.stringify(composeActiveSnippets(AXIS_TEMPLATES, ['logbase'])),
                    snippets: ['axislabel-hideoverlap', 'logbase'],
                },
            ]),
        );
        const reloaded = loadEditorState(patch);
        expect(reloaded.yAxes[0]?.snippets).toEqual(['logbase']);
    });
});

describe('editorState — parity Build E scalars (ADR-0054)', () => {
    it('the six option scalars round-trip and default to off/empty', () => {
        const authored = {
            ...baseState(),
            legendShowValues: true,
            tooltipBgColor: '#202124',
            tooltipNoInterpolate: true,
            tooltipHideNulls: true,
            decimalComma: true,
            zoomResetAfterIdle: '120',
        } as EditorState;
        const reloaded = loadEditorState(saveEditorState(authored, 0));
        expect(reloaded.legendShowValues).toBe(true);
        expect(reloaded.tooltipBgColor).toBe('#202124');
        expect(reloaded.tooltipNoInterpolate).toBe(true);
        expect(reloaded.tooltipHideNulls).toBe(true);
        expect(reloaded.decimalComma).toBe(true);
        expect(reloaded.zoomResetAfterIdle).toBe('120');

        const fresh = loadEditorState(saveEditorState(baseState(), 0));
        expect(fresh.legendShowValues).toBe(false);
        expect(fresh.tooltipBgColor).toBe('');
        expect(fresh.tooltipNoInterpolate).toBe(false);
        expect(fresh.tooltipHideNulls).toBe(false);
        expect(fresh.decimalComma).toBe(false);
        expect(fresh.zoomResetAfterIdle).toBe('');
    });
});

describe('editorState — parity Build D chart frame (ADR-0056)', () => {
    it('the five frame scalars round-trip through the flat rxData fields', () => {
        const authored = {
            ...baseState(),
            frame: { enabled: true, width: 2, color: '#f00', style: 'groove', padding: 8 },
        } as EditorState;
        const reloaded = loadEditorState(saveEditorState(authored, 0));
        expect(reloaded.frame).toEqual({ enabled: true, width: 2, color: '#f00', style: 'groove', padding: 8 });
    });

    it('a fresh widget defaults to no frame; an unknown stored style heals to solid', () => {
        const fresh = loadEditorState(saveEditorState(baseState(), 0));
        expect(fresh.frame).toEqual(DEFAULT_EDITOR_STATE.frame);

        const healed = loadEditorState({ frameEnabled: true, frameWidth: 1, frameStyle: 'wavy' });
        expect(healed.frame.style).toBe('solid');
        expect(healed.frame.enabled).toBe(true);
    });
});

// ── payload family (ADR-0075): the Zuordnung scalars ride the round-trip ──

describe('editorState — the chart-level colour scale is gone (ADR-0101)', () => {
    // Stored widget data from before ADR-0101 — no migration, the keys are simply ignored.
    const legacy = { visualMapEnabled: true, visualMapMin: 50, visualMapMax: 10, visualMapColors: '#f00; #0f0' };

    it('stored visualMap* keys load without error and leave no trace in the editor state', () => {
        const loaded = loadEditorState(legacy);
        expect(loaded).not.toHaveProperty('visualMap');
        expect(Object.keys(loaded).some(k => k.toLowerCase().includes('visualmap'))).toBe(false);
    });

    it('save writes no visualMap* key — neither a value nor a null delete (the old keys stay untouched)', () => {
        const patch = saveEditorState(loadEditorState(legacy));
        expect(Object.keys(patch).filter(k => k.startsWith('visualMap'))).toEqual([]);
    });
});

describe('editorState — payload family round-trip (ADR-0075)', () => {
    it('jsonKind + rows/X paths survive save → load', () => {
        const state: EditorState = {
            ...baseState(),
            jsonKind: 'table',
            jsonRowPath: 'data.rows',
            jsonXPath: 'ts',
        };
        const reloaded = loadEditorState(saveEditorState(state, 0));
        expect(reloaded.jsonKind).toBe('table');
        expect(reloaded.jsonRowPath).toBe('data.rows');
        expect(reloaded.jsonXPath).toBe('ts');
    });

    it('an unknown jsonKind value heals to series (decode-and-tolerate)', () => {
        const rx = saveEditorState({ ...baseState(), jsonKind: 'series' }, 0);
        const reloaded = loadEditorState({ ...rx, jsonKind: 'weird' });
        expect(reloaded.jsonKind).toBe('series');
    });

    it('jsonKind rides ALWAYS (the series default is a persisted fact, not an unset)', () => {
        expect(saveEditorState({ ...baseState() }, 0)).toMatchObject({ jsonKind: 'series' });
    });

    it('the Zuordnung paths ride sparse — null clears a once-authored path', () => {
        const authored = saveEditorState({ ...baseState(), jsonKind: 'table', jsonRowPath: 'rows', jsonXPath: 'x' }, 0);
        expect(authored).toMatchObject({ jsonRowPath: 'rows', jsonXPath: 'x' });
        const cleared = saveEditorState({ ...baseState(), jsonKind: 'table', jsonRowPath: '', jsonXPath: '' }, 0);
        expect(cleared.jsonRowPath).toBeNull();
        expect(cleared.jsonXPath).toBeNull();
    });

    it('the table load heal binds over state.series — an authored axis SURVIVES an empty overlay', () => {
        const table: EditorState = {
            ...baseState(),
            jsonKind: 'table',
            series: [{ oid: '', id: 's0', name: 'A', yPath: 'temp', yAxisIndex: 0 }],
            yAxes: [{ id: 'a0', position: 'left', splitLine: true }],
        };
        const reloaded = loadEditorState(saveEditorState(table, 0));
        expect(reloaded.yAxes).toHaveLength(1); // the series-sighted heal keeps the bound axis
        expect(reloaded.series[0]).toMatchObject({ yPath: 'temp', yAxisIndex: 0 });
    });

    it('the series-shaped load heal still binds over the overlay keys (family-dependent sight)', () => {
        const seriesShaped: EditorState = {
            ...baseState(),
            jsonKind: 'series',
            jsonSeriesStyle: {}, // no overlay binders
            series: [{ oid: '', id: 's0', name: 'A', yAxisIndex: 0 }],
            yAxes: [{ id: 'a0', position: 'left', splitLine: true }],
        };
        const reloaded = loadEditorState(saveEditorState(seriesShaped, 0));
        expect(reloaded.yAxes).toHaveLength(0); // the overlay sight sees no binder → the axis drops
    });
});

// The configuration editor gets the raw widget data vis-2 hands it (KI-Integration, ADR-0114):
// a blob the assistant wrote broken loads like the blob unset, the same rule the live body reads by.
describe('editorState — a broken configuration blob loads like the blob unset', () => {
    const base = {
        chartType: 'line',
        series_count: 1,
        oid1: 'demo.0.level',
        seriesConfig: encodeBlob(JSON.stringify([{ name: 'A' }])),
    };
    const BLOBS = [
        'seriesConfig',
        'chartConfig',
        'yAxes',
        'xAxis',
        'markLines',
        'toolboxConfig',
        'legendConfig',
        'jsonSeriesStyle',
        'jsonHidden',
        'axisSlotMemory',
    ];

    /** The loaded state without the ids the load invents per call. */
    const load = (data: Record<string, unknown>): unknown =>
        JSON.parse(JSON.stringify(loadEditorState(data), (k, v: unknown) => (k === 'id' ? undefined : v)));

    it.each(BLOBS)('%s', key => {
        const unset = load(Object.fromEntries(Object.entries(base).filter(([k]) => k !== key)));
        for (const broken of [5, true, { a: 1 }, ['x'], '{"oops', 'name,value', 'b64:!!!']) {
            expect(load({ ...base, [key]: broken }), JSON.stringify(broken)).toEqual(unset);
        }
    });
});

// The rule lets a numeric string through in a number field (core/util/usableWidgetData), and vis-2 reads a
// series count as text with parseInt: the editor loads it as its number instead of its default,
// which a save would write back over the stored scalars.
describe('editorState — a number scalar stored as a numeric string loads as its number', () => {
    it('loads the series of a series count as text', () => {
        const data = { chartType: 'line', series_count: '2', oid1: 'demo.0.a', oid2: 'demo.0.b' };

        expect(loadEditorState(data).series.map(s => s.oid)).toEqual(['demo.0.a', 'demo.0.b']);
    });

    it('loads the other number scalars as their numbers', () => {
        const state = loadEditorState({
            frameWidth: '3',
            count: '200',
            tooltipDecimals: '2',
            animationDuration: '900',
        });

        expect([state.frame.width, state.count, state.tooltipDecimals, state.animationDuration]).toEqual([
            3, 200, 2, 900,
        ]);
    });
});

// The text scalars the editor owns (mode, chart type, positions, time window …) carry no rule; the
// editor opens over whatever the assistant wrote there.
describe('editorState — a text scalar of another JSON type', () => {
    it.each([5, true, { a: 1 }, ['x'], 'zzz'])('loads without a throw: %j', value => {
        const fields = echartsFields() as { name?: string; type?: string; storedValue?: unknown }[];
        const texts = fields.filter(f => f.name && f.type === 'text' && f.storedValue === undefined).map(f => f.name!);
        const data = { series_count: 1, oid1: 'demo.0.a', ...Object.fromEntries(texts.map(key => [key, value])) };

        expect(texts).toEqual(expect.arrayContaining(['mode', 'chartType', 'legendPos']));
        expect(() => saveEditorState(loadEditorState(data))).not.toThrow();
    });
});

// The assistant learns a stored key only from its field (describe_widget_type lists every field,
// hidden ones too), and the rule in Generic reads only declared keys: every key the editor saves
// is a field, hidden like the other modal-owned scalars (KI-Integration, ADR-0114).
describe('editorState — every key the editor saves is a declared field', () => {
    /** Saved keys without a field, each with its reason. */
    const UNDECLARED: Readonly<Record<string, string>> = {
        // The editor's own place memory (ADR-0079 addendum): it only steers where the editor puts
        // an axis back, the chart never reads it, and the assistant has nothing to set there.
        axisSlotMemory: 'editor-internal place memory',
    };
    const fields = (): { name?: string; default?: unknown; hidden?: unknown }[] => echartsFields();
    const saved = (): string[] =>
        Object.keys(
            saveEditorState({ ...baseState(), series: [{ oid: 'demo.0.a', id: 's0', name: 'A', yAxisIndex: 0 }] }),
        );

    it('declares each saved key but the excepted ones (the series OIDs are the indexed group)', () => {
        const declared = new Set(fields().map(f => f.name));
        const missing = saved().filter(key => !declared.has(key) && !/^oid\d+$/.test(key) && !(key in UNDECLARED));

        expect(missing).toEqual([]);
        expect(Object.keys(UNDECLARED).filter(key => declared.has(key) || !saved().includes(key))).toEqual([]);
    });

    it('hides the legend and title fields like the other modal-owned scalars', () => {
        const keys = [
            'legendConfig',
            'titleDx',
            'titleDy',
            'titleColor',
            'titleFontSize',
            'titleWeight',
            'titleFontStyle',
        ];
        const declared = fields().filter(f => f.name && keys.includes(f.name));

        expect(declared.map(f => f.name).sort()).toEqual([...keys].sort());
        expect(declared.filter(f => typeof f.hidden !== 'function' || (f.hidden as () => unknown)() !== true)).toEqual(
            [],
        );
    });

    it('loads the defaults of the declared fields like the keys missing', () => {
        const base = { chartType: 'line', series_count: 1, oid1: 'demo.0.a', titleText: 'Title' };
        const defaults = Object.fromEntries(
            fields().flatMap(f => (f.name && f.default !== undefined ? [[f.name, f.default]] : [])),
        );
        const load = (data: Record<string, unknown>): unknown =>
            JSON.parse(JSON.stringify(loadEditorState(data), (k, v: unknown) => (k === 'id' ? undefined : v)));

        expect(Object.keys(defaults)).toEqual(expect.arrayContaining(['legendConfig', 'titleDx', 'titleDy']));
        for (const [key, value] of Object.entries(defaults)) {
            const unset = Object.fromEntries(Object.entries(base).filter(([k]) => k !== key));
            if (key in base) {
                continue;
            }
            expect(load({ ...unset, [key]: value }), key).toEqual(load(unset));
        }
    });
});

// ADR-0029 addendum (2026-11-12): a title without a stored weight draws in echarts' bold title
// default (the body emits no weight). The editor loads that missing weight as the bold it draws, so
// an apply without a change keeps the title as it was instead of thinning it to 'normal'; a stored
// weight loads unchanged.
describe('editorState — a missing title weight loads as the bold title it draws', () => {
    /** The weight a title option draws: its own, else echarts' title default bold. */
    const drawnWeight = (fontWeight: EchartsFontWeight | null): unknown => {
        const merged: Record<string, unknown> = {};
        buildTitleOption(merged, { text: 'Title', titlePos: 'topCenter', dx: 0, dy: 0, fontWeight });
        return (merged.title as { textStyle?: { fontWeight?: unknown } }).textStyle?.fontWeight ?? 'bold';
    };

    it.each([
        ['missing', {}],
        ['null', { titleWeight: null }],
        ['empty', { titleWeight: '' }],
    ])('loads a %s weight as bold', (_case, weight) => {
        expect(loadEditorState({ titleText: 'Title', ...weight }).titleWeight).toBe('bold');
    });

    it.each([
        ['normal', 'normal'],
        ['bold', 'bold'],
        [600, 600],
        ['600', 600],
    ])('loads a stored %s unchanged', (stored, loaded) => {
        expect(loadEditorState({ titleText: 'Title', titleWeight: stored }).titleWeight).toBe(loaded);
    });

    it('saves a weight that draws like the missing one on an apply without a change', () => {
        const data = { chartType: 'line', series_count: 1, oid1: 'demo.0.a', titleText: 'Title' };
        const saved = saveEditorState(loadEditorState(data));

        expect(drawnWeight((saved.titleWeight as EchartsFontWeight | undefined) ?? null)).toBe(drawnWeight(null));
    });

    it('starts a fresh editor with the weight a missing key loads', () => {
        expect(DEFAULT_EDITOR_STATE.titleWeight).toBe(loadEditorState({}).titleWeight);
    });
});

// The title offsets and size are number fields: a numeric string loads as its number, as in the
// other number scalars, instead of the default a save would write back.
describe('editorState — a title number stored as a numeric string loads as its number', () => {
    it('loads the offsets and the font size', () => {
        const state = loadEditorState({ titleDx: '12', titleDy: '8', titleFontSize: '24' });

        expect([state.titleDx, state.titleDy, state.titleFontSize]).toEqual([12, 8, 24]);
    });
});

// Spec-Leitplanke 2 (KI-Integration, ADR-0114): the field definition is the one source of a
// default. The configurator reads the raw widget data, so its start state is what a fresh widget —
// palette-dropped (every default stored) or assistant-inserted (nothing stored) — opens as. The
// start state, the load fallbacks and the data-path reset are copies of the field defaults: this
// pins them to the definition.
describe('editorState — the start state reads like the field defaults', () => {
    const defaults = fieldDefaultsOf([{ name: 'echarts', fields: echartsFields() }]);
    const plain = (value: unknown): unknown =>
        JSON.parse(JSON.stringify(value, (k, v: unknown) => (k === 'id' ? undefined : v)));
    const startState = plain(DEFAULT_EDITOR_STATE);

    it('opens a widget without data in the start state', () => {
        expect(plain(loadEditorState({}))).toEqual(startState);
    });

    it('opens a palette-dropped widget in the start state', () => {
        expect(defaults.size).toBeGreaterThan(40);
        expect(plain(loadEditorState(Object.fromEntries(defaults)))).toEqual(startState);
    });

    it.each([...defaults.keys()])('loads the default of %s like the key missing', key => {
        expect(plain(loadEditorState({ [key]: defaults.get(key) }))).toEqual(startState);
    });

    it('resets the data path to the start state', () => {
        const reset = fullDataPathReset() as unknown as Record<string, unknown>;
        const start = DEFAULT_EDITOR_STATE as unknown as Record<string, unknown>;

        expect(Object.keys(reset)).toEqual(expect.arrayContaining(['jsonOid', 'jsonKind']));
        for (const key of Object.keys(reset)) {
            expect(reset[key], key).toEqual(start[key]);
        }
    });
});
