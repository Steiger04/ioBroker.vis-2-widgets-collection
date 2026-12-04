/**
 * The time of day in the Tagesblick.
 *
 * @module DateTimeDayViewCollectionWidget/ClockFace
 * @remarks
 * In the theme's regular weight at every size (ADR-0129). Weight and font are inherited, so the font
 * attributes of the widget, which the collection theme lays on every `Typography`, hold here as well.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useNow } from '../lib/datetime/now';
import { clockFont, clockText } from './clockNeed';

import type { PartProps } from './dayViewPart';

/**
 * The time of day.
 *
 * @param props - See {@link PartProps}.
 * @param props.scale - The Maßstab.
 * @param props.input - The widget's settings.
 * @returns The time.
 */
export default function ClockFace({ scale, input }: PartProps): ReactElement {
    const { at, zone } = useNow(input.data.sekundenZeigen === true ? 'second' : 'minute');

    return (
        <Box sx={{ fontWeight: 'fontWeightRegular' }}>
            <Typography
                data-datetime-clock=""
                variant="inherit"
                sx={{ fontSize: clockFont(scale), lineHeight: 1, whiteSpace: 'nowrap' }}
            >
                {clockText(at, zone, input)}
            </Typography>
        </Box>
    );
}
