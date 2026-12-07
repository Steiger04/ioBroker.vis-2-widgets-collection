/**
 * The Lese-Naht of the entries (ADR-0131): an entry with its data point alone — as the assistant inserts it — shows
 * what it shows once its data point was picked in the panel, reading Deutung, form, comment and unit from the object;
 * what is set wins, no name is derived, and the widget data stay as they are. At the widget seam, with the host's
 * `getObject` over the Nachgebildete Zeitangaben.
 *
 * @module DateTimePointsCollectionWidget/pointsReadSeam.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '../lib/testing/deviceClock';
import { mountPoints } from '../lib/testing/pointsScene';
import { SIMULATED_IDS, simulatedObject, simulatedValues } from '../lib/testing/simulatedTimes';
import { pointFieldsOf } from '../lib/datetime/pointsFields';

type Data = Record<string, unknown>;

/** 14:05 on the Prüftag in Berlin. */
const NOW = Date.parse('2026-09-04T14:05:00+02:00');
const ZONE = 'Europe/Berlin';

/** The value and the name of every row as they stand. */
const rowsOf = (container: HTMLElement): [string, string][] =>
    [...container.querySelectorAll<HTMLElement>('[data-datetime-entry]')].map(row => [
        row.querySelector('[data-datetime-name]')?.textContent ?? '',
        row.querySelector<HTMLElement>('[data-datetime-value]')?.textContent ?? '',
    ]);

/** Lets the objects arrive. */
const settle = (): Promise<void> =>
    act(async () => {
        for (let turn = 0; turn < 20; turn++) {
            await Promise.resolve();
        }
    });

/** What the panel stores once the user picked each data point in turn, names apart. */
async function picked(ids: readonly string[]): Promise<Data> {
    let stored: Data = { eintragAnzahl: ids.length };
    for (const [index, id] of ids.entries()) {
        const n = index + 1;
        const field = pointFieldsOf(n).find(({ name }) => name === `datenpunkt${n}`) as unknown as {
            onChange: (field: unknown, data: Data, change: (data: Data) => void, socket: unknown) => Promise<void>;
        };
        stored = { ...stored, [`datenpunkt${n}`]: id, [`bezeichnung${n}`]: `Eintrag ${n}` };
        await field.onChange(field, { ...stored }, changed => (stored = changed), { getObject: simulatedObject });
        await act(() => vi.runAllTimersAsync());
    }
    return stored;
}

/** The data the assistant leaves: the data points alone. */
const onlyIds = (ids: readonly string[]): Data =>
    Object.fromEntries([['eintragAnzahl', ids.length], ...ids.map((id, index) => [`datenpunkt${index + 1}`, id])]);

beforeEach(() => setDeviceClock(NOW, ZONE));

describe('an entry with its data point alone', () => {
    const IDS = [
        SIMULATED_IDS.astro.sunset,
        SIMULATED_IDS.trashschedule.restmuell.nextDate,
        SIMULATED_IDS.trashschedule.next,
        SIMULATED_IDS.restdauer.min,
        SIMULATED_IDS.restdauer.hmm,
        SIMULATED_IDS.zeitpunkte.ms,
        SIMULATED_IDS.zeitpunkte.iso,
        SIMULATED_IDS.koeder.sunset,
    ];

    it('shows what the entry shows whose data point was picked in the panel, and keeps the data as they are', async () => {
        const values = simulatedValues({ at: NOW, zone: ZONE });
        const reference = await mountPoints({ data: await picked(IDS), values, objects: simulatedObject });
        await settle();
        const data = onlyIds(IDS);
        const before = structuredClone(data);
        const inserted = await mountPoints({ data, values, objects: simulatedObject });
        await settle();

        const shown = rowsOf(inserted.container);
        expect(shown.map(([, value]) => value)).toEqual(rowsOf(reference.container).map(([, value]) => value));
        // Read, not guessed: the astro time from its comment, the bin's day, the remaining time, the decoy unreadable.
        expect(shown.map(([, value]) => value)).toEqual([
            '4 Std.',
            'morgen',
            'heute',
            '42 Min.',
            '1 Std. 25 Min.',
            '3 Std.',
            '9 Tage',
            '–',
        ]);
        expect(data).toEqual(before);
    });

    it('derives no name', async () => {
        const inserted = await mountPoints({
            data: onlyIds([SIMULATED_IDS.astro.sunset]),
            values: simulatedValues({ at: NOW, zone: ZONE }),
            objects: simulatedObject,
        });
        await settle();

        expect(rowsOf(inserted.container)[0][0]).toBe('datetime_eintrag_n(1)');
    });

    it('reads only what is missing: a set form, Deutung or unit wins', async () => {
        const Z = SIMULATED_IDS.zeitpunkte;
        const R = SIMULATED_IDS.restdauer;
        const inserted = await mountPoints({
            data: {
                eintragAnzahl: 4,
                // The Deutung set, the form missing: the form of the object.
                datenpunkt1: Z.iso,
                deutung1: 'zeitpunkt',
                // A set form that does not fit: unreadable, not repaired.
                datenpunkt2: Z.iso,
                form2: 'timestamp',
                // A remaining time without its unit: the object's unit.
                datenpunkt3: R.min,
                deutung3: 'restdauer',
                // „Since“ needs no form: nothing to read.
                datenpunkt4: SIMULATED_IDS.seit.bewegung,
                deutung4: 'aenderung',
            },
            values: simulatedValues({ at: NOW, zone: ZONE }),
            objects: simulatedObject,
        });
        await settle();

        expect(rowsOf(inserted.container).map(([, value]) => value)).toEqual([
            '9 Tage',
            '–',
            '42 Min.',
            'datetime_abstand_seit(12 Min.)',
        ]);
    });
});
