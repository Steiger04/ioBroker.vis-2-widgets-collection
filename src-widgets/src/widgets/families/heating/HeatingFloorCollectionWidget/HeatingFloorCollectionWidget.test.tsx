/**
 * The Fußbodenheizung at the widget seam: an instance of its class rendered from raw data with a fake
 * socket and values carrying `.q` and `.lc`, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module widgets/families/heating/HeatingFloorCollectionWidget/HeatingFloorCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). Objects come from the heating
 * test devices behind the socket: the circuits are the twelve `LEVEL` data points of the installation
 * extract's HmIP-FALMOT-C12 („FBZ OG“), the zones the neutral, neutral-pair and stump devices, stored
 * with their ids only (the Lese-Naht reads objects and mappings up to `eintragAnzahl`). Pinned here:
 * the notice without circuits, the circuit bars in circuit order, the highlight of the selected
 * zone, the detail bar with „Kreis 8 und 12“ and the valve mean, the Kartenkopf's chips, ± writing
 * the selected zone's set-point and never a valve, the colour rule, the size stages (Voll, Einfach
 * with its scroll area below the standing Kartenkopf row, the tile) and the entry dialog — opened by
 * the detail bar's open symbol or an Einfach row, stacked over the type's own Mini-Dialog. The
 * dialogs' boxes come from a ResizeObserver fake, since happy-dom lays nothing out.
 */
import { act, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { decomposeColor } from '@mui/material/styles';

import { contrastOrThrow } from '@/testing/contrastOracle';
import { ruleValue } from '@/testing/cssRules';
import { mockReducedMotion } from '@/testing/reducedMotion';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { naturalIdOrder } from '@/widgets/families/heating/shared/naturalIdOrder';
import { numberedListPatch } from '@/widgets/families/shared/numberedList';
import { pickedCircuitsAsync } from './pickedCircuits';
import { stackedTint, toneColors } from '@/widgets/families/heating/shared/tones';
import { accentColors } from '@/widgets/families/shared/accentColors';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { werttextOn } from '@/widgets/families/shared/werttext';
import { CIRCUIT_LIST, circuitZonePatch } from '@/widgets/families/heating/shared/valveListShape';
import { assignStateRowPatch } from '@/core/state/stateRows';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import {
    ANLAGE_FALMOT,
    heatingTestDevices,
    NEUTRAL_DEVICE,
    STUMP_DEVICE,
    valuesOf,
} from '@/testing/heatingTestDevices';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { createTestRoot } from '@/testing/testRoots';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import HeatingFloorCollectionWidget from './HeatingFloorCollectionWidget';

// The host base class with what renderWidgetBody reaches (as in core/widget/aiRawDataRender.test). Its `t`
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

/** The box the ResizeObserver fake reports for a dialog's content area; none by default. */
let dialogBox: MeasuredBox | undefined;

installDialogBoxObserver({ box: () => dialogBox });

/** Where the test devices live in these tests. */
const PREFIX = 'hz.';

/** The test devices: objects behind the socket, states as the host's values. */
const DEVICES = heatingTestDevices(PREFIX);

/** The Bedeutungen of the zones' devices: neutral, neutral pair and stump. */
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

/** The `LEVEL` data point of circuit `m` of „FBZ OG“ (reports 31, 39, 23.5, 23.5 on 1, 5, 8, 12; else 0). */
const level = (m: number): string => `${PREFIX}${ANLAGE_FALMOT.id}.${m}.LEVEL`;

/**
 * A Content-Box in which Voll holds twelve circuits. The host stand-in translates „Kreis 12“ as
 * `heating_kreis(12)` — 17 characters, where „Circuit 12“ has 10 —, and the plan sizes a bar by its
 * longest label, so Voll needs 1427.07 px here; that the start size reaches Voll with the real labels
 * is pinned in `floorHeatingStages.plan.test` and the start-size roster. The tests store no Inhaltsabstand unless they say so,
 * so the box is the content's.
 */
const START_BOX: ContentBox = { width: 1500, height: 600 };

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

/** A mounted widget: its container and a re-render with new data, as the host does after an edit. */
interface Mounted {
    container: HTMLElement;
    rerender: (data: Record<string, unknown>) => Promise<void>;
}

const unmounts: (() => void)[] = [];

afterEach(() => {
    dialogBox = undefined;
    unmounts.splice(0).forEach(unmount => unmount());
    socket.setState.mockClear();
    socket.setObject.mockClear();
    socket.getObject.mockClear();
});

/**
 * Mounts the Fußbodenheizung the way vis-2 renders it, inside a frame that publishes `box`.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @param style - The widget's vis-2 style (`CSS Font & Text`, e.g. `color`).
 * @param box - The Content-Box the frame publishes.
 * @returns The container and a re-render.
 */
async function mountWidget(
    data: Record<string, unknown>,
    values: Record<string, unknown>,
    style: Record<string, unknown> = {},
    box: ContentBox = START_BOX,
): Promise<Mounted> {
    const withInset = (raw: Record<string, unknown>): Record<string, unknown> =>
        Object.hasOwn(raw, 'inhaltsabstand') ? raw : { ...raw, inhaltsabstand: 0 };
    const instance = new (HeatingFloorCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const render = async (raw: Record<string, unknown>): Promise<void> => {
        const stored = withInset(raw);
        instance.state = { rxData: stored, rxStyle: style, values, editMode: false };
        await act(() => {
            root.render(
                <InjectedContentBoxContext.Provider value={box}>
                    {instance.renderWidgetBody({
                        id: 'preview-heating-floor',
                        widget: { data: stored, style },
                        style,
                        refService: { current: null },
                    })}
                </InjectedContentBoxContext.Provider>,
            );
            return Promise.resolve();
        });
        // A macrotask: the object reads of the entries stored without their objects resolve.
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    };
    await render(data);
    unmounts.push(() => {
        act(() => root.unmount());
        container.remove();
    });
    return { container, rerender: render };
}

/** Mounts and returns only the container. */
const mount = async (
    data: Record<string, unknown>,
    values: Record<string, unknown>,
    style: Record<string, unknown> = {},
): Promise<HTMLElement> => (await mountWidget(data, values, style)).container;

/** All values, with the given ids reporting `val` (q = 0). */
const reporting = (reports: Record<string, unknown> = {}): Record<string, unknown> => ({
    ...valuesOf(DEVICES.states),
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.q`, 0],
        ]),
    ),
});

/** The set-points the three zones report: 21, 19 and 22.5 °C. */
const zoneValues = (reports: Record<string, unknown> = {}): Record<string, unknown> =>
    reporting({ [P.soll]: 19, [S.soll]: 22.5, ...reports });

/**
 * „FBZ OG“ as the assistant writes it: twelve circuits, three zones with ids and names only, no
 * objects, no mappings. Bath has circuits 1–3, Office the non-adjacent 8 and 12, Kitchen 5; circuits
 * 4, 6, 7, 9, 10 and 11 are nicht belegt.
 */
const fbzOg = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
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
    ventilAnzahl: 12,
    ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`ventil${i + 1}`, level(i + 1)])),
    ventil1Zone: 1,
    ventil2Zone: 1,
    ventil3Zone: 1,
    ventil5Zone: 3,
    ventil8Zone: 2,
    ventil12Zone: 2,
    ...extra,
});

/** The circuit bar of circuit `m`. */
const bar = (container: HTMLElement, m: number): HTMLElement | null =>
    container.querySelector<HTMLElement>(`[data-heating-circuit="${m}"]`);

/** The circuits shown, by their numbers. */
const circuitsOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-heating-circuit]')].map(element =>
        element.getAttribute('data-heating-circuit'),
    ) as string[];

/** Per circuit: its value text, its label and its state. */
const barsOf = (container: HTMLElement): [string, string, string][] =>
    circuitsOf(container).map(m => {
        const element = bar(container, Number(m))!;
        return [
            element.querySelector('[data-heating-circuit-value]')?.textContent ?? '',
            element.querySelector('[data-heating-circuit-label]')?.textContent ?? '',
            element.getAttribute('data-state') ?? '',
        ];
    });

/** The circuits drawn highlighted (not dimmed). */
const highlighted = (container: HTMLElement): number[] =>
    circuitsOf(container)
        .map(Number)
        .filter(m => !bar(container, m)!.hasAttribute('data-heating-circuit-dimmed'));

/** The zone buttons: name, actual temperature, pressed, with the triangle. */
const zoneButtons = (container: HTMLElement): HTMLButtonElement[] => [
    ...container.querySelectorAll<HTMLButtonElement>('[data-heating-zone]'),
];

const buttonsOf = (container: HTMLElement): [string, string, string | null, boolean][] =>
    zoneButtons(container).map(button => [
        button.querySelector('[data-heating-zone-name]')?.textContent ?? '',
        button.querySelector('[data-heating-zone-actual]')?.textContent ?? '',
        button.getAttribute('aria-pressed'),
        button.querySelector('[data-heating-zone-sign]') !== null,
    ]);

/** The detail bar's parts. */
const detailOf = (container: HTMLElement): Record<string, string | null> => {
    const detail = container.querySelector('[data-heating-detail]');
    const text = (selector: string): string | null => detail?.querySelector(selector)?.textContent ?? null;
    return {
        name: text('[data-heating-detail-name]'),
        circuits: text('[data-heating-detail-circuits]'),
        actual: text('[data-heating-detail-actual]'),
        mean: text('[data-heating-detail-mean]'),
        setpoint: text('[data-heating-setpoint]'),
    };
};

/** The detail bar's ± button. */
const stepOf = (container: HTMLElement, direction: 'down' | 'up'): HTMLButtonElement | null =>
    container.querySelector<HTMLButtonElement>(`[data-heating-detail] [data-heating-step="${direction}"]`);

/** The Kartenkopf of the widget: name, second line and chips as [text, tone, with capsule]. */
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

/** The states written through the socket, as `[id, value]`. */
const writes = (): [string, unknown][] =>
    (socket.setState.mock.calls as unknown as [string, unknown][]).map(([id, value]) => [id, value]);

/** Clicks a control. */
const press = async (control: HTMLElement | null | undefined): Promise<void> => {
    expect(control).toBeTruthy();
    await act(() => {
        control!.click();
        return Promise.resolve();
    });
};

/** Waits past the debounce of a set-point step. */
const debounced = (): Promise<void> => act(() => new Promise<void>(resolve => setTimeout(resolve, 350)));

describe('HeatingFloorCollectionWidget: without circuits', () => {
    it.each([
        ['no data', {}],
        ['zones without circuits', { eintragAnzahl: 1, soll1: N.soll }],
        ['a broken circuit counter', { ventilAnzahl: 'many', ventil1: level(1) }],
    ])('shows its own notice with %s, never the frame’s OID hint', async (_case, data) => {
        const container = await mount(data, zoneValues());
        const html = container.innerHTML;

        expect(html).toContain('heating_notice_add_circuits');
        expect(html).not.toContain('collection_base_select_oid');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(circuitsOf(container)).toEqual([]);
    });
});

describe('HeatingFloorCollectionWidget: the circuit bars of „FBZ OG“', () => {
    it('draws every circuit in circuit order: value in %, „Kreis N“, nicht belegt dashed with „–“', async () => {
        const container = await mount(fbzOg(), zoneValues());

        expect(barsOf(container)).toEqual([
            ['31 %', 'heating_kreis(1)', 'open'],
            ['0 %', 'heating_kreis(2)', 'closed'],
            ['0 %', 'heating_kreis(3)', 'closed'],
            ['–', 'heating_kreis(4)', 'unassigned'],
            ['39 %', 'heating_kreis(5)', 'open'],
            ['–', 'heating_kreis(6)', 'unassigned'],
            ['–', 'heating_kreis(7)', 'unassigned'],
            ['24 %', 'heating_kreis(8)', 'open'],
            ['–', 'heating_kreis(9)', 'unassigned'],
            ['–', 'heating_kreis(10)', 'unassigned'],
            ['–', 'heating_kreis(11)', 'unassigned'],
            ['24 %', 'heating_kreis(12)', 'open'],
        ]);
    });

    it('fills an open circuit from below by its level, an unassigned one not at all', async () => {
        const container = await mount(fbzOg(), zoneValues());
        const fill = (m: number): string | undefined =>
            bar(container, m)?.querySelector<HTMLElement>('[data-heating-circuit-fill]')?.style.height;

        expect([fill(1), fill(2), fill(5), fill(4)]).toEqual(['31%', '0%', '39%', undefined]);
    });

    it('names a circuit by its Bezeichnung where it has one', async () => {
        const container = await mount(fbzOg({ ventil3Bezeichnung: 'Hall', ventil4Bezeichnung: '' }), zoneValues());

        expect(
            barsOf(container)
                .slice(2, 4)
                .map(([, label]) => label),
        ).toEqual(['Hall', 'heating_kreis(4)']);
    });

    it('shows „–“ for a circuit without valve id and an empty bar for one that has not reported', async () => {
        const container = await mount(fbzOg({ ventil2: undefined }), {
            ...zoneValues(),
            [`${level(3)}.q`]: 0x20,
        });

        expect(barsOf(container).slice(1, 3)).toEqual([
            ['–', 'heating_kreis(2)', 'noValve'],
            ['–', 'heating_kreis(3)', 'noValue'],
        ]);
        expect(bar(container, 3)?.querySelector<HTMLElement>('[data-heating-circuit-fill]')?.style.height).toBe('0%');
    });

    it('reads a zone reference beyond the zones as nicht belegt', async () => {
        const container = await mount(fbzOg({ ventil4Zone: 7 }), zoneValues());

        expect(barsOf(container)[3]).toEqual(['–', 'heating_kreis(4)', 'unassigned']);
    });
});

describe('HeatingFloorCollectionWidget: zones and the selected zone', () => {
    it('shows the zone buttons in entry order, the first one selected, its circuits highlighted', async () => {
        const container = await mount(fbzOg(), zoneValues());

        expect(buttonsOf(container)).toEqual([
            ['Bath', '20.5 °C', 'true', false],
            ['Office', '20.5 °C', 'false', false],
            ['Kitchen', '20.5 °C', 'false', false],
        ]);
        expect(highlighted(container)).toEqual([1, 2, 3]);
    });

    it('selects a zone without writing anything: highlights the non-adjacent circuits 8 and 12', async () => {
        const container = await mount(fbzOg(), zoneValues());

        await press(zoneButtons(container)[1]);

        expect(buttonsOf(container).map(([, , pressed]) => pressed)).toEqual(['false', 'true', 'false']);
        expect(highlighted(container)).toEqual([8, 12]);
        expect(detailOf(container)).toEqual({
            name: 'Office',
            circuits: 'heating_kreise_zwei(8|12)',
            actual: '20.5 °C',
            mean: '24 %',
            setpoint: '19.0 °C',
        });
        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('lists three or more circuits and names a single one', async () => {
        const container = await mount(fbzOg(), zoneValues());

        expect(detailOf(container).circuits).toBe('heating_kreise_liste(1, 2, 3)');
        await press(zoneButtons(container)[2]);
        expect(detailOf(container).circuits).toBe('heating_kreis(5)');
    });

    it('shows a zone without circuits as a button that highlights none', async () => {
        const container = await mount(fbzOg({ eintragAnzahl: 4, bezeichnung4: 'Cellar', soll4: S.soll }), zoneValues());

        await press(zoneButtons(container)[3]);

        expect(buttonsOf(container)[3].slice(0, 3)).toEqual(['Cellar', '', 'true']);
        expect(highlighted(container)).toEqual([]);
        expect(detailOf(container).circuits).toBeNull();
    });

    it('marks a zone with a Meldung by the triangle', async () => {
        const data = fbzOg({
            batterieSchwach2: P.batterieSchwach,
            batterieSchwach2Zuordnung: { schwach: [true], ok: [false] },
        });
        const container = await mount(data, zoneValues({ [P.batterieSchwach]: true }));

        expect(buttonsOf(container).map(([, , , sign]) => sign)).toEqual([false, true, false]);
    });

    it('falls back to the first zone when the selected one goes', async () => {
        const { container, rerender } = await mountWidget(fbzOg(), zoneValues());

        await press(zoneButtons(container)[2]);
        await rerender(fbzOg({ eintragAnzahl: 2 }));

        expect(buttonsOf(container).map(([, , pressed]) => pressed)).toEqual(['true', 'false']);
        expect(detailOf(container).name).toBe('Bath');
    });
});

describe('HeatingFloorCollectionWidget: zones read from raw data (Lese-Naht up to eintragAnzahl)', () => {
    /** A fourth zone stored beyond the counter of three. */
    const FOURTH = { soll: 'hz.own.fourth.setpoint', ist: 'hz.own.fourth.actual' };
    const withFourth = (): Record<string, unknown> =>
        fbzOg({ bezeichnung4: 'Cellar', soll4: FOURTH.soll, ist4: FOURTH.ist });
    const read = (): string[] => socket.getObject.mock.calls.map(([id]) => id);

    it('reads the objects of the zones stored without them, up to the counter and nothing beyond', async () => {
        const container = await mount(withFourth(), zoneValues());

        expect(buttonsOf(container).map(([name]) => name)).toEqual(['Bath', 'Office', 'Kitchen']);
        expect(read()).toEqual(expect.arrayContaining([N.soll, P.soll, S.soll]));
        expect(read()).not.toContain(FOURTH.soll);
        expect(read()).not.toContain(FOURTH.ist);
    });

    it('writes ± only into the zones up to the counter, never beyond', async () => {
        const container = await mount(withFourth(), zoneValues());

        for (const zone of zoneButtons(container)) {
            await press(zone);
            await press(stepOf(container, 'up'));
            await debounced();
        }

        expect(writes()).toEqual([
            [N.soll, 21.5],
            [P.soll, 19.5],
            [S.soll, 23],
        ]);
    });

    it('writes nothing while it reads', async () => {
        await mount(withFourth(), zoneValues());

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingFloorCollectionWidget: an unreachable zone fades and stays operable (Abblendung, Story 35)', () => {
    /** Bath unreachable. */
    const unreachable = (extra: Record<string, unknown> = {}): Record<string, unknown> =>
        fbzOg({
            erreichbarkeit1: N.erreichbarkeit,
            erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
            ...extra,
        });
    const values = (): Record<string, unknown> => zoneValues({ [N.erreichbarkeit]: false });
    /** The family's Abblendung (CONTEXT): 0.4, as Raumthermostat and Raumübersicht draw it. */
    const faded = (element: Element | null): boolean => {
        expect(element).not.toBeNull();
        return getComputedStyle(element!).opacity === '0.4';
    };

    it('fades the zone button’s name and actual temperature, not its triangle; the other zones stay', async () => {
        const container = await mount(unreachable(), values());
        const [bath, office] = zoneButtons(container);

        expect(faded(bath.querySelector('[data-heating-zone-name]'))).toBe(true);
        expect(faded(bath.querySelector('[data-heating-zone-actual]'))).toBe(true);
        expect(faded(bath.querySelector('[data-heating-zone-sign]'))).toBe(false);
        expect(faded(office.querySelector('[data-heating-zone-name]'))).toBe(false);
        expect(faded(office.querySelector('[data-heating-zone-actual]'))).toBe(false);
    });

    /** The opacity the element is drawn with inside `top`: its own times its ancestors' up to `top`. */
    const effectiveOpacity = (element: Element, top: Element): number => {
        let product = 1;
        for (let at: Element | null = element; at && at !== top; at = at.parentElement) {
            product *= Number(getComputedStyle(at).opacity || 1);
        }
        return product;
    };

    it('fades the detail bar’s name, values and ± (operable), not its open symbol; the last set-point stays shown', async () => {
        const container = await mount(unreachable(), values());
        const detail = container.querySelector('[data-heating-detail]')!;

        for (const part of ['name', 'actual', 'mean']) {
            expect(faded(detail.querySelector(`[data-heating-detail-${part}]`)?.parentElement ?? null)).toBe(true);
        }
        expect(effectiveOpacity(detail.querySelector('[data-heating-setpoint]')!, detail)).toBeCloseTo(0.4);
        // ± fades with the zone (ADR-0124 Nachtrag 2026-11-29, family question); the open symbol is navigation.
        for (const direction of ['down', 'up'] as const) {
            expect(effectiveOpacity(stepOf(container, direction)!, detail)).toBeCloseTo(0.4);
        }
        expect(effectiveOpacity(detail.querySelector('[data-heating-detail-open]')!, detail)).toBe(1);
        expect(detailOf(container).setpoint).toBe('21.0 °C');

        await press(stepOf(container, 'up'));
        await debounced();
        expect(writes()).toEqual([[N.soll, 21.5]]);
    });

    it('keeps the detail bar of a reachable zone unfaded', async () => {
        const container = await mount(unreachable(), values());
        await press(zoneButtons(container)[1]);
        const detail = container.querySelector('[data-heating-detail]')!;

        expect(effectiveOpacity(detail.querySelector('[data-heating-setpoint]')!, detail)).toBe(1);
        expect(effectiveOpacity(stepOf(container, 'up')!, detail)).toBe(1);
        expect(faded(detail.querySelector('[data-heating-detail-name]')!.parentElement)).toBe(false);
    });

    it('fades the Einfach row’s name, bar and value, not its triangle', async () => {
        const container = await mount(unreachable({ ansicht: 'einfach' }), values());
        const row = (n: number): Element => container.querySelector(`[data-heating-zone-row="${n}"]`)!;

        for (const part of ['name', 'track', 'value']) {
            expect(faded(row(1).querySelector(`[data-heating-zone-row-${part}]`))).toBe(true);
            expect(faded(row(2).querySelector(`[data-heating-zone-row-${part}]`))).toBe(false);
        }
        expect(faded(row(1).querySelector('[data-heating-zone-row-sign]'))).toBe(false);
    });
});

describe('HeatingFloorCollectionWidget: writes only the selected zone’s set-point', () => {
    it('writes ± into the set-point of the selected zone', async () => {
        const container = await mount(fbzOg(), zoneValues());

        await press(stepOf(container, 'up'));
        await debounced();
        expect(writes()).toEqual([[N.soll, 21.5]]);

        socket.setState.mockClear();
        await press(zoneButtons(container)[1]);
        await press(stepOf(container, 'down'));
        await debounced();
        expect(writes()).toEqual([[P.soll, 18.5]]);
    });

    it('never writes a valve: every control of every zone pressed', async () => {
        const container = await mount(fbzOg(), zoneValues());

        // Every button there is: each zone button, then the detail bar's controls of that zone, each
        // on its own past the debounce (− and + in one window would cancel out).
        for (let zone = 0; zone < 3; zone++) {
            await press(zoneButtons(container)[zone]);
            const controls = [...container.querySelectorAll<HTMLButtonElement>('button')].filter(
                control => !control.hasAttribute('data-heating-zone'),
            );
            expect(controls.length).toBeGreaterThan(0);
            for (const control of controls) {
                if (!control.disabled) {
                    await press(control);
                    await debounced();
                }
            }
        }

        const valves = Array.from({ length: 12 }, (_, i) => level(i + 1));
        expect(writes().length).toBeGreaterThan(0);
        expect(writes().filter(([id]) => valves.includes(id) || id.endsWith('.LEVEL'))).toEqual([]);
        expect(socket.setObject).not.toHaveBeenCalled();
    });

    it('shows „–“ and no ± for a zone without a set-point', async () => {
        const container = await mount(fbzOg({ soll1: undefined }), zoneValues());

        expect(detailOf(container).setpoint).toBe('–');
        expect([stepOf(container, 'down'), stepOf(container, 'up')]).toEqual([null, null]);
    });
});

describe('HeatingFloorCollectionWidget: the example of its KI-Leitfaden, as the assistant writes it', () => {
    /** The guide's example with the test devices' ids: Bath on the neutral device, Kitchen on the pair, circuits of „FBZ OG“. */
    const example = (): Record<string, unknown> =>
        aiGuideExampleOf('heating_floor_collection_widget_ai_guide', key => {
            const circuit = /^ventil(\d+)$/.exec(key);
            return circuit
                ? level(Number(circuit[1]))
                : ({ soll1: N.soll, soll2: P.soll } as Record<string, string>)[key];
        });

    it('reads the three circuits in circuit order and both zones without objects and mappings', async () => {
        const container = await mount(example(), zoneValues());

        expect(barsOf(container)).toEqual([
            ['31 %', 'heating_kreis(1)', 'open'],
            ['0 %', 'heating_kreis(2)', 'closed'],
            ['0 %', 'Bath window', 'closed'],
        ]);
        expect(buttonsOf(container).map(([name, , pressed]) => [name, pressed])).toEqual([
            ['Bath', 'true'],
            ['Kitchen', 'false'],
        ]);
        expect(highlighted(container)).toEqual([1, 3]);
        expect(detailOf(container).setpoint).toBe('21.0 °C');
    });

    it('writes ± into the set-point of the selected zone, never a circuit', async () => {
        const container = await mount(example(), zoneValues());
        expect(socket.setState).not.toHaveBeenCalled();

        await press(zoneButtons(container)[1]);
        await press(stepOf(container, 'down'));
        await debounced();
        expect(writes()).toEqual([[P.soll, 18.5]]);
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingFloorCollectionWidget: Kartenkopf', () => {
    it('names the type, else its Bezeichnung, and counts the circuits and those belegt', async () => {
        expect(headOf(await mount(fbzOg(), zoneValues())).name).toBe('heating_floor_collection_widget');

        const named = headOf(await mount(fbzOg({ bezeichnung: 'FBZ OG', unterzeile: 'Upstairs' }), zoneValues()));
        expect([named.name, named.second]).toEqual(['FBZ OG', 'Upstairs · heating_heizkreise(12) · heating_belegt(6)']);
    });

    it('counts the open circuits among those belegt in a neutral chip, a count and not a state, open or not', async () => {
        expect(headOf(await mount(fbzOg(), zoneValues())).chips).toEqual([
            ['heating_kreise_geoeffnet(4|6)', 'neutral'],
        ]);

        const closed = zoneValues({ [level(1)]: 0, [level(5)]: 0, [level(8)]: 0, [level(12)]: 0 });
        expect(headOf(await mount(fbzOg(), closed)).chips).toEqual([['heating_kreise_geoeffnet(0|6)', 'neutral']]);
    });

    it('draws the count chip without a capsule, also while circuits are open', async () => {
        const closed = zoneValues({ [level(1)]: 0, [level(5)]: 0, [level(8)]: 0, [level(12)]: 0 });
        for (const values of [zoneValues(), closed]) {
            const container = await mount(fbzOg(), values);
            const chip = container.querySelector<HTMLElement>('[data-heating-region="head"] [data-heating-chip]')!;

            expect(getComputedStyle(chip).backgroundColor).toBe('');
        }
    });

    it('adds the Meldungs-Chip as soon as a zone has a Meldung', async () => {
        const data = fbzOg({
            batterieSchwach2: P.batterieSchwach,
            batterieSchwach2Zuordnung: { schwach: [true], ok: [false] },
        });

        expect(headOf(await mount(data, zoneValues({ [P.batterieSchwach]: true }))).chips).toEqual([
            ['heating_kreise_geoeffnet(4|6)', 'neutral'],
            ['heating_meldungen_eine', 'hinweis'],
        ]);
    });

    it('names one circuit in the singular and leaves the open chip out while no belegt circuit reported', async () => {
        const one = { eintragAnzahl: 1, soll1: N.soll, ventilAnzahl: 1, ventil1: level(1) };
        const head = headOf(await mount(one, { ...zoneValues(), [`${level(1)}.q`]: 0x20 }));

        expect([head.second, head.chips]).toEqual(['heating_heizkreise_eine · heating_belegt(0)', []]);
    });
});

describe('HeatingFloorCollectionWidget: the colour rule (ADR-0124 Nachtrag 2026-11-28)', () => {
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    const accent = accentColors(theme);
    const quiet = neutralColors(theme);
    /** The Bedienakzent on the first level: the selected zone button and the detail bar's ± lie on it. */
    const accentOnFirst = accentColors(theme, 'first');
    /** The selected zone button: a first-level part tinted in the accent, mixed over the level, not the paper. */
    const selectedSurface = stackedTint(quiet.raised.first.surface, accentOnFirst.surface);
    const heizt = toneColors(theme, 'heizt');
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');
    /** Whether a part draws no visible edge: no border, a zero width or a transparent colour. */
    const lineless = (element: HTMLElement): boolean => {
        const style = getComputedStyle(element);
        const color = css(style.borderTopColor);
        return (
            ['', 'none'].includes(style.borderTopStyle) ||
            style.borderTopWidth === '0px' ||
            color === 'transparent' ||
            /^rgba\(\d+,\d+,\d+,0\)$/.test(color)
        );
    };

    /** A translucent colour over the widget's paper, as drawn: opaque `rgb()`. */
    const drawnOnPaper = (color: string): string => {
        const [pr, pg, pb] = decomposeColor(theme.palette.background.paper).values;
        const [r, g, b, alpha = 1] = decomposeColor(color).values;
        const mix = (under: number, over: number): number => Math.round(under * (1 - alpha) + over * alpha);
        return `rgb(${mix(pr, r)}, ${mix(pg, g)}, ${mix(pb, b)})`;
    };
    /** The first level of the Erhöhte Fläche at rest and under the pointer, drawn on the paper. */
    const firstLevel = (): string[] => [quiet.raised.first.surface, quiet.raised.first.hover].map(drawnOnPaper);

    it('fills an open circuit in the Werttext of its track, the track as an Erhöhte Fläche without a line, its label in the Neutralstufe', async () => {
        const container = await mount(fbzOg(), zoneValues());
        const fill = bar(container, 1)!.querySelector<HTMLElement>('[data-heating-circuit-fill]')!;
        const label = bar(container, 1)!.querySelector<HTMLElement>('[data-heating-circuit-label]')!;

        // A valve level is a value, not a Tönung (ADR-0124 Nachtrag 2026-11-29): the Werttext on the first level.
        expect(css(getComputedStyle(fill).backgroundColor)).toBe(css(werttextOn(theme, undefined, 'first')));
        expect(css(getComputedStyle(fill).backgroundColor)).not.toBe(css(heizt.text));
        for (const surface of firstLevel()) {
            expect(contrastOrThrow(getComputedStyle(fill).backgroundColor, surface)).toBeGreaterThanOrEqual(3);
        }
        expect(css(getComputedStyle(label).color)).toBe(css(quiet.label));
        // An open (1) and a closed (2) circuit: every belegt track alike.
        for (const m of [1, 2]) {
            const track = bar(container, m)!.querySelector<HTMLElement>('[data-heating-circuit-track]')!;
            expect(css(getComputedStyle(track).backgroundColor)).toBe(css(quiet.raised.first.surface));
            expect(lineless(track)).toBe(true);
        }
    });

    it('draws a circuit nicht belegt with a dashed Neutralstufe outline and no surface', async () => {
        const container = await mount(fbzOg(), zoneValues());
        const track = getComputedStyle(bar(container, 4)!.querySelector<HTMLElement>('[data-heating-circuit-track]')!);

        expect([track.borderTopStyle, css(track.borderTopColor), track.borderTopWidth]).toEqual([
            'dashed',
            css(quiet.line),
            '1px',
        ]);
        expect(['', 'transparent', 'rgba(0,0,0,0)']).toContain(css(track.backgroundColor));
    });

    it('draws the Einfach bar as an Erhöhte Fläche track without a line, its fill in the Werttext of its track', async () => {
        const container = await mount(fbzOg({ ansicht: 'einfach' }), zoneValues());
        const track = container.querySelector<HTMLElement>(
            '[data-heating-zone-row="1"] [data-heating-zone-row-track]',
        )!;

        expect(css(getComputedStyle(track).backgroundColor)).toBe(css(quiet.raised.first.surface));
        expect(lineless(track)).toBe(true);
        expect(css(getComputedStyle(track.firstElementChild!).backgroundColor)).toBe(
            css(werttextOn(theme, undefined, 'first')),
        );
    });

    it('fills circuit and Einfach bar in a readable vis-2 text colour as it is, like the value above them', async () => {
        const voll = await mount(fbzOg(), zoneValues(), { color: 'rgb(33, 33, 33)' });
        const fill = bar(voll, 1)!.querySelector<HTMLElement>('[data-heating-circuit-fill]')!;
        expect(css(getComputedStyle(fill).backgroundColor)).toBe('rgb(33,33,33)');

        const einfach = await mount(fbzOg({ ansicht: 'einfach' }), zoneValues(), { color: 'rgb(33, 33, 33)' });
        const track = einfach.querySelector<HTMLElement>('[data-heating-zone-row="1"] [data-heating-zone-row-track]')!;
        expect(css(getComputedStyle(track.firstElementChild!).backgroundColor)).toBe('rgb(33,33,33)');
    });

    it('keeps a fill ≥ 3:1 on its track as a graphic even where the vis-2 text colour reads less on the paper', async () => {
        // A pale grey reads 1.7:1 on the white paper: the value above keeps it, the fill is stepped.
        const pale = 'rgb(200, 200, 200)';
        const voll = await mount(fbzOg(), zoneValues(), { color: pale });
        const einfach = await mount(fbzOg({ ansicht: 'einfach' }), zoneValues(), { color: pale });
        const fills = [
            bar(voll, 1)!.querySelector<HTMLElement>('[data-heating-circuit-fill]')!,
            einfach.querySelector<HTMLElement>('[data-heating-zone-row="1"] [data-heating-zone-row-track]')!
                .firstElementChild as HTMLElement,
        ];

        for (const fill of fills) {
            for (const surface of firstLevel()) {
                expect(contrastOrThrow(getComputedStyle(fill).backgroundColor, surface)).toBeGreaterThanOrEqual(3);
            }
        }
    });

    /** How a part stands off the widget: its surface, its edge's colour, width and style. */
    const lookOf = (element: HTMLElement): [string, string, string, string] => {
        const style = getComputedStyle(element);
        return [css(style.backgroundColor), css(style.borderTopColor), style.borderTopWidth, style.borderTopStyle];
    };

    it('draws the selected zone button in the accent, the others as an Erhöhte Fläche with a Haarlinie', async () => {
        const container = await mount(fbzOg(), zoneValues());
        const [selected, ...others] = zoneButtons(container);

        expect(lookOf(selected).slice(0, 2)).toEqual([css(selectedSurface), css(accent.line)]);
        expect(others.map(lookOf)).toEqual(
            Array(2).fill([css(quiet.raised.first.surface), css(quiet.hairline), '1px', 'solid']),
        );
        expect(css(quiet.hairline)).not.toBe(css(quiet.line));
    });

    /** The Werttexte of a resting zone button: its name and actual temperature. */
    const zoneWerttexte = (button: HTMLElement): HTMLElement[] =>
        ['[data-heating-zone-name]', '[data-heating-zone-actual]'].map(selector =>
            button.querySelector<HTMLElement>(selector)!,
        );

    it('keeps the values of a resting zone button ≥ 4.5:1 on its surface with a readable vis-2 text colour', async () => {
        const container = await mount(fbzOg(), zoneValues(), { color: 'rgb(33, 33, 33)' });
        const [, office] = zoneButtons(container);

        for (const werttext of zoneWerttexte(office)) {
            expect(css(getComputedStyle(werttext).color)).toBe('rgb(33,33,33)');
            for (const surface of firstLevel()) {
                expect(contrastOrThrow(getComputedStyle(werttext).color, surface)).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('steps the theme text colour on a resting zone button until it loses no contrast against the paper; the selected one keeps the accent text', async () => {
        // The theme text colour follows the primary #3399CC: 3.20:1 on the paper, less on the raised button unstepped.
        const target = contrastOrThrow(theme.palette.text.primary, theme.palette.background.paper);
        const container = await mount(fbzOg(), zoneValues());
        const [bath, office] = zoneButtons(container);

        expect(css(werttextOn(theme, undefined, 'first'))).not.toBe(css(theme.palette.text.primary));
        for (const werttext of zoneWerttexte(office)) {
            expect(css(getComputedStyle(werttext).color)).toBe(css(werttextOn(theme, undefined, 'first')));
            for (const surface of firstLevel()) {
                expect(contrastOrThrow(getComputedStyle(werttext).color, surface)).toBeGreaterThanOrEqual(target);
            }
        }
        expect(zoneWerttexte(bath).map(werttext => css(getComputedStyle(werttext).color))).toEqual([
            css(accentOnFirst.text),
            css(accentOnFirst.text),
        ]);
    });

    /** The detail bar of the selected zone. */
    const detailBar = (container: HTMLElement): HTMLElement =>
        container.querySelector<HTMLElement>('[data-heating-detail]')!;
    /** The labels of the detail bar: its circuits, „Ist“, „Ventil Ø“ and „Soll“. */
    const detailLabels = (detail: HTMLElement): HTMLElement[] => [
        detail.querySelector<HTMLElement>('[data-heating-detail-circuits]')!,
        detail.querySelector<HTMLElement>('[data-heating-detail-actual]')!.previousElementSibling as HTMLElement,
        detail.querySelector<HTMLElement>('[data-heating-detail-mean]')!.previousElementSibling as HTMLElement,
        detail.querySelector<HTMLElement>('[data-heating-setpoint-label]')!,
    ];
    /** The Werttexte of the detail bar: name, actual temperature, valve mean and set-point. */
    const detailWerttexte = (detail: HTMLElement): HTMLElement[] =>
        ['name', 'actual', 'mean']
            .map(part => detail.querySelector<HTMLElement>(`[data-heating-detail-${part}]`)!)
            .concat(detail.querySelector<HTMLElement>('[data-heating-setpoint]')!);

    it('stands the detail bar as an Erhöhte Fläche without a line; its ± without an edge in the accent', async () => {
        const container = await mount(fbzOg(), zoneValues());
        const detail = detailBar(container);

        expect(css(getComputedStyle(detail).backgroundColor)).toBe(css(quiet.raised.first.surface));
        expect(lineless(detail)).toBe(true);
        for (const direction of ['down', 'up'] as const) {
            expect(lineless(stepOf(container, direction)!)).toBe(true);
            expect(css(getComputedStyle(stepOf(container, direction)!).backgroundColor)).toBe(
                css(accentOnFirst.surface),
            );
        }
    });

    it('keeps the detail bar’s labels and values ≥ 4.5:1 on its surface, its open symbol in the level’s label', async () => {
        const container = await mount(fbzOg(), zoneValues(), { color: 'rgb(33, 33, 33)' });
        const detail = detailBar(container);
        const open = detail.querySelector<HTMLElement>('[data-heating-detail-open]')!;

        for (const label of detailLabels(detail)) {
            expect(css(getComputedStyle(label).color)).toBe(css(quiet.raised.first.label));
        }
        expect(css(getComputedStyle(open).color)).toBe(css(quiet.raised.first.label));
        for (const werttext of detailWerttexte(detail)) {
            expect(css(getComputedStyle(werttext).color)).toBe('rgb(33,33,33)');
        }
        for (const text of [...detailLabels(detail), ...detailWerttexte(detail), open]) {
            for (const surface of firstLevel()) {
                expect(contrastOrThrow(getComputedStyle(text).color, surface)).toBeGreaterThanOrEqual(4.5);
            }
        }
    });

    it('steps the theme text colour on the detail bar until it loses no contrast against the paper', async () => {
        const target = contrastOrThrow(theme.palette.text.primary, theme.palette.background.paper);
        const container = await mount(fbzOg(), zoneValues());

        for (const werttext of detailWerttexte(detailBar(container))) {
            expect(css(getComputedStyle(werttext).color)).toBe(css(werttextOn(theme, undefined, 'first')));
            for (const surface of firstLevel()) {
                expect(contrastOrThrow(getComputedStyle(werttext).color, surface)).toBeGreaterThanOrEqual(target);
            }
        }
    });

    it('stands the zone buttons, the detail bar and the tracks the same way in the Mini-Dialog', async () => {
        dialogBox = { width: 1500, height: 600 };
        const { container } = await mountWidget(fbzOg(), zoneValues(), {}, { width: 150, height: 100 });
        await press(container.querySelector<HTMLElement>('[data-widget-family-tile] button'));
        const mini = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
        const [selected, ...others] = zoneButtons(mini);

        expect(mini.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe('voll');
        expect(lookOf(selected).slice(0, 2)).toEqual([css(selectedSurface), css(accent.line)]);
        expect(others.map(lookOf)).toEqual(
            Array(2).fill([css(quiet.raised.first.surface), css(quiet.hairline), '1px', 'solid']),
        );
        expect(css(getComputedStyle(detailBar(mini)).backgroundColor)).toBe(css(quiet.raised.first.surface));
        expect(lineless(detailBar(mini))).toBe(true);
        const track = bar(mini, 1)!.querySelector<HTMLElement>('[data-heating-circuit-track]')!;
        expect([css(getComputedStyle(track).backgroundColor), lineless(track)]).toEqual([
            css(quiet.raised.first.surface),
            true,
        ]);
        expect(
            css(getComputedStyle(track.querySelector<HTMLElement>('[data-heating-circuit-fill]')!).backgroundColor),
        ).toBe(css(werttextOn(theme, undefined, 'first')));
        expect(
            getComputedStyle(bar(mini, 4)!.querySelector<HTMLElement>('[data-heating-circuit-track]')!).borderTopStyle,
        ).toBe('dashed');
    });

    it('fills ± on the detail bar with the accent surface laid over the bar and draws the Kartenkopf symbol in the accent line', async () => {
        const container = await mount(fbzOg(), zoneValues());
        const symbol = container.querySelector<HTMLElement>('[data-heating-region="head"] [data-heating-head-symbol]');

        expect(css(getComputedStyle(stepOf(container, 'up')!).backgroundColor)).toBe(css(accentOnFirst.surface));
        expect(css(accentOnFirst.surface)).not.toBe(css(accent.surface));
        expect(css(getComputedStyle(symbol!).color)).toBe(css(accent.line));
    });

    it('paints values in the vis-2 text colour, stepped on the detail bar against its surface', async () => {
        const red = 'rgb(213, 21, 21)';
        const container = await mount(fbzOg(), zoneValues(), { color: red });
        const value = bar(container, 1)!.querySelector('[data-heating-circuit-value]')!;
        const setpoint = container.querySelector('[data-heating-detail] [data-heating-setpoint]')!;

        // On the widget's paper the vis-2 colour itself; on the raised bar stepped until it holds 4.5:1.
        expect(css(getComputedStyle(value).color)).toBe('rgb(213,21,21)');
        expect(css(werttextOn(theme, red, 'first'))).not.toBe('rgb(213,21,21)');
        expect(css(getComputedStyle(setpoint).color)).toBe(css(werttextOn(theme, red, 'first')));
        for (const surface of firstLevel()) {
            expect(contrastOrThrow(getComputedStyle(setpoint).color, surface)).toBeGreaterThanOrEqual(4.5);
        }
    });

    describe('the triangle of a zone with a Meldung: a Störung fills it, a Hinweis tints it', () => {
        /** Bath unreachable (Störung), Office with a weak battery (Hinweis). */
        const melded = (extra: Record<string, unknown> = {}): Record<string, unknown> =>
            fbzOg({
                erreichbarkeit1: N.erreichbarkeit,
                erreichbarkeit1Zuordnung: { erreichbar: [true], unerreichbar: [false] },
                batterieSchwach2: P.batterieSchwach,
                batterieSchwach2Zuordnung: { schwach: [true], ok: [false] },
                ...extra,
            });
        const values = (): Record<string, unknown> =>
            zoneValues({ [N.erreichbarkeit]: false, [P.batterieSchwach]: true });
        const signColor = (container: HTMLElement, selector: string): string =>
            css(getComputedStyle(container.querySelector<HTMLElement>(selector)!).backgroundColor);

        it('on the zone buttons in Voll', async () => {
            const container = await mount(melded(), values());

            expect(signColor(container, '[data-heating-zone="1"] [data-heating-zone-sign]')).toBe(
                css(toneColors(theme, 'störung').surface),
            );
            // On the zone button, a first-level part: the Hinweis sign stepped against that level.
            expect(signColor(container, '[data-heating-zone="2"] [data-heating-zone-sign]')).toBe(
                css(toneColors(theme, 'hinweis', 'first').text),
            );
        });

        it('on the rows in Einfach', async () => {
            const container = await mount(melded({ ansicht: 'einfach' }), values());

            expect(signColor(container, '[data-heating-zone-row="1"] [data-heating-zone-row-sign]')).toBe(
                css(toneColors(theme, 'störung').surface),
            );
            expect(signColor(container, '[data-heating-zone-row="2"] [data-heating-zone-row-sign]')).toBe(
                css(toneColors(theme, 'hinweis').text),
            );
        });
    });
});

describe('HeatingFloorCollectionWidget: the Ventilzustand of a circuit (stage-3 spec)', () => {
    const theme = resolveCollectionTheme(Theme('light'), undefined, {});
    /** A colour as the browser writes it, without spaces. */
    const css = (color: string | null | undefined): string => (color ?? '').replace(/\s+/g, '');
    /** The `VALVE_STATE` data point of circuit (channel) `m` of „FBZ OG“. */
    const valveState = (m: number): string => `${PREFIX}${ANLAGE_FALMOT.id}.${m}.VALVE_STATE`;
    /** The Störungsmarke of circuit `m`; none without. */
    const signOf = (container: HTMLElement, m: number): HTMLElement | null =>
        bar(container, m)?.querySelector<HTMLElement>('[data-heating-circuit-sign]') ?? null;

    it('marks a circuit with VALVE_STATE 5 in the Meldungsfarbe, named „Kreis m gestört“', async () => {
        const container = await mount(fbzOg({ ventilZustand1: valveState(1) }), zoneValues({ [valveState(1)]: 5 }));

        const sign = signOf(container, 1);
        expect(sign?.getAttribute('aria-label')).toBe('heating_kreis_stoerung(1)');
        // On the track, a first-level part: a Störung fills it in its opaque surface colour.
        expect(css(getComputedStyle(sign!).backgroundColor)).toBe(css(toneColors(theme, 'störung').surface));
        expect(signOf(container, 2)).toBeNull();
        // The zone of the circuit carries the Störung on its button too.
        expect(buttonsOf(container)[0][3]).toBe(true);
    });

    it('names a circuit in adaption „Kreis m: Ventil-Adaption läuft“', async () => {
        const container = await mount(fbzOg({ ventilZustand8: valveState(8) }), zoneValues({ [valveState(8)]: 2 }));

        expect(signOf(container, 8)?.getAttribute('aria-label')).toBe('heating_kreis_adaption(8)');
    });

    it('marks nothing for VALVE_STATE 0 or 4, nor without the state key: the bars as before', async () => {
        const before = barsOf(await mount(fbzOg(), zoneValues()));
        for (const val of [0, 4]) {
            const container = await mount(
                fbzOg({ ventilZustand1: valveState(1) }),
                zoneValues({ [valveState(1)]: val }),
            );

            expect(signOf(container, 1)).toBeNull();
            expect(barsOf(container)).toEqual(before);
        }
        expect(signOf(await mount(fbzOg(), zoneValues({ [valveState(1)]: 5 })), 1)).toBeNull();
    });
});

describe('HeatingFloorCollectionWidget: the assignment the circuit list maintains', () => {
    /**
     * „FBZ OG“ as the panel builds it: the three zones, then the edits of the circuit list in turn —
     * the multi-pick of the twelve `LEVEL` data points (in natural id order, as the dialog hands them), the zone choices
     * (Bath 1–3, Office 8 and 12, Kitchen 5), a label on 12, then the removal of circuit 4.
     */
    const maintained = async (): Promise<Record<string, unknown>> => {
        const data: Record<string, unknown> = {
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
        };
        const picked = await pickedCircuitsAsync(
            socket as never,
            data,
            naturalIdOrder([1, 10, 11, 12, 2, 3, 4, 5, 6, 7, 8, 9].map(level)),
        );
        assignStateRowPatch(data, picked!.patch);
        for (const [m, zone] of [
            [1, 1],
            [2, 1],
            [3, 1],
            [5, 3],
            [8, 2],
            [12, 2],
        ]) {
            assignStateRowPatch(data, circuitZonePatch(m, zone));
        }
        assignStateRowPatch(data, { ventil12Bezeichnung: 'Hall' });
        assignStateRowPatch(data, numberedListPatch(CIRCUIT_LIST, data, { kind: 'remove', entry: 4 }));
        return data;
    };

    it('shows the circuits in their new order, with label and zone moved along', async () => {
        const container = await mount(await maintained(), zoneValues());

        expect(barsOf(container)).toEqual([
            ['31 %', 'heating_kreis(1)', 'open'],
            ['0 %', 'heating_kreis(2)', 'closed'],
            ['0 %', 'heating_kreis(3)', 'closed'],
            ['39 %', 'heating_kreis(4)', 'open'],
            ['–', 'heating_kreis(5)', 'unassigned'],
            ['–', 'heating_kreis(6)', 'unassigned'],
            ['24 %', 'heating_kreis(7)', 'open'],
            ['–', 'heating_kreis(8)', 'unassigned'],
            ['–', 'heating_kreis(9)', 'unassigned'],
            ['–', 'heating_kreis(10)', 'unassigned'],
            ['24 %', 'Hall', 'open'],
        ]);
    });

    it('highlights the non-adjacent circuits of a zone after the edits', async () => {
        const container = await mount(await maintained(), zoneValues());

        await press(zoneButtons(container)[1]);

        expect(highlighted(container)).toEqual([7, 11]);
        expect(detailOf(container).circuits).toBe('heating_kreise_zwei(7|11)');
        expect(headOf(container).second).toBe('heating_heizkreise(11) · heating_belegt(6)');
    });
});

describe('HeatingFloorCollectionWidget: the size stages (ADR-0122 Nachtrag 2026-11-28)', () => {
    /** The stage drawn. */
    const stageOf = (container: HTMLElement): string | null =>
        container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? null;

    /** The Einfach rows: name, mean. */
    const rowsOf = (container: HTMLElement): [string, string][] =>
        [...container.querySelectorAll<HTMLElement>('[data-heating-zone-row]')].map(row => [
            row.querySelector('[data-heating-zone-row-name]')?.textContent ?? '',
            row.querySelector('[data-heating-zone-row-value]')?.textContent ?? '',
        ]);

    it('draws Voll in a box that holds it: Kartenkopf with its symbol, bars, zone buttons and detail bar', async () => {
        const container = await mount(fbzOg(), zoneValues());

        expect(stageOf(container)).toBe('voll');
        expect(circuitsOf(container)).toHaveLength(12);
        expect(zoneButtons(container)).toHaveLength(3);
        expect(container.querySelector('[data-heating-detail]')).not.toBeNull();
        expect(container.querySelector('[data-heating-region="head"] [data-heating-head-symbol]')).not.toBeNull();
    });

    it('falls to Einfach just below Voll’s least width: one row per zone with its valve mean', async () => {
        // Voll needs 12 × 17 × 0.6 × 11 + 11 × 7.33 = 1427.07 px with the stand-in's labels.
        const { container } = await mountWidget(fbzOg(), zoneValues(), {}, { width: 1428, height: 436 });
        expect(stageOf(container)).toBe('voll');

        await act(() => Promise.resolve());
        const narrower = await mountWidget(fbzOg(), zoneValues(), {}, { width: 1427, height: 436 });
        expect(stageOf(narrower.container)).toBe('einfach');

        expect(circuitsOf(narrower.container)).toEqual([]);
        expect(zoneButtons(narrower.container)).toEqual([]);
        // Bath: circuits 1–3 at 31, 0, 0 → 10 %; Office: 8 and 12 at 23.5 → 24 %; Kitchen: 5 at 39 %.
        expect(rowsOf(narrower.container)).toEqual([
            ['Bath', '10 %'],
            ['Office', '24 %'],
            ['Kitchen', '39 %'],
        ]);
    });

    it('keeps the Kartenkopf row (name and chips, no symbol) standing above the scrolling rows', async () => {
        const many = fbzOg({
            eintragAnzahl: 8,
            ...Object.fromEntries(
                Array.from({ length: 5 }, (_, i) => [
                    [`bezeichnung${i + 4}`, `Room ${i + 4}`],
                    [`soll${i + 4}`, S.soll],
                ]).flat(),
            ),
        });
        const { container } = await mountWidget(many, zoneValues(), {}, { width: 400, height: 160 });
        const head = container.querySelector<HTMLElement>('[data-heating-region="head"]')!;
        const rows = container.querySelector<HTMLElement>('[data-heating-region="rows"]')!;

        expect(stageOf(container)).toBe('einfach');
        expect(rowsOf(container)).toHaveLength(8);
        expect(getComputedStyle(rows).overflowY).toBe('auto');
        expect(rows.contains(head)).toBe(false);
        expect(headOf(container)).toMatchObject({
            name: 'heating_floor_collection_widget',
            chips: [['heating_kreise_geoeffnet(4|6)', 'neutral']],
        });
        expect(head.querySelector('[data-heating-head-symbol]')).toBeNull();
    });

    it('takes Einfach in a Voll box when `ansicht: einfach` asks for it', async () => {
        const container = await mount(fbzOg({ ansicht: 'einfach' }), zoneValues());

        expect(stageOf(container)).toBe('einfach');
        expect(rowsOf(container)).toHaveLength(3);
    });

    it('keeps each row’s raised controls inside the row: every row is a stacking context of its own', async () => {
        const container = await mount(fbzOg({ ansicht: 'einfach' }), zoneValues());

        expect(
            [...container.querySelectorAll<HTMLElement>('[data-heating-zone-row]')].map(
                e => getComputedStyle(e).isolation,
            ),
        ).toEqual(['isolate', 'isolate', 'isolate']);
    });

    it('draws the tile below Einfach: „k von b“ and „Heizkreise geöffnet“, the triangle for a Meldung', async () => {
        const data = fbzOg({
            batterieSchwach2: P.batterieSchwach,
            batterieSchwach2Zuordnung: { schwach: [true], ok: [false] },
        });
        // Below Einfach's width for the Kartenkopf row with both chips (the stand-in's keys are long),
        // wide enough for the stand-in's count `heating_k_von_n(4|6)` with its footer line.
        const { container } = await mountWidget(
            data,
            zoneValues({ [P.batterieSchwach]: true }),
            {},
            { width: 400, height: 100 },
        );
        const tile = container.querySelector<HTMLElement>('[data-widget-family-tile]')!;

        expect(stageOf(container)).toBe('mini');
        expect(tile.querySelector('[data-heating-tile-count]')?.textContent).toBe('heating_k_von_n(4|6)');
        expect(tile.querySelector('[data-heating-hint]')?.textContent).toBe('heating_heizkreise_geoeffnet');
        expect(tile.querySelector('[data-heating-status="triangle"]')).not.toBeNull();
    });

    it("takes its section's whole width in the grid", () => {
        const info = HeatingFloorCollectionWidget.getWidgetInfo();

        // Voll needs 714 px for twelve circuits, more than one section column (320–500 px) gives.
        expect(info.visDefaultGrid).toEqual({ columns: 'full' });
    });

    it('draws its parts at the plan’s Maßstab: ± of 88 px at 2.0 in a very large box', async () => {
        const { container } = await mountWidget(fbzOg(), zoneValues(), {}, { width: 3200, height: 1000 });

        expect(getComputedStyle(stepOf(container, 'up')!).width).toBe('88px');
    });
});

describe('HeatingFloorCollectionWidget: a zone opens in the entry dialog (ADR-0122 Nr. 10, Nachtrag 2026-11-28)', () => {
    /** A dialog box in which the Raumthermostat-Inhalt and the type's own Voll (stand-in labels) both draw. */
    const DIALOG_BOX = { width: 1500, height: 600 };

    /** The open dialogs (portalled into the document body), lowest first. */
    const dialogs = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')];

    /** The detail bar's open symbol, in a container or a dialog. */
    const openSymbolIn = (root: ParentNode): HTMLButtonElement | null =>
        root.querySelector<HTMLButtonElement>('[data-heating-detail] [data-heating-detail-open]');

    /** Presses Escape in a dialog and lets its exit transition run out. */
    const escapeIn = async (dialog: HTMLElement): Promise<void> => {
        await act(() => {
            dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            return Promise.resolve();
        });
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 400)));
    };

    it("opens the selected zone's Raumthermostat from the detail bar's open symbol", async () => {
        dialogBox = DIALOG_BOX;
        const container = await mount(fbzOg(), zoneValues());
        await press(zoneButtons(container)[1]);
        const open = openSymbolIn(container)!;

        expect(open.getAttribute('aria-label')).toBe('heating_eintrag_oeffnen(Office)');
        expect(open.getAttribute('aria-haspopup')).toBe('dialog');
        await press(open);

        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0].getAttribute('aria-label')).toBe('Office');
        expect(dialogs()[0].querySelector('[data-heating-setpoint]')?.textContent).toBe('19.0 °C');
        expect(socket.setState).not.toHaveBeenCalled();
    });

    it("writes the zone's set-point on ± in the dialog, never a valve", async () => {
        dialogBox = DIALOG_BOX;
        const container = await mount(fbzOg(), zoneValues());
        await press(zoneButtons(container)[1]);
        await press(openSymbolIn(container));

        await press(dialogs()[0].querySelector<HTMLElement>('[data-heating-step="up"]'));
        await debounced();

        expect(writes()).toEqual([[P.soll, 19.5]]);
    });

    it('closes on Escape and returns the focus to the open symbol', async () => {
        dialogBox = DIALOG_BOX;
        const container = await mount(fbzOg(), zoneValues());
        const open = openSymbolIn(container)!;
        await press(open);
        expect(open.getAttribute('aria-expanded')).toBe('true');

        await escapeIn(dialogs()[0]);

        expect(dialogs()).toHaveLength(0);
        expect(document.activeElement).toBe(open);
    });

    it('opens the zone of an Einfach row on a tap: a native button named by the zone', async () => {
        dialogBox = DIALOG_BOX;
        const { container } = await mountWidget(fbzOg({ ansicht: 'einfach' }), zoneValues());
        const surface = container.querySelector<HTMLButtonElement>(
            '[data-heating-zone-row="3"] [data-heating-entry-open]',
        )!;

        expect(surface.tagName).toBe('BUTTON');
        expect(surface.getAttribute('aria-label')).toBe('Kitchen');
        await press(surface);

        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0].getAttribute('aria-label')).toBe('Kitchen');
        expect(dialogs()[0].querySelector('[data-heating-setpoint]')?.textContent).toBe('22.5 °C');
    });

    it('names the dialog of a zone without a Bezeichnung as its card and list do: „Heizzone n“', async () => {
        dialogBox = DIALOG_BOX;
        const { container } = await mountWidget(fbzOg({ ansicht: 'einfach', bezeichnung3: '' }), zoneValues());
        const surface = container.querySelector<HTMLButtonElement>(
            '[data-heating-zone-row="3"] [data-heating-entry-open]',
        )!;

        expect(surface.getAttribute('aria-label')).toBe('heating_heizzone(3)');
        await press(surface);

        expect(dialogs()[0].getAttribute('aria-label')).toBe('heating_heizzone(3)');
    });

    it("stacks the entry dialog over the type's own Mini-Dialog; Escape returns to the open symbol in it", async () => {
        dialogBox = DIALOG_BOX;
        const { container } = await mountWidget(fbzOg(), zoneValues(), {}, { width: 150, height: 100 });
        await press(container.querySelector<HTMLElement>('[data-widget-family-tile] button'));

        expect(dialogs()).toHaveLength(1);
        const [own] = dialogs();
        expect(own.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe('voll');
        const open = openSymbolIn(own)!;
        await press(open);

        expect(dialogs()).toHaveLength(2);
        expect(dialogs()[1].getAttribute('aria-label')).toBe('Bath');

        await escapeIn(dialogs()[1]);

        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0]).toBe(own);
        expect(document.activeElement).toBe(open);
    });
});

describe('HeatingFloorCollectionWidget: keyboard focus', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    /** The outline style of a control with the keyboard focus on it. */
    const ringOf = (control: HTMLElement): string | undefined => {
        act(() => control.focus());
        return ruleValue(control, 'outline-style');
    };

    it.each([false, true])('shows on a zone button (prefers-reduced-motion: %s)', async reduce => {
        mockReducedMotion(reduce);
        const container = await mount(fbzOg(), zoneValues());

        expect(zoneButtons(container).map(ringOf)).toEqual(['solid', 'solid', 'solid']);
    });

    it('shows on the detail bar’s open symbol without the ripple under prefers-reduced-motion', async () => {
        mockReducedMotion(true);
        const container = await mount(fbzOg(), zoneValues());

        expect(ringOf(container.querySelector<HTMLElement>('[data-heating-detail-open]')!)).toBe('solid');
    });
});
