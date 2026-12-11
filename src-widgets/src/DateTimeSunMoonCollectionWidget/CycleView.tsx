/**
 * The Darstellung Mondzyklus: the arc from new moon over full moon back to new moon with its small moons and the mark at
 * today's place, the age and the phase name above it, the next four main phases with date and time below it; in a flat
 * box the narrow strip (ADR-0145 no. 1).
 *
 * @module DateTimeSunMoonCollectionWidget/CycleView
 * @remarks
 * Everything reads the widget's one „now“ (`lib/datetime/now`) by the minute; every small moon is a Mondbild of its
 * place in the cycle (`lib/datetime/MoonPicture`), drawn once. Without a Standort the moons stand as in the north;
 * while one is awaited the drawing keeps its room, empty. The tile is that of the Darstellung Mond.
 */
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
import { NOW_MARK } from '../lib/datetime/sky';
import { blackOrWhite } from '../lib/widgetFamily/colorStepping';
import { InMiniDialogContext } from '../lib/widgetFamily/MiniDialog';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import { cycleFactsOf, MAIN_PHASE_AT, spokenCycle, type CycleFacts } from './cycleFacts';
import { ARC, CYCLE, STATIONS, STRIP, cyclePlan, cyclePointOf, type CycleInput, type CyclePlan } from './cyclePlan';
import { CYCLE_FONTS, CYCLE_LINE, WHEN_GAP } from './cycleTexts';
import { LINE_TEXT, NAME_TEXT } from './moonTexts';

/** Props of {@link CycleView}. */
interface CycleViewProps {
    /** The stage it is drawn in; the tile is the Darstellung Mond's. */
    readonly stage: 'voll' | 'einfach';
    readonly box: MeasuredBox;
    readonly input: CycleInput;
}

/** How a moon is drawn: its ink, and whether from the south. */
interface MoonLook {
    readonly south: boolean;
    readonly ink: string;
    readonly dark: boolean;
}

/**
 * A small moon: the Mondbild of a place in the cycle, the drawn crescent until it stands.
 *
 * @param props - Component props.
 * @param props.phase - Its place in the cycle.
 * @param props.diameter - Its width in px.
 * @param props.look - How it is drawn.
 * @returns The moon, in an SVG whose disc is the circle of radius 1 round the origin.
 */
function SmallMoon({
    phase,
    diameter,
    look,
}: {
    readonly phase: number;
    readonly diameter: number;
    readonly look: MoonLook;
}): ReactElement {
    return (
        <MoonPicture
            phase={phase}
            diameter={diameter}
            south={look.south}
            fallback={
                <>
                    <circle
                        r="0.95"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="0.05"
                    />
                    <path
                        d={moonInk(phase, { south: look.south, dark: look.dark })}
                        fill="currentColor"
                        fillRule="evenodd"
                    />
                </>
            }
        />
    );
}

/** Props of {@link Text}. */
interface TextProps {
    readonly font: number;
    readonly sx?: SystemStyleObject<Theme>;
    readonly color?: string;
    readonly children: ReactNode;
    /** What the tests find it by. */
    readonly part: string;
}

/**
 * A text in one line: what does not fit ends in an ellipsis.
 *
 * @param props - See {@link TextProps}.
 * @returns The text.
 */
function Text(props: TextProps): ReactElement {
    const { font, sx, color, children, part } = props;
    return (
        <Typography
            variant="inherit"
            component="div"
            {...{ [`data-datetime-cycle-${part}`]: '' }}
            sx={{
                ...sx,
                fontSize: font,
                lineHeight: CYCLE_LINE,
                color,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                minWidth: 0,
            }}
        >
            {children}
        </Typography>
    );
}

/** Props of {@link CycleDrawing}. */
interface CycleDrawingProps {
    readonly plan: CyclePlan;
    readonly facts: Reported<CycleFacts>;
    readonly look: MoonLook;
    /** Whether its room stays empty: the Standort is awaited, the moons would turn round. */
    readonly hidden: boolean;
}

/**
 * The arc or the strip: the small moons and the mark at today's place.
 *
 * @param props - See {@link CycleDrawingProps}.
 * @returns The drawing with what a screen reader reads in its place.
 */
function CycleDrawing(props: CycleDrawingProps): ReactElement {
    const { plan, facts, look, hidden } = props;
    const { arrangement, drawing, scale } = plan;
    const measures = arrangement === 'bogen' ? ARC : STRIP;
    const station = measures.station * scale;
    const mark = measures.mark * scale;
    const point = (phase: number): { x: number; y: number } => cyclePointOf(arrangement, drawing, scale, phase);
    const today = facts ? point(facts.phase) : undefined;
    return (
        <Box sx={{ position: 'relative', flex: 'none', width: drawing.width, height: drawing.height }}>
            <DrawnPart
                value={hidden ? undefined : facts}
                spoken={spokenCycle}
                sx={{ width: drawing.width, height: drawing.height }}
            >
                <Box
                    component="svg"
                    data-datetime-cycle-drawing=""
                    viewBox={`0 0 ${drawing.width} ${drawing.height}`}
                    sx={{ display: 'block', width: drawing.width, height: drawing.height, color: look.ink }}
                >
                    {Array.from({ length: STATIONS }, (_, index) => {
                        const at = index / (STATIONS - 1);
                        const { x, y } = point(at);
                        return (
                            <svg
                                key={index}
                                data-datetime-cycle-station=""
                                x={x - station / 2}
                                y={y - station / 2}
                                width={station}
                                height={station}
                                viewBox="-1 -1 2 2"
                            >
                                <SmallMoon
                                    phase={at % 1}
                                    diameter={station}
                                    look={look}
                                />
                            </svg>
                        );
                    })}
                    {today && (
                        <g data-datetime-cycle-today="">
                            <circle
                                data-datetime-cycle-mark=""
                                cx={today.x}
                                cy={today.y}
                                r={mark / 2 - 1.5 * scale}
                                fill="none"
                                stroke={NOW_MARK.edge}
                                strokeWidth={3 * scale}
                            />
                            <circle
                                cx={today.x}
                                cy={today.y}
                                r={mark / 2 - 1.5 * scale}
                                fill="none"
                                stroke={NOW_MARK.core}
                                strokeWidth={1.5 * scale}
                            />
                        </g>
                    )}
                </Box>
            </DrawnPart>
        </Box>
    );
}

/** Props of {@link MainPhases}. */
interface MainPhasesProps {
    readonly plan: CyclePlan;
    readonly facts: Reported<CycleFacts>;
    readonly look: MoonLook;
    readonly quiet: string;
}

/**
 * The next main phases in their columns: each its moon, its name above its date and time.
 *
 * @param props - See {@link MainPhasesProps}.
 * @returns The main phases.
 */
function MainPhases(props: MainPhasesProps): ReactElement {
    const { plan, facts, look, quiet } = props;
    const { scale, columns, shown } = plan;
    const icon = CYCLE.icon * scale;
    return (
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.min(columns, shown.mains)}, minmax(0, max-content))`,
                justifyContent: 'center',
                columnGap: `${CYCLE.columnGap * scale}px`,
                rowGap: `${CYCLE.rowGap * scale}px`,
                mt: `${CYCLE.mainsGap * scale}px`,
                maxWidth: '100%',
            }}
        >
            {facts?.mains.slice(0, shown.mains).map(main => (
                <Box
                    key={main.name}
                    data-datetime-cycle-main=""
                    sx={{ display: 'flex', alignItems: 'center', gap: `${CYCLE.iconGap * scale}px`, minWidth: 0 }}
                >
                    <Box
                        component="svg"
                        aria-hidden
                        viewBox="-1 -1 2 2"
                        sx={{ flex: 'none', display: 'block', width: icon, height: icon, color: look.ink }}
                    >
                        <SmallMoon
                            phase={MAIN_PHASE_AT[main.name]}
                            diameter={icon}
                            look={look}
                        />
                    </Box>
                    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <Text
                            part="main-word"
                            font={CYCLE_FONTS.mainWord * scale}
                            sx={NAME_TEXT}
                        >
                            {main.word}
                        </Text>{' '}
                        <Text
                            part="main-when"
                            font={CYCLE_FONTS.mainWhen * scale}
                            sx={LINE_TEXT}
                            color={quiet}
                        >
                            {main.date}{' '}
                            <Box
                                component="span"
                                sx={{ ml: `${WHEN_GAP - 0.25}em` }}
                            >
                                {main.time}
                            </Box>
                        </Text>
                    </Box>
                </Box>
            ))}
        </Box>
    );
}

/**
 * The Darstellung Mondzyklus in its stage and box.
 *
 * @param props - See {@link CycleViewProps}.
 * @returns The arc or the strip with its texts.
 */
export default function CycleView(props: CycleViewProps): ReactElement {
    const { stage, box, input } = props;
    const isInDialog = useContext(InMiniDialogContext);
    const plan = cyclePlan(isInDialog ? 'dialog' : stage, box, input);
    const now = useNow('minute');
    const { source, point } = useLocation();
    const { label } = useNeutralColors();
    const ink = useCardSurface()?.text ?? label;
    const at = now?.at;
    const zone = now?.zone;
    // By the minute: the mark follows the moment, the main phases come one after the other.
    const facts = useMemo<Reported<CycleFacts>>(() => {
        if (at === undefined || zone === undefined) {
            return now === null ? null : undefined;
        }
        return cycleFactsOf({ at, zone }, input);
        // `now` itself is a new object on every beat; its time and zone are what counts.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [at, zone, input]);
    const look: MoonLook = { south: (point?.latitude ?? 0) < 0, ink, dark: blackOrWhite(ink) === '#fff' };
    const { scale, shown, arrangement, drawing } = plan;
    const hasHead = shown.age || shown.name;
    const headGap = arrangement === 'bogen' ? CYCLE.headGap : STRIP.headGap;

    return (
        <Box
            data-datetime-arrangement={arrangement}
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                width: '100%',
                height: '100%',
                minWidth: 0,
            }}
        >
            {hasHead && (
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: shown.age && shown.name ? 'space-between' : 'center',
                        alignItems: 'baseline',
                        gap: `${CYCLE.nameGap * scale}px`,
                        width: drawing.width,
                        maxWidth: '100%',
                        mb: `${headGap * scale}px`,
                    }}
                >
                    {shown.age && (
                        <Text
                            part="age"
                            font={CYCLE_FONTS.age * scale}
                            sx={NAME_TEXT}
                        >
                            {facts?.age ?? ''}
                        </Text>
                    )}
                    {shown.name && (
                        <Text
                            part="name"
                            font={CYCLE_FONTS.name * scale}
                            sx={LINE_TEXT}
                            color={ink}
                        >
                            {facts?.name ?? ''}
                        </Text>
                    )}
                </Box>
            )}
            <CycleDrawing
                plan={plan}
                facts={facts}
                look={look}
                hidden={source !== 'none' && point === undefined}
            />
            {shown.mains > 0 && (
                <MainPhases
                    plan={plan}
                    facts={facts}
                    look={look}
                    quiet={ink}
                />
            )}
        </Box>
    );
}
