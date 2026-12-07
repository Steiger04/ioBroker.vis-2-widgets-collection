/**
 * The content of the Zeitraum: its Stellwerte read once for every stage, and the face of each stage (ADR-0138).
 *
 * @module DateTimePeriodCollectionWidget/PeriodContent
 * @remarks
 * The writing and the Stellwerte live here, above the size stages, so a stage change or the Mini-Dialog keeps them
 * (spec „Zustände über den Stufen“). The face shows only reported values; the Lage is computed from them and the
 * widget's „now“, which draws again on the shared change of the minute and never between two minutes.
 */
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useNow } from '../lib/datetime/now';
import { artAsStored, readPeriodData } from '../lib/datetime/periodFields';
import { stellmeldungErrorColour, stellmeldungOf, useStellmeldungColour } from '../lib/datetime/stellmeldung';
import { StellwertLiveRegion, useStellwert, useStellwertWriting } from '../lib/datetime/stellwerte';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { DrawnStage, MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateTimePeriodCollectionContextProps } from '../types';
import { isArt, periodLage, type PeriodEnd, type PeriodLage } from './periodLage';
import { fieldsBeside, PERIOD_DESIGN, PERIOD_START, periodStage } from './periodPlan';
import { readPeriodActive, readPeriodEnd, readPeriodWeekdays } from './periodReading';
import { lagezeile, valueText, type PeriodTextSettings } from './periodTexts';

const D = PERIOD_DESIGN;

/** The Lagen that need the Wochentage: while they load, the Lagezeile waits. */
const BY_WEEKDAYS: readonly PeriodLage['kind'][] = ['laeuft', 'geplant', 'keinTag'];

/** One of the fields Von and Bis as the face shows it. */
interface FieldView {
    readonly key: 'von' | 'bis';
    readonly caption: string;
    readonly text: string;
    /** `neutral`: nicht gesetzt; `error`: the field at fault, in the palette's error outline. */
    readonly tone: 'value' | 'neutral' | 'error';
}

/** What every stage of the face shows. */
interface PeriodView {
    readonly name: string | undefined;
    readonly first: string;
    readonly firstColour: string | undefined;
    readonly second: string;
    readonly secondColour: string | undefined;
    readonly fields: readonly FieldView[];
}

/**
 * The text of a field: its value, „Nicht gesetzt“, nothing while it loads, else „–“.
 *
 * @param end - The end.
 * @param zone - The widget's zone.
 * @param settings - What the words are written by.
 * @returns The text.
 */
const fieldText = (end: PeriodEnd, zone: string | undefined, settings: PeriodTextSettings): string => {
    const value = valueText(end, zone, settings);
    if (value !== undefined) {
        return value;
    }
    if (end.kind === 'leer') {
        return translate('datetime_stellmeldung_nicht_gesetzt');
    }
    return end.kind === 'laedt' ? '' : '–';
};

/** Props of {@link PeriodFace}. */
interface PeriodFaceProps {
    readonly view: PeriodView;
    readonly stage: DrawnStage;
    readonly box: MeasuredBox;
}

/**
 * The Lagezeile: the first part, the Hauptanzeige, and the second, the place of the Stellmeldung.
 *
 * @param props - Component props.
 * @param props.view - What the face shows.
 * @returns The line.
 */
function LageLine({ view }: { readonly view: PeriodView }): ReactElement {
    return (
        <Box data-period-lage>
            <Box
                sx={{ fontSize: D.lage, lineHeight: D.lageLine, minHeight: `${D.lage * D.lageLine}px` }}
                style={{ color: view.firstColour }}
            >
                {view.first}
            </Box>
            <Box
                sx={{ fontSize: D.second, lineHeight: D.secondLine, minHeight: `${D.second * D.secondLine}px` }}
                style={{ color: view.secondColour }}
            >
                {view.second}
            </Box>
        </Box>
    );
}

/**
 * The name line: the Bezeichnung, cut short where it is long.
 *
 * @param props - Component props.
 * @param props.name - The Bezeichnung.
 * @returns The line; none without a name.
 */
function NameLine({ name }: { readonly name: string | undefined }): ReactElement | null {
    if (!name) {
        return null;
    }
    return (
        <Box
            data-period-name
            sx={{
                flex: 1,
                minWidth: 64,
                fontSize: D.name,
                lineHeight: D.nameLine,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
            }}
        >
            {name}
        </Box>
    );
}

/**
 * The face of a stage.
 *
 * @param props - Component props.
 * @param props.view - What it shows.
 * @param props.stage - Voll or Einfach.
 * @param props.box - Its box.
 * @returns The face.
 */
function PeriodFace({ view, stage, box }: PeriodFaceProps): ReactElement {
    const theme = useTheme();
    const { line, label } = useNeutralColors();
    const error = stellmeldungErrorColour(theme);
    if (stage === 'einfach') {
        const [von, bis] = view.fields;
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${D.gap}px` }}>
                <NameLine name={view.name} />
                <LageLine view={view} />
                <Box
                    data-period-span
                    sx={{ fontSize: D.value, lineHeight: D.valueLine }}
                >
                    {`${von.text} – ${bis.text}`}
                </Box>
            </Box>
        );
    }
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${D.gap}px` }}>
            {view.name ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: `${D.gap}px` }}>
                    <NameLine name={view.name} />
                </Box>
            ) : null}
            <LageLine view={view} />
            <Box sx={{ height: D.bar }} />
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: fieldsBeside(box) ? '1fr 1fr' : '1fr',
                    gap: `${D.gap}px`,
                }}
            >
                {view.fields.map(field => (
                    <Box
                        key={field.key}
                        data-period-field={field.key}
                        sx={{
                            padding: `${D.fieldPad}px`,
                            borderRadius: 1,
                            border: '1px solid',
                            borderStyle: 'solid',
                            minWidth: 0,
                        }}
                        style={{ borderColor: field.tone === 'error' ? error : line }}
                    >
                        <Box
                            component="span"
                            sx={{ display: 'block', fontSize: D.caption, lineHeight: D.captionLine }}
                            style={{ color: label }}
                        >
                            {field.caption}
                        </Box>
                        <Box
                            component="span"
                            sx={{
                                display: 'block',
                                fontSize: D.value,
                                lineHeight: D.valueLine,
                                minHeight: `${D.value * D.valueLine}px`,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                            style={{ color: field.tone === 'neutral' ? label : undefined }}
                        >
                            {field.text}
                        </Box>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}

/**
 * The content of the Zeitraum.
 *
 * @param props - Component props.
 * @param props.weekStart - The Wochenbeginn, 0 = Sunday.
 * @param props.storedArt - `art` as the project stores it.
 * @returns The content (empty before the first measurement).
 */
export default function PeriodContent({
    weekStart,
    storedArt,
}: {
    readonly weekStart: number;
    readonly storedArt: unknown;
}): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimePeriodCollectionContextProps;
    const data = useMemo(() => readPeriodData(widget.data), [widget.data]);
    const writing = useStellwertWriting();
    const von = useStellwert('von', writing);
    const bis = useStellwert('bis', writing);
    const wochentage = useStellwert('wochentage', writing);
    const aktiv = useStellwert('aktiv', writing);
    const now = useNow('minute');
    const zone = now ? now.zone : undefined;
    const { label } = useNeutralColors();

    const storedAs = artAsStored(storedArt, data.art);
    const art = isArt(storedAs) ? storedAs : undefined;
    const vonEnd = readPeriodEnd(storedAs, von, data.vonForm, zone);
    const bisEnd = readPeriodEnd(storedAs, bis, data.bisForm, zone);
    const weekdays = readPeriodWeekdays(storedAs, wochentage);
    const active = readPeriodActive(aktiv);
    const computed = periodLage(
        { art: art ?? 'kalendertage', von: vonEnd, bis: bisEnd, weekdays: weekdays.days, off: active === false },
        now,
    );
    const lage: PeriodLage = weekdays.loading && BY_WEEKDAYS.includes(computed.kind) ? { kind: 'laedt' } : computed;
    const settings: PeriodTextSettings = { lang, hours: data.stundenformat, weekStart };
    const line = lagezeile(lage, { art, von: vonEnd, bis: bisEnd, weekdays: weekdays.days, now }, settings);
    const meldung = stellmeldungOf({
        notSaved: [von, bis, wochentage, aktiv].some(stellwert => stellwert.notSaved),
        unreadable: line.cause ?? (weekdays.unreadable && translate('datetime_stellmeldung_wochentage_unlesbar')),
        usual: line.second,
    });
    const secondColour = useStellmeldungColour(meldung);
    const faulty = lage.kind === 'ungueltig' ? (lage.cause === 'vonUnlesbar' ? 'von' : 'bis') : undefined;
    const fieldOf = (key: 'von' | 'bis', end: PeriodEnd): FieldView => ({
        key,
        caption: translate(`datetime_stellwert_${key}`),
        text: fieldText(end, zone, settings),
        tone: faulty === key ? 'error' : end.kind === 'leer' ? 'neutral' : 'value',
    });
    const name = typeof data.bezeichnung === 'string' && data.bezeichnung.trim() ? data.bezeichnung : undefined;
    const view: PeriodView = {
        name,
        first: line.first,
        firstColour: line.firstTone === 'neutral' ? label : undefined,
        second: meldung?.text ?? '',
        secondColour,
        fields: [fieldOf('von', vonEnd), fieldOf('bis', bisEnd)],
    };
    const typeName = translate('datetime_period_collection_widget');

    return (
        <>
            <StellwertLiveRegion writing={writing} />
            <SizeStages
                rule={periodStage}
                data={undefined}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => (
                    <PeriodFace
                        view={view}
                        stage={stage}
                        box={box}
                    />
                )}
                renderTile={() => (
                    <Box sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <NameLine name={name} />
                        <Box
                            sx={{ fontSize: D.second, lineHeight: D.secondLine }}
                            style={{ color: view.firstColour }}
                        >
                            {view.first}
                        </Box>
                    </Box>
                )}
                // Voll shows everything; a smaller stage shows less, and the whole surface opens the rest.
                tap={{
                    opens: stage => stage !== 'voll',
                    label: translate('datetime_zeitraum_oeffnen'),
                    controls: ['voll'],
                }}
                name={name}
                typeName={typeName}
                statusText={view.first}
                dialogSize={PERIOD_START.dialogSize}
            />
        </>
    );
}
