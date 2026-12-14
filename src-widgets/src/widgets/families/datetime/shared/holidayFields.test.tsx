/**
 * The fields of the Feiertag in the panel group „Termine und Feiertag“.
 *
 * @module widgets/families/datetime/shared/holidayFields.test
 */
import type { ReactElement } from 'react';
import { createTheme } from '@mui/material';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HOLIDAY_IDS } from '@/testing/calendarSource';
import { renderComponent } from '@/testing/testHarness';
import { holidayFields } from './holidayFields';

type Data = Record<string, unknown>;

/** A field as vis-2 reads it. */
interface Field {
    name: string;
    default?: unknown;
    hidden?: (data: Data) => boolean;
    onChange?: (field: unknown, data: Data, changeData: (data: Data) => void, socket: unknown) => Promise<void>;
    component: (field: unknown, data: Data, onDataChange: unknown, props: unknown) => ReactElement;
}

const FIELDS = holidayFields() as unknown as Field[];
const fieldOf = (name: string): Field => FIELDS.find(field => field.name === name) as Field;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** What the widget stores after its user has picked the name, with the given data points in ioBroker. */
async function pick(data: Data, existing: readonly string[]): Promise<Data> {
    let stored = data;
    const socket = {
        getObject: (id: string) => Promise.resolve(existing.includes(id) ? { _id: id, type: 'state' } : null),
    };
    const field = fieldOf('feiertagName');
    await field.onChange?.(field, { ...data }, changed => (stored = changed), socket);
    await vi.runAllTimersAsync();
    return stored;
}

describe('picking the name of the next holiday', () => {
    const ALL = Object.values(HOLIDAY_IDS);
    const PICKED = { feiertagName: HOLIDAY_IDS.name };

    it('fills in the data points beside it, whichever adapter they belong to', async () => {
        expect(await pick(PICKED, ALL)).toEqual({
            feiertagName: HOLIDAY_IDS.name,
            feiertagDatum: HOLIDAY_IDS.date,
            feiertagHeute: HOLIDAY_IDS.today,
        });
        expect(
            await pick({ feiertagName: 'feiertage.0.naechster.Name', feiertagDatum: '', feiertagHeute: null }, [
                'feiertage.0.naechster.Name',
                'feiertage.0.naechster.Datum',
                'feiertage.0.heute.Name',
            ]),
        ).toMatchObject({ feiertagDatum: 'feiertage.0.naechster.Datum', feiertagHeute: 'feiertage.0.heute.Name' });
    });

    it('leaves alone what is filled, also by a binding', async () => {
        const data = { ...PICKED, feiertagDatum: 'my.date', feiertagHeute: '{my.today}' };

        expect(await pick(data, ALL)).toEqual(data);
    });

    it('fills in only what exists', async () => {
        expect(await pick(PICKED, [HOLIDAY_IDS.name, HOLIDAY_IDS.date])).toEqual({
            ...PICKED,
            feiertagDatum: HOLIDAY_IDS.date,
        });
    });

    it.each(['', null, '{my.name}', 'feiertage.0.title', 'feiertage.0.next.date'])(
        'fills in nothing for %s',
        async feiertagName => {
            expect(await pick({ feiertagName }, ALL)).toEqual({ feiertagName });
        },
    );

    it('is the only time anything is filled in', () => {
        expect(FIELDS.filter(({ onChange }) => onChange).map(({ name }) => name)).toEqual(['feiertagName']);
        expect(FIELDS.filter(field => field.default !== undefined)).toEqual([]);
    });
});

describe('the date and the name of today', () => {
    it.each<[Data, boolean]>([
        [{}, false],
        [{ feiertagName: '', feiertagDatum: '', feiertagHeute: '' }, false],
        [{ feiertagName: 'a' }, true],
        [{ feiertagName: '{a}' }, true],
        [{ feiertagDatum: 'a' }, true],
        [{ feiertagHeute: 'a' }, true],
    ])('are there for %o: %s', (data, shown) => {
        for (const name of ['feiertagDatum', 'feiertagHeute']) {
            expect(fieldOf(name).hidden?.(data), name).toBe(!shown);
        }
        expect(fieldOf('feiertagName').hidden).toBeUndefined();
    });
});

describe('the note on the adapters', () => {
    it.each<[Data, string | undefined]>([
        [{}, 'datetime_termine_adapter datetime_feiertag_adapter'],
        [{ termine: 'a' }, 'datetime_feiertag_adapter'],
        [{ feiertagName: '{a}' }, 'datetime_termine_adapter'],
        [{ feiertagHeute: 'a' }, 'datetime_termine_adapter'],
        [{ feiertagDatum: 'a' }, 'datetime_termine_adapter datetime_feiertag_adapter'],
        [{ termine: 'a', feiertagName: 'a' }, undefined],
    ])('names those of the sources that are missing (%o)', (data, text) => {
        const note = fieldOf('feiertag:adapter');
        expect(note.hidden?.(data)).toBe(!text);
        if (text) {
            const props = { context: { theme: createTheme() } };
            const { container } = renderComponent(() => note.component(note, data, vi.fn(), props), {});
            expect(container.textContent).toBe(text);
        }
    });
});
