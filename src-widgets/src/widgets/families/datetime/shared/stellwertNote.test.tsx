/**
 * The note of a Stellwert in its panel (ADR-0142 no. 9, ADR-0143): at most one statement, directly below the field,
 * in the spec's order — a form that does not fit, an unreadable value, a missing data point. A test report of the
 * widget, read as the panel shows it.
 *
 * @module widgets/families/datetime/shared/stellwertNote.test
 */
import { act, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { panelNote } from '@/testing/panelNote';
import { renderComponent } from '@/testing/testHarness';
import { ReportingWidgetContext, useTellPanel, type NoteTopic } from './panelReport';
import { noteField } from './PanelNote';
import { stellwertFields, useTellStellwertNote, type StellwertNotes } from './stellwertFields';

/** The widget type as the panel reads it: the fields of a Tageszeit. */
const TYPE = { getWidgetInfo: () => ({ visAttrs: [{ fields: stellwertFields('tageszeit', 'tageszeit') }] }) };

/** The widget on the canvas, telling its panel what it found. */
function tell(notes: StellwertNotes, widget = 'w000001'): (next: StellwertNotes) => void {
    let set: (next: StellwertNotes) => void = () => undefined;
    const Probe = ({ told }: { told: StellwertNotes }): null => {
        useTellStellwertNote('tageszeit', told);
        return null;
    };
    const handle = renderComponent(
        ({ told }: { told: StellwertNotes }): ReactElement => (
            <ReportingWidgetContext.Provider value={widget}>
                <Probe told={told} />
            </ReportingWidgetContext.Provider>
        ),
        { told: notes },
    );
    set = next => act(() => handle.rerender({ told: next }));
    return set;
}

const MISFIT = 'Tageszeit: form does not fit';
const UNREADABLE = 'Tageszeit: unreadable';
const MISSING = 'Tageszeit: missing';

describe('the note of a Stellwert', () => {
    it.each<[string, StellwertNotes, string | undefined]>([
        ['all three', { formPasstNicht: MISFIT, unlesbar: UNREADABLE, fehlt: MISSING }, MISFIT],
        [
            'an unreadable value and a missing data point',
            { formPasstNicht: false, unlesbar: UNREADABLE, fehlt: MISSING },
            UNREADABLE,
        ],
        ['a missing data point alone', { fehlt: MISSING }, MISSING],
        ['a form that does not fit and a missing data point', { formPasstNicht: MISFIT, fehlt: MISSING }, MISFIT],
        ['nothing', {}, undefined],
        ['nothing but false', { formPasstNicht: false, unlesbar: false, fehlt: false }, undefined],
    ])('with %s says only the first in rank', (_case, notes, shown) => {
        const note = panelNote(TYPE, 'tageszeit');
        tell(notes);

        expect(note()).toBe(shown);
    });

    it('follows what the widget finds', () => {
        const note = panelNote(TYPE, 'tageszeit');
        const set = tell({ fehlt: MISSING });
        expect(note()).toBe(MISSING);

        set({ unlesbar: UNREADABLE, fehlt: MISSING });
        expect(note()).toBe(UNREADABLE);

        set({});
        expect(note()).toBeUndefined();
    });

    it('stays silent under a multi-selection', () => {
        const note = panelNote(TYPE, 'tageszeit', ['w000001', 'w000002']);
        tell({ fehlt: MISSING });

        expect(note()).toBeUndefined();
    });
});

describe('the Platzhinweis of a writing type', () => {
    it.each<[NoteTopic]>([['platzWecker'], ['platzZeitraum'], ['platzMonat'], ['platzTermine']])(
        'carries what the widget says under %s',
        topic => {
            const note = panelNote(
                { getWidgetInfo: () => ({ visAttrs: [{ fields: [noteField(topic, 'info')] }] }) },
                topic,
            );
            const Probe = (): null => {
                useTellPanel(topic, 'Not visible at this size: the weekday buttons.');
                return null;
            };
            renderComponent(
                (): ReactElement => (
                    <ReportingWidgetContext.Provider value="w000001">
                        <Probe />
                    </ReportingWidgetContext.Provider>
                ),
                {},
            );

            expect(note()).toBe('Not visible at this size: the weekday buttons.');
        },
    );
});
