/**
 * How a type of the family reads its data: what is unset reads as the default of its field definition, wherever
 * the data are read — at runtime after the Lese-Naht, for the start size and in tests (ADR-0114).
 *
 * @module widgets/families/datetime/shared/readData.test
 */
import { describe, expect, it } from 'vitest';

import { dataReading } from './readData';

import type { RxWidgetInfoGroup } from '@iobroker/types-vis-2';

interface Data {
    shown?: boolean;
    format?: string;
    count?: number;
    id?: string;
    added?: string;
}

const GROUPS: RxWidgetInfoGroup[] = [
    {
        name: 'group',
        fields: [
            { name: 'shown', type: 'checkbox', default: true },
            { name: 'format', type: 'select', options: ['long', 'short'], default: 'long' },
            { name: 'count', type: 'number', default: 3 },
            { name: 'id', type: 'id' },
            { name: 'added', type: 'text', default: 'new', keepUnset: 'added after the first release' },
        ],
    } as RxWidgetInfoGroup,
];

const read = dataReading<Data, 'shown' | 'format' | 'count'>(GROUPS, ['shown', 'format', 'count']);

describe('the data of a type as it reads them', () => {
    it('read what is unset as the default of its field', () => {
        expect(read({})).toEqual({ shown: true, format: 'long', count: 3 });
        expect(read({ shown: null, format: undefined } as unknown as Data)).toEqual({
            shown: true,
            format: 'long',
            count: 3,
        });
    });

    it('keep what is set', () => {
        expect(read({ shown: false, format: 'short', count: 0, id: 'a.b' })).toEqual({
            shown: false,
            format: 'short',
            count: 0,
            id: 'a.b',
        });
    });

    it('read a checkbox that holds no boolean as its default, as its reading sites did', () => {
        // The Lese-Naht keeps a stored '' (it means something in most fields) and hands a bound one as `false`.
        const off = dataReading<Data, 'shown'>(
            [{ name: 'g', fields: [{ name: 'shown', type: 'checkbox', default: false }] }],
            ['shown'],
        );

        expect(read({ shown: '' } as unknown as Data).shown).toBe(true);
        expect(off({ shown: '' } as unknown as Data).shown).toBe(false);
        expect(read({ shown: false }).shown).toBe(false);
    });

    it('leave a field without a default or one that keeps its unset reading unset', () => {
        const data = read({});

        expect('id' in data).toBe(false);
        expect('added' in data).toBe(false);
    });

    it('are the same data when nothing is unset, as after the Lese-Naht', () => {
        const data: Data = { shown: true, format: 'long', count: 3 };

        expect(read(data)).toBe(data);
    });

    it('name only fields as set that have a default', () => {
        expect(() => dataReading<Data, 'id'>(GROUPS, ['id'])).toThrow(/id/);
        expect(() => dataReading<Data, 'added'>(GROUPS, ['added'])).toThrow(/added/);
    });

    it('name every field as set that has a default, but those of the frame', () => {
        expect(() => dataReading<Data, 'shown' | 'format'>(GROUPS, ['shown', 'format'])).toThrow(/count/);

        const frame = { name: 'common', fields: [{ name: 'header', type: 'html', default: '' }] } as RxWidgetInfoGroup;
        expect(() =>
            dataReading<Data, 'shown' | 'format' | 'count'>([frame, ...GROUPS], ['shown', 'format', 'count']),
        ).not.toThrow();
    });
});
