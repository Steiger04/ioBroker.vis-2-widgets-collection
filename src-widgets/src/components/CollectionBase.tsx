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
 * is square and how far everything keeps away is decided next to the frame
 * ({@link module:components/useFrameCornerInset}); this component lays it out. Without Theme-Ecken
 * nothing changes.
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
import { type SxProps, type Theme } from '@mui/material/styles';
import { displayText } from '../lib/displayText';
import { gradientColor } from '../lib/helper/gradientColor';
import { gradientTextSx } from '../lib/helper/gradientTextSx';
import optionalNumber from '../lib/helper/optionalNumber';
import { cleanSx } from '../lib/helper/sxUtils';
import { keepsAnything, sidesPadding } from '../lib/theme/cornerInset';
import useFrameCornerInset, { type LinePlace } from './useFrameCornerInset';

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

    // The frame header is absent when the widget opts out or the host shows it elsewhere.
    const headerHidden = widget.data.noHeader || hideHeader;

    // Get styles
    const { backgroundStyles, borderStyles } = useStyles(widget.style);

    // Calculate dimensions
    const { width, height } = useSize(containerRef);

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
    const { frameSquare, contentSquare, headerPlace, footerPlace, content, iconInset } = useFrameCornerInset({
        frame: framePaper,
        slot: containerRef,
        header: headerLine,
        footer: footerLine,
        framePaint: {
            background: wrappedContent ? frameBackground : frameBackground || 'transparent',
            elevation: wrappedContent ? 1 : 0,
            outlined: !!widget.data.outlinedFrame,
        },
        contentPaint: { background: contentBackground, elevation: contentElevation, outlined: !!widget.data.outlined },
        ownSx: sx,
        settings: widget.data,
        headerShown: !headerHidden && !!data.header,
        footerShown: !!footerValue,
    });
    const roundForm = !!widget.data.circle || !!widget.data.ellipse;

    // Content-Box: what the children read through useContentBox() instead of measuring themselves —
    // the area inside the Eckeneinzug, published with it.
    const contentBox = useMeasuredContentBox(contentPaper, content.inset, content.added);
    const addsPadding = keepsAnything(content.added);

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
                padding: sidesPadding(content.padding),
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
        content,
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
                                    topRightInset={iconInset}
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
