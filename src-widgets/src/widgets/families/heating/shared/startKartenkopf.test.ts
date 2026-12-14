/**
 * The Kartenkopf of each Start-Anordnung stands unshortened in every interface language (ADR-0122
 * Nachtrag 2026-11-30, K2; ADR-0123): the characters its plan counts for name and second line are
 * those of the longest default text of all language files.
 *
 * @module widgets/families/heating/shared/startKartenkopf.test
 * @remarks
 * The standard content of a freshly placed widget names no Bezeichnung and no Unterzeile, so the name
 * is the translated type name (the Gerätestatus's fallback for a device without both) and the second
 * line the type's summary at its standard counts: six zones (the Raumübersicht), twelve circuits all
 * belegt (the Fußbodenheizung), one-digit counts of Meldungen and devices (the Servicemeldungen), an
 * actual temperature of „20.9 °C“ (the Verlauf). Boost und Urlaub and the Gerätestatus show no second
 * line without an Unterzeile; the Raumthermostat shows no name without a Bezeichnung, so its
 * Kartenkopf has no text to keep. That the start size holds this Kartenkopf is the roster's check
 * (`startArrangementRoster.test`): each `shows` counts it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { BOOST_HOLIDAY_START_HEAD } from '@/widgets/families/heating/HeatingBoostHolidayCollectionWidget/boostHolidayStages';
import { DEVICE_STATUS_START_HEAD } from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/deviceStatusStages';
import { FLOOR_HEATING_START_HEAD } from '@/widgets/families/heating/HeatingFloorCollectionWidget/floorHeatingStages';
import { HISTORY_START_HEAD } from '@/widgets/families/heating/HeatingHistoryCollectionWidget/historyStages';
import { ROOM_OVERVIEW_START_HEAD } from '@/widgets/families/heating/HeatingRoomOverviewCollectionWidget/roomOverviewStages';
import { SERVICE_MESSAGES_START_HEAD } from '@/widgets/families/heating/HeatingServiceMessagesCollectionWidget/serviceMessagesStages';

import type { KartenkopfLines } from './Kartenkopf';

const I18N_DIR = resolve(__dirname, '../../../../i18n');
const LANGUAGES = readdirSync(I18N_DIR).filter(file => file.endsWith('.json'));
const WORDS = LANGUAGES.map(
    file => JSON.parse(readFileSync(resolve(I18N_DIR, file), 'utf8')) as Record<string, string>,
);

/** A translation with its `%s` filled in order, as the host's `t` fills them. */
const fill = (text: string, ...args: string[]): string => args.reduce((out, arg) => out.replace('%s', arg), text);

/** The longest of a text over all languages, in characters. */
const longest = (textOf: (words: Record<string, string>) => string): number =>
    Math.max(...WORDS.map(words => textOf(words).length));

/** The longer of two texts. */
const longer = (a: string, b: string): string => (a.length >= b.length ? a : b);

describe.each<[string, KartenkopfLines, KartenkopfLines]>([
    [
        'Raumübersicht',
        ROOM_OVERVIEW_START_HEAD,
        {
            name: longest(words => words.heating_room_overview_collection_widget),
            // „6 heating zones · 0 heating“: the heating count is one digit or „1 heating“.
            second: longest(
                words =>
                    `${fill(words.heating_heizzonen, '6')} · ${longer(fill(words.heating_heizen, '0'), words.heating_heizen_eine)}`,
            ),
        },
    ],
    [
        'Fußbodenheizung',
        FLOOR_HEATING_START_HEAD,
        {
            name: longest(words => words.heating_floor_collection_widget),
            second: longest(words => `${fill(words.heating_heizkreise, '12')} · ${fill(words.heating_belegt, '12')}`),
        },
    ],
    [
        'Boost und Urlaub',
        BOOST_HOLIDAY_START_HEAD,
        { name: longest(words => words.heating_boost_holiday_collection_widget) },
    ],
    [
        'Verlauf',
        HISTORY_START_HEAD,
        {
            name: longest(words => words.heating_history_collection_widget),
            second: longest(words => fill(words.heating_verlauf_ist_jetzt, '20.9 °C')),
        },
    ],
    [
        'Gerätestatus',
        DEVICE_STATUS_START_HEAD,
        { name: longest(words => words.heating_device_status_collection_widget) },
    ],
    [
        'Servicemeldungen',
        SERVICE_MESSAGES_START_HEAD,
        {
            name: longest(words => words.heating_service_messages_collection_widget),
            // The summary at one-digit counts, whichever of its forms is the longest.
            second: longest(words =>
                [
                    fill(words.heating_meldungen_an_geraeten, '0', '0'),
                    fill(words.heating_meldungen_an_geraet, '0'),
                    words.heating_meldungen_an_geraet_eine,
                    fill(words.heating_geraete_keine_meldungen, '0'),
                    words.heating_geraet_keine_meldungen,
                ].reduce(longer),
            ),
        },
    ],
])('%s: the Kartenkopf of its Start-Anordnung', (_type, head, expected) => {
    it('reads all eleven language files', () => {
        expect(LANGUAGES).toHaveLength(11);
    });

    it('counts name and second line at the longest default text of all languages', () => {
        expect(head).toEqual(expected);
    });
});
