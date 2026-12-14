/**
 * The Offene Eingabe of the Zeitraum without a DOM (ADR-0134 Nr. 5, 6, 8; ADR-0138 Nr. 4, 5, 7, 8): an event goes in —
 * opening Von or Bis, a step, a tap on a day, a pill, discarding, closing, the report of a write — and the Stellfläche
 * and the steps to write come out; a Fremdänderung is the `ts` an end reports now.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodInput.test
 */
import { describe, expect, it } from 'vitest';

import {
    CALENDAR_DAYS,
    stellflaecheStep,
    stellflaecheView,
    type OpenInputContext,
    type OpenInputEvent,
    type OpenInputOutcome,
    type Stellflaeche,
} from './periodInput';
import type { PeriodEnd } from './periodLage';

/** A Kalendertag, counted from 1 January 1970. */
const day = (iso: string): PeriodEnd => ({ kind: 'day', day: Date.parse(`${iso}T00:00:00Z`) / 86_400_000 });
const dayNumber = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
const time = (hh: number, mm: number): PeriodEnd => ({ kind: 'time', time: (hh * 60 + mm) * 60_000 });

/** A Zeitraum of Kalendertage from 3 to 5 September, both reported at `ts` 1. */
const CALENDAR: OpenInputContext = {
    art: 'kalendertage',
    reported: { von: day('2026-09-03'), bis: day('2026-09-05') },
    ts: { von: 1, bis: 1 },
    days: CALENDAR_DAYS,
    vonLocked: false,
};

/** What a run of events leaves: the Stellfläche, every outcome on the way, and the last. */
interface Run {
    readonly state: Stellflaeche | undefined;
    readonly outcomes: readonly OpenInputOutcome[];
    readonly last: OpenInputOutcome;
}

/** Runs events from a closed Stellfläche. */
function run(events: readonly OpenInputEvent[], context: OpenInputContext = CALENDAR): Run {
    let state: Stellflaeche | undefined;
    const outcomes = events.map(event => {
        const outcome = stellflaecheStep(state, event, context);
        state = outcome.state;
        return outcome;
    });
    return { state, outcomes, last: outcomes[outcomes.length - 1] };
}

describe('the Stellfläche opens and closes', () => {
    it('opens on the end it was opened from, without an Offene Eingabe', () => {
        const { state } = run([{ kind: 'open', key: 'bis' }]);
        const view = stellflaecheView(state!, CALENDAR);
        expect(view.pressed).toBe('bis');
        expect(view.shown).toEqual(CALENDAR.reported);
        expect(view.open).toEqual({ von: false, bis: false });
        expect(view.hint).toBeUndefined();
    });

    it('closing discards the Offene Eingabe and writes nothing', () => {
        const { state, last } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-10') },
            { kind: 'close' },
        ]);
        expect(state).toBeUndefined();
        expect(last.write).toBeUndefined();
    });

    it('a press of a head moves what a tap sets', () => {
        const { state } = run([
            { kind: 'open', key: 'von' },
            { kind: 'press', key: 'bis' },
        ]);
        expect(stellflaecheView(state!, CALENDAR).pressed).toBe('bis');
    });
});

describe('two taps', () => {
    it('opened from Von: the first tap sets Von and presses Bis; once valid, it is written at once', () => {
        const { state, last } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-04') },
        ]);
        expect(last.write).toEqual(
            expect.objectContaining({
                ends: [{ key: 'von', end: day('2026-09-04') }],
                activate: false,
                kind: 'discrete',
            }),
        );
        expect(stellflaecheView(state!, CALENDAR).pressed).toBe('bis');
        // A discrete write leaves no Offene Eingabe behind.
        expect(state!.input).toBeUndefined();
    });

    it('holds a Von past Bis unwritten, asks for Bis once, and writes Von, then Bis, on the second tap', () => {
        const { state, outcomes } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
            { kind: 'tap', day: dayNumber('2026-09-12') },
        ]);
        const [, first, second] = outcomes;
        expect(first.write).toBeUndefined();
        expect(first.acted).toBe(true);
        expect(first.ask).toBe('bis');
        const between = stellflaecheView(first.state!, CALENDAR);
        expect(between.open).toEqual({ von: true, bis: false });
        expect(between.hint).toEqual({
            kind: 'open',
            validity: { kind: 'ungueltig', cause: 'bisVorVon' },
            next: 'bis',
        });
        // Nothing is pushed along: Bis stays as reported.
        expect(between.shown.bis).toEqual(day('2026-09-05'));

        expect(second.write?.ends).toEqual([
            { key: 'von', end: day('2026-09-08') },
            { key: 'bis', end: day('2026-09-12') },
        ]);
        expect(second.ask).toBeUndefined();
        expect(state!.input).toBeUndefined();
    });

    it('with Bis pressed, a day before Von becomes the new Von and Bis stays pressed', () => {
        const { state, last } = run([
            { kind: 'open', key: 'bis' },
            { kind: 'tap', day: dayNumber('2026-09-01') },
        ]);
        expect(last.write?.ends).toEqual([{ key: 'von', end: day('2026-09-01') }]);
        expect(stellflaecheView(state!, CALENDAR).pressed).toBe('bis');
    });

    it('takes a day before Von as Bis while Von has no controls', () => {
        const locked = { ...CALENDAR, vonLocked: true };
        const { last } = run(
            [
                { kind: 'open', key: 'bis' },
                { kind: 'tap', day: dayNumber('2026-09-01') },
            ],
            locked,
        );
        expect(last.write).toBeUndefined();
        expect(stellflaecheView(last.state!, locked).open).toEqual({ von: false, bis: true });
    });

    it('asks for the next step only when it changes', () => {
        const { outcomes } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
            { kind: 'press', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-09') },
        ]);
        expect(outcomes.map(outcome => outcome.ask)).toEqual([undefined, 'bis', undefined, undefined]);
    });
});

describe('a pill', () => {
    it('sets Bis from the shown Von and writes the held ends together', () => {
        const { last } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
            { kind: 'pill', bis: day('2026-09-14') },
        ]);
        expect(last.write?.ends).toEqual([
            { key: 'von', end: day('2026-09-08') },
            { key: 'bis', end: day('2026-09-14') },
        ]);
        expect(stellflaecheView(last.state!, CALENDAR).pressed).toBe('bis');
    });
});

describe('a step of the Uhrzeit-Steller', () => {
    const TIMES: OpenInputContext = {
        art: 'tageszeiten',
        reported: { von: time(22, 0), bis: time(6, 0) },
        ts: { von: 1, bis: 1 },
        days: CALENDAR_DAYS,
        vonLocked: false,
    };

    it('writes after the rest and shows what was set until the outcome, neither open nor in conflict', () => {
        const { state, last } = run(
            [
                { kind: 'open', key: 'von' },
                { kind: 'step', key: 'von', end: time(22, 30) },
            ],
            TIMES,
        );
        expect(last.write).toEqual(
            expect.objectContaining({ ends: [{ key: 'von', end: time(22, 30) }], kind: 'stepping' }),
        );
        const view = stellflaecheView(state!, { ...TIMES, ts: { von: 2, bis: 1 } });
        expect(view.shown.von).toEqual(time(22, 30));
        expect(view.open).toEqual({ von: false, bis: false });
        expect(view.conflict).toBeUndefined();
        expect(view.hint).toBeUndefined();

        const saved = stellflaecheStep(
            state,
            { kind: 'report', sent: last.write!.sent, current: true, notSaved: [] },
            TIMES,
        );
        expect(saved.state!.input).toBeUndefined();
    });

    it('shows what a press or hold has stepped to at once, before the step that ends it writes', () => {
        const { state } = run([{ kind: 'open', key: 'von' }], TIMES);
        const holding = { ...TIMES, held: { key: 'von' as const, end: time(23, 0) } };
        const view = stellflaecheView(state!, holding);
        expect(view.shown.von).toEqual(time(23, 0));
        // Von and Bis fit: nothing is an Offene Eingabe while held, as after a step by key.
        expect(view.open).toEqual({ von: false, bis: false });
        expect(view.hint).toBeUndefined();
        expect(state!.input).toBeUndefined();

        const unfit = stellflaecheView(state!, { ...TIMES, held: { key: 'von', end: time(6, 0) } });
        expect(unfit.open).toEqual({ von: true, bis: false });
        expect(unfit.hint).toEqual({ kind: 'open', validity: { kind: 'ungueltig', cause: 'gleich' }, next: 'bis' });

        const ended = stellflaecheStep(state, { kind: 'step', key: 'von', end: time(23, 0) }, holding);
        expect(ended.write?.ends).toEqual([{ key: 'von', end: time(23, 0) }]);
        expect(ended.ask).toBeUndefined();
    });

    it('holds a step that makes Von equal Bis as an Offene Eingabe', () => {
        const { last } = run(
            [
                { kind: 'open', key: 'bis' },
                { kind: 'step', key: 'bis', end: time(22, 0) },
            ],
            TIMES,
        );
        expect(last.write).toBeUndefined();
        expect(stellflaecheView(last.state!, TIMES).hint).toEqual({
            kind: 'open',
            validity: { kind: 'ungueltig', cause: 'gleich' },
            next: 'von',
        });
    });
});

describe('a Fremdänderung of a held end', () => {
    it('marks a conflict that warns, never blocks, and completing overwrites', () => {
        const { state } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
        ]);
        const changed: OpenInputContext = {
            ...CALENDAR,
            reported: { ...CALENDAR.reported, von: day('2026-09-02') },
            ts: { von: 7, bis: 1 },
        };
        const view = stellflaecheView(state!, changed);
        expect(view.conflict).toEqual({ key: 'von', ts: 7 });
        expect(view.hint).toEqual({ kind: 'conflict', key: 'von' });
        // The Offene Eingabe stays over the reported value.
        expect(view.shown.von).toEqual(day('2026-09-08'));

        const done = stellflaecheStep(state, { kind: 'tap', day: dayNumber('2026-09-12') }, changed);
        expect(done.write?.ends).toEqual([
            { key: 'von', end: day('2026-09-08') },
            { key: 'bis', end: day('2026-09-12') },
        ]);
    });

    it('of an end it does not hold is no conflict', () => {
        const { state } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
        ]);
        const view = stellflaecheView(state!, { ...CALENDAR, ts: { von: 1, bis: 9 } });
        expect(view.conflict).toBeUndefined();
    });
});

describe('not saved', () => {
    const written = (): Run =>
        run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
            { kind: 'tap', day: dayNumber('2026-09-12') },
        ]);

    it('keeps an earlier step written and holds what the sequence did not save, marked as not saved', () => {
        const { state, last } = written();
        const report = stellflaecheStep(
            state,
            { kind: 'report', sent: last.write!.sent, current: true, notSaved: ['bis'] },
            CALENDAR,
        );
        const view = stellflaecheView(report.state!, CALENDAR);
        expect(view.open).toEqual({ von: false, bis: true });
        expect(view.shown.bis).toEqual(day('2026-09-12'));
        expect(view.hint).toEqual({ kind: 'notSaved' });
        // Its base is the `ts` when it was written: the echo of Von is no conflict.
        expect(stellflaecheView(report.state!, { ...CALENDAR, ts: { von: 2, bis: 1 } }).conflict).toBeUndefined();
    });

    it('writes again only by the user, with Aktiv again where the failed sequence meant to switch it on', () => {
        const { state, last } = written();
        const failed = stellflaecheStep(
            state,
            { kind: 'report', sent: last.write!.sent, current: true, notSaved: ['bis', 'aktiv'] },
            CALENDAR,
        ).state;
        const retried = stellflaecheStep(failed, { kind: 'retry' }, CALENDAR);
        expect(retried.write).toEqual(
            expect.objectContaining({
                ends: [{ key: 'bis', end: day('2026-09-12') }],
                activate: true,
                kind: 'discrete',
            }),
        );
        expect(retried.state!.input).toBeUndefined();
    });

    it('belongs to no Offene Eingabe once the Stellfläche closed or opened anew, nor when a newer action came', () => {
        const { state, last } = written();
        const sent = last.write!.sent;
        const reopened = stellflaecheStep(undefined, { kind: 'open', key: 'von' }, CALENDAR).state;
        expect(
            stellflaecheStep(undefined, { kind: 'report', sent, current: true, notSaved: ['bis'] }, CALENDAR).state,
        ).toBeUndefined();
        expect(
            stellflaecheStep(reopened, { kind: 'report', sent, current: true, notSaved: ['bis'] }, CALENDAR).state,
        ).toBe(reopened);
        expect(
            stellflaecheStep(state, { kind: 'report', sent, current: false, notSaved: ['bis'] }, CALENDAR).state,
        ).toBe(state);
    });
});

describe('discarding', () => {
    it('drops the Offene Eingabe, keeps the Stellfläche open and counts as an action', () => {
        const { state, last } = run([
            { kind: 'open', key: 'von' },
            { kind: 'tap', day: dayNumber('2026-09-08') },
            { kind: 'discard' },
        ]);
        expect(last.acted).toBe(true);
        expect(last.write).toBeUndefined();
        expect(state).toBeDefined();
        const view = stellflaecheView(state!, CALENDAR);
        expect(view.shown).toEqual(CALENDAR.reported);
        expect(view.hint).toBeUndefined();
    });
});
