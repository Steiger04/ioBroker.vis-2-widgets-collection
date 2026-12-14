/**
 * A widget of the family Zeit & Datum at the widget seam: its class rendered from raw data as vis-2 renders it,
 * in a given box — the one scene every type of the family is mounted with.
 *
 * @module testing/dateTimeScene
 * @remarks
 * Set the clock first (`testing/deviceClock`): time is an input of everything here.
 * Import it before the class of the widget type: it brings the host's base class (`testing/hostWidgetClass`).
 * The box is the frame's Content-Box, the widget's size less `STANDARD_FRAME`; the Inhaltsabstand is still in it.
 * It stays with the family until a second one needs it (ADR-0122).
 *
 * The connection takes what a widget writes (`setState`): the mounted widget keeps every write in `writes`, and the
 * server answers as the scene says, by default with its answer and then the echo, a reported update with a new
 * `ts` (`lc` only for a changed value). The echo takes the way of every report, as `update({ values })` does; the
 * widget's own `setState` (the Schreibkette's optimistic value and its take-back) lands in the values it shows.
 */
import './hostWidgetClass';

import { act, type ReactElement } from 'react';

import { Theme } from '@iobroker/gui-components';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { InjectedTextWidthsContext } from '@/widgets/families/datetime/shared/textWidths';
import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { installInertResizeObserver } from './collectionScene';
import { createTestRoot } from './testRoots';

installInertResizeObserver();

/**
 * How the server answers a write (`setState`): `echo` — its answer, then a reported update with a new `ts` (`lc`
 * only for a changed value, `ack: false`); `taken` — its answer without an echo; `rejected` — a rejection with a
 * message (`permissionError`, `NOT_CONNECTED` …); `pending` — no answer at all. With delays in ms after the write:
 * `answerAfter` for the answer, `echoAfter` for the echo (by default right after the answer; earlier than the answer
 * is the echo before the answer).
 */
export type WriteAnswer =
    | 'echo'
    | 'taken'
    | 'rejected'
    | 'pending'
    | { readonly answer: 'echo'; readonly answerAfter?: number; readonly echoAfter?: number }
    | { readonly answer: 'taken'; readonly answerAfter?: number }
    | { readonly answer: 'rejected'; readonly error?: string; readonly answerAfter?: number }
    | { readonly answer: 'pending' };

/** A write the widget sent: the state, the value, its `ack` and the moment of the test's clock. */
export interface SceneWrite {
    readonly id: string;
    readonly value: unknown;
    readonly ack: unknown;
    readonly at: number;
}

/** What a widget of the family is rendered from. */
export interface DateTimeScene {
    /** The stored data; what is left out reads as the palette's default. */
    data?: Record<string, unknown>;
    /** What the project stores where the host puts something else into `data`: a binding `{id}`. */
    stored?: Record<string, unknown>;
    /** The reported states as the host holds them (`<id>.val`, `<id>.ts` …). */
    values?: Record<string, unknown>;
    /** The vis-2 style of the widget (font, colours …). */
    style?: Record<string, unknown>;
    box?: ContentBox;
    /** The widths of its texts in em as the browser measures them; what is left out is the fixed width. */
    textWidths?: Record<string, number>;
    lang?: string;
    /** The date format of ioBroker; by default none is set. */
    dateFormat?: string;
    /**
     * ioBroker's system settings, the whole `common` of `system.config` (`latitude`, `longitude`,
     * `firstDayOfWeek`, `language` …); by default the Standort of the Prüfmoment and nothing else, so no
     * `firstDayOfWeek`.
     */
    system?: Readonly<Record<string, unknown>>;
    /** Whether it stands on the canvas of the editor, where it tells its panel what holds. */
    editMode?: boolean;
    /** The host's `getObject`: the objects ioBroker holds; none by default. */
    objects?: (id: string) => Promise<unknown>;
    /** How the server answers a write, unless {@link DateTimeScene.answers} names its state; by default `echo`. */
    answer?: WriteAnswer;
    /** How the server answers a write, per state. */
    answers?: Readonly<Record<string, WriteAnswer>>;
}

/** A widget of the family on the page. */
export interface MountedDateTimeWidget {
    container: HTMLElement;
    /** Renders it anew, with what has changed. */
    update: (changed: DateTimeScene) => Promise<void>;
    /** Every write it sent, in order. */
    writes: readonly SceneWrite[];
}

/**
 * What the page of vis-2 provides around every widget: a theme with colour schemes as CSS variables. A theme provider
 * beneath it merges with it, so `useTheme()` in a widget carries those schemes beside the widget's own colours.
 */
const PAGE_THEME = createTheme({ cssVariables: { disableCssColorScheme: true } });

/** The Standort of the Prüfmoment: Berlin. */
const PRUEFSTANDORT = { latitude: 52.52, longitude: 13.405 };

/** The answer of the server to a write, spelled out. */
interface Answer {
    readonly kind: 'echo' | 'taken' | 'rejected' | 'pending';
    readonly answerAfter: number;
    readonly echoAfter: number;
    readonly error: string;
}

/** Spells out how the server answers. */
function answerOf(given: WriteAnswer | undefined): Answer {
    const answer = typeof given === 'object' ? given : { answer: given ?? 'echo' };
    const answerAfter = 'answerAfter' in answer ? (answer.answerAfter ?? 0) : 0;
    return {
        kind: answer.answer,
        answerAfter,
        echoAfter: 'echoAfter' in answer ? (answer.echoAfter ?? answerAfter) : answerAfter,
        error: 'error' in answer ? (answer.error ?? 'permissionError') : 'permissionError',
    };
}

/**
 * Runs something after a delay: never at once, as nothing of a server comes back within the call that wrote.
 *
 * @param after - The delay in ms; none: in the next microtask.
 * @param run - What runs.
 */
function later(after: number, run: () => void): void {
    if (after > 0) {
        setTimeout(run, after);
    } else {
        queueMicrotask(run);
    }
}

/**
 * The host's connection: no state, the objects of the scene, and the writes, answered as the scene says.
 *
 * @param objectOf - The objects of the scene as they stand.
 * @param written - Takes a write and answers it.
 * @returns The connection.
 */
const socketOf = (
    objectOf: () => DateTimeScene['objects'],
    written: (id: string, value: unknown, ack: unknown) => Promise<void>,
): object => ({
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: (id: string): Promise<unknown> => objectOf()?.(id) ?? Promise.resolve(null),
    setState: written,
});

/** The class of a widget type of the family, as it is exported. */
export type DateTimeWidgetType = new (props: never) => object;

/** The widget's class as the host uses it. */
type WidgetClass = new (props: unknown) => {
    state: unknown;
    setState: (patch: unknown) => void;
    renderWidgetBody: (props: unknown) => ReactElement;
};

/** The part of the widget's state a `setState` of the widget may change in the scene. */
interface WidgetState {
    values: Record<string, unknown>;
}

/**
 * Renders a widget of the family.
 *
 * @param type - The class of its widget type.
 * @param scene - What it is rendered from; the box holds everything by default.
 * @returns The widget.
 */
export async function mountDateTimeWidget(
    type: DateTimeWidgetType,
    scene: DateTimeScene = {},
): Promise<MountedDateTimeWidget> {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    let current: DateTimeScene = {};
    const writes: SceneWrite[] = [];
    // What the server holds per state: from the values reported last, never from the widget's optimistic ones.
    let reported: Record<string, unknown> = {};
    // A report of the server renders the widget anew; set to the rendering once there is one (below).
    let redraw = (): void => undefined;

    /** The server reports an update of a state after a write: a new `ts`, `lc` only for a changed value. */
    const echo = (id: string, value: unknown): void => {
        // A server that answers late finds the widget gone: the test is over.
        if (!container.isConnected) {
            return;
        }
        const ts = Math.max(Date.now(), Number(reported[`${id}.ts`] ?? 0) + 1);
        const changed = !Object.is(reported[`${id}.val`], value);
        const report = {
            [`${id}.val`]: value,
            [`${id}.ts`]: ts,
            [`${id}.lc`]: changed ? ts : reported[`${id}.lc`],
            [`${id}.ack`]: false,
        };
        reported = { ...reported, ...report };
        current = { ...current, values: { ...current.values, ...report } };
        act(() => redraw());
    };

    const written = (id: string, value: unknown, ack: unknown): Promise<void> => {
        writes.push({ id, value, ack, at: Date.now() });
        const answer = answerOf(current.answers?.[id] ?? current.answer);
        if (answer.kind === 'echo') {
            later(answer.echoAfter, () => echo(id, value));
        }
        if (answer.kind === 'pending') {
            return new Promise<void>(() => undefined);
        }
        return new Promise<void>((resolve, reject) =>
            later(answer.answerAfter, () => (answer.kind === 'rejected' ? reject(new Error(answer.error)) : resolve())),
        );
    };

    // One connection per widget on the page, as the host has one.
    const socket = socketOf(() => current.objects, written);

    /** Renders the widget from the scene as it stands. */
    const draw = (): void => {
        const { data = {}, stored = {}, values = {}, style = {}, lang = 'de', dateFormat = '' } = current;
        const {
            box = { width: 480, height: 480 },
            textWidths = {},
            system = PRUEFSTANDORT,
            editMode = false,
        } = current;
        const widget = new (type as unknown as WidgetClass)({
            context: {
                socket,
                themeType: 'light',
                lang,
                dateFormat,
                theme: Theme('light'),
                systemConfig: { common: system },
            },
        });
        widget.state = { rxData: data, rxStyle: style, values, editMode };
        // eslint-disable-next-line @typescript-eslint/no-use-before-define -- the widget's setState renders it anew
        widget.setState = setWidgetState;
        root.render(
            <ThemeProvider theme={PAGE_THEME}>
                <InjectedTextWidthsContext.Provider value={textWidths}>
                    <InjectedContentBoxContext.Provider value={box}>
                        {widget.renderWidgetBody({
                            id: 'w000001',
                            widget: { data: { ...data, ...stored }, style },
                            style: {},
                            refService: { current: null },
                        })}
                    </InjectedContentBoxContext.Provider>
                </InjectedTextWidthsContext.Provider>
            </ThemeProvider>,
        );
    };

    /** The widget's `setState`: the values it patches are what it shows from then on. */
    const setWidgetState = (patch: unknown): void => {
        const state: WidgetState = { values: current.values ?? {} };
        const next = (typeof patch === 'function' ? (patch as (prev: WidgetState) => unknown)(state) : patch) as
            Partial<WidgetState> | undefined;
        if (next?.values && container.isConnected) {
            current = { ...current, values: next.values };
            draw();
        }
    };

    redraw = draw;

    const update = async (changed: DateTimeScene): Promise<void> => {
        current = { ...current, ...changed };
        if (changed.values) {
            reported = changed.values;
        }
        // Async: what the frame reads over the socket has arrived then.
        await act(async () => {
            draw();
            await Promise.resolve();
        });
    };

    await update(scene);
    return { container, update, writes };
}
