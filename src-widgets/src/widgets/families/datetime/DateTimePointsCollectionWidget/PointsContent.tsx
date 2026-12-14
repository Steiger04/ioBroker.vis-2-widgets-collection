/**
 * The content of the Zeitpunkte: their rows in the sizes of their plan, through the size stages of the family.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/PointsContent
 * @remarks
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand. The rows are
 * read here, above it ({@link module:widgets/families/datetime/DateTimePointsCollectionWidget/pointRows}); the plan counts the entries set up,
 * never what they show. Settings, list and widths stay the same objects over the beats.
 */
import { useContext, useMemo, type ReactElement } from 'react';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';

import { CollectionContext } from '@/core/state/CollectionContext';
import { useListOutageNote } from '@/widgets/families/datetime/shared/listOutage';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { listDialogHeight, listPlan, listStage, VALUE_OVER_NAME } from '@/widgets/families/datetime/shared/listPlan';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import { pointEntryOf, pointsCountOf, readPointsData } from './pointsFields';
import { useMomentReading } from '@/widgets/families/datetime/shared/now';
import ListPlaceNotes from '@/widgets/families/datetime/shared/ListPlaceNotes';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { TIME_TEXT, timeTexts } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import SizeStages from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimePointsCollectionContextProps } from '@/types';
import { pointOutageLines, staleLists, type StaleLists } from './pointOutage';
import { shownEntries } from './pointOrder';
import { usePointRows } from './pointRows';
import PointsList, { type PointsListProps } from './PointsList';
import { brokenSamples, valueSamples, type SampledEntry } from './pointSamples';
import { FIXED_POINT_WIDTHS, POINT_FONTS, POINTS_LEFT_OUT, POINTS_START, pointsList } from './pointsPlan';
import { widestSublines } from './pointSublineText';

/** Props of {@link PlannedPoints}: those of the rows but their plan, the stage and box they are drawn in, the list. */
interface PlannedPointsProps extends Omit<PointsListProps, 'plan'> {
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly list: ReturnType<typeof pointsList>;
}

/**
 * The rows in the plan of their stage: in the Mini-Dialog everything, in one column.
 *
 * @param props - See {@link PlannedPointsProps}.
 * @param props.stage - The stage they are drawn in; `mini`: the tile.
 * @param props.box - The box.
 * @param props.list - The list the plan rule lays out.
 * @returns The rows.
 */
function PlannedPoints({ stage, box, list, ...rows }: PlannedPointsProps): ReactElement {
    const inDialog = useContext(InMiniDialogContext);
    return (
        <PointsList
            plan={listPlan(inDialog ? 'dialog' : stage, box, list)}
            {...rows}
        />
    );
}

/** Whether two readings name the same lists as too old. */
const sameStale = (a: StaleLists, b: StaleLists): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * The content of the Zeitpunkte.
 *
 * @returns The content (empty before the first measurement).
 */
export default function PointsContent(): ReactElement {
    const { widget, lang, values } = useContext(CollectionContext) as DateTimePointsCollectionContextProps;
    const data = useMemo(() => readPointsData(widget.data), [widget.data]);
    const rows = usePointRows(data, values);
    const stale = useMomentReading(now => staleLists(rows, now, lang), sameStale);
    useTellPanel('eintraege', useListOutageNote(useMemo(() => pointOutageLines(rows, stale), [rows, stale])));
    const count = pointsCountOf(data);
    // Which rows show, in which order: read on every beat, the list draws again only when that changes.
    const shownKey = useMomentReading(now => shownEntries(rows, data.reihenfolge, now).join(' '));
    const shown = useMemo(() => {
        const byEntry = new Map(rows.map(row => [row.entry, row]));
        return shownKey ? shownKey.split(' ').map(entry => byEntry.get(Number(entry))!) : [];
    }, [rows, shownKey]);
    // The settings the widest values follow, each kind once: the widths are measured anew only when they change.
    const sampledKey = [
        ...new Set(
            Array.from({ length: count }, (_entry, index) => {
                const { deutung, aufloesung, nachAblauf, form } = pointEntryOf(data, index + 1);
                return JSON.stringify([deutung, aufloesung, nachAblauf, form === 'tag' ? form : undefined]);
            }),
        ),
    ]
        .sort()
        .join('\n');
    const hours = data.stundenformat;
    // A running Termin names its end: „bis“ stands before the longest date.
    const until = rows.some(row => row.settings.deutung === 'termin');
    // The digits of a value, its widest text by the settings and the longest Unterzeile: measured once per language,
    // font and settings, never with the time.
    const { textWidths, probes } = useTextWidths(
        useMemo(() => {
            const sampled = sampledKey
                ? sampledKey.split('\n').map(line => {
                      const [deutung, aufloesung, nachAblauf, form] = JSON.parse(line) as [
                          SampledEntry['deutung'],
                          SampledEntry['aufloesung'],
                          SampledEntry['nachAblauf'],
                          SampledEntry['form'],
                      ];
                      return { deutung, aufloesung, nachAblauf, form: form ?? undefined };
                  })
                : [];
            return {
                ...timeTexts({ data: {}, lang }, { digits: POINT_FONTS.name, period: POINT_FONTS.name }),
                value: {
                    texts: () => valueSamples(lang, sampled),
                    font: POINT_FONTS.name * VALUE_OVER_NAME.least,
                    sx: TIME_TEXT,
                    fixed: FIXED_POINT_WIDTHS.value,
                },
                // The same on two lines, for a small tile.
                broken: {
                    texts: () => brokenSamples(valueSamples(lang, sampled)),
                    font: POINT_FONTS.name * VALUE_OVER_NAME.least,
                    sx: TIME_TEXT,
                    fixed: FIXED_POINT_WIDTHS.broken,
                },
                subline: {
                    texts: () => widestSublines(lang, hours, until),
                    font: POINT_FONTS.subline,
                    sx: TIME_TEXT,
                    fixed: FIXED_POINT_WIDTHS.subline,
                },
            };
        }, [lang, sampledKey, hours, until]),
    );
    // What every row holds beside name and value, by the settings: never by what the rows show today.
    const progress = rows.some(row => row.progress);
    const subline = data.unterzeileZeigen;
    const symbol = rows.some(row => row.symbol !== undefined);
    const capsule = rows.some(row => row.settings.warning !== undefined);
    const parts = useMemo(() => ({ progress, subline, symbol, capsule }), [progress, subline, symbol, capsule]);
    const list = useMemo(
        () =>
            pointsList({
                count,
                coreOnly: data.ansicht === 'einfach',
                widths: { value: textWidths.value, subline: textWidths.subline, broken: textWidths.broken },
                parts,
            }),
        [count, data.ansicht, textWidths.value, textWidths.subline, textWidths.broken, parts],
    );
    // The parts the Platzhinweis names; the Symbol it does not (decoration).
    const partNames = [
        ['subline', translate('datetime_unterzeile')],
        ['progress', translate('datetime_fortschritt')],
    ] as const;
    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweis.
    const leftOutAt = leftOutPer(POINTS_LEFT_OUT, list, false);
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <>
            <ListPlaceNotes
                topic="platzEintraege"
                list={list}
                reasons={() => leftOutAt(stage, box).reasons()}
                placesText={(gone, all) => translate('datetime_platz_eintraege', String(gone), String(all))}
                partNames={partNames}
            />
            <PlannedPoints
                stage={stage}
                box={box}
                list={list}
                rows={shown}
                count={count}
                lang={lang}
                textWidths={textWidths}
                valueWidth={textWidths.value}
                parts={parts}
                hours={data.stundenformat}
            />
        </>
    );

    return (
        <>
            {probes}
            <SizeStages
                rule={listStage}
                data={list}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={draw}
                // The tile shows the first row that shows, standing.
                renderTile={box => draw('mini', box)}
                // Only while it shows less than is set up, the whole surface opens the rest; no description, the rows
                // are read anyway.
                tap={{
                    opens: (stage, box) => leftOutAt(stage, box).opens,
                    label: translate('datetime_zeitpunkte_oeffnen'),
                }}
                name={undefined}
                typeName={translate('datetime_points_collection_widget')}
                dialogSize={POINTS_START.dialogSize}
                dialogContentHeight={area => listDialogHeight(area, list)}
            />
        </>
    );
}
