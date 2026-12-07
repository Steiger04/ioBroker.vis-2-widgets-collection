/**
 * A Kalender as the vis-2 assistant stores it: only what the user asked for — the state ID of its date without its
 * object and form, without the defaults of the palette — looks and writes like one set up in the panel, where the pick
 * of the data point stores its object and prefills its form (ADR-0114, ADR-0142 no. 5, the Lese-Naht of ADR-0111). At
 * the widget seam, with the host's `getObject` over the Nachgebildete Stellwerte.
 *
 * @module DateTimeCalendarCollectionWidget/assistantData.test
 */
import { mountCalendar } from '../lib/testing/calendarScene';

import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import type { MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { speak } from '../lib/testing/hostLanguage';
import {
    SIMULATED_STELLWERT_IDS as S,
    simulatedStellwertObject,
    simulatedStellwertValues,
} from '../lib/testing/simulatedStellwerte';
import DateTimeCalendarCollectionWidget from './DateTimeCalendarCollectionWidget';

type Data = Record<string, unknown>;

/** A field as vis-2 calls it. */
type Field = RxWidgetInfoAttributesField & {
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
};

const INFO = DateTimeCalendarCollectionWidget.getWidgetInfo();

/** What the host holds of the Nachgebildete Stellwerte and of a list of appointments at the Prüfmoment. */
const VALUES = {
    ...simulatedStellwertValues({ at: PRUEFMOMENT, zone: 'Europe/Berlin' }),
    [`${APPOINTMENTS_ID}.val`]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }),
};

/** Room for everything, the controls included. */
const BOX = { width: 640, height: 640 };

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_calendar_collection_widget_ai_guide', () => undefined);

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

/** A Kalender at the Prüfmoment, its data points and objects read in. */
async function mounted(data: Data): Promise<MountedDateTimeWidget> {
    setDeviceClock();
    const widget = await mountCalendar({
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

/** What a Kalender writes when someone taps the 20th of the month, then the 20th again. */
async function written(data: Data): Promise<unknown[][]> {
    const widget = await mounted(data);
    for (let time = 0; time < 2; time++) {
        await act(async () => {
            widget.container.querySelector<HTMLElement>('[data-sheet-day="2026-09-20"]')!.click();
            await Promise.resolve();
        });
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

const K = S.kalender;
const TEXT = { datum: K.datum };
const LIST = { termine: APPOINTMENTS_ID };

const CASES: Case[] = [
    ['nothing', {}, {}, {}],
    ['the example of its KI-Leitfaden', {}, EXAMPLE, EXAMPLE],
    ['a date as text', TEXT, {}, {}],
    ['a date as the midnight of the day', { datum: K.tag }, {}, {}],
    [
        'a date in the past, with the past locked',
        { datum: K.vergangen },
        { vergangenheitSperren: true },
        { vergangenheitSperren: true },
    ],
    ['a date that cannot be written', { datum: K.nurLesen }, {}, {}],
    ['a date that does not read', { datum: K.unlesbar }, {}, {}],
    [
        'appointments with a holiday calendar and the calendar weeks',
        TEXT,
        { ...LIST, feiertagskalender: 'Feiertage', termineAnzahl: 5, kalenderwocheZeigen: true },
        { ...LIST, feiertagskalender: 'Feiertage', termineAnzahl: 5, kalenderwocheZeigen: true },
    ],
    ['a count as text', TEXT, { ...LIST, termineAnzahl: '2' }, { ...LIST, termineAnzahl: 2 }],
    ['values no choice has', TEXT, { stundenformat: '24h', zeitquelle: 'device', ansicht: 'simple' }, {}],
    // A switch reads only a boolean (lib/usableWidgetData): unset here.
    ['switches as text', TEXT, { kalenderwocheZeigen: 'true', vergangenheitSperren: 'true' }, {}],
    ['emptied choices', TEXT, { termine: '', termineAnzahl: '', feiertagskalender: null, ansicht: '' }, {}],
];

describe('a Kalender from the data of the assistant, without objects and forms', () => {
    it.each(CASES)('looks like one set up in the panel: %s', async (_case, picks, assistant, chosen) => {
        const panel = await fromPanel(chosen, picks);

        expect(await drawn({ ...picks, ...assistant, bindings: [] })).toBe(await drawn(panel));
    });

    it.each(CASES.filter(([, picks]) => picks.datum && picks.datum !== K.nurLesen))(
        'writes like one set up in the panel: %s',
        async (_case, picks, assistant, chosen) => {
            const panel = await fromPanel(chosen, picks);
            const fromAssistant = await written({ ...picks, ...assistant, bindings: [] });

            expect(fromAssistant).not.toEqual([]);
            expect(fromAssistant).toEqual(await written(panel));
        },
    );

    // Without them, a widget that drew and wrote the same whatever its data would pass every case above.
    it('draws and writes what is asked: a date differs from nothing, each written in the form of its state', async () => {
        expect(await drawn(TEXT)).not.toBe(await drawn({}));
        expect((await written(TEXT))[0]).toEqual([K.datum, '2026-09-20', false]);
        expect((await written({ datum: K.tag }))[0]).toEqual([K.tag, Date.parse('2026-09-19T22:00:00Z'), false]);
        expect(await written({ datum: K.nurLesen })).toEqual([]);
    });
});
