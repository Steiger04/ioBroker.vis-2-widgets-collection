/**
 * The Darstellung Kompass: the sun-position diagram — the edge the horizon, the middle straight up, north up — with the
 * day's path, its sunrise and sunset on the horizon, the sun at its place and the house turned by the Hausdrehung,
 * its besonnte facades marked; beside it or below it the Kennzeilen (ADR-0145 no. 1).
 *
 * @module DateTimeSunMoonCollectionWidget/CompassView
 * @remarks
 * Everything reads the widget's sun (`lib/datetime/daySun`) by the minute; the path is sampled once per calendar day
 * and place. Without a Standort it shows a dash and nothing else — no diagram that could be wrong —, while one is
 * awaited the room stays empty. The sun is the family's fixed yellow, stepped for the card (`lib/datetime/sunColors`);
 * everything else is drawn in the card's neutral tones. It writes nothing.
 */
import SunriseIcon from '@mui/icons-material/ArrowUpward';
import SunsetIcon from '@mui/icons-material/ArrowDownward';
import { Box, Typography, useTheme } from '@mui/material';
import type { SystemStyleObject } from '@mui/system';
import type { Theme } from '@mui/material/styles';
import { useContext, useMemo, type ReactElement, type ReactNode } from 'react';

import useCardSurface from '../hooks/useCardSurface';
import { useDaySun } from '../lib/datetime/daySun';
import DrawnPart from '../lib/datetime/DrawnPart';
import type { Reported } from '../lib/datetime/missing';
import { sunColors } from '../lib/datetime/sunColors';
import { houseTurnOf } from '../lib/datetime/sunMoonFields';
import { spokenSunTimes } from '../lib/datetime/sunTimes';
import { translate } from '../lib/translate';
import { InMiniDialogContext } from '../lib/widgetFamily/MiniDialog';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import {
    compassFactsOf,
    dayPathOf,
    spokenCompass,
    type CompassFacts,
    type SkyPlace,
    type WrittenCompassTimes,
    type WrittenTurn,
} from './compassFacts';
import { COMPASS, COMPASS_TILE, compassPlan, type CompassInput, type CompassPlan } from './compassPlan';
import { COMPASS_FONTS, COMPASS_LINES, SUN_TIMES_LINE, positionLine } from './compassTexts';
import { LINE_TEXT, NAME_TEXT } from './moonTexts';

/** The diagram in its own units: its middle, the horizon's radius, the house's half side. */
const DIAGRAM = { size: 200, middle: 100, horizon: 76, house: 16 } as const;

/** Where the letters of the main points stand from the middle, in the diagram's units. */
const LETTER_RADIUS = 88;

/** The size of those letters in the diagram's units, and the least they show at: no text below 11 px. */
const LETTER = { font: 14, least: 11 } as const;

/** The letters of the four main points of the compass, from north clockwise, as their keys end. */
const MAIN_POINTS = ['n', 'o', 's', 'w'] as const;

/** Props of {@link CompassView}. */
interface CompassViewProps {
    /** The stage it is drawn in; `mini`: the tile. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: CompassInput;
}

/**
 * Where a place of the sky stands in the diagram: the higher, the nearer the middle; below the horizon on its edge.
 *
 * @param place - The place.
 * @returns Its point, in the diagram's units.
 */
function pointOf(place: SkyPlace): { x: number; y: number } {
    const { azimuth, height } = place;
    const r = (DIAGRAM.horizon * (90 - Math.min(90, Math.max(0, height)))) / 90;
    const angle = (azimuth * Math.PI) / 180;
    return { x: DIAGRAM.middle + r * Math.sin(angle), y: DIAGRAM.middle - r * Math.cos(angle) };
}

/** The path of runs, as an SVG path. */
const pathOf = (runs: readonly SkyPlace[][]): string =>
    runs
        .map(run =>
            run
                .map((place, index) => {
                    const { x, y } = pointOf(place);
                    return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
                })
                .join(' '),
        )
        .join(' ');

/** Props of {@link Diagram}. */
interface DiagramProps {
    readonly facts: Reported<CompassFacts>;
    readonly path: string;
    readonly size: number;
    readonly rotation: number;
}

/**
 * The sun-position diagram.
 *
 * @param props - See {@link DiagramProps}.
 * @returns The diagram with what a screen reader reads in its place.
 */
function Diagram(props: DiagramProps): ReactElement {
    const { facts, path, size, rotation } = props;
    const { label, line, raised } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const sun = sunColors(useTheme());
    const { middle, horizon, house } = DIAGRAM;
    const sunAt = facts ? pointOf(facts) : undefined;
    const rim = (azimuth: number): { x: number; y: number } => pointOf({ azimuth, height: 0 });
    return (
        <Box sx={{ position: 'relative', flex: 'none', width: size, height: size }}>
            <DrawnPart
                value={facts}
                spoken={spokenCompass}
                sx={{ width: size, height: size }}
            >
                <Box
                    component="svg"
                    data-datetime-compass-view=""
                    viewBox={`0 0 ${DIAGRAM.size} ${DIAGRAM.size}`}
                    sx={{ display: 'block', width: size, height: size, color: ink }}
                >
                    <circle
                        data-datetime-compass-horizon=""
                        cx={middle}
                        cy={middle}
                        r={horizon}
                        fill="none"
                        stroke={label}
                        strokeWidth={1.5}
                    />
                    {[1, 2].map(ring => (
                        <circle
                            key={ring}
                            cx={middle}
                            cy={middle}
                            r={(horizon * ring) / 3}
                            fill="none"
                            stroke={line}
                            strokeWidth={1}
                        />
                    ))}
                    {(size * LETTER.font) / DIAGRAM.size >= LETTER.least &&
                        MAIN_POINTS.map((point, index) => {
                            // Outside the horizon, between it and the edge of the diagram.
                            const at = {
                                x: middle + LETTER_RADIUS * Math.sin((index * Math.PI) / 2),
                                y: middle - LETTER_RADIUS * Math.cos((index * Math.PI) / 2),
                            };
                            return (
                                <text
                                    key={point}
                                    x={at.x}
                                    y={at.y}
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fontSize={LETTER.font}
                                    fontWeight={index === 0 ? 600 : 400}
                                    fill={index === 0 ? ink : label}
                                >
                                    {translate(`datetime_richtung_kurz_${point}`)}
                                </text>
                            );
                        })}
                    {path && (
                        <path
                            data-datetime-compass-path=""
                            d={path}
                            fill="none"
                            stroke={sun.lit}
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    )}
                    {facts?.rises.map(azimuth => (
                        <circle
                            key={`rise${azimuth}`}
                            data-datetime-compass-rise=""
                            cx={rim(azimuth).x}
                            cy={rim(azimuth).y}
                            r={3.5}
                            fill={sun.lit}
                        />
                    ))}
                    {facts?.sets.map(azimuth => (
                        <circle
                            key={`set${azimuth}`}
                            data-datetime-compass-set=""
                            cx={rim(azimuth).x}
                            cy={rim(azimuth).y}
                            r={3.5}
                            fill="none"
                            stroke={sun.lit}
                            strokeWidth={1.5}
                        />
                    ))}
                    <g
                        data-datetime-compass-house=""
                        transform={`rotate(${rotation} ${middle} ${middle})`}
                    >
                        <rect
                            x={middle - house}
                            y={middle - house}
                            width={2 * house}
                            height={2 * house}
                            fill={raised.first.surface}
                        />
                        {/* The front faces up before the turn: a short mark of its entrance. */}
                        <line
                            x1={middle}
                            y1={middle - house}
                            x2={middle}
                            y2={middle - house - 5}
                            stroke={ink}
                            strokeWidth={2}
                            strokeLinecap="round"
                        />
                        {facts?.facades.map((facade, side) => {
                            // Front, right, back and left: the edges top, right, bottom and left before the turn.
                            const [x1, y1, x2, y2] = [
                                [-1, -1, 1, -1],
                                [1, -1, 1, 1],
                                [1, 1, -1, 1],
                                [-1, 1, -1, -1],
                            ][side].map(corner => middle + corner * house);
                            return (
                                <line
                                    key={facade.normal}
                                    data-datetime-compass-facade=""
                                    data-normal={facade.normal}
                                    data-lit={facade.lit}
                                    x1={x1}
                                    y1={y1}
                                    x2={x2}
                                    y2={y2}
                                    stroke={facade.lit ? sun.lit : label}
                                    strokeWidth={facade.lit ? 4 : 1.5}
                                    strokeLinecap="round"
                                />
                            );
                        })}
                    </g>
                    {sunAt && facts?.up && (
                        <line
                            x1={middle}
                            y1={middle}
                            x2={sunAt.x}
                            y2={sunAt.y}
                            stroke={sun.lit}
                            strokeWidth={1.5}
                            strokeDasharray="3 4"
                        />
                    )}
                    {sunAt && (
                        <circle
                            data-datetime-compass-sun=""
                            cx={sunAt.x}
                            cy={sunAt.y}
                            r={7}
                            fill={facts?.up ? sun.lit : 'none'}
                            stroke={facts?.up ? sun.lit : sun.night}
                            strokeWidth={2}
                        />
                    )}
                </Box>
            </DrawnPart>
        </Box>
    );
}

/** Props of {@link Line}. */
interface LineProps {
    readonly font: number;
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
            {...{ [`data-datetime-compass-${part}`]: '' }}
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

/**
 * Sunrise and sunset for a screen reader, with their directions.
 *
 * @param times - The times, written.
 * @returns The text.
 */
const spokenTimes = (times: WrittenCompassTimes): string => {
    const { rise, set, polar } = times;
    return polar ?? spokenSunTimes(rise && `${rise.time} ${rise.angle}`, set && `${set.time} ${set.angle}`, false);
};

/** Props of {@link TimesLine}. */
interface TimesLineProps {
    readonly times: Reported<WrittenCompassTimes>;
    readonly font: number;
    readonly gap: number;
    readonly color: string;
}

/**
 * Sunrise and sunset of the day with their directions, or the name of the polar day or night.
 *
 * @param props - See {@link TimesLineProps}.
 * @returns The line.
 */
function TimesLine(props: TimesLineProps): ReactElement {
    const { times, font, gap, color } = props;
    const arrow = { fontSize: '1em', color, mr: `${SUN_TIMES_LINE.arrow - 1}em` };
    const turnOf = (turn: WrittenTurn | undefined, icon: ReactElement): ReactNode => (
        <span>
            {icon}
            {turn ? turn.time : '–'}
            {turn && (
                <Box
                    component="span"
                    sx={{ ml: `${SUN_TIMES_LINE.angleGap}em`, color }}
                >
                    {turn.angle}
                </Box>
            )}
        </span>
    );
    return (
        <Box sx={{ position: 'relative', mt: `${gap}px` }}>
            <DrawnPart
                value={times}
                spoken={spokenTimes}
                data-datetime-compass-times=""
                sx={{
                    ...LINE_TEXT,
                    display: 'flex',
                    columnGap: `${SUN_TIMES_LINE.gap}em`,
                    fontSize: font,
                    lineHeight: COMPASS_LINES.line,
                    height: font * COMPASS_LINES.line,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    '& > span': { display: 'flex', alignItems: 'center' },
                }}
            >
                {times &&
                    (times.polar ?? (
                        <>
                            {turnOf(times.rise, <SunriseIcon sx={arrow} />)}{' '}
                            {turnOf(times.set, <SunsetIcon sx={arrow} />)}
                        </>
                    ))}
            </DrawnPart>
        </Box>
    );
}

/** Props of {@link CompassLines}. */
interface CompassLinesProps {
    readonly plan: CompassPlan;
    readonly facts: Reported<CompassFacts>;
    /** Whether they stand centred below the diagram. */
    readonly centred: boolean;
}

/**
 * The Kennzeilen the plan shows.
 *
 * @param props - See {@link CompassLinesProps}.
 * @returns The lines.
 */
function CompassLines(props: CompassLinesProps): ReactElement {
    const { plan, facts, centred } = props;
    const { label } = useNeutralColors();
    const quiet = useCardSurface()?.text ?? label;
    const { shown, scale, arrangement } = plan;
    const where = arrangement === 'kachel' ? COMPASS_TILE.font : COMPASS_FONTS.where * scale;
    const line = COMPASS_FONTS.line * scale;
    const block = shown.where || shown.position ? COMPASS.blockGap * scale : 0;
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
            {shown.where && (
                <Line
                    part="where"
                    font={where}
                    line={COMPASS_LINES.where}
                    sx={NAME_TEXT}
                >
                    {facts?.where ?? ''}
                </Line>
            )}
            {shown.position && (
                <Line
                    part="position"
                    font={line}
                    line={COMPASS_LINES.line}
                    sx={LINE_TEXT}
                    gap={shown.where ? COMPASS.whereGap * scale : 0}
                    color={quiet}
                >
                    {facts ? positionLine(facts.high, facts.bearing) : ''}
                </Line>
            )}
            {shown.sides && (
                <Line
                    part="sides"
                    font={line}
                    line={COMPASS_LINES.line}
                    sx={NAME_TEXT}
                    gap={block}
                >
                    {facts?.sides ?? ''}
                </Line>
            )}
            {shown.sunTimes && (
                <TimesLine
                    times={facts?.times}
                    font={line}
                    gap={shown.sides ? 0 : block}
                    color={quiet}
                />
            )}
        </Box>
    );
}

/**
 * Without a Standort: a dash in place of the diagram, and its word for a screen reader.
 *
 * @returns The sign.
 */
function NoPlace(): ReactElement {
    const { label } = useNeutralColors();
    return (
        <Box
            sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
            }}
        >
            <DrawnPart
                value={null}
                spoken={() => undefined}
                missing={translate('datetime_vorlesen_sonnenstand_unbekannt')}
                data-datetime-compass-missing=""
            >
                <Typography
                    variant="inherit"
                    sx={{ fontSize: 32, color: label }}
                >
                    –
                </Typography>
            </DrawnPart>
        </Box>
    );
}

/**
 * The Darstellung Kompass in its stage and box.
 *
 * @param props - See {@link CompassViewProps}.
 * @returns The diagram with its lines; without a Standort a dash.
 */
export default function CompassView(props: CompassViewProps): ReactElement {
    const { stage, box, input } = props;
    const isInDialog = useContext(InMiniDialogContext);
    const plan = compassPlan(isInDialog && stage !== 'mini' ? 'dialog' : stage, box, input);
    const daySun = useDaySun();
    const rotation = houseTurnOf(input.data.hausDrehung);
    const day = daySun?.day;
    // Once per calendar day and place: the path does not follow the minute.
    const path = useMemo(() => (day ? pathOf(dayPathOf(day.from, day.to, day.place)) : ''), [day]);
    const facts = useMemo<Reported<CompassFacts>>(
        () => daySun && compassFactsOf(daySun, rotation, input),
        [daySun, rotation, input],
    );

    if (daySun === null) {
        return <NoPlace />;
    }
    const centred = plan.arrangement === 'hoch';
    const gap = plan.arrangement === 'kachel' ? COMPASS_TILE.gap : COMPASS.gap * plan.scale;
    return (
        <Box
            data-datetime-arrangement={plan.arrangement}
            sx={{
                position: 'relative',
                display: 'flex',
                // Breit: the lines on the left; the tile: the diagram first.
                flexDirection: centred ? 'column' : plan.arrangement === 'kachel' ? 'row' : 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: `${gap}px`,
                width: '100%',
                height: '100%',
                minWidth: 0,
            }}
        >
            <Diagram
                facts={facts}
                path={path}
                size={plan.picture}
                rotation={rotation}
            />
            {Object.values(plan.shown).some(Boolean) && (
                <CompassLines
                    plan={plan}
                    facts={facts}
                    centred={centred}
                />
            )}
        </Box>
    );
}
