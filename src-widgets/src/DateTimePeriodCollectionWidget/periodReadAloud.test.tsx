/**
 * What a screen reader gets of the Zeitraum (ADR-0143 Nr. 7, 8; ADR-0138): the Lagezeile as text, units long, dates
 * whole; the bar hidden; Von and Bis as buttons „Von einstellen, ‹Wert›“; the pills „Bis: 1 Woche nach Von“ with
 * `aria-pressed`; the heads of the Stellfläche with their whole value; only what the stage shows; nothing spoken on a
 * Fremdänderung, an echo, a change of the Lage or a value made ungültig from outside; the focus on the operated
 * element. At the widget seam, in eleven languages.
 *
 * @module DateTimePeriodCollectionWidget/periodReadAloud.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '../lib/testing/dateTimeScene';

import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ENGLISH from '../i18n/en.json';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { LANGUAGES, speak } from '../lib/testing/hostLanguage';
import { readAloud } from '../lib/testing/readAloud';
import { translate } from '../lib/translate';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.von`;
const BIS = `${P}.zeitraum.bis`;
const TAGE = `${P}.zeitraum.wochentage`;
const AKTIV = `${P}.zeitraum.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

installDialogBoxObserver({ box: () => ({ width: 348, height: 456 }) });

/** The German wording of keys newer than the catalogs (they are synced from `en.json`). */
const GERMAN_PENDING: Readonly<Record<string, string>> = {
    datetime_stellmeldung_zeitzone_unbekannt: 'Zeitzone unbekannt',
    datetime_platz_nur_angezeigt: 'Nicht beschreibbar, nur angezeigt: %s.',
    datetime_platz_felder: 'die Felder Von und Bis',
    datetime_platz_lage_zweiter_teil: 'der zweite Teil der Lagezeile',
    datetime_zeitraum_einstellen: '%s einstellen',
    datetime_zeitraum_nicht_gespeichert: 'nicht gespeichert',
    datetime_zeitraum_von_waehlen: 'Von wählen',
    datetime_zeitraum_bis_waehlen: 'Bis wählen',
    datetime_zeitraum_verwerfen: 'Verwerfen',
    datetime_zeitraum_erneut_schreiben: 'Erneut schreiben',
    datetime_zeitraum_konflikt: '%s wurde inzwischen von außen auf %s geändert. Weiter wählen überschreibt.',
    datetime_zeitraum_beginn: 'Beginn',
    datetime_zeitraum_ende: 'Ende',
    datetime_zeitraum_im_zeitraum: 'im Zeitraum',
};

/**
 * Lets the host translate into a language. A key newer than the catalogs falls back: German to the wording above,
 * the others to the English text.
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
const reported = (states: Readonly<Record<string, unknown>>, at = BEFORE): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** Von and Bis of an Art, both in one form and type, writable unless said otherwise. */
const ends = (art: string, form: string, type: string, write = true): Record<string, unknown> => ({
    art,
    stundenformat: 'h24',
    von: VON,
    vonObject: { _id: VON, type, write },
    vonForm: form,
    bis: BIS,
    bisObject: { _id: BIS, type, write },
    bisForm: form,
});
const ACTIVE = { aktiv: AKTIV, aktivObject: { _id: AKTIV, type: 'boolean', write: true } };
const WEEKDAYS = { wochentage: TAGE, wochentageObject: { _id: TAGE, type: 'string', write: true } };

/** Kalendertage 3 to 5 September 2026, around the Prüfmoment (Friday, 4 September, 14:05 in Berlin). */
const DAYS: DateTimeScene = {
    data: { ...ends('kalendertage', 'YYYY-MM-DD', 'string'), ...ACTIVE },
    values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: true }),
};
/** Zeitpunkte today 16:00 to 19:00 in Berlin: planned. */
const POINTS: DateTimeScene = {
    data: ends('zeitpunkte', 'iso', 'string'),
    values: reported({ [VON]: '2026-09-04T14:00:00Z', [BIS]: '2026-09-04T17:00:00Z' }),
};
/** Tageszeiten 22:00 to 06:00 on weekdays. */
const NIGHTS: DateTimeScene = {
    data: { ...ends('tageszeiten', 'HH:mm', 'string'), ...WEEKDAYS },
    values: reported({ [VON]: '22:00', [BIS]: '06:00', [TAGE]: '[1,2,3,4,5]' }),
};

const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

async function mount(scene: DateTimeScene, lang = 'de'): Promise<MountedDateTimeWidget> {
    speakIn(lang);
    const widget = await mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang, ...scene });
    await pass(0);
    return widget;
}

const lageSaid = (widget: MountedDateTimeWidget): string[] =>
    readAloud(widget.container.querySelector('[data-period-lage]')!);
const fieldOf = (widget: MountedDateTimeWidget, key: 'von' | 'bis'): HTMLElement =>
    widget.container.querySelector<HTMLElement>(`[data-period-field="${key}"]`)!;
const stellflaeche = (): HTMLElement | null => document.querySelector('[role="dialog"]');
const liveRegionsOf = (widget: MountedDateTimeWidget): Element[] => [
    ...widget.container.querySelectorAll('[aria-live]'),
];
const announced = (widget: MountedDateTimeWidget): string =>
    liveRegionsOf(widget)
        .map(region => region.textContent)
        .join('');

/** Clicks an element, as a user does, with the focus on it. */
const click = (element: HTMLElement | null): Promise<void> =>
    act(async () => {
        if (!element) {
            throw new Error('nothing to click');
        }
        element.focus();
        element.click();
        await Promise.resolve();
    });

beforeEach(() => {
    setDeviceClock();
});

describe('the Lagezeile', () => {
    it.each<[string, DateTimeScene, string[]]>([
        ['a running Zeitraum of Kalendertage', DAYS, ['Läuft bis Samstag, 5. September 2026', 'noch 1 Tag']],
        [
            'a planned Zeitraum of Zeitpunkte',
            POINTS,
            ['Geplant ab Freitag, 4. September 2026, 16:00', 'in 1 Stunde 55 Minuten, 3 Stunden'],
        ],
        [
            'planned Tageszeiten with their Wochentage',
            NIGHTS,
            ['Geplant ab 22:00, Montag bis Freitag', 'in 7 Stunden 55 Minuten, 8 Stunden'],
        ],
        [
            'a Zeitraum that is over',
            {
                data: ends('zeitpunkte', 'timestamp', 'number'),
                values: reported({
                    [VON]: Date.parse('2026-09-02T08:00:00Z'),
                    [BIS]: Date.parse('2026-09-03T08:00:00Z'),
                }),
            },
            ['Vorbei', 'endete Donnerstag, 3. September 2026, 10:00'],
        ],
    ])('reads %s as text, units long, dates whole', async (_case, scene, said) => {
        expect(lageSaid(await mount(scene))).toEqual(said);
    });

    it('hides the bar from the reader', async () => {
        const widget = await mount(DAYS);
        const bar = widget.container.querySelector('[data-period-bar]')!;

        expect(bar.closest('[aria-hidden="true"]')).not.toBeNull();
    });
});

describe('the fields', () => {
    it.each<[string, DateTimeScene, string]>([
        ['a Kalendertag', DAYS, 'Von einstellen, Donnerstag, 3. September 2026'],
        ['a Zeitpunkt with its time', POINTS, 'Von einstellen, Freitag, 4. September 2026, 16:00'],
        ['a Tageszeit as its time alone', NIGHTS, 'Von einstellen, 22:00'],
        [
            'nothing set',
            { data: DAYS.data, values: reported({ [VON]: null, [BIS]: '2026-09-05' }) },
            'Von einstellen, nicht gesetzt',
        ],
        [
            'a value that does not read',
            { data: DAYS.data, values: reported({ [VON]: 'bald', [BIS]: '2026-09-05' }) },
            'Von einstellen, unlesbar',
        ],
    ])('are buttons named by what they set and %s', async (_case, scene, name) => {
        const field = fieldOf(await mount(scene), 'von');

        expect(field.tagName).toBe('BUTTON');
        expect(field.getAttribute('aria-label')).toBe(name);
    });

    it('read their caption and whole value where they only show', async () => {
        const widget = await mount({
            data: ends('kalendertage', 'YYYY-MM-DD', 'string', false),
            values: DAYS.values,
        });

        expect(fieldOf(widget, 'von').tagName).not.toBe('BUTTON');
        expect(readAloud(fieldOf(widget, 'von'))).toEqual(['Von', 'Donnerstag, 3. September 2026']);
    });
});

describe('the Dauer-Pillen', () => {
    it('are named „Bis: ‹Dauer› nach Von“, pressed while the Dauer fits, the focus staying on the tapped one', async () => {
        const widget = await mount({ ...DAYS, data: { ...DAYS.data, dauerPillenZeigen: true } });
        const pills = [...widget.container.querySelectorAll<HTMLElement>('[aria-pressed]')];
        const names = pills.map(pill => pill.getAttribute('aria-label'));
        expect(names.length).toBeGreaterThan(1);
        for (const name of names) {
            expect(name).toMatch(/^Bis: .+ nach Von$/);
        }
        const week = pills.find(pill => pill.getAttribute('aria-label') === 'Bis: 1 Woche nach Von')!;
        expect(week.getAttribute('aria-pressed')).toBe('false');

        await click(week);
        await pass(2000);

        expect(week.getAttribute('aria-pressed')).toBe('true');
        expect(document.activeElement).toBe(week);
        expect(announced(widget)).toBe('');
    });
});

describe('the Stellfläche', () => {
    it('names its heads by caption and whole value, „nicht gespeichert“ while an Offene Eingabe touches them', async () => {
        const widget = await mount(DAYS);
        await click(fieldOf(widget, 'von'));
        const head = (key: string): string | null | undefined =>
            stellflaeche()?.querySelector(`[data-period-head="${key}"]`)?.getAttribute('aria-label');

        expect([head('von'), head('bis')]).toEqual([
            'Von, Donnerstag, 3. September 2026',
            'Bis, Samstag, 5. September 2026',
        ]);

        await click(stellflaeche()!.querySelector<HTMLElement>('[data-sheet-day="2026-09-10"]'));

        expect(head('von')).toBe('Von, Donnerstag, 10. September 2026, nicht gespeichert');
    });
});

describe('a smaller stage reads only what it shows', () => {
    it('Einfach: the Lagezeile and Von to Bis written out, no buttons', async () => {
        const widget = await mount({ ...DAYS, data: { ...DAYS.data, ansicht: 'einfach', bezeichnung: 'Urlaub' } });
        const face = widget.container.querySelector('[data-period-lage]')!.parentElement!;

        expect(readAloud(face)).toEqual([
            'Urlaub',
            'Läuft bis Samstag, 5. September 2026',
            'noch 1 Tag',
            'Donnerstag, 3. September 2026 bis Samstag, 5. September 2026',
        ]);
        expect(face.querySelector('[data-period-field]')).toBeNull();
    });

    it('the tile: its surface described by the Lagezeile written out', async () => {
        const widget = await mount({ ...DAYS, box: { width: 90, height: 60 } });
        const surface = widget.container.querySelector<HTMLElement>('[aria-haspopup="dialog"]')!;
        const description = document.getElementById(surface.getAttribute('aria-describedby') ?? '')?.textContent;

        expect(description).toBe('Läuft bis Samstag, 5. September 2026');
    });
});

describe('the Stellmeldung on the surface', () => {
    it('is not in the description where the tile shows it: never read twice', async () => {
        const widget = await mount({
            ...DAYS,
            values: reported({ [VON]: '2026-09-05', [BIS]: '2026-09-03', [AKTIV]: true }),
            box: { width: 90, height: 60 },
        });
        const surface = widget.container.querySelector<HTMLElement>('[aria-haspopup="dialog"]')!;
        const description = document.getElementById(surface.getAttribute('aria-describedby') ?? '')?.textContent;
        const shown = widget.container.querySelector('[data-period-tile-lage]')?.textContent ?? '';

        expect(shown).not.toBe('');
        expect(description).not.toContain(shown);
    });
});

describe('spoken by itself', () => {
    it('says nothing on a Fremdänderung, an echo, a change of the Lage or a value made ungültig from outside', async () => {
        const start = { [VON]: PRUEFMOMENT + HOUR, [BIS]: PRUEFMOMENT + 3 * HOUR, [AKTIV]: false };
        const widget = await mount({
            data: { ...ends('zeitpunkte', 'timestamp', 'number'), ...ACTIVE },
            values: reported(start),
        });
        expect(liveRegionsOf(widget)).toHaveLength(1);
        const toggle = widget.container.querySelector<HTMLElement>('[role="switch"]')!;

        await click(toggle);
        await pass(2000);
        expect(widget.writes).toHaveLength(1);
        // From outside: Bis later, then Von behind Bis; the echo of the switch counts as well.
        const echoed = { ...reported(start), ...reported({ [AKTIV]: true }, PRUEFMOMENT + 1) };
        await widget.update({
            values: { ...echoed, ...reported({ [BIS]: PRUEFMOMENT + 4 * HOUR }, PRUEFMOMENT + 3000) },
        });
        await pass(2 * HOUR);
        expect(lageSaid(widget)[0]).toMatch(/^Läuft bis/);
        await widget.update({
            values: {
                ...echoed,
                ...reported({ [BIS]: PRUEFMOMENT + 4 * HOUR }, PRUEFMOMENT + 3000),
                ...reported({ [VON]: PRUEFMOMENT + 9 * HOUR }, PRUEFMOMENT + 2 * HOUR),
            },
        });
        await pass(1000);
        expect(lageSaid(widget)[0]).toBe('Ungültig');

        expect(announced(widget)).toBe('');
        expect(document.activeElement).toBe(toggle);
    });

    it('keeps the focus on a field on a Fremdänderung', async () => {
        const widget = await mount(DAYS);
        const field = fieldOf(widget, 'bis');
        act(() => field.focus());

        await widget.update({ values: { ...DAYS.values, ...reported({ [BIS]: '2026-09-07' }, PRUEFMOMENT + 3000) } });
        await pass(100);

        expect(field.getAttribute('aria-label')).toBe('Bis einstellen, Montag, 7. September 2026');
        expect(document.activeElement).toBe(field);
    });
});

describe.each(LANGUAGES)('in %s', lang => {
    const whole = (iso: string, time = false): string =>
        new Intl.DateTimeFormat(lang, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
        }).format(Date.parse(`${iso}T00:00:00Z`)) + (time ? '' : '');

    it('reads the dates of the Lagezeile and the fields whole', async () => {
        const widget = await mount(DAYS, lang);

        // After „bis“ the weekday stands in the form the catalog keeps for it, then the date.
        expect(lageSaid(widget)[0]).toContain(translate('datetime_vorlesen_gerahmt_wochentag_6'));
        expect(lageSaid(widget)[0]).toContain(
            new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
                Date.parse('2026-09-05T00:00:00Z'),
            ),
        );
        expect(lageSaid(widget)[1]).toMatch(/1\s?\p{L}/u);
        expect(fieldOf(widget, 'von').getAttribute('aria-label')).toContain(whole('2026-09-03'));
    });

    it('reads the Abstand and the length in long units', async () => {
        const [, second] = lageSaid(await mount(POINTS, lang));

        expect(second).toMatch(/1\s?\p{L}.*55\s?\p{L}/u);
        expect(second).toMatch(/3\s?\p{L}/u);
        expect(second).not.toMatch(/·|\.$/u);
    });
});

describe('a weekday after its framing words', () => {
    /** Zeitpunkte 2 to 3 September 2026, 10:00 in Berlin: over. */
    const OVER: DateTimeScene = {
        data: ends('zeitpunkte', 'timestamp', 'number'),
        values: reported({ [VON]: Date.parse('2026-09-02T08:00:00Z'), [BIS]: Date.parse('2026-09-03T08:00:00Z') }),
    };
    const SIMPLE: DateTimeScene = { ...DAYS, data: { ...DAYS.data, ansicht: 'einfach' } };

    it.each([
        [
            'ru',
            [
                'Активен до субботы, 5 сентября 2026 г.',
                'Запланировано с пятницы, 4 сентября 2026 г., 16:00',
                'Запланировано с 22:00, с понедельника до пятницы',
                'закончился: четверг, 3 сентября 2026 г., 10:00',
                'с четверга, 3 сентября 2026 г. до субботы, 5 сентября 2026 г.',
            ],
        ],
        [
            'uk',
            [
                'Активна до суботи, 5 вересня 2026 р.',
                'Заплановано з пʼятниці, 4 вересня 2026 р., 16:00',
                'Заплановано з 22:00, від понеділка до пʼятниці',
                'закінчився: четвер, 3 вересня 2026 р., 10:00',
                'від четверга, 3 вересня 2026 р. до суботи, 5 вересня 2026 р.',
            ],
        ],
        [
            'pl',
            [
                'Aktywny do soboty, 5 września 2026',
                'Planowany od piątku, 4 września 2026, 16:00',
                'Planowany od 22:00, od poniedziałku do piątku',
                'zakończono: czwartek, 3 września 2026, 10:00',
                'od czwartku, 3 września 2026 do soboty, 5 września 2026',
            ],
        ],
    ])('reads in %s each in the case its words ask for', async (lang, [running, planned, nights, over, span]) => {
        const spaced = (text: string): string => text.replace(/[\u00a0\u202f]/g, ' ');
        const first = async (scene: DateTimeScene): Promise<string> => spaced(lageSaid(await mount(scene, lang))[0]);

        expect(await first(DAYS)).toBe(running);
        expect(await first(POINTS)).toBe(planned);
        expect(await first(NIGHTS)).toBe(nights);
        expect(spaced(lageSaid(await mount(OVER, lang))[1])).toBe(over);
        const face = (await mount(SIMPLE, lang)).container.querySelector('[data-period-lage]')!.parentElement!;
        expect(readAloud(face).map(spaced).at(-1)).toBe(span);
    });
});

describe('the switch', () => {
    /** What the switch says beside its state. */
    const switchSays = (widget: MountedDateTimeWidget): string | undefined => {
        const id = widget.container.querySelector('[role="switch"]')?.getAttribute('aria-describedby');
        return id ? (document.getElementById(id)?.textContent ?? '') : undefined;
    };

    it('describes itself with „Wert unlesbar“ or „nicht gesetzt“ for an empty or unreadable Aktiv', async () => {
        const unreadable = await mount({
            ...DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: 'vielleicht' }),
        });
        expect(switchSays(unreadable)).toBe('Wert unlesbar');

        const empty = await mount({
            ...DAYS,
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: null }),
        });
        expect(switchSays(empty)).toBe('nicht gesetzt');

        const readable = await mount(DAYS);
        expect(switchSays(readable)).toBeUndefined();
    });
});
