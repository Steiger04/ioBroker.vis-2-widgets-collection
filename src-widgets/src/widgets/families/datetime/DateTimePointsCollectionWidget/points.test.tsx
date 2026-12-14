/**
 * The Zeitpunkte, rendered from raw data: a row per entry with its name and how long its Bezugspunkt is still ahead
 * or how long ago it was (ADR-0131), the Ruhetext without entries, and what a row shows while its value loads, once
 * it is missing, and without a data point.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/points.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { mountPoints } from '@/testing/pointsScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { reportedState } from '@/testing/reportedState';
import { LANGUAGES } from '@/testing/hostLanguage';

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Every row as it stands: name and value; the value empty while its room stays empty. */
const rowsOf = (container: HTMLElement): [string, string][] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => {
        const value = row.querySelector<HTMLElement>('[data-datetime-value]');
        return [
            row.querySelector('[data-datetime-name]')?.textContent ?? '',
            value?.style.visibility === 'hidden' ? '' : (value?.textContent ?? ''),
        ];
    });

/** One entry reading the moment of the state `p.1` as a number. */
const ONE_ENTRY = { eintragAnzahl: 1, bezeichnung1: 'Abfahrt', datenpunkt1: 'p.1', form1: 'timestamp' };

beforeEach(() => setDeviceClock());

describe('a freshly placed Zeitpunkte widget', () => {
    it('shows the Ruhetext: no entries', async () => {
        const { container } = await mountPoints();

        expect(rowsOf(container)).toEqual([]);
        expect(container.querySelector('[data-datetime-rest]')?.textContent).toBe('datetime_keine_eintraege');
    });
});

describe('an entry with the Deutung zeitpunkt', () => {
    it('shows how long its moment is still ahead, as ms', async () => {
        const { container } = await mountPoints({
            data: ONE_ENTRY,
            values: reportedState('p.1', { val: PRUEFMOMENT + 42 * MINUTE }),
        });

        expect(rowsOf(container)).toEqual([['Abfahrt', '42 Min.']]);
    });

    it('reads a number below 10¹¹ as seconds', async () => {
        const { container } = await mountPoints({
            data: ONE_ENTRY,
            values: reportedState('p.1', { val: (PRUEFMOMENT + 3 * HOUR + 12 * MINUTE) / 1000 }),
        });

        expect(rowsOf(container)).toEqual([['Abfahrt', '3 Std. 12 Min.']]);
    });

    it('reads an ISO text in the form iso', async () => {
        const { container } = await mountPoints({
            data: { ...ONE_ENTRY, form1: 'iso' },
            values: reportedState('p.1', { val: '2026-09-07T10:00:00Z' }),
        });

        expect(rowsOf(container)).toEqual([['Abfahrt', '3 Tage']]);
    });

    it('shows how long ago a moment was, and „gerade eben“ under a minute', async () => {
        const { container } = await mountPoints({
            data: { ...ONE_ENTRY, eintragAnzahl: 2, datenpunkt2: 'p.2', form2: 'timestamp' },
            values: {
                ...reportedState('p.1', { val: PRUEFMOMENT - 3 * MINUTE - 30_000 }),
                ...reportedState('p.2', { val: PRUEFMOMENT - 20_000 }),
            },
        });

        expect(rowsOf(container)).toEqual([
            ['Abfahrt', 'datetime_abstand_vor(3 Min.)'],
            ['datetime_eintrag_n(2)', 'datetime_gerade_eben'],
        ]);
    });

    it('counts on by the minute: ahead it rounds up, so 41:30 still reads 42', async () => {
        const { container } = await mountPoints({
            data: ONE_ENTRY,
            values: reportedState('p.1', { val: PRUEFMOMENT + 41 * MINUTE + 30_000 }),
        });
        expect(rowsOf(container)).toEqual([['Abfahrt', '42 Min.']]);

        pass(MINUTE);
        expect(rowsOf(container)).toEqual([['Abfahrt', '41 Min.']]);

        pass(41 * MINUTE);
        expect(rowsOf(container)).toEqual([['Abfahrt', 'datetime_gerade_eben']]);

        pass(MINUTE);
        expect(rowsOf(container)).toEqual([['Abfahrt', 'datetime_abstand_vor(1 Min.)']]);
    });

    it('puts every digit in a Ziffernplatz', async () => {
        const { container } = await mountPoints({
            data: ONE_ENTRY,
            values: reportedState('p.1', { val: PRUEFMOMENT + 3 * HOUR + 12 * MINUTE }),
        });
        const digits = [...container.querySelectorAll('[data-datetime-value] [data-datetime-digit]')];

        expect(digits.map(digit => digit.textContent).join('')).toBe('312');
    });
});

describe('a row without a value', () => {
    it('shows „–“ at once without a data point, and „Eintrag n“ without a name', async () => {
        const { container } = await mountPoints({ data: { eintragAnzahl: 1 } });

        expect(rowsOf(container)).toEqual([['datetime_eintrag_n(1)', '–']]);
    });

    it('keeps its room empty while its state loads, at most 5 s, then shows „–“', async () => {
        const { container } = await mountPoints({ data: ONE_ENTRY });
        expect(rowsOf(container)).toEqual([['Abfahrt', '']]);

        pass(4_900);
        expect(rowsOf(container)).toEqual([['Abfahrt', '']]);

        pass(200);
        expect(rowsOf(container)).toEqual([['Abfahrt', '–']]);
    });

    it('waits for itself: an entry set up later waits its own 5 s', async () => {
        const widget = await mountPoints({ data: ONE_ENTRY });
        pass(3_000);
        await widget.update({ data: { ...ONE_ENTRY, eintragAnzahl: 2, datenpunkt2: 'p.2', form2: 'timestamp' } });

        pass(2_100);
        expect(rowsOf(widget.container)).toEqual([
            ['Abfahrt', '–'],
            ['datetime_eintrag_n(2)', ''],
        ]);

        pass(3_000);
        expect(rowsOf(widget.container)).toEqual([
            ['Abfahrt', '–'],
            ['datetime_eintrag_n(2)', '–'],
        ]);
    });

    it('shows its value once its state comes, also after it counted as missing', async () => {
        const widget = await mountPoints({ data: ONE_ENTRY });
        pass(6_000);

        await widget.update({ values: reportedState('p.1', { val: PRUEFMOMENT + 42 * MINUTE }) });

        expect(rowsOf(widget.container)).toEqual([['Abfahrt', '42 Min.']]);
    });

    it.each([
        ['a value that does not read in its form', { val: 'bald' }, {}],
        ['a Deutung this version does not know', { val: PRUEFMOMENT }, { deutung1: 'spaeter' }],
        ['no form', { val: PRUEFMOMENT }, { form1: '' }],
    ])('shows „–“ for %s', async (_case, state, data) => {
        const { container } = await mountPoints({
            data: { ...ONE_ENTRY, ...data },
            values: reportedState('p.1', state),
        });

        expect(rowsOf(container)).toEqual([['Abfahrt', '–']]);
    });

    it('shows „–“ for every moment while the server has not answered', async () => {
        const { container } = await mountPoints({
            data: { ...ONE_ENTRY, zeitquelle: 'server' },
            values: reportedState('p.1', { val: PRUEFMOMENT + 42 * MINUTE }),
        });
        pass(6_000);

        expect(rowsOf(container)).toEqual([['Abfahrt', '–']]);
    });
});

describe('the number of entries', () => {
    it.each([
        ['a number as text', '2', 2],
        ['a fraction, cut as the panel cuts it', 2.7, 2],
        ['below zero', -1, 0],
        ['no number', 'viele', 0],
    ])('is what the panel counts for %s', async (_case, eintragAnzahl, rows) => {
        const { container } = await mountPoints({ data: { eintragAnzahl } });

        expect(rowsOf(container)).toHaveLength(rows);
    });

    it('stops at 99, as the panel does', async () => {
        const { container } = await mountPoints({ data: { eintragAnzahl: 150 }, box: { width: 480, height: 9000 } });

        expect(rowsOf(container)).toHaveLength(99);
    });
});

describe('the width of the values', () => {
    const five = { eintragAnzahl: 5 };

    it('counts as measured: values too wide to stand beside the names stand below them', async () => {
        const box = { width: 232, height: 248 };
        const narrow = await mountPoints({ data: five, box, textWidths: { value: 6 } });
        const wide = await mountPoints({ data: five, box, textWidths: { value: 12 } });

        expect(narrow.container.querySelector('[data-datetime-form]')?.getAttribute('data-datetime-form')).toBe(
            'liste',
        );
        expect(wide.container.querySelector('[data-datetime-form]')?.getAttribute('data-datetime-form')).not.toBe(
            'liste',
        );
    });
});

describe.each(LANGUAGES)('the Abstand in %s', lang => {
    it('is never empty and stands with every digit in a Ziffernplatz, ahead and behind', async () => {
        const { container } = await mountPoints({
            lang,
            data: { ...ONE_ENTRY, eintragAnzahl: 2, datenpunkt2: 'p.2', form2: 'timestamp' },
            values: {
                ...reportedState('p.1', { val: PRUEFMOMENT + 3 * HOUR + 12 * MINUTE }),
                ...reportedState('p.2', { val: PRUEFMOMENT - 3 * DAY }),
            },
        });

        for (const value of container.querySelectorAll<HTMLElement>('[data-datetime-value]')) {
            const text = value.textContent ?? '';
            const placed = [...value.querySelectorAll('[data-datetime-digit]')].map(digit => digit.textContent);

            expect(text.trim()).not.toBe('');
            expect(placed.join('')).toBe(text.replace(/\D/g, ''));
            expect(placed.length).toBeGreaterThan(0);
        }
    });
});
