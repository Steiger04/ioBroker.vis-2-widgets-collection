/**
 * The Weckhimmel at the widget seam (ADR-0136 Nachtrag 2026-12-13): it lies on the card while the Wecker will ring, on
 * no other card; it shows the hour it rings at, a held step at once; it lies in the Mini-Dialog too, and a colour of
 * the user's own wins over it.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/wakeScene.test
 */
import { mountAlarm } from './alarmScene';

import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { wakeSkyAt } from '@/widgets/families/datetime/shared/wakeSky';
import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import { reportedStates } from '@/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '@/testing/simulatedStellwerte';

installDialogBoxObserver({ box: () => ({ width: 400, height: 440 }) });

const { wecker: W, wochentage: WT } = SIMULATED_STELLWERT_IDS;

const alarm = (
    {
        time = '06:30',
        days = '[1,2,3,4,5]',
        on = true,
        data = {},
    }: { time?: string | null; days?: string; on?: boolean; data?: Record<string, unknown> } = {},
    scene: DateTimeScene = {},
): DateTimeScene => ({
    data: {
        tageszeit: W.tageszeit,
        tageszeitObject: { _id: W.tageszeit, type: 'string', write: true },
        tageszeitForm: 'HH:mm',
        wochentage: WT.werktags,
        wochentageObject: { _id: WT.werktags, type: 'string', write: true },
        aktiv: W.aktiv,
        aktivObject: { _id: W.aktiv, type: 'boolean', write: true },
        ...data,
    },
    values: reportedStates({ [W.tageszeit]: time, [WT.werktags]: days, [W.aktiv]: on }, PRUEFMOMENT - 60_000),
    ...scene,
});

/** The warm light of what one sets on the sky. */
const WARM = 'rgb(255, 217, 163)';

const skyIn = (root: ParentNode): HTMLElement | null => root.querySelector('[data-datetime-wake-sky]');

/** The sky's first colour as drawn. */
const topOf = (widget: MountedDateTimeWidget): string | undefined =>
    skyIn(widget.container)?.style.background.match(/rgb\([^)]*\)|#[\da-f]{6}/i)?.[0];

beforeEach(() => setDeviceClock());

describe('the Weckhimmel', () => {
    it('lies on the card while the Wecker will ring', async () => {
        const widget = await mountAlarm(alarm());

        expect(skyIn(widget.container)).not.toBeNull();
        expect(skyIn(widget.container)?.getAttribute('aria-hidden')).toBe('true');
    });

    it.each([
        ['it is off', { on: false }],
        ['it rings on no day', { days: '[]' }],
        ['its Tageszeit does not read', { time: '6 Uhr 30' }],
        ['no Tageszeit is set', { time: null }],
    ])('is gone while %s: the card of the theme', async (_case, values) => {
        const widget = await mountAlarm(alarm(values));

        expect(skyIn(widget.container)).toBeNull();
    });

    it.each([
        ['frame', { frameBackground: '#7a2e2e' }],
        ['content', { background: '#e8f0d8' }],
    ])('gives way to a %s colour of the user’s own', async (_surface, data) => {
        const widget = await mountAlarm(alarm({ data }));

        expect(skyIn(widget.container)).toBeNull();
        expect(widget.container.querySelector('[data-datetime-alarm]')).not.toBeNull();
    });

    it('is night at three, with stars, and day at noon, without', async () => {
        const night = await mountAlarm(alarm({ time: '03:00' }));
        expect(topOf(night)).toBe(wakeSkyAt(-18).top);
        const noon = await mountAlarm(alarm({ time: '12:00' }));

        expect(topOf(noon)).not.toBe(topOf(night));
        expect(skyIn(noon.container)?.querySelector('[data-datetime-wake-sun]')).toBeNull();
    });

    it('follows a held step at once, before anything is written', async () => {
        const widget = await mountAlarm(alarm({ time: '06:30' }));
        const before = topOf(widget);
        await act(async () => {
            widget.container
                .querySelector('[data-datetime-step-hour="down"]')!
                .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });

        expect(topOf(widget)).not.toBe(before);
        expect(widget.writes).toEqual([]);
        // Let go before the test ends: what it writes belongs to it.
        await act(async () => {
            widget.container
                .querySelector('[data-datetime-step-hour="down"]')!
                .dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
    });

    it('lights the days on it in its own warm light, and the quiet card in the colour of the theme', async () => {
        const lightOf = (widget: MountedDateTimeWidget): string =>
            getComputedStyle(widget.container.querySelector('[aria-pressed="true"]')!).backgroundColor;
        const ringing = await mountAlarm(alarm());
        const own = await mountAlarm(alarm({ data: { background: '#101010' } }));

        expect(lightOf(ringing)).toBe(WARM);
        expect(lightOf(own)).not.toBe(WARM);
    });

    it('lies behind the Mini-Dialog of a tile too', async () => {
        const widget = await mountAlarm(alarm({}, { box: { width: 60, height: 60 } }));
        await act(async () => {
            widget.container.querySelector<HTMLElement>('button[aria-haspopup="dialog"]')!.click();
            await Promise.resolve();
        });

        const dialog = document.querySelector('[role="dialog"]')!;
        expect(skyIn(dialog)).not.toBeNull();
    });
});
