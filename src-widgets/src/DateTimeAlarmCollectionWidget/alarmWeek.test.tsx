/**
 * The Wecker's Wochentage, Aktiv and Nächste-Zeile (ADR-0136, ADR-0132, ADR-0134 no. 4 and 8 with the spec's reading
 * no. 9, ADR-0143 no. 5): the keys only with a bound Wochentage state, the switch only with Aktiv, „Beim Ändern
 * einschalten“ as the last step, the day and the Abstand of the next occurrence, „Aus“ and „an keinem Tag“. At the
 * widget seam.
 *
 * @module DateTimeAlarmCollectionWidget/alarmWeek.test
 */
import { mountAlarm } from '../lib/testing/alarmScene';

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { speak } from '../lib/testing/hostLanguage';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const TAGESZEIT = `${P}.wecker.tageszeit`;
const WOCHENTAGE = `${P}.wochentage.werktags`;
const AKTIV = `${P}.wecker.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

/** The German wording of the Wecker's new keys, until the catalogs carry them (they are synced from `en.json`). */
const GERMAN_PENDING: Readonly<Record<string, string>> = {
    datetime_wecker_naechste: '%s · in %s',
    datetime_vorlesen_wecker_naechste: '%s, in %s',
    datetime_wecker_aus: 'Aus',
    datetime_wecker_tage_nicht_gesetzt: 'Tage nicht gesetzt',
    datetime_wecker_tage_unlesbar: 'Tage unlesbar',
    datetime_wecker_uhrzeit_unlesbar: 'Uhrzeit unlesbar',
    datetime_wecker_aktiv: '%s aktiv',
    datetime_alarm_collection_widget: 'Wecker',
    datetime_steller_stunde_frueher: 'Eine Stunde früher',
    datetime_steller_stunde_spaeter: 'Eine Stunde später',
    datetime_steller_stunde: 'Stunde',
    datetime_steller_minute: 'Minute',
    datetime_vorlesen_wochentage: 'Wochentage',
    datetime_vorlesen_nicht_gesetzt: 'nicht gesetzt',
    datetime_vorlesen_unlesbar: 'unlesbar',
    datetime_stellmeldung_nicht_gespeichert: 'Nicht gespeichert',
    datetime_stellmeldung_nicht_gesetzt: 'Nicht gesetzt',
    datetime_wochentage_taeglich: 'täglich',
    datetime_wochentage_keiner: 'an keinem Tag',
    datetime_wochentage_wochenende: 'Wochenende',
    datetime_wecker_oeffnen: 'Wecker öffnen',
    datetime_vorlesen_wert_unlesbar: 'Wert unlesbar',
};

/** Lets the host translate into German; it falls back to the wording above where its catalog has none. */
function speakGerman(): void {
    speak('de');
    const host = window.visRxWidget as unknown as { t: (key: string, ...args: string[]) => string };
    const catalog = host.t;
    host.t = (key, ...args) => {
        try {
            return catalog(key, ...args);
        } catch (error) {
            if (!(key in GERMAN_PENDING)) {
                throw error;
            }
            return args.reduce((text, value) => text.replace('%s', value), GERMAN_PENDING[key]);
        }
    };
}

/** The reported states: each value with its `ts` and `lc`. */
function reportedAt(at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> {
    return Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );
}

/** What a Wecker is bound to: the Tageszeit always, Wochentage and Aktiv where given, each writable. */
interface Bound {
    readonly time?: unknown;
    readonly days?: unknown;
    readonly active?: unknown;
    readonly daysType?: string;
    readonly activeType?: string;
    readonly data?: Record<string, unknown>;
    /** The widget's language; English by default. */
    readonly lang?: string;
}

const alarm = ({
    time = '06:30',
    days,
    active,
    daysType = 'string',
    activeType = 'boolean',
    data = {},
    lang = 'en',
}: Bound): DateTimeScene => ({
    lang,
    data: {
        tageszeit: TAGESZEIT,
        tageszeitObject: { _id: TAGESZEIT, type: 'string', write: true },
        tageszeitForm: 'HH:mm',
        ...(days !== undefined && {
            wochentage: WOCHENTAGE,
            wochentageObject: { _id: WOCHENTAGE, type: daysType, write: true },
        }),
        ...(active !== undefined && { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: activeType, write: true } }),
        ...data,
    },
    values: reportedAt(BEFORE, {
        [TAGESZEIT]: time,
        ...(days !== undefined && { [WOCHENTAGE]: days }),
        ...(active !== undefined && { [AKTIV]: active }),
    }),
});

/** Lets the test's clock run, with what it brings. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

/** Clicks an element, as a user does. */
const click = (element: Element): Promise<void> =>
    act(async () => {
        (element as HTMLElement).click();
        await Promise.resolve();
    });

/** Taps a ± of the Steller, as a finger does. */
const tapKey = (widget: MountedDateTimeWidget, field: 'hour' | 'minute', direction: 'up' | 'down'): Promise<void> =>
    act(async () => {
        const button = widget.container.querySelector<HTMLButtonElement>(
            `[data-datetime-step-${field}="${direction}"]`,
        )!;
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
        button.click();
        await Promise.resolve();
    });

const nextLine = (widget: MountedDateTimeWidget): string =>
    widget.container.querySelector('[data-datetime-alarm-next]')?.textContent ?? '';
const shortText = (widget: MountedDateTimeWidget): string =>
    widget.container.querySelector('[data-datetime-alarm-days]')?.textContent ?? '';
const shortTone = (widget: MountedDateTimeWidget): string | null =>
    widget.container.querySelector('[data-datetime-alarm-days]')?.getAttribute('data-datetime-alarm-days') ?? null;
const keysOf = (widget: MountedDateTimeWidget): HTMLElement[] => [
    ...widget.container.querySelectorAll<HTMLElement>('[data-datetime-weekday-keys] button'),
];
/** The pressed keys, by their full names. */
const pressedOf = (widget: MountedDateTimeWidget): string[] =>
    keysOf(widget)
        .filter(key => key.getAttribute('aria-pressed') === 'true')
        .map(key => key.getAttribute('aria-label') ?? '');
const keyNamed = (widget: MountedDateTimeWidget, name: string): HTMLElement =>
    keysOf(widget).find(key => key.getAttribute('aria-label') === name)!;
const switchOf = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector<HTMLElement>('[role="switch"]');
const writesOf = (widget: MountedDateTimeWidget): unknown[][] => widget.writes.map(({ id, value }) => [id, value]);

/** Everything the live region says from now on. */
function announcementsOf(widget: MountedDateTimeWidget): string[] {
    const said: string[] = [];
    new MutationObserver(records =>
        records.forEach(record =>
            record.addedNodes.forEach(node => {
                if (node.textContent) {
                    said.push(node.textContent);
                }
            }),
        ),
    ).observe(widget.container.querySelector('[aria-live]')!, { childList: true, subtree: true });
    return said;
}

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

afterEach(() => {
    document.body.innerHTML = '';
    speak('en');
});

describe('the Nächste-Zeile', () => {
    it('says the day and, under 24 hours, the Abstand at the Prüfmoment: „morgen · in 16 Std. 25 Min.“', async () => {
        speakGerman();
        const widget = await mountAlarm(alarm({ lang: 'de' }));

        expect(nextLine(widget)).toBe('morgen · in 16 Std. 25 Min.');
    });

    it('says only the day from 24 hours on', async () => {
        speakGerman();
        // Mondays only: from Friday 14:05 that is three days ahead.
        const widget = await mountAlarm(alarm({ days: '[1]', lang: 'de' }));

        expect(nextLine(widget)).toBe('Mo');
    });

    it('turns „morgen“ into „heute“ as Friday 23:59 becomes Saturday 00:00', async () => {
        speakGerman();
        setDeviceClock(Date.parse('2026-09-04T21:59:00Z'));
        const widget = await mountAlarm(alarm({ lang: 'de' }));
        expect(nextLine(widget)).toBe('morgen · in 6 Std. 31 Min.');

        await pass(60_000);

        expect(nextLine(widget)).toBe('heute · in 6 Std. 30 Min.');
    });

    it('stays empty on no day, its place kept, and says „Aus“ when off: off wins', async () => {
        const none = await mountAlarm(alarm({ days: '[]', active: true }));
        expect(shortText(none)).toBe('no day');
        expect(nextLine(none)).toBe('');
        expect(none.container.querySelector('[data-datetime-alarm-next]')).not.toBeNull();
        document.body.innerHTML = '';

        const off = await mountAlarm(alarm({ days: '[]', active: false }));
        expect(shortText(off)).toBe('no day');
        expect(nextLine(off)).toBe('Off');
    });
});

describe('the tile', () => {
    it('says „Off“ below the Tageszeit when off, and the short text otherwise', async () => {
        const off = await mountAlarm({
            ...alarm({ days: '[1,2,3,4,5]', active: false }),
            box: { width: 180, height: 100 },
        });
        expect(shortText(off)).toBe('Off');
        document.body.innerHTML = '';

        const on = await mountAlarm({
            ...alarm({ days: '[1,2,3,4,5]', active: true }),
            box: { width: 180, height: 100 },
        });
        expect(shortText(on)).toBe('Mon–Fri');
    });
});

describe('the Wochentage', () => {
    it('say „every day“ without a Wochentage state, and have no keys', async () => {
        const widget = await mountAlarm(alarm({}));

        expect(shortText(widget)).toBe('every day');
        expect(keysOf(widget)).toEqual([]);
    });

    it('show the bound days as pressed keys and as the short text', async () => {
        speakGerman();
        const widget = await mountAlarm(alarm({ days: '[1,2,3,4,5]', lang: 'de' }));

        expect(shortText(widget)).toBe('Mo–Fr');
        expect(pressedOf(widget)).toEqual(['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag']);
    });

    it('write a tap after the rest, normalised', async () => {
        const widget = await mountAlarm(alarm({ days: '[1,2,3,4,5]' }));
        await click(keyNamed(widget, 'Saturday'));
        await pass(299);
        expect(widget.writes).toEqual([]);

        await pass(1);

        expect(writesOf(widget)).toEqual([[WOCHENTAGE, '[1,2,3,4,5,6]']]);
    });

    it('write [] when the last day goes', async () => {
        const widget = await mountAlarm(alarm({ days: '[1]' }));
        await click(keyNamed(widget, 'Monday'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[WOCHENTAGE, '[]']]);
        expect(shortText(widget)).toBe('no day');
    });

    it.each<[string, unknown, string, string]>([
        ['empty', null, 'Days not set', 'neutral'],
        ['unreadable', 'Mo-Fr', 'Days unreadable', 'error'],
    ])('press no key while %s, say so in the short text, and write [d] for a tap', async (_case, days, text, tone) => {
        const widget = await mountAlarm(alarm({ days }));
        expect(pressedOf(widget)).toEqual([]);
        expect(shortText(widget)).toBe(text);
        expect(shortTone(widget)).toBe(tone);
        // Nothing to recur on: no Nächste-Zeile.
        expect(nextLine(widget)).toBe('');

        await click(keyNamed(widget, 'Wednesday'));
        await pass(310);

        expect(writesOf(widget)).toEqual([[WOCHENTAGE, '[3]']]);
    });

    it('have no keys on a data point that takes no list, and say the value does not read', async () => {
        const widget = await mountAlarm(alarm({ days: 31, daysType: 'number' }));

        expect(keysOf(widget)).toEqual([]);
        expect(shortText(widget)).toBe('Days unreadable');
    });
});

describe('the switch', () => {
    it('stands only with Aktiv, and writes at once', async () => {
        const without = await mountAlarm(alarm({}));
        expect(switchOf(without)).toBeNull();
        document.body.innerHTML = '';

        const widget = await mountAlarm(alarm({ active: false, data: { bezeichnung: 'Weekdays' } }));
        const toggle = switchOf(widget)!;
        expect(toggle.getAttribute('aria-checked')).toBe('false');
        expect(toggle.getAttribute('aria-label')).toBe('Weekdays active');
        expect(nextLine(widget)).toBe('Off');

        await click(toggle);

        expect(writesOf(widget)).toEqual([[AKTIV, true]]);
    });

    it.each<[string, unknown, string]>([
        ['empty', null, 'not set'],
        ['unreadable', 'maybe', 'value unreadable'],
    ])('stands off while Aktiv is %s, counted as if there were none, and says so', async (_case, active, says) => {
        const widget = await mountAlarm(alarm({ active }));
        const toggle = switchOf(widget)!;

        expect(toggle.getAttribute('aria-checked')).toBe('false');
        const description = widget.container.querySelector(
            `#${CSS.escape(toggle.getAttribute('aria-describedby') ?? '')}`,
        );
        expect(description?.textContent).toBe(says);
        expect(nextLine(widget)).toMatch(/^tomorrow · in /);
    });

    it('has no switch on a data point that takes no truth value', async () => {
        const widget = await mountAlarm(alarm({ active: 1, activeType: 'number' }));

        expect(switchOf(widget)).toBeNull();
    });
});

describe('„Beim Ändern einschalten“', () => {
    it('adds Aktiv = on as the last step of a change while Aktiv is off', async () => {
        const widget = await mountAlarm(alarm({ active: false, data: { beimAendernEinschalten: true } }));
        await tapKey(widget, 'minute', 'up');
        await pass(310);

        expect(writesOf(widget)).toEqual([
            [TAGESZEIT, '06:35'],
            [AKTIV, true],
        ]);
    });

    it('adds it to a change of the Wochentage as well', async () => {
        const widget = await mountAlarm(alarm({ days: '[1]', active: false, data: { beimAendernEinschalten: true } }));
        await click(keyNamed(widget, 'Tuesday'));
        await pass(310);

        expect(writesOf(widget)).toEqual([
            [WOCHENTAGE, '[1,2]'],
            [AKTIV, true],
        ]);
    });

    it.each<[string, Bound]>([
        ['while Aktiv is on', { active: true, data: { beimAendernEinschalten: true } }],
        ['when it is not set', { active: false }],
    ])('adds nothing %s', async (_case, bound) => {
        const widget = await mountAlarm(alarm(bound));
        await tapKey(widget, 'minute', 'up');
        await pass(310);

        expect(writesOf(widget)).toEqual([[TAGESZEIT, '06:35']]);
    });

    it.each<[string, DateTimeScene['answers']]>([
        ['rejected', { [AKTIV]: 'rejected' }],
        ['without an echo', { [AKTIV]: 'taken' }],
    ])(
        'keeps the Tageszeit written when the Aktiv step is %s: switch off, „Nicht gespeichert“, one announcement, no take-back, no retry',
        async (_case, answers) => {
            speakGerman();
            const widget = await mountAlarm({
                ...alarm({ active: false, data: { beimAendernEinschalten: true }, lang: 'de' }),
                answers,
            });
            const said = announcementsOf(widget);
            await tapKey(widget, 'minute', 'up');
            await pass(6000);

            expect(writesOf(widget)).toEqual([
                [TAGESZEIT, '06:35'],
                [AKTIV, true],
            ]);
            expect(switchOf(widget)!.getAttribute('aria-checked')).toBe('false');
            expect(nextLine(widget)).toBe('Nicht gespeichert');
            expect(widget.container.querySelector('[data-datetime-time-setter]')?.textContent).toContain('06:35');

            await pass(60_000);

            expect(widget.writes).toHaveLength(2);
            expect(said).toEqual(['Nicht gespeichert']);
        },
    );
});
