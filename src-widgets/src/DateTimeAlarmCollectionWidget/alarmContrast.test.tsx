/**
 * The Kontrast-Orakel of the Wecker (spec „Wecker“ → Töne, „Theme und Farbe“; ADR-0124, ADR-0136, ADR-0143 Nr. 4):
 * every part it draws — Tageszeit, neighbours, Wochentag-Knöpfe, Schalter, Nächste-Zeile, Stellmeldung — on, off and with an
 * unreadable time, in vis-2 without a Collection-Theme and under every Vorlage, Glas among them
 * ({@link module:lib/testing/drawnContrast}).
 *
 * @module DateTimeAlarmCollectionWidget/alarmContrast.test
 */
import { mountAlarm } from '../lib/testing/alarmScene';

import { beforeEach, describe, expect, it } from 'vitest';

import { THEMES } from '../lib/testing/contrastGrounds';
import type { DateTimeScene } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { ORACLE_TIMEOUT, drawnContrastIn } from '../lib/testing/drawnContrast';
import { reportedStates } from '../lib/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';

const { wecker: W, wochentage: WT } = SIMULATED_STELLWERT_IDS;

/** A Wecker on weekdays with Aktiv bound, every Stellwert writable; its time and Aktiv as given. */
const alarm = (time: string, on: boolean): DateTimeScene => ({
    data: {
        tageszeit: W.tageszeit,
        tageszeitObject: { _id: W.tageszeit, type: 'string', write: true },
        tageszeitForm: 'HH:mm',
        wochentage: WT.werktags,
        wochentageObject: { _id: WT.werktags, type: 'string', write: true },
        aktiv: W.aktiv,
        aktivObject: { _id: W.aktiv, type: 'boolean', write: true },
    },
    values: reportedStates({ [W.tageszeit]: time, [WT.werktags]: '[1,2,3,4,5]', [W.aktiv]: on }, PRUEFMOMENT - 60_000),
});

beforeEach(() => setDeviceClock());

describe('every part of the Wecker holds its contrast', () => {
    it.each(THEMES)(
        'in %s',
        async (_name, user) => {
            const oracle = drawnContrastIn(user);

            await oracle.onTheCard('on', mountAlarm(alarm('06:30', true)));
            await oracle.onTheCard('off', mountAlarm(alarm('06:30', false)));
            await oracle.onTheCard('time unreadable', mountAlarm(alarm('6 Uhr 30', true)));

            expect(oracle.short()).toEqual([]);
        },
        ORACLE_TIMEOUT,
    );

    it(
        'under the sky of every hour',
        async () => {
            const oracle = drawnContrastIn(null);

            for (let hour = 0; hour < 24; hour += 1) {
                const time = `${String(hour).padStart(2, '0')}:20`;
                const card = await oracle.onTheCard(time, mountAlarm(alarm(time, true)));
                expect(card.querySelector('[data-datetime-wake-sky]')).not.toBeNull();
            }

            expect(oracle.short()).toEqual([]);
        },
        ORACLE_TIMEOUT,
    );
});
