/**
 * The Wecker's panel notes per Stellwert (ADR-0142 no. 9, ADR-0143): directly under each Stellwert at most one
 * statement, in this order — a form or type that does not fit, at once; an unreadable value, after the family's five
 * seconds; a missing data point, mild, after them. Empty and „nicht gespeichert“ are no statements; under a
 * multi-selection the panel says nothing. The widget tells, the panel works nothing out.
 *
 * @module DateTimeAlarmCollectionWidget/alarmPanel.test
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { mountAlarm } from '../lib/testing/alarmScene';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { panelNote } from '../lib/testing/panelNote';
import DateTimeAlarmCollectionWidget from './DateTimeAlarmCollectionWidget';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const TAGESZEIT = `${P}.wecker.tageszeit`;
const WOCHENTAGE = `${P}.wochentage.werktags`;
const AKTIV = `${P}.wecker.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

beforeEach(() => setDeviceClock());

afterEach(() => {
    document.body.innerHTML = '';
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The reported states: each value with its `ts` and `lc`. */
const reportedAt = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, BEFORE],
            [`${id}.lc`, BEFORE],
        ]),
    );

/** One Stellwert as bound: its value (none: no state reported), its data point's type and writability. */
interface Binding {
    readonly value?: unknown;
    readonly type?: string;
    readonly write?: boolean;
}

/** A Wecker on the canvas of the editor, bound as given, with more data. */
const alarm = (
    {
        time,
        days,
        active,
    }: { readonly time?: Binding & { readonly form?: string }; readonly days?: Binding; readonly active?: Binding },
    data: Record<string, unknown> = {},
): DateTimeScene => {
    const bindings = [
        ['tageszeit', TAGESZEIT, time],
        ['wochentage', WOCHENTAGE, days],
        ['aktiv', AKTIV, active],
    ] as const;
    return {
        editMode: true,
        data: {
            ...Object.fromEntries(
                bindings.flatMap(([name, id, binding]) =>
                    binding
                        ? [
                              [name, id],
                              [
                                  `${name}Object`,
                                  { _id: id, type: binding.type ?? 'string', write: binding.write ?? true },
                              ],
                          ]
                        : [],
                ),
            ),
            ...(time && { tageszeitForm: time.form ?? 'HH:mm' }),
            ...data,
        },
        values: reportedAt(
            Object.fromEntries(
                bindings.flatMap(([, id, binding]) => (binding && 'value' in binding ? [[id, binding.value]] : [])),
            ),
        ),
    };
};

/** What the panel says under a Stellwert. */
const noteOf = (about: string, selected?: string[]): (() => string | undefined) =>
    panelNote(DateTimeAlarmCollectionWidget, about, selected);

/** A line of a note: the Stellwert, then why. */
const line = (name: string, why: string): string => `datetime_ausfall_zeile(datetime_stellwert_${name}|${why})`;

describe('the note under the Tageszeit', () => {
    it.each<[string, Binding & { form?: string }, string]>([
        [
            'a number form on a text state',
            { value: '06:30', form: 'minuten' },
            'datetime_ausfall_form_typ(minuten|string)',
        ],
        ['a pattern on a number state', { value: 390, type: 'number' }, 'datetime_ausfall_form_typ(HH:mm|number)'],
        ['a pattern on a truth value', { value: true, type: 'boolean' }, 'datetime_ausfall_form_typ(HH:mm|boolean)'],
        [
            'an own pattern without minutes',
            { value: '06', form: 'HH Uhr' },
            'datetime_ausfall_form_passt_nicht(HH Uhr|datetime_stellwert_tageszeit)',
        ],
        [
            'a form of a Kalendertag',
            { value: '06:30', form: 'YYYY-MM-DD' },
            'datetime_ausfall_form_passt_nicht(YYYY-MM-DD|datetime_stellwert_tageszeit)',
        ],
        [
            'a form this version does not know',
            { value: '06:30', form: 'Uhr' },
            'datetime_ausfall_eintrag_unbekannt(Uhr)',
        ],
    ])('says at once that %s does not fit, and that nothing is written', async (_case, time, why) => {
        const note = noteOf('tageszeit');
        await mountAlarm(alarm({ time }));

        expect(note()).toBe(line('tageszeit', why));
    });

    it('names an unreadable value after the five seconds, not before', async () => {
        const note = noteOf('tageszeit');
        await mountAlarm(alarm({ time: { value: '6.30 Uhr' } }));
        await pass(4_900);
        expect(note()).toBeUndefined();
        await pass(100);

        expect(note()).toBe(line('tageszeit', 'datetime_ausfall_eintrag_form(6.30 Uhr|HH:mm)'));
    });

    it('names a missing data point mildly after the five seconds', async () => {
        const note = noteOf('tageszeit');
        await mountAlarm(alarm({ time: {} }));
        await pass(4_900);
        expect(note()).toBeUndefined();
        await pass(100);

        expect(note()).toBe(line('tageszeit', 'datetime_ausfall_stellwert_fehlt'));
    });

    it('says nothing of an empty value, nor of a value that reads', async () => {
        const empty = noteOf('tageszeit');
        await mountAlarm(alarm({ time: { value: null } }));
        await pass(6_000);
        expect(empty()).toBeUndefined();
        document.body.innerHTML = '';

        const fine = noteOf('tageszeit');
        await mountAlarm(alarm({ time: { value: '06:30' } }));
        await pass(6_000);
        expect(fine()).toBeUndefined();
    });

    it('says only the first in rank: a form that does not fit before the missing data point', async () => {
        const note = noteOf('tageszeit');
        await mountAlarm(alarm({ time: { form: 'minuten' } }));
        await pass(6_000);

        expect(note()).toBe(line('tageszeit', 'datetime_ausfall_form_typ(minuten|string)'));
    });

    it('says nothing of „nicht gespeichert“: a rejected write is no statement of the panel', async () => {
        const note = noteOf('tageszeit');
        const widget = await mountAlarm({ ...alarm({ time: { value: '06:30' } }), answer: 'rejected' });
        await act(async () => {
            const plus = widget.container.querySelector<HTMLButtonElement>('[data-datetime-step-minute="up"]')!;
            plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            plus.click();
            await Promise.resolve();
        });
        await pass(6_000);

        expect(widget.container.textContent).toContain('datetime_stellmeldung_nicht_gespeichert');
        expect(note()).toBeUndefined();
    });

    it('says nothing under a multi-selection', async () => {
        const note = noteOf('tageszeit', ['w000001', 'w000002']);
        await mountAlarm(alarm({ time: { value: '06:30', form: 'minuten' } }));

        expect(note()).toBeUndefined();
    });
});

describe('the note under the Wochentage', () => {
    it('says at once that a number state takes no list of weekdays', async () => {
        const note = noteOf('wochentage');
        await mountAlarm(alarm({ time: { value: '06:30' }, days: { value: 31, type: 'number' } }));

        expect(note()).toBe(line('wochentage', 'datetime_ausfall_typ_wochentage(number)'));
    });

    it('says at once that a json state takes no weekday codes (ADR-0132 Nachtrag 2026-12-11)', async () => {
        const note = noteOf('wochentage');
        await mountAlarm(
            alarm({ time: { value: '06:30' }, days: { value: 'MO', type: 'json' } }, { wochentageForm: 'kuerzel' }),
        );

        expect(note()).toBe(line('wochentage', 'datetime_ausfall_form_typ(kuerzel|json)'));
    });

    it('says at once that it does not know a stored form of the Wochentage', async () => {
        const note = noteOf('wochentage');
        await mountAlarm(alarm({ time: { value: '06:30' }, days: { value: '[1]' } }, { wochentageForm: 'bitmaske' }));

        expect(note()).toBe(line('wochentage', 'datetime_ausfall_eintrag_unbekannt(bitmaske)'));
    });

    it('names a value that is no list of weekdays after the five seconds', async () => {
        const note = noteOf('wochentage');
        await mountAlarm(alarm({ time: { value: '06:30' }, days: { value: 'Mo-Fr' } }));
        expect(note()).toBeUndefined();
        await pass(5_000);

        expect(note()).toBe(line('wochentage', 'datetime_ausfall_wochentage_unlesbar(Mo-Fr)'));
    });

    it('names a missing data point mildly', async () => {
        const note = noteOf('wochentage');
        await mountAlarm(alarm({ time: { value: '06:30' }, days: {} }));
        await pass(5_000);

        expect(note()).toBe(line('wochentage', 'datetime_ausfall_stellwert_fehlt'));
    });
});

describe('the note under Aktiv', () => {
    it('says at once that a state of another type takes no truth value', async () => {
        const note = noteOf('aktiv');
        await mountAlarm(alarm({ time: { value: '06:30' }, active: { value: 1, type: 'number' } }));

        expect(note()).toBe(line('aktiv', 'datetime_ausfall_typ_aktiv(number)'));
    });

    it('names a value that is neither true nor false after the five seconds', async () => {
        const note = noteOf('aktiv');
        await mountAlarm(alarm({ time: { value: '06:30' }, active: { value: 'ja', type: 'mixed' } }));
        expect(note()).toBeUndefined();
        await pass(5_000);

        expect(note()).toBe(line('aktiv', 'datetime_ausfall_aktiv_unlesbar(ja)'));
    });

    it('says that „Beim Ändern einschalten“ needs an Aktiv that can be written, bound or not', async () => {
        const readOnly = noteOf('aktiv');
        await mountAlarm(
            alarm(
                { time: { value: '06:30' }, active: { value: false, type: 'boolean', write: false } },
                { beimAendernEinschalten: true },
            ),
        );
        expect(readOnly()).toBe('datetime_ausfall_einschalten');
        document.body.innerHTML = '';

        const unbound = noteOf('aktiv');
        await mountAlarm(alarm({ time: { value: '06:30' } }, { beimAendernEinschalten: true }));
        expect(unbound()).toBe('datetime_ausfall_einschalten');
    });

    it('says nothing of „Beim Ändern einschalten“ with an Aktiv that can be written', async () => {
        const note = noteOf('aktiv');
        await mountAlarm(
            alarm(
                { time: { value: '06:30' }, active: { value: false, type: 'boolean' } },
                { beimAendernEinschalten: true },
            ),
        );
        await pass(6_000);

        expect(note()).toBeUndefined();
    });
});

describe('the help texts of the Wecker', () => {
    /** The tooltip of a field of the panel. */
    const fieldOf = (name: string): { tooltip?: unknown } | undefined =>
        DateTimeAlarmCollectionWidget.getWidgetInfo()
            .visAttrs.flatMap(group => group.fields)
            .find(field => field.name === name) as { tooltip?: unknown } | undefined;
    const tooltipOf = (name: string): unknown => fieldOf(name)?.tooltip;

    it('tell that „Einfach“ only shows and is set in the Mini-Dialog, and that „Nur anzeigen“ locks there too', () => {
        expect(tooltipOf('ansicht')).toBe('datetime_ansicht_tooltip');
        expect(tooltipOf('onlyDisplay')).toBe('datetime_nur_anzeigen_tooltip');
    });
});
