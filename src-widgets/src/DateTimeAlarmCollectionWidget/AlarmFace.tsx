/**
 * The face of the Wecker in one stage: what the content hands it, drawn in the sizes of its plan.
 *
 * @module DateTimeAlarmCollectionWidget/AlarmFace
 * @remarks
 * In the arrangement of its plan (ADR-0136 no. 8): the Bezeichnung as the top content line, the switch at its end; the
 * Tageszeit as Hauptanzeige — with its ± in Voll, as digits elsewhere; the short text of the Wochentage; the
 * Nächste-Zeile; the Wochentag keys. Upright everything stands in one column; side by side the Tageszeit stands on the
 * left and the rest on the right. Each line keeps its place while it says nothing, so nothing moves with a value. The
 * Stellmeldung stands in the line of its place, in the error colour or the Neutralstufe (`lib/datetime/stellmeldung`);
 * where a stage has no Nächste-Zeile it takes the last line the stage shows. Off, the Tageszeit takes the
 * Neutralstufe's label colour, no opacity. A Stellwert that cannot be written has no control;
 * one that is locked for a while keeps it with `aria-disabled`. Writes nothing itself.
 */
import { Box, Switch, Typography } from '@mui/material';
import { useId, type ReactElement } from 'react';

import Digits from '../lib/datetime/Digits';
import { useStellmeldungColour, type Stellmeldung } from '../lib/datetime/stellmeldung';
import TimeSetter from '../lib/datetime/TimeSetter';
import { TIME_TEXT, type TimeText } from '../lib/datetime/timeAndDate';
import { timeOfDayParts } from '../lib/datetime/timeOfDay';
import WeekdayKeys from '../lib/datetime/WeekdayKeys';
import { translate } from '../lib/translate';
import { useAccentColors } from '../lib/widgetFamily/accentSurface';
import { useNeutralColors, useWerttext } from '../lib/widgetFamily/neutralSurface';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import { ALARM_DESIGN, type AlarmLine, type AlarmPlan } from './alarmPlan';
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
    readonly textWidths: TextWidths<TimeText>;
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
    /** What the last line says where the stage has no Nächste-Zeile: the two places ranked together. */
    readonly carried: Stellmeldung | undefined;
    readonly onStep: (minutes: number, pressed?: boolean) => void;
    /** A press or hold of a ± ended: what it stepped to is written now. */
    readonly onHoldEnd: () => void;
    readonly onDays: (days: number[]) => void;
    readonly onSwitch: () => void;
}

/**
 * A line of text in its place: kept while it says nothing. A screen reader reads its usual text written out, a
 * Stellmeldung as it stands; the drawn text is hidden from it and the read one lies over it (as `lib/datetime/DrawnPart`).
 *
 * @param props - Component props.
 * @param props.meldung - What it says.
 * @param props.said - Its usual text as read aloud.
 * @param props.font - Its size in px.
 * @param props.marker - Its data attribute.
 * @returns The line.
 */
function Line({
    meldung,
    said,
    font,
    marker,
}: {
    meldung: Stellmeldung | undefined;
    said: string | undefined;
    font: number;
    marker: string;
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
                    textAlign: 'center',
                }}
            >
                {meldung?.text ?? ''}
            </Typography>
        </Box>
    );
}

/**
 * The Tageszeit without its ±: digits in their Ziffernplätze, AM or PM beside them.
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
            <Typography
                variant="inherit"
                component="span"
                sx={{ ...TIME_TEXT, fontSize: periodFont, minWidth: `${textWidths.period}em`, px: 0.5 }}
            >
                {blank ? '' : parts.period}
            </Typography>
        );
    return (
        <Box
            data-datetime-alarm-time=""
            sx={{ display: 'inline-flex', alignItems: 'center', ...TIME_TEXT }}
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

/**
 * The face of the Wecker.
 *
 * @param props - See {@link AlarmFaceProps}.
 * @returns The face.
 */
export default function AlarmFace(props: AlarmFaceProps): ReactElement {
    const { plan, name, typeName, lang, hours, textWidths, time, timeSaid, startMinutes, step, timeHeld, off } = props;
    const { days, daysHeld, weekStart, active, activeHeld, next, nextSaid, carried } = props;
    const { onStep, onHoldEnd, onDays, onSwitch } = props;
    const { sizes, controls, lines, arrangement } = plan;
    const { label, line } = useNeutralColors();
    const werttext = useWerttext();
    const accent = useAccentColors();
    const saysId = useId();
    const timeId = useId();
    const switched = controls && active.operable;
    const switchName = translate('datetime_wecker_aktiv', name ?? typeName);
    const shows = (line: AlarmLine): boolean => lines.includes(line);
    // The last line a stage shows carries the Stellmeldung of a place it has not.
    const nameSays =
        shows('name') && !shows('days') && !shows('next') && carried?.tone !== 'usual' ? carried : undefined;
    const nameColour = useStellmeldungColour(nameSays);
    const named = shows('name') && name !== undefined;

    const head =
        named || switched ? (
            <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: `${sizes.gap}px` }}>
                <Typography
                    component="div"
                    data-datetime-alarm-name={nameSays?.tone ?? ''}
                    noWrap
                    sx={{
                        flex: 1,
                        minWidth: named ? sizes.labelLeast : 0,
                        fontSize: sizes.label,
                        lineHeight: ALARM_DESIGN.labelLine,
                        color: nameColour ?? label,
                        textAlign: switched ? 'left' : 'center',
                    }}
                >
                    {nameSays ? nameSays.text : named ? name : ''}
                </Typography>
                {switched ? (
                    <>
                        <Switch
                            checked={active.on}
                            onChange={() => {
                                if (!activeHeld) {
                                    onSwitch();
                                }
                            }}
                            slotProps={{
                                input: {
                                    role: 'switch',
                                    'aria-checked': active.on,
                                    'aria-label': switchName,
                                    ...(active.says !== undefined && { 'aria-describedby': saysId }),
                                    ...(activeHeld && { 'aria-disabled': true }),
                                },
                            }}
                            sx={{
                                // Off in the Neutralstufe (spec „Wecker“ → Töne): the thumb in its label, the track in its line.
                                '& .MuiSwitch-switchBase': { color: label },
                                '& .MuiSwitch-switchBase + .MuiSwitch-track': { bgcolor: line, opacity: 1 },
                                '& .MuiSwitch-switchBase.Mui-checked': { color: accent.line },
                                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: accent.line },
                                ...(activeHeld && { opacity: 0.38 }),
                            }}
                        />
                        {active.says === undefined ? null : (
                            <span
                                id={saysId}
                                hidden
                            >
                                {active.says}
                            </span>
                        )}
                    </>
                ) : null}
            </Box>
        ) : null;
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
                        icon: sizes.icon,
                        digits: sizes.digits,
                        period: sizes.period,
                        line: ALARM_DESIGN.digitLine,
                    }}
                    textWidths={textWidths}
                    locked={timeHeld}
                    onStep={onStep}
                    onHoldEnd={onHoldEnd}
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
    const rest = (
        <>
            {shows('days') ? (
                <Line
                    meldung={shows('next') ? days.text : carried}
                    said={days.said}
                    font={sizes.text}
                    marker="data-datetime-alarm-days"
                />
            ) : null}
            {shows('next') ? (
                <Line
                    meldung={next}
                    said={nextSaid}
                    font={sizes.text}
                    marker="data-datetime-alarm-next"
                />
            ) : null}
            {controls && days.operable ? (
                <WeekdayKeys
                    days={days.pressed}
                    start={weekStart}
                    lang={lang}
                    sizes={sizes.pills}
                    form={plan.keys}
                    locked={daysHeld}
                    onChange={onDays}
                />
            ) : null}
        </>
    );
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
                justifyContent: 'center',
                ...(sideBySide ? { display: 'flex', alignItems: 'center', gap: `${sizes.gap}px` } : column),
            }}
        >
            {sideBySide ? (
                <>
                    {shownTime}
                    <Box sx={{ ...column, flex: 1, minWidth: 0 }}>
                        {head}
                        {rest}
                    </Box>
                </>
            ) : (
                <>
                    {head}
                    {shownTime}
                    {rest}
                </>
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
