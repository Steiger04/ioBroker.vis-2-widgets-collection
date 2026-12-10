/**
 * A Tagesring as the vis-2 assistant stores it: only what the user asked for, without the defaults of the
 * palette and without the panel's fields to bring a value into its form (ADR-0114).
 *
 * @module DateTimeDayRingCollectionWidget/assistantData.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { APPOINTMENTS_ID, icalTable } from '../lib/testing/calendarSource';
import { mountDayRing } from '../lib/testing/dayRingScene';
import { reportedStates } from '../lib/testing/reportedStates';
import { setDeviceClock } from '../lib/testing/deviceClock';
import DateTimeDayRingCollectionWidget from './DateTimeDayRingCollectionWidget';

beforeEach(() => setDeviceClock());

/** What the host holds of the appointments. */
const values = reportedStates({
    [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }),
});

/** What the widget draws; React numbers its ids anew for each one. */
async function drawn(data: Record<string, unknown>): Promise<string> {
    const { container } = await mountDayRing({ data, values, box: { width: 480, height: 800 } });
    return container.innerHTML.replace(/«r\w+»|_r_\w+_|:r\w+:/g, 'id');
}

/** The same settings made in the panel of a widget from the palette. */
const fromPanel = (data: Record<string, unknown>): Record<string, unknown> =>
    paletteInsertData(DateTimeDayRingCollectionWidget.getWidgetInfo().visAttrs, data);

const SOURCE = { termine: APPOINTMENTS_ID };

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_day_ring_collection_widget_ai_guide', () => undefined);

describe('a Tagesring from the data of the assistant', () => {
    it.each([
        ['nothing', {}, {}],
        ['the example of its KI-Leitfaden', EXAMPLE, EXAMPLE],
        ['appointments', SOURCE, SOURCE],
        ['a clock face', { darstellung: 'zifferblatt' }, { darstellung: 'zifferblatt' }],
        [
            // The sun and the appointments belong to the ring alone: the panel hides them with the clock face.
            'a clock face with what belongs to the ring',
            {
                darstellung: 'zifferblatt',
                ...SOURCE,
                termineAnzahl: 5,
                legendeZeigen: false,
                sonnenzeitenZeigen: false,
                standortBreite: '40.71',
                standortLaenge: '-74.01',
            },
            { darstellung: 'zifferblatt' },
        ],
        ['numerals with the ring', { ziffern: 'alle' }, {}],
        [
            'numbers as text and texts as numbers',
            { ...SOURCE, termineAnzahl: '2', standortBreite: 48.14, standortLaenge: 11.58 },
            { ...SOURCE, termineAnzahl: 2, standortBreite: '48.14', standortLaenge: '11.58' },
        ],
        [
            'nothing set, spelled out',
            {
                darstellung: null,
                ziffern: null,
                zeitzone: null,
                zeitquelle: '',
                datumsmuster: null,
                termine: '',
                termineAnzahl: null,
                legendeZeigen: null,
                sonnenzeitenZeigen: null,
            },
            {},
        ],
        [
            'values no choice has',
            { darstellung: 'analog', stundenformat: '24h', datumsformat: 'long', zeitquelle: 'device' },
            {},
        ],
        [
            'values no choice has, on the clock face',
            { darstellung: 'zifferblatt', ziffern: 'all' },
            { darstellung: 'zifferblatt' },
        ],
        ['switches as text', { datumZeigen: 'false', sekundenZeigen: 'true', sonnenzeitenZeigen: 'false' }, {}],
        ['emptied choices and numbers', { ...SOURCE, darstellung: '', ziffern: '', termineAnzahl: '' }, SOURCE],
    ] as [string, Record<string, unknown>, Record<string, unknown>][])(
        'looks like one set up in the panel: %s',
        async (_case, written, chosen) => {
            expect(await drawn({ ...written, bindings: [] })).toBe(await drawn(fromPanel(chosen)));
        },
    );

    // Without it, a widget that drew the same whatever its data would pass every case above.
    it('draws what is asked: the example, the clock face and the appointments each differ from nothing', async () => {
        const nothing = await drawn({});

        expect(await drawn(EXAMPLE)).not.toBe(nothing);
        expect(await drawn({ darstellung: 'zifferblatt' })).not.toBe(nothing);
        expect(await drawn(SOURCE)).not.toBe(nothing);
    });
});
