/**
 * The lines below or beside the ring: the Ringlegende of the 24-hour ring and the next changes of the Lichtphasen, each
 * line a time and a title, or a short text alone.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingLines
 * @remarks
 * A title gives way, a time never does. Its room is that of its lines, whatever they hold; a screen reader reads the
 * list it is handed. It reads nothing and writes nothing.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { LEGEND } from './dayRingPlan';
import { LABEL_TEXT } from './dayRingTexts';

/** A line: the time and the title, or a short text alone. */
export interface RingLine {
    readonly when?: string;
    readonly title: string;
    /** What stands before the title: the colour of a Lichtphase. */
    readonly before?: ReactNode;
}

/** Props of {@link RingLines}. */
interface RingLinesProps {
    /** The mark the tests find the lines by, and that of each line. */
    readonly mark: string;
    readonly lineMark?: string;
    /** How many lines it has room for. */
    readonly room: number;
    /** Its Maßstab. */
    readonly scale: number;
    readonly lines: readonly RingLine[];
    /** What a screen reader reads: the name of the list and its items; nothing without items. */
    readonly spoken: { readonly label: string; readonly items: readonly ReactNode[] };
}

/**
 * The lines.
 *
 * @param props - See {@link RingLinesProps}.
 * @returns The lines in the room of their count.
 */
export default function RingLines(props: RingLinesProps): ReactElement {
    const { mark, lineMark, room, scale, lines, spoken } = props;
    return (
        <DrawnPart
            value={lines}
            spoken={() =>
                spoken.items.length > 0 && (
                    <div
                        role="list"
                        aria-label={spoken.label}
                        style={{ lineHeight: `${LEGEND.line * scale}px`, whiteSpace: 'nowrap' }}
                    >
                        {spoken.items.map((item, index) => (
                            <div
                                key={index}
                                role="listitem"
                            >
                                {item}
                            </div>
                        ))}
                    </div>
                )
            }
            {...{ [mark]: '' }}
            sx={{
                ...LABEL_TEXT,
                boxSizing: 'border-box',
                height: room * LEGEND.line * scale,
                maxWidth: '100%',
                display: 'grid',
                gridTemplateColumns: 'max-content minmax(0, max-content)',
                gridAutoRows: LEGEND.line * scale,
                alignItems: 'baseline',
                columnGap: `${LEGEND.gap * scale}px`,
                lineHeight: `${LEGEND.line * scale}px`,
                whiteSpace: 'nowrap',
            }}
        >
            {lines.map(({ when, title, before }, index) => (
                <Box
                    key={index}
                    {...(lineMark && { [lineMark]: '' })}
                    sx={{ display: 'contents' }}
                >
                    {when && (
                        <>
                            <Typography
                                variant="inherit"
                                component="span"
                                sx={{ fontSize: LEGEND.when * scale }}
                            >
                                {when}
                            </Typography>{' '}
                        </>
                    )}
                    <Typography
                        variant="inherit"
                        component="span"
                        noWrap
                        sx={{ fontSize: LEGEND.title * scale, gridColumn: when ? undefined : '1 / -1' }}
                    >
                        {before}
                        {title}
                    </Typography>
                </Box>
            ))}
        </DrawnPart>
    );
}
