/**
 * Dialog modal view (DialogCollectionWidget).
 *
 * @module widgets/ViewDialog
 */

import CloseIcon from '@mui/icons-material/Close';
import { Box, Divider, IconButton, Modal, Typography } from '@mui/material';
import React from 'react';
import CollectionBase from '@/core/widget/CollectionBase';
import { alphaOf } from '@/core/util/colorDerivation';
import { gradientTextSx } from '@/core/util/gradientTextSx';
import { surfacePaintOf } from '@/core/theme/surfaceGradient';

import type { Theme } from '@mui/material/styles';

import type { StyleData } from '@/core/state/useData/types';
import type { DialogCollectionContextProps } from '@/types';

interface ViewDialogProps {
    /** Whether the modal is visible. */
    open: boolean;
    /** Closes the dialog and clears any pending auto-close timer. */
    handleClose: () => void;
    /** Widget configuration and style provided by the collection context. */
    widget: DialogCollectionContextProps['widget'];
    /** Derived style data from {@link module:core/state/useData}. */
    data: StyleData;
    /** vis-2 view renderer callback. */
    getWidgetView: DialogCollectionContextProps['getWidgetView'];
}

/**
 * What the dialog's separator lines paint where the dialog sets no frame colour: the Grundfläche as
 * it paints — its Theme-Verlauf, else its palette colour (ADR-0126 no. 5). The close button, a glyph,
 * takes the palette colour: the gradient's Repräsentative Vollfarbe.
 */
const groundPaint = (theme: Theme): string => surfacePaintOf(theme, 'default');

/**
 * Modal dialog that renders an embedded vis view.
 */
export default function ViewDialog({
    open,
    handleClose,
    widget,
    data,
    getWidgetView,
}: ViewDialogProps): React.ReactElement {
    const headerAsTitle = !!widget.data.dialogHeaderAsTitle;
    // An unset or emptied size reads as its default (widgets/collection/DialogCollectionWidget/dialogFields: emptiedReadsUnset); a numeric
    // string sizes as its number.
    const unit = widget.data.dialogInPixel ? 'px' : '%';
    const width = `${Number(widget.data.dialogWidth)}${unit}`;
    const height = `${Number(widget.data.dialogHeight)}${unit}`;

    const iconButton = (
        <IconButton
            sx={{
                alignSelf: 'flex-end',

                filter: 'brightness(1.5)',
                color: theme =>
                    widget.data.dialogCloseButtonColor || data.frameBackgroundColor || theme.palette.background.default,
            }}
            aria-label="close"
            onClick={handleClose}
        >
            <CloseIcon />
        </IconButton>
    );

    return (
        <Modal
            onClose={handleClose}
            open={open}
            sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',

                // Explicit value raw, else the field's terminal `transparent`: unset paints
                // nothing, so the view shows through the MUI backdrop (ADR-0004, 2026-11-04).
                background: widget.data.dialogBackgroundColor || 'transparent',
            }}
        >
            <Box sx={{ width, height }}>
                <CollectionBase
                    data={data}
                    hideHeader={headerAsTitle}
                    cornerIcon={false}
                    // Its own colour (vis-2 CSS, else the content colour); unset, the Inhaltsfläche inherits
                    // like every card's, and without the card it keeps the paper (CONTEXT "Kartenanstrich").
                    contentInherits={{ background: data.backgroundColor || data.background }}
                    sx={{ flexDirection: 'column' }}
                >
                    <Box
                        sx={{
                            position: 'relative',
                            width: '100%',
                            height: 'auto',
                            display: 'flex',
                            justifyContent: 'flex-end',
                            alignItems: 'center',
                            p: widget.data.dialogCloseButtonTop || !headerAsTitle ? 0 : 2,
                        }}
                    >
                        <Box
                            sx={{
                                position: 'absolute',
                                left: 0,
                                width: '100%',
                            }}
                        >
                            <Typography
                                noWrap
                                variant="body2"
                                sx={{
                                    fontSize: data.headerSize,
                                    px: widget.data.dialogCloseButtonTop ? 4 : 0,

                                    ...gradientTextSx(data.textColor),
                                }}
                                dangerouslySetInnerHTML={{
                                    __html: headerAsTitle ? (data.header ?? '') : '',
                                }}
                            />
                        </Box>

                        {widget.data.dialogCloseButtonTop && iconButton}
                    </Box>

                    <>
                        {widget.data.dialogCloseButtonTop && (
                            <Divider
                                sx={{
                                    width: '100%',
                                    opacity: '0.5',
                                    background: theme => data.frameBackgroundColor || groundPaint(theme),
                                }}
                            />
                        )}
                    </>
                    <Box
                        sx={{
                            // Tinted from the frame background; a value without a
                            // Repräsentative Vollfarbe leaves the scrollbar untinted.
                            '::-webkit-scrollbar-track': {
                                background: alphaOf(data.frameBackgroundColor, 0.5),
                            },
                            '::-webkit-scrollbar-thumb': {
                                opacity: '0.5',
                                background: alphaOf(data.frameBackgroundColor, 0.7),
                            },
                            position: 'relative',
                            overflow: 'auto',

                            width: '100%',
                            height: '100%',
                        }}
                    >
                        {getWidgetView!(widget.data.view || '', {
                            style: {
                                // "background-color": "inherit",
                            },
                        })}
                    </Box>

                    <>
                        {widget.data.dialogCloseButtonBottom && (
                            <Divider
                                sx={{
                                    width: '100%',
                                    opacity: '0.5',
                                    background: theme => data.frameBackgroundColor || groundPaint(theme),
                                }}
                            />
                        )}

                        {widget.data.dialogCloseButtonBottom && iconButton}
                    </>
                </CollectionBase>
            </Box>
        </Modal>
    );
}
