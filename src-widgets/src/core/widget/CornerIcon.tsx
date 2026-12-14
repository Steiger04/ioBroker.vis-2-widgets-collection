/**
 * The frame's corner icon (CONTEXT "Eck-Icon") — internal to {@link module:core/widget/CollectionBase}.
 *
 * @module core/widget/CornerIcon
 * @remarks
 * The frame owns the icon: it renders it from its own style data, a widget only substitutes
 * that data (Gauge) or switches the icon off (`cornerIcon` prop of CollectionBase). The
 * `noHeaderIcon` switch is read from the widget data in the collection context. The colour
 * comes resolved from the state resolvers (terminal `primary` included); the colour mask follows
 * the widget-level flag `forceColorMaskCm`.
 */

import React, { useContext } from 'react';
import { getIconColorStyles } from '@/core/util/getIconColorStyles';
import { CollectionContext } from '@/core/state/CollectionContext';

import { type StyleData } from '@/core/state/useData/types';
import SafeImg from '@/core/ui/SafeImg';

/**
 * Props for {@link module:core/widget/CornerIcon.default}.
 */
interface CornerIconProps {
    /** The icon's style data: the frame's own, or the widget's substitute. */
    data: StyleData;
    /**
     * The Eckeneinzug of the top-right corner in px (ADR-0125 no. 5): the icon keeps it on both
     * axes, its own offsets act from there. 0 (default) without Theme-Ecken.
     */
    topRightInset?: number;
}

/**
 * Renders the icon in the frame's top-right corner, absolutely positioned.
 *
 * @param props - Component props.
 * @param props.data - The icon's style data.
 * @param props.topRightInset - The Eckeneinzug of the top-right corner, px.
 * @returns An `<img>` element, or `null` without an icon or when `noHeaderIcon` is set.
 */
const CornerIcon = ({ data, topRightInset = 0 }: CornerIconProps): React.ReactElement | null => {
    const { widget } = useContext(CollectionContext);

    const iconSrc = data.icon;

    return !widget.data.noHeaderIcon && iconSrc ? (
        <SafeImg
            alt=""
            src={iconSrc}
            // Inline style on purpose: SafeImg is a plain <img> that takes only `style` — no
            // sx, no className — as the corner icon has always been styled (CollectionBaseImage).
            style={{
                position: 'absolute',
                top: `calc(${topRightInset}px - ${data.iconYOffsetCm})`,
                right: `calc(${topRightInset}px - ${data.iconXOffsetCm})`,

                height: data.iconSizeCm,

                ...getIconColorStyles(iconSrc, data.iconColor, Boolean(data.forceColorMaskCm)),
            }}
        />
    ) : null;
};

export default CornerIcon;
