/**
 * The entry dialog in the body scene, with a stand-in content (ADR-0122 Nr. 7, 10, Nachtrag 2026-11-28).
 *
 * @module lib/heating/EntryDialog.test
 * @remarks
 * A stand-in house type lists one entry and opens it through the entry dialog; the content comes
 * from a stand-in dialog description, so nothing of the Raumthermostat takes part. Pinned: the
 * description's size and translated type name, the entry's Bezeichnung (else „Heizzone n“) as the
 * accessible name, the opening widget's Inhaltsabstand, closing back to the entry, and the stack over
 * the house type's own Mini-Dialog — Escape closes only the upper dialog, the focus returns to the entry below. The
 * dialogs' boxes are fed by a ResizeObserver fake, since happy-dom lays nothing out; the real focus
 * trap and layout are left to the acceptance in the browser.
 */
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { act, useState, type FC, type ReactElement, type ReactNode } from 'react';

import { collectionScene, testScopedMount, withContentBox } from '../testing/collectionScene';
import useContentBox from '../../hooks/useContentBox';
import EntryDialog, { type DialogDescription } from './EntryDialog';
import MiniDialog from './MiniDialog';
import type { MeasuredBox } from './stageRule';

/** The box the ResizeObserver fake reports for every dialog's content area. */
let dialogBox: MeasuredBox | undefined;

const nativeResizeObserver = globalThis.ResizeObserver;

/** Reports {@link dialogBox} for a dialog's content area, nothing for anything else. */
class DialogBoxObserver {
    readonly #callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.#callback = callback;
    }

    observe(element: Element): void {
        if (dialogBox && element.hasAttribute('data-heating-dialog-box')) {
            this.#callback([{ contentRect: dialogBox } as unknown as ResizeObserverEntry], this);
        }
    }

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    unobserve(): void {}

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    disconnect(): void {}
}

globalThis.ResizeObserver = DialogBoxObserver;

afterAll(() => {
    globalThis.ResizeObserver = nativeResizeObserver;
});

afterEach(() => {
    dialogBox = undefined;
});

const mountBody = testScopedMount();

/** The stand-in content: names its entry and the box it is given. */
function Probe({ entry }: { entry?: number }): ReactElement {
    const { width, height } = useContentBox();
    return (
        <span
            data-probe-entry={entry}
            data-probe-box={`${width}x${height}`}
        />
    );
}

/** The stand-in description: a content of its own size and type name. */
const PROBE: DialogDescription = {
    size: { width: 300, height: 400 },
    typeName: 'heating_probe_type',
    Content: Probe,
};

/** Closes the house type's own Mini-Dialog; it must stay untouched by the entry dialog's Escape. */
const closeHouseDialog = vi.fn();

afterEach(() => {
    closeHouseDialog.mockClear();
});

/**
 * A stand-in house type: one entry (number 2) that opens the entry dialog; `stacked` lists it in the
 * house type's own open Mini-Dialog instead of the widget.
 *
 * @param stacked - Whether the entry stands in the house type's Mini-Dialog.
 * @returns The house type's body.
 */
const houseType = (stacked = false): FC =>
    function HouseType() {
        const [entry, setEntry] = useState<number | undefined>(undefined);
        const [opener, setOpener] = useState<HTMLElement | null>(null);
        const content: ReactNode = (
            <>
                <button
                    type="button"
                    data-entry="2"
                    onClick={event => {
                        setOpener(event.currentTarget);
                        setEntry(2);
                    }}
                >
                    Bad
                </button>
                <EntryDialog
                    description={PROBE}
                    entry={entry}
                    opener={opener}
                    inset={2}
                    onClose={() => setEntry(undefined)}
                />
            </>
        );
        return stacked ? (
            <MiniDialog
                open
                onClose={closeHouseDialog}
                title="Raumübersicht"
                label="Haus"
                size={{ width: 920, height: 520 }}
                inset={12}
            >
                {content}
            </MiniDialog>
        ) : (
            content
        );
    };

/** The house type's scene: entry 2 named „Bad“ unless told otherwise. */
const scene = (data: Record<string, unknown> = { bezeichnung2: 'Bad' }): ReturnType<typeof withContentBox> =>
    withContentBox(collectionScene('heating-entry-dialog', data, undefined), { width: 300, height: 200 });

/** The open dialogs (portalled into the document body), lowest first. */
const dialogs = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')];

/** The entry's button, wherever it stands. */
const entryButton = (): HTMLElement => document.body.querySelector<HTMLElement>('[data-entry="2"]')!;

/** Taps the entry. */
const openEntry = (): void => {
    act(() => {
        entryButton().click();
    });
};

/** Presses Escape in a dialog. */
const escapeIn = (dialog: HTMLElement): void => {
    act(() => {
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    });
};

/** Lets a dialog's exit transition run out. */
const transitionOut = async (): Promise<void> => {
    await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 400));
    });
};

describe('EntryDialog: the content of one entry', () => {
    it('stays closed without an entry', () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(), scene());

        expect(dialogs()).toHaveLength(0);
    });

    it("shows the description's content for the entry, in the description's size, its box measured", () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(), scene());
        openEntry();

        const [dialog] = dialogs();
        const probe = dialog.querySelector<HTMLElement>('[data-probe-entry]')!;
        expect(probe.getAttribute('data-probe-entry')).toBe('2');
        expect(probe.getAttribute('data-probe-box')).toBe('276x344');
        expect(getComputedStyle(dialog).width).toBe('300px');
        expect(getComputedStyle(dialog.querySelector<HTMLElement>('[data-heating-dialog-box]')!).height).toBe('400px');
    });

    it("is titled with the content's translated type name and labelled with the entry's Bezeichnung", () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(), scene());
        openEntry();

        const [dialog] = dialogs();
        expect(dialog.querySelector('[data-heating-dialog-title]')!.textContent).toBe('heating_probe_type');
        expect(dialog.getAttribute('aria-label')).toBe('Bad');
    });

    it('falls back to „Heizzone n“ as the accessible name without a Bezeichnung, as card and list name it', () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(), scene({ bezeichnung1: 'Küche' }));
        openEntry();

        // The stub translates without its arguments: the key of „Heizzone n“, not the type name.
        expect(dialogs()[0].getAttribute('aria-label')).toBe('heating_heizzone');
    });

    it("keeps the opening widget's Inhaltsabstand at the sides and below", () => {
        dialogBox = { width: 268, height: 384 };
        mountBody(houseType(), scene());
        openEntry();

        const area = getComputedStyle(dialogs()[0].querySelector<HTMLElement>('[data-heating-dialog-box]')!);
        expect([area.paddingTop, area.paddingRight, area.paddingBottom, area.paddingLeft]).toEqual([
            '0px',
            '16px',
            '16px',
            '16px',
        ]);
    });

    it('closes on Escape and returns the focus to the entry', async () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(), scene());
        openEntry();
        expect(document.activeElement).not.toBe(entryButton());

        escapeIn(dialogs()[0]);
        await transitionOut();

        expect(dialogs()).toHaveLength(0);
        expect(document.activeElement).toBe(entryButton());
    });
});

describe("EntryDialog: over the house type's own Mini-Dialog", () => {
    it('lies over it: two dialogs, the entry dialog on top', () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(true), scene());
        openEntry();

        expect(dialogs()).toHaveLength(2);
        expect(dialogs()[0].getAttribute('aria-label')).toBe('Haus');
        expect(dialogs()[1].getAttribute('aria-label')).toBe('Bad');
    });

    it('closes alone on Escape and returns the focus to the entry in the dialog below', async () => {
        dialogBox = { width: 276, height: 344 };
        mountBody(houseType(true), scene());
        openEntry();

        escapeIn(dialogs()[1]);
        await transitionOut();

        expect(closeHouseDialog).not.toHaveBeenCalled();
        expect(dialogs()).toHaveLength(1);
        expect(dialogs()[0].getAttribute('aria-label')).toBe('Haus');
        expect(dialogs()[0].contains(entryButton())).toBe(true);
        expect(document.activeElement).toBe(entryButton());
    });
});
