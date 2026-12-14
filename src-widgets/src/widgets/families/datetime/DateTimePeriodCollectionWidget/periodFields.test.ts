/**
 * The fields of the Zeitraum (spec „Was gespeichert wird“, ADR-0142): the groups of the family, its defaults in one
 * list against the definitions, the visibility of every field by the raw data — a bound `art` leaves everything
 * visible —, and the change of the Art, which prefills `vonForm`/`bisForm` anew from the stored objects.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodFields.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WidgetData } from '@iobroker/types-vis-2';

import { periodFieldGroups, readPeriodData } from './periodFields';

interface Field {
    name: string;
    type?: string;
    label?: string;
    default?: unknown;
    hidden?: (data: WidgetData) => boolean;
    onChange?: (field: unknown, data: WidgetData, changeData: (data: WidgetData) => void, socket: unknown) => unknown;
}

const GROUPS = periodFieldGroups();
const fieldsOf = (group: string): Field[] => GROUPS.find(({ name }) => name === group)?.fields as Field[];
const allFields = (): Field[] => GROUPS.flatMap(({ fields }) => fields as Field[]);
const fieldOf = (name: string): Field => allFields().find(field => field.name === name)!;

/** Whether a field shows for raw data. */
const shows = (name: string, data: WidgetData): boolean => !fieldOf(name).hidden?.(data);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('the fields of the Zeitraum', () => {
    it('stand in the groups of the family: common, the Zeitraum, the time, the display', () => {
        expect(GROUPS.map(({ name, label }) => [name, label])).toEqual([
            ['common', undefined],
            ['range', 'datetime_group_range'],
            ['clock', 'datetime_group_time'],
            ['display', 'datetime_group_display'],
        ]);
    });

    it('lead `common` with the KI-Leitfaden', () => {
        expect(fieldsOf('common')[0]).toMatchObject({
            name: 'aiGuide',
            label: 'datetime_period_collection_widget_ai_guide',
        });
    });

    it('put the own group in the order of the spec: name, Art, each Stellwert with form and note, options, Platzhinweis', () => {
        expect(fieldsOf('range').map(({ name }) => name)).toEqual([
            'bezeichnung',
            'art',
            'von',
            'vonForm',
            'hinweis:von',
            'bis',
            'bisForm',
            'hinweis:bis',
            'wochentage',
            'wochentageForm',
            'hinweis:wochentage',
            'aktiv',
            'hinweis:aktiv',
            'minutenschritt',
            'dauerPillenZeigen',
            'vergangenheitSperren',
            'beimAendernEinschalten',
            'onlyDisplay',
            'hinweis:platzZeitraum',
        ]);
        expect(fieldsOf('clock').map(({ name }) => name)).toEqual([
            'stundenformat',
            'zeitzone',
            'hinweis:zeitzone',
            'zeitquelle',
            'hinweis:zeitquelle',
        ]);
        expect(fieldsOf('display').map(({ name }) => name)).toEqual(['ansicht', 'inhaltsabstand']);
    });

    it('read every field with a default as set: the list matches the definitions, each group has one', () => {
        const preset = GROUPS.filter(({ name }) => name !== 'common')
            .flatMap(({ fields }) => fields as Field[])
            .filter(field => 'default' in field);

        expect(preset.map(({ name }) => name).sort()).toEqual(
            [
                'art',
                'minutenschritt',
                'dauerPillenZeigen',
                'vergangenheitSperren',
                'beimAendernEinschalten',
                'onlyDisplay',
                'stundenformat',
                'zeitzone',
                'zeitquelle',
                'ansicht',
                'inhaltsabstand',
            ].sort(),
        );
        for (const group of GROUPS.filter(({ name }) => name !== 'common')) {
            expect((group.fields as Field[]).some(field => 'default' in field)).toBe(true);
        }
        expect(readPeriodData({})).toMatchObject({
            art: 'kalendertage',
            minutenschritt: '5',
            dauerPillenZeigen: true,
            vergangenheitSperren: false,
            beimAendernEinschalten: false,
            onlyDisplay: false,
            stundenformat: 'sprache',
            zeitzone: '',
            zeitquelle: 'geraet',
            ansicht: 'voll',
            inhaltsabstand: 1.5,
        });
    });

    it('reads an unknown value of an operating option as its default, and keeps an unknown Art as it is', () => {
        expect(
            readPeriodData({ minutenschritt: '7', dauerPillenZeigen: 'ja', vergangenheitSperren: 2, art: 'wochen' }),
        ).toMatchObject({ minutenschritt: '5', dauerPillenZeigen: true, vergangenheitSperren: false, art: 'wochen' });
    });
});

describe('the visibility of the fields by the raw data', () => {
    const KALENDERTAGE = {};
    const TAGESZEITEN = { art: 'tageszeiten' };
    const ZEITPUNKTE = { art: 'zeitpunkte' };
    const BOUND_ART = { art: '{0_userdata.0.art}' };

    it('shows the Wochentage only for Tageszeiten', () => {
        expect(shows('wochentage', KALENDERTAGE)).toBe(false);
        expect(shows('wochentage', ZEITPUNKTE)).toBe(false);
        expect(shows('wochentage', TAGESZEITEN)).toBe(true);
    });

    it('shows the form of the Wochentage only for Tageszeiten, and only with a bound id', () => {
        const bound = { wochentage: '0_userdata.0.tage' };
        expect(shows('wochentageForm', { ...KALENDERTAGE, ...bound })).toBe(false);
        expect(shows('wochentageForm', { ...ZEITPUNKTE, ...bound })).toBe(false);
        expect(shows('wochentageForm', TAGESZEITEN)).toBe(false);
        expect(shows('wochentageForm', { ...TAGESZEITEN, ...bound })).toBe(true);
        expect(shows('wochentageForm', { ...BOUND_ART, ...bound })).toBe(true);
    });

    it('shows the Minutenschritt and the Stundenformat but for Kalendertage', () => {
        for (const name of ['minutenschritt', 'stundenformat']) {
            expect(shows(name, KALENDERTAGE)).toBe(false);
            expect(shows(name, TAGESZEITEN)).toBe(true);
            expect(shows(name, ZEITPUNKTE)).toBe(true);
        }
    });

    it('shows „Vergangenheit sperren“ but for Tageszeiten', () => {
        expect(shows('vergangenheitSperren', KALENDERTAGE)).toBe(true);
        expect(shows('vergangenheitSperren', ZEITPUNKTE)).toBe(true);
        expect(shows('vergangenheitSperren', TAGESZEITEN)).toBe(false);
    });

    it('shows „Beim Ändern einschalten“ only with a bound Aktiv', () => {
        expect(shows('beimAendernEinschalten', {})).toBe(false);
        expect(shows('beimAendernEinschalten', { aktiv: 'x.0.aktiv' })).toBe(true);
    });

    it('shows a form only with its id', () => {
        expect(shows('vonForm', {})).toBe(false);
        expect(shows('vonForm', { von: 'x.0.von' })).toBe(true);
        expect(shows('bisForm', { bis: 'x.0.bis' })).toBe(true);
    });

    it('shows the rest always', () => {
        for (const name of [
            'bezeichnung',
            'art',
            'von',
            'bis',
            'aktiv',
            'dauerPillenZeigen',
            'zeitzone',
            'zeitquelle',
        ]) {
            for (const data of [KALENDERTAGE, TAGESZEITEN, ZEITPUNKTE]) {
                expect(shows(name, data)).toBe(true);
            }
        }
    });

    it('leaves everything visible while `art` is bound or unknown to this version', () => {
        for (const data of [BOUND_ART, { art: 'wochen' }]) {
            for (const name of ['wochentage', 'minutenschritt', 'stundenformat', 'vergangenheitSperren']) {
                expect(shows(name, data)).toBe(true);
            }
        }
    });
});

describe('changing the Art', () => {
    /** What the widget stores after its user changed `art` in `data`. */
    async function changeArt(data: WidgetData): Promise<WidgetData> {
        const field = fieldOf('art');
        let stored: WidgetData = data;
        await field.onChange?.(field, { ...data }, changed => (stored = changed), {});
        await vi.runAllTimersAsync();
        return stored;
    }

    const OBJECTS = {
        von: 'x.0.von',
        vonObject: { _id: 'x.0.von', type: 'number', write: true },
        bis: 'x.0.bis',
        bisObject: { _id: 'x.0.bis', type: 'string', write: true },
    };

    it('prefills both forms anew from the stored objects, by the new Art', async () => {
        expect(
            await changeArt({ ...OBJECTS, vonForm: 'tag', bisForm: 'YYYY-MM-DD', art: 'tageszeiten' }),
        ).toMatchObject({ vonForm: 'minuten', bisForm: 'HH:mm' });
        expect(await changeArt({ ...OBJECTS, vonForm: 'minuten', bisForm: 'HH:mm', art: 'zeitpunkte' })).toMatchObject({
            vonForm: 'timestamp',
            bisForm: 'iso',
        });
        expect(await changeArt({ ...OBJECTS, art: 'kalendertage' })).toMatchObject({
            vonForm: 'tag',
            bisForm: 'YYYY-MM-DD',
        });
    });

    it('drops a form where no object is stored', async () => {
        const stored = await changeArt({ von: 'x.0.von', vonForm: 'tag', bisForm: 'YYYY-MM-DD', art: 'tageszeiten' });

        expect(stored).not.toHaveProperty('vonForm');
        expect(stored).not.toHaveProperty('bisForm');
    });

    it('reads an emptied Art as its default', async () => {
        expect(await changeArt({ ...OBJECTS, art: '' })).toMatchObject({ vonForm: 'tag', bisForm: 'YYYY-MM-DD' });
    });

    it('leaves the forms as they are for a bound Art or one this version does not know', async () => {
        for (const art of ['{0_userdata.0.art}', 'wochen']) {
            expect(await changeArt({ ...OBJECTS, vonForm: 'tag', bisForm: 'YYYY-MM-DD', art })).toMatchObject({
                vonForm: 'tag',
                bisForm: 'YYYY-MM-DD',
            });
        }
    });
});
