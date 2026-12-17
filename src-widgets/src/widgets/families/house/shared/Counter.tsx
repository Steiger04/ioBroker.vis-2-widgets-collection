/**
 * A counter of a house widget: a button with a symbol, what it speaks of and what it says, that shows it in the picture.
 *
 * @module widgets/families/house/shared/Counter
 */
import { Box, ButtonBase, type SvgIconProps } from '@mui/material';
import type { ComponentType, ReactElement } from 'react';

import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { SCALE_BOUNDS } from '@/widgets/families/shared/scaleRule';
import type { CounterLayout, CounterSizes } from './counterPlan';
import FittingText from './FittingText';
import { ONE_LINE, textEms } from './textLines';

/** What a counter says. */
export interface CounterTexts {
    /** What it speaks of, with what is not certain of it: „Fenster · 1 nicht lesbar“. */
    readonly label: string;
    /** What it speaks of alone. */
    readonly name: string;
    readonly value: string;
    /** {@link value} in few characters. */
    readonly short: string;
    /** Whether something of it is not certain. */
    readonly unsure: boolean;
    /** {@link label} in ever fewer words, for where it has no room; without them label and value end with an ellipsis. */
    readonly shorterLabels?: readonly string[];
    /** {@link value} between itself and {@link short}. */
    readonly shorterValue?: string;
}

/** The size at which a text has room in the element around it, between the least one and its own. */
const fontInRoom = (text: string, font: number): string =>
    `max(${SCALE_BOUNDS.minText}px, min(${font}px, 100cqw / ${textEms(text).toFixed(2)}))`;

/** Props of {@link Counter}. */
export interface CounterProps {
    readonly counter: CounterTexts;
    readonly Icon: ComponentType<SvgIconProps>;
    readonly sizes: CounterSizes;
    /** How it stands, and with which words. */
    readonly layout: CounterLayout;
    /** Whether what it speaks of is shown. */
    readonly pressed: boolean;
    /** Shows it, or no more; none while there is nothing of it to show. */
    readonly onPress: (() => void) | undefined;
}

/**
 * A counter.
 *
 * @param props - Component props, see {@link CounterProps}.
 * @param props.counter - What it says.
 * @param props.Icon - Its symbol.
 * @param props.sizes - The sizes.
 * @param props.layout - How it stands, and with which words.
 * @param props.layout.counters - How it stands.
 * @param props.layout.words - With which words.
 * @param props.pressed - Whether what it speaks of is shown.
 * @param props.onPress - Shows it, or no more.
 * @returns The counter.
 */
export default function Counter({
    counter,
    Icon,
    sizes: parts,
    layout: { counters: form, words },
    pressed,
    onPress,
}: CounterProps): ReactElement {
    const neutral = useNeutralColors();
    const accent = useAccentColors();
    const reducedMotion = useReducedMotion();
    const werttext = useWerttext();
    const label = pressed ? accent.text : neutral.label;
    const stacked = form === 'stacked';
    const short = words === 'short';
    const { shorterLabels, shorterValue } = counter;
    const fits = !!shorterLabels;
    const said = `${counter.label}: ${counter.value}`;
    return (
        <ButtonBase
            aria-pressed={pressed}
            {...(short ? { 'aria-label': said, title: said } : {})}
            disableRipple={reducedMotion || !onPress}
            // Not `disabled`: what is open may close while the focus is here.
            {...(onPress ? { onClick: onPress } : { 'aria-disabled': true })}
            sx={{
                ...(stacked
                    ? {
                          flexDirection: 'column',
                          alignItems: 'stretch',
                          justifyContent: 'center',
                          gap: parts.stackedGapUnits,
                          height: parts.stackedCounter,
                          px: parts.stackedPadUnits,
                      }
                    : {
                          justifyContent: 'flex-start',
                          gap: parts.counterGapUnits,
                          height: parts.counter,
                          px: parts.counterPadUnits,
                      }),
                width: '100%',
                borderRadius: `${parts.counterRadius}px`,
                boxSizing: 'border-box',
                border: 1,
                // The translucent Haarlinie lies over the card beneath, not over the part's own surface.
                backgroundClip: 'padding-box',
                borderColor: pressed ? 'transparent' : neutral.hairline,
                bgcolor: pressed ? accent.surface : neutral.raised.first.surface,
                color: 'inherit',
                font: 'inherit',
                textAlign: 'start',
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                ...(onPress
                    ? { '&:hover': { bgcolor: pressed ? accent.surface : neutral.raised.first.hover } }
                    : { cursor: 'default' }),
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            <Icon
                aria-hidden
                sx={{ flex: 'none', fontSize: parts.counterIcon, color: label }}
            />
            <Box sx={{ minWidth: 0, ...(fits ? { flex: stacked ? 'none' : 1, containerType: 'inline-size' } : {}) }}>
                <Box
                    title={short ? undefined : counter.label}
                    sx={{ display: 'flex', gap: '0.35em', fontSize: parts.counterLabel, color: label }}
                >
                    <Box
                        component="span"
                        data-house-counter-label=""
                        sx={ONE_LINE}
                    >
                        {short ? (
                            counter.name
                        ) : fits ? (
                            <FittingText
                                texts={[counter.label, ...shorterLabels]}
                                room="100cqw"
                            />
                        ) : (
                            counter.label
                        )}
                    </Box>
                    {short && counter.unsure ? <b data-house-counter-unsure="">?</b> : null}
                </Box>
                <Box
                    data-house-counter-value=""
                    title={short ? undefined : counter.value}
                    sx={{ ...ONE_LINE, fontSize: parts.counterValue, fontWeight: 600, color: werttext }}
                    // The fewest words there are: where even they have no room, they are drawn smaller first.
                    style={fits && short ? { fontSize: fontInRoom(counter.short, parts.counterValue) } : undefined}
                >
                    {short ? (
                        counter.short
                    ) : fits ? (
                        <FittingText
                            texts={[counter.value, ...(shorterValue ? [shorterValue] : []), counter.short]}
                            room="100cqw"
                        />
                    ) : (
                        counter.value
                    )}
                </Box>
            </Box>
        </ButtonBase>
    );
}
