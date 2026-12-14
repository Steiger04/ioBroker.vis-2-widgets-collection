/**
 * The Zeitraum shows its Lage, Von and Bis (ADR-0137, ADR-0138 with its Nachtrag, ADR-0143): the Lagezeile with its
 * second part, the fields with the reported values for all three Arten, the Bezeichnung as the top line, and
 * nicht gesetzt and unlesbar with their cause. At the widget seam: the family's scene with the widget class.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/period.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element | null | undefined): string => {
    if (!element) {
        return '';
    }
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.von`;
const BIS = `${P}.zeitraum.bis`;
const TAGE = `${P}.zeitraum.wochentage`;
const AKTIV = `${P}.zeitraum.aktiv`;

/** The reported states: each value with its `ts` and `lc`. */
const reported = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, PRUEFMOMENT - 60_000],
            [`${id}.lc`, PRUEFMOMENT - 60_000],
        ]),
    );

/** The data of a Zeitraum with Von and Bis of an Art, both in one form and type. */
const ends = (art: string, form: string, type: string): Record<string, unknown> => ({
    art,
    von: VON,
    vonObject: { _id: VON, type, write: true },
    vonForm: form,
    bis: BIS,
    bisObject: { _id: BIS, type, write: true },
    bisForm: form,
});

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang: 'en', ...scene });

const lageOf = (widget: MountedDateTimeWidget): string[] =>
    [...widget.container.querySelectorAll('[data-period-lage] > *')].map(part => seenText(part));
const fieldsOf = (widget: MountedDateTimeWidget): string[] =>
    [...widget.container.querySelectorAll('[data-period-field]')].map(field => seenText(field));

/** Lets the test's clock run. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('the Lagezeile of the three Arten', () => {
    it('says a Zeitraum of Kalendertage runs to its Bis day, and how long it still runs', async () => {
        const widget = await mount({
            data: ends('kalendertage', 'YYYY-MM-DD', 'string'),
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        });

        expect(lageOf(widget)).toEqual(['Running until Sat, Sep 5', '1 day left']);
        expect(fieldsOf(widget)).toEqual(['FromThu, Sep 3', 'UntilSat, Sep 5']);
    });

    it('says when a Zeitraum of Zeitpunkte is planned, how far ahead and how long', async () => {
        const widget = await mount({
            data: { ...ends('zeitpunkte', 'iso', 'string'), stundenformat: 'h24' },
            values: reported({ [VON]: '2026-09-04T14:00:00Z', [BIS]: '2026-09-04T17:00:00Z' }),
        });

        expect(lageOf(widget)).toEqual(['Planned from Fri, Sep 4, 16:00', 'in 1 hr 55 min · 3 hr']);
        expect(fieldsOf(widget)).toEqual(['FromFri, Sep 4, 16:00', 'UntilFri, Sep 4, 19:00']);
    });

    it('says a past Zeitraum is over, and when it ended', async () => {
        const widget = await mount({
            data: { ...ends('zeitpunkte', 'timestamp', 'number'), stundenformat: 'h24' },
            values: reported({ [VON]: Date.parse('2026-09-02T08:00:00Z'), [BIS]: Date.parse('2026-09-03T08:00:00Z') }),
        });

        expect(lageOf(widget)).toEqual(['Over', 'ended Thu, Sep 3, 10:00']);
    });

    it('adds the Wochentage to Tageszeiten: planned for tonight on Mo–Fr', async () => {
        const widget = await mount({
            data: {
                ...ends('tageszeiten', 'HH:mm', 'string'),
                stundenformat: 'h24',
                wochentage: TAGE,
                wochentageObject: { _id: TAGE, type: 'string', write: true },
            },
            values: reported({ [VON]: '22:00', [BIS]: '06:00', [TAGE]: '[1,2,3,4,5]' }),
            system: { firstDayOfWeek: 'monday' },
        });

        expect(lageOf(widget)).toEqual(['Planned from 22:00 · Mon–Fri', 'in 7 hr 55 min · 8 hr']);
        expect(fieldsOf(widget)).toEqual(['From22:00', 'Until06:00']);
    });

    it('says „every day“ for Tageszeiten without Wochentage, and runs 22–6 on through midnight', async () => {
        setDeviceClock(Date.parse('2026-09-04T21:59:00Z'));
        const widget = await mount({
            data: { ...ends('tageszeiten', 'HH:mm', 'string'), stundenformat: 'h24' },
            values: reported({ [VON]: '22:00', [BIS]: '06:00' }),
        });

        expect(lageOf(widget)).toEqual(['Running until 06:00 · every day', '6 hr 1 min left']);
        await pass(60_000);
        expect(lageOf(widget)).toEqual(['Running until 06:00 · every day', '6 hr left']);
    });

    it('says „Off“ while a bound Aktiv is off', async () => {
        const widget = await mount({
            data: {
                ...ends('tageszeiten', 'HH:mm', 'string'),
                aktiv: AKTIV,
                aktivObject: { _id: AKTIV, type: 'boolean', write: true },
            },
            values: reported({ [VON]: '22:00', [BIS]: '06:00', [AKTIV]: false }),
        });

        expect(lageOf(widget)).toEqual(['Off', '']);
    });
});

describe('nicht gesetzt and unlesbar, per form, with their cause', () => {
    const FORMS: readonly [string, string, string, unknown][] = [
        ['kalendertage', 'YYYY-MM-DD', 'string', '2026-09-03'],
        ['kalendertage', 'tag', 'number', Date.parse('2026-09-03T00:00:00Z')],
        ['tageszeiten', 'HH:mm', 'string', '22:00'],
        ['tageszeiten', 'minuten', 'number', 1320],
        ['zeitpunkte', 'iso', 'string', '2026-09-04T14:00:00Z'],
        ['zeitpunkte', 'timestamp', 'number', Date.parse('2026-09-04T14:00:00Z')],
    ];

    it.each(FORMS)('says „Not set“ for an empty end of %s in %s', async (art, form, type, value) => {
        const widget = await mount({ data: ends(art, form, type), values: reported({ [VON]: value, [BIS]: null }) });

        expect(lageOf(widget)).toEqual(['Not set', '']);
        expect(fieldsOf(widget)[1]).toBe('UntilNot set');
    });

    it.each(FORMS)(
        'says „Invalid“ with its cause for an unreadable end of %s in %s',
        async (art, form, type, value) => {
            const widget = await mount({
                data: ends(art, form, type),
                values: reported({ [VON]: 'soon', [BIS]: value }),
            });

            expect(lageOf(widget)).toEqual(['Invalid', 'From unreadable']);
            expect(fieldsOf(widget)[0]).toBe('From–');
        },
    );

    it('names Bis as the cause where only Bis does not read, and Bis before Von', async () => {
        const unreadable = await mount({
            data: ends('kalendertage', 'YYYY-MM-DD', 'string'),
            values: reported({ [VON]: '2026-09-03', [BIS]: 'bald' }),
        });
        expect(lageOf(unreadable)).toEqual(['Invalid', 'Until unreadable']);

        const before = await mount({
            data: ends('kalendertage', 'YYYY-MM-DD', 'string'),
            values: reported({ [VON]: '2026-09-05', [BIS]: '2026-09-03' }),
        });
        expect(lageOf(before)).toEqual(['Invalid', 'Until lies before From']);
    });

    it('names equal Tageszeiten', async () => {
        const widget = await mount({
            data: ends('tageszeiten', 'HH:mm', 'string'),
            values: reported({ [VON]: '10:00', [BIS]: '10:00' }),
        });

        expect(lageOf(widget)).toEqual(['Invalid', 'From and Until are the same']);
    });

    it('takes a form that does not fit the type of the data point as unreadable', async () => {
        const widget = await mount({
            data: ends('tageszeiten', 'minuten', 'string'),
            values: reported({ [VON]: '1320', [BIS]: '360' }),
        });

        expect(lageOf(widget)).toEqual(['Invalid', 'From unreadable']);
    });

    it('takes an Art this version does not know as unreadable', async () => {
        const widget = await mount({
            data: ends('wochen', 'YYYY-MM-DD', 'string'),
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        });

        expect(lageOf(widget)).toEqual(['Invalid', 'From unreadable']);
    });

    it('shows unreadable Wochentage as „On no day“ with the message „Weekdays unreadable“', async () => {
        const widget = await mount({
            data: {
                ...ends('tageszeiten', 'HH:mm', 'string'),
                wochentage: TAGE,
                wochentageObject: { _id: TAGE, type: 'string', write: true },
            },
            values: reported({ [VON]: '22:00', [BIS]: '06:00', [TAGE]: 'Mo-Fr' }),
        });

        expect(lageOf(widget)).toEqual(['On no day', 'Weekdays unreadable']);
    });

    it("stays empty while an end loads, and says „Not set“ after the family's five seconds", async () => {
        const widget = await mount({ data: ends('kalendertage', 'YYYY-MM-DD', 'string'), values: {} });

        expect(lageOf(widget)).toEqual(['', '']);
        await pass(5000);
        expect(lageOf(widget)).toEqual(['Not set', '']);
    });

    it('says „Not set“ for a freshly placed Zeitraum without data points', async () => {
        const widget = await mount({ data: {} });

        expect(lageOf(widget)).toEqual(['Not set', '']);
    });
});

describe('without a known now', () => {
    it('keeps the Lagen that need no clock, and shows „–“ for the others', async () => {
        const invalid = await mount({
            data: { ...ends('tageszeiten', 'HH:mm', 'string'), zeitzone: 'Mars/Olympus' },
            values: reported({ [VON]: '10:00', [BIS]: '10:00' }),
        });
        expect(lageOf(invalid)).toEqual(['Invalid', 'From and Until are the same']);

        const valid = await mount({
            data: { ...ends('tageszeiten', 'HH:mm', 'string'), zeitzone: 'Mars/Olympus' },
            values: reported({ [VON]: '22:00', [BIS]: '06:00' }),
        });
        // Empty while the zone is awaited, „–“ after the family's five seconds.
        expect(lageOf(valid)).toEqual(['', '']);
        await pass(5000);
        expect(lageOf(valid)).toEqual(['–', '']);
    });
});

describe('the Bezeichnung', () => {
    it('is the top line of the content', async () => {
        const widget = await mount({
            data: { ...ends('kalendertage', 'YYYY-MM-DD', 'string'), bezeichnung: 'Urlaub' },
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05' }),
        });
        const name = widget.container.querySelector('[data-period-name]');

        expect(name?.textContent).toBe('Urlaub');
        expect(name?.compareDocumentPosition(widget.container.querySelector('[data-period-lage]')!)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });

    it('is left out without a name', async () => {
        const widget = await mount({ data: ends('kalendertage', 'YYYY-MM-DD', 'string') });

        expect(widget.container.querySelector('[data-period-name]')).toBeNull();
    });
});
