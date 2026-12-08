/**
 * The face of the Zeitraum in a stage, drawn by its plan (ADR-0138 Nr. 1, 9, 10; ADR-0122 Nachtrag „the types one
 * operates“): only what the content hands it, in the sizes of the plan's Maßstab.
 *
 * @module DateTimePeriodCollectionWidget/PeriodFace
 * @remarks
 * Voll: the Bezeichnung as the top line with the switch at its end, the Lagezeile, the bar, Von and Bis as fields one
 * taps (side by side or stacked), the Dauer-Pillen — in the arrangement Hoch below each other, in Quer the Lagezeile,
 * the fields and the switch in one row. Einfach shows only: the Bezeichnung, the Lagezeile, Von–Bis as text and the
 * bar, as far as its step goes. The tile: the first part of the Lagezeile, the Bezeichnung above it where it fits.
 * Every line keeps its place while it says nothing; a Stellmeldung whose place a stage has dropped stands in the line
 * the plan names. Writes nothing itself.
 */
import { Box, ButtonBase } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import type { ReactElement } from 'react';

import { stellmeldungErrorColour, type Stellmeldung } from '../lib/datetime/stellmeldung';
import PillRow, { type Pill } from '../lib/widgetFamily/PillRow';
import { pillSizes } from '../lib/widgetFamily/pillSizes';
import { useAccentColors } from '../lib/widgetFamily/accentSurface';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { LageSecond, MinuteBar, type MinuteInput } from './PeriodMinute';
import { PERIOD_DESIGN, type PeriodPlan } from './periodPlan';
import ActiveSwitch from '../lib/datetime/ActiveSwitch';
import { translate } from '../lib/translate';

const D = PERIOD_DESIGN;

/** One of the fields Von and Bis as the face shows it. */
export interface FieldView {
    readonly key: 'von' | 'bis';
    readonly caption: string;
    readonly text: string;
    /** Its value as a screen reader reads it: whole, „nicht gesetzt“, „unlesbar“. */
    readonly said: string;
    /** Its value read after a framing word, as in „von … bis …“: the weekday in the case the word asks for. */
    readonly framedSaid: string;
    /** `neutral`: nicht gesetzt; `error`: the field at fault, in the palette's error outline. */
    readonly tone: 'value' | 'neutral' | 'error';
    /** Opens the Stellfläche from this field, the element the focus returns to; none: the field only shows. */
    readonly onOpen?: (field: HTMLElement) => void;
    /** Its accessible name as a button. */
    readonly name: string;
}

/** What every stage of the face shows. */
export interface PeriodView {
    readonly name: string | undefined;
    readonly first: string;
    /** The first part as a screen reader reads it: dates whole, units long. */
    readonly firstSaid: string;
    readonly firstColour: string | undefined;
    /**
     * What the second part says: the Stellmeldung of its place, else (`usual`) its usual text, which its own part
     * writes from {@link PeriodView.minute}.
     */
    readonly meldung: Stellmeldung | undefined;
    readonly meldungColour: string | undefined;
    readonly fields: readonly FieldView[];
    /** The switch, only with a writable Aktiv. */
    readonly toggle?: {
        readonly on: boolean;
        readonly locked: boolean;
        readonly name: string;
        /** What it says beside its state: Aktiv empty or unreadable. */
        readonly says?: string;
        readonly onToggle: () => void;
    };
    /** What the parts that read the minute are drawn from: the usual second part and the bar. */
    readonly minute: MinuteInput;
    /** The Dauer-Pillen, only while shown and with a writable Bis. */
    readonly pills?: { readonly pills: readonly Pill[]; readonly locked: boolean; readonly label: string };
}

/** A Stellmeldung that is not the usual text: it takes another line where its place is gone. */
const awayMeldung = (view: PeriodView): Stellmeldung | undefined =>
    view.meldung && view.meldung.tone !== 'usual' ? view.meldung : undefined;

/**
 * A line of text in its place, kept while it says nothing.
 *
 * @param props - Component props.
 * @param props.text - What it says.
 * @param props.font - Its size in px.
 * @param props.line - Its line height.
 * @param props.colour - Its colour; none: the inherited.
 * @param props.marker - Its data attribute.
 * @param props.cut - Whether it is cut with an ellipsis where it is long (the Bezeichnung).
 * @param props.grow - Whether it takes the room of its row.
 * @param props.said - What a screen reader reads in its place, laid over the drawn text (as `lib/datetime/DrawnPart`);
 *   none: the text itself.
 * @returns The line.
 */
function Line({
    text,
    font,
    line,
    colour,
    marker,
    cut = false,
    grow = false,
    said,
}: {
    readonly said?: string;
    readonly text: string;
    readonly font: number;
    readonly line: number;
    readonly colour?: string;
    readonly marker: string;
    readonly cut?: boolean;
    readonly grow?: boolean;
}): ReactElement {
    return (
        <Box
            {...{ [marker]: '' }}
            sx={{
                ...(said !== undefined && { position: 'relative' }),
                fontSize: font,
                lineHeight: line,
                minHeight: `${font * line}px`,
                whiteSpace: 'nowrap',
                ...(cut && { overflow: 'hidden', textOverflow: 'ellipsis' }),
                ...(grow && { flex: '1 1 0', minWidth: 0 }),
            }}
            style={{ color: colour }}
        >
            {said === undefined ? (
                text
            ) : (
                <>
                    <Overlay>{said}</Overlay>
                    <span aria-hidden>{text}</span>
                </>
            )}
        </Box>
    );
}

/**
 * What a screen reader reads in place of a drawn text: unseen, as large as its box (which is positioned for it), so
 * who explores by touch finds it there.
 *
 * @param props - Component props.
 * @param props.children - The text.
 * @returns The overlay.
 */
function Overlay({ children }: { readonly children: string }): ReactElement {
    return (
        <Box
            component="span"
            data-said=""
            sx={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0, whiteSpace: 'nowrap' }}
        >
            {children}
        </Box>
    );
}

/**
 * The Lagezeile: the first part, the Hauptanzeige, and — where the stage shows it — the second, the place of the
 * Stellmeldung.
 *
 * @param props - Component props.
 * @param props.view - What the face shows.
 * @param props.plan - The plan of the stage.
 * @returns The line.
 */
function LageLine({ view, plan }: { readonly view: PeriodView; readonly plan: PeriodPlan }): ReactElement {
    return (
        <Box
            data-period-lage
            sx={{ minWidth: 0 }}
        >
            <Line
                text={view.first}
                font={D.lage * plan.lageScale}
                line={D.lageLine}
                colour={view.firstColour}
                marker="data-period-lage-first"
                said={view.firstSaid}
            />
            {plan.shows.second ? (
                view.meldung?.tone === 'usual' ? (
                    <LageSecond input={view.minute}>
                        {(text, said) => (
                            <Line
                                text={text}
                                font={D.second * plan.scale}
                                line={D.secondLine}
                                colour={view.meldungColour}
                                marker="data-period-lage-second"
                                said={said}
                            />
                        )}
                    </LageSecond>
                ) : (
                    <Line
                        text={view.meldung?.text ?? ''}
                        font={D.second * plan.scale}
                        line={D.secondLine}
                        colour={view.meldungColour}
                        marker="data-period-lage-second"
                        said={view.meldung?.text ?? ''}
                    />
                )
            ) : null}
        </Box>
    );
}

/**
 * The fields Von and Bis: buttons that open the Stellfläche where they can be set.
 *
 * @param props - Component props.
 * @param props.view - What the face shows.
 * @param props.plan - The plan of the stage.
 * @param props.columns - Side by side or stacked.
 * @returns The fields.
 */
function Fields({
    view,
    plan,
    columns,
}: {
    readonly view: PeriodView;
    readonly plan: PeriodPlan;
    readonly columns: number;
}): ReactElement {
    const theme = useTheme();
    const { line, label } = useNeutralColors();
    const accentLine = useAccentColors().line;
    const error = stellmeldungErrorColour(theme);
    const s = plan.scale;
    return (
        <Box
            data-period-fields={columns === 2 ? 'beside' : 'stacked'}
            sx={{
                display: 'grid',
                gridTemplateColumns: columns === 2 ? '1fr 1fr' : '1fr',
                gap: `${D.gap * s}px`,
                minWidth: 0,
            }}
        >
            {view.fields.map(field => (
                <Box
                    key={field.key}
                    data-period-field={field.key}
                    {...(field.onOpen && {
                        component: ButtonBase,
                        'aria-label': field.name,
                        onClick: (event: { currentTarget: HTMLElement }) => field.onOpen?.(event.currentTarget),
                    })}
                    sx={{
                        display: 'block',
                        textAlign: 'left',
                        width: '100%',
                        boxSizing: 'border-box',
                        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: accentLine, outlineOffset: 2 },
                        padding: `${D.fieldPad * s}px`,
                        borderRadius: 1,
                        border: '1px solid',
                        borderStyle: 'solid',
                        minWidth: 0,
                    }}
                    style={{ borderColor: field.tone === 'error' ? error : line }}
                >
                    <Box
                        component="span"
                        sx={{ display: 'block', fontSize: D.caption * s, lineHeight: D.captionLine }}
                        style={{ color: label }}
                    >
                        {field.caption}
                    </Box>
                    <Box
                        component="span"
                        sx={{
                            position: 'relative',
                            display: 'block',
                            fontSize: D.value * s,
                            lineHeight: D.valueLine,
                            minHeight: `${D.value * s * D.valueLine}px`,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                        style={{ color: field.tone === 'neutral' ? label : undefined }}
                    >
                        <Overlay>{field.said}</Overlay>
                        <span aria-hidden>{field.text}</span>
                    </Box>
                </Box>
            ))}
        </Box>
    );
}

/** Props of {@link PeriodFace}. */
interface PeriodFaceProps {
    readonly view: PeriodView;
    readonly plan: PeriodPlan;
}

/**
 * The face of Voll or Einfach.
 *
 * @param props - Component props, see {@link PeriodFaceProps}.
 * @param props.view - What it shows.
 * @param props.plan - The plan of the stage.
 * @returns The face.
 */
export default function PeriodFace({ view, plan }: PeriodFaceProps): ReactElement {
    const { label } = useNeutralColors();
    const s = plan.scale;
    const gap = `${D.gap * s}px`;
    const away = awayMeldung(view);
    const { shows } = plan;
    const toggle = shows.switch && view.toggle ? <ActiveSwitch {...view.toggle} /> : null;
    const nameText = plan.meldungAt === 'name' && away ? away.text : (view.name ?? '');
    const nameColour = plan.meldungAt === 'name' && away ? view.meldungColour : label;
    const nameLine = shows.name ? (
        <Line
            text={nameText}
            font={D.name * s}
            line={D.nameLine}
            colour={nameColour}
            marker="data-period-name"
            cut
            grow
        />
    ) : null;
    const bar = shows.bar ? (
        <MinuteBar
            input={view.minute}
            scale={s}
        />
    ) : null;
    const pills =
        shows.pills && view.pills ? (
            <PillRow
                pills={view.pills.pills}
                label={view.pills.label}
                sizes={pillSizes(s)}
                locked={view.pills.locked}
            />
        ) : null;
    if (!shows.fields) {
        const [von, bis] = view.fields;
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>
                {nameLine}
                <LageLine
                    view={view}
                    plan={plan}
                />
                {shows.span ? (
                    <Line
                        text={plan.meldungAt === 'span' && away ? away.text : `${von.text} – ${bis.text}`}
                        said={
                            plan.meldungAt === 'span' && away
                                ? away.text
                                : translate('datetime_vorlesen_spanne', von.framedSaid, bis.framedSaid)
                        }
                        font={D.value * s}
                        line={D.valueLine}
                        colour={plan.meldungAt === 'span' && away ? view.meldungColour : undefined}
                        marker="data-period-span"
                    />
                ) : null}
                {bar}
            </Box>
        );
    }
    if (plan.arrangement === 'quer') {
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>
                {nameLine}
                <Box sx={{ display: 'flex', alignItems: 'center', gap, minWidth: 0 }}>
                    <LageLine
                        view={view}
                        plan={plan}
                    />
                    <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
                        <Fields
                            view={view}
                            plan={plan}
                            columns={2}
                        />
                    </Box>
                    {toggle}
                </Box>
                {bar}
                {pills}
            </Box>
        );
    }
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap, minWidth: 0 }}>
            {nameLine || toggle ? (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap }}>
                    {nameLine}
                    {toggle}
                </Box>
            ) : null}
            <LageLine
                view={view}
                plan={plan}
            />
            {bar}
            <Fields
                view={view}
                plan={plan}
                columns={plan.fieldsBeside ? 2 : 1}
            />
            {pills}
        </Box>
    );
}

/**
 * The tile: the first part of the Lagezeile, the Bezeichnung above it where it fits; a Stellmeldung takes the
 * Lagezeile's place (spec „Wenn etwas fehlt“). No dot.
 *
 * @param props - Component props.
 * @param props.view - What the face shows.
 * @param props.plan - The tile's plan.
 * @returns The tile.
 */
export function PeriodTile({ view, plan }: { readonly view: PeriodView; readonly plan: PeriodPlan }): ReactElement {
    const { label } = useNeutralColors();
    const away = awayMeldung(view);
    const named = plan.shows.name;
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', minWidth: 0 }}>
            {named ? (
                <Line
                    text={view.name ?? ''}
                    font={D.name}
                    line={D.nameLine}
                    colour={label}
                    marker="data-period-name"
                    cut
                />
            ) : null}
            <Box
                data-period-tile-lage=""
                sx={{ fontSize: D.second, lineHeight: D.secondLine, overflowWrap: 'anywhere' }}
                style={{ color: away ? view.meldungColour : view.firstColour }}
            >
                {away ? away.text : view.first}
            </Box>
        </Box>
    );
}
