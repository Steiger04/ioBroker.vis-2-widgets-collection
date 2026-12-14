/**
 * The face of the Wecker in one stage: what the content hands it, drawn in the sizes of its plan.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/AlarmFace
 * @remarks
 * In the arrangement of its plan (ADR-0136 no. 8): the Bezeichnung as the top content line, the switch at its end; the
 * Tageszeit as Hauptanzeige — as wheels in Voll, as digits elsewhere; the short text of the Wochentage, where no keys
 * say it; the Nächste-Zeile; the Wochentag keys. Upright the Bezeichnung stands at the top and the keys at the bottom,
 * the Tageszeit with its line between them; side by side the Tageszeit stands on the left and the rest on the right.
 * While the Wecker will ring the card is the sky of that moment (`WakeSky`), the keys on the ground beneath it, and
 * every part takes its colours from there (`wakeScene`); a card in a colour of the user's own stays as it is. Each
 * line keeps its place while it says nothing, so nothing moves with a value. The Stellmeldung stands in the line of
 * its place, in the error colour or the Neutralstufe (`widgets/families/datetime/shared/stellmeldung`); where a stage has no
 * Nächste-Zeile it takes the last line the stage shows. Off, the Tageszeit takes the Neutralstufe's label colour, no
 * opacity. A Stellwert that cannot be written has no control; one that is locked for a while keeps it with
 * `aria-disabled`. Writes nothing itself.
 */
import { Box, ThemeProvider, Typography, type Theme } from '@mui/material';
import { useId, useRef, type ReactElement } from 'react';

import useCardElement from '@/core/widget/useCardElement';
import useCardSurface from '@/core/widget/useCardSurface';
import ActiveSwitch from '@/widgets/families/datetime/shared/ActiveSwitch';
import Digits from '@/widgets/families/datetime/shared/Digits';
import { useStellmeldungColour, type Stellmeldung } from '@/widgets/families/datetime/shared/stellmeldung';
import TimeSetter, { DayPeriod, type TimeHold } from '@/widgets/families/datetime/shared/TimeSetter';
import { SET_TIME_TEXT } from '@/widgets/families/datetime/shared/timeAndDate';
import { timeOfDayParts } from '@/widgets/families/datetime/shared/timeOfDay';
import WeekdayKeys from '@/widgets/families/datetime/shared/WeekdayKeys';
import { translate } from '@/core/util/translate';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import WakeSky, { type WakeSun } from './WakeSky';
import { wakeTheme } from './wakeScene';
import { ALARM_DESIGN, type AlarmLine, type AlarmPlan, type AlarmText } from './alarmPlan';
import type { AlarmActive, AlarmDays, AlarmTime } from './alarmState';

/** A minute in ms. */
const MINUTE = 60_000;

/** Props of {@link AlarmFace}. */
export interface AlarmFaceProps {
    readonly plan: AlarmPlan;
    /** The Bezeichnung; none: no top line but for the switch. */
    readonly name: string | undefined;
    /** The translated type name: the group's name without a Bezeichnung. */
    readonly typeName: string;
    readonly lang: string;
    /** The stored `stundenformat`. */
    readonly hours: unknown;
    readonly textWidths: TextWidths<AlarmText>;
    readonly time: AlarmTime;
    /** The whole Uhrzeit as read aloud: the group's description; none while it loads. */
    readonly timeSaid: string | undefined;
    /** Where the first step begins without a readable value. */
    readonly startMinutes: number;
    /** The Minutenschritt. */
    readonly step: number;
    readonly timeHeld: boolean;
    /** The Wecker is off: the Tageszeit in the Neutralstufe. */
    readonly off: boolean;
    readonly days: AlarmDays;
    readonly daysHeld: boolean;
    readonly weekStart: number;
    readonly active: AlarmActive;
    readonly activeHeld: boolean;
    /** What the Nächste-Zeile says. */
    readonly next: Stellmeldung | undefined;
    /** The Nächste-Zeile's usual text as read aloud, written out. */
    readonly nextSaid: string;
    /** What the Nächste-Zeile says where the keys stand in for the short text: both places ranked together. */
    readonly joined: Stellmeldung | undefined;
    /** The sun over the moment it rings next; none: it will not ring. */
    readonly sun: WakeSun | undefined;
    /** What the last line says where the stage has no Nächste-Zeile: the two places ranked together. */
    readonly carried: Stellmeldung | undefined;
    /** The Tageszeit set to a final value by the Uhrzeit-Steller. */
    readonly onSet: (minutes: number) => void;
    /** Where the Uhrzeit-Steller keeps a press or hold, read by the content above the stages. */
    readonly timeHold: TimeHold;
    readonly onDays: (days: number[]) => void;
    readonly onSwitch: () => void;
}

/**
 * A line of text in its place: kept while it says nothing. A screen reader reads its usual text written out, a
 * Stellmeldung as it stands; the drawn text is hidden from it and the read one lies over it (as `widgets/families/datetime/shared/DrawnPart`).
 *
 * @param props - Component props.
 * @param props.meldung - What it says.
 * @param props.said - Its usual text as read aloud.
 * @param props.font - Its size in px.
 * @param props.marker - Its data attribute.
 * @param props.start - Whether it begins at the left, under the Bezeichnung.
 * @returns The line.
 */
function Line({
    meldung,
    said,
    font,
    marker,
    start = false,
}: {
    meldung: Stellmeldung | undefined;
    said: string | undefined;
    font: number;
    marker: string;
    start?: boolean;
}): ReactElement {
    const { label } = useNeutralColors();
    const colour = useStellmeldungColour(meldung);
    const spoken = meldung?.tone === 'usual' && said ? said : meldung?.text;
    return (
        <Box sx={{ position: 'relative', maxWidth: '100%', minWidth: 0 }}>
            <Box
                data-said=""
                sx={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0 }}
            >
                {spoken ?? ''}
            </Box>
            <Typography
                aria-hidden
                component="div"
                {...{ [marker]: meldung?.tone ?? '' }}
                noWrap
                sx={{
                    fontSize: font,
                    lineHeight: ALARM_DESIGN.textLine,
                    minHeight: `${ALARM_DESIGN.textLine}em`,
                    maxWidth: '100%',
                    color: colour ?? label,
                    textAlign: start ? 'left' : 'center',
                }}
            >
                {meldung?.text ?? ''}
            </Typography>
        </Box>
    );
}

/**
 * The Tageszeit without its wheels: digits in their Ziffernplätze, AM or PM beside them.
 *
 * @param props - See {@link AlarmFaceProps}.
 * @param props.time - The Tageszeit.
 * @param props.lang - The language.
 * @param props.hours - The stored `stundenformat`.
 * @param props.textWidths - The measured widths.
 * @param props.font - The size of the digits.
 * @param props.periodFont - The size of AM and PM.
 * @returns The digits.
 */
function ShownTime({
    time,
    lang,
    hours,
    textWidths,
    font,
    periodFont,
}: Pick<AlarmFaceProps, 'time' | 'lang' | 'hours' | 'textWidths'> & {
    font: number;
    periodFont: number;
}): ReactElement {
    const blank = time.value.kind !== 'time';
    const parts = timeOfDayParts((time.value.kind === 'time' ? time.value.minutes : 0) * MINUTE, {
        lang,
        hours,
        zone: 'UTC',
    });
    const text = blank ? '00:00' : parts.time;
    const period =
        parts.period === undefined ? null : (
            <DayPeriod
                text={blank ? '' : parts.period}
                digits={font}
                font={periodFont}
                line={ALARM_DESIGN.digitLine}
                width={textWidths.period}
            />
        );
    return (
        <Box
            data-datetime-alarm-time=""
            sx={{ display: 'inline-flex', alignItems: 'center', ...SET_TIME_TEXT }}
        >
            {parts.periodFirst ? period : null}
            <Digits
                text={text}
                font={font}
                line={ALARM_DESIGN.digitLine}
                textWidths={textWidths}
                blank={blank}
            />
            {parts.periodFirst ? null : period}
        </Box>
    );
}

/** The theme of the parts off the sky: the widget's own. One provider either way keeps them mounted, a drag with them. */
const asItIs = (theme: Theme): Theme => theme;

/**
 * The face of the Wecker.
 *
 * @param props - See {@link AlarmFaceProps}.
 * @returns The face.
 */
export default function AlarmFace(props: AlarmFaceProps): ReactElement {
    // None under a frame or content colour of the user's own: then the card is theirs.
    const onSky = !!useCardSurface() && props.sun !== undefined;
    return (
        // Handed on as a function: from a theme object with the host's colour schemes in it MUI would build its own.
        <ThemeProvider theme={onSky ? wakeTheme : asItIs}>
            <Parts
                {...props}
                sun={onSky ? props.sun : undefined}
            />
        </ThemeProvider>
    );
}

/** The parts of the face, in the theme of what they lie on. */
function Parts(props: AlarmFaceProps): ReactElement {
    const { plan, name, typeName, lang, hours, textWidths, time, timeSaid, startMinutes, step, timeHeld, off } = props;
    const { days, daysHeld, weekStart, active, activeHeld, next, nextSaid, joined, carried, sun } = props;
    const { onSet, timeHold, onDays, onSwitch } = props;
    const { sizes, controls, lines, arrangement } = plan;
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    const timeId = useId();
    const card = useCardElement();
    const sky = useRef<HTMLDivElement>(null);
    const ground = useRef<HTMLDivElement>(null);
    const switched = controls && active.operable;
    const switchName = translate('datetime_wecker_aktiv', name ?? typeName);
    const shows = (line: AlarmLine): boolean => lines.includes(line);
    // The last line a stage shows carries the Stellmeldung of a place it has not.
    const nameSays =
        shows('name') && !shows('days') && !shows('next') && carried?.tone !== 'usual' ? carried : undefined;
    const nameColour = useStellmeldungColour(nameSays);
    const named = shows('name') && name !== undefined;

    // With its controls the Nächste-Zeile stands under the Bezeichnung, the switch beside both.
    const titled = controls;
    const nextLine = shows('next') ? (
        <Line
            meldung={shows('days') ? next : joined}
            said={nextSaid || days.said}
            font={sizes.text}
            marker="data-datetime-alarm-next"
            start={titled}
        />
    ) : null;
    const nameLine = (
        <Typography
            component="div"
            data-datetime-alarm-name={nameSays?.tone ?? ''}
            noWrap
            sx={{
                flex: 1,
                minWidth: named ? sizes.labelLeast : 0,
                fontSize: sizes.label,
                lineHeight: ALARM_DESIGN.labelLine,
                color: nameColour ?? (titled ? werttext : label),
                fontWeight: titled ? 'fontWeightMedium' : undefined,
                textAlign: switched || titled ? 'left' : 'center',
            }}
        >
            {nameSays ? nameSays.text : named ? name : ''}
        </Typography>
    );
    const headRow =
        named || switched || (titled && plan.nextBeside && nextLine) ? (
            <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: `${sizes.gap}px` }}>
                {titled ? (
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        {named ? nameLine : null}
                        {plan.nextBeside ? nextLine : null}
                    </Box>
                ) : (
                    nameLine
                )}
                {switched ? (
                    <ActiveSwitch
                        on={active.on}
                        locked={activeHeld}
                        name={switchName}
                        says={active.says}
                        onToggle={onSwitch}
                    />
                ) : null}
            </Box>
        ) : null;
    const head =
        titled && !plan.nextBeside ? (
            <Box sx={{ width: '100%' }}>
                {headRow}
                {nextLine}
            </Box>
        ) : (
            headRow
        );
    const shownTime = (
        <Box sx={{ color: off ? label : werttext, display: 'flex', justifyContent: 'center', position: 'relative' }}>
            {controls && time.operable ? (
                <TimeSetter
                    value={time.value}
                    start={startMinutes}
                    step={step}
                    hours={hours}
                    lang={lang}
                    sizes={{
                        key: sizes.key,
                        neighbour: sizes.neighbour,
                        digits: sizes.digits,
                        period: sizes.period,
                        line: ALARM_DESIGN.digitLine,
                    }}
                    textWidths={textWidths}
                    locked={timeHeld}
                    onSet={onSet}
                    hold={timeHold}
                />
            ) : (
                // The digits are drawn for the eye; the whole Uhrzeit lies over them for a screen reader.
                <>
                    <Box
                        data-said=""
                        sx={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0 }}
                    >
                        {timeSaid ?? ''}
                    </Box>
                    <Box
                        aria-hidden
                        sx={{ display: 'flex' }}
                    >
                        <ShownTime
                            time={time}
                            lang={lang}
                            hours={hours}
                            textWidths={textWidths}
                            font={sizes.digits}
                            periodFont={sizes.period}
                        />
                    </Box>
                </>
            )}
        </Box>
    );
    const textLines = (
        <>
            {shows('days') ? (
                <Line
                    meldung={shows('next') ? days.text : carried}
                    said={days.said}
                    font={sizes.text}
                    marker="data-datetime-alarm-days"
                />
            ) : null}
            {titled ? null : nextLine}
        </>
    );
    const keys =
        controls && days.operable ? (
            <WeekdayKeys
                days={days.pressed}
                start={weekStart}
                lang={lang}
                sizes={sizes.pills}
                form={plan.keys}
                name={textWidths.key}
                off={off}
                locked={daysHeld}
                onChange={onDays}
            />
        ) : null;
    const column = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${sizes.gap}px` } as const;
    const sideBySide = arrangement === 'breit' || arrangement === 'reihe';

    return (
        <Box
            role="group"
            aria-label={name ?? typeName}
            {...(timeSaid !== undefined && { 'aria-describedby': timeId })}
            data-datetime-alarm={controls ? 'controls' : 'shown'}
            data-datetime-alarm-arrangement={arrangement}
            data-datetime-alarm-lines={lines.join(' ')}
            sx={{
                width: '100%',
                height: '100%',
                minWidth: 0,
                // Without keys on the ground the sky has its room beneath the parts.
                pb: keys && arrangement === 'hoch' ? 0 : `${sizes.horizon}px`,
                boxSizing: 'border-box',
                justifyContent: 'center',
                ...(sideBySide ? { display: 'flex', alignItems: 'center', gap: `${sizes.gap}px` } : column),
            }}
        >
            {sun ? (
                <WakeSky
                    sun={sun}
                    card={card}
                    text={sky}
                    ground={ground}
                />
            ) : null}
            {sideBySide ? (
                <Box
                    ref={sky}
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: `${(controls ? 2 : 1) * sizes.gap}px`,
                        width: '100%',
                    }}
                >
                    {shownTime}
                    <Box
                        sx={{
                            ...column,
                            alignItems: 'stretch',
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        {head}
                        {textLines}
                        {keys}
                    </Box>
                </Box>
            ) : keys ? (
                <>
                    {head}
                    <Box sx={{ ...column, flex: 1, justifyContent: 'center', width: '100%', minHeight: 0 }}>
                        <Box
                            ref={sky}
                            sx={{ ...column, width: '100%' }}
                        >
                            {shownTime}
                            {textLines}
                        </Box>
                    </Box>
                    <Box
                        ref={ground}
                        sx={{
                            width: '100%',
                            // The ground begins a little over the keys, the light over the ground.
                            mt: `${sizes.light + sizes.horizon - 2 * sizes.gap}px`,
                            pt: `${1.25 * sizes.gap}px`,
                        }}
                    >
                        {keys}
                    </Box>
                </>
            ) : (
                <Box
                    ref={sky}
                    sx={{ ...column, width: '100%' }}
                >
                    {head}
                    {shownTime}
                    {textLines}
                </Box>
            )}
            {timeSaid === undefined ? null : (
                <span
                    id={timeId}
                    hidden
                >
                    {timeSaid}
                </span>
            )}
        </Box>
    );
}
