/**
 * A Tagesblick as the vis-2 assistant stores it: only what the user asked for, without the defaults of the
 * palette and without the panel's fields to bring a value into its form (ADR-0114).
 *
 * @module DateTimeDayViewCollectionWidget/assistantData.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { APPOINTMENTS_ID, HOLIDAY_IDS, holidayValues, icalTable } from '../lib/testing/calendarSource';
import { mountDayView } from '../lib/testing/dayViewScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import DateTimeDayViewCollectionWidget from './DateTimeDayViewCollectionWidget';

beforeEach(() => setDeviceClock());

/** What the host holds of the appointments and the holidays. */
const values = Object.fromEntries(
    Object.entries({
        [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }),
        ...Object.fromEntries(
            Object.entries(holidayValues('2026-09-04')).map(([key, value]) => [
                HOLIDAY_IDS[key as keyof typeof HOLIDAY_IDS],
                value,
            ]),
        ),
    }).flatMap(([id, val]) => [
        [`${id}.val`, val],
        [`${id}.ts`, PRUEFMOMENT],
    ]),
);

/** What the widget draws; React numbers its ids anew for each one. */
async function drawn(data: Record<string, unknown>): Promise<string> {
    const { container } = await mountDayView({ data, values, box: { width: 480, height: 800 } });
    return container.innerHTML.replace(/«r\w+»|_r_\w+_|:r\w+:/g, 'id');
}

/** The same settings made in the panel of a widget from the palette. */
const fromPanel = (data: Record<string, unknown>): Record<string, unknown> =>
    paletteInsertData(DateTimeDayViewCollectionWidget.getWidgetInfo().visAttrs, data);

const SOURCES = {
    termine: APPOINTMENTS_ID,
    feiertagName: HOLIDAY_IDS.name,
    feiertagDatum: HOLIDAY_IDS.date,
    feiertagHeute: HOLIDAY_IDS.today,
};

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_day_view_collection_widget_ai_guide', () => undefined);

describe('a Tagesblick from the data of the assistant', () => {
    it.each([
        ['nothing', {}, {}],
        ['the example of its KI-Leitfaden', EXAMPLE, EXAMPLE],
        ['appointments and holiday', SOURCES, SOURCES],
        [
            'numbers as text and texts as numbers',
            { ...SOURCES, termineAnzahl: '2', standortBreite: 48.14, standortLaenge: 11.58 },
            { ...SOURCES, termineAnzahl: 2, standortBreite: '48.14', standortLaenge: '11.58' },
        ],
        [
            'nothing set, spelled out',
            {
                zeitzone: null,
                zeitquelle: '',
                datumsmuster: null,
                termine: '',
                termineAnzahl: null,
                feiertagName: null,
            },
            {},
        ],
        [
            'values no choice has',
            { stundenformat: '24h', datumsformat: 'long', sonnendarstellung: 'curve', zeitquelle: 'device' },
            {},
        ],
        ['switches as text', { datumZeigen: 'false', sekundenZeigen: 'true' }, {}],
    ] as [string, Record<string, unknown>, Record<string, unknown>][])(
        'looks like one set up in the panel: %s',
        async (_case, written, chosen) => {
            expect(await drawn({ ...written, bindings: [] })).toBe(await drawn(fromPanel(chosen)));
        },
    );
});
