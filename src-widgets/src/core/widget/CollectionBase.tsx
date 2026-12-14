/**
 * Layout wrapper used by most Collection widgets.
 *
 * @module core/widget/CollectionBase
 * @remarks
 * This component renders:
 * - optional header/footer Typography
 * - a framed Paper container, casting its shadow only with the card (ADR-0117)
 * - an inner Paper for the actual widget content, its first element the corner icon
 *   ({@link module:core/widget/CornerIcon}, CONTEXT "Eck-Icon")
 *
 * Instead of all that it renders one notice in a single form: the invalid-type notice, or a
 * widget's own `notice` (the invalid-type notice wins).
 *
 * Header/footer text (CONTEXT "Rahmen-Kopfzeile"/"Rahmen-Fußzeile") is rendered as HTML
 * (`dangerouslySetInnerHTML`) to support rich text from vis.
 * The inner Paper's measured size is published to the children as the Content-Box
 * ({@link module:core/widget/useContentBox}, ADR-0098).
 *
 * With Theme-Ecken the contents keep the Eckeneinzug (ADR-0125) as the inner Paper's padding, so
 * the Content-Box is the area inside it; header and footer and the corner icon move in by it. What
 * each surface paints — its own colour, the Theme-Verlauf, the Flächenmaterial Glas, glass on glass —
 * is the Kartenanstrich's ({@link module:core/widget/cardPaint}); what is square and how far everything
 * keeps away is the Rahmen-Geometrie's ({@link module:core/widget/frameGeometry}, fed by
 * {@link module:core/widget/useFrameGeometry}), which takes that paint as given, and both surfaces draw
 * paint and squareness from its one output. Without Theme-Ecken nothing changes. The frame publishes
 * the glass the contents lie on ({@link module:core/widget/useCardGlass}) and the surface a widget gives its
 * card, while it paints ({@link module:core/widget/useCardSurface}): every text on it takes its colour. A part
 * a widget lays over its whole card goes into the Rahmenfläche ({@link module:core/widget/useCardElement}).
 */

import { Box, Paper, Typography } from '@mui/material';
import { useContext, useMemo, useState, type JSX } from 'react';
import { CollectionContext } from '@/core/state/CollectionContext';
import { ContentBoxContext, useMeasuredContentBox } from './useContentBox';
import CornerIcon from './CornerIcon';
import { translate } from '@/core/util/translate';
import useSignals from './useSignals';
import useSize from './useSize';
import useStyles from '@/core/util/useStyles';
import { type StyleData } from '@/core/state/useData/types';
import { type SxProps, type Theme, useTheme } from '@mui/material/styles';
import { displayText } from '@/core/state/displayText';
import { gradientTextSx } from '@/core/util/gradientTextSx';
import optionalNumber from '@/core/util/optionalNumber';
import { cleanSx } from '@/core/util/sxUtils';
import { insetPadding, type LinePlace } from '@/core/theme/cornerInset';
import { surfaceGradientOf } from '@/core/theme/surfaceGradient';
import { surfaceMaterialOf } from '@/core/theme/surfaceMaterial';
import { CardElementContext } from './useCardElement';
import { CardGlassContext } from './useCardGlass';
import { CardSurfaceContext, surfaceTextSx, type CardSurface } from './useCardSurface';
import cardPaint from './cardPaint';
import useFrameGeometry from './useFrameGeometry';

/** The paint of the Inhaltsfläche: the Kartenanstrich's own, never taken from the layout `sx`. */
const KARTENANSTRICH_KEYS: ReadonlySet<string> = new Set([
    'background',
    'backgroundColor',
    'bgcolor',
    'backgroundImage',
]);

/**
 * Props for {@link module:core/widget/CollectionBase.default}.
 */
interface CollectionBaseProps {
    /** Inner widget content. */
    children?: JSX.Element | JSX.Element[] | (JSX.Element | null)[] | null;
    /** Presentation data produced by {@link module:core/state/useData}. */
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
    /** Additional `sx` passed to the inner Paper (layout); what the Inhaltsfläche paints is the Kartenanstrich's. */
    sx?: SxProps<Theme>;
    /**
     * Declares that the Inhaltsfläche paints a colour of its own and inherits while it is unset (the
     * Dialog widget's view frame, CONTEXT "Kartenanstrich"): set, the colour paints; unset (empty), the
     * surface inherits like every card's, and without the card it keeps the paper — MUI's Paper colour,
     * or the Theme-Verlauf (ADR-0126 no. 5) — where every other widget's content stays transparent.
     * Absent: the content colour is `data.background` under `bgActive`.
     */
    contentInherits?: { background?: string };
    /**
     * A surface of the widget's own behind its card, with the colour of every text on it; the same
     * object while nothing of it changes. An own frame or content colour wins, and without the card there
     * is none (the Kartenanstrich). Absent: the card paints the Widget-Fläche.
     */
    surface?: CardSurface;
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
    contentInherits,
    surface: ownSurface,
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

    // What each surface paints, decided by the Kartenanstrich from the widget's colours, its card, the
    // Theme-Verlauf of the Widget-Fläche (ADR-0126 no. 5) and the glass of the theme (no. 4): the surfaces
    // draw it, the Rahmen-Geometrie decides from it, the contents learn the glass they lie on.
    const theme = useTheme();
    const paperGradient = surfaceGradientOf(theme, 'paper');
    const themeGlass = surfaceMaterialOf(theme);
    const visBorderColor = borderStyles?.['border-color'];
    const ownContentBackground = contentInherits?.background;
    const declaresInherits = contentInherits !== undefined;
    const contentElevation = optionalNumber(widget.data.baseElevation);
    const {
        frame: {
            paint: framePaint,
            backgroundColor: frameBackgroundColor,
            borderColor: frameBorderColor,
            glass: frameGlass,
        },
        content: { paint: contentPaint, borderColor: contentBorderColor },
        contentGlass,
        surface,
    } = useMemo(
        () =>
            cardPaint({
                theme,
                card: !!wrappedContent,
                frame: {
                    inherited: !!data.frameBackgroundInherited,
                    background: data.frameBackground,
                    outlined: !!widget.data.outlinedFrame,
                },
                content: {
                    active: bgActive,
                    background: data.background,
                    elevation: contentElevation,
                    outlined: !!widget.data.outlined,
                    ...(declaresInherits && { inherits: { background: ownContentBackground } }),
                },
                gradient: paperGradient,
                glass: themeGlass,
                borderColor: visBorderColor,
                surface: ownSurface,
            }),
        [
            theme,
            wrappedContent,
            data.frameBackgroundInherited,
            data.frameBackground,
            widget.data.outlinedFrame,
            bgActive,
            data.background,
            contentElevation,
            widget.data.outlined,
            declaresInherits,
            ownContentBackground,
            paperGradient,
            themeGlass,
            visBorderColor,
            ownSurface,
        ],
    );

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
    // the area inside the Eckeneinzug, published with it; under circle and ellipse the whole clipped
    // paper with the Rundungseinzug next to it, which a type planning rectangular content keeps.
    const contentBox = useMeasuredContentBox(contentPaper, content.inset, roundForm);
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

            backgroundColor: frameBackgroundColor,

            borderColor: frameBorderColor,

            // Blur, rim, shadow and the opaque fallbacks of the glass (its tint is the paint above).
            ...frameGlass,

            ...surfaceTextSx(surface),
        });
    }, [backgroundStyles, frameSurface.paint.background, frameBackgroundColor, frameBorderColor, frameGlass, surface]);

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

            borderColor: contentBorderColor,

            borderRadius: roundForm ? '50%' : undefined,

            // A Paper sets a text colour of its own: on the widget's surface that surface's.
            color: surface?.text,

            ...(ownPadding !== undefined && { p: ownPadding }),

            // Layout only: what the Inhaltsfläche paints stays the Kartenanstrich's.
            ...Object.fromEntries(Object.entries(sx ?? {}).filter(([key]) => !KARTENANSTRICH_KEYS.has(key))),

            ...(contentPadding && { padding: contentPadding }),
        });
    }, [
        width,
        height,
        content.paint.background,
        contentBorderColor,
        roundForm,
        surface?.text,
        ownPadding,
        sx,
        contentPadding,
    ]);

    // Header and footer take the widget's text colour, on a surface of the widget's own that surface's.
    const lineColor = surface?.text ?? data.textColorCm;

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
    // its standard (core/theme/widgetFrame, ADR-0117); an emptied one ('') reads as 0, as the padding itself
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
                                ...gradientTextSx(lineColor),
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
                                <CardGlassContext.Provider value={contentGlass}>
                                    <CardSurfaceContext.Provider value={surface}>
                                        <CardElementContext.Provider value={framePaper}>
                                            {children}
                                        </CardElementContext.Provider>
                                    </CardSurfaceContext.Provider>
                                </CardGlassContext.Provider>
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
                                ...gradientTextSx(lineColor),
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
