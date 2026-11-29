/**
 * The Urlaub surface's date-time fields in the body scene: inside the Mini-Dialog they open the
 * picker's mobile form (ADR-0122 Nachtrag 2026-11-29), on the card with a fine pointer the desktop
 * popper; they name months and weekdays in the widget's language. Einfach plans the Urlaub in the
 * Mini-Dialog, where Voll draws.
 *
 * @module HeatingBoostHolidayCollectionWidget/HolidaySurface.test
 * @remarks
 * Boost und Urlaub is mounted on the real CollectionProvider over a scene with its Content-Box: its
 * content once inside the real Mini-Dialog, its body once in its frame on the card. The pointer is a stubbed media
 * query: the responsive picker takes its desktop form under `(pointer: fine)`, its mobile form on a
 * touch device. The dialog's box comes from a ResizeObserver fake, since happy-dom lays nothing out.
 */
import { act } from 'react';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { collectionScene, testScopedMount, withContentBox } from '../lib/testing/collectionScene';
import MiniDialog from '../lib/heating/MiniDialog';
import BoostHolidayContent from './BoostHolidayContent';
import HeatingBoostHolidayCollection from './HeatingBoostHolidayCollection';

/** The box the ResizeObserver fake reports for the dialog's content area. */
const DIALOG_BOX = { width: 800, height: 400 };

const nativeResizeObserver = globalThis.ResizeObserver;
const nativeMatchMedia = window.matchMedia;

/** Reports {@link DIALOG_BOX} for the dialog's content area, nothing for anything else. */
class DialogBoxObserver {
    readonly #callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.#callback = callback;
    }

    observe(element: Element): void {
        if (element.hasAttribute('data-heating-dialog-box')) {
            this.#callback([{ contentRect: DIALOG_BOX } as unknown as ResizeObserverEntry], this);
        }
    }

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    unobserve(): void {}

    // eslint-disable-next-line class-methods-use-this -- nothing to stop
    disconnect(): void {}
}

globalThis.ResizeObserver = DialogBoxObserver;

/** A pointer that is fine (mouse): every media query asking for it matches. */
beforeEach(() => {
    window.matchMedia = vi.fn((query: string) => ({
        matches: query.includes('pointer: fine'),
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
    }));
});

afterEach(() => {
    window.matchMedia = nativeMatchMedia;
});

afterAll(() => {
    globalThis.ResizeObserver = nativeResizeObserver;
});

const mountBody = testScopedMount();

/** A zone whose Urlaub may be planned: picked objects beside the ids, no Urlaub running. */
const DATA = {
    soll: 'hz.z.setpoint',
    sollObject: { _id: 'hz.z.setpoint', type: 'number', unit: '°C', write: true, minValue: 5, maxValue: 30 },
    urlaub: 'hz.z.holiday',
    urlaubObject: { _id: 'hz.z.holiday', type: 'boolean', write: true },
    urlaubZuordnung: { an: [true], aus: [false] },
    urlaubEnde: 'hz.z.holiday.end',
    urlaubEndeObject: { _id: 'hz.z.holiday.end', type: 'number', write: true },
    urlaubEndeZuordnung: { zeitformat: 'timestamp' },
    inhaltsabstand: 0,
};

/** The scene: the zone's Urlaub reported off. */
const scene = (): ReturnType<typeof withContentBox> =>
    withContentBox(collectionScene('heating-boost-holiday', DATA, false, 'hz.z.holiday'), DIALOG_BOX);

/** Boost und Urlaub inside the real Mini-Dialog. */
function InMiniDialog(): React.JSX.Element {
    return (
        <MiniDialog
            open
            onClose={() => {}}
            title="Boost und Urlaub"
            label="Bad"
            size={DIALOG_BOX}
            inset={12}
        >
            <BoostHolidayContent />
        </MiniDialog>
    );
}

/** Opens the BIS field's picker; returns what opened. */
const openEnd = (): { modal: boolean; toolbar: boolean } => {
    const field = document.body.querySelector<HTMLElement>('[data-heating-holiday-field="end"]');
    expect(field).not.toBeNull();
    const opener = field!.querySelector<HTMLElement>('button[aria-label]');
    expect(opener).not.toBeNull();
    act(() => {
        opener!.click();
    });
    return {
        // The mobile form is a modal dialog of its own; the desktop form a popper.
        modal:
            document.body.querySelector('.MuiPickersModalDialog-root, .MuiDialog-root .MuiPickersLayout-root') !== null,
        toolbar: document.body.querySelector('.MuiPickersToolbar-root') !== null,
    };
};

describe('HolidaySurface: the date-time field', () => {
    it('opens the mobile form inside the Mini-Dialog, also with a fine pointer', () => {
        mountBody(InMiniDialog, scene());

        expect(openEnd()).toEqual({ modal: true, toolbar: true });
    });

    it('opens the desktop popper on the card with a fine pointer', () => {
        mountBody(HeatingBoostHolidayCollection, scene());

        expect(openEnd()).toEqual({ modal: false, toolbar: false });
    });
});

describe('HolidaySurface: Einfach plans the Urlaub in the Mini-Dialog', () => {
    it('opens Voll with the Urlaub surface in the Mini-Dialog from the row’s „Plan“', () => {
        const { container } = mountBody(
            HeatingBoostHolidayCollection,
            withContentBox(collectionScene('heating-boost-holiday', DATA, false, 'hz.z.holiday'), {
                width: 400,
                height: 200,
            }),
        );
        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'einfach',
        );

        act(() => {
            container
                .querySelector<HTMLElement>('[data-heating-row="holiday"] [data-heating-row-button="plan"]')!
                .click();
        });

        const dialog = document.body.querySelector('[role="dialog"]');
        expect(dialog?.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'nebeneinander',
        );
        expect(dialog?.querySelector('[data-heating-holiday-switch]')).not.toBeNull();
    });
});

/** The open picker's weekday names (from the first column on) and its toolbar title. */
const pickerTexts = (): { weekdays: string[]; toolbar: string } => ({
    weekdays: [...document.body.querySelectorAll('.MuiDayCalendar-weekDayLabel')].map(
        node => node.getAttribute('aria-label') ?? '',
    ),
    toolbar: document.body.querySelector('.MuiPickersToolbar-root > :first-child')?.textContent ?? '',
});

describe('HolidaySurface: the date-time field speaks the widget’s language', () => {
    it('names the weekdays from Monday on and its toolbar in German with the vis-2 language de', () => {
        mountBody(InMiniDialog, scene(), { lang: 'de' });
        openEnd();

        const { weekdays, toolbar } = pickerTexts();
        expect(weekdays.slice(0, 2)).toEqual(['Montag', 'Dienstag']);
        expect(toolbar).toBe('Datum & Uhrzeit auswählen');
    });

    it('falls back to English for a language without its own locale', () => {
        mountBody(InMiniDialog, scene(), { lang: 'xx' });
        openEnd();

        const { weekdays, toolbar } = pickerTexts();
        expect(weekdays.slice(0, 2)).toEqual(['Sunday', 'Monday']);
        expect(toolbar).toBe('Select date & time');
    });
});
