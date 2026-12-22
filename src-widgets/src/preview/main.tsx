/**
 * Preview scene host.
 *
 * @module preview/main
 * @remarks
 * Loaded by preview.html. Two URL-driven modes:
 * - `?scene=<slug>` — render that fixture and signal `window.__previewReady` once
 *   fonts/layout settle and the scene is complete (the Playwright driver waits on this,
 *   then screenshots #scene); `window.__previewProblem` says why it never will be.
 * - `?scaffold=<WidgetClass>` — read the widget's field defaults and emit a starter
 *   fixture source via `window.__scaffoldSource` (Phase 2 `--new`).
 */

import { useEffect, useState, type JSX } from 'react';
import { createRoot } from 'react-dom/client';
import { Theme } from '@iobroker/gui-components';

import CollectionProvider from '@/core/widget/CollectionProvider';
import en from '@/i18n/en.json';
import { fieldReadingOf } from '@/core/widget/fieldReading';
import { I18N_PREFIX } from '@/core/util/translate';
import { buildPreviewContext } from './mockContext';
import { scenes, sceneSlugs } from './scenes';
import { buildScaffoldSource, slugFor } from './scaffold';
import type { Completion, PreviewScene } from './types';

interface PreviewWindow extends Window {
    __scenes?: string[];
    __previewReady?: boolean;
    __previewProblem?: string;
    __scaffoldSlug?: string;
    __scaffoldSource?: string;
}

const win = window as PreviewWindow;
win.__scenes = sceneSlugs;

/**
 * The host's `t` for the scenes: the English text of a key, its `%s` filled in order. preview.html's
 * stub only passes keys through, enough for scaffolding; a body that writes its status, hints and
 * labels as texts (the Raumthermostat) would show its keys in the image.
 */
const englishText = (key: string, ...args: unknown[]): string => {
    const texts = en as Record<string, string>;
    const text = texts[key.startsWith(I18N_PREFIX) ? key.slice(I18N_PREFIX.length) : key] ?? key;
    return args.reduce<string>((filled, arg) => filled.replace('%s', String(arg)), text);
};
(window.visRxWidget as unknown as { t: typeof englishText }).t = englishText;

/**
 * Runs the page on the scene's clock (`PreviewScene.now`): `Date.now()` and `new Date()` start at
 * that instant and flow on in real time, so a body that reads the time of day draws the same image
 * whenever the generator runs. One scene renders per page load, so the clock is set once, before
 * the first render.
 */
function installSceneClock(now: number): void {
    const RealDate = Date;
    const offset = now - RealDate.now();
    const sceneNow = (): number => RealDate.now() + offset;
    class SceneDate extends RealDate {
        constructor(...args: unknown[]) {
            if (args.length === 0) {
                super(sceneNow());
            } else {
                super(...(args as [string | number | Date]));
            }
        }

        static now(): number {
            return sceneNow();
        }
    }
    window.Date = SceneDate as DateConstructor;
}

const clockScene = scenes[new URLSearchParams(location.search).get('scene') ?? ''];
if (clockScene?.now !== undefined) {
    installSceneClock(clockScene.now);
}

/** A scene that has nothing to wait for. */
const completeAtOnce = (): Completion => ({ isComplete: true });

interface BodyProps {
    readonly scene: PreviewScene;
    readonly onCompletion: (completion: Completion) => void;
}

/** The body, and whether it shows all it is to show. */
function SceneBody({ scene, onCompletion }: BodyProps): JSX.Element {
    const useCompletion = scene.useCompletion ?? completeAtOnce;
    const { isComplete, problem } = useCompletion();
    useEffect(() => onCompletion({ isComplete, problem }), [onCompletion, isComplete, problem]);
    const Body = scene.component;
    return <Body />;
}

function SceneView({ scene, mode, onCompletion }: BodyProps & { readonly mode?: 'light' | 'dark' }): JSX.Element {
    // CLI `?mode=` overrides the fixture's declared mode (default light), so one
    // scene renders in either theme without duplicating the fixture.
    const effectiveMode = mode ?? scene.context.mode ?? 'light';
    const effectiveScene = { ...scene, context: { ...scene.context, mode: effectiveMode } };
    // The scenes render the English texts (`englishText`), so numbers and times follow English too.
    const context = Object.assign(buildPreviewContext(effectiveScene), { lang: 'en' });
    // Canvas background follows the theme surface so dark mode renders faithfully
    // (dark canvas + dark card + visible elevation shadow), not "dark card on white".
    const canvasBg = Theme(effectiveMode).palette.background.default;
    return (
        // The provider reads the scene's widget class as `Generic` reads it (core/widget/fieldReading): the id
        // fields with the shared pick, the palette's defaults and the fields a list type builds.
        <CollectionProvider
            context={context}
            hostAllowsCard={effectiveScene.context.hostAllowsCard}
            reading={scene.widgetClass && fieldReadingOf(scene.widgetClass).reading}
        >
            {/* #scene is the screenshot canvas. Inner padding gives the card
                margin so its elevation shadow isn't clipped at the edge —
                matching the carded sibling previews (state, gauge, …). */}
            <div
                id="scene"
                style={{ width: scene.size.width, height: scene.size.height, background: canvasBg }}
            >
                {/* Inner padding (per scene, default 24) gives carded bodies margin so
                    their elevation shadow isn't clipped at the edge — full-bleed scenes
                    (echarts) pass 0 so the plot owns the whole image. */}
                <div style={{ width: '100%', height: '100%', padding: scene.padding ?? 24, boxSizing: 'border-box' }}>
                    <SceneBody
                        scene={scene}
                        onCompletion={onCompletion}
                    />
                </div>
            </div>
        </CollectionProvider>
    );
}

function App(): JSX.Element {
    const params = new URLSearchParams(location.search);
    const scaffold = params.get('scaffold');
    const sceneSlug = params.get('scene');
    const modeParam = params.get('mode');
    const mode = modeParam === 'light' || modeParam === 'dark' ? modeParam : undefined;
    const [ready, setReady] = useState(false);
    const [completion, setCompletion] = useState<Completion>({ isComplete: false });
    const [scaffoldSource, setScaffoldSource] = useState<string | null>(null);

    // Scaffold mode: emit the generated fixture source, then fall through to
    // render the freshly scaffolded scene so the author sees it immediately.
    useEffect(() => {
        if (!scaffold) {
            return;
        }
        let active = true;
        buildScaffoldSource(scaffold)
            .then(src => {
                if (active) {
                    setScaffoldSource(src);
                }
            })
            .catch((e: unknown) => console.error(`Scaffold failed for ${scaffold}:`, e));
        return () => {
            active = false;
        };
    }, [scaffold]);

    // Wait for fonts + two frames so layout settles before signalling ready.
    useEffect(() => {
        let active = true;
        void document.fonts.ready.then(() => {
            requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                    if (active) {
                        setReady(true);
                    }
                }),
            );
        });
        return () => {
            active = false;
        };
    }, []);

    const scene = sceneSlug ? scenes[sceneSlug] : undefined;

    // The handshake gen-previews waits for, published once the render is committed.
    useEffect(() => {
        win.__scaffoldSlug = scaffold ? slugFor(scaffold) : undefined;
        win.__scaffoldSource = scaffoldSource ?? undefined;
        win.__previewReady = ready && completion.isComplete && Boolean(scene);
        win.__previewProblem = completion.problem;
    });

    if (scaffold) {
        return (
            <div style={{ padding: 16, fontFamily: 'monospace' }}>
                {scaffoldSource ? `Scaffolded: ${slugFor(scaffold)}.tsx` : 'Scaffolding…'}
            </div>
        );
    }

    if (!scene) {
        return (
            <div style={{ padding: 16 }}>
                Unknown scene <code>{sceneSlug}</code>. Available: {sceneSlugs.join(', ')}
            </div>
        );
    }

    return (
        <SceneView
            scene={scene}
            mode={mode}
            onCompletion={setCompletion}
        />
    );
}

const root = document.getElementById('root');
if (root) {
    createRoot(root).render(<App />);
}
