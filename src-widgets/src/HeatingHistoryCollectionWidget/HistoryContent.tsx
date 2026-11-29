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
 *   `historyOption`; the type registers its own chart types (line, bar).
 * - **Legend**: per bound series its name and its value under the axis pointer — set by the mouse or
 *   a tap, lifted by a tap outside the chart — else its newest value; a series without an
 *   Aufzeichnung reads „…: keine Aufzeichnung“.
 * - **Notices** in the chart's place: without an Aufzeichnung for Ist „Aufzeichnung für Ist
 *   einschalten“, after a failed or timed-out fetch „Verlauf nicht erreichbar“ (a new try with the
 *   next fetch).
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule holds Voll for every box for now, its parts at the sizes of
 * `historyVollSizes`. Nothing is written by reading, fetching or rendering.
 */
import DateRangeOutlined from '@mui/icons-material/DateRangeOutlined';
import ShowChartOutlined from '@mui/icons-material/ShowChartOutlined';
import TodayOutlined from '@mui/icons-material/TodayOutlined';
import { Box, Typography, useTheme, type SxProps, type Theme } from '@mui/material';
import { BarChart, LineChart } from 'echarts/charts';
import { use } from 'echarts/core';
import { useContext, useMemo, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys, meaningKeys } from '../lib/heating/meaningCatalog';
import { segmentWidth } from '../lib/heating/partSizes';
import { formatReading, NO_VALUE, type ReadingKind } from '../lib/heating/readingFormat';
import Segment, { type SegmentPart, type SegmentSymbol } from '../lib/heating/Segment';
import SizeStages from '../lib/heating/SizeStages';
import { valveKeys, valveNumbersOf } from '../lib/heating/valveListShape';
import { boundIdOf, readZone } from '../lib/heating/zoneReading';
import EChart from '../lib/history/EChart';
import { translate } from '../lib/translate';
import { historyColors, historyOption, type HistoryColors } from './historyOption';
import {
    latestValue,
    valueAt,
    withLiveEnd,
    type HistoryPoint,
    type HistoryRange,
    type LiveValue,
    type SeriesShape,
} from './historySeries';
import { HISTORY_FULL_SIZE, historyStage, historyVollSizes, type HistoryVollSizes } from './historyStages';
import { useRecordedHistory, type HistoryIds, type ReadyHistory, type RecordedSeries } from './useRecordedHistory';
import type { HeatingHistoryCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

// echarts' `use` registers the Verlauf's chart types on the global core (the hull brings the rest);
// not React's use() hook.
// eslint-disable-next-line react-hooks/rules-of-hooks
use([LineChart, BarChart]);

/** The translation key of the type name. */
export const HISTORY_TYPE_NAME = 'heating_history_collection_widget';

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
function Swatch({ entry, colors }: { entry: LegendEntry; colors: HistoryColors }): ReactElement {
    const line = { width: 16, height: 0, borderTop: 2 };
    const sx: SxProps<Theme> =
        entry.key === 'ventil'
            ? { width: 10, height: 10, borderRadius: '2px', bgcolor: colors.ventil }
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
    sizes: HistoryVollSizes;
}): ReactElement {
    return (
        <Box
            data-heating-region="legend"
            sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, fontSize: sizes.legendFont }}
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
                        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, whiteSpace: 'nowrap' }}
                    >
                        <Swatch
                            entry={entry}
                            colors={colors}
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
function ChartNotice({ text, colors }: { text: string; colors: HistoryColors }): ReactElement {
    return (
        <Box
            data-heating-history-notice=""
            sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
            <Typography sx={{ color: colors.label, textAlign: 'center' }}>{text}</Typography>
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
    readonly sizes: HistoryVollSizes;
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
            historyOption({
                win: ready.win,
                range: ready.range,
                series: {
                    ...(series.ist ? { ist: series.ist } : {}),
                    ...(series.soll ? { soll: series.soll } : {}),
                    ...(series.ventil ? { ventil: series.ventil } : {}),
                },
                colors,
                lang,
            }),
        [ready, series, colors, lang],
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

/**
 * The content of the Verlauf.
 *
 * @returns The content (empty before the first measurement).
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
    const sizes = historyVollSizes();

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
    const sollId = boundIdOf(data, meaningKeys('soll').field);
    const ids: HistoryIds = {
        ist: boundIdOf(data, meaningKeys('ist').field) ?? '',
        ...(sollId === undefined ? {} : { soll: sollId }),
        ventile: valveNumbersOf(data).flatMap(m => boundIdOf(data, valveKeys(m).field) ?? []),
    };
    const history = useRecordedHistory(socket, ids, range);

    const widgetColor = (style as { color?: unknown } | undefined)?.color;
    const ownColor = typeof widgetColor === 'string' && widgetColor.trim() ? widgetColor : undefined;
    const colors = useMemo(() => historyColors(theme, ownColor), [theme, ownColor]);

    const istNow =
        ist.number === undefined
            ? undefined
            : translate('heating_verlauf_ist_jetzt', formatReading(ist.number, 'temperature', lang, ist.unit));
    const secondLine = [typeof subLine === 'string' ? subLine : '', istNow ?? ''].filter(Boolean).join(' · ');

    const segmentParts: SegmentPart[] = RANGES.map(part => ({
        key: part.key,
        label: translate(part.label),
        symbol: part.symbol,
        active: range === part.key,
        onClick: () => setRange(part.key),
    }));

    let body: ReactElement | null = null;
    if (history.status === 'unreachable') {
        body = (
            <ChartNotice
                text={translate('heating_verlauf_nicht_erreichbar')}
                colors={colors}
            />
        );
    } else if (history.status === 'ready' && !history.ist) {
        body = (
            <ChartNotice
                text={translate('heating_verlauf_ist_aufzeichnung')}
                colors={colors}
            />
        );
    } else if (history.status === 'ready') {
        // A new range starts without a pointer.
        body = (
            <RecordedChart
                key={history.range}
                ready={history}
                now={now}
                istValue={ist.kind === 'reported' ? ist.number : undefined}
                istTs={ist.kind === 'reported' ? ist.ts : undefined}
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
    }

    const stage = (
        <Box
            data-heating-stage-content=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.gapUnits,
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
                        name={name ?? typeName}
                        secondLine={secondLine || undefined}
                        chips={[]}
                        sizes={sizes.head}
                        symbol={<ShowChartOutlined sx={{ fontSize: sizes.head.icon }} />}
                    />
                </Box>
                <Box
                    sx={{
                        flex: 'none',
                        width: segmentWidth(sizes.segment, RANGES.length, parseFloat(theme.spacing(1))),
                    }}
                >
                    <Segment
                        parts={segmentParts}
                        label={translate('heating_verlauf_bereich')}
                        sizes={sizes.segment}
                    />
                </Box>
            </Box>
            {body}
        </Box>
    );

    return (
        <SizeStages
            rule={historyStage}
            data={null}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={() => stage}
            renderTile={() => ({ main: name ?? typeName })}
            name={name}
            typeName={typeName}
            status={{ tone: 'neutral' }}
            fullSize={HISTORY_FULL_SIZE}
        />
    );
}
