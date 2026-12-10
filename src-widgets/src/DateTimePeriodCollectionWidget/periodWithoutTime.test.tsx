/**
 * The Zeitraum without a time that could be wrong (ADR-0143 no. 6, ADR-0138 Nachtrag „the Lagezeile without a known
 * now“, ADR-0137): without a known now the Lagen that need no clock stay — ungültig with its cause, nicht gesetzt,
 * aus —, the others show „–“ after the family's wait (empty while loading), the bar has no now mark; Kalendertage
 * of the form `tag` and Zeitpunkte need the zone only, so they stay while only the server is silent. Without a zone
 * they show „–“ with the Stellmeldung „Zeitzone unbekannt“, Datumsmuster and Tageszeiten stay. The size follows none
 * of it; the panel's second sentences on zone and server are the Zeitraum's.
 *
 * @module DateTimePeriodCollectionWidget/periodWithoutTime.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { panelNote } from '../lib/testing/panelNote';
import { setWebServer } from '../lib/testing/webServer';

import type DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';
import type {
    DateTimeScene,
    MountedDateTimeWidget,
    mountDateTimeWidget as mountDateTimeWidgetOf,
} from '../lib/testing/dateTimeScene';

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
const AKTIV = `${P}.zeitraum.aktiv`;
const SECOND = 1000;

// The Stellfläche's content area at its size of Maßstab 1.
installDialogBoxObserver({ box: () => ({ width: 348, height: 600 }) });

/** A zone the browser does not know. */
const UNKNOWN = 'Mars/Olympus_Mons';

/** A page just opened: nothing is known of the server yet. */
let mountDateTimeWidget: typeof mountDateTimeWidgetOf;
let widgetType: typeof DateTimePeriodCollectionWidget;

beforeEach(async () => {
    vi.resetModules();
    ({ mountDateTimeWidget } = await import('../lib/testing/dateTimeScene'));
    ({ default: widgetType } = await import('./DateTimePeriodCollectionWidget'));
    setDeviceClock();
});

afterEach(() => {
    document.body.innerHTML = '';
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The reported states: each value with its `ts` and `lc`. */
const reported = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, PRUEFMOMENT - 60_000],
            [`${id}.lc`, PRUEFMOMENT - 60_000],
        ]),
    );

/** A Zeitraum of an Art with Von and Bis in one form and type, reporting these values, with more data. */
const period = (
    art: string,
    form: string,
    type: string,
    [von, bis]: readonly [unknown, unknown],
    data: Record<string, unknown> = {},
): DateTimeScene => ({
    lang: 'en',
    data: {
        art,
        von: VON,
        vonObject: { _id: VON, type, write: true },
        vonForm: form,
        bis: BIS,
        bisObject: { _id: BIS, type, write: true },
        bisForm: form,
        ...data,
    },
    values: reported({ [VON]: von, [BIS]: bis }),
});

/** Midnight of a day in Berlin, as the form `tag` stores it. */
const midnight = (iso: string): number => Date.parse(`${iso}T00:00:00+02:00`);

/** Each Art in a form that needs the zone, and one that does not. */
const POINTS = period('zeitpunkte', 'iso', 'string', ['2026-09-04T13:00:00Z', '2026-09-04T15:00:00Z']);
const TAG = period('kalendertage', 'tag', 'number', [midnight('2026-09-08'), midnight('2026-09-10')]);
const DATES = period('kalendertage', 'YYYY-MM-DD', 'string', ['2026-09-03', '2026-09-05']);
const TIMES = period('tageszeiten', 'HH:mm', 'string', ['22:00', '06:00']);

/** The scene with more data. */
const withData = (scene: DateTimeScene, data: Record<string, unknown>): DateTimeScene => ({
    ...scene,
    data: { ...scene.data, ...data },
});

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> => mountDateTimeWidget(widgetType, scene);

const lageOf = (widget: MountedDateTimeWidget): string[] =>
    [...widget.container.querySelectorAll('[data-period-lage] > *')].map(part => seenText(part));
/** The values of the fields, without their captions. */
const fieldsOf = (widget: MountedDateTimeWidget): string[] =>
    [...widget.container.querySelectorAll('[data-period-field]')].map(field =>
        seenText(field).replace(/^datetime_stellwert_(von|bis)/, ''),
    );
const markOf = (widget: MountedDateTimeWidget): Element | null => widget.container.querySelector('[data-period-mark]');

/** How the Zeitraum lays itself out: stage and the size of every text. */
const layoutOf = (widget: MountedDateTimeWidget): string[] => [
    widget.container.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage') ?? '',
    ...[...widget.container.querySelectorAll<HTMLElement>('[data-period-lage] *, [data-period-field] *')]
        .filter(part => part.childElementCount === 0)
        .map(part => `${getComputedStyle(part).fontSize} ${getComputedStyle(part).lineHeight}`),
    `${widget.container.querySelectorAll('[data-period-bar]').length} bar`,
];

describe('the Zeitraum before the server has answered', { timeout: 20_000 }, () => {
    const silent = (scene: DateTimeScene): Promise<MountedDateTimeWidget> => {
        setWebServer({ reachable: false });
        return mount(withData(scene, { zeitquelle: 'server' }));
    };

    it('leaves läuft, geplant and vorbei empty while it waits, then „–“; Zeitpunkte and `tag` show their values', async () => {
        for (const scene of [POINTS, TAG, DATES]) {
            const widget = await silent(scene);
            expect(lageOf(widget)).toEqual(['', '']);
            await pass(5 * SECOND);

            expect(lageOf(widget)).toEqual(['–', '']);
            expect(fieldsOf(widget).every(text => text !== '' && text !== '–')).toBe(true);
            document.body.innerHTML = '';
        }
    });

    it('keeps ungültig with its cause and aus, which need no clock', async () => {
        const invalid = await silent(
            period('zeitpunkte', 'iso', 'string', ['2026-09-04T15:00:00Z', '2026-09-04T13:00:00Z']),
        );
        expect(lageOf(invalid)).toEqual(['datetime_lage_ungueltig', 'datetime_ursache_bis_vor_von']);
        document.body.innerHTML = '';

        const off = await silent({
            ...withData(POINTS, { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'boolean', write: true } }),
            values: { ...POINTS.values, ...reported({ [AKTIV]: false }) },
        });
        expect(lageOf(off)[0]).toBe('datetime_lage_aus');
    });

    it('draws the bar without its now mark', async () => {
        const widget = await silent(DATES);
        await pass(5 * SECOND);

        expect(widget.container.querySelector('[data-period-bar]')).not.toBeNull();
        expect(markOf(widget)).toBeNull();
    });

    it('shows the Lage once the server has answered', async () => {
        const server = setWebServer({ reachable: false });
        const widget = await mount(withData(DATES, { zeitquelle: 'server' }));
        await pass(5 * SECOND);
        server.reachable = true;
        await pass(61 * SECOND);

        expect(lageOf(widget)[0]).toMatch(/^datetime_lage_laeuft\(/);
        expect(markOf(widget)).not.toBeNull();
    });
});

describe('the Zeitraum in a zone the browser does not know', { timeout: 20_000 }, () => {
    const unknown = async (scene: DateTimeScene): Promise<MountedDateTimeWidget> => {
        const widget = await mount(withData(scene, { zeitzone: UNKNOWN }));
        await pass(5 * SECOND);
        return widget;
    };

    it('shows „–“ for Zeitpunkte and Kalendertage of the form `tag`, with the Stellmeldung „Zeitzone unbekannt“', async () => {
        for (const scene of [POINTS, TAG]) {
            const widget = await unknown(scene);

            expect(fieldsOf(widget)).toEqual(['–', '–']);
            expect(lageOf(widget)).toEqual(['–', 'datetime_stellmeldung_zeitzone_unbekannt']);
            document.body.innerHTML = '';
        }
    });

    it('keeps Datumsmuster and Tageszeiten, without a Lage and without a Stellmeldung', async () => {
        const dates = await unknown(DATES);
        expect(fieldsOf(dates).every(text => text !== '' && text !== '–')).toBe(true);
        expect(lageOf(dates)).toEqual(['–', '']);
        document.body.innerHTML = '';

        const times = await unknown(TIMES);
        expect(fieldsOf(times).every(text => text !== '' && text !== '–')).toBe(true);
        expect(lageOf(times)).toEqual(['–', '']);
    });

    it('puts the cause of ungültig before „Zeitzone unbekannt“, and says it beside aus', async () => {
        const invalid = await unknown(period('zeitpunkte', 'iso', 'string', ['2026-09-04T15:00:00Z', 'gestern']));
        expect(lageOf(invalid)).toEqual(['datetime_lage_ungueltig', 'datetime_ursache_bis_unlesbar']);
        document.body.innerHTML = '';

        const off = await unknown({
            ...withData(POINTS, { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'boolean', write: true } }),
            values: { ...POINTS.values, ...reported({ [AKTIV]: false }) },
        });
        expect(lageOf(off)).toEqual(['datetime_lage_aus', 'datetime_stellmeldung_zeitzone_unbekannt']);
    });
});

describe('the Zeitraum while its bound zone loads', { timeout: 20_000 }, () => {
    /** The host puts an empty text where the binding has no value yet. */
    const loading = (scene: DateTimeScene): DateTimeScene => ({
        ...withData(scene, { zeitzone: '' }),
        stored: { zeitzone: '{0_userdata.0.zone}' },
    });

    it('leaves Zeitpunkte and `tag` empty at most 5 s, then „–“ with „Zeitzone unbekannt“', async () => {
        for (const scene of [POINTS, TAG]) {
            const widget = await mount(loading(scene));
            expect(fieldsOf(widget)).toEqual(['', '']);
            expect(lageOf(widget)).toEqual(['', '']);

            await pass(4_900);
            expect(fieldsOf(widget)).toEqual(['', '']);
            await pass(100);

            expect(fieldsOf(widget)).toEqual(['–', '–']);
            expect(lageOf(widget)).toEqual(['–', 'datetime_stellmeldung_zeitzone_unbekannt']);
            document.body.innerHTML = '';
        }
    });

    it('leaves the hint line of the Stellfläche empty while the zone loads, then says „Zeitzone unbekannt“', async () => {
        const widget = await mount(loading(POINTS));
        await act(async () => {
            widget.container.querySelector<HTMLElement>('[data-period-field="von"]')!.click();
            await Promise.resolve();
        });
        const hint = (): string => document.querySelector('[data-period-hint-text]')?.textContent ?? '';

        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        expect(hint()).toBe('');
        await pass(5_000);
        expect(hint()).toBe('datetime_stellmeldung_zeitzone_unbekannt');
    });

    it('takes the zone once it arrives', async () => {
        const widget = await mount(loading(POINTS));

        await widget.update({ data: { ...POINTS.data, zeitzone: 'Europe/Berlin' } });

        expect(fieldsOf(widget).every(text => text !== '' && text !== '–')).toBe(true);
        expect(lageOf(widget)[0]).toMatch(/^datetime_lage_geplant\(/);
    });
});

describe('the size of the Zeitraum without a time', { timeout: 20_000 }, () => {
    it('stays as it is with a time: unknown zone, loading zone and server before its answer', async () => {
        const known = layoutOf(await mount(POINTS));
        document.body.innerHTML = '';

        const unknown = await mount(withData(POINTS, { zeitzone: UNKNOWN }));
        await pass(5 * SECOND);
        expect(layoutOf(unknown)).toEqual(known);
        document.body.innerHTML = '';

        const loading = await mount({ ...withData(POINTS, { zeitzone: '' }), stored: { zeitzone: '{z}' } });
        expect(layoutOf(loading)).toEqual(known);
        document.body.innerHTML = '';

        setWebServer({ reachable: false });
        const silent = await mount(withData(POINTS, { zeitquelle: 'server' }));
        await pass(5 * SECOND);
        expect(layoutOf(silent)).toEqual(known);
    });
});

describe('the notes on the zone and the server of the Zeitraum', () => {
    it('says on an unknown zone that there is no Lage and what cannot be set', async () => {
        const note = panelNote(widgetType, 'zeitzone');
        await mount({ ...withData(POINTS, { zeitzone: UNKNOWN }), editMode: true });
        await pass(5 * SECOND);

        expect(note()).toBe(`datetime_ausfall_zone_zeitraum(${UNKNOWN})`);
    });

    it('says while the server has not answered that there is no Lage, nothing more', async () => {
        setWebServer({ reachable: false });
        const note = panelNote(widgetType, 'zeitquelle');
        await mount({ ...withData(POINTS, { zeitquelle: 'server' }), editMode: true });
        await pass(5 * SECOND);

        expect(note()).toBe('datetime_ausfall_server_ohne_zeit_zeitraum');
    });
});
