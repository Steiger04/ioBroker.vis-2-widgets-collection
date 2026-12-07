/**
 * A widget of the family Zeit & Datum at the widget seam: its class rendered from raw data as vis-2 renders it,
 * in a given box — the one scene every type of the family is mounted with.
 *
 * @module lib/testing/dateTimeScene
 * @remarks
 * Set the clock first (`lib/testing/deviceClock`): time is an input of everything here.
 * Import it before the class of the widget type: it brings the host's base class (`lib/testing/hostWidgetClass`).
 * The box is the frame's Content-Box, the widget's size less `STANDARD_FRAME`; the Inhaltsabstand is still in it.
 * It stays with the family until a second one needs it (ADR-0122).
 */
import './hostWidgetClass';

import { act, type ReactElement } from 'react';

import { Theme } from '@iobroker/gui-components';

import { InjectedTextWidthsContext } from '../datetime/textWidths';
import { InjectedContentBoxContext, type ContentBox } from '../../hooks/useContentBox';
import { installInertResizeObserver } from './collectionScene';
import { createTestRoot } from './testRoots';

installInertResizeObserver();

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
}

/** A widget of the family on the page. */
export interface MountedDateTimeWidget {
    container: HTMLElement;
    /** Renders it anew, with what has changed. */
    update: (changed: DateTimeScene) => Promise<void>;
}

/** The Standort of the Prüfmoment: Berlin. */
const PRUEFSTANDORT = { latitude: 52.52, longitude: 13.405 };

/**
 * The host's connection: no state, and nothing a widget of the family may write; the objects of the scene.
 *
 * @param objectOf - The objects of the scene as they stand.
 * @returns The connection.
 */
const socketOf = (objectOf: () => DateTimeScene['objects']): object => ({
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: (id: string): Promise<unknown> => objectOf()?.(id) ?? Promise.resolve(null),
});

/** The class of a widget type of the family, as it is exported. */
export type DateTimeWidgetType = new (props: never) => object;

/** The widget's class as the host uses it. */
type WidgetClass = new (props: unknown) => { state: unknown; renderWidgetBody: (props: unknown) => ReactElement };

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
    // One connection per widget on the page, as the host has one.
    const socket = socketOf(() => current.objects);

    const update = async (changed: DateTimeScene): Promise<void> => {
        current = { ...current, ...changed };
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
        // Async: what the frame reads over the socket has arrived then.
        await act(async () => {
            root.render(
                <InjectedTextWidthsContext.Provider value={textWidths}>
                    <InjectedContentBoxContext.Provider value={box}>
                        {widget.renderWidgetBody({
                            id: 'w000001',
                            widget: { data: { ...data, ...stored }, style },
                            style: {},
                            refService: { current: null },
                        })}
                    </InjectedContentBoxContext.Provider>
                </InjectedTextWidthsContext.Provider>,
            );
            await Promise.resolve();
        });
    };

    await update(scene);
    return { container, update };
}
