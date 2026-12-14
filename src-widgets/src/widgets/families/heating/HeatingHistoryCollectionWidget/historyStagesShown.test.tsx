/**
 * The Verlauf's size stages in the body scene: Einfach with today's small curve and „Ist jetzt“, the
 * tile with the Ist, and the Mini-Dialog both open with Voll (spec „Verlauf (Typ)“, ADR-0122 Nachtrag
 * 2026-11-29).
 *
 * @module widgets/families/heating/HeatingHistoryCollectionWidget/historyStagesShown.test
 * @remarks
 * The body runs on the real CollectionProvider; the frame publishes the injected Content-Box, a
 * ResizeObserver fake measures the Mini-Dialog's content area at the Voll design size. The fake
 * socket answers the heating test devices' objects — a data point records where its `common.custom`
 * names an instance — and the history fetch over fixed records (`testing/historyRecords`). The
 * charts run in echarts itself (SVG); their options are read from the instances.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getInstanceByDom } from 'echarts/core';

import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    withContentBox,
} from '@/testing/collectionScene';
import { heatingTestDevices, NEUTRAL_DEVICE } from '@/testing/heatingTestDevices';
import { historyOver, type HistoryOver, type RecordedValue } from '@/testing/historyRecords';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import HeatingHistoryCollection from './HeatingHistoryCollection';
import { HISTORY_START } from './historyStages';

import type { EChartsOption } from 'echarts';
import type { ContentBox } from '@/core/widget/useContentBox';

vi.hoisted(() => {
    // The host's `t`: the key, its arguments in brackets.
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string, ...args: string[]): string {
            void this.getI18nPrefix;
            return args.length ? `${key}(${args.join('|')})` : key;
        }
    };
});

installDialogBoxObserver({ box: () => HISTORY_START.dialogSize });
installInertResizeObserver();

const PREFIX = 'hz.';
const IST = `${PREFIX}${NEUTRAL_DEVICE.binding.ist}`;
const SOLL = `${PREFIX}${NEUTRAL_DEVICE.binding.soll}`;

/** 29 Nov 2026, local time. */
const at = (h: number, min = 0, day = 29): number => new Date(2026, 10, day, h, min).getTime();

/** The time the tests run at: 10:02 local. */
const NOW = at(10, 2);

/** Einfach's box: below Voll's least 614 px, above Einfach's least. */
const EINFACH_BOX: ContentBox = { width: 400, height: 150 };

/** The tile's box: below Einfach's least height. */
const TILE_BOX: ContentBox = { width: 180, height: 70 };

const env: { objects: Record<string, ioBroker.Object>; history: HistoryOver } = {
    objects: {},
    history: historyOver({}),
};

const socket = {
    getState: (): Promise<null> => Promise.resolve(null),
    subscribeState: (): Promise<void> => Promise.resolve(),
    unsubscribeState: (): void => undefined,
    getObject: (id: string): Promise<unknown> => Promise.resolve(env.objects[id] ?? null),
    getHistory: (id: string, options: ioBroker.GetHistoryOptions): Promise<RecordedValue[]> =>
        env.history.getHistory(id, options),
    setState: vi.fn((): Promise<void> => Promise.resolve()),
};

/** The test devices' objects, Ist and Soll recording with history.0. */
function recordingObjects(): Record<string, ioBroker.Object> {
    const objects = heatingTestDevices(PREFIX).objects;
    for (const id of [IST, SOLL]) {
        objects[id] = {
            ...objects[id],
            common: { ...objects[id].common, custom: { 'history.0': { enabled: true } } },
        } as unknown as ioBroker.Object;
    }
    return objects;
}

/** The host's values with Ist reported at 21.4 °C. */
const REPORTED = {
    [`${IST}.val`]: 21.4,
    [`${IST}.ack`]: true,
    [`${IST}.ts`]: at(10),
    [`${IST}.lc`]: at(10),
    [`${IST}.q`]: 0,
};

const DATA = { ist: IST, soll: SOLL, bezeichnung: 'Bath' };

const mountBody = testScopedMount();

beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true, now: NOW });
    env.objects = recordingObjects();
    env.history = historyOver({
        [IST]: [
            { ts: at(23, 30, 28), val: 18 },
            { ts: at(6, 1), val: 19.5 },
            { ts: at(9, 1), val: 21 },
        ],
        [SOLL]: [{ ts: at(6), val: 21 }],
    });
});

afterEach(() => {
    vi.useRealTimers();
    socket.setState.mockClear();
});

/** Lets the object reads and the history fetches resolve. */
const settle = async (): Promise<void> => {
    for (let i = 0; i < 3; i++) {
        await act(() => new Promise<void>(resolve => setTimeout(resolve, 0)));
    }
};

/** Mounts the body in a box with Ist reported. */
async function mount(box: ContentBox, values: Record<string, unknown> = REPORTED): Promise<HTMLElement> {
    const scene = collectionScene('heating-history', DATA, null);
    const { container } = mountBody(
        HeatingHistoryCollection,
        withContentBox({ ...scene, context: { ...scene.context, values } }, box),
        { socket, lang: 'en' },
    );
    await settle();
    return container;
}

/** The option of the first chart below an element. */
const optionIn = (root: ParentNode | null, region: string): EChartsOption | undefined => {
    const el = root?.querySelector(`[data-heating-region="${region}"] div`);
    return (el ? getInstanceByDom(el as HTMLElement)?.getOption() : undefined) as EChartsOption | undefined;
};

const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');

/** How often each id was fetched. */
const fetchesPerId = (): Record<string, number> =>
    env.history.calls.reduce<Record<string, number>>((count, { id }) => ({ ...count, [id]: (count[id] ?? 0) + 1 }), {});

describe('Einfach: today’s small curve and „Ist jetzt“', () => {
    it('draws its head row with the name and the reported Ist, and today’s curve of Ist alone', async () => {
        const container = await mount(EINFACH_BOX);

        expect(container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe(
            'einfach',
        );
        expect(container.querySelector('[data-heating-head-name]')?.textContent).toBe('Bath');
        expect(container.querySelector('[data-heating-history-now]')?.textContent).toBe('heating_verlauf_jetzt21.4 °C');
        const series = optionIn(container, 'curve')?.series as { id?: string; data?: [number, number][] }[];
        expect(series.map(one => one.id)).toEqual(['ist']);
        // Today's step means from midnight, the live end at the reported value.
        expect(series[0].data?.[0]).toEqual([at(6, 2) + 30_000, 19.5]);
        expect(series[0].data?.at(-1)?.[1]).toBe(21.4);
        expect(container.querySelector('[data-heating-segment]')).toBeNull();
        expect(container.querySelector('[data-heating-region="legend"]')).toBeNull();
    });

    it('draws the curve from the one fetch of the Verlauf: no fetch of its own', async () => {
        await mount(EINFACH_BOX);

        expect(fetchesPerId()).toEqual({ [IST]: 1, [SOLL]: 1 });
    });

    it('opens Voll with the range segment in the Mini-Dialog on a tap, from the same fetch', async () => {
        const container = await mount(EINFACH_BOX);

        await act(() => {
            container.querySelector<HTMLElement>('button[aria-label="Bath"]')!.click();
            return Promise.resolve();
        });
        await settle();

        expect(dialog()?.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe(
            'voll',
        );
        expect(dialog()?.querySelectorAll('[data-heating-segment] [data-heating-pill]')).toHaveLength(2);
        expect(optionIn(dialog(), 'chart')).toBeDefined();
        expect(fetchesPerId()).toEqual({ [IST]: 1, [SOLL]: 1 });
    });

    it('fetches today again when the dialog closes after 7 Tage', async () => {
        const container = await mount(EINFACH_BOX);
        await act(() => {
            container.querySelector<HTMLElement>('button[aria-label="Bath"]')!.click();
            return Promise.resolve();
        });
        await settle();
        await act(() => {
            dialog()!.querySelector<HTMLElement>('[data-heating-pill="woche"]')!.click();
            return Promise.resolve();
        });
        await settle();
        env.history.calls.length = 0;

        await act(() => {
            dialog()!.querySelector<HTMLElement>('button[aria-label="widget_family_dialog_close"]')!.click();
            return Promise.resolve();
        });
        await settle();

        expect(env.history.calls.map(({ id, options }) => [id, options.start])).toEqual([
            [IST, at(0)],
            [SOLL, at(0)],
        ]);
    });

    it('returns the focus to Einfach when its dialog closes', async () => {
        const container = await mount(EINFACH_BOX);
        const surface = (): HTMLElement => container.querySelector<HTMLElement>('button[aria-label="Bath"]')!;
        await act(() => {
            surface().click();
            return Promise.resolve();
        });
        await settle();
        expect(document.activeElement).not.toBe(surface());

        await act(() => {
            dialog()!.querySelector<HTMLElement>('button[aria-label="widget_family_dialog_close"]')!.click();
            return Promise.resolve();
        });
        await act(() => vi.advanceTimersByTimeAsync(400));

        expect(dialog()).toBeNull();
        expect(document.activeElement).toBe(surface());
    });

    it('opens the widget’s one dialog: shrunk to the tile, the tile shows it open', async () => {
        const scene = collectionScene('heating-history', DATA, null);
        const withValues = { ...scene, context: { ...scene.context, values: REPORTED } };
        const handle = mountBody(HeatingHistoryCollection, withContentBox(withValues, EINFACH_BOX), {
            socket,
            lang: 'en',
        });
        await settle();
        await act(() => {
            handle.container.querySelector<HTMLElement>('button[aria-label="Bath"]')!.click();
            return Promise.resolve();
        });
        await settle();

        handle.rerender(withContentBox(withValues, TILE_BOX));
        await settle();

        expect(document.body.querySelectorAll('[role="dialog"]')).toHaveLength(1);
        expect(handle.container.querySelector('button[aria-haspopup="dialog"]')?.getAttribute('aria-expanded')).toBe(
            'true',
        );
    });

    it('says „Verlauf nicht erreichbar“ in the curve’s place once a fetch times out', async () => {
        env.history = historyOver({}, [IST]);
        const container = await mount(EINFACH_BOX);

        await act(() => vi.advanceTimersByTimeAsync(12_000));

        expect(container.querySelector('[data-heating-history-notice]')?.textContent).toBe(
            'heating_verlauf_nicht_erreichbar',
        );
        expect(container.querySelector('[data-heating-region="curve"]')).toBeNull();
    });
});

describe('Kachel: the Ist', () => {
    it('shows the reported Ist with the footer line „Ist jetzt“', async () => {
        const container = await mount(TILE_BOX);

        expect(container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe(
            'mini',
        );
        expect(container.querySelector('[data-heating-tile-count]')?.textContent).toBe('21.4 °C');
    });

    it('shows „–“ while Ist has not reported', async () => {
        const container = await mount(TILE_BOX, {});

        expect(container.querySelector('[data-heating-tile-count]')?.textContent).toBe('–');
    });

    it('opens Voll in the Mini-Dialog on a tap', async () => {
        const container = await mount(TILE_BOX);

        await act(() => {
            container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!.click();
            return Promise.resolve();
        });
        await settle();

        expect(dialog()?.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage')).toBe(
            'voll',
        );
        expect(dialog()?.querySelectorAll('[data-heating-segment] [data-heating-pill]')).toHaveLength(2);
    });

    it('shows Heute again on the next opening after closing its dialog on 7 Tage', async () => {
        const container = await mount(TILE_BOX);
        const openTile = async (): Promise<void> => {
            await act(() => {
                container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!.click();
                return Promise.resolve();
            });
            await settle();
        };
        await openTile();
        await act(() => {
            dialog()!.querySelector<HTMLElement>('[data-heating-pill="woche"]')!.click();
            return Promise.resolve();
        });
        await settle();
        expect(dialog()!.querySelector('[data-heating-pill="woche"]')?.getAttribute('aria-pressed')).toBe('true');

        await act(() => {
            dialog()!.querySelector<HTMLElement>('button[aria-label="widget_family_dialog_close"]')!.click();
            return Promise.resolve();
        });
        await settle();
        await openTile();

        expect(dialog()!.querySelector('[data-heating-pill="heute"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(dialog()!.querySelector('[data-heating-pill="woche"]')?.getAttribute('aria-pressed')).toBe('false');
    });

    it('writes nothing in any stage', async () => {
        await mount(TILE_BOX);
        await mount(EINFACH_BOX);

        expect(socket.setState).not.toHaveBeenCalled();
    });
});
