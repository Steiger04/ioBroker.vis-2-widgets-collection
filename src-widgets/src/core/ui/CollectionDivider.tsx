/**
 * Simple divider component for widget property editors.
 *
 * @module core/ui/CollectionDivider
 */

import { Box, Divider, Typography } from '@mui/material';
import React from 'react';
import { translate } from '@/core/util/translate';

/**
 * Props for the CollectionDivider component.
 */
interface CollectionDividerProps {
    /** Optional translation key for the divider label */
    dividerText?: string;
}

/**
 * Renders a full-width divider optionally labeled using widget translations.
 *
 * @remarks
 * This component is used in widget property editors to visually separate sections.
 * If `dividerText` is provided, the text is translated via `translate()`.
 * @example
 * ```tsx
 * // Divider without text
 * <CollectionDivider />
 *
 * // Divider with translation key
 * <CollectionDivider dividerText="thumb" />
 * ```
 */
const CollectionDivider: React.FC<CollectionDividerProps> = ({ dividerText = '' }) => {
    const style: React.CSSProperties = {
        position: 'absolute',
        left: 0,
        width: '100%',
    };

    return (
        <Box
            sx={{
                display: 'inline-block',
                pt: 1.5,
                pb: dividerText ? 2 : 1.5,
            }}
        >
            {dividerText ? (
                <Divider sx={style}>
                    <Typography
                        sx={{
                            opacity: 0.7,
                            color: 'primary.main',
                        }}
                        variant="caption"
                    >
                        {translate(dividerText)}
                    </Typography>
                </Divider>
            ) : (
                <Divider sx={style} />
            )}
        </Box>
    );
};

export default CollectionDivider;
