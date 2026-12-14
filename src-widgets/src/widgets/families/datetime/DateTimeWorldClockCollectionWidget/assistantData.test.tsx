/**
 * A Weltzeit as the vis-2 assistant stores it: only what the user asked for, without the defaults of the palette
 * and without the panel's fields to bring a value into its form (ADR-0114).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/assistantData.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { paletteInsertData } from '@/testing/aiSeams';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { setDeviceClock } from '@/testing/deviceClock';
import { mountWorldClock } from '@/testing/worldClockScene';
import DateTimeWorldClockCollectionWidget from './DateTimeWorldClockCollectionWidget';

type Data = Record<string, unknown>;

beforeEach(() => setDeviceClock());

/** What the widget draws; React numbers its ids anew for each one. */
async function drawn(data: Data): Promise<string> {
    const { container } = await mountWorldClock({ data });
    return container.innerHTML.replace(/«r\w+»|_r_\w+_|:r\w+:/g, 'id');
}

/** The same settings made in the panel of a widget from the palette. */
const fromPanel = (data: Data): Data =>
    paletteInsertData(DateTimeWorldClockCollectionWidget.getWidgetInfo().visAttrs, data);

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_world_clock_collection_widget_ai_guide', () => undefined);

const TOKYO = { ortAnzahl: 2, zeitzone2: 'Asia/Tokyo' };

describe('a Weltzeit from the data of the assistant', () => {
    it.each([
        ['nothing', {}, {}],
        ['the example of its KI-Leitfaden', EXAMPLE, EXAMPLE],
        [
            'names, a zone of the widget and a place in its zone',
            { ...TOKYO, bezeichnung1: 'Home', bezeichnung2: 'Office', zeitzone: 'America/New_York' },
            { ...TOKYO, bezeichnung1: 'Home', bezeichnung2: 'Office', zeitzone: 'America/New_York' },
        ],
        [
            'a gap: place 2 without a zone',
            { ortAnzahl: 3, zeitzone3: 'Asia/Tokyo' },
            { ortAnzahl: 3, zeitzone3: 'Asia/Tokyo' },
        ],
        [
            'a zone no one knows',
            { ortAnzahl: 2, zeitzone2: 'Mars/Olympus' },
            { ortAnzahl: 2, zeitzone2: 'Mars/Olympus' },
        ],
        ['no places', { ortAnzahl: 0 }, { ortAnzahl: 0 }],
        ['numbers as text', { ...TOKYO, ortAnzahl: '2', inhaltsabstand: '2' }, { ...TOKYO, inhaltsabstand: 2 }],
        [
            'nothing set, spelled out',
            {
                ortAnzahl: null,
                bezeichnung1: null,
                zeitzone1: null,
                tagesleisteZeigen: null,
                unterzeileZeigen: null,
                nachtsAbdunkeln: null,
                stundenformat: null,
                zeitzone: null,
                zeitquelle: '',
            },
            {},
        ],
        ['values no choice has', { ...TOKYO, stundenformat: '24h', zeitquelle: 'device', ansicht: 'simple' }, TOKYO],
        [
            'switches as text',
            { ...TOKYO, tagesleisteZeigen: 'false', unterzeileZeigen: 'false', nachtsAbdunkeln: 'false' },
            TOKYO,
        ],
        ['emptied fields', { ...TOKYO, ortAnzahl: '', zeitzone2: '', bezeichnung1: '' }, {}],
    ] as [string, Data, Data][])('looks like one set up in the panel: %s', async (_case, written, chosen) => {
        expect(await drawn({ ...written, bindings: [] })).toBe(await drawn(fromPanel(chosen)));
    });

    // Without it, a widget that drew the same whatever its data would pass every case above.
    it('draws what is asked: the example and a named place each differ from nothing', async () => {
        const nothing = await drawn({});

        expect(await drawn(EXAMPLE)).not.toBe(nothing);
        expect(await drawn({ bezeichnung1: 'Home' })).not.toBe(nothing);
        expect(await drawn(TOKYO)).not.toBe(nothing);
    });
});
