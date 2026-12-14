/**
 * Writing the Stellwerte (ADR-0134 with its Nachtrag, ADR-0144, ADR-0143): only on a user action, through the
 * Schreibkette with `ack: false`, each confirmed within the family's five seconds; the Stellmeldung on the face and
 * one polite live region per widget. At the widget seam, with a stand-in type that reads and writes through the handles
 * as the types do.
 *
 * @module widgets/families/datetime/shared/stellwerte.test
 */
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';

import { act, useContext, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionContext } from '@/core/state/CollectionContext';
import Generic from '@/core/widget/Generic';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import { stellwertFields } from './stellwertFields';
import { stellmeldungOf, useStellmeldungColour } from './stellmeldung';
import { StellwertLiveRegion, useStellwert, useStellwertWriting } from './stellwerte';
import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

const P = '0_userdata.0.collection-test-states.zeit-datum';
const MINUTEN = `${P}.wecker.minuten`;
const AKTIV = `${P}.wecker.aktiv`;
const VON = `${P}.zeitraum.minuten.von`;
const BIS = `${P}.zeitraum.minuten.bis`;
const MINUTE = 60_000;
const BEFORE = PRUEFMOMENT - 60_000;

/** The stand-in type's body: a ± that steps the minutes, a switch for Aktiv, a span Von → Bis → Aktiv, the Stellmeldung and the live region. */
function StandInBody(): ReactElement {
    const { widget } = useContext(CollectionContext);
    const writing = useStellwertWriting();
    const minuten = useStellwert('tageszeit', writing, { art: 'tageszeit' });
    const aktiv = useStellwert('aktiv', writing, { art: 'aktiv' });
    const von = useStellwert('von', writing, { art: 'tageszeit' });
    const bis = useStellwert('bis', writing, { art: 'tageszeit' });
    // The start value of a Stellwert without one: 00:00.
    const shown = minuten.read?.kind === 'timeOfDay' ? minuten.read.time / MINUTE : 0;
    const on = aktiv.read?.kind === 'aktiv' && aktiv.read.on;
    const meldung = stellmeldungOf({
        notSaved: [minuten, aktiv, von, bis].some(stellwert => stellwert.notSaved),
        unreadable: minuten.unreadable && 'Time unreadable',
        notSet: minuten.status === 'notSet',
        off: aktiv.bound && !on && 'Off',
        usual: String(shown),
    });
    const colour = useStellmeldungColour(meldung);
    const activate = (widget.data as { switchOn?: boolean }).switchOn
        ? aktiv.step({ kind: 'aktiv', on: true })
        : undefined;
    return (
        <div>
            {minuten.operable ? (
                <button
                    type="button"
                    aria-label="later"
                    aria-disabled={minuten.held}
                    onClick={() =>
                        !minuten.held &&
                        writing.write([minuten.step({ kind: 'tageszeit', time: (shown + 1) * MINUTE })], {
                            kind: 'stepping',
                            activate,
                        })
                    }
                >
                    +
                </button>
            ) : null}
            {aktiv.operable ? (
                <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-disabled={aktiv.held}
                    onClick={() =>
                        !aktiv.held && writing.write([aktiv.step({ kind: 'aktiv', on: !on })], { kind: 'discrete' })
                    }
                >
                    Aktiv
                </button>
            ) : null}
            {von.operable ? (
                <button
                    type="button"
                    aria-label="span"
                    aria-disabled={von.held || bis.held}
                    onClick={() =>
                        writing.write(
                            [
                                von.step({ kind: 'tageszeit', time: MINUTE }),
                                bis.step({ kind: 'tageszeit', time: 2 * MINUTE }),
                                aktiv.step({ kind: 'aktiv', on: true }),
                            ],
                            { kind: 'discrete' },
                        )
                    }
                >
                    span
                </button>
            ) : null}
            <button
                type="button"
                aria-label="look"
                onClick={writing.acted}
            >
                look
            </button>
            <output
                data-tone={meldung?.tone}
                style={{ color: colour }}
            >
                {meldung?.text}
            </output>
            <StellwertLiveRegion writing={writing} />
        </div>
    );
}

/** A type of the family as far as writing goes. */
class StandIn extends Generic<Record<string, unknown>> {
    static getWidgetInfo(): RxWidgetInfo {
        return {
            id: 'tplStellwertStandIn',
            visAttrs: [
                {
                    name: 'common',
                    fields: [
                        ...stellwertFields('tageszeit', 'tageszeit'),
                        ...stellwertFields('aktiv'),
                        ...stellwertFields('von', 'tageszeit'),
                        ...stellwertFields('bis', 'tageszeit'),
                    ],
                },
            ],
        } as unknown as RxWidgetInfo;
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element {
        super.renderWidgetBody(props);
        return this.renderWithProvider(<StandInBody />, props);
    }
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

/** The bound Stellwerte of the stand-in, writable, with their reported values. */
const BOUND: DateTimeScene = {
    data: {
        tageszeit: MINUTEN,
        tageszeitObject: { _id: MINUTEN, type: 'number', write: true },
        tageszeitForm: 'minuten',
        aktiv: AKTIV,
        aktivObject: { _id: AKTIV, type: 'boolean', write: true },
        von: VON,
        vonObject: { _id: VON, type: 'number', write: true },
        vonForm: 'minuten',
        bis: BIS,
        bisObject: { _id: BIS, type: 'number', write: true },
        bisForm: 'minuten',
    },
    values: reportedAt(BEFORE, { [MINUTEN]: 390, [AKTIV]: false, [VON]: 0, [BIS]: 0 }),
};

const mount = (scene: DateTimeScene = {}): Promise<MountedDateTimeWidget> =>
    mountDateTimeWidget(StandIn, { ...BOUND, ...scene, data: { ...BOUND.data, ...scene.data } });

/** Clicks an element, as a user does. */
const click = (element: Element): Promise<void> =>
    act(async () => {
        (element as HTMLElement).click();
        await Promise.resolve();
    });

/** Lets the test's clock run, with what it brings. */
const pass = (ms: number): Promise<void> =>
    act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
    });

const switchOf = (widget: MountedDateTimeWidget): HTMLElement =>
    widget.container.querySelector('[role="switch"]') as HTMLElement;
const laterOf = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector('[aria-label="later"]');
const spanOf = (widget: MountedDateTimeWidget): HTMLElement | null =>
    widget.container.querySelector('[aria-label="span"]');
const meldungOf = (widget: MountedDateTimeWidget): HTMLElement =>
    widget.container.querySelector('output') as HTMLElement;
const regionOf = (widget: MountedDateTimeWidget): HTMLElement =>
    widget.container.querySelector('[aria-live]') as HTMLElement;
const idsOf = (widget: MountedDateTimeWidget): string[] => widget.writes.map(({ id }) => id);

/** Everything the live region says from now on: each text put into it. */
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
    ).observe(regionOf(widget), { childList: true, subtree: true, characterData: true });
    return said;
}

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

afterEach(() => {
    document.body.innerHTML = '';
});

describe('nothing is written without a user action', () => {
    it('writes nothing while the Stellwerte load, nor after they count as missing', async () => {
        const widget = await mount({ values: {} });
        await pass(6000);
        expect(widget.writes).toEqual([]);
    });

    it('writes nothing for an empty or an unreadable state', async () => {
        const widget = await mount({ values: reportedAt(BEFORE, { [MINUTEN]: null, [AKTIV]: 'maybe' }) });
        await pass(6000);
        await widget.update({ values: reportedAt(BEFORE, { [MINUTEN]: 'soon', [AKTIV]: '' }) });
        await pass(6000);
        expect(widget.writes).toEqual([]);
    });

    it('writes nothing for a Fremdänderung', async () => {
        const widget = await mount();
        await widget.update({ values: reportedAt(PRUEFMOMENT, { [MINUTEN]: 420, [AKTIV]: true }) });
        await pass(6000);
        expect(widget.writes).toEqual([]);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('true');
    });
});

describe('when an action writes', () => {
    it('writes a discrete action at once, with ack false', async () => {
        const widget = await mount();
        await click(switchOf(widget));
        expect(widget.writes).toEqual([{ id: AKTIV, value: true, ack: false, at: PRUEFMOMENT }]);
    });

    it('writes a stepping action once after the rest of the Schreibkette', async () => {
        const widget = await mount();
        await click(laterOf(widget)!);
        await pass(100);
        await click(laterOf(widget)!);
        await pass(100);
        await click(laterOf(widget)!);
        await pass(299);
        expect(widget.writes).toEqual([]);
        await pass(1);
        expect(widget.writes).toEqual([{ id: MINUTEN, value: 393, ack: false, at: PRUEFMOMENT + 500 }]);
    });
});

describe('what an action writes', () => {
    it('writes what it touched, also unchanged, and nothing it did not touch', async () => {
        const widget = await mount({
            values: reportedAt(BEFORE, { [MINUTEN]: 390, [AKTIV]: true, [VON]: 1, [BIS]: 2 }),
        });
        await click(spanOf(widget)!);
        await pass(10);
        expect(widget.writes.map(({ id, value, ack }) => [id, value, ack])).toEqual([
            [VON, 1, false],
            [BIS, 2, false],
            [AKTIV, true, false],
        ]);
    });

    it('sends the next step of a sequence only after the answer to the step before', async () => {
        const widget = await mount({ answers: { [VON]: { answer: 'echo', answerAfter: 1000 } } });
        await click(spanOf(widget)!);
        await pass(999);
        expect(idsOf(widget)).toEqual([VON]);
        await pass(1);
        expect(idsOf(widget)).toEqual([VON, BIS, AKTIV]);
        expect(widget.writes.map(({ at }) => at)).toEqual([PRUEFMOMENT, PRUEFMOMENT + 1000, PRUEFMOMENT + 1000]);
    });

    it('locks the controls of a running sequence for a while, and the focus stays', async () => {
        const widget = await mount({ answers: { [VON]: { answer: 'echo', answerAfter: 1000 } } });
        spanOf(widget)!.focus();
        await click(spanOf(widget)!);
        expect(spanOf(widget)!.getAttribute('aria-disabled')).toBe('true');
        expect(document.activeElement).toBe(spanOf(widget));
        await pass(1000);
        expect(spanOf(widget)!.getAttribute('aria-disabled')).toBe('false');
        expect(document.activeElement).toBe(spanOf(widget));
    });

    it('adds Aktiv = on as the last step when switching on when changed, only while Aktiv is off', async () => {
        const widget = await mount({ data: { switchOn: true } });
        await click(laterOf(widget)!);
        await pass(300);
        await pass(10);
        expect(widget.writes.map(({ id, value }) => [id, value])).toEqual([
            [MINUTEN, 391],
            [AKTIV, true],
        ]);
    });

    it('adds nothing when switching on when changed while Aktiv is on, empty or not bound', async () => {
        for (const scene of [
            { values: reportedAt(BEFORE, { [MINUTEN]: 390, [AKTIV]: true }) },
            { values: reportedAt(BEFORE, { [MINUTEN]: 390, [AKTIV]: null }) },
            { data: { aktiv: '', aktivObject: undefined } },
        ] as DateTimeScene[]) {
            const widget = await mount({ ...scene, data: { switchOn: true, ...scene.data } });
            await click(laterOf(widget)!);
            await pass(310);
            expect(idsOf(widget)).toEqual([MINUTEN]);
            document.body.innerHTML = '';
        }
    });

    it('keeps the stepped value written when the added Aktiv step is rejected: no take-back, no retry (spec Nr. 9)', async () => {
        const widget = await mount({ data: { switchOn: true }, answers: { [AKTIV]: 'rejected' } });
        const said = announcementsOf(widget);
        await click(laterOf(widget)!);
        await pass(310);
        expect(idsOf(widget)).toEqual([MINUTEN, AKTIV]);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('false');
        expect(meldungOf(widget).textContent).toBe('Not saved');
        await pass(60_000);
        expect(idsOf(widget)).toEqual([MINUTEN, AKTIV]);
        expect(widget.container.textContent).toContain('+');
        expect(said).toEqual(['Not saved']);
        // The minutes stay as written: the next step counts from 391.
        await click(laterOf(widget)!);
        await pass(310);
        expect(widget.writes.at(2)).toMatchObject({ id: MINUTEN, value: 392 });
    });

    it('ends a sequence at a rejected step; the steps before it stay written', async () => {
        const widget = await mount({ answers: { [BIS]: 'rejected' } });
        await click(spanOf(widget)!);
        await pass(10);
        expect(idsOf(widget)).toEqual([VON, BIS]);
        await pass(6000);
        expect(idsOf(widget)).toEqual([VON, BIS]);
        expect(meldungOf(widget).textContent).toBe('Not saved');
    });
});

describe('saved or not saved', () => {
    it('counts an echo within five seconds as saved', async () => {
        const widget = await mount({ answer: { answer: 'echo', echoAfter: 4900 } });
        await click(switchOf(widget));
        await pass(6000);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('true');
        expect(meldungOf(widget).textContent).toBe('390');
    });

    it('counts an echo after five seconds as not saved and shows the reported value until it comes', async () => {
        const widget = await mount({ answer: { answer: 'echo', echoAfter: 5100 } });
        await click(switchOf(widget));
        await pass(4999);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('true');
        await pass(1);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('false');
        expect(meldungOf(widget).textContent).toBe('Not saved');
        // The echo, too late, is a new reported value: it shows, and the Stellmeldung goes.
        await pass(100);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('true');
        expect(meldungOf(widget).textContent).toBe('390');
    });

    it('takes a rejected value back to the reported one and says „Not saved“ until the next action', async () => {
        const widget = await mount({ answers: { [AKTIV]: { answer: 'rejected', error: 'permissionError' } } });
        await click(switchOf(widget));
        await pass(10);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('false');
        expect(meldungOf(widget).textContent).toBe('Not saved');
        expect(meldungOf(widget).dataset.tone).toBe('error');
        // The next action ends it: the place says what ranks next, aus.
        await click(laterOf(widget)!);
        expect(meldungOf(widget).textContent).toBe('Off');
    });

    it('ends „Not saved“ with an action at the widget that writes nothing', async () => {
        const widget = await mount({ answers: { [AKTIV]: 'rejected' } });
        await click(switchOf(widget));
        await pass(10);
        expect(meldungOf(widget).textContent).toBe('Not saved');
        await click(widget.container.querySelector('[aria-label="look"]')!);
        expect(meldungOf(widget).textContent).toBe('Off');
        expect(regionOf(widget).textContent).toBe('');
        expect(idsOf(widget)).toEqual([AKTIV]);
    });

    it('keeps „Not saved“ until a new value of that Stellwert is reported', async () => {
        const widget = await mount({ answers: { [AKTIV]: 'rejected' } });
        await click(switchOf(widget));
        await pass(10);
        await pass(60_000);
        expect(meldungOf(widget).textContent).toBe('Not saved');
        await widget.update({ values: reportedAt(PRUEFMOMENT + 70_000, { [MINUTEN]: 390, [AKTIV]: true }) });
        expect(meldungOf(widget).textContent).toBe('390');
    });

    it('counts an echo before the answer as saved', async () => {
        const widget = await mount({ answer: { answer: 'echo', answerAfter: 1000, echoAfter: 0 } });
        await click(switchOf(widget));
        await pass(6000);
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('true');
        expect(meldungOf(widget).textContent).toBe('390');
    });

    it('counts a write without an answer as not saved after five seconds', async () => {
        const widget = await mount({ answers: { [AKTIV]: 'pending' } });
        await click(switchOf(widget));
        await pass(5000);
        expect(meldungOf(widget).textContent).toBe('Not saved');
        expect(switchOf(widget).getAttribute('aria-checked')).toBe('false');
    });
});

describe('the live region', () => {
    it('is one polite region per widget', async () => {
        const widget = await mount();
        expect(widget.container.querySelectorAll('[aria-live]')).toHaveLength(1);
        expect(regionOf(widget).getAttribute('aria-live')).toBe('polite');
    });

    it('says „Not saved“ exactly once for an action, however many of its steps were not saved', async () => {
        // Von is answered after 1 s: its deadline ends at 5 s, those of Bis and Aktiv at 6 s.
        const widget = await mount({ answer: 'taken', answers: { [VON]: { answer: 'taken', answerAfter: 1000 } } });
        const said = announcementsOf(widget);
        await click(spanOf(widget)!);
        await pass(5000);
        expect(said).toEqual(['Not saved']);
        await pass(2000);
        expect(idsOf(widget)).toEqual([VON, BIS, AKTIV]);
        expect(said).toEqual(['Not saved']);
        // A further action not saved is said again.
        await click(switchOf(widget));
        await pass(6000);
        expect(said).toEqual(['Not saved', 'Not saved']);
    });

    it('says nothing on a Fremdänderung or the echo of a success', async () => {
        const widget = await mount();
        const said = announcementsOf(widget);
        await click(switchOf(widget));
        await pass(6000);
        await widget.update({ values: reportedAt(PRUEFMOMENT + 7000, { [MINUTEN]: 400, [AKTIV]: false }) });
        await pass(10);
        expect(said).toEqual([]);
    });
});

describe('loading and locks', () => {
    it('locks the controls of a loading Stellwert with aria-disabled; the focus stays and nothing is written', async () => {
        const widget = await mount({ values: reportedAt(BEFORE, { [AKTIV]: false }) });
        const later = laterOf(widget)!;
        later.focus();
        expect(later.getAttribute('aria-disabled')).toBe('true');
        expect(later.hasAttribute('disabled')).toBe(false);
        await click(later);
        await pass(400);
        expect(widget.writes).toEqual([]);
        expect(document.activeElement).toBe(later);
    });

    it('lets the start value hold after five seconds', async () => {
        const widget = await mount({ values: reportedAt(BEFORE, { [AKTIV]: false }) });
        laterOf(widget)!.focus();
        await pass(5000);
        expect(laterOf(widget)!.getAttribute('aria-disabled')).toBe('false');
        expect(document.activeElement).toBe(laterOf(widget));
        expect(meldungOf(widget).textContent).toBe('Not set');
        await click(laterOf(widget)!);
        await pass(300);
        expect(widget.writes.map(({ id, value }) => [id, value])).toEqual([[MINUTEN, 1]]);
    });

    it('gives a Stellwert that cannot be written no controls', async () => {
        const widget = await mount({ data: { tageszeitObject: { _id: MINUTEN, type: 'number', write: false } } });
        expect(laterOf(widget)).toBeNull();
        expect(switchOf(widget)).not.toBeNull();
    });

    it('gives no controls at all when the widget is display-only', async () => {
        const widget = await mount({ data: { onlyDisplay: true } });
        expect(laterOf(widget)).toBeNull();
        expect(switchOf(widget)).toBeNull();
        expect(spanOf(widget)).toBeNull();
    });
});
