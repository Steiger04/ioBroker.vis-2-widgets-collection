/**
 * The lanes of the Lichtspur as they are drawn: the sky of the day, on it a lane for each room and the front door, the
 * hours below, and the line that shows the moment.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/LightTraceLanes
 * @remarks
 * Light is a glowing line, an open window a pale one below it, the door that is not locked a white one; where nobody
 * knows, the line is dashed, and a lane nothing is known of says why in words: an empty lane means that nothing was on
 * or open. The sky is darkened ({@link skyStops}), so all of it stands out at every hour and needs no theme colour.
 *
 * The line of the moment is a slider over all lanes, for a finger, the mouse and the keyboard. The picture itself is
 * not read aloud; each lane is said in words instead ({@link laneText}).
 */
import { Box, Slider } from '@mui/material';
import { memo, useMemo, useState, type CSSProperties, type ReactElement } from 'react';

import { ONE_LINE } from '@/widgets/families/house/shared/textLines';
import { HOUR, MINUTE } from '@/widgets/families/shared/durations';
import { UNSEEN } from '@/widgets/families/shared/LiveRegion';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { GeoPoint } from '@/widgets/families/shared/sun';
import { translate } from '@/core/util/translate';
import useElementDimensions from '@/core/util/useElementDimensions';
import { momentOf, type Lane, type Silence, type Span } from './lightTrace';
import { hourMarks, skyStops } from './lightTraceDay';
import { LEAST_LANE, wholeLanes, type LightTracePartSizes } from './lightTracePlan';
import {
    drawnStretches,
    laneName,
    laneText,
    silenceText,
    spokenMoment,
    TRACK_KINDS,
    type TrackKind,
} from './lightTraceTexts';
import type { LightTrace } from './useLightTrace';

/** How far the moment moves at a time, and with Shift or a page key. */
const STEP = { one: 5 * MINUTE, far: HOUR } as const;

/** How each kind is drawn: where its line lies in the lane, and its colour. */
const BARS: Readonly<Record<TrackKind, CSSProperties>> = {
    light: {
        top: '22%',
        height: 'min(7px, 44%)',
        background: '#ffe2a6',
        boxShadow: '0 0 10px 2px rgba(255, 176, 70, .7)',
    },
    window: { bottom: '10%', height: 'min(3px, 20%)', background: '#bfeaff' },
    door: { top: '40%', height: 'min(3px, 25%)', background: '#ffffff' },
};

/** A line where nobody knows. */
const UNKNOWN_BAR: CSSProperties = {
    height: 0,
    background: 'none',
    boxShadow: 'none',
    borderTop: '1px dashed rgba(255, 255, 255, .6)',
};

/** The part of the day a stretch nobody knows takes at least to say in it why. */
const ROOM_FOR_TEXT = 0.3;

/** Why nothing is known of a lane, and how much of the day the words have. */
interface LaneSilence {
    readonly why: Silence;
    readonly share: number;
}

/**
 * What a lane says in words instead of showing it.
 *
 * @param lane - The lane.
 * @param span - The day.
 * @returns Why nothing is known of it, and how much of the day that takes; none where there is something to show, or no
 *   room for the words.
 */
export function laneSilence(lane: Lane, span: Span): LaneSilence | undefined {
    const { start, end } = span;
    if (!lane.silent) {
        return undefined;
    }
    const ends = TRACK_KINDS.flatMap(kind => {
        const first = lane[kind]?.[0];
        return first ? [first.state === undefined ? first.to : start] : [];
    });
    const share = (Math.min(...ends) - start) / (end - start);
    return share >= ROOM_FOR_TEXT ? { why: lane.silent, share } : undefined;
}

/** The least height of a lane without its name beside it: one that speaks needs a line for it. */
const leastOf = (lane: Lane, span: Span): number => (laneSilence(lane, span) ? LEAST_LANE.text : LEAST_LANE.plain);

/** A lane. */
function LaneRow({
    lane,
    trace,
    first,
    prefix,
    font,
}: {
    lane: Lane;
    trace: LightTrace;
    first: boolean;
    /** Whether its words name it: its name stands nowhere else. */
    prefix: boolean;
    font: number;
}): ReactElement {
    const {
        span: { start, end },
    } = trace;
    const silence = laneSilence(lane, trace.span);
    const percent = (ms: number): string => `${(ms / (end - start)) * 100}%`;
    return (
        <div
            data-house-lane={lane.kind === 'room' ? lane.id : lane.kind}
            style={{
                position: 'relative',
                flex: 1,
                minHeight: leastOf(lane, trace.span),
                borderTop: `1px solid ${first ? 'transparent' : 'rgba(255, 255, 255, .1)'}`,
                boxSizing: 'border-box',
            }}
        >
            {TRACK_KINDS.map(kind =>
                drawnStretches(lane[kind] ?? [], kind)
                    // Where the words stand no line runs through them.
                    .filter(({ from, known }) => known || !silence || from > start)
                    .map(({ from, to, known }) => (
                        <span
                            key={`${kind}${from}`}
                            data-house-bar={known ? kind : `${kind}-unknown`}
                            style={{
                                position: 'absolute',
                                minWidth: 4,
                                borderRadius: known ? 9 : 0,
                                ...BARS[kind],
                                ...(known ? {} : UNKNOWN_BAR),
                                left: percent(from - start),
                                width: percent(to - from),
                            }}
                        />
                    )),
            )}
            {silence ? (
                <span
                    data-house-lane-text=""
                    style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${silence.share * 100}%`,
                        boxSizing: 'border-box',
                        paddingInline: 8,
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: font,
                        lineHeight: 1,
                        color: '#ffffff',
                    }}
                >
                    <span
                        style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', paddingBlock: 1 }}
                    >
                        {prefix ? `${laneName(lane)}: ${silenceText(silence.why)}` : silenceText(silence.why)}
                    </span>
                </span>
            ) : null}
        </div>
    );
}

/** All lanes: drawn again only when the day or what is known of it changes, not while the moment moves over them. */
const Lanes = memo(function Lanes({
    trace,
    lanes,
    prefix,
    font,
}: {
    trace: LightTrace;
    lanes: readonly Lane[];
    prefix: boolean;
    font: number;
}): ReactElement {
    return (
        <>
            {lanes.map((lane, index) => (
                <LaneRow
                    key={`${lane.kind}${lane.id}`}
                    lane={lane}
                    trace={trace}
                    first={!index}
                    prefix={prefix}
                    font={font}
                />
            ))}
        </>
    );
});

/** The lanes in words, for those who do not see them. */
const ReadLanes = memo(function ReadLanes({ trace, lang }: { trace: LightTrace; lang: string }): ReactElement {
    return (
        <ul
            data-house-lanes-read=""
            style={UNSEEN}
        >
            {trace.lanes.map(lane => (
                <li key={`${lane.kind}${lane.id}`}>{laneText(lane, trace, lang)}</li>
            ))}
        </ul>
    );
});

/** How near to an end of the day an hour stands beside its place instead of below it, as a part of the day. */
const HOUR_AT_END = 0.04;

/** The hours below the lanes. */
const Hours = memo(function Hours({
    trace: { span, zone },
    lang,
    parts,
}: {
    trace: LightTrace;
    lang: string;
    parts: LightTracePartSizes;
}): ReactElement {
    const { label } = useNeutralColors();
    return (
        <div
            aria-hidden
            data-house-hours=""
            style={{
                position: 'relative',
                flex: 'none',
                height: parts.hours,
                fontSize: parts.hour,
                fontVariantNumeric: 'tabular-nums',
                color: label,
                whiteSpace: 'nowrap',
            }}
        >
            {hourMarks(span, zone, lang).map(({ at, text }) => {
                const share = (at - span.start) / (span.end - span.start);
                return (
                    <span
                        key={at}
                        style={{
                            position: 'absolute',
                            left: `${share * 100}%`,
                            bottom: 0,
                            lineHeight: 1.25,
                            // At both ends it stays below the lanes.
                            transform: `translateX(${share < HOUR_AT_END ? 0 : share > 1 - HOUR_AT_END ? -100 : -50}%)`,
                        }}
                    >
                        {text}
                    </span>
                );
            })}
        </div>
    );
});

/** Props of {@link LightTraceLanes}. */
export interface LightTraceLanesProps {
    readonly trace: LightTrace;
    /** The moment the line shows. */
    readonly at: number;
    readonly onPick: (at: number) => void;
    /** Where the house stands; without it the sky is the same all day. */
    readonly place: GeoPoint | undefined;
    readonly lang: string;
    readonly parts: LightTracePartSizes;
    /** The width of the names beside the lanes in px; none: they do not stand there. */
    readonly names: number | undefined;
    /** The gap between the names and the lanes, in px. */
    readonly gap: number;
    /** Whether lanes there is no room for are left out and named below; else they scroll. */
    readonly wholeOnly: boolean;
}

/** The height of a line below the hours, in its font size. */
const NOTE_LINE = 1.3;

/**
 * The lanes with their names, the hours and the moment.
 *
 * @param props - Component props, see {@link LightTraceLanesProps}.
 * @param props.trace - The lanes and the day.
 * @param props.at - The moment.
 * @param props.onPick - Takes the moment the user chooses.
 * @param props.place - Where the house stands.
 * @param props.lang - The language.
 * @param props.parts - The sizes.
 * @param props.names - The width of the names.
 * @param props.gap - The gap beside them.
 * @param props.wholeOnly - Whether lanes there is no room for are left out.
 * @returns The lanes.
 */
export default function LightTraceLanes({
    trace,
    at,
    onPick,
    place,
    lang,
    parts,
    names,
    gap,
    wholeOnly,
}: LightTraceLanesProps): ReactElement {
    const { label } = useNeutralColors();
    const { span } = trace;
    const { start, end } = span;
    const [roomBox, setRoomBox] = useState<HTMLElement | null>(null);
    const room = useElementDimensions(wholeOnly ? roomBox : null).height;
    const note = Math.ceil(parts.note * NOTE_LINE);
    const { drawn: lanes, left } = useMemo(
        () =>
            wholeOnly && room !== undefined
                ? wholeLanes(trace.lanes, lane => leastOf(lane, trace.span), room - parts.hours, note)
                : { drawn: trace.lanes, left: [] },
        [wholeOnly, room, trace, parts.hours, note],
    );
    const sky = useMemo(
        () => `linear-gradient(90deg, ${skyStops({ start, end }, place).join(', ')})`,
        [start, end, place],
    );
    const { light, door } = momentOf(trace.lanes, at);
    const isOpen = (lane: Lane): boolean => (lane.kind === 'door' ? door === 'unlocked' : light.open.includes(lane));
    const share = (at - start) / (end - start);
    const leftOut = translate('house_spur_nicht_gezeigt', left.map(laneName).join(', '));
    const beside = names === undefined ? 0 : names + gap;
    return (
        <Box
            ref={setRoomBox}
            className="house-trace-room"
            sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}
        >
            <ReadLanes
                trace={trace}
                lang={lang}
            />
            <Box
                // More lanes than there is room for scroll, with their names, where none is left out.
                sx={{ flex: 1, minHeight: 0, overflowX: 'hidden', overflowY: 'auto', display: 'flex', gap: `${gap}px` }}
            >
                {names === undefined ? null : (
                    <Box
                        aria-hidden
                        sx={{
                            flex: 'none',
                            width: names,
                            minHeight: 'min-content',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                        }}
                    >
                        {lanes.map(lane => (
                            <Box
                                key={`${lane.kind}${lane.id}`}
                                data-house-lane-name=""
                                title={laneName(lane)}
                                sx={{
                                    flex: 1,
                                    minHeight: LEAST_LANE.text,
                                    display: 'flex',
                                    alignItems: 'center',
                                }}
                            >
                                <Box
                                    component="span"
                                    sx={{
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        fontSize: parts.name,
                                        lineHeight: 1.2,
                                        ...(isOpen(lane) ? { fontWeight: 600 } : { color: label }),
                                    }}
                                >
                                    {laneName(lane)}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                )}
                <Box
                    data-house-lanes=""
                    sx={{
                        position: 'relative',
                        flex: 1,
                        minWidth: 0,
                        height: '100%',
                        minHeight: lanes.length * (names === undefined ? LEAST_LANE.plain : LEAST_LANE.text),
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: `${parts.laneRadius}px`,
                        overflow: 'hidden',
                        '&:has(:focus-visible)': {
                            // Inside, where nothing cuts it off, and white: it stands out from every sky.
                            outline: '2px solid #ffffff',
                            outlineOffset: '-4px',
                        },
                    }}
                    style={{ background: sky }}
                >
                    <div
                        aria-hidden
                        style={{ display: 'contents' }}
                    >
                        <Lanes
                            trace={trace}
                            lanes={lanes}
                            prefix={names === undefined}
                            font={parts.laneText}
                        />
                    </div>
                    <Slider
                        aria-label={translate('house_spur_zeitpunkt')}
                        getAriaValueText={value => spokenMoment(trace, value, lang)}
                        min={start}
                        max={end}
                        step={STEP.one}
                        shiftStep={STEP.far}
                        value={at}
                        onChange={(_event, value) => onPick(value)}
                        track={false}
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            p: '0 !important',
                            color: '#ffffff',
                            cursor: 'ew-resize',
                            // A finger that moves up or down scrolls the page.
                            touchAction: 'pan-y',
                            '& .MuiSlider-rail': { display: 'none' },
                            '& .MuiSlider-thumb': {
                                width: 3,
                                height: '100%',
                                borderRadius: 0,
                                // The whole line stands on the lanes, and now a little before their end: on a light
                                // card it would be taken for a part of that.
                                left: 'clamp(2px, var(--at), calc(100% - 5px)) !important',
                                transition: 'none',
                                '&::before, &::after': { display: 'none' },
                                '&:hover, &.Mui-focusVisible, &.Mui-active': { boxShadow: 'none' },
                            },
                        }}
                        style={{ '--at': `${share * 100}%` } as CSSProperties}
                    />
                </Box>
            </Box>
            <div style={{ flex: 'none', marginInlineStart: beside }}>
                <Hours
                    trace={trace}
                    lang={lang}
                    parts={parts}
                />
            </div>
            {left.length ? (
                <Box
                    // Read aloud they are with the lanes.
                    aria-hidden
                    data-house-left-out=""
                    title={leftOut}
                    sx={{
                        ...ONE_LINE,
                        flex: 'none',
                        height: note,
                        fontSize: parts.note,
                        lineHeight: NOTE_LINE,
                        color: label,
                    }}
                >
                    {leftOut}
                </Box>
            ) : null}
        </Box>
    );
}
