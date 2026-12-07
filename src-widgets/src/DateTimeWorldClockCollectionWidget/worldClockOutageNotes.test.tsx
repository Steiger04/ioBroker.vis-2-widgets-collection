/**
 * The Ausfallhinweise of the Weltzeit: what the attribute panel says, under the list, about an Ort whose zone the
 * browser does not know, and what it says about the widget's zone and the server.
 *
 * @module DateTimeWorldClockCollectionWidget/worldClockOutageNotes.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import { setWebServer } from '../lib/testing/webServer';

import type DateTimeWorldClockCollectionWidget from './DateTimeWorldClockCollectionWidget';
import type { DateTimeScene, mountDateTimeWidget as mountDateTimeWidgetOf } from '../lib/testing/dateTimeScene';

let mountDateTimeWidget: typeof mountDateTimeWidgetOf;
let widgetType: typeof DateTimeWorldClockCollectionWidget;

beforeEach(async () => {
    // A page just opened: nothing is known of the server yet.
    vi.resetModules();
    ({ mountDateTimeWidget } = await import('../lib/testing/dateTimeScene'));
    ({ default: widgetType } = await import('./DateTimeWorldClockCollectionWidget'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** A Weltzeit on the canvas of the editor, its data as stored. */
const mountEdited = (data: Record<string, unknown>): ReturnType<typeof mountDateTimeWidgetOf> =>
    mountDateTimeWidget(widgetType, { data, stored: data, editMode: true } satisfies DateTimeScene);

/** What the panel says under the list of Orte. */
const placesNote = (selectedWidgets?: string[]): (() => string | undefined) =>
    panelNote(widgetType, 'orte', selectedWidgets);

/** The line of Ort n. */
const line = (n: number, name: string, zone: string): string =>
    `datetime_ausfall_zeile(datetime_ort_benannt(${n}|${name})|datetime_ausfall_zone(${zone}))`;

describe('the note on the Orte', () => {
    it('names each Ort whose zone the browser does not know, by number and effective name, after 5 s', async () => {
        const note = placesNote();
        await mountEdited({
            ortAnzahl: 4,
            zeitzone1: 'Asia/Tokyo',
            zeitzone2: 'Europe/Berln',
            bezeichnung3: 'Oma',
            zeitzone3: 'Mars',
        });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe([line(2, 'Berln', 'Europe/Berln'), line(3, 'Oma', 'Mars')].join('\n'));
    });

    it('names at most five Orte, then how many more', async () => {
        const note = placesNote();
        await mountEdited({
            ortAnzahl: 8,
            ...Object.fromEntries(Array.from({ length: 8 }, (_one, index) => [`zeitzone${index + 1}`, 'Mars'])),
        });
        await pass(5000);

        expect(note()?.split('\n')).toEqual([
            ...[1, 2, 3, 4, 5].map(n => line(n, 'Mars', 'Mars')),
            'datetime_und_weitere(3)',
        ]);
    });

    it('waits while one types: 5 s after the last change of the zone', async () => {
        const note = placesNote();
        const { update } = await mountEdited({ ortAnzahl: 1, zeitzone1: 'Europe/B' });
        await pass(3000);
        await update({
            data: { ortAnzahl: 1, zeitzone1: 'Europe/Be' },
            stored: { ortAnzahl: 1, zeitzone1: 'Europe/Be' },
        });
        await pass(4999);
        expect(note()).toBeUndefined();

        await pass(1);
        expect(note()).toBe(line(1, 'Be', 'Europe/Be'));
    });

    it('goes once the zone is known', async () => {
        const note = placesNote();
        const { update } = await mountEdited({ ortAnzahl: 1, zeitzone1: 'Europe/Berln' });
        await pass(5000);
        expect(note()).toBeDefined();

        const data = { ortAnzahl: 1, zeitzone1: 'Europe/Berlin' };
        await update({ data, stored: data });
        expect(note()).toBeUndefined();
    });

    it.each<[string, Record<string, unknown>]>([
        ['an Ort without a zone of its own', { ortAnzahl: 1 }],
        ['an old name the browser takes', { ortAnzahl: 1, zeitzone1: 'US/Eastern' }],
        ['a zone without a principal place', { ortAnzahl: 1, zeitzone1: 'UTC' }],
        ['the widget’s own unknown zone', { ortAnzahl: 1, zeitzone: 'Europe/Berln' }],
    ])('says nothing about %s', async (_case, data) => {
        const note = placesNote();
        await mountEdited(data);
        await pass(10_000);

        expect(note()).toBeUndefined();
    });

    it('is silent while several widgets are selected', async () => {
        const note = placesNote(['w000001', 'w000002']);
        await mountEdited({ ortAnzahl: 1, zeitzone1: 'Mars' });
        await pass(5000);

        expect(note()).toBeUndefined();
    });
});

describe('the notes on the zone and the server of the Weltzeit', () => {
    it('keeps the first sentence on an unknown zone and says what the Orte show', async () => {
        const note = panelNote(widgetType, 'zeitzone');
        await mountEdited({ zeitzone: 'Europe/Berln' });
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_zone(Europe/Berln) datetime_ausfall_zone_folge_weltzeit');
    });

    it('says what the Tagesblick says while the server has not answered', async () => {
        setWebServer({ reachable: false });
        const note = panelNote(widgetType, 'zeitquelle');
        await mountEdited({ zeitquelle: 'server' });
        await pass(5000);

        expect(note()).toBe('datetime_ausfall_server_ohne_zeit datetime_ausfall_server_ohne_zeit_folge');
    });
});
