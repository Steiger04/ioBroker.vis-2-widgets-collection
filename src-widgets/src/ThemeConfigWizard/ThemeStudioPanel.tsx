/**
 * Floating, draggable studio panel that edits the user theme with live preview (ADR-0020).
 *
 * @module ThemeConfigWizard/ThemeStudioPanel
 * @remarks
 * A non-modal `Paper` floats over the canvas. The panel is CHROME only: the draft lifecycle —
 * seed and load, the live canvas preview through the draft store, dirty, save, discard and the
 * end invariant (session ends ⇒ the draft leaves the canvas) — is the
 * {@link module:ThemeConfigWizard/useStudioSession.useStudioSession} Studio session. The
 * panel runs in its own React root outside the widget palette
 * ({@link module:ThemeConfigWizard/studioHost}), mounted on open and unmounted on close, so
 * every open starts fresh (all sections collapsed). Closing discards the draft (canvas snaps back), with a confirm when
 * there are unsaved changes; Save persists it and the per-widget save handoff retires it.
 *
 * ADR-0020 chrome:
 * - **Undo/redo** — header buttons over the session's editor history (ADR-0038; the session
 *   also binds Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, skipped while typing in inputs). Like Escape,
 *   the keys act only inside the panel — the studio is non-modal and stays open over the
 *   vis-2 editor, whose own shortcuts keep working around it.
 * - **Honest dirty state** — the session's dirty flag (undo all the way back reads clean
 *   again), shown as a dot next to the title.
 * - **Resizable like an OS window** — 8 Resize grips (4 edges + 4 corners) plus header
 *   drag via {@link module:hooks/useFloatingPanel}; the geometry `{x, y, w, h|null}`
 *   persists as ONE localStorage entry (`h: null` = Auto height). Clamped live and on
 *   browser-window resize; the stored intent survives clamping.
 * - **Field-level validation** — colour and CSS-variables-prefix errors render at their field;
 *   the footer counter scrolls to the first problem (expanding its section). Only errors
 *   without a field home and warnings keep a compact alert at the bottom.
 *
 * The panel chrome renders in the vis-2 editor's theme family (ADR-0038): it is editor chrome
 * like every configurator. The palette extension point exposes only the host MODE
 * (`themeType`), not the theme object, and the palette React tree does not reliably provide the
 * editor theme by context — so the chrome theme is REBUILT in the editor's family
 * (modernDark/modernLight since the React-19 host update; the palette constants are mirrored
 * locally in `lib/theme/chromeTheme`). It stays unaffected by the theme being EDITED — the draft only flows to the
 * canvas widgets via the draft store, never back into the panel; the canvas is the preview
 * (ADR-0020 decision 2).
 */

import CloseIcon from '@mui/icons-material/Close';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    IconButton,
    Paper,
    Stack,
    ThemeProvider,
    Tooltip,
    Typography,
} from '@mui/material';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import type { Theme as MuiTheme } from '@mui/material/styles';

import Generic from '../Generic';
import ConfirmDiscardDialog from '../components/ConfirmDiscardDialog';
import EditorHistoryButtons from '../components/EditorHistoryButtons';
import FloatingPanelGrips from '../components/FloatingPanelGrips';
import SectionCard from '../components/SectionCard';
import useFloatingPanel, { PANEL_DEFAULT_W } from '../hooks/useFloatingPanel';
import { ensureBundledFontFaces } from '../lib/theme/fontCatalogue';
import { createChromeTheme } from '../lib/theme/chromeTheme';
import { applyPreset, type ThemePreset } from '../lib/theme/presets';
import { resolveCollectionTheme } from '../lib/theme/resolveCollectionTheme';
import type { ThemeValidationIssue } from '../lib/theme/themeTypes';
import { getNestedValue } from '../lib/theme/themeUtils';
import { isTargetInside } from '../lib/useEditorHistory';
import { WIDGET_FRAME_KEYS, widgetFramePath } from '../lib/widgetFrame';
import PresetCards, { presetsSummary } from './PresetCards';
import type { StudioHostProps } from './studioHost';
import { STUDIO_COLOR_FIELDS, colorFieldForIssuePath, colorSectionForPath } from './studioColorFields';
import useStudioSession from './useStudioSession';
import ErweitertSection from './sections/ErweitertSection';
import PaletteSection from './sections/PaletteSection';
import StatusTextSection from './sections/StatusTextSection';
import TypographySection from './sections/TypographySection';
import WidgetFrameSection from './sections/WidgetFrameSection';
import { SURFACE_MATERIAL_ERROR_PATHS, SURFACE_MATERIAL_ISSUE_PARAMS } from './sections/SurfaceMaterialField';

/** localStorage key for the panel geometry (codebase namespacing idiom, cf. RAIL_STORAGE_KEY). */
export const STUDIO_GEOMETRY_KEY = 'vis-2-widgets-collection:theme-studio:geometry';

/** Props for {@link ThemeStudioPanel}: the studio host's props plus the close callback. */
type ThemeStudioPanelProps = StudioHostProps & {
    /** Callback when the panel should close (after draft handling is done). */
    onClose: () => void;
};

/** Footer buttons keep their label on one line (the panel is narrow; the footer wraps instead). */
const FOOTER_BUTTON_SX = { whiteSpace: 'nowrap', flexShrink: 0 } as const;

/** Section ids for controlled expansion (scroll-to-error). */
type SectionKey = 'presets' | 'palette' | 'typography' | 'widgetFrame' | 'statusText' | 'erweitert';

/**
 * Maps a theme path to the section that renders a field for it: colour paths by the field
 * registry; the remaining palette options (mode) live in the palette section.
 */
function sectionForPath(path: string): SectionKey {
    const colorSection = colorSectionForPath(path);
    if (colorSection) {
        return colorSection;
    }
    // The Flächenmaterial sits with the surfaces (ADR-0126 no. 4).
    if (path.startsWith('palette.') || path.startsWith('surfaceMaterial')) {
        return 'palette';
    }
    if (path.startsWith('typography.') || path.startsWith('corners')) {
        return 'typography';
    }
    if (path.startsWith('widgetFrame')) {
        return 'widgetFrame';
    }
    return 'erweitert';
}

/** Non-colour paths whose errors render at their own field (not in the bottom alert). */
const FIELD_ERROR_PATHS: ReadonlySet<string> = new Set([
    'cssVariables.cssVarPrefix',
    ...WIDGET_FRAME_KEYS.map(widgetFramePath),
    ...SURFACE_MATERIAL_ERROR_PATHS,
]);

/** Whether an issue at `path` renders at a field: a colour field or a listed non-colour field. */
const hasFieldHome = (path: string): boolean => Boolean(colorFieldForIssuePath(path)) || FIELD_ERROR_PATHS.has(path);

/** Maps validator issue codes to localized message keys. */
const VALIDATION_CODE_KEYS: Record<string, string> = {
    'invalid-color': 'theme_studio_valid_color',
    'uncomputable-color': 'theme_studio_valid_color_computable',
    'invalid-gradient': 'theme_studio_valid_gradient',
    'invalid-choice': 'theme_studio_valid_choice',
    'reserved-css-var-prefix': 'theme_studio_valid_css_var_prefix',
    'invalid-number': 'theme_studio_valid_number',
    'number-out-of-range': 'theme_studio_valid_range',
    'number-not-integer': 'theme_studio_valid_integer',
    'invalid-type': 'theme_studio_valid_type',
    'unknown-key': 'theme_studio_valid_unknown',
    'invalid-shape': 'theme_studio_valid_shape',
};

/**
 * Formats a validation issue as a friendly localized message, filling its `%s` placeholders from
 * the issue's params (e.g. a range's bounds); falls back to the raw message.
 *
 * @param issue - The issue.
 * @param params - The params as the issue's field shows them; absent: the issue's own.
 */
const formatIssue = (issue: ThemeValidationIssue, params: readonly string[] = issue.params ?? []): string =>
    issue.code && VALIDATION_CODE_KEYS[issue.code]
        ? Generic.t(VALIDATION_CODE_KEYS[issue.code], ...params)
        : issue.message;

/** The params of an issue as the field at its path shows them (a unit of its own), per path. */
const FIELD_ISSUE_PARAMS: Readonly<Record<string, (params: readonly string[]) => string[]>> =
    SURFACE_MATERIAL_ISSUE_PARAMS;

/**
 * The panel chrome around one Studio session: mounting starts the session, unmounting ends it
 * (the studio host mounts the panel on open and unmounts it on close).
 */
function ThemeStudioPanel({ onClose, socket, themeType }: ThemeStudioPanelProps): React.JSX.Element {
    // Window-style chrome: header drag + 8 Resize grips, geometry persisted as one entry
    // (ADR-0020 addendum). Default dock: top-right with a small margin.
    const { panelRef, geometry, activeDrag, dragHandleProps, edgeProps, cornerProps } = useFloatingPanel({
        storageKey: STUDIO_GEOMETRY_KEY,
        active: true,
        defaultGeometry: () =>
            typeof window === 'undefined'
                ? { x: 24, y: 24, w: PANEL_DEFAULT_W, h: null }
                : { x: Math.max(0, window.innerWidth - PANEL_DEFAULT_W - 24), y: 24, w: PANEL_DEFAULT_W, h: null },
        labels: {
            width: Generic.t('theme_studio_resize_width'),
            height: Generic.t('theme_studio_resize_height'),
        },
    });

    // The studio is non-modal and stays open over the vis-2 editor: its keys (undo/redo here,
    // Escape below) act only on events inside the panel.
    const session = useStudioSession(socket, panelRef);
    const { draft: themeObj, validation, dirty, loading, saving } = session;
    // `edit` coalesces continuous edits per path (one slider drag = one undo step).
    const { edit, apply, discard, save } = session;
    const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
    // Panel-owned section expansion (only set once the user toggles or scroll-to-error forces one).
    const [expandedMap, setExpandedMap] = useState<Partial<Record<SectionKey, boolean>>>({});
    const bodyRef = useRef<HTMLDivElement>(null);

    // Panel chrome follows the vis-2 host mode in the modern admin family (ADR-0038):
    // the editor itself renders modernDark/modernLight since the React-19 host update;
    // the palette is mirrored locally (see lib/theme/chromeTheme). Independent of the theme being edited.
    const chromeTheme = useMemo(() => createChromeTheme(themeType), [themeType]);

    // Effective colours for the swatches: the canvas resolution itself, against the chrome
    // theme as stand-in for the editor theme the canvas widgets receive (no overrides — they
    // only touch typography). Inherited fields thus show the canvas colour, "Auto" resolves
    // to the vis-2 mode, and text follows the effective primary exactly as on the canvas.
    const resolvedTheme = useMemo<MuiTheme>(
        () => resolveCollectionTheme(chromeTheme, {}, themeObj),
        [chromeTheme, themeObj],
    );

    // The pickers' preset swatch row: the current theme colours (decision 5), one per colour
    // field in registry order.
    const colorPresets = useMemo<string[]>(
        () => STUDIO_COLOR_FIELDS.map(field => getNestedValue<string>(resolvedTheme, field.path) ?? ''),
        [resolvedTheme],
    );

    // Field-level error lookup (first error per field wins). A slot's own error (e.g. a broken
    // `palette.primary`) belongs to the slot's colour field.
    const issuesByPath = useMemo(() => {
        const map = new Map<string, string>();
        for (const issue of validation.issues) {
            const fieldPath = colorFieldForIssuePath(issue.path)?.path ?? issue.path;
            if (issue.severity === 'error' && fieldPath && !map.has(fieldPath)) {
                const params = issue.params ?? [];
                map.set(fieldPath, formatIssue(issue, FIELD_ISSUE_PARAMS[issue.path]?.(params) ?? params));
            }
        }
        return map;
    }, [validation.issues]);
    const errorFor = useCallback((path: string): string | undefined => issuesByPath.get(path), [issuesByPath]);

    const errorIssues = useMemo(
        () => validation.issues.filter(issue => issue.severity === 'error'),
        [validation.issues],
    );
    const warningIssues = useMemo(
        () => validation.issues.filter(issue => issue.severity === 'warning'),
        [validation.issues],
    );
    // Errors without a field home keep a compact alert at the bottom.
    const nonFieldErrors = useMemo(() => errorIssues.filter(issue => !hasFieldHome(issue.path)), [errorIssues]);

    // Escape closes (with the same discard handling as the close button).
    const requestClose = useCallback((): void => {
        if (dirty) {
            setConfirmDiscardOpen(true);
            return;
        }
        discard();
        onClose();
    }, [dirty, discard, onClose]);

    // Keyboard: Escape inside the panel closes (with the same discard handling as the close
    // button) — elsewhere it stays the vis-2 editor's; the undo/redo keys are bound by the
    // session (ADR-0038), scoped the same way.
    useEffect(() => {
        const onKey = (event: KeyboardEvent): void => {
            if (event.key === 'Escape' && isTargetInside(event.target, panelRef.current)) {
                requestClose();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [requestClose, panelRef]);

    // Scroll-to-error: expand the owning section, then scroll the first marked
    // field (or the section itself) into view — after a tick so the lazily
    // mounted section body exists.
    const scrollToFirstError = useCallback((): void => {
        const first = errorIssues[0];
        if (!first) {
            return;
        }
        const section = sectionForPath(first.path);
        setExpandedMap(map => ({ ...map, [section]: true }));
        window.setTimeout(() => {
            const body = bodyRef.current;
            if (!body) {
                return;
            }
            const target =
                body.querySelector('[data-theme-error]') ?? body.querySelector(`[data-studio-section="${section}"]`);
            target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 150);
    }, [errorIssues]);

    const sectionProps = useCallback(
        (key: SectionKey): { expanded?: boolean; onExpandedChange: (expanded: boolean) => void } => ({
            expanded: expandedMap[key],
            onExpandedChange: expanded => {
                setExpandedMap(map => ({ ...map, [key]: expanded }));
                // Opening typography loads the bundled faces so the family select
                // previews render in their real fonts (lazy — ADR-0020).
                if (expanded && key === 'typography') {
                    void ensureBundledFontFaces();
                }
            },
        }),
        [expandedMap],
    );

    const handleReset = useCallback((): void => {
        apply(() => ({}));
    }, [apply]);

    // A Vorlage replaces the Farbwelt and counts as ONE discrete undo step.
    const handleApplyPreset = useCallback(
        (preset: ThemePreset): void => {
            apply(prev => applyPreset(prev, preset));
        },
        [apply],
    );

    // A successful save ends the session; the save handoff retires the draft on the canvas.
    const handleSave = useCallback(async (): Promise<void> => {
        if (await save()) {
            onClose();
        }
    }, [save, onClose]);

    const confirmDiscard = useCallback((): void => {
        setConfirmDiscardOpen(false);
        discard();
        onClose();
    }, [discard, onClose]);

    return (
        <ThemeProvider theme={chromeTheme}>
            <Paper
                ref={panelRef}
                elevation={8}
                // Focusable without joining the tab order: a click on a bare spot of the panel
                // moves the focus inside, so its scoped keys (Escape, undo/redo) apply.
                tabIndex={-1}
                sx={{
                    outline: 'none',
                    position: 'fixed',
                    left: geometry.x,
                    top: geometry.y,
                    width: geometry.w,
                    // Auto height follows the content up to 80vh; a fixed height renders as-is
                    // (already viewport-clamped by the hook).
                    ...(geometry.h == null ? { maxHeight: '80vh' } : { height: geometry.h }),
                    display: 'flex',
                    flexDirection: 'column',
                    zIndex: 1300,
                    // No hover-transition fight while a grip streams sizes.
                    transition: activeDrag ? 'none' : undefined,
                }}
            >
                {/* 8 window-style Resize grips (ADR-0020 addendum, bare-hairline idiom). */}
                <FloatingPanelGrips
                    edgeProps={edgeProps}
                    cornerProps={cornerProps}
                    activeDrag={activeDrag}
                />

                <Box
                    {...dragHandleProps}
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        px: 1,
                        py: 0.5,
                        borderBottom: 1,
                        borderColor: 'divider',
                    }}
                >
                    <Stack
                        direction="row"
                        spacing={0.5}
                        sx={{ alignItems: 'center', minWidth: 0 }}
                    >
                        <DragIndicatorIcon
                            fontSize="small"
                            color="action"
                        />
                        <Typography
                            variant="subtitle2"
                            noWrap
                        >
                            {Generic.t('theme_wizard_title')}
                        </Typography>
                        {dirty ? (
                            <Tooltip title={Generic.t('theme_studio_dirty')}>
                                <Box
                                    component="span"
                                    sx={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: '50%',
                                        bgcolor: 'warning.main',
                                        flexShrink: 0,
                                    }}
                                />
                            </Tooltip>
                        ) : null}
                    </Stack>
                    <Stack
                        direction="row"
                        spacing={0}
                        sx={{ alignItems: 'center', flexShrink: 0 }}
                    >
                        <EditorHistoryButtons
                            canUndo={session.canUndo}
                            canRedo={session.canRedo}
                            onUndo={session.undo}
                            onRedo={session.redo}
                            size="small"
                        />
                        <IconButton
                            size="small"
                            onClick={requestClose}
                            aria-label={Generic.t('theme_studio_close')}
                        >
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </Stack>
                </Box>

                <Box
                    ref={bodyRef}
                    sx={{ overflowY: 'auto', p: 2, flex: 1, minHeight: 0 }}
                >
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                            <CircularProgress />
                        </Box>
                    ) : (
                        <>
                            <Box data-studio-section="presets">
                                <SectionCard
                                    title={Generic.t('theme_studio_presets')}
                                    summary={presetsSummary(themeObj)}
                                    {...sectionProps('presets')}
                                >
                                    <PresetCards
                                        theme={themeObj}
                                        onApply={handleApplyPreset}
                                    />
                                </SectionCard>
                            </Box>
                            <Box data-studio-section="palette">
                                <PaletteSection
                                    theme={themeObj}
                                    onChange={edit}
                                    resolved={resolvedTheme}
                                    errorFor={errorFor}
                                    colorPresets={colorPresets}
                                    {...sectionProps('palette')}
                                />
                            </Box>
                            <Box data-studio-section="typography">
                                <TypographySection
                                    theme={themeObj}
                                    onChange={edit}
                                    onApply={apply}
                                    {...sectionProps('typography')}
                                />
                            </Box>
                            <Box data-studio-section="widgetFrame">
                                <WidgetFrameSection
                                    theme={themeObj}
                                    onChange={edit}
                                    errorFor={errorFor}
                                    {...sectionProps('widgetFrame')}
                                />
                            </Box>
                            <Box data-studio-section="statusText">
                                <StatusTextSection
                                    theme={themeObj}
                                    onChange={edit}
                                    resolved={resolvedTheme}
                                    errorFor={errorFor}
                                    colorPresets={colorPresets}
                                    {...sectionProps('statusText')}
                                />
                            </Box>
                            <Box data-studio-section="erweitert">
                                <ErweitertSection
                                    theme={themeObj}
                                    onChange={edit}
                                    errorFor={errorFor}
                                    {...sectionProps('erweitert')}
                                />
                            </Box>

                            {session.saveFailed ? (
                                <Alert
                                    severity="error"
                                    sx={{ mt: 2 }}
                                >
                                    {Generic.t('theme_studio_save_error')}
                                </Alert>
                            ) : null}

                            {nonFieldErrors.length > 0 ? (
                                <Alert
                                    severity="error"
                                    sx={{ mt: 2 }}
                                >
                                    <Box
                                        component="ul"
                                        sx={{ margin: 0, paddingLeft: 3, mb: 0 }}
                                    >
                                        {nonFieldErrors.map((issue, index) => (
                                            <li key={`${issue.path}-${index}`}>
                                                <Typography variant="body2">
                                                    {issue.path ? `${issue.path}: ` : ''}
                                                    {formatIssue(issue)}
                                                </Typography>
                                            </li>
                                        ))}
                                    </Box>
                                </Alert>
                            ) : null}

                            {warningIssues.length > 0 ? (
                                <Alert
                                    severity="warning"
                                    sx={{ mt: 2 }}
                                    icon={false}
                                >
                                    <Box
                                        component="ul"
                                        sx={{ margin: 0, paddingLeft: 3, mb: 0 }}
                                    >
                                        {warningIssues.map((issue, index) => (
                                            <li key={`${issue.path}-${index}`}>
                                                <Typography variant="body2">
                                                    {issue.path ? `${issue.path}: ` : ''}
                                                    {formatIssue(issue)}
                                                </Typography>
                                            </li>
                                        ))}
                                    </Box>
                                </Alert>
                            ) : null}
                        </>
                    )}
                </Box>

                <Box
                    sx={{
                        display: 'flex',
                        // Whole buttons wrap, labels never break ("Reset all / to default").
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 1,
                        p: 1.5,
                        borderTop: 1,
                        borderColor: 'divider',
                    }}
                >
                    <Button
                        onClick={handleReset}
                        color="inherit"
                        disabled={loading || saving || Object.keys(themeObj).length === 0}
                        sx={FOOTER_BUTTON_SX}
                    >
                        {Generic.t('theme_wizard_reset')}
                    </Button>
                    {errorIssues.length > 0 ? (
                        <Button
                            size="small"
                            color="error"
                            onClick={scrollToFirstError}
                            sx={{ ...FOOTER_BUTTON_SX, textTransform: 'none' }}
                        >
                            {errorIssues.length === 1
                                ? Generic.t('theme_studio_problems_one')
                                : Generic.t('theme_studio_problems', String(errorIssues.length))}
                        </Button>
                    ) : null}
                    {/* Cancel + Save stay together at the right; on a narrow panel they wrap
                        to their own line as a pair. */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
                        <Button
                            onClick={requestClose}
                            color="inherit"
                            sx={FOOTER_BUTTON_SX}
                        >
                            {Generic.t('cancel')}
                        </Button>
                        <Tooltip title={validation.isValid ? '' : Generic.t('theme_studio_save_invalid')}>
                            <span>
                                <Button
                                    onClick={handleSave}
                                    variant="contained"
                                    // Disabled-when-clean (configurator-design contract): Save needs
                                    // something to commit — dirty flips back to false on a full
                                    // revert / undo-to-start, exactly like the echarts Apply.
                                    disabled={!session.canSave || loading}
                                    sx={FOOTER_BUTTON_SX}
                                >
                                    {saving ? <CircularProgress size={20} /> : Generic.t('save')}
                                </Button>
                            </span>
                        </Tooltip>
                    </Box>
                </Box>
            </Paper>

            <ConfirmDiscardDialog
                open={confirmDiscardOpen}
                text={Generic.t('theme_studio_discard_text')}
                onCancel={() => setConfirmDiscardOpen(false)}
                onConfirm={confirmDiscard}
            />
        </ThemeProvider>
    );
}

export default ThemeStudioPanel;
