/**
 * The content of the Zeitpunkte: their rows in the sizes of their plan, through the size stages of the family.
 *
 * @module DateTimePointsCollectionWidget/PointsContent
 * @remarks
 * The size-stage module (`lib/widgetFamily/SizeStages`) measures the box and keeps the Inhaltsabstand. The rows are
 * read here, above it ({@link module:DateTimePointsCollectionWidget/pointRows}); the plan counts the entries set up,
 * never what they show. Settings, list and widths stay the same objects over the beats.
 */
import { useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useListOutageNote } from '../lib/datetime/listOutage';
import { listPlan, listStage, VALUE_OVER_NAME } from '../lib/datetime/listPlan';
import { useTellPanel } from '../lib/datetime/panelReport';
import { pointEntryOf, pointsCountOf, readPointsData } from '../lib/datetime/pointsFields';
import { useMomentReading } from '../lib/datetime/now';
import { useTextWidths } from '../lib/datetime/textWidths';
import { TIME_TEXT, timeTexts } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateTimePointsCollectionContextProps } from '../types';
import { pointOutageLines } from './pointOutage';
import { shownEntries } from './pointOrder';
import { usePointRows } from './pointRows';
import PointsList from './PointsList';
import { valueSamples, type SampledEntry } from './pointSamples';
import { FIXED_POINT_WIDTHS, POINT_FONTS, POINTS_START, pointsList } from './pointsPlan';
import { widestSublines } from './pointSublineText';

/**
 * The content of the Zeitpunkte.
 *
 * @returns The content (empty before the first measurement).
 */
export default function PointsContent(): ReactElement {
    const { widget, lang, values } = useContext(CollectionContext) as DateTimePointsCollectionContextProps;
    const data = useMemo(() => readPointsData(widget.data), [widget.data]);
    const rows = usePointRows(data, values);
    useTellPanel('eintraege', useListOutageNote(useMemo(() => pointOutageLines(rows), [rows])));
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
                subline: {
                    texts: () => widestSublines(lang, hours),
                    font: POINT_FONTS.subline,
                    sx: TIME_TEXT,
                    fixed: FIXED_POINT_WIDTHS.subline,
                },
            };
        }, [lang, sampledKey, hours]),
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
                widths: { value: textWidths.value, subline: textWidths.subline },
                parts,
            }),
        [count, data.ansicht, textWidths.value, textWidths.subline, parts],
    );
    const draw = (box: MeasuredBox, plan = listPlan('voll', box, list)): ReactElement => (
        <PointsList
            plan={plan}
            rows={shown}
            count={count}
            lang={lang}
            textWidths={textWidths}
            valueWidth={textWidths.value}
            parts={parts}
            hours={data.stundenformat}
        />
    );

    return (
        <>
            {probes}
            <SizeStages
                rule={listStage}
                data={list}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => draw(box, listPlan(stage, box, list))}
                // The tile shows the first row.
                renderTile={box => draw(box, { ...listPlan('einfach', box, list), places: 1 })}
                // There is no Mini-Dialog yet: it leaves out nothing it could open.
                tap={{ opens: () => false, label: translate('datetime_zeitpunkte_oeffnen') }}
                name={undefined}
                typeName={translate('datetime_points_collection_widget')}
                dialogSize={POINTS_START.dialogSize}
            />
        </>
    );
}
