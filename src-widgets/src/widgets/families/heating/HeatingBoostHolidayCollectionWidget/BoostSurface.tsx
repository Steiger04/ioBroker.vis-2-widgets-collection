/**
 * The Boost surface of Boost und Urlaub: an Erhöhte Fläche with the ring, the duration pills and the
 * button (stage-3 spec „Boost und Urlaub (Typ)“, „Farbregel“; ADR-0124 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/BoostSurface
 * @remarks
 * Draws what the content hands it, writes nothing itself:
 * - **Ring** in the Werttext on a second-level track: while Boost runs with a known remaining time it
 *   shows that time and the share of the full circle left (a progress bar with its time as text);
 *   while Boost runs without one the circle is full and names Boost; while it does not run the track
 *   stays empty and shows the duration a start would take, else „–“.
 * - **Pills** (`widgets/families/shared/PillRow`): the chosen one in the Bedienakzent; locked while Boost runs or
 *   a start is being written. Without pills and with a start, the note „Dauer wie am Gerät eingestellt“.
 * - **Button** „Boost starten“ / „Boost beenden“ in the Bedienakzent; none where neither may be written.
 *
 * Sizes come from the type's plan (`boostHolidayStages`); the surface sets none of its own.
 */
import { Box, ButtonBase, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import PillRow, { type Pill } from '@/widgets/families/shared/PillRow';
import { NO_VALUE } from '@/widgets/families/heating/shared/readingFormat';
import { durationClockText } from '@/widgets/families/shared/timeFormat';
import { MIN_GRAPHIC_CONTRAST } from '@/widgets/families/shared/colorStepping';
import type { PillSizes } from '@/widgets/families/shared/pillSizes';
import type { BoostSizes } from './boostHolidayStages';

/** The ring: what it counts. */
export type BoostRing =
    /** Boost runs with a known remaining time, out of its full circle (ms). */
    | { readonly kind: 'counting'; readonly remaining: number; readonly full: number }
    /** Boost runs without a known remaining time. */
    | { readonly kind: 'running' }
    /** Boost does not run; the duration a start would take (ms), where known. */
    | { readonly kind: 'idle'; readonly duration?: number };

/** Props of {@link BoostSurface}. */
export interface BoostSurfaceProps {
    readonly ring: BoostRing;
    /** The duration pills; none without a writable Boost-Dauer. */
    readonly pills?: readonly Pill[];
    /** Shows the note „Dauer wie am Gerät eingestellt“ (a start without pills). */
    readonly deviceDuration: boolean;
    /** The button: its label and its action; none where the surface only shows. */
    readonly button?: { readonly label: string; readonly onClick?: () => void; readonly key: 'start' | 'end' };
    /** The translated title and texts. */
    readonly texts: { readonly title: string; readonly running: string; readonly note: string; readonly pills: string };
    readonly sizes: BoostSizes;
    readonly pillSizes: PillSizes;
    /** Takes the whole width (gestapelt) instead of its planned width (nebeneinander). */
    readonly stretch?: boolean;
}

/**
 * What the ring says: the remaining time of a counting Boost, the text of a Boost running without one,
 * the duration a start would take, else „–“ — also the value of Einfach's Boost row.
 *
 * @param ring - What the ring counts.
 * @param running - The text of a Boost without a known remaining time.
 * @returns The text.
 */
export function ringText(ring: BoostRing, running: string): string {
    if (ring.kind === 'counting') {
        return durationClockText(ring.remaining);
    }
    if (ring.kind === 'running') {
        return running;
    }
    return ring.duration === undefined ? NO_VALUE : durationClockText(ring.duration);
}

/** The ring's circle in a 100-unit box: its radius leaves room for the stroke. */
const RING_VIEW = 100;

/**
 * The ring with the remaining time (or the duration a start takes) inside it.
 *
 * @param props - Component props.
 * @param props.ring - What it counts.
 * @param props.running - The text of a Boost without a known remaining time.
 * @param props.sizes - The surface's sizes.
 * @returns The ring.
 */
function Ring({ ring, running, sizes }: { ring: BoostRing; running: string; sizes: BoostSizes }): ReactElement {
    const quiet = useNeutralColors();
    // The arc lies on the track (second level) and stands on it as a graphic; the time on the surface.
    const arc = useWerttext('second', MIN_GRAPHIC_CONTRAST);
    const time = useWerttext('first');
    const track = quiet.raised.second.surface;
    const stroke = (sizes.ringStroke / sizes.ring) * RING_VIEW;
    const radius = (RING_VIEW - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    let share = 0;
    if (ring.kind === 'counting') {
        share = Math.min(1, Math.max(0, ring.remaining / ring.full));
    } else if (ring.kind === 'running') {
        share = 1;
    }
    const text = ringText(ring, running);
    const progress =
        ring.kind === 'counting'
            ? {
                  role: 'progressbar',
                  'aria-valuemin': 0,
                  'aria-valuemax': Math.round(ring.full / 1000),
                  'aria-valuenow': Math.round(ring.remaining / 1000),
                  'aria-valuetext': text,
              }
            : {};

    return (
        <Box
            data-heating-boost-ring={ring.kind}
            {...progress}
            sx={{ position: 'relative', width: sizes.ring, height: sizes.ring, flex: 'none', alignSelf: 'center' }}
        >
            <Box
                component="svg"
                viewBox={`0 0 ${RING_VIEW} ${RING_VIEW}`}
                aria-hidden
                sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)' }}
            >
                <circle
                    cx={RING_VIEW / 2}
                    cy={RING_VIEW / 2}
                    r={radius}
                    fill="none"
                    stroke={track}
                    strokeWidth={stroke}
                />
                {share > 0 ? (
                    <circle
                        data-heating-boost-arc=""
                        cx={RING_VIEW / 2}
                        cy={RING_VIEW / 2}
                        r={radius}
                        fill="none"
                        stroke={arc}
                        strokeWidth={stroke}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={circumference * (1 - share)}
                    />
                ) : null}
            </Box>
            <Box
                data-heating-boost-time=""
                sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: sizes.countdown,
                    fontWeight: 500,
                    fontVariantNumeric: 'tabular-nums',
                    color: time,
                    whiteSpace: 'nowrap',
                }}
            >
                {text}
            </Box>
        </Box>
    );
}

/**
 * The button of the surface, in the Bedienakzent.
 *
 * @param props - Component props.
 * @param props.button - Its label and action.
 * @param props.sizes - The surface's sizes.
 * @returns The button.
 */
function SurfaceButton({
    button,
    sizes,
}: {
    button: NonNullable<BoostSurfaceProps['button']>;
    sizes: BoostSizes;
}): ReactElement {
    const accent = useAccentColors();
    const reducedMotion = useReducedMotion();
    return (
        <ButtonBase
            data-heating-boost-button={button.key}
            disabled={!button.onClick}
            disableRipple={reducedMotion}
            onClick={button.onClick}
            sx={{
                height: sizes.button,
                borderRadius: `${sizes.buttonRadius}px`,
                bgcolor: accent.surface,
                color: accent.text,
                fontSize: sizes.buttonFont,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                '&:hover': { bgcolor: accent.hover },
                '&.Mui-disabled': { opacity: 0.6 },
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            {button.label}
        </ButtonBase>
    );
}

/**
 * The Boost surface.
 *
 * @param props - Component props, see {@link BoostSurfaceProps}.
 * @param props.ring - What the ring counts.
 * @param props.pills - The duration pills.
 * @param props.deviceDuration - Whether the note „Dauer wie am Gerät eingestellt“ shows.
 * @param props.button - The button.
 * @param props.texts - The translated texts.
 * @param props.sizes - The surface's sizes.
 * @param props.pillSizes - The pills' sizes.
 * @param props.stretch - Whether it takes the whole width.
 * @returns The surface.
 */
export default function BoostSurface({
    ring,
    pills,
    deviceDuration,
    button,
    texts,
    sizes,
    pillSizes,
    stretch = false,
}: BoostSurfaceProps): ReactElement {
    const quiet = useNeutralColors();
    const { label } = quiet.raised.first;
    return (
        <Box
            data-heating-surface="boost"
            sx={{
                width: stretch ? '100%' : sizes.width,
                flex: 'none',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.gapUnits,
                p: sizes.padUnits,
                borderRadius: `${sizes.radius}px`,
                bgcolor: quiet.raised.first.surface,
                minHeight: 0,
                overflow: 'hidden',
            }}
        >
            <OnRaisedSurface level="first">
                <Typography
                    component="span"
                    sx={{ fontSize: sizes.title, fontWeight: 600, color: label }}
                >
                    {texts.title}
                </Typography>
                <Ring
                    ring={ring}
                    running={texts.running}
                    sizes={sizes}
                />
                {pills?.length ? (
                    <PillRow
                        pills={pills}
                        label={texts.pills}
                        sizes={pillSizes}
                    />
                ) : null}
                {deviceDuration ? (
                    <Typography
                        component="span"
                        data-heating-boost-note=""
                        sx={{ fontSize: sizes.note, color: label, textAlign: 'center' }}
                    >
                        {texts.note}
                    </Typography>
                ) : null}
                {button ? (
                    <SurfaceButton
                        button={button}
                        sizes={sizes}
                    />
                ) : null}
            </OnRaisedSurface>
        </Box>
    );
}
