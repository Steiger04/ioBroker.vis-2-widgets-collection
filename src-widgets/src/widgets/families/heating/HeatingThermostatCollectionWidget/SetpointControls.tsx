/**
 * The Raumthermostat's set-point controls: the ring of the dial, holding the ± buttons of the
 * Heizzone (`widgets/families/heating/shared/SetpointStepButton`) below its centre (stage-1 spec „Bedienen → Sollwert“).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/SetpointControls
 * @remarks
 * The ring draws the scale (`widgets/families/heating/shared/setpointScale`) with its ticks, the track and the arc up to
 * the shown value and its handle. Dragging along the ring shows the value under the pointer
 * (`onPreview`) and hands it over once on release (`onCommit`); a cancelled pointer writes nothing.
 * The ring is a slider for the keyboard: the arrow keys step like ±. While the ring is off (the
 * set-point has not reported yet) it neither reacts nor takes the focus; ± are disabled then.
 * Ring (arc, handle, track) and ± take the Bedienakzent (`widgets/families/shared/accentColors`, ADR-0124 Nachtrag
 * 2026-11-27): a setting, not a state, so the ring looks the same with a window open.
 *
 * The scale labels always show (ADR-0122 Nachtrag 2026-11-29 „ring numbers always“) at the plan's
 * size: where they keep 11 px on a smaller ring, the plan's box is wider than the ring — the SVG's
 * view widens around the ring's 320 units by that margin, the labels stand in their band beyond the
 * ticks, grown with their size, and the centre and ± keep to the ring.
 */
import { Box, useTheme } from '@mui/material';
import { useRef, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from 'react';

import { useReducedMotion } from '@/widgets/families/shared/motion';
import {
    fractionOf,
    RING_START,
    RING_SWEEP,
    valueAtAngle,
    type SetpointScale,
} from '@/widgets/families/heating/shared/setpointScale';
import { accentColors } from '@/widgets/families/shared/accentColors';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { translate } from '@/lib/translate';
import { DIAL_LABELS } from './thermostatStages';

/** The SVG's coordinate box and the ring's geometry in it (the design's). */
const VIEW = 320;
const CENTRE = VIEW / 2;
const RADIUS = 118;
const STROKE = 14;
/** The ring takes a pointer between these distances from the centre. */
const GRAB = { inner: 92, outer: 158 } as const;

/** A point on a circle around the centre. */
const pointAt = (degrees: number, radius: number): [number, number] => {
    const angle = (degrees * Math.PI) / 180;
    return [CENTRE + radius * Math.cos(angle), CENTRE + radius * Math.sin(angle)];
};

/** The angle of a value on the ring. */
const angleOf = (value: number, scale: SetpointScale): number => RING_START + fractionOf(value, scale) * RING_SWEEP;

/**
 * The ticks: one per whole degree, a long one with its label per multiple of five.
 *
 * @param scale - The set-point's scale.
 * @param labelRadius - The labels' centre from the ring's centre, in the ring's units.
 * @returns The minor and major ticks' paths and the labels' points.
 */
function ticksOf(
    scale: SetpointScale,
    labelRadius: number,
): { minor: string; major: string; labels: [number, number, number][] } {
    let minor = '';
    let major = '';
    const labels: [number, number, number][] = [];
    for (let degree = Math.ceil(scale.min); degree <= Math.floor(scale.max); degree++) {
        const angle = angleOf(degree, scale);
        const big = degree % 5 === 0;
        const [x1, y1] = pointAt(angle, big ? 134 : 136);
        const [x2, y2] = pointAt(angle, big ? DIAL_LABELS.ticksOuter : 141);
        const segment = `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
        if (big) {
            major += segment;
            const [x, y] = pointAt(angle, labelRadius);
            labels.push([degree, x, y]);
        } else {
            minor += segment;
        }
    }
    return { minor, major, labels };
}

/** Props of {@link SetpointDial}. */
export interface SetpointDialProps {
    /** The dial's box in px: the ring and its scale labels. */
    readonly size: number;
    readonly scale: SetpointScale;
    /** The shown set-point; none draws no arc and no handle. */
    readonly value: number | undefined;
    /** Off: the ring neither reacts nor takes the focus. */
    readonly disabled: boolean;
    /** Shows a value while dragging; `undefined` ends the preview. */
    readonly onPreview: (value: number | undefined) => void;
    /** Takes the value on release. */
    readonly onCommit: (value: number) => void;
    /** Steps like ± (the arrow keys). */
    readonly onStep: (direction: 'down' | 'up') => void;
    /** The centre: set-point and actual temperature. */
    readonly children: ReactNode;
    /** The ± below the centre; none for a set-point that is not writable. */
    readonly buttons: ReactNode;
    /** The gap between set-point and actual temperature in the centre, in spacing units. */
    readonly gap: number;
    /**
     * The plan's layout in px: the ring's edge (centred in the box), the scale labels' size, the
     * centre's bottom padding, ± from the ring's bottom edge and their gap.
     */
    readonly layout: {
        readonly ring: number;
        readonly labelFont: number;
        readonly padding: number;
        readonly stepsBottom: number;
        readonly stepsGap: number;
    };
}

/**
 * The dial: ring, centre and ±.
 *
 * @param props - Component props, see {@link SetpointDialProps}.
 * @param props.size - The dial's box in px.
 * @param props.scale - The set-point's scale.
 * @param props.value - The shown set-point.
 * @param props.disabled - Whether the ring is off.
 * @param props.onPreview - Shows a value while dragging.
 * @param props.onCommit - Takes the value on release.
 * @param props.onStep - Steps like ±.
 * @param props.children - The centre.
 * @param props.buttons - The ± below the centre.
 * @param props.gap - The gap in the centre.
 * @param props.layout - The plan's layout of centre and ±.
 * @returns The dial.
 */
export function SetpointDial({
    size,
    scale,
    value,
    disabled,
    onPreview,
    onCommit,
    onStep,
    children,
    buttons,
    gap,
    layout,
}: SetpointDialProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    const reducedMotion = useReducedMotion();
    // The value under the pointer while a drag runs; none while no drag runs.
    const dragRef = useRef<number | undefined>(undefined);
    const interactive = !disabled && buttons != null;
    // The ring's px per unit, and the margin the box leaves around the ring's 320 units for the labels.
    const perUnit = layout.ring / VIEW;
    const margin = (size / perUnit - VIEW) / 2;
    const marginPx = (size - layout.ring) / 2;
    const view = VIEW + 2 * margin;
    const labelFont = layout.labelFont / perUnit;

    const valueAt = (event: PointerEvent<SVGSVGElement>, strict: boolean): number | undefined => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            return undefined;
        }
        const x = ((event.clientX - rect.left) / rect.width) * view - margin - CENTRE;
        const y = ((event.clientY - rect.top) / rect.height) * view - margin - CENTRE;
        const distance = Math.hypot(x, y);
        if (strict && (distance < GRAB.inner || distance > GRAB.outer)) {
            return undefined;
        }
        return valueAtAngle((Math.atan2(y, x) * 180) / Math.PI, scale);
    };

    const onPointerDown = (event: PointerEvent<SVGSVGElement>): void => {
        if (!interactive) {
            return;
        }
        const next = valueAt(event, true);
        if (next === undefined) {
            return;
        }
        event.currentTarget.setPointerCapture?.(event.pointerId);
        dragRef.current = next;
        onPreview(next);
    };
    const onPointerMove = (event: PointerEvent<SVGSVGElement>): void => {
        if (dragRef.current === undefined) {
            return;
        }
        const next = valueAt(event, false);
        if (next !== undefined && next !== dragRef.current) {
            dragRef.current = next;
            onPreview(next);
        }
    };
    const onPointerUp = (): void => {
        const committed = dragRef.current;
        dragRef.current = undefined;
        onPreview(undefined);
        if (committed !== undefined) {
            onCommit(committed);
        }
    };
    const onPointerCancel = (): void => {
        dragRef.current = undefined;
        onPreview(undefined);
    };
    const onKeyDown = (event: KeyboardEvent<SVGSVGElement>): void => {
        if (!interactive) {
            return;
        }
        if (event.key === 'ArrowUp' || event.key === 'ArrowRight') {
            event.preventDefault();
            onStep('up');
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') {
            event.preventDefault();
            onStep('down');
        }
    };

    // The labels' centre beyond the ticks, the band grown with their size over the design's.
    const ticks = ticksOf(scale, DIAL_LABELS.ticksOuter + (DIAL_LABELS.centre / DIAL_LABELS.font) * labelFont);
    const accent = accentColors(theme);
    const circumference = 2 * Math.PI * RADIUS;
    const sweep = (RING_SWEEP / 360) * circumference;
    const shown = value === undefined ? undefined : fractionOf(value, scale);
    const [hx, hy] = value === undefined ? [0, 0] : pointAt(angleOf(value, scale), RADIUS);
    const transition = reducedMotion ? 'none' : 'stroke 0.3s';

    return (
        <Box
            data-heating-dial=""
            sx={{ position: 'relative', width: size, height: size, mx: 'auto', flex: 'none' }}
        >
            <svg
                viewBox={`${-margin} ${-margin} ${view} ${view}`}
                role="slider"
                aria-label={translate('heating_soll_ring')}
                aria-valuemin={scale.min}
                aria-valuemax={scale.max}
                aria-valuenow={value}
                aria-disabled={!interactive}
                tabIndex={interactive ? 0 : -1}
                data-heating-ring=""
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                onKeyDown={onKeyDown}
                style={{
                    display: 'block',
                    width: size,
                    height: size,
                    overflow: 'visible',
                    touchAction: interactive ? 'none' : 'auto',
                    cursor: interactive ? 'grab' : 'default',
                    outlineColor: theme.palette.primary.main,
                }}
            >
                <path
                    d={ticks.minor}
                    style={{
                        fill: 'none',
                        stroke: quiet.tick,
                        strokeWidth: 1.5,
                        strokeLinecap: 'round',
                        opacity: 0.45,
                    }}
                />
                <path
                    d={ticks.major}
                    style={{
                        fill: 'none',
                        stroke: quiet.tick,
                        strokeWidth: 2,
                        strokeLinecap: 'round',
                    }}
                />
                {ticks.labels.map(([degree, x, y]) => (
                    <text
                        key={degree}
                        x={x}
                        y={y}
                        style={{
                            fill: quiet.label,
                            // In the ring's units: the plan's size in px over the ring's px per unit.
                            fontSize: `${labelFont}px`,
                            textAnchor: 'middle',
                            dominantBaseline: 'central',
                        }}
                    >
                        {degree}
                    </text>
                ))}
                <circle
                    cx={CENTRE}
                    cy={CENTRE}
                    r={RADIUS}
                    transform={`rotate(${RING_START} ${CENTRE} ${CENTRE})`}
                    style={{
                        fill: 'none',
                        stroke: accent.surface,
                        strokeWidth: STROKE,
                        strokeLinecap: 'round',
                        strokeDasharray: `${sweep.toFixed(2)} ${circumference.toFixed(2)}`,
                    }}
                />
                {shown === undefined ? null : (
                    <>
                        <circle
                            data-heating-arc=""
                            cx={CENTRE}
                            cy={CENTRE}
                            r={RADIUS}
                            transform={`rotate(${RING_START} ${CENTRE} ${CENTRE})`}
                            style={{
                                fill: 'none',
                                stroke: accent.line,
                                strokeWidth: STROKE,
                                strokeLinecap: 'round',
                                strokeDasharray: `${(shown * sweep).toFixed(2)} ${circumference.toFixed(2)}`,
                                transition,
                            }}
                        />
                        <circle
                            cx={hx}
                            cy={hy}
                            r={11}
                            style={{
                                fill: theme.palette.background.paper,
                                stroke: accent.line,
                                strokeWidth: 4,
                                transition,
                            }}
                        />
                    </>
                )}
            </svg>
            <Box
                sx={{
                    position: 'absolute',
                    // The centre keeps to the ring, inside the labels' margin.
                    inset: `${marginPx}px`,
                    pb: `${layout.padding}px`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap,
                    pointerEvents: 'none',
                }}
            >
                {children}
            </Box>
            {buttons == null ? null : (
                <Box
                    sx={{
                        position: 'absolute',
                        left: `${marginPx}px`,
                        right: `${marginPx}px`,
                        bottom: `${marginPx + layout.stepsBottom}px`,
                        display: 'flex',
                        justifyContent: 'center',
                        gap: `${layout.stepsGap}px`,
                    }}
                >
                    {buttons}
                </Box>
            )}
        </Box>
    );
}
