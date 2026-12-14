/**
 * The Stellwert fields of the family (ADR-0142 no. 2–5): the id field of a Stellwert, its form beside it and its
 * note below — the pick prefills the form by the object's type and overwrites it, the Lese-Naht reads a missing
 * object or form the same way, „Nur anzeigen“ follows the bound Stellwerte. At the panel seam: the fields' own
 * `onChange` with the host's `getObject` over the Nachgebildete Stellwerte.
 *
 * @module widgets/families/datetime/shared/stellwertFields.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { RxWidgetInfoAttributesField } from '@iobroker/types-vis-2';

import '@/testing/hostWidgetClass';
import { SIMULATED_STELLWERT_IDS as S, simulatedStellwertObject } from '@/testing/simulatedStellwerte';
import { loadPickedObjectAsync } from '@/core/fields/commonObjectFields';
import { awaitedObjectsOf, oidPickFieldsOf, pickedWidgetData, type OidPickField } from '@/core/fields/pickedWidgetData';
import { stellwertFields, stellwertOnlyDisplayField, stellwertPickField } from './stellwertFields';

type Data = Record<string, unknown>;

/** A field as vis-2 calls it. */
type Field = RxWidgetInfoAttributesField & {
    name: string;
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
};

/** Objects beside the simulated ones. */
const EXTRA: Record<string, object> = {
    'x.0.text': { _id: 'x.0.text', type: 'state', common: { name: 'Text', type: 'string', write: true } },
    'x.0.zahl': { _id: 'x.0.zahl', type: 'state', common: { name: 'Zahl', type: 'number', write: true } },
    // alexa2's id endings on types the hint table does not take, and on a deeper id.
    'x.0.Alarm.a.time': { _id: 'x.0.Alarm.a.time', type: 'state', common: { name: 'Zahl', type: 'number' } },
    'x.0.Alarm.a.b.time': { _id: 'x.0.Alarm.a.b.time', type: 'state', common: { name: 'Text', type: 'string' } },
    'x.0.Alarms.a.time': { _id: 'x.0.Alarms.a.time', type: 'state', common: { name: 'Text', type: 'string' } },
    'x.0.Alarm.a.timer': { _id: 'x.0.Alarm.a.timer', type: 'state', common: { name: 'Text', type: 'string' } },
};

/** The host's `getObject`. */
const getObject = async (id: string): Promise<object | null> => EXTRA[id] ?? (await simulatedStellwertObject(id));

/** The field of a name among fields. */
const fieldOf = (fields: readonly RxWidgetInfoAttributesField[], name: string): Field =>
    fields.find(field => field.name === name) as Field;

/** The offers of a form field. */
const optionsOf = (fields: readonly RxWidgetInfoAttributesField[], name: string): unknown =>
    (fieldOf(fields, name) as { options?: unknown }).options;

/** What the widget stores after its user picked `id` in the id field `name`, from `data`. */
async function pick(
    fields: readonly RxWidgetInfoAttributesField[],
    name: string,
    id: string,
    data: Data = {},
): Promise<Data> {
    const field = fieldOf(fields, name);
    let stored: Data = { ...data, [name]: id };
    await field.onChange?.(field, { ...stored }, changed => (stored = changed), { getObject });
    await vi.runAllTimersAsync();
    return stored;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('picking the data point of a Stellwert', () => {
    it.each<[string, Parameters<typeof stellwertFields>[1], string, string]>([
        ['tageszeit', 'tageszeit', S.wecker.tageszeit, 'HH:mm'],
        ['tageszeit', 'tageszeit', S.wecker.minuten, 'minuten'],
        ['tageszeit', 'tageszeit', S.wecker.mixed, 'HH:mm'],
        ['datum', 'kalendertag', S.kalender.datum, 'YYYY-MM-DD'],
        ['datum', 'kalendertag', S.kalender.tag, 'tag'],
        ['von', 'zeitpunkt', S.zeitraum.punkte.von, 'timestamp'],
        ['bis', 'zeitpunkt', S.zeitraum.iso.bis, 'iso'],
    ])('prefills %s (%s) by the type of %s: %s', async (name, kind, id, form) => {
        const fields = stellwertFields(name as 'tageszeit', kind);

        expect((await pick(fields, name, id))[`${name}Form`]).toBe(form);
    });

    it('stores the object of the data point with its type and writability', async () => {
        const stored = await pick(stellwertFields('tageszeit', 'tageszeit'), 'tageszeit', S.wecker.nurLesen);

        expect(stored.tageszeitObject).toMatchObject({ _id: S.wecker.nurLesen, type: 'string', write: false });
    });

    it('overwrites a form that is set, on a pick and on the next pick of another type', async () => {
        const fields = stellwertFields('tageszeit', 'tageszeit');
        const first = await pick(fields, 'tageszeit', S.wecker.minuten, { tageszeitForm: 'HH:mm:ss' });
        expect(first.tageszeitForm).toBe('minuten');

        const second = await pick(fields, 'tageszeit', 'x.0.text', first);
        expect(second.tageszeitForm).toBe('HH:mm');
    });

    it('prefills by the type alone, also where the form does not fit what the value looks like', async () => {
        // 06:30:15 in a string state: still HH:mm, the panel tells the unreadable value.
        expect(
            (await pick(stellwertFields('tageszeit', 'tageszeit'), 'tageszeit', S.wecker.sekunden)).tageszeitForm,
        ).toBe('HH:mm');
    });

    it('changes no form for an id without an object, and keeps it when the id is emptied', async () => {
        const fields = stellwertFields('tageszeit', 'tageszeit');
        const set = { tageszeit: S.wecker.minuten, tageszeitForm: 'minuten' };

        expect((await pick(fields, 'tageszeit', 'x.0.fehlt', set)).tageszeitForm).toBe('minuten');
        const emptied = await pick(fields, 'tageszeit', '', set);
        expect(emptied.tageszeitForm).toBe('minuten');
        expect(emptied.tageszeitObject).toBeUndefined();
    });

    it('prefills by the kind the data name at the pick, where a type decides it by its data', async () => {
        const fields = stellwertFields('von', (data: Data) =>
            data.art === 'tageszeiten' ? 'tageszeit' : 'kalendertag',
        );

        expect((await pick(fields, 'von', 'x.0.zahl', { art: 'tageszeiten' })).vonForm).toBe('minuten');
        expect((await pick(fields, 'von', 'x.0.zahl', { art: 'kalendertage' })).vonForm).toBe('tag');
    });

    it('leaves the form while the kind is not known, as for a bound art', async () => {
        const fields = stellwertFields('von', () => undefined);

        expect((await pick(fields, 'von', 'x.0.zahl', { vonForm: 'HH:mm' })).vonForm).toBe('HH:mm');
    });

    it('gives Aktiv no form', async () => {
        const fields = stellwertFields('aktiv');
        expect(fields.map(field => field.name)).toEqual(['aktiv', 'hinweis:aktiv']);
        expect('aktivForm' in (await pick(fields, 'aktiv', S.wecker.aktiv))).toBe(false);
    });
});

/**
 * What the widget reads for its data through the Lese-Naht: the objects of the id fields that miss them, and the
 * keys their picks write where the data leave them unset.
 */
async function readThroughSeam(fields: readonly OidPickField[], data: Data): Promise<Data> {
    const awaited = awaitedObjectsOf(data, fields);
    const loaded = await Promise.all(
        awaited.map(item =>
            loadPickedObjectAsync({ getObject } as never, item.id, item.field.allowedTypes, item.field),
        ),
    );
    return pickedWidgetData(data, awaited, item => loaded[awaited.indexOf(item)] ?? null);
}

/** The id fields of a group's fields as the Lese-Naht reads them. */
const declared = (fields: RxWidgetInfoAttributesField[]): OidPickField[] => oidPickFieldsOf([{ name: 'g', fields }]);

describe('the Lese-Naht of a Stellwert', () => {
    it.each<[string, string]>([
        [S.wecker.tageszeit, 'HH:mm'],
        [S.wecker.minuten, 'minuten'],
    ])('reads the object and the form of %s where neither is stored, as the pick would: %s', async (id, form) => {
        const read = await readThroughSeam(declared(stellwertFields('tageszeit', 'tageszeit')), { tageszeit: id });
        const picked = await pick(stellwertFields('tageszeit', 'tageszeit'), 'tageszeit', id);

        expect(read.tageszeitForm).toBe(form);
        expect(read.tageszeitForm).toBe(picked.tageszeitForm);
        expect(read.tageszeitObject).toMatchObject({ _id: id, type: (picked.tageszeitObject as Data).type });
    });

    it('reads a missing form where the object is stored', async () => {
        const stored = await pick(stellwertFields('datum', 'kalendertag'), 'datum', S.kalender.tag);
        delete stored.datumForm;

        expect((await readThroughSeam(declared(stellwertFields('datum', 'kalendertag')), stored)).datumForm).toBe(
            'tag',
        );
    });

    it('keeps a stored form, also one that does not fit', async () => {
        const read = await readThroughSeam(declared(stellwertFields('tageszeit', 'tageszeit')), {
            tageszeit: S.wecker.minuten,
            tageszeitForm: 'HH:mm',
        });

        expect(read.tageszeitForm).toBe('HH:mm');
    });

    it("reads the form of a kind the type decides by its data through the type's own pick fields", async () => {
        const kindOf = (data: Data): 'tageszeit' | 'kalendertag' =>
            data.art === 'tageszeiten' ? 'tageszeit' : 'kalendertag';
        const fields = [
            ...declared(stellwertFields('von', kindOf)),
            stellwertPickField('von', kindOf({ art: 'tageszeiten' })),
        ];

        const read = await readThroughSeam(fields, { art: 'tageszeiten', von: S.wecker.minuten });

        expect(read.vonForm).toBe('minuten');
        expect(read.vonObject).toMatchObject({ _id: S.wecker.minuten, type: 'number' });
    });

    // A missing form of the Wochentage the widget reads by the id alone (`useStellwert`): nothing to read here.
    it('reads the objects of Wochentage and Aktiv, and no form for them', async () => {
        const read = await readThroughSeam(declared([...stellwertFields('wochentage'), ...stellwertFields('aktiv')]), {
            wochentage: S.wochentage.zahl,
            aktiv: S.wecker.aktiv,
        });

        expect(read.wochentageObject).toMatchObject({ type: 'number' });
        expect(read.aktivObject).toMatchObject({ type: 'boolean', write: true });
        expect('wochentageForm' in read || 'aktivForm' in read).toBe(false);
    });
});

describe('a Wochentage data point of type array (ADR-0132)', () => {
    it('is picked by the Wochentage field and read through the Lese-Naht', async () => {
        const fields = stellwertFields('wochentage');

        expect((await pick(fields, 'wochentage', S.wochentage.array)).wochentageObject).toMatchObject({
            _id: S.wochentage.array,
            type: 'array',
        });
        expect(
            (await readThroughSeam(declared(fields), { wochentage: S.wochentage.array })).wochentageObject,
        ).toMatchObject({ type: 'array' });
    });

    it('is offered by the dialog of the Wochentage field only', () => {
        const offered = (
            name: Parameters<typeof stellwertFields>[0],
            kind?: Parameters<typeof stellwertFields>[1],
        ): string[] | undefined =>
            (fieldOf(stellwertFields(name, kind), name) as { filter?: { common: { type: string[] } } }).filter?.common
                .type;

        expect(offered('wochentage')).toContain('array');
        for (const [name, kind] of [
            ['aktiv', undefined],
            ['tageszeit', 'tageszeit'],
            ['datum', 'kalendertag'],
            ['von', 'zeitpunkt'],
            ['bis', 'zeitpunkt'],
        ] as const) {
            expect(offered(name, kind)).not.toContain('array');
        }
    });
});

describe('„Nur anzeigen“', () => {
    const field = stellwertOnlyDisplayField(['tageszeit', 'wochentage', 'aktiv']) as Field & {
        hidden: (data: Data) => boolean;
        disabled: (data: Data) => boolean;
    };

    it('is the shared field of the core', () => {
        expect(field).toMatchObject({ name: 'onlyDisplay', type: 'checkbox', label: 'only_display', default: false });
    });

    it.each<[string, Data, boolean]>([
        ['no Stellwert bound', {}, true],
        ['only a Stellwert that is not writable', { tageszeit: 'a', tageszeitObject: { write: false } }, true],
        [
            'every bound Stellwert not writable',
            { tageszeit: 'a', tageszeitObject: { write: false }, aktiv: 'b', aktivObject: { write: false } },
            true,
        ],
        ['a writable Stellwert', { tageszeit: 'a', tageszeitObject: { write: true } }, false],
        [
            'one writable beside one that is not',
            { tageszeit: 'a', tageszeitObject: { write: false }, aktiv: 'b', aktivObject: { write: true } },
            false,
        ],
        ['a bound Stellwert whose object is not stored yet', { wochentage: 'a' }, false],
        ['an object left behind by an emptied id', { tageszeit: '', tageszeitObject: { write: true } }, true],
    ])('with %s: locked and hidden %s', (_case, data, locked) => {
        expect(field.hidden(data)).toBe(locked);
        expect(field.disabled(data)).toBe(locked);
    });

    it('counts only the Stellwerte of its type', () => {
        expect(field.hidden({ datum: 'a', datumObject: { write: true } })).toBe(true);
    });
});

describe('the form field', () => {
    const form = fieldOf(stellwertFields('tageszeit', 'tageszeit'), 'tageszeitForm') as Field & {
        hidden: (data: Data) => boolean;
    };

    it('offers the forms of its kind, untranslated, as a choice with free text', () => {
        expect(form).toMatchObject({ type: 'auto', options: ['HH:mm', 'HH:mm:ss', 'minuten'], noTranslation: true });
        expect(optionsOf(stellwertFields('datum', 'kalendertag'), 'datumForm')).toEqual([
            'YYYY-MM-DD',
            'DD.MM.YYYY',
            'tag',
        ]);
        expect(optionsOf(stellwertFields('von', 'zeitpunkt'), 'vonForm')).toEqual([
            'iso',
            'timestamp',
            'YYYY-MM-DD HH:mm',
        ]);
    });

    it('offers the forms of every Art where the type decides the kind by its data', () => {
        expect(
            optionsOf(
                stellwertFields('bis', () => 'zeitpunkt'),
                'bisForm',
            ),
        ).toEqual([
            'YYYY-MM-DD',
            'DD.MM.YYYY',
            'tag',
            'HH:mm',
            'HH:mm:ss',
            'minuten',
            'iso',
            'timestamp',
            'YYYY-MM-DD HH:mm',
        ]);
    });

    it.each<[Data, boolean]>([
        [{}, true],
        [{ tageszeit: '' }, true],
        [{ tageszeit: 'a.b' }, false],
        [{ tageszeitForm: 'minuten' }, true],
    ])('reads the raw data %j: hidden %s', (data, hidden) => {
        expect(form.hidden(data)).toBe(hidden);
    });

    it('deletes nothing when it is hidden', () => {
        const data = { tageszeitForm: 'minuten' };
        form.hidden(data);

        expect(data).toEqual({ tageszeitForm: 'minuten' });
    });

    it('stands between its id field and its note', () => {
        expect(stellwertFields('datum', 'kalendertag').map(field => field.name)).toEqual([
            'datum',
            'datumForm',
            'hinweis:datum',
        ]);
    });
});

describe('the hint table of a Tageszeit (ADR-0142 Nachtrag 2026-12-11)', () => {
    it.each<[string, string, string]>([
        ['the time of an alexa2 alarm', S.echo.weckzeit, 'HH:mm:ss'],
        ['the time of an alexa2 alarm in a mixed state', S.echo.weckzeitMixed, 'HH:mm:ss'],
        ['the time of an alexa2 reminder', S.echo.erinnerung, 'HH:mm:ss'],
        ['an alarm id on a number state: by its type', 'x.0.Alarm.a.time', 'minuten'],
        ['an id with two segments below Alarm: by its type', 'x.0.Alarm.a.b.time', 'HH:mm'],
        ['an id below Alarms: by its type', 'x.0.Alarms.a.time', 'HH:mm'],
        ['an id that ends on timer: by its type', 'x.0.Alarm.a.timer', 'HH:mm'],
    ])('prefills %s: %s', async (_case, id, form) => {
        const fields = stellwertFields('tageszeit', 'tageszeit');

        expect((await pick(fields, 'tageszeit', id)).tageszeitForm).toBe(form);
    });

    it('prefills the same for Von and Bis of a Zeitraum of Tageszeiten', async () => {
        const fields = stellwertFields('von', (data: Data) =>
            data.art === 'tageszeiten' ? 'tageszeit' : 'kalendertag',
        );

        expect((await pick(fields, 'von', S.echo.weckzeit, { art: 'tageszeiten' })).vonForm).toBe('HH:mm:ss');
        expect((await pick(fields, 'von', S.echo.weckzeit, { art: 'kalendertage' })).vonForm).toBe('YYYY-MM-DD');
    });

    it('reads a missing form through the Lese-Naht the same way, and keeps a stored HH:mm', async () => {
        const fields = declared(stellwertFields('tageszeit', 'tageszeit'));

        expect((await readThroughSeam(fields, { tageszeit: S.echo.weckzeit })).tageszeitForm).toBe('HH:mm:ss');
        expect(
            (await readThroughSeam(fields, { tageszeit: S.echo.weckzeit, tageszeitForm: 'HH:mm' })).tageszeitForm,
        ).toBe('HH:mm');
    });
});

describe('the form of the Wochentage (ADR-0132 Nachtrag 2026-12-11)', () => {
    const fields = stellwertFields('wochentage', 'wochentage');

    it('stands between the id field and the note, offering liste and kuerzel, shown once an id is held', () => {
        const form = fieldOf(fields, 'wochentageForm') as Field & { hidden: (data: Data) => boolean };

        expect(fields.map(field => field.name)).toEqual(['wochentage', 'wochentageForm', 'hinweis:wochentage']);
        expect(form).toMatchObject({ type: 'auto', options: ['liste', 'kuerzel'], noTranslation: true });
        expect(form.hidden({})).toBe(true);
        expect(form.hidden({ wochentage: S.wochentage.werktags })).toBe(false);
    });

    it.each<[string, string, string]>([
        ['the weekdays of an alexa2 alarm', S.echo.wochentage, 'kuerzel'],
        ['a JSON list', S.wochentage.werktags, 'liste'],
        ['an array', S.wochentage.array, 'liste'],
        ['codes on an id of another ending', S.wochentage.kuerzel, 'liste'],
    ])('prefills on the pick of %s: %s', async (_case, id, form) => {
        expect((await pick(fields, 'wochentage', id)).wochentageForm).toBe(form);
    });

    it('overwrites a stored form on a new pick, as the other forms', async () => {
        const first = await pick(fields, 'wochentage', S.echo.wochentage, { wochentageForm: 'liste' });
        expect(first.wochentageForm).toBe('kuerzel');

        expect((await pick(fields, 'wochentage', S.wochentage.werktags, first)).wochentageForm).toBe('liste');
    });
});
