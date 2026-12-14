/**
 * One circuit of the Fußbodenheizung as a bar (spec „Fußbodenheizung (Typ)“ → Voll).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/CircuitBar
 * @remarks
 * Value in % above, the track, „Kreis N“ or the circuit's Bezeichnung below. A belegt circuit that
 * reported fills its track from below by its level; one that has not reported shows „–“ over an
 * empty track (never 0 %); nicht belegt draws a dashed track with „–“, a circuit without valve id
 * „–“ over a plain track. Outside the selected zone the bar is dimmed. Only shown, never written.
 * A circuit whose Ventilzustand reports a Meldung (`Circuit.message`) carries the Störungsmarke at
 * the top of its track, named by the Meldung's text; it lies over the track and takes no room, so
 * the plan stays as it is.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): the value as Werttext (the widget's text colour), dashed
 * outline and label in the Neutralstufe; the track stands as the Erhöhte Fläche of the first level,
 * without a line (ADR-0124 Nachtrag 2026-11-29 design review). The fill of an open circuit is a
 * measured value, not a Tönung: the Werttext of the track it lies on, stepped against that level
 * (ADR-0124 Nachtrag 2026-11-29 „the warm tone leaves the family“). The Störungsmarke takes the
 * Meldungsfarbe of a free-standing triangle on the first level (`messageSignColor`, ADR-0124 Nr. 4).
 *
 * What the bars show for the circuits — one bar each, a label of at most the longest default label
 * before its ellipsis — is the plan's input through {@link circuitBarsShown} (ADR-0122 Nachtrag
 * 2026-11-29 K7: data, no sizes).
 */
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { messageSignColor } from '@/widgets/families/heating/shared/tones';
import WarningTriangle from '@/widgets/families/shared/WarningTriangle';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useWerttext } from '@/widgets/families/shared/neutralSurface';
import { formatReading, NO_VALUE } from '@/widgets/families/heating/shared/readingFormat';
import { MIN_GRAPHIC_CONTRAST } from '@/widgets/families/shared/colorStepping';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { translate } from '@/core/util/translate';
import type { Circuit } from './floorCircuits';
import {
    FLOOR_HEATING_DIMMED_OPACITY,
    type FloorHeatingShapeInput,
    type FloorHeatingSizes,
} from './floorHeatingStages';

/**
 * What the circuit bars show for these circuits (data, no sizes): one bar per circuit and, as the
 * widest label the plan counts, the default label of the last circuit („Kreis 12“) — a longer
 * Bezeichnung ends with an ellipsis.
 *
 * @param circuits - The circuits, in circuit order.
 * @returns The number of bars and the characters of the widest label.
 */
export function circuitBarsShown(
    circuits: readonly Circuit[],
): Required<Pick<FloorHeatingShapeInput, 'circuits' | 'labelChars'>> {
    return {
        circuits: circuits.length,
        labelChars: translate('heating_kreis', String(circuits.length)).length,
    };
}

/** Props of {@link CircuitBar}. */
export interface CircuitBarProps {
    readonly circuit: Circuit;
    /** Outside the selected zone: drawn dimmed. */
    readonly dimmed: boolean;
    /** The host language. */
    readonly lang: string;
    /** The sizes of the layout, from the plan. */
    readonly sizes: FloorHeatingSizes;
}

/**
 * One circuit's bar.
 *
 * @param props - Component props, see {@link CircuitBarProps}.
 * @param props.circuit - The circuit.
 * @param props.dimmed - Whether it lies outside the selected zone.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes of the layout.
 * @returns The bar.
 */
export default function CircuitBar({ circuit, dimmed, lang, sizes }: CircuitBarProps): ReactElement {
    const theme = useTheme();
    const quiet = neutralColors(theme);
    // The fill lies on the track, the first level of the Erhöhte Fläche, and stands on it as a graphic.
    const fillColor = useWerttext('first', MIN_GRAPHIC_CONTRAST);
    const reducedMotion = useReducedMotion();
    const { design } = sizes;
    const { state, level, message } = circuit;
    const reported = state === 'open' || state === 'closed';
    const filled = reported || state === 'noValue';

    return (
        <Box
            data-heating-circuit={circuit.m}
            data-state={state}
            data-heating-circuit-dimmed={dimmed ? '' : undefined}
            sx={{
                flex: '1 1 0',
                minWidth: 0,
                maxWidth: design.barWidth,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                gap: design.barTextGapUnits,
                opacity: dimmed ? FLOOR_HEATING_DIMMED_OPACITY : 1,
                transition: reducedMotion ? 'none' : 'opacity 0.3s',
            }}
        >
            <Typography
                component="span"
                data-heating-circuit-value=""
                sx={{
                    fontSize: design.barValue,
                    lineHeight: `${design.barValueLine}px`,
                    fontWeight: 600,
                    textAlign: 'center',
                    whiteSpace: 'nowrap',
                }}
            >
                {reported && level !== undefined ? formatReading(level, 'percent', lang) : NO_VALUE}
            </Typography>
            <Box
                data-heating-circuit-track=""
                sx={{
                    position: 'relative',
                    flex: 1,
                    minHeight: design.barTrack,
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                    borderRadius: `${design.barRadius}px`,
                    // Nicht belegt keeps its dashed 2:1 line and no surface; any other track stands as the
                    // Erhöhte Fläche, without a line.
                    ...(state === 'unassigned'
                        ? { border: 1, borderStyle: 'dashed', borderColor: quiet.line }
                        : { bgcolor: quiet.raised.first.surface }),
                }}
            >
                {filled ? (
                    <Box
                        data-heating-circuit-fill=""
                        // Inline style, not sx: the fill is continuous and emotion would mint a class per value
                        style={{ height: `${reported ? Math.min(100, Math.max(0, level ?? 0)) : 0}%` }}
                        sx={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            bottom: 0,
                            bgcolor: fillColor,
                            transition: reducedMotion ? 'none' : 'height 0.3s',
                        }}
                    />
                ) : null}
                {message ? (
                    <Box
                        sx={{
                            position: 'absolute',
                            top: design.barSignInset,
                            left: 0,
                            right: 0,
                            display: 'flex',
                            justifyContent: 'center',
                        }}
                    >
                        <WarningTriangle
                            width={design.barSign}
                            height={design.barSignHeight}
                            color={messageSignColor(theme, message.level, 'first')}
                            label={message.text}
                            data-heating-circuit-sign=""
                        />
                    </Box>
                ) : null}
            </Box>
            <Typography
                component="span"
                data-heating-circuit-label=""
                noWrap
                sx={{
                    fontSize: design.barLabel,
                    lineHeight: `${design.barLabelLine}px`,
                    textAlign: 'center',
                    color: quiet.label,
                }}
            >
                {circuit.label}
            </Typography>
        </Box>
    );
}
