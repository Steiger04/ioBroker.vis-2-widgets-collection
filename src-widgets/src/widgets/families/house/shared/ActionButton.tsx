/**
 * The button of the house widgets that operates something: „Alles aus“, „Aus“, „Abschließen“.
 *
 * @module widgets/families/house/shared/ActionButton
 * @remarks
 * In the Bedienakzent while a tap does something, on the Erhöhte Fläche where another button is the one that is meant
 * first, else quiet with its Haarlinie. It is never `disabled`: what it does changes while the focus is on it. Its
 * sizes come from the plan of the type.
 */
import { Box, ButtonBase } from '@mui/material';
import type { ReactElement } from 'react';

import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';

/** Props of {@link ActionButton}. */
export interface ActionButtonProps {
    readonly label: string;
    /** Stands in place of the label where there is no room for it; the label is read aloud. */
    readonly icon?: ReactElement;
    /** Whether it steps back behind what is meant first. */
    readonly quiet?: boolean;
    /** What is read aloud, where the label alone does not say what it stands for; it begins with the label. */
    readonly says?: string;
    /** What a tap does; none while it does nothing. */
    readonly onPress: (() => void) | undefined;
    readonly sizes: {
        readonly height: number;
        readonly radius: number;
        /** Its padding across, in spacing units. */
        readonly padUnits: number;
        readonly font: number;
    };
    /** Where it stands. */
    readonly sx?: Readonly<Record<string, unknown>>;
    readonly [data: `data-${string}`]: string | undefined;
}

/**
 * The button.
 *
 * @param props - Component props, see {@link ActionButtonProps}.
 * @param props.label - Its text.
 * @param props.icon - What stands in its place.
 * @param props.quiet - Whether it steps back.
 * @param props.says - What is read aloud.
 * @param props.onPress - What a tap does.
 * @param props.sizes - Its sizes.
 * @param props.sx - Where it stands.
 * @returns The button.
 */
export default function ActionButton({
    label,
    icon,
    quiet = false,
    says = icon && label,
    onPress,
    sizes,
    sx,
    ...data
}: ActionButtonProps): ReactElement {
    const { height, radius, padUnits, font } = sizes;
    const neutral = useNeutralColors();
    const accent = useAccentColors();
    const reducedMotion = useReducedMotion();
    const raisedText = useWerttext('first');
    const raised = neutral.raised.first;
    const looks = quiet
        ? { surface: raised.surface, hover: raised.hover, text: raisedText, edge: neutral.hairline }
        : { surface: accent.surface, hover: accent.hover, text: accent.text, edge: 'transparent' };
    return (
        <ButtonBase
            {...data}
            aria-label={says}
            disableRipple={reducedMotion || !onPress}
            {...(onPress ? { onClick: onPress } : { 'aria-disabled': true })}
            sx={{
                height,
                px: padUnits,
                borderRadius: `${Math.min(radius, height / 2)}px`,
                boxSizing: 'border-box',
                border: 1,
                // The translucent Haarlinie lies over the card beneath, not over the button's own surface.
                ...(quiet ? { backgroundClip: 'padding-box' } : {}),
                borderColor: onPress ? looks.edge : neutral.hairline,
                bgcolor: onPress ? looks.surface : 'transparent',
                color: onPress ? looks.text : neutral.label,
                fontSize: font,
                fontWeight: 600,
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                ...(onPress ? { '&:hover': { bgcolor: looks.hover } } : { cursor: 'default' }),
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                ...sx,
            }}
        >
            <Box
                component="span"
                title={label}
                sx={
                    icon
                        ? { display: 'flex' }
                        : { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
                }
            >
                {icon ?? label}
            </Box>
        </ButtonBase>
    );
}
