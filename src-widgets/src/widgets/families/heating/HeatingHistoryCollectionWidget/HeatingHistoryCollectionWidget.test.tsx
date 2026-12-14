/**
 * The Verlauf at the widget seam: an instance of its class rendered from raw data with a fake
 * socket, as vis-2 renders it (Naht 2 of the AI integration).
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/HeatingHistoryCollectionWidget.test
 * @remarks
 * The frame publishes the injected Content-Box (the scene's test seam). The fake socket answers the
 * objects of the heating test devices — a data point records where its `common.custom` names a
 * history instance — and the history fetch over fixed records (`testing/historyRecords`). The
 * chart runs in echarts itself (SVG); its option is read from the instance. Pinned here: the type's
 * own notice without its main Bedeutung `ist`, its Kartenkopf, the fetch per series with its
 * instance, window and step, the series without an Aufzeichnung, the notice without one for Ist, the
 * timeout, the valve mean of two valves, the live end, the legend and that nothing is written.
 */
import { act, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getInstanceByDom } from 'echarts/core';

import { Theme } from '@iobroker/gui-components';

import { InjectedContentBoxContext, type ContentBox } from '@/core/widget/useContentBox';
import { installInertResizeObserver } from '@/testing/collectionScene';
import { heatingTestDevices, NEUTRAL_DEVICE } from '@/testing/heatingTestDevices';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { historyOver, type HistoryOver, type RecordedValue } from '@/testing/historyRecords';
import { createTestRoot } from '@/testing/testRoots';
import HeatingHistoryCollectionWidget from './HeatingHistoryCollectionWidget';

import type { EChartsOption } from 'echarts';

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

installInertResizeObserver();

/** A Content-Box that holds the Voll design size. */
const BOX: ContentBox = { width: 780, height: 380 };

/** Where the test devices live in these tests. */
const PREFIX = 'hz.';

const IST = `${PREFIX}${NEUTRAL_DEVICE.binding.ist}`;
const SOLL = `${PREFIX}${NEUTRAL_DEVICE.binding.soll}`;
const VENTIL_1 = `${PREFIX}${NEUTRAL_DEVICE.binding.ventil}`;
const VENTIL_2 = `${PREFIX}neutral-pair.thermostat.valve`;

/** 29 Nov 2026, local time. */
const at = (h: number, min = 0, day = 29): number => new Date(2026, 10, day, h, min).getTime();

/** The time the tests run at: 10:02 local. */
const NOW = at(10, 2);

/** The objects behind the socket and its history; set per test. */
const env: { objects: Record<string, ioBroker.Object>; history: HistoryOver } = {
    objects: {},
    history: historyOver({}),
};

/** The object read of the fake socket: the objects of {@link env}. */
const readObject = (id: string): Promise<unknown> => Promise.resolve(env.objects[id] ?? null);

/** The fake socket: objects and history from {@link env}; every write is recorded. */
const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: vi.fn(readObject),
    getHistory: (id: string, options: ioBroker.GetHistoryOptions): Promise<RecordedValue[]> =>
        env.history.getHistory(id, options),
    setState: vi.fn((): Promise<void> => Promise.resolve()),
    setObject: vi.fn((): Promise<void> => Promise.resolve()),
};

type WidgetInstance = {
    state: unknown;
    renderWidgetBody: (props: unknown) => ReactElement;
};

const unmounts: (() => void)[] = [];

afterEach(() => {
    unmounts.splice(0).forEach(unmount => unmount());
    socket.setState.mockClear();
    socket.setObject.mockClear();
    socket.getObject.mockImplementation(readObject);
    env.objects = {};
    env.history = historyOver({});
});

/** A mounted Verlauf: its container, and a new report of state values rendered into it. */
interface MountedWidget {
    container: HTMLElement;
    report: (values: Record<string, unknown>) => Promise<void>;
}

/**
 * Mounts the Verlauf the way vis-2 renders it, inside a frame that publishes {@link BOX}.
 *
 * @param data - The stored data (`rxData` and `props.widget.data`).
 * @param values - The subscribed state values (`<id>.val/.ack/.ts/.lc/.q`).
 * @returns The container and a way to render new state values, as the host does on a report.
 */
async function mountWidget(
    data: Record<string, unknown>,
    values: Record<string, unknown> = {},
): Promise<MountedWidget> {
    const instance = new (HeatingHistoryCollectionWidget as unknown as new (props: unknown) => WidgetInstance)({
        context: { socket, themeType: 'light', lang: 'en', theme: Theme('light') },
    });
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    const render = async (current: Record<string, unknown>): Promise<void> => {
        instance.state = { rxData: data, rxStyle: {}, values: current, editMode: false };
        await act(() => {
            root.render(
                <InjectedContentBoxContext.Provider value={BOX}>
                    {instance.renderWidgetBody({
                        id: 'preview-heating-history',
                        widget: { data, style: {} },
                        style: {},
                        refService: { current: null },
                    })}
                </InjectedContentBoxContext.Provider>,
            );
            return Promise.resolve();
        });
        // Macrotasks: the object reads and the history fetches resolve.
        for (let i = 0; i < 3; i++) {
            await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
        }
    };
    await render(values);
    unmounts.push(() => {
        act(() => root.unmount());
        container.remove();
    });
    return { container, report: render };
}

/** Mounts the Verlauf and returns its container. */
const mount = async (data: Record<string, unknown>, values?: Record<string, unknown>): Promise<HTMLElement> =>
    (await mountWidget(data, values)).container;

/** The Kartenkopf's name and second line. */
const headOf = (container: HTMLElement): { name: string; second: string } => {
    const head = container.querySelector('[data-heating-region="head"]');
    return {
        name: head?.querySelector('[data-heating-head-name]')?.textContent ?? '',
        second: head?.querySelector('[data-heating-head-second]')?.textContent ?? '',
    };
};

/** The legend's entries, in order. */
const legendOf = (container: HTMLElement): string[] =>
    [...container.querySelectorAll('[data-heating-history-legend]')].map(entry => entry.textContent ?? '');

/** The chart's option as echarts holds it; none without a chart. */
const optionOf = (container: HTMLElement): EChartsOption | undefined => {
    const el = container.querySelector('[data-heating-region="chart"] div');
    const chart = el ? getInstanceByDom(el as HTMLElement) : undefined;
    return chart?.getOption() as EChartsOption | undefined;
};

/** The data of one series of the chart. */
const seriesData = (container: HTMLElement, id: string): unknown[] | undefined =>
    (optionOf(container)?.series as { id?: string; data?: unknown[] }[] | undefined)?.find(s => s.id === id)?.data;

/** The objects of the test devices, `recorded` ids with `common.custom` of the given instance. */
function objectsWith(recorded: Record<string, string>): Record<string, ioBroker.Object> {
    const objects = heatingTestDevices(PREFIX).objects;
    objects[VENTIL_2] ??= { ...structuredClone(objects[VENTIL_1]), _id: VENTIL_2 } as ioBroker.Object;
    for (const [id, instance] of Object.entries(recorded)) {
        objects[id] = {
            ...objects[id],
            common: { ...objects[id].common, custom: { [instance]: { enabled: true } } },
        } as unknown as ioBroker.Object;
    }
    return objects;
}

/** A reported state value in the host's values map. */
const reported = (id: string, val: number, ts: number): Record<string, unknown> => ({
    [`${id}.val`]: val,
    [`${id}.ack`]: true,
    [`${id}.ts`]: ts,
    [`${id}.lc`]: ts,
    [`${id}.q`]: 0,
});

/** The quality of a placeholder value a device has not yet reported (0x20). */
const NOT_YET_REPORTED = 0x20;

/** A placeholder value in the host's values map: not yet reported (`q` 0x20). */
const placeholder = (id: string, val: number): Record<string, unknown> => ({
    ...reported(id, val, NOW),
    [`${id}.q`]: NOT_YET_REPORTED,
});

const ZONE = { ist: IST, soll: SOLL, ventilAnzahl: 2, ventil1: VENTIL_1, ventil2: VENTIL_2 };

describe('HeatingHistoryCollectionWidget: without its main Bedeutung', () => {
    it.each([
        ['no data', {}],
        ['an empty ist', { ist: '' }],
        ['vis-2’s nothing selected', { ist: 'nothing_selected' }],
    ])('shows its own notice with %s, never the frame’s OID hint', async (_case, data) => {
        const html = (await mount(data)).innerHTML;

        expect(html).toContain('heating_notice_bind_actual');
        expect(html).not.toContain('collection_base_select_oid');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(html).not.toContain('data-heating-region="head"');
    });

    it('writes nothing while it shows the notice', async () => {
        await mount({});

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

// The family rule (ADR-0123 Nr. 5, Nachtrag 2026-11-30): an actual value whose data point is no
// number shows the actual value's own sentence.
describe('HeatingHistoryCollectionWidget: with an actual value that is no number', () => {
    it('says the actual value must be a number for a stored text data point', async () => {
        const html = (
            await mount({
                ist: 'hz.zone.1.ACTUAL_TEMPERATURE',
                istObject: { _id: 'hz.zone.1.ACTUAL_TEMPERATURE', type: 'string' },
            })
        ).innerHTML;

        expect(html).toContain('heating_notice_actual_not_number');
        expect(html).not.toContain('heating_notice_bind_actual');
        expect(html).not.toContain('collection_base_invalid_type');
        expect(html).not.toContain('data-heating-region="head"');
    });
});

describe('HeatingHistoryCollectionWidget: Kartenkopf', () => {
    it('names the type without a Bezeichnung', async () => {
        const container = await mount({ ist: 'hz.zone.1.ACTUAL_TEMPERATURE' });

        expect(headOf(container)).toEqual({ name: 'heating_history_collection_widget', second: '' });
        expect(container.innerHTML).not.toContain('heating_notice_bind_actual');
    });

    it('names its Bezeichnung with the Unterzeile as second line', async () => {
        const container = await mount({
            ist: 'hz.zone.1.ACTUAL_TEMPERATURE',
            bezeichnung: 'Bath',
            unterzeile: 'Bathroom',
        });

        expect(headOf(container)).toEqual({ name: 'Bath', second: 'Bathroom' });
    });

    it('says the reported Ist in the second line, after the Unterzeile', async () => {
        env.objects = objectsWith({});
        const container = await mount({ ist: IST, unterzeile: 'Bathroom' }, reported(IST, 21.6, at(10)));

        expect(headOf(container).second).toBe('Bathroom · heating_verlauf_ist_jetzt(21.6 °C)');
    });

    it('offers Heute and 7 Tage, Heute first chosen', async () => {
        env.objects = objectsWith({});
        const container = await mount({ ist: IST });
        const parts = [...container.querySelectorAll('[data-heating-segment] [data-heating-pill]')];

        expect(parts.map(part => [part.getAttribute('data-heating-pill'), part.getAttribute('aria-pressed')])).toEqual([
            ['heute', 'true'],
            ['woche', 'false'],
        ]);
    });
});

describe('HeatingHistoryCollectionWidget: the example of its KI-Leitfaden, as the assistant writes it', () => {
    beforeEach(() => {
        vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    /** The guide's example with the neutral device's ids: no objects, no mappings. */
    const example = (): Record<string, unknown> =>
        aiGuideExampleOf(
            'heating_history_collection_widget_ai_guide',
            key => ({ ist: IST, soll: SOLL, ventil1: VENTIL_1 })[key],
        );

    it('fetches Ist, Soll and the valve at the instance each object names and draws them, writing nothing', async () => {
        env.objects = objectsWith({ [IST]: 'history.0', [SOLL]: 'history.0', [VENTIL_1]: 'history.0' });
        env.history = historyOver({
            [IST]: [{ ts: at(9), val: 20.5 }],
            [SOLL]: [{ ts: at(8), val: 21 }],
            [VENTIL_1]: [{ ts: at(9), val: 40 }],
        });
        const container = await mount(example(), reported(IST, 20.6, at(10)));

        expect(headOf(container)).toEqual({ name: 'Bath', second: 'heating_verlauf_ist_jetzt(20.6 °C)' });
        expect([...new Set(env.history.calls.map(({ id }) => id))].sort()).toEqual([IST, SOLL, VENTIL_1].sort());
        expect(legendOf(container)).toHaveLength(3);
        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});

describe('HeatingHistoryCollectionWidget: the Aufzeichnung', () => {
    beforeEach(() => {
        vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('fetches each series raw with its quality at the instance its object names, Heute from midnight', async () => {
        env.objects = objectsWith({
            [IST]: 'history.0',
            [SOLL]: 'sql.0',
            [VENTIL_1]: 'history.0',
            [VENTIL_2]: 'influxdb.0',
        });
        await mount(ZONE);

        const asked = Object.fromEntries(
            env.history.calls.map(({ id, options }) => [
                id,
                { instance: options.instance, aggregate: options.aggregate, q: options.q, start: options.start },
            ]),
        );
        expect(asked).toEqual({
            [IST]: { instance: 'history.0', aggregate: 'none', q: true, start: at(0) },
            [SOLL]: { instance: 'sql.0', aggregate: 'onchange', q: true, start: at(0) },
            [VENTIL_1]: { instance: 'history.0', aggregate: 'none', q: true, start: at(0) },
            [VENTIL_2]: { instance: 'influxdb.0', aggregate: 'none', q: true, start: at(0) },
        });
        expect(env.history.calls.every(({ options }) => (options.end ?? 0) >= NOW)).toBe(true);
    });

    it('fetches 7 Tage from six days before today on the segment and means Ist per hour', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({
            [IST]: [
                { ts: at(6, 10, 25), val: 19 },
                { ts: at(6, 40, 25), val: 20 },
            ],
        });
        const container = await mount({ ist: IST });
        env.history.calls.length = 0;

        await act(() => {
            (container.querySelector('[data-heating-pill="woche"]') as HTMLElement).click();
            return Promise.resolve();
        });
        for (let i = 0; i < 3; i++) {
            await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
        }

        expect(env.history.calls.map(({ id, options }) => [id, options.start])).toEqual([[IST, at(0, 0, 23)]]);
        expect(seriesData(container, 'ist')).toEqual([[at(6, 30, 25), 19.5]]);
        expect(container.querySelector('[data-heating-pill="woche"]')?.getAttribute('aria-pressed')).toBe('true');
    });

    it('drops a series without an Aufzeichnung and says so in the legend', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({ [IST]: [{ ts: at(9, 1), val: 20.5 }] });
        const container = await mount({ ist: IST, soll: SOLL, ventilAnzahl: 1, ventil1: VENTIL_1 });

        expect(env.history.calls.map(({ id }) => id)).toEqual([IST]);
        expect(seriesData(container, 'soll')).toBeUndefined();
        expect(seriesData(container, 'ventil')).toBeUndefined();
        expect(legendOf(container)).toEqual([
            'heating_verlauf_legende_ist20.5 °C',
            'heating_verlauf_keine_aufzeichnung(heating_verlauf_legende_soll)',
            'heating_verlauf_keine_aufzeichnung(heating_verlauf_legende_ventil)',
        ]);
    });

    it('shows its notice instead of the chart without an Aufzeichnung for Ist', async () => {
        env.objects = objectsWith({ [SOLL]: 'history.0' });
        const container = await mount({ ist: IST, soll: SOLL });

        expect(container.innerHTML).toContain('heating_verlauf_ist_aufzeichnung');
        expect(container.querySelector('[data-heating-region="chart"]')).toBeNull();
        expect(headOf(container).name).toBe('heating_history_collection_widget');
    });

    it('says the Verlauf is not reachable once a fetch times out', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({}, [IST]);
        const container = await mount({ ist: IST });
        expect(container.innerHTML).not.toContain('heating_verlauf_nicht_erreichbar');

        await act(() => vi.advanceTimersByTimeAsync(12_000));

        expect(container.innerHTML).toContain('heating_verlauf_nicht_erreichbar');
        expect(container.querySelector('[data-heating-region="chart"]')).toBeNull();
    });

    it('says the Verlauf is not reachable once the read of its instance hangs past the timeout', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({ [IST]: [{ ts: at(9, 1), val: 20.5 }] });
        socket.getObject.mockImplementation(id => (id === IST ? new Promise(() => undefined) : readObject(id)));
        const container = await mount({ ist: IST });
        expect(container.innerHTML).not.toContain('heating_verlauf_nicht_erreichbar');

        await act(() => vi.advanceTimersByTimeAsync(12_000));

        expect(container.innerHTML).toContain('heating_verlauf_nicht_erreichbar');
        expect(container.querySelector('[data-heating-region="chart"]')).toBeNull();
    });

    it('draws the mean of two valves per step', async () => {
        env.objects = objectsWith({ [IST]: 'history.0', [VENTIL_1]: 'history.0', [VENTIL_2]: 'history.0' });
        env.history = historyOver({
            [IST]: [{ ts: at(6, 1), val: 20 }],
            [VENTIL_1]: [
                { ts: at(6, 1), val: 20 },
                { ts: at(7, 1), val: 50 },
            ],
            [VENTIL_2]: [{ ts: at(6, 3), val: 60 }],
        });
        const container = await mount({ ist: IST, ventilAnzahl: 2, ventil1: VENTIL_1, ventil2: VENTIL_2 });

        expect(seriesData(container, 'ventil')).toEqual([
            [at(6, 2) + 30_000, 40],
            [at(7, 2) + 30_000, 50],
        ]);
    });

    it('extends Ist with a new report without a new fetch', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({ [IST]: [{ ts: at(9, 31), val: 20.8 }] });
        const { container, report } = await mountWidget({ ist: IST }, reported(IST, 21, at(9, 40)));
        const fetches = env.history.calls.length;

        await report(reported(IST, 21.4, at(10, 1)));

        const data = seriesData(container, 'ist') as [number, number][];
        expect(data[0]).toEqual([at(9, 32) + 30_000, 20.8]);
        expect(data.at(-2)).toEqual([at(10, 1), 21.4]);
        expect(data.at(-1)?.[1]).toBe(21.4);
        expect(env.history.calls).toHaveLength(fetches);
        expect(legendOf(container)[0]).toBe('heating_verlauf_legende_ist21.4 °C');
    });

    it('draws Soll as a dashed step from its value before the window', async () => {
        env.objects = objectsWith({ [IST]: 'history.0', [SOLL]: 'history.0' });
        env.history = historyOver({
            [IST]: [{ ts: at(6, 1), val: 20 }],
            [SOLL]: [
                { ts: at(22, 0, 28), val: 17 },
                { ts: at(6), val: 21 },
            ],
        });
        const container = await mount({ ist: IST, soll: SOLL });
        const soll = (
            optionOf(container)?.series as { id?: string; step?: string; lineStyle?: { type?: string } }[]
        ).find(s => s.id === 'soll');

        expect(seriesData(container, 'soll')).toEqual([
            [at(0), 17],
            [at(6), 21],
        ]);
        expect(soll).toMatchObject({ step: 'end', lineStyle: { type: 'dashed' } });
    });

    it('leaves the placeholder of a not yet reported value out of the recording and the live end', async () => {
        env.objects = objectsWith({ [IST]: 'history.0', [SOLL]: 'history.0' });
        env.history = historyOver({
            [IST]: [
                { ts: at(9, 1), val: 20.5 },
                { ts: at(9, 58), val: 0, q: NOT_YET_REPORTED },
            ],
            [SOLL]: [
                { ts: at(6), val: 21 },
                { ts: at(9, 58), val: 4.5, q: NOT_YET_REPORTED },
            ],
        });
        const container = await mount({ ist: IST, soll: SOLL }, { ...placeholder(IST, 0), ...placeholder(SOLL, 4.5) });

        expect(seriesData(container, 'ist')).toEqual([[at(9, 2) + 30_000, 20.5]]);
        expect(seriesData(container, 'soll')).toEqual([[at(6), 21]]);
        expect(legendOf(container)).toEqual([
            'heating_verlauf_legende_ist20.5 °C',
            'heating_verlauf_legende_soll21.0 °C',
        ]);
        expect((optionOf(container)?.yAxis as { min?: number; max?: number }[])[0]).toMatchObject({ min: 20, max: 21 });
    });

    it('shows „–“ in the legend while the recording holds only placeholders', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({ [IST]: [{ ts: at(9, 58), val: 0, q: NOT_YET_REPORTED }] });
        const container = await mount({ ist: IST }, placeholder(IST, 0));

        expect(legendOf(container)).toEqual(['heating_verlauf_legende_ist–']);
    });

    it('draws no valve axis without a valve', async () => {
        env.objects = objectsWith({ [IST]: 'history.0' });
        env.history = historyOver({ [IST]: [{ ts: at(9, 1), val: 20.5 }] });
        const container = await mount({ ist: IST, ventilAnzahl: 0 });

        expect(optionOf(container)?.yAxis).toHaveLength(1);
    });

    describe('with a laid-out chart (600 × 300 px)', () => {
        /** The chart's laid-out geometry: where a time lies, the grid and each valve bar's width. */
        interface Geometry {
            x: (time: number) => number;
            grid: { x: number; width: number };
            barWidths: number[];
        }

        const geometryOf = (container: HTMLElement): Geometry => {
            const el = container.querySelector('[data-heating-region="chart"] div') as HTMLElement;
            const chart = getInstanceByDom(el) as unknown as {
                convertToPixel: (finder: object, value: number) => number;
                getModel: () => {
                    getComponent: (type: string) => {
                        coordinateSystem: { getRect: () => { x: number; width: number } };
                    };
                    getSeriesByIndex: (i: number) => {
                        id: string;
                        getData: () => {
                            count: () => number;
                            getItemGraphicEl: (i: number) => { getBoundingRect: () => { width: number } } | undefined;
                        };
                    };
                    getSeriesCount: () => number;
                };
            };
            const model = chart.getModel();
            const valve = Array.from({ length: model.getSeriesCount() }, (_, i) => model.getSeriesByIndex(i)).find(
                series => series.id === 'ventil',
            );
            const data = valve?.getData();
            return {
                x: time => chart.convertToPixel({ xAxisIndex: 0 }, time),
                grid: model.getComponent('grid').coordinateSystem.getRect(),
                barWidths: Array.from({ length: data?.count() ?? 0 }, (_, i) =>
                    Math.round(data?.getItemGraphicEl(i)?.getBoundingRect().width ?? 0),
                ),
            };
        };

        beforeEach(() => {
            vi.setSystemTime(at(0, 4, 30));
            vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
            vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(300);
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it.each([
            ['one valve value', [{ ts: at(0, 1, 30), val: 40 }]],
            [
                'two valve values',
                [
                    { ts: at(0, 1, 30), val: 40 },
                    { ts: at(0, 3, 30), val: 60 },
                ],
            ],
            ['no valve', undefined],
        ])('keeps Heute at 0–24 h with %s, each bar as wide as its step', async (_case, valve) => {
            env.objects = objectsWith({ [IST]: 'history.0', [VENTIL_1]: 'history.0' });
            env.history = historyOver({
                [IST]: [{ ts: at(0, 1, 30), val: 20 }],
                ...(valve ? { [VENTIL_1]: valve } : {}),
            });
            const container = await mount({ ist: IST, ...(valve ? { ventilAnzahl: 1, ventil1: VENTIL_1 } : {}) });
            const { x, grid, barWidths } = geometryOf(container);

            expect(x(at(0, 0, 30))).toBeCloseTo(grid.x, 0);
            expect(x(at(0, 0, 31))).toBeCloseTo(grid.x + grid.width, 0); // 31 Nov = 1 Dec, the next midnight
            const step = x(at(0, 5, 30)) - x(at(0, 0, 30));
            for (const width of barWidths) {
                expect(width).toBeGreaterThanOrEqual(Math.floor(step * 0.6));
                expect(width).toBeLessThanOrEqual(Math.ceil(step));
            }
            expect(barWidths).toHaveLength(valve ? 1 : 0);
        });

        it('keeps 7 Tage at its full window with one valve value, the bar an hour wide', async () => {
            env.objects = objectsWith({ [IST]: 'history.0', [VENTIL_1]: 'history.0' });
            env.history = historyOver({
                [IST]: [{ ts: at(0, 1, 30), val: 20 }],
                [VENTIL_1]: [{ ts: at(0, 1, 30), val: 40 }],
            });
            const container = await mount({ ist: IST, ventilAnzahl: 1, ventil1: VENTIL_1 });
            await act(() => {
                (container.querySelector('[data-heating-pill="woche"]') as HTMLElement).click();
                return Promise.resolve();
            });
            for (let i = 0; i < 3; i++) {
                await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
            }
            const { x, grid, barWidths } = geometryOf(container);

            expect(x(at(0, 0, 24))).toBeCloseTo(grid.x, 0);
            expect(x(at(0, 0, 31))).toBeCloseTo(grid.x + grid.width, 0);
            const hour = x(at(1, 0, 30)) - x(at(0, 0, 30));
            expect(barWidths).toHaveLength(1);
            expect(barWidths[0]).toBeGreaterThanOrEqual(Math.floor(hour * 0.6));
            expect(barWidths[0]).toBeLessThanOrEqual(Math.ceil(hour));
        });
    });

    it('writes nothing while it fetches and draws', async () => {
        env.objects = objectsWith({ [IST]: 'history.0', [SOLL]: 'history.0' });
        await mount(ZONE);

        expect(socket.setState).not.toHaveBeenCalled();
        expect(socket.setObject).not.toHaveBeenCalled();
    });
});
