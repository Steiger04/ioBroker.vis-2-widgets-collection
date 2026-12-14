/**
 * The Urlaub surface's date-time fields in the body scene: inside the Mini-Dialog they open the
 * picker's mobile form (ADR-0122 Nachtrag 2026-11-29), on the card with a fine pointer the desktop
 * popper; they name months and weekdays in the widget's language. Einfach plans the Urlaub in the
 * Mini-Dialog, where Voll draws.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/HolidaySurface.test
 * @remarks
 * Boost und Urlaub is mounted on the real CollectionProvider over a scene with its Content-Box: its
 * content once inside the real Mini-Dialog, its body once in its frame on the card. The pointer is a stubbed media
 * query: the responsive picker takes its desktop form under `(pointer: fine)`, its mobile form on a
 * touch device. The dialog's box comes from a ResizeObserver fake, since happy-dom lays nothing out.
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { collectionScene, testScopedMount, withContentBox } from '@/testing/collectionScene';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import MiniDialog from '@/widgets/families/shared/MiniDialog';
import BoostHolidayContent from './BoostHolidayContent';
import HeatingBoostHolidayCollection from './HeatingBoostHolidayCollection';

/** The box the ResizeObserver fake reports for the dialog's content area. */
const DIALOG_BOX = { width: 800, height: 400 };

/** The box the fake reports now: the dialog's, unless a test sets a smaller one. */
let dialogBox = DIALOG_BOX;

const nativeMatchMedia = window.matchMedia;

installDialogBoxObserver({ box: () => dialogBox });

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
    dialogBox = DIALOG_BOX;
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
    /** Einfach's box on the card. */
    const EINFACH_BOX = { width: 400, height: 200 };

    /** The tile's box on the card. */
    const TILE_BOX = { width: 160, height: 80 };

    const cardScene = (box: { width: number; height: number }): ReturnType<typeof withContentBox> =>
        withContentBox(collectionScene('heating-boost-holiday', DATA, false, 'hz.z.holiday'), box);

    const planButton = (root: ParentNode): HTMLElement | null =>
        root.querySelector<HTMLElement>('[data-heating-row="holiday"] [data-heating-row-button="plan"]');

    it('returns the focus to „Plan“ when the dialog closes', async () => {
        const { container } = mountBody(HeatingBoostHolidayCollection, cardScene(EINFACH_BOX));
        act(() => {
            planButton(container)!.click();
        });
        expect(document.activeElement).not.toBe(planButton(container));

        act(() => {
            document.body
                .querySelector<HTMLElement>('[role="dialog"] button[aria-label="widget_family_dialog_close"]')!
                .click();
        });
        await act(async () => {
            await new Promise(resolve => setTimeout(resolve, 400));
        });

        expect(document.body.querySelector('[role="dialog"]')).toBeNull();
        expect(document.activeElement).toBe(planButton(container));
    });

    it('opens the widget’s one dialog: shrunk to the tile, the tile shows it open', () => {
        const handle = mountBody(HeatingBoostHolidayCollection, cardScene(EINFACH_BOX));
        act(() => {
            planButton(handle.container)!.click();
        });

        handle.rerender(cardScene(TILE_BOX));

        expect(document.body.querySelectorAll('[role="dialog"]')).toHaveLength(1);
        expect(
            handle.container
                .querySelector('[data-widget-family-tile] button[aria-haspopup="dialog"]')
                ?.getAttribute('aria-expanded'),
        ).toBe('true');
    });

    it('offers no „Plan“ in a dialog that draws Einfach: no dialog inside the dialog', () => {
        dialogBox = EINFACH_BOX;
        const { container } = mountBody(HeatingBoostHolidayCollection, cardScene(TILE_BOX));
        act(() => {
            container.querySelector<HTMLElement>('[data-widget-family-tile] button[aria-haspopup="dialog"]')!.click();
        });

        const dialog = document.body.querySelector<HTMLElement>('[role="dialog"]')!;
        expect(dialog.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'einfach',
        );
        expect(dialog.querySelector('[data-heating-row="holiday"]')).not.toBeNull();
        expect(planButton(dialog)).toBeNull();
    });

    it('opens Voll with the Urlaub surface in the Mini-Dialog from the row’s „Plan“', () => {
        const { container } = mountBody(HeatingBoostHolidayCollection, cardScene(EINFACH_BOX));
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
