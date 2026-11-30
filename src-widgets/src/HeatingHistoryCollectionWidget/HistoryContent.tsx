/**
 * The content of the Verlauf: its Kartenkopf with the range segment, the legend and the chart of a
 * Heizzone's Ist, Soll and valves from the Aufzeichnung (stage-3 spec „Verlauf (Typ)“, ADR-0118,
 * ADR-0123 and ADR-0124 Nachträge 2026-11-29).
 *
 * @module HeatingHistoryCollectionWidget/HistoryContent
 * @remarks
 * - **Kartenkopf** (`lib/heating/Kartenkopf`): the Bezeichnung, else the translated type name; the
 *   second line the Unterzeile and „Ist jetzt x °C“ once Ist has reported. Beside it the segment
 *   Heute / 7 Tage (`lib/heating/Segment`), a view state that starts at Heute and is never stored.
 * - **Fetch** (`useRecordedHistory`): each series at the instance its object records with; the end
 *   of each series follows the host's subscribed values live (`withLiveEnd`) without a new fetch.
 * - **Chart** through the shared `EChart` hull (`lib/history/EChart`, SVG) with the option of
 *   `historyChartOption`; the type registers its own chart types (line, custom for the valve bars).
 * - **Legend**: per bound series its name and its value under the axis pointer — set by the mouse or
 *   a tap, lifted by a tap outside the chart — else its newest value; a series without an
 *   Aufzeichnung reads „…: keine Aufzeichnung“.
 * - **Notices** in the chart's place: without an Aufzeichnung for Ist „Aufzeichnung für Ist
 *   einschalten“, after a failed or timed-out fetch „Verlauf nicht erreichbar“ (a new try with the
 *   next fetch).
 *
 * - **Stages** (`historyStages`, the type's plan — the one size source): Voll as above; Einfach the
 *   Kartenkopf's name with „Ist jetzt“ and the reported Ist beside it, below today's small curve of
 *   Ist (`todayCurveOption`, the same hull, reduced) from the same fetch; the tile the Ist with the
 *   footer line „Ist jetzt“ (`lib/heating/countTile`). A tap on Einfach — as on the tile — opens the
 *   Mini-Dialog with the size-stage module again, which draws Voll there from the same fetch; inside
 *   the dialog Einfach opens nothing (ADR-0122 Nr. 7). Closing that dialog returns the range to Heute,
 *   so the widget fetches today again.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug. Nothing is written by reading, fetching or rendering.
 */
import DateRangeOutlined from '@mui/icons-material/DateRangeOutlined';
import ShowChartOutlined from '@mui/icons-material/ShowChartOutlined';
import TodayOutlined from '@mui/icons-material/TodayOutlined';
import { Box, Typography, useTheme, type SxProps, type Theme } from '@mui/material';
import { CustomChart, LineChart } from 'echarts/charts';
import { use } from 'echarts/core';
import { useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import { countTileContent } from '../lib/heating/CountTileContent';
import EntrySurface from '../lib/heating/EntrySurface';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import MiniDialog, { InMiniDialogContext } from '../lib/heating/MiniDialog';
import { formatReading, NO_VALUE, type ReadingKind } from '../lib/heating/readingFormat';
import Segment, { type SegmentPart, type SegmentSymbol } from '../lib/heating/Segment';
import SizeStages, { contentInsetPx, themeMeasures, type SizeStagesProps } from '../lib/heating/SizeStages';
import type { DrawnStage, MeasuredBox } from '../lib/heating/stageRule';
import { readZone } from '../lib/heating/zoneReading';
import EChart from '../lib/history/EChart';
import { translate } from '../lib/translate';
import { historyColors, historyChartOption, todayCurveOption, type HistoryColors } from './historyChartOption';
import {
    latestValue,
    valueAt,
    withLiveEnd,
    type HistoryPoint,
    type HistoryRange,
    type LiveValue,
    type SeriesShape,
} from './historySeries';
import {
    HISTORY_START,
    historyPlan,
    historyStage,
    NOW_VALUE_LINE,
    type HistoryShapeInput,
    type HistorySizes,
} from './historyStages';
import { useRecordedHistory, type HistoryIds, type ReadyHistory, type RecordedSeries } from './useRecordedHistory';
import type { HeatingHistoryCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

// echarts' `use` registers the Verlauf's chart types on the global core (the hull brings the rest);
// not React's use() hook.
// eslint-disable-next-line react-hooks/rules-of-hooks
use([LineChart, CustomChart]);

/** The translation key of the type name. */
export const HISTORY_TYPE_NAME = 'heating_history_collection_widget';

/** The label of the reported Ist in Einfach and in the tile's footer line. */
export const ACTUAL_NOW = 'heating_verlauf_jetzt';

/** The range segment's parts with their symbols. */
const RANGES: readonly { key: HistoryRange; label: string; symbol: SegmentSymbol }[] = [
    {
        key: 'heute',
        label: 'heating_verlauf_heute',
        symbol: { name: 'today', draw: size => <TodayOutlined sx={{ fontSize: size }} /> },
    },
    {
        key: 'woche',
        label: 'heating_verlauf_woche',
        symbol: { name: 'week', draw: size => <DateRangeOutlined sx={{ fontSize: size }} /> },
    },
];

/** One entry of the legend: a bound series. */
interface LegendEntry {
    readonly key: 'ist' | 'soll' | 'ventil';
    readonly name: string;
    /** Its points; `null` without an Aufzeichnung. */
    readonly points: readonly HistoryPoint[] | null;
    readonly shape: SeriesShape;
    readonly kind: ReadingKind;
    readonly unit?: string;
}

/** The swatch of a series in the legend: its line, its dashed step or its bar. */
function Swatch({
    entry,
    colors,
    sizes,
}: {
    entry: LegendEntry;
    colors: HistoryColors;
    sizes: HistorySizes;
}): ReactElement {
    const line = { width: sizes.design.legendSwatch, height: 0, borderTop: 2 };
    const bar = sizes.design.legendBar;
    const sx: SxProps<Theme> =
        entry.key === 'ventil'
            ? { width: bar, height: bar, borderRadius: '2px', bgcolor: colors.ventil }
            : entry.key === 'soll'
              ? { ...line, borderTopStyle: 'dashed', borderColor: colors.soll }
              : { ...line, borderTopStyle: 'solid', borderColor: colors.ist };
    return (
        <Box
            component="span"
            aria-hidden
            sx={[{ display: 'inline-block', flex: 'none' }, sx] as SxProps<Theme>}
        />
    );
}

/** The legend: each bound series with its value under the pointer, else its newest. */
function Legend({
    entries,
    pointer,
    step,
    colors,
    lang,
    sizes,
}: {
    entries: readonly LegendEntry[];
    pointer: number | undefined;
    step: number;
    colors: HistoryColors;
    lang: string;
    sizes: HistorySizes;
}): ReactElement {
    return (
        <Box
            data-heating-region="legend"
            sx={{
                display: 'flex',
                flexWrap: 'wrap',
                columnGap: sizes.design.legendColumnGapUnits,
                rowGap: 0.5,
                fontSize: sizes.legendFont,
            }}
        >
            {entries.map(entry => {
                const { points } = entry;
                if (!points) {
                    return (
                        <Typography
                            key={entry.key}
                            data-heating-history-legend={entry.key}
                            component="span"
                            sx={{ fontSize: 'inherit', color: colors.label }}
                        >
                            {translate('heating_verlauf_keine_aufzeichnung', entry.name)}
                        </Typography>
                    );
                }
                const value = pointer === undefined ? latestValue(points) : valueAt(points, pointer, step, entry.shape);
                return (
                    <Box
                        key={entry.key}
                        data-heating-history-legend={entry.key}
                        component="span"
                        sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: sizes.design.legendGapUnits,
                            whiteSpace: 'nowrap',
                        }}
                    >
                        <Swatch
                            entry={entry}
                            colors={colors}
                            sizes={sizes}
                        />
                        <Box
                            component="span"
                            sx={{ color: colors.label }}
                        >
                            {entry.name}
                        </Box>
                        <Box
                            component="span"
                            data-heating-history-value=""
                            sx={{ color: colors.ist, fontWeight: 500 }}
                        >
                            {value === undefined ? NO_VALUE : formatReading(value, entry.kind, lang, entry.unit)}
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
}

/** A notice in the chart's place. */
function ChartNotice({ text, colors, font }: { text: string; colors: HistoryColors; font?: number }): ReactElement {
    return (
        <Box
            data-heating-history-notice=""
            sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
            <Typography sx={{ color: colors.label, textAlign: 'center', ...(font ? { fontSize: font } : {}) }}>
                {text}
            </Typography>
        </Box>
    );
}

/** Props of {@link RecordedChart}: the landed fetch and the live ends as plain values. */
interface RecordedChartProps {
    readonly ready: ReadyHistory;
    readonly now: number;
    readonly istValue?: number;
    readonly istTs?: number;
    readonly istUnit?: string;
    readonly sollValue?: number;
    readonly sollTs?: number;
    readonly sollUnit?: string;
    readonly valveMean?: number;
    readonly colors: HistoryColors;
    readonly lang: string;
    readonly sizes: HistorySizes;
}

/** A reported value as the live end takes it. */
const reportedAt = (value: number | undefined, ts: number | undefined): LiveValue | undefined =>
    value === undefined ? undefined : { value, ts: ts ?? 0 };

/**
 * The legend and the chart of a landed fetch, their series with their live ends. It keeps the axis
 * pointer, so a pointer move redraws the legend and hands the chart the same option.
 *
 * @param props - See {@link RecordedChartProps}.
 * @returns Legend and chart.
 */
function RecordedChart(props: RecordedChartProps): ReactElement {
    const { ready, now, istValue, istTs, istUnit, sollValue, sollTs, sollUnit, valveMean, colors, lang, sizes } = props;
    const [pointer, setPointer] = useState<number | undefined>(undefined);
    const series = useMemo(() => {
        const live = (
            points: RecordedSeries | undefined,
            value: LiveValue | undefined,
            shape: SeriesShape,
        ): RecordedSeries | undefined => (points ? withLiveEnd(points, value, now, ready.win, shape) : points);
        return {
            ist: live(ready.ist, reportedAt(istValue, istTs), 'linie'),
            soll: live(ready.soll, reportedAt(sollValue, sollTs), 'linie'),
            ventil: live(ready.ventil, reportedAt(valveMean, now), 'balken'),
        };
    }, [ready, istValue, istTs, sollValue, sollTs, valveMean, now]);
    const option = useMemo(
        () =>
            historyChartOption({
                win: ready.win,
                range: ready.range,
                series: {
                    ...(series.ist ? { ist: series.ist } : {}),
                    ...(series.soll ? { soll: series.soll } : {}),
                    ...(series.ventil ? { ventil: series.ventil } : {}),
                },
                colors,
                lang,
                axisFont: sizes.axisFont,
            }),
        [ready, series, colors, lang, sizes.axisFont],
    );

    const legend: LegendEntry[] = [
        {
            key: 'ist',
            name: translate('heating_verlauf_legende_ist'),
            points: series.ist ?? null,
            shape: 'linie',
            kind: 'temperature',
            unit: istUnit,
        },
        ...(series.soll === undefined
            ? []
            : [
                  {
                      key: 'soll' as const,
                      name: translate('heating_verlauf_legende_soll'),
                      points: series.soll,
                      shape: 'stufe' as const,
                      kind: 'temperature' as const,
                      unit: sollUnit,
                  },
              ]),
        ...(series.ventil === undefined
            ? []
            : [
                  {
                      key: 'ventil' as const,
                      name: translate('heating_verlauf_legende_ventil'),
                      points: series.ventil,
                      shape: 'balken' as const,
                      kind: 'percent' as const,
                  },
              ]),
    ];

    return (
        <>
            <Legend
                entries={legend}
                pointer={pointer}
                step={ready.win.step}
                colors={colors}
                lang={lang}
                sizes={sizes}
            />
            <Box
                data-heating-region="chart"
                sx={{ flex: 1, minHeight: 0, minWidth: 0 }}
            >
                <EChart
                    option={option}
                    renderer="svg"
                    onAxisPointer={setPointer}
                />
            </Box>
        </>
    );
}

/** Props of {@link TodayCurve}. */
interface TodayCurveProps {
    readonly ready: ReadyHistory;
    readonly now: number;
    readonly istValue?: number;
    readonly istTs?: number;
    readonly colors: HistoryColors;
}

/**
 * Today's small curve of Ist from the landed fetch, its end live (Einfach).
 *
 * @param props - See {@link TodayCurveProps}.
 * @param props.ready - The landed fetch.
 * @param props.now - Now, ms.
 * @param props.istValue - The reported Ist, the curve's live end.
 * @param props.istTs - When Ist was reported.
 * @param props.colors - The colours of the colour rule.
 * @returns The curve.
 */
function TodayCurve({ ready, now, istValue, istTs, colors }: TodayCurveProps): ReactElement {
    const option = useMemo(() => {
        const ist = ready.ist ? withLiveEnd(ready.ist, reportedAt(istValue, istTs), now, ready.win, 'linie') : [];
        return todayCurveOption({ points: ist, now, colors });
    }, [ready, istValue, istTs, now, colors]);
    return (
        <Box
            data-heating-region="curve"
            sx={{ flex: 1, minHeight: 0, minWidth: 0 }}
        >
            <EChart
                option={option}
                renderer="svg"
            />
        </Box>
    );
}

/** What both stages draw beyond their sizes. */
interface StageContent {
    readonly name: string;
    readonly secondLine: string | undefined;
    readonly istText: string;
    readonly segmentParts: SegmentPart[];
    readonly colors: HistoryColors;
    /** The chart (Voll) and the curve (Einfach) or the notice in their place. */
    readonly body: (stage: DrawnStage, sizes: HistorySizes) => ReactElement | null;
}

/**
 * Voll: the head row with Kartenkopf and range segment, the legend and the chart.
 *
 * @param props - Component props.
 * @param props.content - What it draws.
 * @param props.sizes - The plan's sizes.
 * @returns The stage.
 */
function VollStage({ content, sizes }: { content: StageContent; sizes: HistorySizes }): ReactElement {
    return (
        <Box
            data-heating-stage-content=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.design.gapUnits,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: sizes.head.rowGapUnits, minWidth: 0 }}>
                <Box
                    data-heating-region="head"
                    sx={{ flex: 1, minWidth: 0 }}
                >
                    <Kartenkopf
                        form="zeile"
                        name={content.name}
                        secondLine={content.secondLine}
                        chips={[]}
                        sizes={sizes.head}
                        symbol={<ShowChartOutlined sx={{ fontSize: sizes.head.icon }} />}
                    />
                </Box>
                <Box sx={{ flex: 'none', width: sizes.segmentWidth }}>
                    <Segment
                        parts={content.segmentParts}
                        label={translate('heating_verlauf_bereich')}
                        sizes={sizes.segment}
                    />
                </Box>
            </Box>
            {content.body('voll', sizes)}
        </Box>
    );
}

/** Props of {@link EinfachStage}. */
interface EinfachStageProps {
    readonly content: StageContent;
    readonly sizes: HistorySizes;
    /** Whether the Mini-Dialog opened from Einfach is open. */
    readonly open: boolean;
    /** Opens it; the opener is where the focus returns. */
    readonly onOpen: (opener: HTMLElement) => void;
}

/**
 * Einfach: the Kartenkopf's name with „Ist jetzt“ and the reported Ist beside it, today's curve
 * below. In the widget the whole stage is one tap surface that opens the Mini-Dialog; inside the
 * dialog it opens nothing (ADR-0122 Nr. 7).
 *
 * @param props - See {@link EinfachStageProps}.
 * @param props.content - What it draws.
 * @param props.sizes - The plan's sizes.
 * @param props.open - Whether its Mini-Dialog is open.
 * @param props.onOpen - Opens it.
 * @returns The stage.
 */
function EinfachStage({ content, sizes, open, onOpen }: EinfachStageProps): ReactElement {
    const inDialog = useContext(InMiniDialogContext);
    const { design: d } = sizes;
    const frame: SxProps<Theme> = {
        display: 'flex',
        flexDirection: 'column',
        gap: d.gapUnits,
        width: '100%',
        height: '100%',
        minWidth: 0,
        minHeight: 0,
        borderRadius: 1,
    };
    const parts = (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: sizes.head.rowGapUnits, minWidth: 0 }}>
                <Box
                    data-heating-region="head"
                    sx={{ flex: 1, minWidth: 0 }}
                >
                    <Kartenkopf
                        form="zeile"
                        name={content.name}
                        chips={[]}
                        sizes={sizes.head}
                    />
                </Box>
                <Box
                    data-heating-history-now=""
                    sx={{
                        display: 'inline-flex',
                        alignItems: 'baseline',
                        gap: d.nowGapUnits,
                        minWidth: 0,
                        whiteSpace: 'nowrap',
                    }}
                >
                    <Box
                        component="span"
                        sx={{
                            fontSize: d.nowLabel,
                            color: content.colors.label,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {translate(ACTUAL_NOW)}
                    </Box>
                    <Box
                        component="span"
                        sx={{
                            flex: 'none',
                            fontSize: d.nowValue,
                            lineHeight: NOW_VALUE_LINE,
                            color: content.colors.ist,
                        }}
                    >
                        {content.istText}
                    </Box>
                </Box>
            </Box>
            {content.body('einfach', sizes)}
        </>
    );
    return inDialog ? (
        <Box
            data-heating-stage-content=""
            sx={frame}
        >
            {parts}
        </Box>
    ) : (
        <EntrySurface
            data-heating-stage-content=""
            name={content.name}
            open={open}
            onOpen={onOpen}
            sx={frame}
        >
            {parts}
        </EntrySurface>
    );
}

/**
 * The content of the Verlauf.
 *
 * @returns The content (empty before the first measurement), and the Mini-Dialog Einfach opens.
 */
export default function HistoryContent(): ReactElement {
    const {
        widget: { data: rxData, style },
        values,
        lang,
        socket,
    } = useContext(CollectionContext) as HeatingHistoryCollectionContextProps;
    const data = rxData as WidgetData;
    const theme = useTheme();

    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const typeName = translate(HISTORY_TYPE_NAME);

    // The zone as the host reports it: the live end of each series and „Ist jetzt“.
    const zone = readZone(data, values);
    const ist = zone.meaning('ist');
    const soll = zone.meaning('soll');
    const valveMean = zone.valveMean;
    const now = useClock(false);

    const [range, setRange] = useState<HistoryRange>('heute');
    // The series' ids as the reading binds them: Ist, Soll and the bound valves in valve order.
    const ids: HistoryIds = {
        ist: ist.kind === 'unbound' ? '' : ist.id,
        ...(soll.kind === 'unbound' ? {} : { soll: soll.id }),
        ventile: zone.valves.flatMap(({ state }) => (state.kind === 'unbound' ? [] : [state.id])),
    };
    const history = useRecordedHistory(socket, ids, range);

    // The Mini-Dialog Einfach opens: above the stages, so it survives a stage change; closing it
    // returns the focus to Einfach (after the dialog's focus trap has let go) and the range to Heute.
    const [open, setOpen] = useState(false);
    const opener = useRef<HTMLElement | null>(null);
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current && !open) {
            opener.current?.focus();
        }
        wasOpen.current = open;
    }, [open]);

    const widgetColor = (style as { color?: unknown } | undefined)?.color;
    const ownColor = typeof widgetColor === 'string' && widgetColor.trim() ? widgetColor : undefined;
    const colors = useMemo(() => historyColors(theme, ownColor), [theme, ownColor]);

    const istText = ist.number === undefined ? NO_VALUE : formatReading(ist.number, 'temperature', lang, ist.unit);
    const istNow = ist.number === undefined ? undefined : translate('heating_verlauf_ist_jetzt', istText);
    const secondLine = [typeof subLine === 'string' ? subLine : '', istNow ?? ''].filter(Boolean).join(' · ');

    const segmentParts: SegmentPart[] = RANGES.map(part => ({
        key: part.key,
        label: translate(part.label),
        symbol: part.symbol,
        active: range === part.key,
        onClick: () => setRange(part.key),
    }));

    const istReported = ist.kind === 'reported';
    const body = (stage: DrawnStage, sizes: HistorySizes): ReactElement | null => {
        const font = stage === 'einfach' ? sizes.design.nowLabel : undefined;
        if (history.status === 'unreachable') {
            return (
                <ChartNotice
                    text={translate('heating_verlauf_nicht_erreichbar')}
                    colors={colors}
                    font={font}
                />
            );
        }
        if (history.status !== 'ready') {
            return null;
        }
        if (!history.ist) {
            return (
                <ChartNotice
                    text={translate('heating_verlauf_ist_aufzeichnung')}
                    colors={colors}
                    font={font}
                />
            );
        }
        if (stage === 'einfach') {
            return (
                <TodayCurve
                    ready={history}
                    now={now}
                    istValue={istReported ? ist.number : undefined}
                    istTs={istReported ? ist.ts : undefined}
                    colors={colors}
                />
            );
        }
        // A new range starts without a pointer.
        return (
            <RecordedChart
                key={history.range}
                ready={history}
                now={now}
                istValue={istReported ? ist.number : undefined}
                istTs={istReported ? ist.ts : undefined}
                istUnit={ist.unit}
                sollValue={soll.kind === 'reported' ? soll.number : undefined}
                sollTs={soll.kind === 'reported' ? soll.ts : undefined}
                sollUnit={soll.unit}
                valveMean={typeof valveMean === 'number' ? valveMean : undefined}
                colors={colors}
                lang={lang}
                sizes={sizes}
            />
        );
    };
    const content: StageContent = {
        name: name ?? typeName,
        secondLine: secondLine || undefined,
        istText,
        segmentParts,
        colors,
        body,
    };

    // What the plan reads beyond the box: the legend's entries, the tile's text, the theme's measures.
    const shape: HistoryShapeInput = {
        legend: 1 + (ids.soll === undefined ? 0 : 1) + (ids.ventile.length ? 1 : 0),
        tile: { main: istText, line: { text: translate(ACTUAL_NOW) } },
        measures: themeMeasures(theme),
    };
    const renderStage = (stage: DrawnStage, box: MeasuredBox): ReactElement => {
        const { sizes } = historyPlan(stage, box, shape);
        return stage === 'voll' ? (
            <VollStage
                content={content}
                sizes={sizes}
            />
        ) : (
            <EinfachStage
                content={content}
                sizes={sizes}
                open={open}
                onOpen={element => {
                    opener.current = element;
                    setOpen(true);
                }}
            />
        );
    };

    const stages: SizeStagesProps<HistoryShapeInput> = {
        rule: historyStage,
        data: shape,
        ansicht: data.ansicht,
        inset: data.inhaltsabstand,
        renderStage,
        renderTile: area => countTileContent(historyPlan('mini', area, shape).tile),
        name,
        typeName,
        status: { tone: 'neutral' },
        dialogSize: HISTORY_START.dialogSize,
        // Einfach and the tile show only today: every close of the dialog returns the range to Heute.
        onDialogClose: () => setRange('heute'),
    };

    return (
        <>
            <SizeStages {...stages} />
            <MiniDialog
                open={open}
                onClose={() => {
                    setOpen(false);
                    setRange('heute');
                }}
                title={typeName}
                label={name ?? typeName}
                size={HISTORY_START.dialogSize}
                inset={contentInsetPx(theme, data.inhaltsabstand)}
            >
                <SizeStages {...stages} />
            </MiniDialog>
        </>
    );
}
