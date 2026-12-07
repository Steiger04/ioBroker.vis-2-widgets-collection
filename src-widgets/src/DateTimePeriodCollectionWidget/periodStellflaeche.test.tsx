/**
 * The Stellfläche of the Zeitraum for Kalendertage (ADR-0138, ADR-0134 Nr. 5–9, ADR-0135 Nachtrag „the Monatsblatt in
 * the Zeitraum's Stellfläche“): a tap on Von or Bis opens it in the family's dialog hull; two taps in the Monatsblatt
 * set the Zeitraum, written as one sequence once Von and Bis are valid together; until then an Offene Eingabe that is
 * never written and always discarded on closing. At the widget seam with `writes` and the server's answers.
 *
 * @module DateTimePeriodCollectionWidget/periodStellflaeche.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '../lib/testing/dateTimeScene';

import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { speak } from '../lib/testing/hostLanguage';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

/** The text the eye sees: without what lies over a drawing for a screen reader. */
const seenText = (element: Element | null | undefined): string => {
    if (!element) {
        return '';
    }
    const copy = element.cloneNode(true) as Element;
    copy.querySelectorAll('[data-said]').forEach(said => said.remove());
    return copy.textContent ?? '';
};

const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.tage.von`;
const BIS = `${P}.zeitraum.tage.bis`;
const AKTIV = `${P}.zeitraum.tage.aktiv`;
const BEFORE = PRUEFMOMENT - 60_000;

/** The reported states: each value with its `ts` and `lc`. */
const reported = (states: Readonly<Record<string, unknown>>, at = BEFORE): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, at],
            [`${id}.lc`, at],
        ]),
    );

/** A Zeitraum of Kalendertage with Von, Bis and Aktiv bound and writable. */
const DAYS: Record<string, unknown> = {
    art: 'kalendertage',
    von: VON,
    vonObject: { _id: VON, type: 'string', write: true },
    vonForm: 'YYYY-MM-DD',
    bis: BIS,
    bisObject: { _id: BIS, type: 'string', write: true },
    bisForm: 'YYYY-MM-DD',
    aktiv: AKTIV,
    aktivObject: { _id: AKTIV, type: 'boolean', write: true },
};

/** Von 3 and Bis 5 September 2026, switched on: around the Prüfmoment (Friday, 4 September). */
const AROUND = reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: true });

// The Stellfläche's content area at its size of Maßstab 1.
installDialogBoxObserver({ box: () => ({ width: 348, height: 456 }) });

const mount = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang: 'en', ...scene });

const writesOf = (widget: MountedDateTimeWidget): unknown[][] =>
    widget.writes.map(({ id, value, ack }) => [id, value, ack]);

/** The field Von or Bis on the face. */
const fieldOf = (widget: MountedDateTimeWidget, key: 'von' | 'bis'): HTMLElement | null =>
    widget.container.querySelector(`[data-period-field="${key}"]`);

/** The open Stellfläche: the dialog on the page. */
const stellflaeche = (): HTMLElement | null => document.querySelector('[role="dialog"]');

/** A head of the Stellfläche. */
const headOf = (key: 'von' | 'bis'): HTMLElement | null =>
    stellflaeche()?.querySelector(`[data-period-head="${key}"]`) ?? null;

/** A day of the Monatsblatt in the Stellfläche. */
const dayOf = (iso: string): HTMLElement | null => stellflaeche()?.querySelector(`[data-sheet-day="${iso}"]`) ?? null;

/** Clicks an element, as a user does. */
const click = (element: Element | null): Promise<void> =>
    act(async () => {
        if (!element) {
            throw new Error('nothing to click');
        }
        (element as HTMLElement).click();
        await Promise.resolve();
    });

/** Lets the test's clock run, with what it brings. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

describe('opening the Stellfläche', () => {
    it('opens from a tap on Von in the dialog hull, titled by the Bezeichnung, Von pressed, no picker', async () => {
        const widget = await mount({ data: { ...DAYS, bezeichnung: 'Urlaub' }, values: AROUND });

        expect(stellflaeche()).toBeNull();
        await click(fieldOf(widget, 'von'));

        expect(stellflaeche()?.querySelector('[data-widget-family-dialog-title]')?.textContent).toBe('Urlaub');
        expect(headOf('von')?.getAttribute('aria-pressed')).toBe('true');
        expect(headOf('bis')?.getAttribute('aria-pressed')).toBe('false');
        expect(headOf('von')?.textContent).toContain('Thu, Sep 3');
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBeNull();
        expect(stellflaeche()?.querySelector('[data-month-sheet]')).not.toBeNull();
        expect(document.querySelector('[class*="MuiPickers"], [class*="MuiDateCalendar"]')).toBeNull();
    });

    it('is titled by the type name without a Bezeichnung', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'bis'));
        expect(stellflaeche()?.querySelector('[data-widget-family-dialog-title]')?.textContent).toBe('Period');
        expect(headOf('bis')?.getAttribute('aria-pressed')).toBe('true');
    });
});

describe('two taps', () => {
    it('opened from Bis, a tap sets Bis and Bis stays pressed', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'bis'));
        await click(dayOf('2026-09-08'));
        await pass(10);
        expect(writesOf(widget)).toEqual([[BIS, '2026-09-08', false]]);
        expect(headOf('bis')?.getAttribute('aria-pressed')).toBe('true');
    });

    it('with Bis pressed, a day before Von becomes the new Von; the Von day gives a one-day Zeitraum', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'bis'));
        await click(dayOf('2026-09-01'));
        await pass(10);
        expect(writesOf(widget)).toEqual([[VON, '2026-09-01', false]]);
        expect(headOf('bis')?.getAttribute('aria-pressed')).toBe('true');

        await click(dayOf('2026-09-01'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-01', false],
            [BIS, '2026-09-01', false],
        ]);
    });

    it('opened from Von, a tap sets Von and presses Bis; the next sets Bis', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-01'));
        await pass(10);
        expect(writesOf(widget)).toEqual([[VON, '2026-09-01', false]]);
        expect(headOf('bis')?.getAttribute('aria-pressed')).toBe('true');

        await click(dayOf('2026-09-10'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-01', false],
            [BIS, '2026-09-10', false],
        ]);
    });
});

/** The widget's live region: what it says, one node per announcement. */
const liveRegions = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[aria-live="polite"]')];

/** The hint line of the Stellfläche. */
const hintOf = (): string => stellflaeche()?.querySelector('[data-period-hint-text]')?.textContent ?? '';
const hintAction = (key: string): HTMLElement | null =>
    stellflaeche()?.querySelector(`[data-period-hint-action="${key}"]`) ?? null;

describe('the Offene Eingabe', () => {
    it('holds a Von past the old Bis unwritten, says the next step once, and writes Von → Bis on the second tap', async () => {
        const widget = await mount({
            data: DAYS,
            values: AROUND,
            answers: { [VON]: { answer: 'echo', answerAfter: 200 } },
        });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBe('open');
        expect(headOf('von')?.getAttribute('aria-label')).toContain('not saved');
        expect(headOf('bis')?.getAttribute('aria-pressed')).toBe('true');
        expect(hintOf()).toBe('Until lies before From · Choose Until');
        expect(hintAction('discard')?.textContent).toBe('Discard');
        // One live region on the page, in the hint line, which says the next step.
        expect(liveRegions()).toHaveLength(1);
        expect(stellflaeche()?.querySelector('[data-period-hint] [aria-live="polite"]')).not.toBeNull();
        expect(liveRegions()[0].textContent).toBe('Choose Until');
        const said = liveRegions()[0].firstElementChild;

        // The Lage changes at the change of the minute: nothing more is said.
        await pass(60_000);
        expect(liveRegions()[0].firstElementChild).toBe(said);

        const start = Date.now();
        await click(dayOf('2026-09-25'));
        await pass(300);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-20', false],
            [BIS, '2026-09-25', false],
        ]);
        // The next step goes once the one before is answered.
        expect(widget.writes[1].at - widget.writes[0].at).toBeGreaterThanOrEqual(200);
        expect(widget.writes[0].at).toBe(start);
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBeNull();
        expect(hintOf()).toBe('');
    });

    it('is discarded by „Discard“ and never written', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await click(hintAction('discard'));
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBeNull();
        expect(headOf('von')?.textContent).toContain('Thu, Sep 3');
    });

    it('is discarded by closing, without asking; the focus returns to the field', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        for (const close of ['escape', 'button'] as const) {
            await click(fieldOf(widget, 'von'));
            await click(dayOf('2026-09-20'));
            if (close === 'escape') {
                await act(async () => {
                    stellflaeche()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                    await Promise.resolve();
                });
            } else {
                await click(stellflaeche()?.querySelector('button[aria-label="Close"]') ?? null);
            }
            await pass(1000);
            expect(stellflaeche()).toBeNull();
            expect(document.activeElement).toBe(fieldOf(widget, 'von'));
        }
        await pass(6000);
        expect(widget.writes).toEqual([]);

        await click(fieldOf(widget, 'von'));
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBeNull();
        expect(headOf('von')?.getAttribute('aria-pressed')).toBe('true');
    });
});

/** The month the sheet of the Stellfläche shows. */
const monthShown = (): string => stellflaeche()?.querySelector('[role="grid"]')?.getAttribute('aria-label') ?? '';

describe('paging and the home month', { timeout: 20_000 }, () => {
    it('sets a Zeitraum across the edge of a month by paging between the taps', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-28'));
        await click(stellflaeche()?.querySelector('[data-sheet-page="forward"]') ?? null);
        expect(monthShown()).toBe('October 2026');
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBe('open');
        await click(dayOf('2026-10-02'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-28', false],
            [BIS, '2026-10-02', false],
        ]);
    });

    it('opens on the month of the pressed end and comes back there after two minutes; the Offene Eingabe stays', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-10-12', [BIS]: '2026-10-16', [AKTIV]: true }),
        });

        await click(fieldOf(widget, 'von'));
        expect(monthShown()).toBe('October 2026');
        await click(dayOf('2026-10-20'));
        await click(stellflaeche()?.querySelector('[data-sheet-page="forward"]') ?? null);
        await click(stellflaeche()?.querySelector('[data-sheet-page="forward"]') ?? null);
        expect(monthShown()).toBe('December 2026');

        await pass(3 * 60_000);
        expect(monthShown()).toBe('October 2026');
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBe('open');
        expect(widget.writes).toEqual([]);
    });
});

describe('the sequence', () => {
    it('lets a pill set Bis after a new Von: Von → Bis as one sequence', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await click(stellflaeche()?.querySelector('[data-widget-family-pill="1week"]') ?? null);
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-20', false],
            [BIS, '2026-09-26', false],
        ]);
    });

    it('writes only what was touched, Aktiv on last with „Beim Ändern einschalten“, and also while Aktiv is off', async () => {
        const values = reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: false });
        const plain = await mount({ data: DAYS, values });
        await click(fieldOf(plain, 'von'));
        await click(dayOf('2026-09-02'));
        await pass(10);
        expect(writesOf(plain)).toEqual([[VON, '2026-09-02', false]]);
        await click(stellflaeche()?.querySelector('button[aria-label="Close"]') ?? null);
        await pass(1000);

        const switching = await mount({ data: { ...DAYS, beimAendernEinschalten: true }, values });
        await click(fieldOf(switching, 'von'));
        await click(dayOf('2026-09-20'));
        await click(dayOf('2026-09-22'));
        await pass(10);
        expect(writesOf(switching)).toEqual([
            [VON, '2026-09-20', false],
            [BIS, '2026-09-22', false],
            [AKTIV, true, false],
        ]);
    });

    it('locks the days of the sheet while it runs, keeping the focus', async () => {
        const widget = await mount({
            data: DAYS,
            values: AROUND,
            answers: { [VON]: { answer: 'echo', answerAfter: 500 } },
        });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await click(dayOf('2026-09-25'));
        expect(dayOf('2026-09-10')?.getAttribute('aria-disabled')).toBe('true');
        expect(dayOf('2026-09-10')?.hasAttribute('disabled')).toBe(false);
        await click(dayOf('2026-09-10'));
        await pass(600);
        expect(dayOf('2026-09-10')?.getAttribute('aria-disabled')).toBeNull();
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-20', false],
            [BIS, '2026-09-25', false],
        ]);
    });
});

/** The second part of the Lagezeile on the face: the place of the Stellmeldung. */
const secondOf = (widget: MountedDateTimeWidget): string =>
    seenText(widget.container.querySelector('[data-period-lage]')?.children[1]);

describe('not saved', () => {
    it('ends the sequence at a rejected step: the steps before stay written, the rest stays an Offene Eingabe', async () => {
        const widget = await mount({ data: DAYS, values: AROUND, answers: { [VON]: 'rejected' } });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await click(dayOf('2026-09-25'));
        await pass(10);
        // Von rejected: Bis never went.
        expect(writesOf(widget)).toEqual([[VON, '2026-09-20', false]]);
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBe('open');
        expect(headOf('bis')?.getAttribute('data-period-head-state')).toBe('open');
        expect(hintOf()).toBe('Not saved');
        expect(liveRegions()[0].textContent).toBe('Not saved');
        expect(hintAction('retry')?.textContent).toBe('Write again');
        expect(hintAction('discard')).not.toBeNull();
    });

    it('keeps an earlier step written and holds the later one; „Write again“ is the user’s, never automatic', async () => {
        const widget = await mount({ data: DAYS, values: AROUND, answers: { [BIS]: 'rejected' } });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await click(dayOf('2026-09-25'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-20', false],
            [BIS, '2026-09-25', false],
        ]);
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBeNull();
        expect(headOf('von')?.textContent).toContain('Sep 20');
        expect(headOf('bis')?.getAttribute('data-period-head-state')).toBe('open');
        expect(headOf('bis')?.textContent).toContain('Sep 25');
        expect(hintOf()).toBe('Not saved');

        await pass(20_000);
        expect(widget.writes).toHaveLength(2);

        await widget.update({ answers: {} });
        await click(hintAction('retry'));
        await pass(10);
        expect(writesOf(widget).slice(2)).toEqual([[BIS, '2026-09-25', false]]);
        expect(headOf('bis')?.getAttribute('data-period-head-state')).toBeNull();
        expect(hintOf()).toBe('');
    });

    it('after the Stellfläche closed, shows the reported values and „Not saved“ on the face, no Offene Eingabe', async () => {
        const widget = await mount({ data: DAYS, values: AROUND, answers: { [BIS]: 'taken' } });

        await click(fieldOf(widget, 'bis'));
        await click(dayOf('2026-09-12'));
        await click(stellflaeche()?.querySelector('button[aria-label="Close"]') ?? null);
        await pass(5100);
        expect(writesOf(widget)).toEqual([[BIS, '2026-09-12', false]]);
        expect(secondOf(widget)).toBe('Not saved');
        expect(fieldOf(widget, 'bis')?.textContent).toContain('Sat, Sep 5');

        await click(fieldOf(widget, 'bis'));
        expect(headOf('bis')?.getAttribute('data-period-head-state')).toBeNull();
        expect(headOf('bis')?.textContent).toContain('Sat, Sep 5');
        expect(hintOf()).toBe('');
    });
});

describe('a change from outside', () => {
    it('lets the Offene Eingabe stand, says the conflict once, and completing it overwrites', async () => {
        const widget = await mount({ data: DAYS, values: AROUND });

        await click(fieldOf(widget, 'von'));
        await click(dayOf('2026-09-20'));
        await widget.update({
            values: { ...AROUND, ...reported({ [VON]: '2026-09-02' }, PRUEFMOMENT) },
        });
        expect(hintOf()).toBe('From was changed from outside to Wed, Sep 2 in the meantime. Choosing on overwrites.');
        expect(liveRegions()[0].textContent).toBe(hintOf());
        const said = liveRegions()[0].firstElementChild;
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBe('open');
        expect(headOf('von')?.textContent).toContain('Sep 20');

        await pass(60_000);
        expect(liveRegions()[0].firstElementChild).toBe(said);

        await click(dayOf('2026-09-25'));
        await pass(10);
        expect(writesOf(widget)).toEqual([
            [VON, '2026-09-20', false],
            [BIS, '2026-09-25', false],
        ]);
    });

    it('shows a Zeitraum invalid from outside with the error outline on the end at fault', async () => {
        const widget = await mount({
            data: DAYS,
            values: reported({ [VON]: '2026-09-05', [BIS]: '2026-09-03', [AKTIV]: false }),
        });

        await click(fieldOf(widget, 'von'));
        expect(headOf('bis')?.getAttribute('data-period-head-state')).toBe('error');
        expect(headOf('von')?.getAttribute('data-period-head-state')).toBeNull();
        await pass(6000);
        expect(widget.writes).toEqual([]);
    });
});

describe('„Vergangenheit sperren“', () => {
    it('locks a new choice before today; a stored Von in the past stays, and Bis of a running Zeitraum extends', async () => {
        const widget = await mount({
            data: { ...DAYS, vergangenheitSperren: true },
            values: reported({ [VON]: '2026-09-01', [BIS]: '2026-09-05', [AKTIV]: true }),
        });

        await click(fieldOf(widget, 'bis'));
        expect(dayOf('2026-09-03')?.getAttribute('aria-disabled')).toBe('true');
        expect(dayOf('2026-09-04')?.getAttribute('aria-disabled')).toBeNull();
        await click(dayOf('2026-09-03'));
        await click(dayOf('2026-09-10'));
        await pass(10);
        expect(writesOf(widget)).toEqual([[BIS, '2026-09-10', false]]);
        expect(headOf('von')?.textContent).toContain('Tue, Sep 1');
    });

    it('locks nothing without a known today', async () => {
        const widget = await mount({
            data: { ...DAYS, vergangenheitSperren: true, zeitzone: 'Mars/Olympus_Mons' },
            values: AROUND,
        });

        await click(fieldOf(widget, 'bis'));
        expect(dayOf('2026-09-01')?.getAttribute('aria-disabled')).toBeNull();
    });
});

describe('the form `tag` without a known zone', () => {
    it('locks the days of the sheet for a while and says „Time zone unknown“', async () => {
        const widget = await mount({
            data: {
                ...DAYS,
                zeitzone: 'Mars/Olympus_Mons',
                vonForm: 'tag',
                vonObject: { _id: VON, type: 'number', write: true },
                bisForm: 'tag',
                bisObject: { _id: BIS, type: 'number', write: true },
            },
            values: reported({ [VON]: Date.parse('2026-09-02T22:00:00Z'), [BIS]: Date.parse('2026-09-04T22:00:00Z') }),
        });

        await click(fieldOf(widget, 'bis'));
        expect(dayOf('2026-09-10')?.getAttribute('aria-disabled')).toBe('true');
        // The zone counts as awaited for the family's five seconds, then as unknown.
        expect(hintOf()).toBe('');
        await pass(5000);
        expect(hintOf()).toBe('Time zone unknown');
        await click(dayOf('2026-09-10'));
        await pass(6000);
        expect(widget.writes).toEqual([]);
    });
});

describe('a Stellwert whose form does not fit its data point', () => {
    // A form that does not fit is never written (spec „Unbekannte gespeicherte Werte“): it loses its controls, as one
    // that cannot be written (spec „Sperre je Stellwert“), so no sequence writes Bis alone.
    const UNFIT_VON: Record<string, unknown> = { ...DAYS, vonForm: 'tag' };

    it('does not open from Von, and its head stays locked when opened from Bis', async () => {
        const widget = await mount({ data: UNFIT_VON, values: AROUND });

        await click(fieldOf(widget, 'von'));
        expect(stellflaeche()).toBeNull();

        await click(fieldOf(widget, 'bis'));
        expect(headOf('von')?.getAttribute('aria-disabled')).toBe('true');
        await click(headOf('von'));
        expect(headOf('von')?.getAttribute('aria-pressed')).toBe('false');
        await click(dayOf('2026-09-01'));
        await click(dayOf('2026-09-08'));
        await pass(6000);
        expect(widget.writes).toEqual([]);
    });

    it('leaves out the Dauer-Pillen for a Bis, and the switch for an Aktiv, whose type does not fit', async () => {
        const widget = await mount({
            data: {
                ...DAYS,
                bisForm: 'tag',
                aktivObject: { _id: AKTIV, type: 'number', write: true },
            },
            values: reported({ [VON]: '2026-09-03', [BIS]: '2026-09-05', [AKTIV]: 1 }),
        });

        expect(widget.container.querySelector('[data-widget-family-pill]')).toBeNull();
        expect(widget.container.querySelector('[role="switch"]')).toBeNull();
        await click(fieldOf(widget, 'bis'));
        expect(stellflaeche()).toBeNull();
    });
});

describe('a Von that cannot be written', () => {
    it('takes a day before Von as Bis, not as a new Von nobody can write', async () => {
        const widget = await mount({
            data: { ...DAYS, vonObject: { _id: VON, type: 'string', write: false } },
            values: AROUND,
        });

        await click(fieldOf(widget, 'bis'));
        await click(dayOf('2026-09-01'));
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(headOf('von')?.textContent).toContain('Thu, Sep 3');
        expect(headOf('bis')?.textContent).toContain('Tue, Sep 1');
        expect(headOf('bis')?.getAttribute('data-period-head-state')).not.toBeNull();
    });
});
