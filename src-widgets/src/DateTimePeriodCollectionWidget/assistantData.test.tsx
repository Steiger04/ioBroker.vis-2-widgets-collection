/**
 * A Zeitraum as the vis-2 assistant stores it: only what the user asked for — its Art and the state IDs without their
 * objects and forms, without the defaults of the palette — looks and writes like one set up in the panel, where the
 * pick of each data point stores its object and prefills its form by the Art (ADR-0114, ADR-0142 no. 5 and 6, the
 * Lese-Naht of ADR-0111). At the widget seam, with the host's `getObject` over the Nachgebildete Stellwerte.
 *
 * @module DateTimePeriodCollectionWidget/assistantData.test
 */
import '../lib/testing/hostWidgetClass';

import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { mountDateTimeWidget, type MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { speak } from '../lib/testing/hostLanguage';
import {
    SIMULATED_STELLWERT_IDS as S,
    simulatedStellwertObject,
    simulatedStellwertValues,
} from '../lib/testing/simulatedStellwerte';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

type Data = Record<string, unknown>;

/** A field as vis-2 calls it. */
type Field = RxWidgetInfoAttributesField & {
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
};

const INFO = DateTimePeriodCollectionWidget.getWidgetInfo();

/** What the host holds of the Nachgebildete Stellwerte at the Prüfmoment. */
const VALUES = simulatedStellwertValues({ at: PRUEFMOMENT, zone: 'Europe/Berlin' });

/** Room for everything, the controls included. */
const BOX = { width: 640, height: 640 };

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_period_collection_widget_ai_guide', () => undefined);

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

/** A Zeitraum at the Prüfmoment, its data points and objects read in. */
async function mounted(data: Data): Promise<MountedDateTimeWidget> {
    setDeviceClock();
    const widget = await mountDateTimeWidget(DateTimePeriodCollectionWidget, {
        data,
        values: VALUES,
        objects: simulatedStellwertObject,
        box: BOX,
        lang: 'en',
    });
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

/** What a Zeitraum writes when someone taps the first duration pill on its face, then its switch. */
async function written(data: Data): Promise<unknown[][]> {
    const widget = await mounted(data);
    for (const control of ['[data-widget-family-pill]', '[role="switch"]']) {
        const found = widget.container.querySelector(control);
        if (found) {
            await tap(found);
            await pass(6000);
        }
    }
    return widget.writes.map(({ id, value, ack }) => [id, value, ack]);
}

afterEach(() => {
    document.body.innerHTML = '';
});

speak('en');

/** A case: its name, the data points, what the assistant writes besides, and what the panel's user chose for it. */
type Case = [string, Record<string, string>, Data, Data];

const Z = S.zeitraum;
const DAYS = { von: Z.tage.von, bis: Z.tage.bis, aktiv: Z.tage.aktiv };
const NIGHT = { von: Z.nacht.von, bis: Z.nacht.bis, wochentage: Z.nacht.wochentage, aktiv: Z.nacht.aktiv };
const TIMES = { art: 'tageszeiten' };

const CASES: Case[] = [
    ['nothing', {}, {}, {}],
    ['the example of its KI-Leitfaden', {}, EXAMPLE, EXAMPLE],
    ['Kalendertage as text, with a switch', DAYS, {}, {}],
    ['Kalendertage as the midnight of the day', { von: Z.tag.von, bis: Z.tag.bis }, {}, {}],
    ['Tageszeiten over midnight on weekdays, with a switch', NIGHT, TIMES, TIMES],
    ['Zeitpunkte in ms', { von: Z.punkte.von, bis: Z.punkte.bis }, { art: 'zeitpunkte' }, { art: 'zeitpunkte' }],
    ['Zeitpunkte as ISO text', { von: Z.iso.von, bis: Z.iso.bis }, { art: 'zeitpunkte' }, { art: 'zeitpunkte' }],
    [
        'a switch that changes switch on, and the past locked',
        DAYS,
        { beimAendernEinschalten: true, vergangenheitSperren: true },
        { beimAendernEinschalten: true, vergangenheitSperren: true },
    ],
    ['a switch of a type that does not fit', { ...DAYS, aktiv: S.wecker.aktivZahl }, {}, {}],
    // Not the Art: an unknown Art leaves Von and Bis unreadable rather than reading as the default (spec).
    ['values no choice has', DAYS, { minutenschritt: '7', stundenformat: '24h', ansicht: 'simple' }, {}],
    // A choice reads only its own values and a switch only a boolean (lib/usableWidgetData): both are unset here.
    [
        'a step as a number and a switch as text',
        NIGHT,
        { ...TIMES, minutenschritt: 15, dauerPillenZeigen: 'false' },
        TIMES,
    ],
    ['emptied choices', DAYS, { art: '', minutenschritt: '', bezeichnung: null }, {}],
];

describe('a Zeitraum from the data of the assistant, without objects and forms', () => {
    it.each(CASES)('looks like one set up in the panel: %s', async (_case, picks, assistant, chosen) => {
        const panel = await fromPanel(chosen, picks);

        expect(await drawn({ ...picks, ...assistant, bindings: [] })).toBe(await drawn(panel));
    });

    it.each(CASES.filter(([, picks]) => picks.von))(
        'writes like one set up in the panel: %s',
        async (_case, picks, assistant, chosen) => {
            const panel = await fromPanel(chosen, picks);
            const fromAssistant = await written({ ...picks, ...assistant, bindings: [] });

            expect(fromAssistant).not.toEqual([]);
            expect(fromAssistant).toEqual(await written(panel));
        },
    );

    // Without them, a widget that drew and wrote the same whatever its data would pass every case above.
    it('draws and writes what is asked: bound ends differ from nothing, each in the form of its state', async () => {
        expect(await drawn(DAYS)).not.toBe(await drawn({}));
        expect((await written({ von: Z.tag.von, bis: Z.tag.bis }))[0]?.[1]).toEqual(expect.any(Number));
        expect((await written(DAYS))[0]?.[1]).toMatch(/^\d{4}-\d\d-\d\d$/);
    });
});
