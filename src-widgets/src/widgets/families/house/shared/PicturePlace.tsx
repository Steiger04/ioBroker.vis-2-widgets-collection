/**
 * The place of the picture in a house widget: the raised surface with a message, the drawing and the notes below it.
 *
 * @module widgets/families/house/shared/PicturePlace
 * @remarks
 * A message stands above the picture, never on it; without a picture it stands alone, and without either the symbol of
 * the widget does. The smoke alarm colours the whole place.
 *
 * What there is to read comes before the picture, which gives way first. What has no room even then is scrolled to and
 * never cut off: the smoke alarm of many rooms names each of them. A widget says only what stands here and how large.
 */
import { Box, type SvgIconProps } from '@mui/material';
import type { ComponentType, ReactElement, ReactNode } from 'react';

import { OnRaisedSurface, useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseMessage } from './houseMessages';
import HouseMessageText from './HouseMessageText';

/** Props of {@link PicturePlace}. */
export interface PicturePlaceProps {
    /** The drawing; nothing where there is none to show. */
    readonly picture?: ReactNode;
    /** The symbol that stands in for it. */
    readonly Symbol: ComponentType<SvgIconProps>;
    readonly message?: HouseMessage;
    /** Whether the title of the message keeps to one line, where a long one would leave no room for its text. */
    readonly oneLine?: boolean;
    /** What stands below the picture. */
    readonly notes?: readonly string[];
    /** The lines a note takes at the most, where the picture needs the room; it is whole otherwise. */
    readonly noteLines?: number;
    /** The sizes in px, the gap in spacing units. */
    readonly sizes: {
        readonly title: number;
        readonly text: number;
        readonly note: number;
        readonly pictureSymbol: number;
        readonly gapUnits: number;
    };
    /** Its corners in px. */
    readonly radius: number;
    /** What it takes of the room beside the other parts (CSS `flex`); all of it where left out. */
    readonly flex?: string;
}

/**
 * The place of the picture.
 *
 * @param props - Component props, see {@link PicturePlaceProps}.
 * @param props.picture - The drawing.
 * @param props.Symbol - What stands in for it.
 * @param props.message - The message above it.
 * @param props.oneLine - Whether the title of the message keeps to one line.
 * @param props.notes - What stands below it.
 * @param props.noteLines - The lines a note takes at the most.
 * @param props.sizes - The sizes.
 * @param props.radius - Its corners.
 * @param props.flex - What it takes of the room.
 * @returns The place.
 */
export default function PicturePlace({
    picture,
    Symbol,
    message,
    oneLine,
    notes = [],
    noteLines,
    sizes,
    radius,
    flex = '1 1 0',
}: PicturePlaceProps): ReactElement {
    const { raised, hairline, label, line } = useNeutralColors();
    const alarm = useToneColors('störung');
    const isRead = !!message || notes.length > 0;
    return (
        <Box
            data-house-picture=""
            sx={{
                flex,
                alignSelf: 'stretch',
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                // What is larger than the place begins at its top, so all of it can be reached.
                justifyContent: 'safe center',
                overflow: isRead ? 'auto' : 'hidden',
                boxSizing: 'border-box',
                border: 1,
                // The translucent Haarlinie lies over the card beneath, not over the part's own surface.
                backgroundClip: 'padding-box',
                ...(message?.alarm
                    ? { bgcolor: alarm.surface, color: alarm.text, borderColor: 'transparent' }
                    : { bgcolor: raised.first.surface, borderColor: hairline }),
                borderRadius: `${radius}px`,
                textAlign: 'center',
            }}
        >
            <OnRaisedSurface level="first">
                {message ? (
                    <HouseMessageText
                        message={message}
                        oneLine={oneLine}
                        sizes={sizes}
                        padding={sizes.gapUnits}
                    />
                ) : null}
                {picture ? (
                    <Box
                        sx={{
                            position: 'relative',
                            flex: 1,
                            alignSelf: 'stretch',
                            minHeight: 0,
                            overflow: 'hidden',
                        }}
                    >
                        {picture}
                    </Box>
                ) : message ? null : (
                    <Symbol
                        aria-hidden
                        sx={{ fontSize: sizes.pictureSymbol, color: line }}
                    />
                )}
                {notes.map(note => (
                    <Box
                        key={note}
                        data-house-note=""
                        sx={{
                            flex: 'none',
                            maxWidth: '100%',
                            boxSizing: 'border-box',
                            px: sizes.gapUnits,
                            py: 0.75,
                            fontSize: sizes.note,
                            color: message?.alarm ? 'inherit' : label,
                        }}
                    >
                        {noteLines ? (
                            <Box
                                title={note}
                                sx={{
                                    display: '-webkit-box',
                                    WebkitBoxOrient: 'vertical',
                                    WebkitLineClamp: String(noteLines),
                                    overflow: 'hidden',
                                }}
                            >
                                {note}
                            </Box>
                        ) : (
                            note
                        )}
                    </Box>
                ))}
            </OnRaisedSurface>
        </Box>
    );
}
