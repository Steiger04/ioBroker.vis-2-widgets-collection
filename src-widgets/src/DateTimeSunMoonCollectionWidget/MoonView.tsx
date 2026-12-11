/**
 * The Darstellung Mond: the Mondbild large, beside it or below it its Kennzeilen — the phase name, the light and the
 * age, moonrise and moonset, the next full and new moon (ADR-0145 no. 1).
 *
 * @module DateTimeSunMoonCollectionWidget/MoonView
 * @remarks
 * Everything reads the widget's one „now“ (`lib/datetime/now`) by the minute; the picture is drawn anew only for a new
 * phase step (`lib/datetime/MoonPicture`). Without a Standort it shows the moon as in the north and no moonrise and
 * moonset; while one is awaited the picture and the times keep their room, empty.
 */
import MoonriseIcon from '@mui/icons-material/ArrowUpward';
import MoonsetIcon from '@mui/icons-material/ArrowDownward';
import { Box, Typography } from '@mui/material';
import type { SystemStyleObject } from '@mui/system';
import type { Theme } from '@mui/material/styles';
import { useContext, useMemo, type ReactElement, type ReactNode } from 'react';

import useCardSurface from '../hooks/useCardSurface';
import DrawnPart from '../lib/datetime/DrawnPart';
import { useLocation } from '../lib/datetime/location';
import type { Reported } from '../lib/datetime/missing';
import { moonInk } from '../lib/datetime/moon';
import MoonPicture from '../lib/datetime/MoonPicture';
import { useNow } from '../lib/datetime/now';
import { translate } from '../lib/translate';
import { blackOrWhite } from '../lib/widgetFamily/colorStepping';
import { InMiniDialogContext } from '../lib/widgetFamily/MiniDialog';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { moonFactsOf, type MoonFacts, type WrittenMoonTimes } from './moonFacts';
import { MOON, MOON_TILE, moonPlan, type MoonInput, type MoonPlan } from './moonPlan';
import { LINE_TEXT, MOON_FONTS, MOON_LINES, NAME_TEXT, TIMES_LINE, lightLine } from './moonTexts';

/** Props of {@link MoonView}. */
interface MoonViewProps {
    /** The stage it is drawn in; `mini`: the tile. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: MoonInput;
}

/**
 * Moonrise and moonset for a screen reader.
 *
 * @param times - The times, written.
 * @returns The text.
 */
export const spokenMoonTimes = (times: WrittenMoonTimes): string =>
    times.allDay ??
    [
        times.rise
            ? translate('datetime_vorlesen_mondaufgang', times.rise)
            : translate('datetime_vorlesen_kein_mondaufgang'),
        times.set
            ? translate('datetime_vorlesen_monduntergang', times.set)
            : translate('datetime_vorlesen_kein_monduntergang'),
    ].join(', ');

/** Props of {@link Line}. */
interface LineProps {
    /** Its size in px. */
    readonly font: number;
    /** Its line in em. */
    readonly line: number;
    readonly sx?: SystemStyleObject<Theme>;
    /** The gap above it, in px. */
    readonly gap?: number;
    readonly color?: string;
    readonly children: ReactNode;
    /** What the tests find it by. */
    readonly part: string;
}

/**
 * A line of text in one row: what does not fit ends in an ellipsis.
 *
 * @param props - See {@link LineProps}.
 * @returns The line.
 */
function Line(props: LineProps): ReactElement {
    const { font, line, sx, gap = 0, color, children, part } = props;
    return (
        <Typography
            variant="inherit"
            component="div"
            {...{ [`data-datetime-moon-${part}`]: '' }}
            sx={{
                ...sx,
                fontSize: font,
                lineHeight: line,
                height: font * line,
                mt: `${gap}px`,
                color,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
            }}
        >
            {children}
        </Typography>
    );
}

/** Props of {@link MoonDisc}. */
interface MoonDiscProps {
    readonly phase: number | undefined;
    readonly size: number;
    readonly south: boolean;
    /** Whether its room stays empty: the Standort is awaited, the picture would turn round. */
    readonly hidden: boolean;
    readonly spoken: string | undefined;
}

/**
 * The Mondbild in its square, the drawn crescent until it stands.
 *
 * @param props - See {@link MoonDiscProps}.
 * @returns The picture.
 */
function MoonDisc(props: MoonDiscProps): ReactElement {
    const { phase, size, south, hidden, spoken } = props;
    const { label } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const dark = blackOrWhite(ink) === '#fff';
    const value = hidden || phase === undefined ? undefined : phase;
    return (
        <Box sx={{ position: 'relative', flex: 'none', width: size, height: size }}>
            <DrawnPart
                value={value}
                spoken={() => spoken}
                sx={{ width: size, height: size }}
            >
                <Box
                    component="svg"
                    data-datetime-moon-view=""
                    viewBox="-1 -1 2 2"
                    sx={{ display: 'block', width: size, height: size, color: ink }}
                >
                    {value !== undefined && (
                        <MoonPicture
                            phase={value}
                            diameter={size}
                            south={south}
                            fallback={
                                <>
                                    <circle
                                        r="0.97"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="0.03"
                                    />
                                    <path
                                        d={moonInk(value, { south, dark })}
                                        fill="currentColor"
                                        fillRule="evenodd"
                                    />
                                </>
                            }
                        />
                    )}
                </Box>
            </DrawnPart>
        </Box>
    );
}

/** Props of {@link MoonTimesLine}. */
interface MoonTimesLineProps {
    readonly times: Reported<WrittenMoonTimes>;
    readonly font: number;
    readonly gap: number;
    readonly color: string;
}

/**
 * Moonrise and moonset of the day, or the words for a day without one of them.
 *
 * @param props - See {@link MoonTimesLineProps}.
 * @returns The line.
 */
function MoonTimesLine(props: MoonTimesLineProps): ReactElement {
    const { times, font, gap, color } = props;
    const arrow = { fontSize: '1em', color, mr: `${TIMES_LINE.arrow - 1}em` };
    const timeOf = (time: string | undefined, none: string, icon: ReactElement): ReactNode =>
        time ? (
            <span>
                {icon}
                {time}
            </span>
        ) : (
            <span>{translate(none)}</span>
        );
    return (
        <Box sx={{ position: 'relative', mt: `${gap}px` }}>
            <DrawnPart
                value={times}
                spoken={spokenMoonTimes}
                missing={translate('datetime_vorlesen_mondzeiten_unbekannt')}
                data-datetime-moon-times=""
                sx={{
                    ...LINE_TEXT,
                    display: 'flex',
                    columnGap: `${TIMES_LINE.gap}em`,
                    fontSize: font,
                    lineHeight: MOON_LINES.line,
                    height: font * MOON_LINES.line,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    '& > span': { display: 'flex', alignItems: 'center' },
                }}
            >
                {!times ? (
                    <span>–</span>
                ) : (
                    (times.allDay ?? (
                        <>
                            {timeOf(times.rise, 'datetime_kein_mondaufgang', <MoonriseIcon sx={arrow} />)}{' '}
                            {timeOf(times.set, 'datetime_kein_monduntergang', <MoonsetIcon sx={arrow} />)}
                        </>
                    ))
                )}
            </DrawnPart>
        </Box>
    );
}

/** Props of {@link MoonLines}. */
interface MoonLinesProps {
    readonly plan: MoonPlan;
    readonly facts: Reported<MoonFacts>;
    readonly times: Reported<WrittenMoonTimes>;
    /** Whether they stand centred below the picture. */
    readonly centred: boolean;
}

/**
 * The Kennzeilen the plan shows.
 *
 * @param props - See {@link MoonLinesProps}.
 * @returns The lines.
 */
function MoonLines(props: MoonLinesProps): ReactElement {
    const { plan, facts, times, centred } = props;
    const { label } = useNeutralColors();
    const quiet = useCardSurface()?.text ?? label;
    const { shown, scale, arrangement } = plan;
    const isTile = arrangement === 'kachel';
    const name = isTile ? MOON_TILE.font : MOON_FONTS.name * scale;
    const line = MOON_FONTS.line * scale;
    const block = (index: number): number => (index === 0 && (shown.name || shown.light) ? MOON.blockGap * scale : 0);
    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: centred ? 'center' : 'stretch',
                textAlign: centred ? 'center' : 'start',
                minWidth: 0,
                flex: centred ? 'none' : 1,
                maxWidth: '100%',
            }}
        >
            {shown.name && (
                <Line
                    part="name"
                    font={name}
                    line={MOON_LINES.name}
                    sx={NAME_TEXT}
                >
                    {facts?.name ?? ''}
                </Line>
            )}
            {shown.light && (
                <Line
                    part="light"
                    font={line}
                    line={MOON_LINES.line}
                    sx={LINE_TEXT}
                    gap={shown.name ? MOON.nameGap * scale : 0}
                    color={quiet}
                >
                    {facts ? lightLine(facts.lit, facts.age) : ''}
                </Line>
            )}
            {shown.times && (
                <MoonTimesLine
                    times={times}
                    font={line}
                    gap={block(0)}
                    color={quiet}
                />
            )}
            {facts?.next.slice(0, shown.phases).map((phase, index) => (
                <Line
                    key={phase.name}
                    part="phase"
                    font={line}
                    line={MOON_LINES.line}
                    sx={LINE_TEXT}
                    gap={block(index + (shown.times ? 1 : 0))}
                >
                    <Box
                        component="span"
                        sx={NAME_TEXT}
                    >
                        {phase.word}
                    </Box>
                    <Box
                        component="span"
                        sx={{ color: quiet, ml: `${TIMES_LINE.phaseGap}em` }}
                    >
                        {phase.date}
                    </Box>
                </Line>
            ))}
        </Box>
    );
}

/**
 * The Darstellung Mond in its stage and box.
 *
 * @param props - See {@link MoonViewProps}.
 * @param props.stage - The stage.
 * @param props.box - The box.
 * @param props.input - The settings and the widths of the texts.
 * @returns The picture with its lines.
 */
export default function MoonView({ stage, box, input }: MoonViewProps): ReactElement {
    const isInDialog = useContext(InMiniDialogContext);
    const plan = moonPlan(isInDialog && stage !== 'mini' ? 'dialog' : stage, box, input);
    const now = useNow('minute');
    const { source, point } = useLocation();
    const at = now?.at;
    const zone = now?.zone;
    // By the minute: the light and the next phases follow the moment, the times the calendar day.
    const facts = useMemo<Reported<MoonFacts>>(() => {
        if (at === undefined || zone === undefined) {
            return now === null ? null : undefined;
        }
        return moonFactsOf({ at, zone }, point ?? undefined, input);
        // `now` itself is a new object on every beat; its time and zone are what counts.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [at, zone, point, input]);
    const times: Reported<WrittenMoonTimes> = facts && (point === undefined ? undefined : (facts.times ?? null));
    const awaited = source !== 'none' && point === undefined;
    const centred = plan.arrangement === 'hoch';
    const spoken = facts ? `${facts.name}, ${translate('datetime_mond_beleuchtet', facts.lit)}` : undefined;
    const gap = plan.arrangement === 'kachel' ? MOON_TILE.gap : MOON.gap * plan.scale;

    return (
        <Box
            data-datetime-arrangement={plan.arrangement}
            sx={{
                position: 'relative',
                display: 'flex',
                // Breit: the lines on the left; the tile: the picture first, as the Mondzeichen stands.
                flexDirection: centred ? 'column' : plan.arrangement === 'kachel' ? 'row' : 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: `${gap}px`,
                width: '100%',
                height: '100%',
                minWidth: 0,
            }}
        >
            <MoonDisc
                phase={facts?.phase}
                size={plan.picture}
                south={(point?.latitude ?? 0) < 0}
                hidden={awaited}
                spoken={spoken}
            />
            {Object.values(plan.shown).some(Boolean) && (
                <MoonLines
                    plan={plan}
                    facts={facts}
                    times={times}
                    centred={centred}
                />
            )}
        </Box>
    );
}
