/**
 * A Wecker as the vis-2 assistant stores it: only what the user asked for — the state IDs without their objects and
 * forms, without the defaults of the palette — looks and writes like one set up in the panel, where the pick of each
 * data point stores its object and prefills its form (ADR-0114, ADR-0142 no. 5, the Lese-Naht of ADR-0111). At the
 * widget seam, with the host's `getObject` over the Nachgebildete Stellwerte.
 *
 * @module DateTimeAlarmCollectionWidget/assistantData.test
 */
import { mountAlarm } from '../lib/testing/alarmScene';

import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import type { MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { speak } from '../lib/testing/hostLanguage';
import {
    SIMULATED_STELLWERT_IDS as S,
    simulatedStellwertObject,
    simulatedStellwertValues,
} from '../lib/testing/simulatedStellwerte';
import DateTimeAlarmCollectionWidget from './DateTimeAlarmCollectionWidget';

type Data = Record<string, unknown>;

/** A field as vis-2 calls it. */
type Field = RxWidgetInfoAttributesField & {
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
};

const INFO = DateTimeAlarmCollectionWidget.getWidgetInfo();

/** What the host holds of the Nachgebildete Stellwerte at the Prüfmoment. */
const VALUES = simulatedStellwertValues({ at: PRUEFMOMENT, zone: 'Europe/Berlin' });

/** Room for everything, the controls included. */
const BOX = { width: 640, height: 640 };

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_alarm_collection_widget_ai_guide', () => undefined);

/** Lets the test's clock run, with what it brings. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

/**
 * The same settings made in the panel of a widget from the palette: each data point picked in its field.
 *
 * @param chosen - What the user set besides the data points.
 * @param picks - The data points, by their field.
 * @returns What the widget stores.
 */
async function fromPanel(chosen: Data, picks: Readonly<Record<string, string>>): Promise<Data> {
    setDeviceClock();
    let stored = paletteInsertData(INFO.visAttrs, chosen);
    for (const [name, id] of Object.entries(picks)) {
        const field = INFO.visAttrs.flatMap(group => group.fields ?? []).find(each => each.name === name) as Field;
        stored = { ...stored, [name]: id };
        await field.onChange?.(field, { ...stored }, changed => (stored = changed), {
            getObject: simulatedStellwertObject,
        });
        await vi.advanceTimersByTimeAsync(0);
    }
    return stored;
}

/** A Wecker at the Prüfmoment, its data points and objects read in. */
async function mounted(data: Data): Promise<MountedDateTimeWidget> {
    setDeviceClock();
    const widget = await mountAlarm({ data, values: VALUES, objects: simulatedStellwertObject, box: BOX, lang: 'en' });
    await pass(6000);
    return widget;
}

/** What the widget draws; React numbers its ids anew for each one. */
const drawn = async (data: Data): Promise<string> =>
    (await mounted(data)).container.innerHTML.replace(/«r\w+»|_r_\w+_|:r\w+:/g, 'id');

/** Taps a button as a finger does. */
const tap = (button: Element | null): Promise<void> =>
    act(async () => {
        expect(button).not.toBeNull();
        button!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        button!.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        (button as HTMLElement).click();
        await Promise.resolve();
    });

/** What a Wecker writes when someone steps the minutes once and toggles the first weekday key. */
async function written(data: Data): Promise<unknown[][]> {
    const widget = await mounted(data);
    await tap(widget.container.querySelector('[data-datetime-step-minute="up"]'));
    await pass(6000);
    const weekday = widget.container.querySelector('[data-datetime-weekday-keys] button');
    if (weekday) {
        await tap(weekday);
        await pass(6000);
    }
    return widget.writes.map(({ id, value, ack }) => [id, value, ack]);
}

afterEach(() => {
    document.body.innerHTML = '';
});

speak('en');

/** A case: its name, the data points, what the assistant writes besides, and what the panel's user chose for it. */
type Case = [string, Record<string, string>, Data, Data];

const TEXT = { tageszeit: S.wecker.tageszeit };
const FULL = { tageszeit: S.wecker.tageszeit, wochentage: S.wochentage.werktags, aktiv: S.wecker.aktiv };

const CASES: Case[] = [
    ['nothing', {}, {}, {}],
    ['the example of its KI-Leitfaden', {}, EXAMPLE, EXAMPLE],
    ['a time of day as text', TEXT, {}, {}],
    ['a time of day as minutes', { tageszeit: S.wecker.minuten }, {}, {}],
    [
        'weekdays and a switch that the change switches on',
        FULL,
        { beimAendernEinschalten: true },
        { beimAendernEinschalten: true },
    ],
    [
        'a mixed time, weekdays as an array and the switch as text',
        { tageszeit: S.wecker.mixed, wochentage: S.wochentage.array, aktiv: S.wecker.aktivMixed },
        {},
        {},
    ],
    ['a time that cannot be written', { tageszeit: S.wecker.nurLesen }, {}, {}],
    [
        'a switch and weekdays of a type that does not fit',
        { tageszeit: S.wecker.tageszeit, wochentage: S.wochentage.zahl, aktiv: S.wecker.aktivZahl },
        {},
        {},
    ],
    [
        'values no choice has',
        TEXT,
        { minutenschritt: '7', stundenformat: '24h', zeitquelle: 'device', ansicht: 'simple' },
        {},
    ],
    // A choice reads only its own values and a switch only a boolean (lib/usableWidgetData): both are unset here.
    ['a step as a number and a switch as text', FULL, { minutenschritt: 15, beimAendernEinschalten: 'true' }, {}],
    ['emptied choices', TEXT, { minutenschritt: '', stundenformat: '', bezeichnung: null }, {}],
];

describe('a Wecker from the data of the assistant, without objects and forms', () => {
    it.each(CASES)('looks like one set up in the panel: %s', async (_case, picks, assistant, chosen) => {
        const panel = await fromPanel(chosen, picks);

        expect(await drawn({ ...picks, ...assistant, bindings: [] })).toBe(await drawn(panel));
    });

    it.each(CASES.filter(([, picks]) => picks.tageszeit && picks.tageszeit !== S.wecker.nurLesen))(
        'writes like one set up in the panel: %s',
        async (_case, picks, assistant, chosen) => {
            const panel = await fromPanel(chosen, picks);
            const fromAssistant = await written({ ...picks, ...assistant, bindings: [] });

            expect(fromAssistant).not.toEqual([]);
            expect(fromAssistant).toEqual(await written(panel));
        },
    );

    // Without them, a widget that drew and wrote the same whatever its data would pass every case above.
    it('draws and writes what is asked: a bound time differs from nothing, minutes write a number', async () => {
        expect(await drawn(TEXT)).not.toBe(await drawn({}));
        expect((await written({ tageszeit: S.wecker.minuten }))[0]).toEqual([S.wecker.minuten, 395, false]);
        expect((await written(TEXT))[0]).toEqual([S.wecker.tageszeit, '06:35', false]);
    });
});
