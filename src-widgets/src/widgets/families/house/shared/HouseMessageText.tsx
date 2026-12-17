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
    /** Whether the title ends with an ellipsis, where a long one would push the text out of the box. */
    readonly oneLine?: boolean;
}

/**
 * A message. The smoke alarm is read aloud at once and takes the text colour of the surface it stands on.
 *
 * @param props - Component props, see {@link HouseMessageTextProps}.
 * @param props.message - The message.
 * @param props.sizes - The fonts.
 * @param props.padding - The padding across.
 * @param props.oneLine - Whether the title keeps to one line.
 * @returns The message.
 */
export default function HouseMessageText({ message, sizes, padding, oneLine }: HouseMessageTextProps): ReactElement {
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    const { title, text, alarm } = message;
    return (
        <Box
            role={alarm ? 'alert' : undefined}
            sx={{
                flex: 'none',
                px: padding,
                py: 1,
                maxWidth: '100%',
                boxSizing: 'border-box',
                overflowWrap: 'anywhere',
            }}
        >
            <Box
                title={oneLine ? title : undefined}
                sx={{
                    ...(oneLine ? { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } : {}),
                    fontSize: sizes.title,
                    fontWeight: 600,
                    color: alarm ? 'inherit' : werttext,
                }}
            >
                {title}
            </Box>
            <Box sx={{ fontSize: alarm ? sizes.title : sizes.text, color: alarm ? 'inherit' : label }}>{text}</Box>
        </Box>
    );
}
