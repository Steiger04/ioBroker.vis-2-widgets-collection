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
 * With Theme-Ecken the contents keep the Eckeneinzug ({@link module:lib/theme/cornerInset},
 * ADR-0125) as the inner Paper's padding, so the Content-Box is the area inside it: the inner
 * Paper's own corners, or — where it is square or invisible — the Rahmenfläche's beyond the padding
 * between the two. A surface that paints nothing is not rounded. Header and footer keep the
 * Rahmenfläche's Eckeneinzug of their two corners on both axes, the corner icon that of the top-right
 * corner (ADR-0125 no. 5). Without Theme-Ecken nothing changes.
 */

import { Box, Paper, Typography } from '@mui/material';
import { useContext, useMemo, useState, type JSX } from 'react';
import { CollectionContext } from '../components/CollectionProvider';
import { ContentBoxContext, useMeasuredContentBox } from '../hooks/useContentBox';
import CornerIcon from './CornerIcon';
import { translate } from '../lib/translate';
import useElementDimensions from '../hooks/useElementDimensions';
import useSignals from '../hooks/useSignals';
import useSize from '../hooks/useSize';
import useStyles from '../hooks/useStyles';
import { type StyleData } from '../hooks/useData/types';
import { useTheme, type SxProps, type Theme } from '@mui/material/styles';
import { displayText } from '../lib/displayText';
import { gradientColor } from '../lib/helper/gradientColor';
import { gradientTextSx } from '../lib/helper/gradientTextSx';
import optionalNumber from '../lib/helper/optionalNumber';
import { cleanSx } from '../lib/helper/sxUtils';
import {
    cornerGeometryOf,
    cornerInset,
    cornerInsets,
    lineInset,
    NO_CORNER_INSET,
    type CornerGeometry,
    type CornerInset,
} from '../lib/theme/cornerInset';
import { isPlainObject } from '../lib/theme/themeUtils';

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
    /** Additional `sx` passed to the inner Paper. */
    sx?: SxProps<Theme>;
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

/**
 * Whether a frame surface paints anything (ADR-0125 no. 7): a colour — an unset one is MUI's Paper
 * colour —, a shadow or an outline. One that paints nothing is not rounded and keeps no Eckeneinzug.
 *
 * @param background - The surface's resolved `background`.
 * @param elevation - Its shadow depth.
 * @param outlined - Whether it draws the outline.
 * @returns Whether anything of the surface is visible.
 */
function surfacePaints(background: unknown, elevation: number, outlined: boolean): boolean {
    return outlined || elevation > 0 || background !== 'transparent';
}

/**
 * Whether a surface of this size would keep an Eckeneinzug if it painted: some corner, as the
 * browser draws it, above the vis-2 radius. False without Theme-Ecken.
 */
function wouldInset(
    geometry: CornerGeometry | undefined,
    size: { width: number; height: number } | undefined,
): boolean {
    const { topLeft, topRight, bottomRight, bottomLeft } = cornerInsets(geometry, {
        paints: true,
        square: false,
        size,
    });
    return topLeft > 0 || topRight > 0 || bottomRight > 0 || bottomLeft > 0;
}

/** Per side `inset` less `held`, never negative. */
function beyond(inset: CornerInset, held: number | CornerInset): CornerInset {
    const sides = typeof held === 'number' ? { top: held, right: held, bottom: held, left: held } : held;
    return {
        top: Math.max(0, inset.top - sides.top),
        right: Math.max(0, inset.right - sides.right),
        bottom: Math.max(0, inset.bottom - sides.bottom),
        left: Math.max(0, inset.left - sides.left),
    };
}

/** A measured size, or `undefined` while either side is unknown. */
function sizeOf(width: number | undefined, height: number | undefined): { width: number; height: number } | undefined {
    return width === undefined || height === undefined ? undefined : { width, height };
}

/** Per side the larger of `inset` and `held`. */
function atLeast(inset: CornerInset, held: number): CornerInset {
    return {
        top: Math.max(inset.top, held),
        right: Math.max(inset.right, held),
        bottom: Math.max(inset.bottom, held),
        left: Math.max(inset.left, held),
    };
}

/** The Eckeneinzug of the contents, the inner Paper's padding, and what that padding adds to the widget's own. */
interface ContentInset {
    inset: CornerInset;
    padding: CornerInset;
    added: CornerInset;
}

/** No Eckeneinzug: the inner Paper keeps the widget's own padding as it is. */
const NO_CONTENT_INSET: ContentInset = { inset: NO_CORNER_INSET, padding: NO_CORNER_INSET, added: NO_CORNER_INSET };

/** Where a frame line keeps its text with Theme-Ecken, px: from the Rahmenfläche's top or bottom edge, and from its sides. */
interface LinePlace {
    edge: number;
    left: number;
    right: number;
}

/**
 * Where a frame line sits within the Eckeneinzug (ADR-0125 no. 5): from its edge by the inset of the
 * two corners there, the half padding it already keeps counted towards it — the larger, never the
 * sum —; from the sides by what the rule asks at its two ends ({@link lineInset}).
 *
 * @param shown - Whether the line shows text; an empty or hidden line moves nothing.
 * @param edgeCorners - The larger inset of the two corners on the line's edge.
 * @param halfPadding - The half padding the line keeps from the edge, px.
 * @param ends - The spacing the line keeps at its left and right end.
 * @param ends.left - At its left end, px.
 * @param ends.right - At its right end, px.
 * @returns The line's place, or `undefined` where it keeps its place as without Theme-Ecken.
 */
function linePlace(
    shown: boolean,
    edgeCorners: number,
    halfPadding: number,
    ends: { left: number; right: number },
): LinePlace | undefined {
    return shown && (edgeCorners > halfPadding || ends.left > 0 || ends.right > 0)
        ? { edge: Math.max(edgeCorners, halfPadding), left: ends.left, right: ends.right }
        : undefined;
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

    // The collection theme: its Theme-Ecken and the vis-2 radius (ADR-0125), undefined without corners.
    const theme = useTheme();
    const geometry = cornerGeometryOf(theme);

    // The frame header is absent when the widget opts out or the host shows it elsewhere.
    const headerHidden = widget.data.noHeader || hideHeader;

    // Get styles
    const { backgroundStyles, borderStyles } = useStyles(widget.style);

    // Calculate dimensions
    const { width, height } = useSize(containerRef);

    // The sizes the surfaces are drawn at: the browser scales large corners down to fit a small
    // surface, and the Eckeneinzug counts the radius it draws (ADR-0125). The Inhaltsfläche fills
    // BASE-BOX-1's content area — square: its shorter side —; header and footer lines hold their
    // height between the Rahmenfläche's edge and the Inhaltsfläche. Unknown until measured; observed
    // only with Theme-Ecken.
    const frameMeasured = useElementDimensions(geometry ? framePaper : null);
    const slotMeasured = useElementDimensions(geometry ? containerRef : null);
    const headerMeasured = useElementDimensions(geometry ? headerLine : null).height;
    const footerMeasured = useElementDimensions(geometry ? footerLine : null).height;
    const headerHeight = headerMeasured ?? 0;
    const footerHeight = footerMeasured ?? 0;
    const slotSide =
        slotMeasured.width === undefined || slotMeasured.height === undefined
            ? undefined
            : Math.min(slotMeasured.width, slotMeasured.height);
    const contentWidth = widget.data.square ? slotSide : slotMeasured.width;
    const contentHeight = widget.data.square ? slotSide : slotMeasured.height;

    // Without the card an unset frame paints nothing: its terminal, the paper, names the card (ADR-0004).
    const frameBackground = !wrappedContent && data.frameBackgroundInherited ? '' : data.frameBackground;
    const contentBackground =
        bgActive && wrappedContent
            ? data.background
            : bgActive
              ? data.background || 'transparent'
              : wrappedContent
                ? undefined
                : 'transparent';
    const contentElevation = widget.data.outlined ? 0 : (optionalNumber(widget.data.baseElevation) ?? 0);

    // A widget's own sx on the inner Paper (plain object): its background is what the Paper paints,
    // its uniform padding (`p`, spacing units) is spacing the contents already keep.
    const ownSx = isPlainObject(sx) ? (sx as Record<string, unknown>) : undefined;
    const ownBackground: unknown = ownSx && 'background' in ownSx ? ownSx.background : contentBackground;
    const ownPadding = Number(ownSx?.p ?? ownSx?.padding ?? 0) || 0;

    // Whether each surface paints anything (ADR-0125 no. 7) — it matters only where Theme-Ecken
    // inset: an invisible surface is not rounded then, without them everything draws as before.
    const framePaints = surfacePaints(
        wrappedContent ? frameBackground : frameBackground || 'transparent',
        wrappedContent ? 1 : 0,
        !!widget.data.outlinedFrame,
    );
    const contentPaints = surfacePaints(ownBackground, contentElevation, !!widget.data.outlined);
    const frameWidth = frameMeasured.width;
    const frameHeight = frameMeasured.height;
    // An invisible surface turns square only where its Theme-Ecken would inset (spec user story 10):
    // at or below the vis-2 radius it keeps the rounding it has without Theme-Ecken.
    const frameSquare =
        !!widget.data.squaredCorner || (!framePaints && wouldInset(geometry, sizeOf(frameWidth, frameHeight)));
    const contentSquare =
        !widget.data.basePadding ||
        !!widget.data.squaredCorner ||
        (!contentPaints && wouldInset(geometry, sizeOf(contentWidth, contentHeight)));
    const roundForm = !!widget.data.circle || !!widget.data.ellipse;
    const basePaddingPx = parseFloat(theme.spacing(optionalNumber(widget.data.basePadding) ?? 0)) || 0;
    const ownPaddingPx = parseFloat(theme.spacing(ownPadding)) || 0;

    // The Rahmenfläche's Eckeneinzug per corner: what lies at one or two of its corners keeps it —
    // header and footer, the corner icon (ADR-0125 no. 5). Circle and ellipse round only the
    // Inhaltsfläche: the Rahmenfläche keeps its Theme-Ecken, and so do the lines on it.
    const frameCorners = useMemo(
        () =>
            cornerInsets(geometry, {
                paints: framePaints,
                square: frameSquare,
                size: sizeOf(frameWidth, frameHeight),
            }),
        [geometry, framePaints, frameSquare, frameWidth, frameHeight],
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

    // The lines' ends keep out of every arc that reaches their height — on a small surface the
    // browser lets one corner span almost the whole side. The distance to the far edge is known
    // once the Rahmenfläche and the line are measured.
    const halfPaddingPx = basePaddingPx / 2;
    const frameSurface = { paints: framePaints, square: frameSquare, size: sizeOf(frameWidth, frameHeight) };
    const farGap = (edge: number, line: number | undefined): number | undefined =>
        frameHeight === undefined || line === undefined ? undefined : frameHeight - edge - line;
    const headerEdge = Math.max(frameCorners.topLeft, frameCorners.topRight, halfPaddingPx);
    const footerEdge = Math.max(frameCorners.bottomLeft, frameCorners.bottomRight, halfPaddingPx);
    const headerPlace = linePlace(
        !headerHidden && !!data.header,
        Math.max(frameCorners.topLeft, frameCorners.topRight),
        halfPaddingPx,
        lineInset(geometry, frameSurface, { top: headerEdge, bottom: farGap(headerEdge, headerMeasured) }),
    );
    const footerPlace = linePlace(
        !!footerValue,
        Math.max(frameCorners.bottomLeft, frameCorners.bottomRight),
        halfPaddingPx,
        lineInset(geometry, frameSurface, { top: farGap(footerEdge, footerMeasured), bottom: footerEdge }),
    );
    // How much further the lines sit from the edge than their half padding: spacing the contents keep too.
    const headerDrop = headerPlace ? headerPlace.edge - basePaddingPx / 2 : 0;
    const footerRise = footerPlace ? footerPlace.edge - basePaddingPx / 2 : 0;

    // The contents' Eckeneinzug (ADR-0125): the inner Paper's own corners, or the Rahmenfläche's
    // beyond the padding between the two (a square or invisible inner Paper, padding 0) — the larger
    // per side. Circle and ellipse keep their own round clip. A widget's own padding counts towards it.
    const contentInset = useMemo((): ContentInset => {
        if (!geometry || roundForm) {
            return NO_CONTENT_INSET;
        }
        // Between the Rahmenfläche's edge and the Inhaltsfläche: the padding, plus the header line
        // above and the footer line below, each with its own Eckeneinzug.
        const held = {
            top: basePaddingPx + headerHeight + headerDrop,
            right: basePaddingPx,
            bottom: basePaddingPx + footerHeight + footerRise,
            left: basePaddingPx,
        };
        const frameSize = sizeOf(frameMeasured.width, frameMeasured.height);
        const fromFrame = beyond(
            cornerInset(geometry, { paints: framePaints, square: frameSquare, size: frameSize }, held),
            held,
        );
        const contentSize = sizeOf(contentWidth, contentHeight);
        const inset = cornerInset(
            geometry,
            { paints: contentPaints, square: contentSquare, size: contentSize },
            fromFrame,
        );
        const padding = atLeast(inset, ownPaddingPx);
        return { inset, padding, added: beyond(padding, ownPaddingPx) };
    }, [
        geometry,
        roundForm,
        framePaints,
        frameSquare,
        contentPaints,
        contentSquare,
        basePaddingPx,
        ownPaddingPx,
        headerHeight,
        footerHeight,
        headerDrop,
        footerRise,
        frameMeasured.width,
        frameMeasured.height,
        contentWidth,
        contentHeight,
    ]);

    // The corner icon keeps the inset of its corner, the top right (ADR-0125 no. 5): the Rahmenfläche's
    // where it paints and is round, else the painted Inhaltsfläche's (circle and ellipse keep their own
    // round clip). It is anchored outside both surfaces — their clip does not reach it — so it moves in
    // by the whole inset: it keeps to the arc as it does at the vis-2 radius.
    const iconInset = useMemo((): number => {
        if (framePaints && !frameSquare) {
            return frameCorners.topRight;
        }
        if (roundForm) {
            return 0;
        }
        return cornerInsets(geometry, {
            paints: contentPaints,
            square: contentSquare,
            size: sizeOf(contentWidth, contentHeight),
        }).topRight;
    }, [
        framePaints,
        frameSquare,
        frameCorners,
        roundForm,
        geometry,
        contentPaints,
        contentSquare,
        contentWidth,
        contentHeight,
    ]);

    // Content-Box: what the children read through useContentBox() instead of measuring themselves —
    // the area inside the Eckeneinzug, published with it.
    const contentBox = useMeasuredContentBox(contentPaper, contentInset.inset, contentInset.added);
    const { added } = contentInset;
    const addsPadding = added.top > 0 || added.right > 0 || added.bottom > 0 || added.left > 0;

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

            background: wrappedContent ? frameBackground : frameBackground || 'transparent',

            backgroundColor: wrappedContent
                ? gradientColor(frameBackground)
                    ? undefined
                    : frameBackground
                : gradientColor(frameBackground)
                  ? 'transparent'
                  : frameBackground,

            borderColor: !wrappedContent ? frameBackground || borderStyles?.['border-color'] : '',
        });
    }, [backgroundStyles, borderStyles, frameBackground, wrappedContent]);

    // Build memoized sx object for inner Paper
    const paper1Sx = useMemo((): SxProps<Theme> | undefined => {
        return cleanSx({
            overflow: 'hidden',
            width,
            height,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',

            background: contentBackground,

            borderColor: !wrappedContent ? data.background || borderStyles?.['border-color'] : '',

            borderRadius: roundForm ? '50%' : undefined,

            ...sx,

            // The Eckeneinzug, the widget's own padding counted towards it — only where it asks for
            // more than that padding (with Theme-Ecken above the vis-2 radius).
            ...(addsPadding && {
                padding: `${contentInset.padding.top}px ${contentInset.padding.right}px ${contentInset.padding.bottom}px ${contentInset.padding.left}px`,
            }),
        });
    }, [
        width,
        height,
        contentBackground,
        wrappedContent,
        data.background,
        borderStyles,
        roundForm,
        sx,
        contentInset,
        addsPadding,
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
            // Without the card (own or inherited noCard, embedded) the transparent frame surface casts
            // no shadow; with the card it keeps MUI's default 1 (ADR-0117 addendum, decision 5).
            elevation={wrappedContent ? 1 : 0}
            // Square by the widget's own squaredCorner, and — with Theme-Ecken — when it paints nothing.
            square={frameSquare}
            variant={widget.data.outlinedFrame ? 'outlined' : 'elevation'}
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
                            elevation={contentElevation}
                            square={contentSquare}
                            variant={widget.data.outlined ? 'outlined' : 'elevation'}
                            sx={paper1Sx}
                        >
                            {/* The corner icon is the slot's first element, absolutely positioned
                                — out of the flow, it leaves the measured Content-Box unchanged. */}
                            {cornerIcon !== false && (
                                <CornerIcon
                                    data={cornerIcon ?? data}
                                    cornerInset={iconInset}
                                />
                            )}
                            <ContentBoxContext.Provider value={contentBox}>{children}</ContentBoxContext.Provider>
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
