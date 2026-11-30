/**
 * Layout wrapper used by most Collection widgets.
 *
 * @module components/CollectionBase
 * @remarks
 * This component renders:
 * - optional header/footer Typography
 * - a framed Paper container, casting its shadow only with the card (ADR-0117)
 * - an inner Paper for the actual widget content, its first element the corner icon
 *   ({@link module:components/CornerIcon}, CONTEXT "Eck-Icon")
 *
 * Instead of all that it renders one notice in a single form: the invalid-type notice, or a
 * widget's own `notice` (the invalid-type notice wins).
 *
 * Header/footer text (CONTEXT "Rahmen-Kopfzeile"/"Rahmen-Fußzeile") is rendered as HTML
 * (`dangerouslySetInnerHTML`) to support rich text from vis.
 * The inner Paper's measured size is published to the children as the Content-Box
 * ({@link module:hooks/useContentBox}, ADR-0098).
 *
 * With Theme-Ecken the contents keep the Eckeneinzug (ADR-0125) as the inner Paper's padding, so
 * the Content-Box is the area inside it; header and footer and the corner icon move in by it. What
 * each surface paints is stated once here; what is square and how far everything keeps away is the
 * Rahmen-Geometrie's ({@link module:components/frameGeometry}, fed by
 * {@link module:components/useFrameGeometry}), and both surfaces draw paint and squareness from
 * its one output. Without Theme-Ecken nothing changes.
 *
 * Under the Flächenmaterial Glas (ADR-0126 no. 4) the Rahmenfläche of an inheriting card paints the
 * glass ({@link module:lib/theme/surfaceMaterial}), tinted by a Theme-Verlauf of the Widget-Fläche; an
 * own frame colour and a frame without the card paint none. In a glass card an inheriting
 * Inhaltsfläche paints the inner tint without a blur of its own (glass on glass) and publishes the
 * card's glass to the contents ({@link module:hooks/useCardGlass}).
 */

import { Box, Paper, Typography } from '@mui/material';
import { useContext, useMemo, useState, type JSX } from 'react';
import { CollectionContext } from '../components/CollectionProvider';
import { ContentBoxContext, useMeasuredContentBox } from '../hooks/useContentBox';
import CornerIcon from './CornerIcon';
import { translate } from '../lib/translate';
import useSignals from '../hooks/useSignals';
import useSize from '../hooks/useSize';
import useStyles from '../hooks/useStyles';
import { type StyleData } from '../hooks/useData/types';
import { type SxProps, type Theme, useTheme } from '@mui/material/styles';
import { displayText } from '../lib/displayText';
import { gradientColor } from '../lib/helper/gradientColor';
import { gradientTextSx } from '../lib/helper/gradientTextSx';
import optionalNumber from '../lib/helper/optionalNumber';
import { cleanSx } from '../lib/helper/sxUtils';
import { insetPadding, type LinePlace } from '../lib/theme/cornerInset';
import { surfaceGradientOf } from '../lib/theme/surfaceGradient';
import { glassSurfaceStyle, innerGlassStyle, surfaceMaterialOf } from '../lib/theme/surfaceMaterial';
import { CardGlassContext } from '../hooks/useCardGlass';
import { isPlainObject } from '../lib/theme/themeUtils';
import type { SurfacePaint } from './frameGeometry';
import useFrameGeometry from './useFrameGeometry';

/**
 * Props for {@link module:components/CollectionBase.default}.
 */
interface CollectionBaseProps {
    /** Inner widget content. */
    children?: JSX.Element | JSX.Element[] | (JSX.Element | null)[] | null;
    /** Presentation data produced by {@link module:hooks/useData}. */
    data: StyleData;
    /** Current OID value (used for footer fallback). */
    oidValue?: ioBroker.StateValue;
    /**
     * Whether the currently selected OID type is valid for the widget. When `false` the frame
     * renders the invalid-type notice and NO children — bodies therefore need no type guard of
     * their own (neither around their content nor in a control's `disabled`).
     */
    isValidType?: boolean;
    /**
     * A notice of the widget itself (translated text), shown in the form of the invalid-type
     * notice and instead of the frame's content while the type is valid — for a widget whose
     * configuration leaves nothing to draw. The invalid-type notice wins.
     */
    notice?: string;
    /** Whether active background styling should be applied. */
    bgActive?: boolean;
    /**
     * Keeps the frame header out of the frame, laid out exactly like `noHeader` — for a host
     * that shows the header text elsewhere (the Dialog's "header as title").
     */
    hideHeader?: boolean;
    /** Additional `sx` passed to the inner Paper; a `background` in it is what the Inhaltsfläche paints. */
    sx?: SxProps<Theme>;
    /**
     * The padding the widget keeps on the inner Paper itself, in spacing units (the Slider's): the
     * frame draws it and counts it towards the Eckeneinzug (ADR-0125 addendum "closing architecture
     * review" no. 3). Absent: none.
     */
    ownPadding?: number;
    /**
     * The corner icon (CONTEXT "Eck-Icon"). Absent: rendered from `data`. A StyleData object
     * substitutes the icon's data (Gauge: the active Highlight-Zone's icon); `false` renders none
     * (a frame showing something else: the Dialog's view frame, ECharts).
     */
    cornerIcon?: StyleData | false;
}

/**
 * The frame's one notice form: a centred line of text filling the frame — the invalid-type
 * notice, or a widget's own {@link CollectionBaseProps.notice}.
 *
 * @param props - Component props.
 * @param props.text - The notice text.
 * @returns The notice.
 */
function FrameNotice({ text }: { text: string }): JSX.Element {
    return (
        <Box
            sx={{
                width: '100%',
                height: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
            }}
        >
            <Typography
                variant="body2"
                sx={{
                    p: 1,
                    width: '100%',
                    textAlign: 'center',
                }}
            >
                {text}
            </Typography>
        </Box>
    );
}

/** A line's distance from the Rahmenfläche's sides, inside its full width. */
function linePadding({ left, right }: LinePlace): Record<string, string> {
    return { boxSizing: 'border-box', paddingLeft: `${left}px`, paddingRight: `${right}px` };
}

/**
 * Base frame for Collection widgets.
 *
 * @returns The widget frame.
 */
function CollectionBase({
    children,
    data,
    oidValue = null,
    isValidType = true,
    notice,
    bgActive = true,
    hideHeader = false,
    sx = {},
    ownPadding,
    cornerIcon,
}: CollectionBaseProps): JSX.Element {
    // Consolidated refs
    const [containerRef, setContainerRef] = useState<HTMLDivElement | null>(null);
    // The inner Paper — the box the children live in; measured as the Content-Box.
    const [contentPaper, setContentPaper] = useState<HTMLDivElement | null>(null);
    // The Rahmenfläche and its header/footer lines — measured for the Eckeneinzug (ADR-0125).
    const [framePaper, setFramePaper] = useState<HTMLDivElement | null>(null);
    const [headerLine, setHeaderLine] = useState<HTMLDivElement | null>(null);
    const [footerLine, setFooterLine] = useState<HTMLDivElement | null>(null);

    // Get context
    const context = useContext(CollectionContext);

    const { wrappedContent, widget } = context;

    // The frame header is absent when the widget opts out or the host shows it elsewhere.
    const headerHidden = widget.data.noHeader || hideHeader;

    // Get styles
    const { backgroundStyles, borderStyles } = useStyles(widget.style);

    // Calculate dimensions
    const { width, height } = useSize(containerRef);

    // The Theme-Verlauf of the Widget-Fläche (ADR-0126 no. 5): the terminal of an inheriting card
    // surface paints it — the frame value the widget's readers get stays the Vollfarbe of the palette.
    const theme = useTheme();
    const paperGradient = surfaceGradientOf(theme, 'paper');
    // The Flächenmaterial Glas (ADR-0126 no. 4): an inheriting card's Rahmenfläche paints the glass —
    // the tint of the Widget-Fläche (its Theme-Verlauf where it has one, ADR-0126 no. 5), blur, rim and,
    // unless outlined, the shadow of the card; an own frame colour and a frame without the card paint none.
    const outlinedFrame = !!widget.data.outlinedFrame;
    const glass = data.frameBackgroundInherited && wrappedContent ? surfaceMaterialOf(theme) : undefined;
    const frameGlass = useMemo(
        () =>
            glass &&
            glassSurfaceStyle(theme, glass, { outlined: outlinedFrame, shadow: !outlinedFrame }, paperGradient),
        [glass, theme, outlinedFrame, paperGradient],
    );
    const glassTint = typeof frameGlass?.background === 'string' ? frameGlass.background : undefined;
    // Without the card an unset frame paints nothing: its terminal, the paper, names the card (ADR-0004).
    const frameBackground = data.frameBackgroundInherited
        ? wrappedContent
            ? (glassTint ?? paperGradient ?? data.frameBackground)
            : ''
        : data.frameBackground;
    // In the card an unset content background is the paper: MUI's Paper colour, or the Theme-Verlauf.
    const contentBackground =
        bgActive && wrappedContent
            ? data.background || paperGradient
            : bgActive
              ? data.background || 'transparent'
              : wrappedContent
                ? paperGradient
                : 'transparent';
    // What each surface paints, stated once: the surfaces draw it, the Rahmen-Geometrie decides from
    // it. The widget's own `sx` background is what the Inhaltsfläche paints.
    const framePaint: SurfacePaint = {
        background: wrappedContent ? frameBackground : frameBackground || 'transparent',
        // Without the card (own or inherited noCard, embedded) the transparent frame surface casts
        // no shadow; with the card it keeps MUI's default 1 (ADR-0117 addendum, decision 5).
        elevation: wrappedContent ? 1 : 0,
        outlined: !!widget.data.outlinedFrame,
    };
    const ownSx = isPlainObject(sx) ? sx : undefined;
    // An own background the widget leaves unset (the Dialog widget's `data.background` while it
    // inherits) counts as none: in the card the Inhaltsfläche inherits like every card's. Without the
    // card it keeps the paper it always showed — MUI's Paper colour, or the Theme-Verlauf (ADR-0126
    // no. 5) — where every other widget's content stays transparent.
    const ownBackground: unknown = ownSx && 'background' in ownSx ? ownSx.background : undefined;
    const ownPaints = ownBackground !== undefined && ownBackground !== null && ownBackground !== '';
    const ownInherits = !!ownSx && 'background' in ownSx && !ownPaints;
    const contentSx = useMemo(() => {
        if (!ownSx || ownPaints || !('background' in ownSx)) {
            return sx;
        }
        const { background: _unset, ...rest } = ownSx;
        return rest;
    }, [sx, ownSx, ownPaints]);
    // Glass on glass (ADR-0126 no. 4): in a glass card an inheriting Inhaltsfläche paints the inner
    // tint without a blur of its own, and publishes the card's glass to the surfaces of the contents
    // that would paint the Widget-Fläche; an own content colour paints as set, without either.
    const contentGlass = frameGlass && !ownPaints && !(bgActive && data.background) ? glass : undefined;
    const contentGlassPaint = useMemo(
        () => (contentGlass ? innerGlassStyle(theme, contentGlass).background : undefined),
        [contentGlass, theme],
    );
    const contentPaint: SurfacePaint = {
        background: ownPaints
            ? ownBackground
            : (contentGlassPaint ?? (ownInherits && !wrappedContent ? paperGradient : contentBackground)),
        elevation: widget.data.outlined ? 0 : (optionalNumber(widget.data.baseElevation) ?? 0),
        outlined: !!widget.data.outlined,
    };

    // Extract data
    const oidObject = widget.data.oidObject;
    const oid = oidObject?._id;

    // The active state's footer text, else the Anzeigetext; a `false` reads as text here.
    const footerValue = useMemo(() => {
        if (widget.data.noFooter) {
            return '';
        }

        const text = displayText({ value: oidValue, unit: oidObject?.unit, alias: data.alias, rowValue: data.value });

        return data.footer || String(text ?? '');
    }, [data.footer, data.alias, data.value, oidValue, oidObject?.unit, widget.data.noFooter]);

    // The Eckeneinzug (ADR-0125): square surfaces, the contents' inset, the lines' places and the
    // corner icon's inset — decided next to the frame, from the surfaces it draws.
    const {
        frame: frameSurface,
        content,
        header: headerPlace,
        footer: footerPlace,
        iconInset,
    } = useFrameGeometry({
        frame: framePaper,
        slot: containerRef,
        header: headerLine,
        footer: footerLine,
        framePaint,
        contentPaint,
        ownPadding,
        settings: widget.data,
        headerShown: !headerHidden && !!data.header,
        footerShown: !!footerValue,
    });
    const roundForm = !!widget.data.circle || !!widget.data.ellipse;

    // Content-Box: what the children read through useContentBox() instead of measuring themselves —
    // the area inside the Eckeneinzug, published with it.
    const contentBox = useMeasuredContentBox(contentPaper, content.inset);
    // The Eckeneinzug's padding, the widget's own counted towards it — only where it asks for more
    // than that padding (with Theme-Ecken above the vis-2 radius).
    const contentPadding = content.padding && insetPadding(content.padding);

    // Use signals for reactive updates
    useSignals();

    // Build memoized sx object for outer Paper
    const paper0Sx = useMemo((): SxProps<Theme> | undefined => {
        return cleanSx({
            overflow: 'hidden',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',

            ...backgroundStyles,

            background: frameSurface.paint.background,

            backgroundColor: wrappedContent
                ? gradientColor(frameBackground)
                    ? undefined
                    : frameBackground
                : gradientColor(frameBackground)
                  ? 'transparent'
                  : frameBackground,

            borderColor: !wrappedContent ? frameBackground || borderStyles?.['border-color'] : '',

            // Blur, rim, shadow and the opaque fallbacks of the glass (its tint is the paint above).
            ...(frameGlass && { ...frameGlass, background: frameSurface.paint.background }),
        });
    }, [backgroundStyles, borderStyles, frameBackground, frameSurface.paint.background, wrappedContent, frameGlass]);

    // Build memoized sx object for inner Paper
    const paper1Sx = useMemo((): SxProps<Theme> | undefined => {
        return cleanSx({
            overflow: 'hidden',
            width,
            height,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',

            background: content.paint.background,

            borderColor: !wrappedContent ? data.background || borderStyles?.['border-color'] : '',

            borderRadius: roundForm ? '50%' : undefined,

            ...(ownPadding !== undefined && { p: ownPadding }),

            ...contentSx,

            ...(contentPadding && { padding: contentPadding }),
        });
    }, [
        width,
        height,
        content.paint.background,
        wrappedContent,
        data.background,
        borderStyles,
        roundForm,
        ownPadding,
        contentSx,
        contentPadding,
    ]);

    // Header/footer are `html` fields, rendered declaratively: the lines mount only once the
    // type is valid — often after their text is known (the OID pick stores `oid` before
    // `oidObject`) — and a ref effect keyed on the text would never fill them then.
    const headerHtml = useMemo(
        () => ({ __html: headerHidden ? '' : (data.header ?? '') }),
        [data.header, headerHidden],
    );
    const footerHtml = useMemo(
        () => ({ __html: widget.data.noFooter ? '' : String(footerValue) }),
        [footerValue, widget.data.noFooter],
    );

    // Header and footer sit half the padding into it. An unset padding reads the Rahmenvorgabe, else
    // its standard (lib/widgetFrame, ADR-0117); an emptied one ('') reads as 0, as the padding itself
    // does, and a numeric string as its number. Only a body mounted without the widget's reading
    // leaves it out: no margin.
    const halfPadding = (optionalNumber(widget.data.basePadding) ?? 0) / 2;

    // The one notice shown instead of header, content and footer: the invalid-type notice wins.
    const shownNotice = !isValidType
        ? oid
            ? translate('collection_base_invalid_type', oid)
            : translate('collection_base_select_oid')
        : notice;

    return (
        <Paper
            className="BASE-PAPER-0"
            ref={setFramePaper}
            elevation={frameSurface.paint.elevation}
            // Square by the widget's own squaredCorner, and — with Theme-Ecken — when it paints nothing.
            square={frameSurface.square}
            variant={frameSurface.paint.outlined ? 'outlined' : 'elevation'}
            sx={paper0Sx}
        >
            {shownNotice === undefined && (
                <>
                    <Box
                        className="BASE-HEADER"
                        ref={setHeaderLine}
                        sx={{
                            width: !headerHidden ? '100%' : '0%',
                            height: headerHidden ? '0%' : 'auto',
                            mt: headerPlace ? `${headerPlace.edge}px` : halfPadding,
                            mb: -halfPadding,
                            ...(headerPlace && linePadding(headerPlace)),
                        }}
                    >
                        <Typography
                            dangerouslySetInnerHTML={headerHtml}
                            noWrap
                            variant="body2"
                            sx={{
                                fontSize: data.headerSize,
                                ...gradientTextSx(data.textColorCm),
                            }}
                        />
                    </Box>

                    <Box
                        className="BASE-BOX-1"
                        ref={setContainerRef}
                        sx={{
                            overflow: 'hidden',
                            p: widget.data.basePadding,
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                        }}
                    >
                        <Paper
                            className="BASE-PAPER-1"
                            ref={setContentPaper}
                            elevation={content.paint.elevation}
                            square={content.square}
                            variant={content.paint.outlined ? 'outlined' : 'elevation'}
                            sx={paper1Sx}
                        >
                            {/* The corner icon is the slot's first element, absolutely positioned
                                — out of the flow, it leaves the measured Content-Box unchanged. */}
                            {cornerIcon !== false && (
                                <CornerIcon
                                    data={cornerIcon ?? data}
                                    topRightInset={iconInset}
                                />
                            )}
                            <ContentBoxContext.Provider value={contentBox}>
                                <CardGlassContext.Provider value={contentGlass}>{children}</CardGlassContext.Provider>
                            </ContentBoxContext.Provider>
                        </Paper>
                    </Box>

                    <Box
                        className="BASE-FOOTER"
                        ref={setFooterLine}
                        sx={{
                            width: !widget.data.noFooter ? '100%' : '0%',
                            height: widget.data.noFooter ? '0%' : 'auto',
                            mt: -halfPadding,
                            mb: footerPlace ? `${footerPlace.edge}px` : halfPadding,
                            ...(footerPlace && linePadding(footerPlace)),
                        }}
                    >
                        <Typography
                            dangerouslySetInnerHTML={footerHtml}
                            noWrap
                            variant="body2"
                            sx={{
                                fontSize: data.footerSize,
                                ...gradientTextSx(data.textColorCm),
                            }}
                        />
                    </Box>
                </>
            )}
            {shownNotice !== undefined && <FrameNotice text={shownNotice} />}
        </Paper>
    );
}

export default CollectionBase;
