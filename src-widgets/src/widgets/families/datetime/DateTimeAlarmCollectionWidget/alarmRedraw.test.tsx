/**
 * What a new minute draws again in the Wecker (ADR-0129): the face only when the Nächste-Zeile changes, on the change
 * of the minute; between two minutes nothing.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/alarmRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AlarmFaceModule from './AlarmFace';

/** How often the face was drawn. */
const drawn = vi.hoisted(() => ({ face: 0 }));

vi.mock('./AlarmFace', async importOriginal => {
    const original = await importOriginal<typeof AlarmFaceModule>();
    const Inner = original.default;
    return {
        ...original,
        default: (props: AlarmFaceModule.AlarmFaceProps): ReactNode => {
            drawn.face += 1;
            return Inner(props);
        },
    };
});

import { mountAlarm } from './alarmScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';

const TAGESZEIT = '0_userdata.0.collection-test-states.zeit-datum.wecker.tageszeit';
/** Friday, 4 September 2026, 23:59 in Berlin. */
const FRIDAY_2359 = Date.parse('2026-09-04T21:59:00Z');

/** Lets time pass. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

const nextLine = (container: HTMLElement): string =>
    container.querySelector('[data-datetime-alarm-next]')?.textContent ?? '';

beforeEach(() => {
    setDeviceClock(FRIDAY_2359);
    speak('en');
});

describe('the beat in the Wecker', () => {
    it('draws nothing between two minutes, and the new line on the change of the minute', async () => {
        const { container } = await mountAlarm({
            lang: 'en',
            data: {
                tageszeit: TAGESZEIT,
                tageszeitObject: { _id: TAGESZEIT, type: 'string', write: true },
                tageszeitForm: 'HH:mm',
            },
            values: {
                [`${TAGESZEIT}.val`]: '06:30',
                [`${TAGESZEIT}.ts`]: FRIDAY_2359 - 60_000,
                [`${TAGESZEIT}.lc`]: FRIDAY_2359 - 60_000,
            },
        });
        pass(1000);
        expect(nextLine(container)).toMatch(/^tomorrow · in /);
        const before = drawn.face;

        // Second by second up to the end of the minute: one act would gather the beats into one render.
        for (let second = 2; second < 60; second++) {
            pass(1000);
        }
        expect(drawn.face).toBe(before);

        pass(1000);

        expect(nextLine(container)).toMatch(/^today · in /);
        expect(drawn.face).toBeGreaterThan(before);
    });
});
