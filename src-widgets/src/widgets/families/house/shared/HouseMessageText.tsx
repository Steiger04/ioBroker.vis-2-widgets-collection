/**
 * A message of the house family as it stands in a widget.
 *
 * @module widgets/families/house/shared/HouseMessageText
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import type { HouseMessage } from './houseMessages';

/** Props of {@link HouseMessageText}. */
export interface HouseMessageTextProps {
    readonly message: HouseMessage;
    /** The fonts in px. */
    readonly sizes: { readonly title: number; readonly text: number };
    /** The padding across, in spacing units. */
    readonly padding: number;
}

/**
 * A message. The smoke alarm is read aloud at once and takes the text colour of the surface it stands on.
 *
 * @param props - Component props, see {@link HouseMessageTextProps}.
 * @param props.message - The message.
 * @param props.sizes - The fonts.
 * @param props.padding - The padding across.
 * @returns The message.
 */
export default function HouseMessageText({ message, sizes, padding }: HouseMessageTextProps): ReactElement {
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    const { title, text, alarm } = message;
    return (
        <Box
            role={alarm ? 'alert' : undefined}
            sx={{
                flex: 'none',
                bgcolor: alarm ? 'inherit' : undefined,
                px: padding,
                py: 1,
                maxWidth: '100%',
                boxSizing: 'border-box',
                overflowWrap: 'anywhere',
            }}
        >
            <Box
                sx={{
                    fontSize: sizes.title,
                    fontWeight: 600,
                    color: alarm ? 'inherit' : werttext,
                }}
            >
                {title}
            </Box>
            <Box
                sx={
                    alarm
                        ? {
                              // What to do stays in sight where the rooms take more than the place and are scrolled to.
                              position: 'sticky',
                              bottom: 0,
                              bgcolor: 'inherit',
                              fontSize: sizes.title,
                          }
                        : { fontSize: sizes.text, color: label }
                }
            >
                {text}
            </Box>
        </Box>
    );
}
