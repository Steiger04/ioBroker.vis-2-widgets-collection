/**
 * The Darstellung Kompass: the sun-position diagram — the edge the horizon, the middle straight up, north up — with the
 * day's path, its sunrise and sunset on the horizon, the sun at its place and the house turned by the Hausdrehung,
 * its besonnte facades marked; beside it or below it the Kennzeilen (ADR-0145 no. 1).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/CompassView
 * @remarks
 * Everything reads the widget's sun (`widgets/families/datetime/shared/daySun`) by the minute; the path is sampled once per calendar day
 * and place. Without a Standort it shows a dash and nothing else — no diagram that could be wrong —, while one is
 * awaited the room stays empty. It writes nothing.
 */
import SunriseIcon from '@mui/icons-material/ArrowUpward';
import SunsetIcon from '@mui/icons-material/ArrowDownward';
import { Box, Typography } from '@mui/material';
import { useContext, useMemo, type ReactElement, type ReactNode } from 'react';

import useCardSurface from '@/core/widget/useCardSurface';
import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { houseTurnOf } from './sunMoonFields';
import { spokenSunTimes } from '@/widgets/families/datetime/shared/sunTimes';
import { translate } from '@/core/util/translate';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import CompassDiagram from './CompassDiagram';
import {
    compassFactsOf,
    dayPathOf,
    yearPathsOf,
    type CompassFacts,
    type WrittenCompassTimes,
    type WrittenTurn,
} from './compassFacts';
import { COMPASS, COMPASS_TILE, compassPlan, type CompassInput, type CompassPlan } from './compassPlan';
import { COMPASS_FONTS, COMPASS_LINES, SUN_TIMES_LINE, positionLine } from './compassTexts';
import { LinesColumn, PictureFrame, TextLine } from './SunMoonParts';
import { LINE_TEXT, NAME_TEXT } from './textStyles';

/** Props of {@link CompassView}. */
interface CompassViewProps {
    /** The stage it is drawn in; `mini`: the tile. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: CompassInput;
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
        <LinesColumn centred={centred}>
            {shown.where && (
                <TextLine
                    view="compass"
                    part="where"
                    font={where}
                    line={COMPASS_LINES.where}
                    sx={NAME_TEXT}
                >
                    {facts?.where ?? ''}
                </TextLine>
            )}
            {shown.position && (
                <TextLine
                    view="compass"
                    part="position"
                    font={line}
                    line={COMPASS_LINES.line}
                    sx={LINE_TEXT}
                    gap={shown.where ? COMPASS.whereGap * scale : 0}
                    color={quiet}
                >
                    {facts ? positionLine(facts.high, facts.bearing) : ''}
                </TextLine>
            )}
            {shown.sides && (
                <TextLine
                    view="compass"
                    part="sides"
                    font={line}
                    line={COMPASS_LINES.line}
                    sx={NAME_TEXT}
                    gap={block}
                >
                    {facts?.sides ?? ''}
                </TextLine>
            )}
            {shown.sunTimes && (
                <TimesLine
                    times={facts?.times}
                    font={line}
                    gap={shown.sides ? 0 : block}
                    color={quiet}
                />
            )}
        </LinesColumn>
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
    // Once per calendar day and place: the paths do not follow the minute.
    const paths = useMemo(
        () => ({ day: day ? dayPathOf(day.from, day.to, day.place) : [], year: day ? yearPathsOf(day.place) : [] }),
        [day],
    );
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
        <PictureFrame
            arrangement={plan.arrangement}
            gap={gap}
        >
            <CompassDiagram
                facts={facts}
                paths={paths}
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
        </PictureFrame>
    );
}
