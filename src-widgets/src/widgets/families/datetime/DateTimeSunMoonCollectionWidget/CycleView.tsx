/**
 * The Darstellung Mondzyklus: the arc from new moon over full moon back to new moon with its small moons and the moon of
 * today in its mark at its place, the age and the phase name above it, the next four main phases with date and time below it; in a flat
 * box the narrow strip (ADR-0145 no. 1).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/CycleView
 * @remarks
 * Everything reads the widget's one „now“ (`widgets/families/datetime/shared/now`) by the minute; every small moon is a Mondbild of its
 * place in the cycle (`widgets/families/datetime/shared/MoonPicture`), drawn once. Without a Standort the moons stand as in the north;
 * while one is awaited the drawing keeps its room, empty. The tile is that of the Darstellung Mond.
 */
import { Box } from '@mui/material';
import { useContext, useMemo, type ReactElement } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { moonInk } from '@/widgets/families/datetime/shared/moon';
import MoonPicture from '@/widgets/families/datetime/shared/MoonPicture';
import { useNow } from '@/widgets/families/datetime/shared/now';
import { NOW_MARK } from '@/widgets/families/datetime/shared/sky';
import { blackOrWhite } from '@/widgets/families/shared/colorStepping';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import { cycleFactsOf, MAIN_PHASE_AT, spokenCycle, type CycleFacts } from './cycleFacts';
import {
    ARC,
    CYCLE,
    STATIONS,
    STRIP,
    TODAY,
    cyclePlan,
    cyclePointOf,
    stationWidthOf,
    type CycleInput,
    type CyclePlan,
} from './cyclePlan';
import { CYCLE_FONTS, CYCLE_LINE, WHEN_GAP } from './cycleTexts';
import { TextLine } from './SunMoonParts';
import { LINE_TEXT, NAME_TEXT } from './textStyles';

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

/** Props of {@link CycleDrawing}. */
interface CycleDrawingProps {
    readonly plan: CyclePlan;
    readonly facts: Reported<CycleFacts>;
    readonly look: MoonLook;
    /** Whether its room stays empty: the Standort is awaited, the moons would turn round. */
    readonly hidden: boolean;
}

/**
 * The arc or the strip: the small moons and the moon of today, larger, in its mark; the moons beside it give way.
 *
 * @param props - See {@link CycleDrawingProps}.
 * @returns The drawing with what a screen reader reads in its place.
 */
function CycleDrawing(props: CycleDrawingProps): ReactElement {
    const { plan, facts, look, hidden } = props;
    const { arrangement, drawing, drawingScale: scale } = plan;
    const measures = arrangement === 'bogen' ? ARC : STRIP;
    const mark = measures.mark * scale;
    const moon = mark - 2 * TODAY.room * scale;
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
                        const station = stationWidthOf({ x, y }, today, arrangement, scale);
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
                                {/* The picture of a whole one at any width, so none is drawn anew as the mark moves. */}
                                <SmallMoon
                                    phase={at % 1}
                                    diameter={measures.station * scale}
                                    look={look}
                                />
                            </svg>
                        );
                    })}
                    {today && facts && (
                        <g data-datetime-cycle-today="">
                            <svg
                                data-datetime-cycle-moon=""
                                x={today.x - moon / 2}
                                y={today.y - moon / 2}
                                width={moon}
                                height={moon}
                                viewBox="-1 -1 2 2"
                            >
                                <SmallMoon
                                    phase={facts.phase}
                                    diameter={moon}
                                    look={look}
                                />
                            </svg>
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
                        <TextLine
                            view="cycle"
                            line={CYCLE_LINE}
                            inRow
                            part="main-word"
                            font={CYCLE_FONTS.mainWord * scale}
                            sx={NAME_TEXT}
                        >
                            {main.word}
                        </TextLine>{' '}
                        <TextLine
                            view="cycle"
                            line={CYCLE_LINE}
                            inRow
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
                        </TextLine>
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
    const { scale, shown, arrangement, drawing, stacked } = plan;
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
                        // Stacked in a narrow box: the age above the phase name.
                        flexDirection: stacked ? 'column' : 'row',
                        justifyContent: shown.age && shown.name && !stacked ? 'space-between' : 'center',
                        alignItems: stacked ? 'center' : 'baseline',
                        gap: stacked ? 0 : `${CYCLE.nameGap * scale}px`,
                        width: drawing.width,
                        maxWidth: '100%',
                        mb: `${headGap * scale}px`,
                    }}
                >
                    {shown.age && (
                        <TextLine
                            view="cycle"
                            line={CYCLE_LINE}
                            inRow
                            part="age"
                            font={CYCLE_FONTS.age * scale}
                            sx={NAME_TEXT}
                        >
                            {facts?.age ?? ''}
                        </TextLine>
                    )}
                    {shown.name && (
                        <TextLine
                            view="cycle"
                            line={CYCLE_LINE}
                            inRow
                            part="name"
                            font={CYCLE_FONTS.name * scale}
                            sx={LINE_TEXT}
                            color={ink}
                        >
                            {facts?.name ?? ''}
                        </TextLine>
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
