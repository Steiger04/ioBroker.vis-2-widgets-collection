/**
 * The Raumübersicht at the widget seam: an instance of its class rendered from raw data with a fake
 * socket and values carrying `.q` and `.lc`, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module HeatingRoomOverviewCollectionWidget/HeatingRoomOverviewCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Objects come from the heating
 * test devices behind the socket: an entry stored with its ids only reads its objects and mappings
 * the way the pick would store them, up to `eintragAnzahl` (the Lese-Naht for numbered fields).
 * Pinned here: the notice without entries, the reading and the ± write per entry, the status of each
 * entry (chip, short line, triangle, tone), the Zusammenfassung and the Meldungs-Chip, „–“ for what
 * has not reported, and the colour rule of the cards.
 */
import { act, type ReactElement } from 'react';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { decomposeColor, getContrastRatio } from '@mui/material/styles';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '../hooks/useContentBox';
import { accentColors, accentOnRaised, neutralColors, toneColors, werttextOn } from '../lib/heating/tones';
import { numberedListPatch } from '../lib/heating/numberedList';
import { VALVE_NUMBERED_LIST } from '../lib/heating/valveListShape';
import { resolveCollectionTheme } from '../lib/theme/resolveCollectionTheme';
import {
    ANLAGE_FALMOT,
    heatingTestDevices,
    NEUTRAL_DEVICE,
    STUMP_DEVICE,
    valuesOf,
} from '../lib/testing/heatingTestDevices';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { createTestRoot } from '../lib/testing/testRoots';
import type { MeasuredBox } from '../lib/heating/stageRule';
import HeatingRoomOverviewCollectionWidget from './HeatingRoomOverviewCollectionWidget';

// The host base class with what renderWidgetBody reaches (as in lib/aiRawDataRender.test). Its `t`
// reads `this` like the host's and returns the key, with its arguments in brackets.
vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string, ...args: string[]): string {
            void this.getI18nPrefix;
            return args.length ? `${key}(${args.join('|')})` : key;
        }

        props: unknown;

        state: unknown = {};

        constructor(props: unknown) {
            this.props = props;
        }

        // eslint-disable-next-line class-methods-use-this
        renderWidgetBody(): null {
            return null;
        }

        // eslint-disable-next-line class-methods-use-this
        isSignalVisible(): boolean {
            return false;
        }

        // eslint-disable-next-line class-methods-use-this
        setState(): void {}
    };
});

/** The box the ResizeObserver fake reports for an entry dialog's content area; none by default. */
let dialogBox: MeasuredBox | undefined;

const nativeResizeObserver = globalThis.ResizeObserver;

/**
 * Reports {@link dialogBox} for a dialog's content area and nothing for anything else — inert for
 * the frame, whose Content-Box the tests inject (happy-dom lays nothing out).
 */
class DialogBoxObserver {
    readonly #callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.#callback = callback;
    }

    observe(element: Element): void {
        if (dialogBox && element.hasAttribute('data-heating-dialog-box')) {
            this.#callback([{ contentRect: dialogBox } as unknown as ResizeObserverEntry], this);
        }
    }

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    unobserve(): void {}

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    disconnect(): void {}
}

globalThis.ResizeObserver = DialogBoxObserver;

afterAll(() => {
    globalThis.ResizeObserver = nativeResizeObserver;
});

/** Where the test devices live in these tests. */
const PREFIX = 'hz.';

/** The test devices: objects behind the socket, states as the host's values. */
const DEVICES = heatingTestDevices(PREFIX);

/** The Bedeutungen of the three devices the entries bind: neutral, neutral pair and stump. */
const N = Object.fromEntries(
    Object.entries(NEUTRAL_DEVICE.binding).map(([meaning, id]) => [meaning, `${PREFIX}${id}`]),
) as Record<string, string>;
const P = Object.fromEntries(
    Object.entries(NEUTRAL_DEVICE.binding).map(([meaning, id]) => [
        meaning,
        `${PREFIX}neutral-pair${id.slice(NEUTRAL_DEVICE.id.length)}`,
    ]),
) as Record<string, string>;
const S = { soll: `${PREFIX}${STUMP_DEVICE.binding.soll}`, ist: `${PREFIX}${STUMP_DEVICE.binding.ist}` };

/** A Content-Box in which three entries draw in Voll, three columns. */
const START_BOX: ContentBox = { width: 920, height: 520 };

/** The fake socket: objects from the test devices; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn((id: string): Promise<unknown> => Promise.resolve(DEVICES.objects[id])),
    setState: vi.fn((): Promise<void> => Promise.resolve()),
    setObject: vi.fn((): Promise<void> => Promise.resolve()),
};

type WidgetInstance = {
    state: unknown;
    renderWidgetBody: (props: unknown) => ReactElement;
};

const unmounts: (() => void)[] = [];

afterEach(() => {
    dialogBox = undefined;
    unmounts.splice(0).forEach(unmount => unmount());
    socket.setState.mockClear();
    socket.setObject.mockClear();
    socket.getObject.mockClear();
});

/**
 * Mounts the Raumübersicht the way vis-2 renders it, inside a frame that publishes `box`.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @param style - The widget's vis-2 style (`CSS Font & Text`, e.g. `color`).
 * @param box - The Content-Box the frame publishes.
 * @returns The container.
 */
async function mount(
    data: Record<string, unknown>,
    values: Record<string, unknown>,
    style: Record<string, unknown> = {},
    box: ContentBox = START_BOX,
): Promise<HTMLElement> {
    data = Object.hasOwn(data, 'inhaltsabstand') ? data : { ...data, inhaltsabstand: 0 };
    const instance = new (HeatingRoomOverviewCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    instance.state = { rxData: data, rxStyle: style, values, editMode: false };
    await act(() => {
        root.render(
            <InjectedContentBoxContext.Provider value={box}>
                {instance.renderWidgetBody({
                    id: 'preview-heating-room-overview',
                    widget: { data, style },
                    style,
                    refService: { current: null },
                })}
            </InjectedContentBoxContext.Provider>,
        );
        return Promise.resolve();
    });
    // A macrotask: the object reads of the entries stored without their objects resolve.
    await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    unmounts.push(() => {
        act(() => root.unmount());
        container.remove();
    });
    return container;
}

/** The values of every test device as the host spreads them. */
const allValues = (): Record<string, unknown> => valuesOf(DEVICES.states);

/** All values, with the given ids reporting `val` (q = 0). */
const reporting = (reports: Record<string, unknown>, base = allValues()): Record<string, unknown> => ({
    ...base,
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.q`, 0],
        ]),
    ),
});

/** Three entries as the assistant writes them: ids and names only, no objects, no mappings. */
const threeEntries = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    eintragAnzahl: 3,
    bezeichnung1: 'Bath',
    soll1: N.soll,
    ist1: N.ist,
    bezeichnung2: 'Office',
    soll2: P.soll,
    ist2: P.ist,
    bezeichnung3: 'Kitchen',
    soll3: S.soll,
    ist3: S.ist,
    ...extra,
});

/** The set-points the three entries report: 21, 19 and 22.5 °C. */
const threeValues = (reports: Record<string, unknown> = {}): Record<string, unknown> =>
    reporting({ [P.soll]: 19, [S.soll]: 22.5, ...reports });

/** The card of entry `n`. */
const card = (container: HTMLElement, n: number): HTMLElement | null =>
    container.querySelector<HTMLElement>(`[data-heating-entry="${n}"]`);

/** The entries shown, by their numbers. */
const entriesOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-heating-entry]')].map(element => element.getAttribute('data-heating-entry')!);

/** The text of a part of entry `n`; `null` when it is not there. */
const textIn = (container: HTMLElement, n: number, selector: string): string | null =>
    card(container, n)?.querySelector(selector)?.textContent ?? null;

/** The ± button of entry `n`. */
const stepOf = (container: HTMLElement, n: number, direction: 'down' | 'up'): HTMLButtonElement | null =>
    card(container, n)?.querySelector<HTMLButtonElement>(`[data-heating-step="${direction}"]`) ?? null;

/** The Stepper-Leiste of entry `n`. */
const barOf = (container: HTMLElement, n: number): HTMLElement | null =>
    card(container, n)?.querySelector<HTMLElement>('[data-heating-stepper]') ?? null;

/** The surface of entry `n`'s Stepper-Leiste: a layer of its own, so it fades without its keys. */
const barSurfaceOf = (container: HTMLElement, n: number): HTMLElement | null =>
    barOf(container, n)?.querySelector<HTMLElement>('[data-heating-stepper-surface]') ?? null;

/** The ancestors of `element` from its parent up to `top`, `top` itself excluded. */
const ancestorsUpTo = (element: HTMLElement, top: HTMLElement): HTMLElement[] => {
    const chain: HTMLElement[] = [];
    for (let at = element.parentElement; at && at !== top; at = at.parentElement) {
        chain.push(at);
    }
    return chain;
};

/** Whether the element opens a stacking context (the properties the cards can set). */
const opensStackingContext = (element: HTMLElement): boolean => {
    const style = getComputedStyle(element);
    const set = (value: string): boolean => value !== '' && value !== 'none';
    return (
        (style.opacity !== '' && Number(style.opacity) < 1) ||
        set(style.transform) ||
        set(style.filter) ||
        style.isolation === 'isolate' ||
        (style.position !== 'static' && style.position !== '' && style.zIndex !== 'auto' && style.zIndex !== '')
    );
};

/** A layer named by what opens its stacking context, for a readable failure. */
const describeLayer = (element: HTMLElement): string => {
    const { opacity, transform, filter, isolation, position, zIndex } = getComputedStyle(element);
    return JSON.stringify({ opacity, transform, filter, isolation, position, zIndex });
};

/** The opacity the element is drawn with inside `top`: its own times its ancestors' up to `top`. */
const effectiveOpacity = (element: HTMLElement, top: HTMLElement): number =>
    [element, ...ancestorsUpTo(element, top)].reduce(
        (product, at) => product * Number(getComputedStyle(at).opacity || 1),
        1,
    );

/** The states written through the socket, as `[id, value]`. */
const writes = (): [string, unknown][] =>
    (socket.setState.mock.calls as unknown as [string, unknown][]).map(([id, value]) => [id, value]);

/** Clicks a control. */
const press = async (control: HTMLElement | null): Promise<void> => {
    expect(control).not.toBeNull();
    await act(() => {
        control!.click();
        return Promise.resolve();
    });
};

/** Waits past the debounce of a set-point step. */
const debounced = (): Promise<void> => act(() => new Promise<void>(resolve => setTimeout(resolve, 350)));

/** The chip of entry `n`: its text and tone; `null` without a chip. */
const chipOf = (container: HTMLElement, n: number): [string, string | null] | null => {
    const chip = card(container, n)?.querySelector('[data-heating-chip]');
    return chip ? [chip.textContent ?? '', chip.getAttribute('data-tone')] : null;
};

/** The short line of entry `n`: its text, its tone and whether it carries the triangle. */
const lineOf = (container: HTMLElement, n: number): [string, string | null, boolean] | null => {
    const line = card(container, n)?.querySelector('[data-heating-hint]');
    return line
        ? [
              line.textContent ?? '',
              line.getAttribute('data-tone'),
              line.querySelector('[data-heating-hint-sign]') !== null,
          ]
        : null;
};

/** The Kartenkopf of the widget: name, Zusammenfassung and chips as [text, tone]. */
const headOf = (container: HTMLElement): { name: string; second: string; chips: [string, string | null][] } => {
    const head = container.querySelector('[data-heating-region="head"]')!;
    return {
        name: head.querySelector('[data-heating-head-name]')?.textContent ?? '',
        second: head.querySelector('[data-heating-head-second]')?.textContent ?? '',
        chips: [...head.querySelectorAll('[data-heating-chip]')].map(chip => [
            chip.textContent ?? '',
            chip.getAttribute('data-tone'),
        ]),
    };
};

describe('HeatingRoomOverviewCollectionWidget: without entries', () => {
    it.each([
        ['no data', {}],
        ['a counter of 0', { eintragAnzahl: 0 }],
        ['a broken counter', { eintragAnzahl: 'many' }],
        ['bindings beyond the counter', { eintragAnzahl: 0, soll1: N.soll }],
    ])('shows its own notice with %s, never the frame’s OID hint', async (_case, data) => {
        const container = await mount(data, allValues());
        const html = container.innerHTML;

        expect(html).toContain('heating_notice_add_zones');
        expect(html).not.toContain('collection_base_select_oid');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(entriesOf(container)).toEqual([]);
    });
});

describe('HeatingRoomOverviewCollectionWidget: entries read from raw data (Lese-Naht up to eintragAnzahl)', () => {
    it('reads three entries without objects and mappings, by their numbers', async () => {
        const container = await mount(threeEntries(), threeValues());

        expect(entriesOf(container)).toEqual(['1', '2', '3']);
        expect([1, 2, 3].map(n => textIn(container, n, '[data-heating-head-name]'))).toEqual([
            'Bath',
            'Office',
            'Kitchen',
        ]);
        expect([1, 2, 3].map(n => textIn(container, n, '[data-heating-setpoint]'))).toEqual([
            '21.0 °C',
            '19.0 °C',
            '22.5 °C',
        ]);
        expect([1, 2, 3].map(n => textIn(container, n, '[data-heating-entry-actual]'))).toEqual([
            '20.5 °C',
            '20.5 °C',
            '20.5 °C',
        ]);
    });

    it('writes ± into the set-point of the entry tapped, one step, nothing else', async () => {
        const container = await mount(threeEntries(), threeValues());

        await press(stepOf(container, 2, 'up'));
        await debounced();
        expect(writes()).toEqual([[P.soll, 19.5]]);

        socket.setState.mockClear();
        await press(stepOf(container, 3, 'down'));
        await debounced();
        expect(writes()).toEqual([[S.soll, 22]]);
    });

    it('reads nothing beyond the counter', async () => {
        const fourth = 'hz.own.fourth.setpoint';
        const container = await mount(threeEntries({ soll4: fourth, bezeichnung4: 'Cellar' }), threeValues());

        expect(entriesOf(container)).toEqual(['1', '2', '3']);
        expect(socket.getObject.mock.calls.map(([id]) => id)).not.toContain(fourth);
    });

    it('derives the operating mode’s mapping from its object: the quiet short line with the zone’s valve', async () => {
        const data = threeEntries({
            betriebsart1: N.betriebsart,
            ventilAnzahl: 1,
            ventil1: N.ventil,
            ventil1Zone: 1,
        });
        const container = await mount(data, threeValues({ [N.betriebsart]: 1 }));

        expect(lineOf(container, 1)).toEqual(['heating_neutral_manuell · heating_kurz_ventil(35 %)', null, false]);
    });

    it('writes nothing while it reads', async () => {
        await mount(threeEntries(), threeValues());

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('names an entry without a Bezeichnung by its number', async () => {
        const container = await mount(threeEntries({ bezeichnung2: '' }), threeValues());

        expect(textIn(container, 2, '[data-heating-head-name]')).toBe('heating_heizzone(2)');
    });
});

describe('HeatingRoomOverviewCollectionWidget: the example of its KI-Leitfaden, as the assistant writes it', () => {
    /** The guide's example with the test devices' ids: Bath on the neutral device, Office on the pair. */
    const example = (): Record<string, unknown> =>
        aiGuideExampleOf(
            'heating_room_overview_collection_widget_ai_guide',
            key => ({ soll1: N.soll, ist1: N.ist, soll2: P.soll, ventil1: N.ventil })[key],
        );

    it('reads both zones without objects and mappings, the bath heating from its valve', async () => {
        const container = await mount(example(), threeValues({ [N.ventil]: 35 }));

        expect(entriesOf(container)).toEqual(['1', '2']);
        expect([1, 2].map(n => textIn(container, n, '[data-heating-head-name]'))).toEqual(['Bath', 'Office']);
        expect([1, 2].map(n => textIn(container, n, '[data-heating-setpoint]'))).toEqual(['21.0 °C', '19.0 °C']);
        expect([chipOf(container, 1), chipOf(container, 2)]).toEqual([['heating_status_heizt', 'heizt'], null]);
        expect(headOf(container).second).toBe('heating_heizzonen(2) · heating_heizen_eine');
    });

    it('writes ± into the set-point of the zone tapped, and nothing while it reads', async () => {
        const container = await mount(example(), threeValues({ [N.ventil]: 35 }));
        expect(socket.setState).not.toHaveBeenCalled();

        await press(stepOf(container, 2, 'up'));
        await debounced();
        expect(writes()).toEqual([[P.soll, 19.5]]);
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingRoomOverviewCollectionWidget: „–“ and no control', () => {
    it('shows „–“ and no ± for an entry without a set-point', async () => {
        const container = await mount(threeEntries({ soll2: undefined }), threeValues());

        expect(textIn(container, 2, '[data-heating-setpoint]')).toBe('–');
        expect([stepOf(container, 2, 'down'), stepOf(container, 2, 'up')]).toEqual([null, null]);
        expect(container.innerHTML).not.toContain('heating_notice_add_zones');
    });

    it('shows „–“ and locks ± while the set-point has not reported (q = 0x20)', async () => {
        const container = await mount(threeEntries(), { ...threeValues(), [`${P.soll}.q`]: 0x20 });

        expect(textIn(container, 2, '[data-heating-setpoint]')).toBe('–');
        expect([stepOf(container, 2, 'down')?.disabled, stepOf(container, 2, 'up')?.disabled]).toEqual([true, true]);
        await press(stepOf(container, 1, 'up'));
        await debounced();
        expect(writes()).toEqual([[N.soll, 21.5]]);
    });

    it('shows „–“ for an actual temperature that has not reported, nothing for an unbound one', async () => {
        const container = await mount(threeEntries({ ist3: undefined }), {
            ...threeValues(),
            [`${P.ist}.q`]: 0x20,
        });

        expect(textIn(container, 2, '[data-heating-entry-actual]')).toBe('–');
        expect(card(container, 3)?.querySelector('[data-heating-entry-actual]')).toBeNull();
    });

    it('shows the humidity only where it is bound', async () => {
        const container = await mount(threeEntries({ luftfeuchte1: N.luftfeuchte }), threeValues());

        expect(textIn(container, 1, '[data-heating-entry-humidity]')).toBe('48 %');
        expect(card(container, 2)?.querySelector('[data-heating-entry-humidity]')).toBeNull();
    });
});

/** Entry 1 and 2 with their maintenance and window Bedeutungen bound, each with its mapping. */
const statusEntries = (extra: Record<string, unknown> = {}): Record<string, unknown> =>
    threeEntries({
        erreichbarkeit1: N.erreichbarkeit,
        erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
        batterieSchwach1: N.batterieSchwach,
        batterieSchwach1Zuordnung: { schwach: [true], ok: [false] },
        fenster1: N.fenster,
        fenster1Zuordnung: { zu: [0], offen: [1, 2] },
        batterieSchwach2: P.batterieSchwach,
        batterieSchwach2Zuordnung: { schwach: [true], ok: [false] },
        ...extra,
    });

describe('HeatingRoomOverviewCollectionWidget: the status of each entry', () => {
    it('shows an unreachable entry as Störung: chip, toned short line with the triangle, dimmed and operable', async () => {
        const container = await mount(statusEntries(), threeValues({ [N.erreichbarkeit]: false }));

        expect(chipOf(container, 1)).toEqual(['heating_status_unerreichbar', 'störung']);
        expect(lineOf(container, 1)?.slice(1)).toEqual(['störung', true]);
        expect(lineOf(container, 1)?.[0]).toMatch(/^heating_hinweis_keine_verbindung_seit\(/);
        expect(card(container, 1)?.querySelector('[data-heating-dimmed]')).not.toBeNull();
        expect(card(container, 2)?.querySelector('[data-heating-dimmed]')).toBeNull();

        await press(stepOf(container, 1, 'up'));
        await debounced();
        expect(writes()).toEqual([[N.soll, 21.5]]);
    });

    it('keeps the ± of an unreachable entry above its tap surface, drawn at the Abblendung as its values', async () => {
        const container = await mount(statusEntries(), threeValues({ [N.erreichbarkeit]: false }));
        const box = card(container, 1)!;
        const surface = box.querySelector<HTMLElement>('[data-heating-entry-open]')!;
        const surfaceLevel = Number(getComputedStyle(surface).zIndex);

        for (const direction of ['down', 'up'] as const) {
            const step = stepOf(container, 1, direction)!;
            const chain = ancestorsUpTo(step, box);
            const raised = chain.findIndex(element => {
                const style = getComputedStyle(element);
                return style.position !== 'static' && Number(style.zIndex) > surfaceLevel;
            });

            expect(raised).toBeGreaterThanOrEqual(0);
            // Between the raised layer and the box nothing opens a stacking context that would sink it below the surface.
            expect(
                chain
                    .slice(raised + 1)
                    .filter(opensStackingContext)
                    .map(describeLayer),
            ).toEqual([]);
            expect(effectiveOpacity(step, box)).toBeCloseTo(0.4);
        }
    });

    it('fades the Stepper-Leiste with an unreachable zone, its keys on their raised layer and still operable', async () => {
        const container = await mount(statusEntries(), threeValues({ [N.erreichbarkeit]: false }));
        const box = card(container, 1)!;

        expect(effectiveOpacity(barSurfaceOf(container, 1)!, box)).toBeCloseTo(0.4);
        expect(
            effectiveOpacity(card(container, 1)!.querySelector<HTMLElement>('[data-heating-setpoint]')!, box),
        ).toBeCloseTo(0.4);
        // The bar itself stays whole: it holds the raised keys.
        expect(effectiveOpacity(barOf(container, 1)!, box)).toBe(1);
        expect(effectiveOpacity(barSurfaceOf(container, 2)!, card(container, 2)!)).toBe(1);
        await press(stepOf(container, 1, 'up'));
        await debounced();
        expect(writes()).toEqual([[N.soll, 21.5]]);
    });

    it('shows a low battery as Hinweis in the short line and leaves the chip alone', async () => {
        const data = statusEntries({ ventilAnzahl: 1, ventil1: P.ventil, ventil1Zone: 2 });
        const container = await mount(data, threeValues({ [P.batterieSchwach]: true }));

        expect(lineOf(container, 2)).toEqual(['heating_kurz_batterie_schwach', 'hinweis', true]);
        expect(chipOf(container, 2)).toEqual(['heating_status_heizt', 'heizt']);
    });

    it('shows an open window kühl in the chip, not as a Meldung', async () => {
        const container = await mount(statusEntries(), threeValues({ [N.fenster]: 2 }));

        expect(chipOf(container, 1)).toEqual(['heating_status_fenster', 'kühl']);
        expect(lineOf(container, 1)).toEqual(['heating_hinweis_fenster_soll(21.0 °C)', null, false]);
    });

    it('says „Heizt“ only from a valve of the entry’s own zone', async () => {
        const data = threeEntries({ ventilAnzahl: 2, ventil1: N.ventil, ventil1Zone: 2, ventil2: P.ventil });
        const container = await mount(data, threeValues());

        expect([chipOf(container, 1), chipOf(container, 2), chipOf(container, 3)]).toEqual([
            null,
            ['heating_status_heizt', 'heizt'],
            null,
        ]);
    });
});

describe('HeatingRoomOverviewCollectionWidget: valves bound in the detail of an entry', () => {
    /** Applies a vis-2 patch as the editor does: `null` deletes the key. */
    const patched = (data: Record<string, unknown>, patch: Record<string, unknown>): Record<string, unknown> => {
        const next = { ...data, ...patch };
        Object.keys(patch)
            .filter(key => patch[key] === null)
            .forEach(key => delete next[key]);
        return next;
    };

    /** Adds a valve in the detail of entry `zone` and picks `id` for it, as the panel stores them. */
    const withValve = (data: Record<string, unknown>, zone: number, id: string): Record<string, unknown> => {
        const added = patched(data, numberedListPatch(VALVE_NUMBERED_LIST, data, { kind: 'add' }) ?? {});
        const m = String(added.ventilAnzahl);
        return { ...added, [`ventil${m}`]: id, [`ventil${m}Zone`]: zone };
    };

    it('shows „Heizt“, „k heizen“ and „Ventil x %“ from the valves added to each entry', async () => {
        const data = withValve(withValve(threeEntries(), 2, P.ventil), 1, N.ventil);
        const container = await mount(data, threeValues({ [P.ventil]: 40, [N.ventil]: 35 }));

        expect(data).toMatchObject({ ventilAnzahl: 2, ventil1Zone: 2, ventil2Zone: 1 });
        expect([chipOf(container, 1), chipOf(container, 2), chipOf(container, 3)]).toEqual([
            ['heating_status_heizt', 'heizt'],
            ['heating_status_heizt', 'heizt'],
            null,
        ]);
        expect(lineOf(container, 2)?.[0]).toContain('heating_kurz_ventil(40 %)');
        expect(lineOf(container, 1)?.[0]).toContain('heating_kurz_ventil(35 %)');
        expect(headOf(container).second).toBe('heating_heizzonen(3) · heating_heizen(2)');
    });

    it('follows a removed valve: the later valve keeps its zone', async () => {
        const bound = withValve(withValve(threeEntries(), 2, P.ventil), 1, N.ventil);
        const data = patched(bound, numberedListPatch(VALVE_NUMBERED_LIST, bound, { kind: 'remove', entry: 1 }) ?? {});
        const container = await mount(data, threeValues({ [P.ventil]: 40, [N.ventil]: 35 }));

        expect([chipOf(container, 1), chipOf(container, 2)]).toEqual([['heating_status_heizt', 'heizt'], null]);
        expect(lineOf(container, 2)?.[0] ?? '').not.toContain('heating_kurz_ventil');
        expect(headOf(container).second).toBe('heating_heizzonen(3) · heating_heizen_eine');
    });
});

describe('HeatingRoomOverviewCollectionWidget: Ventilzustand (stage-3 ticket 04)', () => {
    /** A data point of circuit 1 of the FALMOT in the installation extract. */
    const falmot = (name: string): string => `${PREFIX}${ANLAGE_FALMOT.id}.1.${name}`;

    /** The entries with the FALMOT's circuit 1 in zone 2, its Ventilzustand bound as a bare id or not. */
    const withCircuit = (state: boolean): Record<string, unknown> =>
        threeEntries({
            ventilAnzahl: 1,
            ventil1: falmot('LEVEL'),
            ventil1Zone: 2,
            ...(state ? { ventilZustand1: falmot('VALVE_STATE') } : {}),
        });

    it("shows a circuit with VALVE_STATE 5 as a Störung in its entry's line and in the Meldungen", async () => {
        const container = await mount(
            withCircuit(true),
            threeValues({ [falmot('LEVEL')]: 30, [falmot('VALVE_STATE')]: 5 }),
        );

        expect(lineOf(container, 2)).toEqual(['heating_meldung_ventil_stoerung', 'störung', true]);
        expect(headOf(container).chips).toEqual([['heating_meldungen_eine', 'störung']]);
        expect(chipOf(container, 2)).toEqual(['heating_status_heizt', 'heizt']);
    });

    it('makes no Meldung for VALVE_STATE 4 (justiert) and none without the state key', async () => {
        for (const data of [withCircuit(true), withCircuit(false)]) {
            const container = await mount(data, threeValues({ [falmot('LEVEL')]: 30, [falmot('VALVE_STATE')]: 4 }));

            expect(lineOf(container, 2)?.[0]).toContain('heating_kurz_ventil(30 %)');
            expect(headOf(container).chips).toEqual([]);
        }
    });
});

describe('HeatingRoomOverviewCollectionWidget: Kartenkopf with Zusammenfassung and Meldungs-Chip', () => {
    it('names the type without a Bezeichnung, else the Bezeichnung, with the Unterzeile before the Zusammenfassung', async () => {
        expect(headOf(await mount(threeEntries(), threeValues())).name).toBe('heating_room_overview_collection_widget');

        const named = headOf(
            await mount(threeEntries({ bezeichnung: 'House', unterzeile: 'Ground floor' }), threeValues()),
        );
        expect([named.name, named.second]).toEqual(['House', 'Ground floor · heating_heizzonen(3)']);
    });

    it('counts the zones, and those heating only from their valves', async () => {
        const noValve = headOf(await mount(threeEntries(), threeValues()));
        expect(noValve.second).toBe('heating_heizzonen(3)');

        const data = threeEntries({
            ventilAnzahl: 3,
            ventil1: N.ventil,
            ventil1Zone: 1,
            ventil2: P.ventil,
            ventil2Zone: 2,
            ventil3: `${PREFIX}${STUMP_DEVICE.id}.none`,
            ventil3Zone: 3,
        });
        expect(headOf(await mount(data, threeValues())).second).toBe('heating_heizzonen(3) · heating_heizen(2)');
        expect(headOf(await mount(data, threeValues({ [P.ventil]: 0 }))).second).toBe(
            'heating_heizzonen(3) · heating_heizen_eine',
        );
        expect(headOf(await mount(data, threeValues({ [N.ventil]: 0, [P.ventil]: 0 }))).second).toBe(
            'heating_heizzonen(3) · heating_heizen(0)',
        );
    });

    it('counts the Meldungen: störung with one Störung, hinweis with Hinweise only, no chip without', async () => {
        const both = await mount(
            statusEntries(),
            threeValues({ [N.erreichbarkeit]: false, [P.batterieSchwach]: true }),
        );
        expect(headOf(both).chips).toEqual([['heating_meldungen(2)', 'störung']]);

        const hint = await mount(statusEntries(), threeValues({ [P.batterieSchwach]: true }));
        expect(headOf(hint).chips).toEqual([['heating_meldungen_eine', 'hinweis']]);

        expect(headOf(await mount(statusEntries(), threeValues())).chips).toEqual([]);
    });

    it('names one zone in the singular', async () => {
        expect(headOf(await mount({ ...threeEntries(), eintragAnzahl: 1 }, threeValues())).second).toBe(
            'heating_heizzonen_eine',
        );
    });
});

describe('HeatingRoomOverviewCollectionWidget: the colour rule (ADR-0124 Nachtrag 2026-11-28)', () => {
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    const accent = accentColors(theme);
    const quiet = neutralColors(theme);
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');

    it('draws ± as a Stepper-Leiste: one bar on the second level without a line, − and + as bare accent signs at its ends', async () => {
        const container = await mount(threeEntries(), threeValues());
        const bar = barOf(container, 1)!;
        const keys = [stepOf(container, 1, 'down')!, stepOf(container, 1, 'up')!];
        const transparent = (color: string): boolean =>
            color === 'transparent' || (decomposeColor(color).values[3] ?? 1) === 0;

        expect(card(container, 1)!.querySelectorAll('[data-heating-stepper]')).toHaveLength(1);
        expect(keys.every(key => bar.contains(key))).toBe(true);
        expect(css(getComputedStyle(barSurfaceOf(container, 1)!).backgroundColor)).toBe(
            css(quiet.raised.second.surface),
        );
        expect(['', '0px']).toContain(getComputedStyle(bar).borderTopWidth);
        // No surface of their own at rest: the sign in the Bedienakzent, stepped against the bar.
        for (const key of keys) {
            expect(transparent(getComputedStyle(key).backgroundColor), getComputedStyle(key).backgroundColor).toBe(
                true,
            );
            expect(css(getComputedStyle(key).color)).toBe(css(accentOnRaised(theme, 'second')));
        }
        expect(css(accentOnRaised(theme, 'second'))).not.toBe(css(accent.surface));
        // − first, + last, the set-point between them.
        const order = [...bar.querySelectorAll('[data-heating-step], [data-heating-setpoint]')].map(
            element => element.getAttribute('data-heating-step') ?? 'setpoint',
        );
        expect(order).toEqual(['down', 'setpoint', 'up']);
    });

    it('gives each key of the Stepper-Leiste a hit area of at least 44 px', async () => {
        const container = await mount(threeEntries(), threeValues());

        for (const key of [stepOf(container, 1, 'down')!, stepOf(container, 1, 'up')!]) {
            const { width, height } = getComputedStyle(key);
            expect(parseFloat(width)).toBeGreaterThanOrEqual(44);
            expect(parseFloat(height)).toBeGreaterThanOrEqual(44);
        }
    });

    it('draws a locked key in MUI’s disabled look: no accent sign, no surface', async () => {
        const container = await mount(threeEntries(), { ...threeValues(), [`${P.soll}.q`]: 0x20 });
        const key = stepOf(container, 2, 'up')!;

        expect(key.disabled).toBe(true);
        expect(css(getComputedStyle(key).color)).toBe(css(theme.palette.action.disabled));
        expect(css(getComputedStyle(key).color)).not.toBe(css(accentOnRaised(theme, 'second')));
    });

    it('keeps the bar of an entry without a set-point, with „–“ and no keys', async () => {
        const container = await mount(threeEntries({ soll2: undefined }), threeValues());

        expect(barOf(container, 2)!.querySelector('[data-heating-setpoint]')?.textContent).toBe('–');
        expect(barOf(container, 2)!.querySelectorAll('[data-heating-step]')).toHaveLength(0);
    });

    /** A translucent colour over an opaque one, as drawn: opaque `rgb()`. */
    const drawnOver = (under: string, color: string): string => {
        const [pr, pg, pb] = decomposeColor(under).values;
        const [r, g, b, alpha = 1] = decomposeColor(color).values;
        const mix = (beneath: number, over: number): number => Math.round(beneath * (1 - alpha) + over * alpha);
        return `rgb(${mix(pr, r)}, ${mix(pg, g)}, ${mix(pb, b)})`;
    };
    /** A translucent colour over the widget's paper, as drawn: opaque `rgb()`. */
    const drawnOnPaper = (color: string): string => drawnOver(theme.palette.background.paper, color);
    /** How a card stands off the widget: its surface, its edge's colour and width. */
    const lookOf = (element: HTMLElement): [string, string, string] => {
        const style = getComputedStyle(element);
        return [css(style.backgroundColor), css(style.borderTopColor), style.borderTopWidth];
    };
    /** The Erhöhte Fläche with its Haarlinie (ADR-0124 Nachtrag 2026-11-29 design review). */
    const raisedLook = (): [string, string, string] => [css(quiet.raised.first.surface), css(quiet.hairline), '1px'];

    it('stands each card as an Erhöhte Fläche with a Haarlinie, not the 2:1 line, also with a window open, and no dot', async () => {
        const container = await mount(statusEntries(), threeValues({ [N.fenster]: 2 }));

        expect([1, 2].map(n => lookOf(card(container, n)!))).toEqual([raisedLook(), raisedLook()]);
        expect(css(quiet.hairline)).not.toBe(css(quiet.line));
        expect(container.querySelector('[data-heating-chip-sign="dot"]')).toBeNull();
    });

    it('stands each compact card the same way', async () => {
        const container = await mount(threeEntries({ ansicht: 'einfach' }), threeValues());
        const compact = [...container.querySelectorAll<HTMLElement>('[data-heating-compact]')];

        expect(compact).toHaveLength(3);
        expect(compact.map(lookOf)).toEqual(Array(3).fill(raisedLook()));
    });

    it('stands the cards the same way in the Mini-Dialog', async () => {
        dialogBox = { width: 920, height: 460 };
        const container = await mount(threeEntries(), threeValues(), {}, { width: 200, height: 120 });
        await press(container.querySelector<HTMLElement>('[data-heating-tile] button'));
        const mini = document.body.querySelector<HTMLElement>('[role="dialog"]')!;

        expect([1, 2, 3].map(n => lookOf(mini.querySelector<HTMLElement>(`[data-heating-entry="${n}"]`)!))).toEqual(
            Array(3).fill(raisedLook()),
        );
    });

    it('keeps the label and the Werttext ≥ 4.5:1 on the card surface, in the full and the compact card', async () => {
        // A readable widget text colour: the Werttext follows it unchanged (ADR-0124 Werttext rule).
        const style = { color: 'rgb(33, 33, 33)' };
        const full = await mount(threeEntries(), threeValues(), style);
        const compact = await mount(threeEntries({ ansicht: 'einfach' }), threeValues(), style);

        for (const entry of [card(full, 1)!, compact.querySelector<HTMLElement>('[data-heating-compact]')!]) {
            const surface = drawnOnPaper(getComputedStyle(entry).backgroundColor);
            // On the full card the set-point lies on its Stepper-Leiste, the second level.
            const bar = entry.querySelector<HTMLElement>('[data-heating-stepper-surface]');
            const barSurface = bar ? drawnOver(surface, getComputedStyle(bar).backgroundColor) : surface;
            const label = entry.querySelector<HTMLElement>('[data-heating-setpoint-label]')!;
            const setpoint = entry.querySelector<HTMLElement>('[data-heating-setpoint]')!;
            const actual = entry.querySelector<HTMLElement>('[data-heating-entry-actual]')!;
            expect(css(getComputedStyle(entry).backgroundColor)).toBe(css(quiet.raised.first.surface));
            expect(css(getComputedStyle(label).color)).toBe(
                css(bar ? quiet.raised.second.label : quiet.raised.first.label),
            );
            expect(getContrastRatio(getComputedStyle(label).color, barSurface)).toBeGreaterThanOrEqual(4.5);
            for (const [value, beneath] of [
                [setpoint, barSurface],
                [actual, surface],
            ] as const) {
                expect(css(getComputedStyle(value).color)).toBe('rgb(33,33,33)');
                expect(getContrastRatio(getComputedStyle(value).color, beneath)).toBeGreaterThanOrEqual(4.5);
            }
        }
        expect(card(full, 1)!.querySelector('[data-heating-stepper-surface]')).not.toBeNull();
    });

    it('mixes a tinted chip and the toned short line on a card over the card, not over the paper', async () => {
        const data = statusEntries({ ventilAnzahl: 1, ventil1: P.ventil, ventil1Zone: 2 });
        const container = await mount(data, threeValues({ [P.batterieSchwach]: true }));
        const chip = card(container, 2)!.querySelector<HTMLElement>('[data-heating-chip]')!;
        const line = card(container, 2)!.querySelector<HTMLElement>('[data-heating-hint]')!;
        const heizt = toneColors(theme, 'heizt', 'first');
        const hinweis = toneColors(theme, 'hinweis', 'first');

        expect([chip.getAttribute('data-tone'), line.getAttribute('data-tone')]).toEqual(['heizt', 'hinweis']);
        // „Heizt“ is a neutral capsule (ADR-0124 Nachtrag 2026-11-29): mixed over the card, standing off
        // it as clearly as the Erhöhte Fläche, its text readable.
        expect([css(getComputedStyle(chip).backgroundColor), css(getComputedStyle(chip).color)]).toEqual([
            css(heizt.surface),
            css(heizt.text),
        ]);
        const entry = drawnOnPaper(quiet.raised.first.surface);
        const capsule = drawnOver(entry, getComputedStyle(chip).backgroundColor);
        expect(getContrastRatio(capsule, entry)).toBeGreaterThanOrEqual(1.3);
        expect(getContrastRatio(getComputedStyle(chip).color, capsule)).toBeGreaterThanOrEqual(4.5);
        expect([css(getComputedStyle(line).backgroundColor), css(getComputedStyle(line).color)]).toEqual([
            css(hinweis.surface),
            css(hinweis.text),
        ]);
        expect(css(heizt.surface)).not.toBe(css(toneColors(theme, 'heizt').surface));
    });

    it('draws the Kartenkopf symbol in the accent line', async () => {
        const container = await mount(threeEntries(), threeValues());
        const symbol = container.querySelector<HTMLElement>('[data-heating-region="head"] [data-heating-head-symbol]');

        expect(css(getComputedStyle(symbol!).color)).toBe(css(accent.line));
    });

    /** The Werttexte of a card: its name, actual temperature and set-point. */
    const werttexteOf = (entry: HTMLElement): HTMLElement[] =>
        ['[data-heating-head-name]', '[data-heating-entry-actual]', '[data-heating-setpoint]'].map(selector =>
            entry.querySelector<HTMLElement>(selector)!,
        );
    /** The level a Werttext lies on: the set-point of a full card on its Stepper-Leiste. */
    const levelOf = (werttext: HTMLElement): 'first' | 'second' =>
        werttext.closest('[data-heating-stepper]') ? 'second' : 'first';
    /** The opaque surfaces a Werttext on `level` lies on: the level at rest and hovered over the paper. */
    const surfacesOf = (level: 'first' | 'second'): string[] =>
        level === 'first'
            ? [quiet.raised.first.surface, quiet.raised.first.hover].map(drawnOnPaper)
            : [quiet.raised.second.surface, quiet.raised.second.hover].map(color =>
                  drawnOver(drawnOnPaper(quiet.raised.first.surface), color),
              );

    it('paints the values in the vis-2 text colour, stepped on a card against its surface, and keeps the label „Soll“ in the Neutralstufe', async () => {
        const red = 'rgb(213, 21, 21)';
        const container = await mount(threeEntries(), threeValues(), { color: red });
        const entry = card(container, 1)!;
        const label = entry.querySelector('[data-heating-setpoint-label]')!;
        const head = container.querySelector<HTMLElement>('[data-heating-region="head"] [data-heating-head-name]')!;

        // On the widget's paper the vis-2 colour itself (5.3:1); on the card stepped until 4.5:1 (it lay at 4.1:1).
        expect(css(getComputedStyle(head).color)).toBe('rgb(213,21,21)');
        expect(css(werttextOn(theme, red, 'first'))).not.toBe('rgb(213,21,21)');
        for (const werttext of werttexteOf(entry)) {
            const level = levelOf(werttext);
            expect(css(getComputedStyle(werttext).color)).toBe(css(werttextOn(theme, red, level)));
            for (const surface of surfacesOf(level)) {
                expect(getContrastRatio(getComputedStyle(werttext).color, surface)).toBeGreaterThanOrEqual(4.5);
            }
        }
        expect(levelOf(entry.querySelector<HTMLElement>('[data-heating-setpoint]')!)).toBe('second');
        expect(label.textContent).toBe('heating_soll');
        // The label „Soll“ lies on the Stepper-Leiste: the second level's label.
        expect(css(getComputedStyle(label).color)).toBe(css(quiet.raised.second.label));
    });

    it('steps the theme text colour on the full and the compact card until it loses no contrast against the paper', async () => {
        // The theme text colour follows the primary #3399CC: 3.20:1 on the paper, 2.45:1 on the card unstepped.
        const text = theme.palette.text.primary;
        const target = getContrastRatio(text, theme.palette.background.paper);
        const full = await mount(threeEntries(), threeValues());
        const compact = await mount(threeEntries({ ansicht: 'einfach' }), threeValues());

        expect(target).toBeLessThan(4.5);
        for (const entry of [card(full, 1)!, compact.querySelector<HTMLElement>('[data-heating-compact]')!]) {
            for (const werttext of werttexteOf(entry)) {
                const level = levelOf(werttext);
                expect(css(getComputedStyle(werttext).color)).toBe(css(werttextOn(theme, undefined, level)));
                for (const surface of surfacesOf(level)) {
                    expect(getContrastRatio(getComputedStyle(werttext).color, surface)).toBeGreaterThanOrEqual(target);
                }
            }
        }
    });

    it('steps the labels on a card against its surface, the labels on the widget’s card stay as they are', async () => {
        const data = threeEntries({ betriebsart1: N.betriebsart, ventilAnzahl: 1, ventil1: N.ventil, ventil1Zone: 1 });
        const container = await mount(data, threeValues({ [N.betriebsart]: 1 }));
        const shortLine = card(container, 1)!.querySelector<HTMLElement>('[data-heating-hint]')!;
        const second = container.querySelector<HTMLElement>('[data-heating-region="head"] [data-heating-head-second]')!;

        expect(shortLine.getAttribute('data-tone')).toBeNull();
        expect(css(getComputedStyle(shortLine).color)).toBe(css(quiet.raised.first.label));
        expect(css(getComputedStyle(second).color)).toBe(css(quiet.label));
    });
});

describe('HeatingRoomOverviewCollectionWidget: a card opens its entry in the entry dialog (ADR-0122 Nr. 10)', () => {
    /** The Raumthermostat's Voll design size inside the dialog's Inhaltsabstand: Groß with pills. */
    const GROSS_BOX = { width: 388, height: 684 };

    /** Entry 2 with its operating mode; Komfort at entry 2's set-point (19 °C), so its pill lights. */
    const dialogEntries = (): Record<string, unknown> => threeEntries({ betriebsart2: P.betriebsart, komfort: 19 });

    /** The open dialogs (portalled into the document body), lowest first. */
    const dialogs = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')];

    /** The tap surface of entry `n`: one button over its card. */
    const surfaceOf = (container: HTMLElement, n: number): HTMLButtonElement | null =>
        card(container, n)?.querySelector<HTMLButtonElement>('[data-heating-entry-open]') ?? null;

    it("opens entry 2's Raumthermostat on a tap on card 2: set-point, pills and operating mode from the `…2` fields", async () => {
        dialogBox = GROSS_BOX;
        const container = await mount(dialogEntries(), threeValues({ [P.betriebsart]: 1 }));

        await press(surfaceOf(container, 2));

        expect(dialogs()).toHaveLength(1);
        const [dialog] = dialogs();
        expect(dialog.getAttribute('aria-label')).toBe('Office');
        expect(dialog.querySelector('[data-heating-head-name]')?.textContent).toBe('Office');
        expect(dialog.querySelector('[data-heating-setpoint]')?.textContent).toBe('19.0 °C');
        expect(
            [...dialog.querySelectorAll('[data-heating-slot="pills"] [data-heating-pill][aria-pressed="true"]')].map(
                element => element.getAttribute('data-heating-pill'),
            ),
        ).toEqual(['komfort']);
        expect(dialog.querySelector('[data-heating-slot="hint"] [data-heating-hint]')?.textContent).toBe(
            'heating_hinweis_manuell',
        );
    });

    it('writes the set-point on a tap on ± and opens no dialog — also not on a locked ±', async () => {
        dialogBox = GROSS_BOX;
        const container = await mount(dialogEntries(), threeValues());

        await press(stepOf(container, 2, 'up'));
        await debounced();
        expect(writes()).toEqual([[P.soll, 19.5]]);
        expect(dialogs()).toHaveLength(0);
        // ± are buttons of their own beside the card's surface, never inside it.
        expect(surfaceOf(container, 2)!.contains(stepOf(container, 2, 'up'))).toBe(false);

        const locked = await mount(dialogEntries(), { ...threeValues(), [`${P.soll}.q`]: 0x20 });
        const step = stepOf(locked, 2, 'down')!;
        expect(step.disabled).toBe(true);
        // A disabled ± lets the tap through to what lies under it: its raised holder, not the surface.
        await press(step.parentElement);
        expect(dialogs()).toHaveLength(0);
    });

    it('lifts only the keys of the Stepper-Leiste above the tap surface: its middle and its surface stay beneath, a tap there opens the entry', async () => {
        dialogBox = GROSS_BOX;
        const container = await mount(dialogEntries(), threeValues());
        const box = card(container, 2)!;
        const surfaceLevel = Number(getComputedStyle(surfaceOf(container, 2)!).zIndex);
        /** Whether a layer between `element` and the card lifts it above the tap surface. */
        const lifted = (element: HTMLElement): boolean =>
            [element, ...ancestorsUpTo(element, box)].some(at => {
                const style = getComputedStyle(at);
                return style.position !== 'static' && style.position !== '' && Number(style.zIndex) > surfaceLevel;
            });

        expect(lifted(stepOf(container, 2, 'down')!)).toBe(true);
        expect(lifted(stepOf(container, 2, 'up')!)).toBe(true);
        expect(lifted(box.querySelector<HTMLElement>('[data-heating-setpoint]')!)).toBe(false);
        expect(lifted(barOf(container, 2)!)).toBe(false);
        expect(Number(getComputedStyle(barSurfaceOf(container, 2)!).zIndex)).toBeLessThan(surfaceLevel);
        // The bar adds no stacking context that would lift its middle or sink its keys.
        expect(opensStackingContext(barOf(container, 2)!)).toBe(false);

        await press(surfaceOf(container, 2));
        expect(dialogs()).toHaveLength(1);
        expect(writes()).toEqual([]);
    });

    it('is a native button named by the Bezeichnung: focusable, Enter and Space by the platform', async () => {
        const container = await mount(dialogEntries(), threeValues());
        const surface = surfaceOf(container, 2)!;

        expect(surface.tagName).toBe('BUTTON');
        expect(surface.getAttribute('type')).toBe('button');
        expect(surface.getAttribute('aria-label')).toBe('Office');
        expect(surface.getAttribute('aria-haspopup')).toBe('dialog');
        act(() => surface.focus());
        expect(document.activeElement).toBe(surface);
        expect(surfaceOf(container, 1)!.getAttribute('aria-label')).toBe('Bath');
    });

    it('names a card without a Bezeichnung by its number', async () => {
        const container = await mount(threeEntries({ bezeichnung2: '' }), threeValues());

        expect(surfaceOf(container, 2)!.getAttribute('aria-label')).toBe('heating_heizzone(2)');
    });

    it('closes on Escape and returns the focus to the card', async () => {
        dialogBox = GROSS_BOX;
        const container = await mount(dialogEntries(), threeValues());
        const surface = surfaceOf(container, 2)!;
        act(() => surface.focus());
        await press(surface);
        expect(surface.getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).not.toBe(surface);

        await act(() => {
            dialogs()[0].dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
            );
            return Promise.resolve();
        });
        // The dialog's exit transition.
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));

        expect(dialogs()).toHaveLength(0);
        expect(document.activeElement).toBe(surface);
        expect(surface.getAttribute('aria-expanded')).toBe('false');
    });

    it('writes `soll2` on ± in the dialog of entry 2, not `soll`', async () => {
        dialogBox = GROSS_BOX;
        const container = await mount({ ...dialogEntries(), soll: N.soll }, threeValues());
        await press(surfaceOf(container, 2));

        await press(dialogs()[0].querySelector<HTMLElement>('[data-heating-step="up"]'));
        await debounced();

        expect(writes()).toEqual([[P.soll, 19.5]]);
    });

    it("keeps the Raumübersicht's Inhaltsabstand around the content", async () => {
        dialogBox = GROSS_BOX;
        const container = await mount({ ...dialogEntries(), inhaltsabstand: 2 }, threeValues());
        await press(surfaceOf(container, 2));
        const area = getComputedStyle(dialogs()[0].querySelector<HTMLElement>('[data-heating-dialog-box]')!);

        expect([area.paddingRight, area.paddingBottom, area.paddingLeft]).toEqual(['16px', '16px', '16px']);
    });
});

describe('HeatingRoomOverviewCollectionWidget: Größenstufen and arrangements (ADR-0122 Nachtrag 2026-11-28)', () => {
    /** The frame's Content-Box of the start size 944 × 544 px: 896 × 456 px inside the standard Inhaltsabstand. */
    const START_CONTENT_BOX: ContentBox = { width: 920, height: 480 };

    /** `count` entries on the three devices in turn, the standard Inhaltsabstand. */
    const entriesOf = (count: number, extra: Record<string, unknown> = {}): Record<string, unknown> => {
        const devices = [N, P, S];
        return {
            eintragAnzahl: count,
            inhaltsabstand: 1.5,
            ...Object.fromEntries(
                Array.from({ length: count }, (_, index) => {
                    const device = devices[index % 3];
                    return [
                        [`bezeichnung${index + 1}`, `Room ${index + 1}`],
                        [`soll${index + 1}`, device.soll],
                        [`ist${index + 1}`, device.ist],
                    ];
                }).flat(),
            ),
            ...extra,
        };
    };

    /** The drawn stage, the column count and the entries region. */
    const layoutOf = (
        container: HTMLElement,
    ): { stage: string | null; columns: string | null; entries: HTMLElement | null } => ({
        stage: container.querySelector('[data-heating-stage]')?.getAttribute('data-heating-stage') ?? null,
        columns: container.querySelector('[data-heating-columns]')?.getAttribute('data-heating-columns') ?? null,
        entries: container.querySelector<HTMLElement>('[data-heating-region="entries"]'),
    });

    /** The open dialogs (portalled into the document body), lowest first. */
    const dialogs = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')];

    /**
     * A box below Einfach's least height (118 px) that holds the tile's footer: wide, as the test's
     * translations are the keys — the count „heating_k_von_n(1|3)“ needs 20 characters.
     */
    const TILE_BOX: ContentBox = { width: 700, height: 110 };

    it('draws the six entries of the start size in three columns, without a scroll area', async () => {
        const container = await mount(entriesOf(6), threeValues(), {}, START_CONTENT_BOX);
        const { stage, columns, entries } = layoutOf(container);

        expect([stage, columns]).toEqual(['voll', '3']);
        expect(entries!.querySelectorAll('[data-heating-entry]')).toHaveLength(6);
        expect(entries!.hasAttribute('data-heating-scroll')).toBe(false);
        expect(getComputedStyle(entries!).overflow).toBe('hidden');
        expect(container.querySelector('[data-heating-head-symbol]')).not.toBeNull();
    });

    it('falls to Einfach with a seventh entry: compact cards scroll below the standing Kartenkopf', async () => {
        const data = entriesOf(7, {
            erreichbarkeit1: N.erreichbarkeit,
            erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
        });
        const container = await mount(data, threeValues({ [N.erreichbarkeit]: false }), {}, START_CONTENT_BOX);
        const { stage, entries } = layoutOf(container);
        const head = container.querySelector<HTMLElement>('[data-heating-region="head"]')!;

        expect(stage).toBe('einfach');
        expect(entries!.hasAttribute('data-heating-scroll')).toBe(true);
        expect(getComputedStyle(entries!).overflow).toBe('auto');
        // The Kartenkopf stands outside the scroll area: a row of name and Meldungs-Chip, no symbol.
        expect(entries!.contains(head)).toBe(false);
        expect(headOf(container)).toEqual({
            name: 'heating_room_overview_collection_widget',
            second: '',
            chips: [['heating_meldungen_eine', 'störung']],
        });
        expect(head.querySelector('[data-heating-head-symbol]')).toBeNull();
        expect(entries!.querySelectorAll('[data-heating-compact]')).toHaveLength(7);
    });

    it('plans Einfach by the chips the compact cards draw: an unreachable entry’s triangle takes no chip’s room', async () => {
        // Entry 1 is unreachable: its compact card draws the triangle, not the chip „heating_status_unerreichbar“;
        // the others show no chip. Without a chip three columns of compact cards need 641 px, with that
        // 27-character chip 963 px — the 896 px of the start size hold three columns only without it.
        const data = entriesOf(7, {
            erreichbarkeit1: N.erreichbarkeit,
            erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
        });
        const container = await mount(data, threeValues({ [N.erreichbarkeit]: false }), {}, START_CONTENT_BOX);

        expect(container.querySelectorAll('[data-heating-compact] [data-heating-chip]')).toHaveLength(0);
        expect(layoutOf(container)).toMatchObject({ stage: 'einfach', columns: '3' });
    });

    it('keeps the raised ± of every card inside its card: each card is a stacking context of its own', async () => {
        const voll = await mount(threeEntries(), threeValues());
        const einfach = await mount(entriesOf(7), threeValues(), {}, START_CONTENT_BOX);

        expect([1, 2, 3].map(n => getComputedStyle(card(voll, n)!).isolation)).toEqual([
            'isolate',
            'isolate',
            'isolate',
        ]);
        expect(
            [...einfach.querySelectorAll<HTMLElement>('[data-heating-compact]')].map(
                e => getComputedStyle(e).isolation,
            ),
        ).toEqual(Array(7).fill('isolate'));
    });

    it('draws a compact card with name, chip, actual temperature and set-point — no ±, the triangle for a Meldung', async () => {
        const data = entriesOf(7, {
            erreichbarkeit1: N.erreichbarkeit,
            erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
            ventilAnzahl: 1,
            ventil1: P.ventil,
            ventil1Zone: 2,
        });
        const container = await mount(data, threeValues({ [N.erreichbarkeit]: false }), {}, START_CONTENT_BOX);

        expect(container.querySelector('[data-heating-step]')).toBeNull();
        expect(textIn(container, 2, '[data-heating-setpoint]')).toBe('19.0 °C');
        expect(textIn(container, 2, '[data-heating-entry-actual]')).not.toBeNull();
        expect(chipOf(container, 2)).toEqual(['heating_status_heizt', 'heizt']);
        // Entry 1 is unreachable: the triangle in the Störung's colour, named by its hint, instead of the chip.
        const sign = card(container, 1)!.querySelector('[data-heating-entry-sign]');
        expect(sign?.getAttribute('data-tone')).toBe('störung');
        expect(sign?.getAttribute('aria-label')).toMatch(/^heating_hinweis_keine_verbindung/);
        expect(chipOf(container, 1)).toBeNull();
        expect(card(container, 1)?.querySelector('[data-heating-dimmed]')).not.toBeNull();
    });

    it("starts at 944 × 544 px and takes its section's whole width in the grid", () => {
        const info = HeatingRoomOverviewCollectionWidget.getWidgetInfo();

        expect(info.visDefaultStyle).toMatchObject({ width: '944px', height: '544px' });
        expect(info.visDefaultGrid).toEqual({ columns: 'full' });
    });

    it('keeps Einfach where `ansicht: einfach` caps it, even at the start size', async () => {
        const container = await mount(entriesOf(6, { ansicht: 'einfach' }), threeValues(), {}, START_CONTENT_BOX);

        expect(layoutOf(container).stage).toBe('einfach');
    });

    it('shows the tile in a small box: „k of n“ heating, its footer, no sign without a Meldung', async () => {
        const data = threeEntries({ ventilAnzahl: 1, ventil1: P.ventil, ventil1Zone: 2 });
        const container = await mount(data, threeValues(), {}, TILE_BOX);
        const tile = container.querySelector<HTMLElement>('[data-heating-tile]')!;

        expect(layoutOf(container).stage).toBe('mini');
        // Counted against the entries with a bound valve (Nachtrag 2026-11-29 „Zählkachel ohne Ventile“).
        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('heating_k_von_n(1|1)');
        expect(tile.querySelector('[data-heating-hint]')?.textContent).toBe('heating_heizzonen_heizen');
        expect(tile.querySelector('[data-heating-hint]')?.getAttribute('data-tone')).toBeNull();
        expect(tile.querySelector('[data-heating-status]')).toBeNull();
    });

    it('counts only the entries in the tile while no entry has a valve bound, and the Meldungen with the triangle', async () => {
        const data = threeEntries({
            erreichbarkeit1: N.erreichbarkeit,
            erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
        });
        const container = await mount(data, threeValues({ [N.erreichbarkeit]: false }), {}, TILE_BOX);
        const tile = container.querySelector<HTMLElement>('[data-heating-tile]')!;

        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('3');
        expect(tile.querySelector('[data-heating-hint]')?.textContent).toBe('heating_meldungen_eine');
        expect(tile.querySelector('[data-heating-hint]')?.getAttribute('data-tone')).toBe('störung');
        expect(tile.querySelector('[data-heating-status]')?.getAttribute('data-heating-status')).toBe('triangle');
    });

    it('says „n heating zones“ in the tile while no entry has a valve bound, „1 heating zone“ for one', async () => {
        const tileOf = async (data: Record<string, unknown>): Promise<[string | null, string | null]> => {
            const container = await mount(data, threeValues(), {}, TILE_BOX);
            const tile = container.querySelector<HTMLElement>('[data-heating-tile]')!;
            return [
                tile.querySelector('[data-heating-tile-count]')?.textContent ?? null,
                tile.querySelector('[data-heating-hint]')?.textContent ?? null,
            ];
        };

        expect(await tileOf(threeEntries())).toEqual(['3', 'heating_kachel_heizzonen']);
        expect(await tileOf(threeEntries({ eintragAnzahl: 1 }))).toEqual(['1', 'heating_kachel_heizzone']);
    });

    it('counts the tile against the entries with a valve: „1 of 2“, an entry without one left out', async () => {
        const data = threeEntries({
            ventilAnzahl: 2,
            ventil1: N.ventil,
            ventil1Zone: 1,
            ventil2: P.ventil,
            ventil2Zone: 2,
        });
        const container = await mount(data, threeValues({ [N.ventil]: 35, [P.ventil]: 0 }), {}, TILE_BOX);
        const tile = container.querySelector<HTMLElement>('[data-heating-tile]')!;

        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('heating_k_von_n(1|2)');
        expect(tile.querySelector('[data-heating-hint]')?.textContent).toBe('heating_heizzonen_heizen');
        // The Kartenkopf's Zusammenfassung keeps every entry.
        expect(headOf(await mount(data, threeValues({ [N.ventil]: 35, [P.ventil]: 0 }))).second).toBe(
            'heating_heizzonen(3) · heating_heizen_eine',
        );
    });

    it('says „– of n“ in the tile while a bound valve has not reported yet', async () => {
        const data = threeEntries({ ventilAnzahl: 1, ventil1: P.ventil, ventil1Zone: 2 });
        const values = threeValues();
        delete values[`${P.ventil}.val`];
        delete values[`${P.ventil}.q`];
        const container = await mount(data, values, {}, TILE_BOX);
        const tile = container.querySelector<HTMLElement>('[data-heating-tile]')!;

        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('heating_k_von_n(–|1)');
        expect(tile.querySelector('[data-heating-hint]')?.textContent).toBe('heating_heizzonen_heizen');
    });

    it('stacks the entry dialog on its own Mini-Dialog; Escape returns to the overview in the dialog', async () => {
        dialogBox = { width: 920, height: 460 };
        const container = await mount(threeEntries(), threeValues(), {}, { width: 200, height: 120 });

        await press(container.querySelector<HTMLElement>('[data-heating-tile] button'));
        expect(dialogs()).toHaveLength(1);
        const [mini] = dialogs();
        expect(mini.querySelector('[data-heating-stage]')?.getAttribute('data-heating-stage')).toBe('voll');

        const surface = mini.querySelector<HTMLButtonElement>('[data-heating-entry="2"] [data-heating-entry-open]')!;
        act(() => surface.focus());
        await press(surface);
        expect(dialogs()).toHaveLength(2);
        expect(dialogs()[1].getAttribute('aria-label')).toBe('Office');

        await act(() => {
            dialogs()[1].dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
            );
            return Promise.resolve();
        });
        // The dialog's exit transition.
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));

        expect(dialogs()).toEqual([mini]);
        expect(document.activeElement).toBe(surface);
    });
});
