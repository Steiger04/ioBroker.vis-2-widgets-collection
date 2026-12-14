/**
 * A type whose dialog exists only while the widget shows less than there is to see, and whose dialog
 * leaves nothing out (ADR-0122 Nachtrag 2026-12-04, a widget that shows everything).
 *
 * @module widgets/families/shared/SizeStages.tap.test
 * @remarks
 * A stand-in type of no family in the body scene. Its dialog opens from the whole surface in every
 * stage, or there is none: no tap surface, no tab stop, nothing the type could draw an open symbol
 * by. The dialog's area is reported by a ResizeObserver fake; scrolling by keyboard and the visible
 * focus are the browser's.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { act, type FC } from 'react';

import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    withContentBox,
} from '@/testing/collectionScene';
import { ruleValue } from '@/testing/cssRules';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import SizeStages, { type SizeStagesProps } from './SizeStages';
import type { MeasuredBox, SizeStage } from './stageRule';

/** The box the ResizeObserver fake reports for the Mini-Dialog's content area. */
let dialogBox: MeasuredBox | undefined;

installDialogBoxObserver({ box: () => dialogBox });
installInertResizeObserver();

const mountBody = testScopedMount();

afterEach(() => {
    dialogBox = undefined;
});

/** The stand-in's boxes per stage; from 400 px on it shows everything. */
const BOXES: Record<SizeStage, MeasuredBox> = {
    voll: { width: 300, height: 200 },
    einfach: { width: 200, height: 200 },
    mini: { width: 100, height: 60 },
};
const ALL = 400;

type Deviation = Partial<SizeStagesProps<object>>;

/** A stand-in type: names the stage it draws and, where it is handed a dialog, shows an open symbol. */
const standIn = (deviation: Deviation): FC =>
    function StandInBody() {
        const { data } = useData('');
        return (
            <CollectionBase
                data={data}
                cornerIcon={false}
            >
                <SizeStages
                    rule={({ width }) => (width >= 300 ? 'voll' : width >= 150 ? 'einfach' : 'mini')}
                    data={{}}
                    ansicht="voll"
                    inset={0}
                    renderStage={(stage, box, dialog) => (
                        <span
                            data-stand-in={stage}
                            data-height={box.height}
                        >
                            12:30{dialog ? <i data-stand-in="symbol" /> : null}
                        </span>
                    )}
                    renderTile={(_box, dialog) => <span>12:30{dialog ? <i data-stand-in="symbol" /> : null}</span>}
                    name={undefined}
                    typeName="Uhr"
                    dialogSize={{ width: 420, height: 700 }}
                    {...deviation}
                />
            </CollectionBase>
        );
    };

const scene = (box: MeasuredBox): ReturnType<typeof withContentBox> =>
    withContentBox(collectionScene('surface-test', { noHeader: true, noFooter: true }, undefined), box);

const symbolIn = (container: HTMLElement): Element | null => container.querySelector('[data-stand-in="symbol"]');
const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');

describe('SizeStages: a type that shows everything has no dialog', () => {
    const nothingMore: Deviation = { tap: { opens: () => false, label: 'Uhr öffnen' } };

    it.each(Object.entries(BOXES))('%s: no tap surface, no tab stop, no dialog to draw a symbol by', (stage, box) => {
        const { container } = mountBody(standIn(nothingMore), scene(box));

        expect(container.querySelector(`[data-widget-family-stage="${stage}"]`)?.textContent).toBe('12:30');
        expect(container.querySelector('button, [tabindex], [aria-haspopup]')).toBeNull();
        expect(symbolIn(container)).toBeNull();
    });
});

describe('SizeStages: a type that shows less opens its dialog from the whole surface', () => {
    const less: Deviation = {
        tap: { opens: (_stage, { width }) => width < ALL, label: 'Uhr öffnen', description: '12:30, 4. September' },
    };

    it.each(Object.entries(BOXES))('%s: one button beside the content, named and described', (_stage, box) => {
        const { container } = mountBody(standIn(less), scene(box));
        const buttons = container.querySelectorAll<HTMLElement>('button');

        expect(buttons).toHaveLength(1);
        expect(buttons[0].textContent).toBe('');
        expect(buttons[0].getAttribute('aria-label')).toBe('Uhr öffnen');
        const description = container.ownerDocument.getElementById(buttons[0].getAttribute('aria-describedby')!);
        expect(description?.textContent).toBe('12:30, 4. September');
        // The content is read once, where it stands.
        expect(description?.hidden).toBe(true);
        expect(symbolIn(container)).not.toBeNull();
    });

    it.each(Object.entries(BOXES))(
        '%s: the button covers the whole card, header and footer included',
        (_stage, box) => {
            const { container } = mountBody(standIn(less), scene(box));
            const button = container.querySelector<HTMLElement>('button')!;
            const card = container.querySelector<HTMLElement>('.BASE-PAPER-0')!;

            // The card makes itself the button's box by a `:has` rule, which only a browser applies.
            expect(button.parentElement).toBe(card);
            expect(ruleValue(button, 'position')).toBe('absolute');
            expect(ruleValue(button, 'inset')).toBe('0');
        },
    );

    it.each(Object.entries(BOXES))('%s: a tap opens the dialog, closing returns the focus', (_stage, box) => {
        dialogBox = { width: 388, height: 684 };
        const { container } = mountBody(standIn(less), scene(box));
        const button = container.querySelector<HTMLElement>('button')!;

        act(() => button.click());
        expect(dialog()?.querySelector('[data-stand-in="voll"]')).not.toBeNull();
        // Nothing further to open in there: only the dialog's own close button.
        expect(dialog()!.querySelectorAll('button')).toHaveLength(1);
        expect(symbolIn(dialog()!)).toBeNull();

        act(() => dialog()!.querySelector<HTMLElement>('button')!.click());
        expect(document.activeElement).toBe(button);
    });

    it('keeps an open dialog when the widget grows to show everything, and offers none after; the focus goes to the widget', () => {
        dialogBox = { width: 388, height: 684 };
        const handle = mountBody(standIn(less), scene(BOXES.voll));
        act(() => handle.container.querySelector<HTMLElement>('button')!.click());

        handle.rerender(scene({ width: ALL, height: 200 }));
        expect(dialog()?.querySelector('[data-stand-in="voll"]')).not.toBeNull();
        expect(handle.container.querySelector('button')).toBeNull();

        act(() => dialog()!.querySelector<HTMLElement>('button')!.click());
        expect(document.activeElement).toBe(handle.container.querySelector('[data-widget-family-stage]'));
        expect(handle.container.querySelector('[tabindex="0"]')).toBeNull();
    });
});

describe('SizeStages: a dialog that leaves nothing out', () => {
    /** Everything the stand-in has needs 500 px. */
    const everything: Deviation = { dialogContentHeight: () => 500 };

    /** Opens the stand-in's dialog on an area and returns what it drew and the area it scrolls in. */
    const openOn = (box: MeasuredBox, deviation?: Deviation): { drawn: HTMLElement; scroller: HTMLElement | null } => {
        dialogBox = box;
        const { container } = mountBody(standIn({ ...everything, ...deviation }), scene(BOXES.mini));
        act(() => container.querySelector<HTMLElement>('button')!.click());
        const drawn = dialog()!.querySelector<HTMLElement>('[data-stand-in]')!;
        return { drawn, scroller: drawn.closest<HTMLElement>('[tabindex="0"]') };
    };

    it('draws Voll at the height it needs and scrolls, reachable by the Tab key', () => {
        // The rule gives this area Einfach.
        const { drawn, scroller } = openOn({ width: 264, height: 300 });

        expect(drawn.dataset).toMatchObject({ standIn: 'voll', height: '500' });
        expect(getComputedStyle(scroller!).overflowY).toBe('scroll');
        expect(scroller!.getAttribute('aria-label')).toBe('Uhr');
    });

    it('fills the area and is no tab stop where everything fits', () => {
        const { drawn, scroller } = openOn({ width: 264, height: 684 });

        expect(drawn.dataset).toMatchObject({ standIn: 'voll', height: '684' });
        expect(scroller).toBeNull();
    });

    // The dialog cuts off what reaches beyond its spacing: the focus ring and a part of the scrollbar.
    it.each([
        [0, '0px'],
        [0.25, '-2px'],
        [1.5, '-4px'],
    ])('reaches into an Inhaltsabstand of %s no further than it is wide', (inset, margin) => {
        const { scroller } = openOn({ width: 264, height: 300 }, { inset });

        expect([ruleValue(scroller!, 'margin-left'), ruleValue(scroller!, 'margin-right')]).toEqual([margin, margin]);
    });

    it.each<[string, Deviation, string]>([
        ["the theme's primary colour", {}, '#3399CC'],
        [
            "the text colour of the type's own surface, which reads on it",
            { surface: { paint: '#102030', glassOpacity: 0.9, text: '#fafafa' } },
            '#fafafa',
        ],
    ])('marks the keyboard focus in %s', (_case, deviation, color) => {
        const { scroller } = openOn({ width: 264, height: 300 }, deviation);
        act(() => scroller!.focus());

        expect(ruleValue(scroller!, 'outline-color')).toBe(color);
    });
});
