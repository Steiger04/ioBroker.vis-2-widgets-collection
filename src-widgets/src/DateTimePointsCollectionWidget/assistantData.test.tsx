/**
 * Zeitpunkte as the vis-2 assistant stores them: only what the user asked for, without the defaults of the palette,
 * without the panel's fields to bring a value into its form, and without what picking a data point stores — Deutung,
 * form, comment and unit are left to the Lese-Naht of the entries (ADR-0114, ADR-0131).
 *
 * @module DateTimePointsCollectionWidget/assistantData.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { pointFieldsOf } from '../lib/datetime/pointsFields';
import { paletteInsertData } from '../lib/testing/aiSeams';
import { aiGuideExampleOf } from '../lib/testing/aiGuideExample';
import { setDeviceClock } from '../lib/testing/deviceClock';
import { mountPoints } from '../lib/testing/pointsScene';
import { SIMULATED_IDS, simulatedObject, simulatedValues } from '../lib/testing/simulatedTimes';
import DateTimePointsCollectionWidget from './DateTimePointsCollectionWidget';

type Data = Record<string, unknown>;

/** 14:05 on the Prüftag in Berlin. */
const NOW = Date.parse('2026-09-04T14:05:00+02:00');
const ZONE = 'Europe/Berlin';

beforeEach(() => setDeviceClock(NOW, ZONE));

const Z = SIMULATED_IDS.zeitpunkte;
const R = SIMULATED_IDS.restdauer;
const T = SIMULATED_IDS.trashschedule;

/** The example of the KI-Leitfaden, which the assistant goes by, with a bin and a household appliance. */
const EXAMPLE = aiGuideExampleOf('datetime_points_collection_widget_ai_guide', key =>
    key === 'datenpunkt1' ? T.papier.nextDate : R.min,
);

/** Lets the objects arrive. */
const settle = (): Promise<void> =>
    act(async () => {
        for (let turn = 0; turn < 20; turn++) {
            await Promise.resolve();
        }
    });

/** What the widget draws; React numbers its ids anew for each one. */
async function drawn(data: Data): Promise<string> {
    const { container } = await mountPoints({
        data,
        values: simulatedValues({ at: NOW, zone: ZONE }),
        objects: simulatedObject,
    });
    await settle();
    return container.innerHTML.replace(/«r\w+»|_r_\w+_|:r\w+:/g, 'id');
}

/** The pick of the data point of entry n, as the panel runs it. */
type Pick = (field: unknown, data: Data, change: (data: Data) => void, socket: unknown) => Promise<void>;

/**
 * The same settings made in the panel of a widget from the palette: each data point picked in turn, then the rest
 * chosen — a pick overwrites what belongs to the data point. Names apart: the pick names an unnamed entry after its
 * object, the Lese-Naht never does, so a name stays as chosen.
 */
async function fromPanel(chosen: Data): Promise<Data> {
    let stored = paletteInsertData(DateTimePointsCollectionWidget.getWidgetInfo().visAttrs, chosen);
    for (let n = 1; n <= 99; n++) {
        const id = chosen[`datenpunkt${n}`];
        if (typeof id !== 'string' || !id) {
            continue;
        }
        const field = pointFieldsOf(n).find(({ name }) => name === `datenpunkt${n}`) as unknown as { onChange: Pick };
        await field.onChange(field, { ...stored }, changed => (stored = changed), { getObject: simulatedObject });
        await act(() => vi.runAllTimersAsync());
        if (chosen[`bezeichnung${n}`] === undefined) {
            delete stored[`bezeichnung${n}`];
        }
    }
    return { ...stored, ...chosen };
}

/** The data points alone, numbered from 1. */
const points = (...ids: string[]): Data =>
    Object.fromEntries([['eintragAnzahl', ids.length], ...ids.map((id, index) => [`datenpunkt${index + 1}`, id])]);

describe('Zeitpunkte from the data of the assistant', () => {
    it.each([
        ['nothing', {}, {}],
        ['the example of its KI-Leitfaden', EXAMPLE, EXAMPLE],
        [
            'data points alone: an astro time, a bin, remaining times, an ISO text, a moment in ms, a decoy',
            points(
                SIMULATED_IDS.astro.sunset,
                T.restmuell.nextDate,
                T.next,
                R.min,
                R.hmm,
                Z.iso,
                Z.ms,
                SIMULATED_IDS.koeder.sunset,
            ),
            points(
                SIMULATED_IDS.astro.sunset,
                T.restmuell.nextDate,
                T.next,
                R.min,
                R.hmm,
                Z.iso,
                Z.ms,
                SIMULATED_IDS.koeder.sunset,
            ),
        ],
        [
            'a remaining time with its whole duration and a warning threshold',
            { ...points(R.min), gesamtdauer1: R.gesamt, warnschwelle1: 1, warnschwelle1Einheit: 'h' },
            { ...points(R.min), gesamtdauer1: R.gesamt, warnschwelle1: 1, warnschwelle1Einheit: 'h' },
        ],
        [
            '„since“ with a condition, and the entries by time without the second line',
            {
                ...points(SIMULATED_IDS.seit.fenster, Z.iso),
                bezeichnung1: 'Window',
                deutung1: 'aenderung',
                bedingung1: 'wahr',
                reihenfolge: 'zeit',
                unterzeileZeigen: false,
            },
            {
                ...points(SIMULATED_IDS.seit.fenster, Z.iso),
                bezeichnung1: 'Window',
                deutung1: 'aenderung',
                bedingung1: 'wahr',
                reihenfolge: 'zeit',
                unterzeileZeigen: false,
            },
        ],
        [
            'numbers as text',
            { ...points(R.min, Z.iso), eintragAnzahl: '2', warnschwelle1: '30', inhaltsabstand: '2' },
            { ...points(R.min, Z.iso), warnschwelle1: 30, inhaltsabstand: 2 },
        ],
        [
            'nothing set, spelled out',
            {
                ...points(Z.iso),
                deutung1: null,
                form1: null,
                ausKommentar1: null,
                einheit1: null,
                aufloesung1: null,
                nachAblauf1: null,
                bedingung1: null,
                warnschwelle1: null,
                warnschwelle1Einheit: null,
                reihenfolge: null,
                unterzeileZeigen: null,
                zeitzone: null,
                zeitquelle: '',
            },
            points(Z.iso),
        ],
        [
            'display values no choice has',
            {
                ...points(R.min),
                aufloesung1: 'seconds',
                nachAblauf1: 'done',
                warnschwelle1: 10,
                warnschwelle1Einheit: 'hours',
                reihenfolge: 'time',
                stundenformat: '24h',
                zeitquelle: 'device',
            },
            { ...points(R.min), warnschwelle1: 10 },
        ],
        ['switches as text', { ...points(Z.iso), unterzeileZeigen: 'false' }, points(Z.iso)],
        ['an emptied order', { ...points(Z.iso), reihenfolge: '' }, points(Z.iso)],
    ] as [string, Data, Data][])('look like ones set up in the panel: %s', async (_case, written, chosen) => {
        // The pick runs every timer: before any widget stands, whose beat never ends.
        const panel = await fromPanel(chosen);

        expect(await drawn({ ...written, bindings: [] })).toBe(await drawn(panel));
    });

    // Without it, a widget that drew the same whatever its data would pass every case above.
    it('draws what is asked: the example and data points alone each differ from nothing', async () => {
        const nothing = await drawn({});

        expect(await drawn(EXAMPLE)).not.toBe(nothing);
        expect(await drawn(points(R.min))).not.toBe(nothing);
        expect(await drawn(points(R.min))).not.toBe(await drawn(points(Z.iso)));
    });
});
