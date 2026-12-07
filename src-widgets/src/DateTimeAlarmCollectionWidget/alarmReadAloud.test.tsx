/**
 * What a screen reader gets of the Wecker (ADR-0143 Nr. 7, 8): a group named by the Bezeichnung (else „Wecker“) and
 * described by the whole Uhrzeit, the short text of the Wochentage and the Nächste-Zeile written out, the switch
 * „‹Bezeichnung› aktiv“, only what the stage shows, nothing spoken by itself — and the focus stays on the operated
 * element. At the widget seam, in eleven languages.
 *
 * @module DateTimeAlarmCollectionWidget/alarmReadAloud.test
 */
import { mountAlarm } from '../lib/testing/alarmScene';

import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DateTimeScene, MountedDateTimeWidget } from '../lib/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { LANGUAGES, speak } from '../lib/testing/hostLanguage';
import { NARROW_ALARM_WIDTHS } from '../lib/testing/alarmTextWidths';
import { readAloud } from '../lib/testing/readAloud';
import ENGLISH from '../i18n/en.json';
import { translate } from '../lib/translate';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const TAGESZEIT = `${P}.wecker.tageszeit`;
const WOCHENTAGE = `${P}.wochentage.werktags`;
const AKTIV = `${P}.wecker.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

/** The German wording of keys newer than the catalogs (they are synced from `en.json`). */
const GERMAN_PENDING: Readonly<Record<string, string>> = {
    datetime_vorlesen_wecker_naechste: '%s, in %s',
};

/**
 * Lets the host translate into a language. A key newer than the catalogs falls back: German to the wording above,
 * the others to the English frame, so their units still come from their own catalog and `Intl`.
 */
function speakIn(lang: string): void {
    speak(lang);
    const host = window.visRxWidget as unknown as { t: (key: string, ...args: string[]) => string };
    const catalog = host.t;
    host.t = (key, ...args) => {
        try {
            return catalog(key, ...args);
        } catch (error) {
            const pending =
                (lang === 'de' ? GERMAN_PENDING[key] : undefined) ?? (ENGLISH as Record<string, string>)[key];
            if (pending === undefined) {
                throw error;
            }
            return args.reduce((text, value) => text.replace('%s', value), pending);
        }
    };
}

/** The reported states: each value with its `ts` and `lc`. */
const reportedAt = (at: number, states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** What a Wecker is bound to: the Tageszeit always, Wochentage and Aktiv where given, each writable. */
interface Bound {
    readonly time?: unknown;
    readonly days?: unknown;
    readonly active?: unknown;
    readonly data?: Record<string, unknown>;
    readonly lang?: string;
}

const alarm = ({ time = '06:30', days, active, data = {}, lang = 'de' }: Bound): DateTimeScene => ({
    lang,
    data: {
        tageszeit: TAGESZEIT,
        tageszeitObject: { _id: TAGESZEIT, type: 'string', write: true },
        tageszeitForm: 'HH:mm',
        ...(days !== undefined && {
            wochentage: WOCHENTAGE,
            wochentageObject: { _id: WOCHENTAGE, type: 'string', write: true },
        }),
        ...(active !== undefined && { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'boolean', write: true } }),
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

/** Mounts a Wecker in its language. */
async function mount(bound: Bound, scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> {
    speakIn(bound.lang ?? 'de');
    const base = alarm(bound);
    const widget = await mountAlarm({ ...base, ...scene, data: { ...base.data, ...scene.data } });
    await pass(0);
    return widget;
}

/** The group of the face. */
const groupOf = (widget: MountedDateTimeWidget): HTMLElement =>
    widget.container.querySelector<HTMLElement>('[role="group"][data-datetime-alarm]')!;

/** What an element's description reads. */
const descriptionOf = (element: Element): string =>
    (element.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map(id => element.ownerDocument.getElementById(id)?.textContent ?? '')
        .join(' ');

beforeEach(() => {
    setDeviceClock();
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('the group of the Wecker', () => {
    it('is named by the Bezeichnung and described by the whole Uhrzeit', async () => {
        const widget = await mount({ data: { bezeichnung: 'Aufstehen' } });

        expect(groupOf(widget).getAttribute('aria-label')).toBe('Aufstehen');
        expect(descriptionOf(groupOf(widget))).toBe('06:30');
    });

    it('is named „Wecker“ without a Bezeichnung', async () => {
        const widget = await mount({});

        expect(groupOf(widget).getAttribute('aria-label')).toBe('Wecker');
    });

    it.each([
        ['under h12', { time: '06:30', lang: 'en', data: { stundenformat: 'h12' } }, '6:30 AM'],
        ['while nothing is set', { time: null }, 'nicht gesetzt'],
        ['while the value does not read', { time: 'bald' }, 'unlesbar'],
    ])('is described %s by what the Hauptanzeige stands for', async (_case, bound, said) => {
        const widget = await mount(bound);

        expect(descriptionOf(groupOf(widget)).replace(/[\u202f\u00a0]/g, ' ')).toBe(said);
    });
});

/** What a line of the face reads: the line with what lies over it. */
const lineSaid = (widget: MountedDateTimeWidget, line: 'days' | 'next'): string[] => {
    const drawn = widget.container.querySelector(`[data-datetime-alarm-${line}]`);
    return drawn?.parentElement ? readAloud(drawn.parentElement) : [];
};

describe('the short text of the Wochentage', () => {
    it.each([
        ['a run of days as a span', '[1,2,3,4,5]', 'Montag bis Freitag'],
        ['days apart one by one', '[1,3,5]', 'Montag, Mittwoch, Freitag'],
        ['a run and a day', '[0,1,2,3,4,5]', 'Montag bis Freitag, Sonntag'],
        ['the weekend as its word', '[0,6]', 'Wochenende'],
        ['every day as its word', '[0,1,2,3,4,5,6]', 'täglich'],
        ['no day as its word', '[]', 'an keinem Tag'],
    ])('reads %s, written out', async (_case, days, said) => {
        const widget = await mount({ days });

        expect(lineSaid(widget, 'days')).toEqual([said]);
    });

    it('reads a Stellmeldung in its place as it stands', async () => {
        const widget = await mount({ days: 'Mo-Fr' });

        expect(lineSaid(widget, 'days')).toEqual(['Tage unlesbar']);
    });
});

describe('the Nächste-Zeile', () => {
    it('reads the day and, under 24 hours, the Abstand in long units', async () => {
        const widget = await mount({});

        expect(lineSaid(widget, 'next')).toEqual(['morgen, in 16 Stunden 25 Minuten']);
    });

    it('reads the whole name of the weekday from 24 hours on', async () => {
        const widget = await mount({ days: '[1,2,3,4,5]' });

        expect(lineSaid(widget, 'next')).toEqual(['Montag']);
    });

    it('reads in English through the catalog', async () => {
        const widget = await mount({ lang: 'en', time: '14:06', data: { stundenformat: 'h24' } });

        expect(lineSaid(widget, 'next')).toEqual(['today, in 1 minute']);
    });

    it('reads „Aus“ as it stands while the Wecker is off', async () => {
        const widget = await mount({ active: false });

        expect(lineSaid(widget, 'next')).toEqual(['Aus']);
    });
});

/** The boxes of the plan: Voll upright with the keys in a row, Einfach in full, Einfach without the Nächste-Zeile. */
const VOLL = { width: 380, height: 320 };
const WITHOUT_NEXT = { width: 134, height: 86 };

/** A Wecker with everything bound, named „Schlafzimmer“, in a box. */
const everything = (box: { width: number; height: number }, data: Record<string, unknown> = {}): DateTimeScene => ({
    box,
    textWidths: NARROW_ALARM_WIDTHS,
    data: { inhaltsabstand: 0, stundenformat: 'h24', bezeichnung: 'Schlafzimmer', ...data },
});

const BOUND_ALL: Bound = { days: '[1,2,3,4,5]', active: true };

/** The widget's live regions. */
const liveRegionsOf = (widget: MountedDateTimeWidget): Element[] => [
    ...widget.container.querySelectorAll('[aria-live]'),
];

/** What the one live region says. */
const announced = (widget: MountedDateTimeWidget): string => liveRegionsOf(widget)[0]?.textContent ?? '';

/** Clicks an element, as a user does, with the focus on it. */
const click = (element: HTMLElement): Promise<void> =>
    act(async () => {
        element.focus();
        element.click();
        await Promise.resolve();
    });

/** Presses a key on an element, with the focus on it. */
const press = (element: HTMLElement, key: string): Promise<void> =>
    act(async () => {
        element.focus();
        element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
        await Promise.resolve();
    });

const switchOf = (widget: MountedDateTimeWidget): HTMLInputElement =>
    widget.container.querySelector<HTMLInputElement>('input[role="switch"]')!;

describe('in order, only what the stage shows', () => {
    it('reads Einfach as it stands: the Bezeichnung, the whole Uhrzeit, the short text, the Nächste-Zeile', async () => {
        const widget = await mount(BOUND_ALL, everything(VOLL, { ansicht: 'einfach' }));

        expect(readAloud(groupOf(widget))).toEqual(['Schlafzimmer', '06:30', 'Montag bis Freitag', 'Montag']);
    });

    it('reads the Hauptanzeige without its Steller as one text, „nicht gesetzt“ without a value', async () => {
        const widget = await mount({ ...BOUND_ALL, time: null }, everything(VOLL, { ansicht: 'einfach' }));

        expect(readAloud(groupOf(widget))).toEqual([
            'Schlafzimmer',
            'nicht gesetzt',
            'Montag bis Freitag',
            'Nicht gesetzt',
        ]);
    });

    it('leaves out what a smaller box leaves out: no Nächste-Zeile where it is gone', async () => {
        const widget = await mount(BOUND_ALL, everything(WITHOUT_NEXT));

        expect(readAloud(groupOf(widget))).toEqual(['Schlafzimmer', '06:30', 'Montag bis Freitag']);
    });

    it('names the controls of Voll: spinbuttons, switch and Wochentag keys', async () => {
        const widget = await mount(BOUND_ALL, everything(VOLL));

        const [hour, minute] = widget.container.querySelectorAll('[role="spinbutton"]');
        expect([hour.getAttribute('aria-label'), hour.getAttribute('aria-valuetext')]).toEqual(['Stunde', '06 Uhr']);
        expect([minute.getAttribute('aria-label'), minute.getAttribute('aria-valuetext')]).toEqual([
            'Minute',
            '30 Minuten',
        ]);
        expect(switchOf(widget).getAttribute('aria-label')).toBe('Schlafzimmer aktiv');
        const keys = widget.container.querySelector('[role="group"][aria-label="Wochentage"]')!;
        expect(
            [...keys.querySelectorAll('button')].map(key => [
                key.getAttribute('aria-label'),
                key.getAttribute('aria-pressed'),
            ]),
        ).toEqual([
            ['Montag', 'true'],
            ['Dienstag', 'true'],
            ['Mittwoch', 'true'],
            ['Donnerstag', 'true'],
            ['Freitag', 'true'],
            ['Samstag', 'false'],
            ['Sonntag', 'false'],
        ]);
    });
});

describe('spoken by itself', () => {
    it('has one live region and says nothing on a hold, a success, its echo or a Fremdänderung', async () => {
        const widget = await mount(BOUND_ALL, everything(VOLL));
        expect(liveRegionsOf(widget)).toHaveLength(1);

        const plus = widget.container.querySelector<HTMLButtonElement>('[data-datetime-step-minute="up"]')!;
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
        await pass(800);
        await act(async () => {
            plus.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
            await Promise.resolve();
        });
        await pass(2000);
        await click(switchOf(widget));
        await pass(2000);
        await widget.update({ values: reportedAt(PRUEFMOMENT + 5000, { [TAGESZEIT]: '07:15' }) });
        await pass(1000);

        expect(widget.writes.length).toBeGreaterThan(0);
        expect(announced(widget)).toBe('');
    });

    it('says „Nicht gespeichert“ once a write is rejected', async () => {
        const widget = await mount(BOUND_ALL, { ...everything(VOLL), answer: 'rejected' });

        await click(switchOf(widget));
        await pass(100);

        expect(announced(widget)).toBe('Nicht gespeichert');
    });
});

describe('the focus stays on the operated element', () => {
    it('after the write and its echo', async () => {
        const widget = await mount(BOUND_ALL, everything(VOLL));
        const toggle = switchOf(widget);

        await click(toggle);
        await pass(2000);

        expect(widget.writes).toHaveLength(1);
        expect(document.activeElement).toBe(toggle);
    });

    it('while a sequence runs and after it', async () => {
        const widget = await mount(
            { ...BOUND_ALL, active: false },
            { ...everything(VOLL, { beimAendernEinschalten: true }), answer: { answer: 'echo', answerAfter: 500 } },
        );
        const minute = widget.container.querySelectorAll<HTMLElement>('[role="spinbutton"]')[1];

        await press(minute, 'ArrowUp');
        await pass(700);
        expect(widget.writes).toHaveLength(1);
        expect(document.activeElement).toBe(minute);

        await pass(3000);
        expect(widget.writes.map(({ id }) => id)).toEqual([TAGESZEIT, AKTIV]);
        expect(document.activeElement).toBe(minute);
    });

    it('on a Fremdänderung', async () => {
        const widget = await mount(BOUND_ALL, everything(VOLL));
        const key = widget.container.querySelector<HTMLElement>('[role="group"][aria-label="Wochentage"] button')!;
        act(() => key.focus());

        await widget.update({ values: reportedAt(PRUEFMOMENT + 5000, { [WOCHENTAGE]: '[0,6]' }) });
        await pass(100);

        expect(key.getAttribute('aria-pressed')).toBe('false');
        expect(document.activeElement).toBe(key);
    });

    it('on „Nicht gespeichert“', async () => {
        const widget = await mount(BOUND_ALL, { ...everything(VOLL), answer: 'rejected' });
        const toggle = switchOf(widget);

        await click(toggle);
        await pass(100);

        expect(announced(widget)).toBe('Nicht gespeichert');
        expect(document.activeElement).toBe(toggle);
    });
});

describe.each(LANGUAGES)('in %s', lang => {
    const longName = (day: number): string =>
        new Intl.DateTimeFormat(lang, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(1970, 0, 4 + day));

    it('describes the group by the whole Uhrzeit', async () => {
        const widget = await mount({ lang, data: { stundenformat: 'h24' } });

        expect(descriptionOf(groupOf(widget))).toBe('06:30');
    });

    it('reads the Wochentage by their whole names', async () => {
        const run = await mount({ lang, days: '[1,2,3,4,5]' });
        const apart = await mount({ lang, days: '[1,3,5]' });

        const [span] = lineSaid(run, 'days');
        // A span's days stand after its words, in the form the catalog keeps for them.
        expect(span).toContain(translate('datetime_vorlesen_gerahmt_wochentag_1'));
        expect(span).toContain(translate('datetime_vorlesen_gerahmt_wochentag_5'));
        expect(lineSaid(apart, 'days')).toEqual([[1, 3, 5].map(longName).join(', ')]);
    });

    it('reads the Nächste-Zeile with long units, and the whole weekday from 24 hours on', async () => {
        const soon = await mount({ lang });
        const later = await mount({ lang, days: '[1,2,3,4,5]' });

        const [said] = lineSaid(soon, 'next');
        expect(said).toMatch(/16\s?\p{L}/u);
        expect(said).toMatch(/25\s?\p{L}/u);
        expect(said).not.toMatch(/·|\.$/u);
        expect(lineSaid(later, 'next')).toEqual([longName(1)]);
    });
});

describe('a span of Wochentage after its framing words', () => {
    it.each([
        ['ru', 'с понедельника до пятницы'],
        ['uk', 'від понеділка до пʼятниці'],
        ['pl', 'od poniedziałku do piątku'],
        ['de', 'Montag bis Freitag'],
        ['en', 'Monday to Friday'],
    ])('reads in %s the days in the case the words ask for', async (lang, said) => {
        const widget = await mount({ days: '[1,2,3,4,5]', lang });

        expect(lineSaid(widget, 'days')).toEqual([said]);
    });
});
