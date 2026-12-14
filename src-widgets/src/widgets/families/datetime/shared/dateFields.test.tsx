/**
 * The fields of the date in the attribute panel.
 *
 * @module widgets/families/datetime/shared/dateFields.test
 */
import { act } from 'react';
import { createTheme } from '@mui/material';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountDayView } from '@/testing/dayViewScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { renderComponent } from '@/testing/testHarness';
import { dateFields, weekAndMoonFields } from './dateFields';

beforeEach(() => setDeviceClock());
afterEach(() => void vi.unstubAllGlobals());

interface PanelField {
    name: string;
    hidden?: (data: Record<string, unknown>) => boolean;
    options?: { value: string; label: string }[];
    component?: (field: unknown, data: unknown, onDataChange: unknown, props: unknown) => React.ReactElement;
}

/** The fields as the host keeps them: made once, while the widget types load. */
const FIELDS = [...dateFields(), ...weekAndMoonFields()] as unknown as PanelField[];

const fieldOf = (name: string): PanelField => FIELDS.find(field => field.name === name) as PanelField;

/** The choices of the Datumsformat as the panel shows them. */
const choices = (): Record<string, string> =>
    Object.fromEntries((fieldOf('datumsformat').options ?? []).map(({ value, label }) => [value, label]));

describe('the choice of the date format', () => {
    it.each(['de', 'en', 'pt', 'zh-cn'])('shows what the widget shows (%s)', async lang => {
        vi.stubGlobal('sysLang', lang);
        const { container, update } = await mountDayView({ data: {}, lang });

        for (const datumsformat of ['lang', 'langJahr', 'kurz']) {
            await update({ data: { datumsformat, kalenderwocheZeigen: false } });
            expect(choices()[datumsformat]).toBe(container.querySelector('[data-datetime-date]')?.textContent);
        }
    });

    it('names ioBroker’s format and the own pattern', () => {
        expect(choices()).toMatchObject({
            system: 'datetime_datumsformat_system',
            muster: 'datetime_datumsformat_muster',
        });
    });

    /** The field as the panel shows it, with the data of each selected widget. */
    const mountField = (
        ...selected: Record<string, unknown>[]
    ): { shown: HTMLElement; stored: ReturnType<typeof vi.fn> } => {
        const field = fieldOf('datumsformat');
        const stored = vi.fn();
        const widgets = Object.fromEntries(selected.map((data, index) => [`w${index}`, { data }]));
        const props = {
            context: { theme: createTheme(), views: { view: { widgets } } },
            selectedView: 'view',
            selectedWidgets: Object.keys(widgets),
        };
        const { container } = renderComponent(
            () => field.component?.(field, selected[0], stored, props) as React.ReactElement,
            {},
        );
        return { shown: container.querySelector('[role="combobox"]') as HTMLElement, stored };
    };

    it.each([
        [[{ datumsformat: 'langJahr' }], 'langJahr'],
        // A missing and an unknown format read as the widget reads them.
        [[{}], 'lang'],
        [[{ datumsformat: 'x' }], 'lang'],
        [[{ datumsformat: 'kurz' }, { datumsformat: 'kurz' }], 'kurz'],
    ])('shows the format of %j', (selected, name) => {
        vi.stubGlobal('sysLang', 'de');
        expect(mountField(...selected).shown.textContent).toBe(choices()[name]);
    });

    it('names no format where the selected widgets differ', () => {
        expect(mountField({ datumsformat: 'kurz' }, {}).shown.textContent).toBe('frame_field_mixed');
    });

    it('stores what is chosen', () => {
        vi.stubGlobal('sysLang', 'de');
        const { shown, stored } = mountField({});
        act(() => void shown.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 })));
        const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
        expect(options.map(option => option.textContent)).toEqual(Object.values(choices()));

        act(() => options[2].click());
        expect(stored).toHaveBeenCalledExactlyOnceWith({ datumsformat: 'kurz' });
    });
});

describe('the fields of the date', () => {
    /** The date's fields that show with some stored data. */
    const shown = (data: Record<string, unknown>): string[] =>
        FIELDS.filter(({ name, hidden }) => /^(datum|kalender|mond)/.test(name) && !hidden?.(data)).map(
            ({ name }) => name,
        );
    const PATTERN = ['datumsmuster', 'datumsmuster:bausteine'];

    it.each([
        [{}, ['datumZeigen', 'datumsformat', 'kalenderwocheZeigen', 'mondZeigen']],
        [{ datumZeigen: false }, ['datumZeigen']],
        [{ datumZeigen: false, datumsformat: 'muster' }, ['datumZeigen']],
        [{ datumsformat: 'muster' }, ['datumZeigen', 'datumsformat', ...PATTERN, 'kalenderwocheZeigen', 'mondZeigen']],
        // What is bound may have any value.
        [{ datumZeigen: '{a.val}' }, ['datumZeigen', 'datumsformat', 'kalenderwocheZeigen', 'mondZeigen']],
        [{ datumsformat: '{a.val}' }, ['datumZeigen', 'datumsformat', ...PATTERN, 'kalenderwocheZeigen', 'mondZeigen']],
    ])('show with %o only where they have an effect', (data, names) => {
        expect(shown(data)).toEqual(names);
    });

    it('explain the pattern with a date of today', () => {
        vi.stubGlobal('sysLang', 'de');
        const field = fieldOf('datumsmuster:bausteine');
        const { container } = renderComponent(
            () => field.component?.(field, {}, vi.fn(), { context: { theme: createTheme() } }) as React.ReactElement,
            {},
        );

        expect(container.querySelector('[data-info-box]')?.textContent).toBe('datetime_datumsmuster_hilfe(04-Sept)');
    });
});
