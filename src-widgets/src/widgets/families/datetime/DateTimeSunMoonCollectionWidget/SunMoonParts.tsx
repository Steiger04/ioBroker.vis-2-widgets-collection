/**
 * The parts the Darstellungen of Sonne & Mond draw their texts in: a text in one line, and for the Mond and the
 * Kompass the frame of the picture with its Kennzeilen and the column of those lines (`pictureWithLines`).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/SunMoonParts
 * @remarks
 * Each part carries the mark the tests find it by, named by its Darstellung (`data-datetime-<view>-<part>`). They read
 * nothing and write nothing.
 */
import { Box, Typography } from '@mui/material';
import type { SystemStyleObject } from '@mui/system';
import type { Theme } from '@mui/material/styles';
import type { ReactElement, ReactNode } from 'react';

/** Props of {@link TextLine}. */
interface TextLineProps {
    /** The Darstellung it stands in, as its marks name it. */
    readonly view: 'moon' | 'compass' | 'cycle';
    /** What the tests find it by. */
    readonly part: string;
    /** Its size in px. */
    readonly font: number;
    /** Its line in em. */
    readonly line: number;
    readonly sx?: SystemStyleObject<Theme>;
    /** The gap above it, in px; a line in a row has none. */
    readonly gap?: number;
    readonly color?: string;
    /** Whether it stands in a row beside others: no height of its own, and it may shrink. */
    readonly inRow?: boolean;
    readonly children: ReactNode;
}

/**
 * A text in one line: what does not fit ends in an ellipsis. As a Kennzeile it keeps the height of its line and a gap
 * above it.
 *
 * @param props - See {@link TextLineProps}.
 * @returns The text.
 */
export function TextLine(props: TextLineProps): ReactElement {
    const { view, part, font, line, sx, gap = 0, color, inRow = false, children } = props;
    return (
        <Typography
            variant="inherit"
            component="div"
            {...{ [`data-datetime-${view}-${part}`]: '' }}
            sx={
                inRow
                    ? {
                          ...sx,
                          fontSize: font,
                          lineHeight: line,
                          color,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          minWidth: 0,
                      }
                    : {
                          ...sx,
                          fontSize: font,
                          lineHeight: line,
                          height: font * line,
                          mt: `${gap}px`,
                          color,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                      }
            }
        >
            {children}
        </Typography>
    );
}

/** Props of {@link PictureFrame}. */
interface PictureFrameProps {
    /** How the picture and its lines lie. */
    readonly arrangement: 'breit' | 'hoch' | 'kachel';
    /** The gap between picture and lines, in px. */
    readonly gap: number;
    /** The picture first, then its lines. */
    readonly children: ReactNode;
}

/**
 * The frame of a picture with its Kennzeilen: Breit the lines on the left, Hoch below, the tile the picture first, as
 * the Mondzeichen stands.
 *
 * @param props - See {@link PictureFrameProps}.
 * @returns The frame.
 */
export function PictureFrame(props: PictureFrameProps): ReactElement {
    const { arrangement, gap, children } = props;
    return (
        <Box
            data-datetime-arrangement={arrangement}
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: arrangement === 'hoch' ? 'column' : arrangement === 'kachel' ? 'row' : 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: `${gap}px`,
                width: '100%',
                height: '100%',
                minWidth: 0,
            }}
        >
            {children}
        </Box>
    );
}

/** Props of {@link LinesColumn}. */
interface LinesColumnProps {
    /** Whether they stand centred below the picture. */
    readonly centred: boolean;
    readonly children: ReactNode;
}

/**
 * The Kennzeilen one below the other, beside the picture or centred below it.
 *
 * @param props - See {@link LinesColumnProps}.
 * @returns The column.
 */
export function LinesColumn(props: LinesColumnProps): ReactElement {
    const { centred, children } = props;
    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: centred ? 'center' : 'stretch',
                textAlign: centred ? 'center' : 'start',
                minWidth: 0,
                flex: centred ? 'none' : 1,
                maxWidth: '100%',
            }}
        >
            {children}
        </Box>
    );
}
