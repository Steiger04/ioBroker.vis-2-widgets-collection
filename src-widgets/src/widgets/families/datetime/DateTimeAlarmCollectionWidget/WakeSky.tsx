/**
 * The Weckhimmel on the card of a Wecker: the sky it will ring under, over a dark land (ADR-0136 Nachtrag 2026-12-13).
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/WakeSky
 * @remarks
 * It lies over the whole card, header and footer included, beneath everything else, and follows what stands on it:
 * quiet and dark enough down to the lowest line of text, then the light of the hour, then the horizon with the
 * Wochentag keys on the ground below it; without keys the land is a narrow strip at the bottom. Plain gradients and
 * one drawing of the ridges, no filter, no blending and no animation: a wall tablet paints it once per change.
 * Decoration, so nothing is read out.
 */
import { Box } from '@mui/material';
import { useId, useLayoutEffect, useState, type ReactElement, type RefObject } from 'react';
import { createPortal } from 'react-dom';

import { wakeSkyAt } from '@/widgets/families/datetime/shared/wakeSky';

/** The sun over the land it rings in. */
export interface WakeSun {
    /** Its height in degrees. */
    readonly height: number;
    /** The time of day in minutes after midnight: where it stands from the morning side to the evening side. */
    readonly minutes: number;
}

/** Where the parts on the card leave room for the sky, in px from its top. */
interface SkyPlaces {
    /** The lower edge of the lowest text on the sky. */
    readonly text: number;
    /** The horizon. */
    readonly horizon: number;
    /** The card. */
    readonly width: number;
    readonly height: number;
    /** What is written on the sky: no star stands beside a digit, where it would read as a dot. */
    readonly written: readonly Written[];
}

/** The box of a text on the sky. */
interface Written {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
}

/** What is written or operated on the sky. */
const WRITTEN = [
    'data-datetime-wheel',
    'data-datetime-alarm-time',
    'data-datetime-alarm-name',
    'data-datetime-alarm-days',
    'data-datetime-alarm-next',
    'data-datetime-weekday-keys',
    'role="switch"',
]
    .map(mark => `[${mark}]`)
    .join(', ');

/** The room a star keeps to it, in px. */
const STAR_ROOM = 5;

/** The ridges, in a box 1000 wide: how far each point lies over the horizon, in parts of its own height. */
const ridgeOf = (y: (x: number) => number): string => {
    const points: string[] = [];
    for (let x = 0; x <= 1000; x += 20) {
        points.push(`${x} ${(100 * (1 - y(x / 1000))).toFixed(1)}`);
    }
    return `M${points.join('L')}`;
};
const RIDGES = {
    far: ridgeOf(x => 0.58 + 0.24 * Math.sin(7.1 * x + 0.7) + 0.12 * Math.sin(17 * x + 2) + 0.05 * Math.sin(41 * x)),
    near: ridgeOf(x => 0.34 + 0.2 * Math.sin(5.2 * x - 1.3) + 0.05 * Math.sin(13 * x + 1)),
} as const;

/** The stars: across and down the sky as parts of it, and how bright each is. */
const STARS = Array.from({ length: 70 }, (_star, index) => ({
    x: (0.31 + index * 0.618034) % 1,
    y: (0.07 + index * 0.754878) % 1,
    light: 0.35 + 0.65 * ((0.2 + index * 0.569840291) % 1),
}));

/** A colour with an alpha, for a gradient that fades into nothing of its own hue. */
const faded = (color: string, alpha: number): string =>
    `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;

/** Where the sky has its room: measured on the card, in its own px whatever scale the view is shown in. */
function usePlaces(
    card: HTMLElement | null,
    text: RefObject<HTMLElement | null>,
    ground: RefObject<HTMLElement | null>,
): SkyPlaces | undefined {
    const [places, setPlaces] = useState<SkyPlaces>();
    // After every drawing of the face: whatever moved its parts drew it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useLayoutEffect(() => {
        if (!card) {
            return;
        }
        const frame = card.getBoundingClientRect();
        const scale = card.offsetWidth ? frame.width / card.offsetWidth : 1;
        const down = (y: number): number => Math.round((y - frame.top) / (scale || 1));
        const height = card.offsetHeight;
        const width = card.offsetWidth;
        const textEnd = text.current ? down(text.current.getBoundingClientRect().bottom) : height;
        const keys = ground.current ? down(ground.current.getBoundingClientRect().top) : undefined;
        // On the ground stand the keys; without them it is what lies beneath the texts.
        const horizon = keys ?? Math.round(textEnd + 0.62 * Math.max(0, height - textEnd));
        const across = (x: number): number => Math.round((x - frame.left) / (scale || 1));
        const written = [...card.querySelectorAll(WRITTEN)].map(element => {
            const box = element.getBoundingClientRect();
            return { left: across(box.left), right: across(box.right), top: down(box.top), bottom: down(box.bottom) };
        });
        const next = { text: textEnd, horizon, width, height, written };
        // Measured, not derived: only the drawn card knows where its parts lie; the same places draw nothing anew.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPlaces(last => (JSON.stringify(last) === JSON.stringify(next) ? last : next));
    });
    return places;
}

/** Before the card is measured. */
const NOWHERE: SkyPlaces = { text: 0, horizon: 0, width: 0, height: 0, written: [] };

/** The stars beside what is written, in px of the card. */
const starsBeside = ({ text, width, written }: SkyPlaces): { x: number; y: number; light: number }[] =>
    STARS.map(star => ({ x: Math.round(star.x * width), y: Math.round(star.y * text), light: star.light })).filter(
        ({ x, y }) =>
            !written.some(
                box =>
                    x > box.left - STAR_ROOM &&
                    x < box.right + STAR_ROOM &&
                    y > box.top - STAR_ROOM &&
                    y < box.bottom + STAR_ROOM,
            ),
    );

/** Props of {@link WakeSky}. */
export interface WakeSkyProps {
    readonly sun: WakeSun;
    /** The card it lies on: the widget's, or the paper of its Mini-Dialog. */
    readonly card: HTMLElement | null;
    /** What stands lowest on the sky. */
    readonly text: RefObject<HTMLElement | null>;
    /** What stands on the ground, where anything does. */
    readonly ground: RefObject<HTMLElement | null>;
}

/**
 * The Weckhimmel.
 *
 * @param props - See {@link WakeSkyProps}.
 * @param props.sun - The sun at the moment it rings.
 * @param props.card - The card it lies on.
 * @param props.text - What stands lowest on the sky.
 * @param props.ground - What stands on the ground.
 * @returns The sky, in the card.
 */
export default function WakeSky({ sun, card, text, ground }: WakeSkyProps): ReactElement | null {
    const id = useId();
    const places = usePlaces(card, text, ground);
    if (!card) {
        return null;
    }
    const sky = wakeSkyAt(sun.height);
    const { text: textEnd, horizon, width, height } = places ?? NOWHERE;
    const strip = Math.max(0, horizon - textEnd);
    const ridge = Math.max(6, Math.min(34, 0.42 * strip));
    const across = 0.5 + (sun.minutes - 720) / 1440;
    const radius = Math.min(34, 0.34 * strip);
    // Half up at the horizon; higher than a few degrees it stands over the picture and only its light is there.
    const rise = Math.min(strip - 1.3 * radius, ((sun.height + 0.8) / 3.4) * radius);
    const disc = sun.height > -1.6 && radius > 3 ? Math.max(0, Math.min(1, (12 - sun.height) / 3)) : 0;

    return createPortal(
        <Box
            aria-hidden
            data-datetime-wake-sky=""
            sx={{
                position: 'absolute',
                inset: 0,
                zIndex: -1,
                overflow: 'hidden',
                borderRadius: 'inherit',
                pointerEvents: 'none',
                // Beneath the contents of the card, over what the card paints.
                '*:has(> &)': { position: 'relative', isolation: 'isolate' },
            }}
            style={{
                background: places
                    ? `linear-gradient(180deg, ${sky.top} 0px, ${sky.mid} ${textEnd}px, ${sky.low} ${horizon}px)`
                    : undefined,
            }}
        >
            {places ? (
                <>
                    {sky.stars > 0
                        ? starsBeside(places).map(({ x, y, light }) => (
                              <span
                                  key={`${x} ${y}`}
                                  style={{
                                      position: 'absolute',
                                      left: x,
                                      top: y,
                                      width: light > 0.8 ? 2 : 1,
                                      height: light > 0.8 ? 2 : 1,
                                      borderRadius: '50%',
                                      background: '#ffffff',
                                      opacity: light * sky.stars,
                                  }}
                              />
                          ))
                        : null}
                    <div
                        style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: textEnd,
                            height: strip,
                            background: `radial-gradient(${(0.55 * width).toFixed(0)}px ${strip}px at ${(100 * across).toFixed(1)}% 100%, ${sky.glow}, ${faded(sky.glow, 0.45)} 45%, ${faded(sky.glow, 0)})`,
                        }}
                    />
                    {disc > 0 ? (
                        <div
                            data-datetime-wake-sun=""
                            style={{
                                position: 'absolute',
                                left: across * width - radius,
                                top: horizon - rise - radius,
                                width: 2 * radius,
                                height: 2 * radius,
                                borderRadius: '50%',
                                background: 'radial-gradient(closest-side, #fffdf2 60%, #ffeec4)',
                                boxShadow: `0 0 ${radius}px ${faded('#fff0c8', 0.8)}`,
                                opacity: disc,
                            }}
                        />
                    ) : null}
                    <svg
                        viewBox="0 0 1000 100"
                        preserveAspectRatio="none"
                        style={{ position: 'absolute', left: 0, top: horizon - ridge, width: '100%', height: ridge }}
                    >
                        <defs>
                            <linearGradient
                                id={`${id}far`}
                                x2="0"
                                y2="1"
                            >
                                <stop stopColor={sky.far} />
                                <stop
                                    offset="1"
                                    stopColor={sky.ground}
                                />
                            </linearGradient>
                        </defs>
                        <path
                            d={`${RIDGES.far}L1000 100L0 100Z`}
                            fill={`url(#${id}far)`}
                        />
                        <path
                            d={`${RIDGES.near}L1000 100L0 100Z`}
                            fill={sky.ground}
                        />
                    </svg>
                    <div
                        style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            top: horizon - 1,
                            height: height - horizon + 2,
                            background: sky.ground,
                        }}
                    />
                </>
            ) : null}
        </Box>,
        card,
    );
}
