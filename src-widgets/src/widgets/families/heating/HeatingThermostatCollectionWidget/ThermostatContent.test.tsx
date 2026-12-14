/**
 * The Raumthermostat-Inhalt in the entry dialog of a house type (ADR-0122 Nr. 10, Nachtrag K1 and
 * 2026-11-28).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/ThermostatContent.test
 * @remarks
 * A stand-in house type draws its own Collection frame and opens the content of its entry 3 through
 * the entry dialog by the content's dialog description — knowing nothing of its sizes. Pinned: the
 * content reads the numbered binding (Kartenkopf and set-point of the entry) and the house type's
 * widget values unnumbered, draws nothing of the Collection frame, keeps the house type's
 * Inhaltsabstand, and inside the dialog takes the dialog's stage — never the tile, never a dialog of
 * its own, so over the house type's own Mini-Dialog no third level arises. The dialogs' boxes are
 * fed by a ResizeObserver fake, since happy-dom lays nothing out. The content inside the widget's
 * frame is pinned by the render tests of the widget body.
 */
import { createTheme, ThemeProvider } from '@mui/material';
import { afterEach, describe, expect, it } from 'vitest';

import { act, useContext, useState, type FC, type ReactNode } from 'react';

import { collectionScene, testScopedMount, withContentBox } from '@/testing/collectionScene';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import CollectionBase from '@/components/CollectionBase';
import { CollectionContext } from '@/components/CollectionProvider';
import { ContentBoxContext } from '@/hooks/useContentBox';
import useData from '@/hooks/useData';
import EntryDialog from '@/widgets/families/heating/shared/EntryDialog';
import MiniDialog from '@/widgets/families/shared/MiniDialog';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import ThermostatContent, { thermostatDialog } from './ThermostatContent';
import { THERMOSTAT_START } from './thermostatStages';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The box the ResizeObserver fake reports for every dialog's content area. */
let dialogBox: MeasuredBox | undefined;

installDialogBoxObserver({ box: () => dialogBox });

afterEach(() => {
    dialogBox = undefined;
});

const mountBody = testScopedMount();

/**
 * The house type's data: its frame lines, its widget values and the numbered binding of entry 3.
 * `ansicht: einfach` caps the house type in the widget, never the dialog (ADR-0122 Nr. 7).
 */
const HOUSE_DATA = {
    header: 'Hausübersicht',
    footer: 'Alle Räume',
    komfort: 22.5,
    absenk: 16,
    ansicht: 'einfach',
    inhaltsabstand: 2,
    bezeichnung3: 'Bad',
    soll3: 'hz.e3.setpoint',
    soll3Object: { _id: 'hz.e3.setpoint', type: 'number', unit: '°C', write: true, minValue: 5, maxValue: 30 },
};

/**
 * A stand-in house type: its own frame and entry 3, which opens the entry dialog; `stacked` lists
 * the entry in the house type's own open Mini-Dialog instead.
 *
 * @param stacked - Whether the entry stands in the house type's Mini-Dialog.
 * @returns The house type's body.
 */
const houseType = (stacked = false): FC =>
    function HouseType() {
        const { data } = useData('');
        const { widget } = useContext(CollectionContext);
        const [entry, setEntry] = useState<number | undefined>(undefined);
        const [opener, setOpener] = useState<HTMLElement | null>(null);
        const list: ReactNode = (
            <>
                <button
                    type="button"
                    data-entry="3"
                    onClick={event => {
                        setOpener(event.currentTarget);
                        setEntry(3);
                    }}
                >
                    Bad
                </button>
                <EntryDialog
                    description={thermostatDialog}
                    entry={entry}
                    opener={opener}
                    inset={(widget.data as WidgetData).inhaltsabstand}
                    onClose={() => setEntry(undefined)}
                />
            </>
        );
        return (
            <CollectionBase
                data={data}
                cornerIcon={false}
            >
                {stacked ? (
                    <MiniDialog
                        open
                        onClose={() => {}}
                        title="Raumübersicht"
                        label="Haus"
                        size={{ width: 920, height: 520 }}
                        inset={12}
                    >
                        {list}
                    </MiniDialog>
                ) : (
                    list
                )}
            </CollectionBase>
        );
    };

/** The house type's scene: its frame measured, entry 3 reporting 19.5 °C. */
const scene = (): ReturnType<typeof withContentBox> =>
    withContentBox(collectionScene('heating-house-stand-in', HOUSE_DATA, 19.5, 'hz.e3.setpoint'), {
        width: 300,
        height: 200,
    });

/** The open dialogs (portalled into the document body), lowest first. */
const dialogs = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('[role="dialog"]')];

/** Mounts the house type and taps its entry 3; returns the entry dialog (the upper one). */
const openEntry = (stacked = false): { container: HTMLElement; dialog: HTMLElement } => {
    const { container } = mountBody(houseType(stacked), scene());
    act(() => {
        document.body.querySelector<HTMLElement>('[data-entry="3"]')!.click();
    });
    return { container, dialog: dialogs().at(-1)! };
};

/** The stage drawn in a dialog. */
const stageIn = (dialog: HTMLElement): string | null | undefined =>
    dialog.querySelector('[data-widget-family-stage]')?.getAttribute('data-widget-family-stage');

describe('ThermostatContent: entry 3 in the entry dialog of a house type', () => {
    it("shows the entry's Kartenkopf and set-point in the dialog's Voll stage", () => {
        dialogBox = { width: 388, height: 684 };
        const { dialog } = openEntry();

        expect(stageIn(dialog)).toBe('voll');
        expect(dialog.querySelector('[data-heating-head-name]')?.textContent).toBe('Bad');
        expect(dialog.querySelector('[data-heating-setpoint]')?.textContent).toBe('19.5 °C');
    });

    it('opens in its dialog size, titled with its type name, labelled with the Bezeichnung', () => {
        dialogBox = { width: 388, height: 684 };
        const { dialog } = openEntry();

        expect(getComputedStyle(dialog).width).toBe(`${THERMOSTAT_START.dialogSize.width}px`);
        expect(getComputedStyle(dialog.querySelector<HTMLElement>('[data-widget-family-dialog-box]')!).height).toBe(
            `${THERMOSTAT_START.dialogSize.height}px`,
        );
        expect(dialog.querySelector('[data-widget-family-dialog-title]')?.textContent).toBe(
            'heating_thermostat_collection_widget',
        );
        expect(dialog.getAttribute('aria-label')).toBe('Bad');
    });

    it("keeps the house type's Inhaltsabstand at the sides and below", () => {
        dialogBox = { width: 388, height: 684 };
        const { dialog } = openEntry();
        const area = getComputedStyle(dialog.querySelector<HTMLElement>('[data-widget-family-dialog-box]')!);

        expect([area.paddingRight, area.paddingBottom, area.paddingLeft]).toEqual(['16px', '16px', '16px']);
    });

    it("reads the house type's widget values: Komfort and Absenk in the pills, no `ansicht` cap", () => {
        dialogBox = { width: 388, height: 684 };
        const { dialog } = openEntry();

        expect(stageIn(dialog)).toBe('voll');
        expect(
            [...dialog.querySelectorAll('[data-widget-family-pill-detail]')].map(element => element.textContent),
        ).toEqual(['16.0 °C', '22.5 °C']);
    });

    it('draws nothing of the Collection frame: no frame lines, no frame card', () => {
        dialogBox = { width: 388, height: 684 };
        const { container, dialog } = openEntry();

        // The house type's own frame stands in the widget.
        expect(container.querySelector('.BASE-HEADER')?.textContent).toBe('Hausübersicht');
        expect(dialog.querySelector('.BASE-PAPER-0, .BASE-HEADER, .BASE-PAPER-1')).toBeNull();
        expect(dialog.textContent).not.toContain('Hausübersicht');
        expect(dialog.textContent).not.toContain('Alle Räume');
    });

    it('never draws its tile or a dialog of its own: a Mini-sized dialog box gives Einfach', () => {
        dialogBox = { width: 156, height: 66 };
        const { dialog } = openEntry();

        expect(dialogs()).toHaveLength(1);
        expect(stageIn(dialog)).toBe('einfach');
        expect(dialog.querySelector('[data-widget-family-tile]')).toBeNull();
        expect(dialog.querySelector('[data-heating-setpoint]')?.textContent).toBe('19.5 °C');
    });
});

describe('ThermostatContent: an entry without a Bezeichnung', () => {
    it('names it „Heizzone n“ in its Kartenkopf, as its card and the dialog label do', () => {
        dialogBox = { width: 388, height: 684 };
        mountBody(
            houseType(),
            withContentBox(
                collectionScene('heating-house-stand-in', { ...HOUSE_DATA, bezeichnung3: '' }, 19.5, 'hz.e3.setpoint'),
                { width: 300, height: 200 },
            ),
        );
        act(() => {
            document.body.querySelector<HTMLElement>('[data-entry="3"]')!.click();
        });
        const dialog = dialogs().at(-1)!;

        expect(dialog.getAttribute('aria-label')).toBe('heating_heizzone');
        expect(dialog.querySelector('[data-heating-head-name]')?.textContent).toBe('heating_heizzone');
    });
});

describe("ThermostatContent: the entry dialog over the house type's own Mini-Dialog", () => {
    it('lies over it at the second level and opens no third: a Mini-sized box gives Einfach, no tile', () => {
        dialogBox = { width: 156, height: 66 };
        const { dialog } = openEntry(true);

        expect(dialogs()).toHaveLength(2);
        expect(dialog.getAttribute('aria-label')).toBe('Bad');
        expect(stageIn(dialog)).toBe('einfach');
        expect(dialog.querySelector('[data-widget-family-tile]')).toBeNull();
    });
});

describe('ThermostatContent: a theme of its own (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“)', () => {
    /** A theme with a larger spacing unit and a larger h3 than the standard theme. */
    const theme = createTheme({ spacing: 10, typography: { h3: { fontSize: '3.5rem' } } });
    const box = { width: 741, height: 160 };

    /** The Raumthermostat alone in that theme, its Content-Box published. */
    const Themed: FC = function Themed() {
        return (
            <ThemeProvider theme={theme}>
                <ContentBoxContext.Provider value={box}>
                    <ThermostatContent />
                </ContentBoxContext.Provider>
            </ThemeProvider>
        );
    };
    /** The Raumthermostat alone in the standard theme, the same Content-Box published. */
    const Standard: FC = function Standard() {
        return (
            <ContentBoxContext.Provider value={box}>
                <ThermostatContent />
            </ContentBoxContext.Provider>
        );
    };
    const data = {
        inhaltsabstand: 0,
        soll: 'hz.setpoint',
        sollObject: { _id: 'hz.setpoint', type: 'number', unit: '°C', write: true, minValue: 5, maxValue: 30 },
    };
    /** The width of ± as drawn: 52 px at the design, so the Maßstab is a 52nd of it. */
    const stepIn = (container: HTMLElement): number =>
        parseFloat(getComputedStyle(container.querySelector<HTMLElement>('[data-heating-step="up"]')!).width);

    it("draws Quer by the plan of the theme's measures: its set-point row fits the box", () => {
        const { container } = mountBody(Themed, collectionScene('heating-thermostat-themed', data, 21, 'hz.setpoint'));
        const setpoint = container.querySelector<HTMLElement>(
            '[data-heating-slot="setpoint"] [data-heating-setpoint]',
        )!;
        const font = parseFloat(getComputedStyle(setpoint).fontSize);
        const step = stepIn(container);

        expect(container.querySelector('[data-heating-arrangement]')?.getAttribute('data-heating-arrangement')).toBe(
            'quer',
        );
        // The Maßstab as ± draw it (52 px at the design); the set-point in the theme's h3 at it.
        const scale = step / 52;
        expect(font).toBeCloseTo(56 * scale, 3);
        // „21,0 °C“ measured 161 px wide at 48 px of font; ± with their gap of 1.5 units of 10 px.
        expect(font * (161 / 48) + 2 * step + 2 * 15 * scale).toBeLessThanOrEqual(box.width);
    });

    it('draws Quer at a smaller Maßstab than the standard theme: its larger h3 and spacing unit need more room', () => {
        const themed = mountBody(Themed, collectionScene('heating-thermostat-themed', data, 21, 'hz.setpoint'));
        const themedStep = stepIn(themed.container);
        const standard = mountBody(Standard, collectionScene('heating-thermostat-standard', data, 21, 'hz.setpoint'));

        expect(themedStep).toBeLessThan(stepIn(standard.container));
    });
});
