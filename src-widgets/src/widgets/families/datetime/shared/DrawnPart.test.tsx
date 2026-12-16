/**
 * A part drawn for the eye, with the text a screen reader reads in its place.
 *
 * @module widgets/families/datetime/shared/DrawnPart.test
 */
import { describe, expect, it } from 'vitest';

import { readAloud } from '@/testing/readAloud';
import { renderComponent } from '@/testing/testHarness';
import type { Reported } from '@/widgets/families/shared/missing';
import DrawnPart from './DrawnPart';

/** A part that shows a number, and says it. */
const Part = ({
    value,
    missing,
}: {
    readonly value: Reported<number>;
    readonly missing?: string;
}): ReturnType<typeof DrawnPart> => (
    <DrawnPart
        value={value}
        spoken={number => `number ${number}`}
        missing={missing}
        data-test-drawing=""
    >
        {value ?? '–'}
    </DrawnPart>
);

/** The drawing of the part. */
const drawingIn = (container: HTMLElement): HTMLElement =>
    container.querySelector<HTMLElement>('[data-test-drawing]') as HTMLElement;

describe('a drawn part', () => {
    it('is seen and read in its place once its value is there', () => {
        const { container } = renderComponent(Part, { value: 14 });

        expect(drawingIn(container).style.visibility).toBe('');
        expect(drawingIn(container).textContent).toBe('14');
        expect(readAloud(container)).toEqual(['number 14']);
    });

    it.each([
        ['without', undefined],
        ['with', 'no number'],
    ])(
        'keeps its room empty and is silent while its value loads, %s a word for the missing value',
        (_case, missing) => {
            const { container } = renderComponent(Part, { value: undefined, missing });

            expect(drawingIn(container).style.visibility).toBe('hidden');
            expect(readAloud(container)).toEqual([]);
        },
    );

    it('keeps its room empty and is silent where its value is missing, unless it has a word for that', () => {
        const { container } = renderComponent(Part, { value: null });

        expect(drawingIn(container).style.visibility).toBe('hidden');
        expect(readAloud(container)).toEqual([]);
    });

    it('draws what it draws for a missing value and reads its word for it', () => {
        const { container } = renderComponent(Part, { value: null, missing: 'no number' });

        expect(drawingIn(container).style.visibility).toBe('');
        expect(drawingIn(container).textContent).toBe('–');
        expect(readAloud(container)).toEqual(['no number']);
    });

    it('lays nothing over its drawing while there is nothing to read', () => {
        const { container } = renderComponent(DrawnPart<string>, {
            value: '',
            spoken: text => text || undefined,
            children: 'frame',
        });

        expect(container.children).toHaveLength(1);
        expect(container.textContent).toBe('frame');
        expect(readAloud(container)).toEqual([]);
    });

    it.each([14, undefined, null])('never reads by itself when it changes (value %s)', value => {
        const { container } = renderComponent(Part, { value, missing: 'no number' });

        expect(container.querySelector('[aria-live]')).toBeNull();
    });
});
