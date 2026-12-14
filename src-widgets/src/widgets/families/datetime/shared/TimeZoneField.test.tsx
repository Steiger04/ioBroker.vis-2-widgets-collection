/**
 * The field of the time zone in the attribute panel, over the field and its `onChange`.
 *
 * @module widgets/families/datetime/shared/TimeZoneField.test
 */
import '@/testing/hostWidgetClass';

import { act, type ReactElement } from 'react';
import { createTheme } from '@mui/material';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '@/testing/deviceClock';
import { renderComponent } from '@/testing/testHarness';
import { zoneFields } from './clockFields';
import { placeZoneField } from './zoneFields';

beforeEach(() => setDeviceClock());
afterEach(() => void vi.unstubAllGlobals());

/** A custom field of the panel, as far as the tests read it. */
interface Field {
    readonly noBinding?: boolean;
    readonly component: (field: unknown, data: unknown, onDataChange: unknown, props: unknown) => ReactElement;
}

/** The field as the panel shows it, with the data of each selected widget. */
const mountField = (...selected: Record<string, unknown>[]): ReturnType<typeof mountFieldOf> =>
    mountFieldOf(zoneFields().find(({ name }) => name === 'zeitzone') as unknown as Field, ...selected);

/** A zone field as the panel shows it, with the data of each selected widget. */
function mountFieldOf(
    field: Field,
    ...selected: Record<string, unknown>[]
): {
    input: HTMLInputElement;
    /** What it says below its input. */
    hint: () => string | undefined;
    stored: ReturnType<typeof vi.fn>;
} {
    const stored = vi.fn();
    const ids = selected.map((_data, index) => `w${index}`);
    const props = {
        context: {
            theme: createTheme(),
            views: { view: { widgets: Object.fromEntries(ids.map((id, index) => [id, { data: selected[index] }])) } },
        },
        selectedView: 'view',
        selectedWidgets: ids,
    };
    const { container } = renderComponent(() => field.component(field, selected[0], stored, props), {});
    const input = container.querySelector('input') as HTMLInputElement;
    const hint = (): string | undefined =>
        document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent;
    return { input, hint, stored };
}

const typeInto = (input: HTMLInputElement, text: string): void =>
    act(() => {
        input.focus();
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });

const press = (input: HTMLInputElement, key: string): void =>
    act(() => void input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })));

const leave = (input: HTMLInputElement): void => act(() => input.blur());

const suggestions = (): string[] =>
    Array.from(document.querySelectorAll('[role="option"]'), ({ textContent }) => textContent);

describe('the field of the time zone', () => {
    it.each([
        ['new york', 'America/New_York'],
        ['berl', 'Europe/Berlin'],
        ['utc', 'UTC'],
        // The browser lists them by their old names.
        ['kyiv', 'Europe/Kiev'],
        ['ho chi minh', 'Asia/Saigon'],
    ])('finds and stores a zone by „%s“', (text, zone) => {
        const { input, stored } = mountField({});
        typeInto(input, text);
        expect(suggestions()).toEqual([zone]);
        expect(stored).not.toHaveBeenCalled();

        press(input, 'Enter');
        expect(stored.mock.calls).toEqual([[{ zeitzone: zone }]]);
    });

    it('never stores half a name, and shows again what is stored', () => {
        const { input, stored } = mountField({ zeitzone: 'Europe/Berlin' });
        typeInto(input, 'Europe/Lond');
        leave(input);

        expect(stored).not.toHaveBeenCalled();
        expect(input.value).toBe('Europe/Berlin');
    });

    it.each([
        ['europe/london', 'Europe/London'],
        ['asia/kolkata', 'Asia/Calcutta'],
    ])('takes the whole name %s when it is left', (text, zone) => {
        const { input, stored } = mountField({ zeitzone: 'Europe/Berlin' });
        typeInto(input, text);
        leave(input);

        expect(stored.mock.calls).toEqual([[{ zeitzone: zone }]]);
    });

    it('finds the zones of Argentina the browser lists by their old names', () => {
        const { input } = mountField({});
        typeInto(input, 'argentina');

        expect(suggestions()).toEqual(
            expect.arrayContaining([
                'America/Argentina/Salta',
                'America/Buenos_Aires',
                'America/Catamarca',
                'America/Cordoba',
                'America/Jujuy',
                'America/Mendoza',
            ]),
        );
    });

    it.each([
        ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires'],
        ['America/Argentina/Catamarca', 'America/Catamarca'],
        ['America/Argentina/Cordoba', 'America/Cordoba'],
        ['America/Argentina/Jujuy', 'America/Jujuy'],
        ['America/Argentina/Mendoza', 'America/Mendoza'],
        ['America/Kentucky/Louisville', 'America/Louisville'],
        ['America/Indiana/Indianapolis', 'America/Indianapolis'],
    ])('stores the renamed zone %s as the browser lists it', (text, zone) => {
        const { input, stored } = mountField({});
        typeInto(input, text);
        leave(input);

        expect(stored.mock.calls).toEqual([[{ zeitzone: zone }]]);
    });

    it('stays empty, and says which zone holds then', () => {
        const { input, hint, stored } = mountField({});
        expect(input.value).toBe('');
        expect(hint()).toBe('datetime_zeitzone_geraet(Europe/Berlin)');

        act(() => input.focus());
        leave(input);
        expect(stored).not.toHaveBeenCalled();
    });

    it('can be emptied, once it is left', () => {
        const { input, stored } = mountField({ zeitzone: 'Europe/Berlin' });
        typeInto(input, '');
        expect(stored).not.toHaveBeenCalled();

        leave(input);
        expect(stored.mock.calls).toEqual([[{ zeitzone: null }]]);
    });

    it('takes every name a browser without a list of zones understands', () => {
        vi.stubGlobal('Intl', Object.create(Intl, { supportedValuesOf: { value: undefined } }));
        const { input, stored } = mountField({});
        typeInto(input, 'Europe/Lond');
        leave(input);
        expect(stored).not.toHaveBeenCalled();

        typeInto(input, 'Europe/London');
        press(input, 'Enter');
        expect(stored.mock.calls).toEqual([[{ zeitzone: 'Europe/London' }]]);
    });

    it('says that the selected widgets differ, and leaves them alone', () => {
        const { input, hint, stored } = mountField({ zeitzone: 'Europe/Berlin' }, {});
        expect([input.value, hint()]).toEqual(['', 'frame_field_mixed']);

        act(() => input.focus());
        leave(input);
        expect(stored).not.toHaveBeenCalled();
    });
});

describe('the field of the zone of an Ort', () => {
    const field = placeZoneField('zeitzone2') as unknown as Field;

    it('has no binding button, unlike the zone of the widget', () => {
        const widgetZone = zoneFields().find(({ name }) => name === 'zeitzone') as unknown as Field;

        expect([field.noBinding, widgetZone.noBinding]).toEqual([true, undefined]);
    });

    it('stores a zone under its own name', () => {
        const { input, stored } = mountFieldOf(field, { zeitzone: 'Asia/Tokyo' });
        typeInto(input, 'kathmandu');
        press(input, 'Enter');

        expect(stored.mock.calls).toEqual([[{ zeitzone2: 'Asia/Katmandu' }]]);
    });

    it.each([
        ['has none', {}, 'datetime_zeitzone_widget(Europe/Berlin)'],
        ['has one', { zeitzone: 'Asia/Tokyo' }, 'datetime_zeitzone_widget(Asia/Tokyo)'],
        ['has one bound', { zeitzone: '{zone.val}' }, 'datetime_zeitzone_widget_kurz'],
    ])('says while empty that the widget’s zone holds, when the widget %s', (_case, widget, hint) => {
        const { input, hint: said } = mountFieldOf(field, widget);

        expect([input.value, said()]).toEqual(['', hint]);
    });

    it('says only that the widget’s zone holds when the selected widgets have different ones', () => {
        const { hint } = mountFieldOf(field, { zeitzone: 'Asia/Tokyo' }, { zeitzone: 'UTC' });

        expect(hint()).toBe('datetime_zeitzone_widget_kurz');
    });

    it('shows the zone of the Ort, not the widget’s', () => {
        const { input, hint } = mountFieldOf(field, { zeitzone: 'Asia/Tokyo', zeitzone2: 'UTC' });

        expect([input.value, hint()]).toEqual(['UTC', undefined]);
    });
});
