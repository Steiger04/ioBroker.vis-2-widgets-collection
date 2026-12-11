/**
 * A Sonne & Mond as the vis-2 assistant stores it: only what the user asked for, without the defaults of the palette
 * (ADR-0114) — the moon, its cycle and the compass with the Hausdrehung look like one set up in the panel.
 *
 * @module DateTimeSunMoonCollectionWidget/assistantData.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { mountSunMoon } from '../lib/testing/sunMoonScene';
import DateTimeSunMoonCollectionWidget from './DateTimeSunMoonCollectionWidget';

beforeEach(() => setDeviceClock());

/** What the widget draws; React numbers its ids anew for each one. */
async function drawn(data: Record<string, unknown>): Promise<string> {
    const { container } = await mountSunMoon({ data, box: { width: 520, height: 520 } });
    return container.innerHTML.replace(/«r\w+»|_r_\w+_|:r\w+:/g, 'id');
}

/** The same settings made in the panel of a widget from the palette. */
const fromPanel = (data: Record<string, unknown>): Record<string, unknown> =>
    paletteInsertData(DateTimeSunMoonCollectionWidget.getWidgetInfo().visAttrs, data);

/** The example of the KI-Leitfaden, which the assistant goes by. */
const EXAMPLE = aiGuideExampleOf('datetime_sun_moon_collection_widget_ai_guide', () => undefined);

const COMPASS = { darstellung: 'kompass' };

describe('a Sonne & Mond from the data of the assistant', () => {
    it.each([
        ['nothing', {}, {}],
        ['the example of its KI-Leitfaden', EXAMPLE, EXAMPLE],
        ['the cycle', { darstellung: 'mondzyklus' }, { darstellung: 'mondzyklus' }],
        ['the compass', COMPASS, COMPASS],
        [
            'the compass of a house facing south-east',
            { ...COMPASS, hausDrehung: 135 },
            { ...COMPASS, hausDrehung: 135 },
        ],
        // The Hausdrehung acts on the compass alone: the panel hides it with the other Darstellungen.
        ['a Hausdrehung beside the moon', { hausDrehung: 90 }, {}],
        [
            'numbers as text and texts as numbers',
            { ...COMPASS, hausDrehung: '135', standortBreite: 48.14, standortLaenge: 11.58 },
            { ...COMPASS, hausDrehung: 135, standortBreite: '48.14', standortLaenge: '11.58' },
        ],
        [
            'nothing set, spelled out',
            { darstellung: null, hausDrehung: null, zeitzone: null, zeitquelle: '', datumsmuster: null },
            {},
        ],
        [
            'values no choice has',
            { darstellung: 'moon', stundenformat: '24h', datumsformat: 'long', zeitquelle: 'device' },
            {},
        ],
        ['emptied choices and numbers', { darstellung: '', hausDrehung: '' }, {}],
    ] as [string, Record<string, unknown>, Record<string, unknown>][])(
        'looks like one set up in the panel: %s',
        async (_case, written, chosen) => {
            expect(await drawn({ ...written, bindings: [] })).toBe(await drawn(fromPanel(chosen)));
        },
    );

    // Without it, a widget that drew the same whatever its data would pass every case above.
    it('draws what is asked: the example, the cycle, the compass and its Hausdrehung each differ', async () => {
        const nothing = await drawn({});
        const compass = await drawn(COMPASS);

        expect(await drawn(EXAMPLE)).not.toBe(nothing);
        expect(await drawn({ darstellung: 'mondzyklus' })).not.toBe(nothing);
        expect(compass).not.toBe(nothing);
        expect(await drawn({ ...COMPASS, hausDrehung: 135 })).not.toBe(compass);
    });
});
