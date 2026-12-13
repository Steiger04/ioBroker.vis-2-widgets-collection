/**
 * The Kontrast-Orakel at the drawing: every part a widget draws, read from the drawing and measured on what it lies on
 * — the card as it paints and the band, disc or tint beneath it — for Kalender, Wecker and Zeitraum (spec „Theme und
 * Farbe“, „Monatsblatt“, „Wecker“, „Zeitraum: Fläche und Stellfläche“, „Prüfpunkte“; ADR-0124, ADR-0126, ADR-0143
 * Nr. 4).
 *
 * @module lib/testing/drawnContrast
 * @remarks
 * - **Texts** 4.5:1, on a glass card at its worst 3:1 (ADR-0126 addendum 2026-12-01); **the Stellmeldung** 4.5:1 there
 *   too (spec „Prüfpunkte“: the error colour holds 4.5:1 on Klarglas).
 * - **Graphics** 3:1 on every card, glass among them: symbols (±, arrows, ×), a frame in the Bedienakzent, the chosen
 *   disc, the Heute-Ring, the Terminmarke, the elapsed part and the Jetzt-Marke of the bar, the thumb of a switch.
 * - **A Wecker under its Weckhimmel** is measured on that sky down to its lowest text, and on the land beneath.
 * - **Foreign and locked days**, and whatever is inactive: 3:1 (spec „Monatsblatt“).
 * - **Not measured:** the Neutralstufe's lines (the frames of pills, fields and heads and the track of a switch that is
 *   off: decorative, their part is named by its text or its thumb, ADR-0124 Nachtrag 2026-11-27), a tint of the
 *   Bedienakzent against the card (what lies on it is measured on it), and without a Collection-Theme the Werttext,
 *   vis-2's own colour (spec „Ohne Collection-Theme“).
 *
 * The Stellfläche lies on the Mini-Dialog's paper, read from the drawing ({@link module:lib/testing/contrastGrounds}).
 * Each type has its own test file: the DOM collects the styles of every theme a file shows, so the files stay small.
 */
import { Theme as HostTheme } from '@iobroker/gui-components';

import type { Theme } from '@mui/material/styles';

import { channelsOf } from '../helper/colorDerivation';
import { resolveCollectionTheme } from '../theme/resolveCollectionTheme';
import type { UserTheme } from '../theme/themeTypes';
import { neutralColors } from '../widgetFamily/neutralColors';
import { wakeTheme } from '../../DateTimeAlarmCollectionWidget/wakeScene';
import { cardsOf, dialogPaperOf, groundsUnder, showOnCanvas, type Ground } from './contrastGrounds';
import { contrastOrThrow } from './contrastOracle';

/** Where the Stellmeldung stands in a place that shows it in the error colour. */
const STELLMELDUNG =
    '[data-datetime-alarm-next="error"], [data-datetime-alarm-days="error"], [data-calendar-meldung="error"]';

/**
 * The grounds of a Wecker under its Weckhimmel: the sky from the top down to the lowest text, and the land the keys
 * stand on; none without one. Every part is measured on each, wherever its arrangement puts it.
 *
 * @param card - The card.
 * @returns The grounds.
 */
function skyGroundsOf(card: Element): Ground[] | undefined {
    const sky = card.querySelector<HTMLElement>('[data-datetime-wake-sky]');
    if (!sky) {
        return undefined;
    }
    const [top, mid] = sky.style.background.match(/#[\da-f]{6}|rgb\([^)]*\)/gi) ?? [];
    const land = (sky.lastElementChild as HTMLElement | null)?.style.background;
    if (!top || !mid || !land) {
        throw new Error(`the Weckhimmel is not drawn: ${sky.style.background}`);
    }
    return [top, mid, land].map(surface => ({ surface, minimum: 4.5 }));
}

/** What paints no colour of its own. */
const NONE = /^(currentcolor|transparent|none|inherit|rgba\(0, 0, 0, 0\))$/i;

/** A test may take this long: it mounts a type in several states under one theme. */
export const ORACLE_TIMEOUT = 60_000;

/** A colour by its channels and alpha, for comparing whatever way it is written. */
const keyOf = (color: string): string | undefined => {
    const channels = channelsOf(color);
    return (
        channels &&
        `${Math.round(channels.r)},${Math.round(channels.g)},${Math.round(channels.b)},${Math.round(channels.alpha * 100)}`
    );
};

/** What the oracle reads of an element's computed style. */
interface Look {
    readonly hidden: boolean;
    readonly color: string;
    /** Its background, `currentColor` resolved; none where it paints none. */
    readonly background?: string;
    /** Its frame, where it has one. */
    readonly border?: string;
}

/** What a measurement is told beyond the drawing. */
interface Reading {
    /** The Werttext not measured (vis-2's own colour without a Collection-Theme). */
    readonly werttext?: string;
    /** The Neutralstufe's lines, not measured. */
    readonly lines: ReadonlySet<string | undefined>;
    /** Where the Stellmeldung stands beyond the places that mark its tone. */
    readonly stellmeldung?: string;
}

/**
 * Every part drawn below `root` that falls short of what it lies on.
 *
 * @param root - Where the parts are.
 * @param stop - The card or the dialog paper: what lies beneath is the grounds.
 * @param grounds - The grounds.
 * @param reading - What the oracle is told.
 * @returns A line per part and colour that falls short.
 */
function shortfallsOf(root: Element, stop: Element, grounds: readonly Ground[], reading: Reading): string[] {
    const looks = new Map<Element, Look>();
    const lookOf = (element: Element): Look => {
        let look = looks.get(element);
        if (!look) {
            const style = getComputedStyle(element);
            const background = /^currentcolor$/i.test(style.backgroundColor) ? style.color : style.backgroundColor;
            const border = /^currentcolor$/i.test(style.borderTopColor) ? style.color : style.borderTopColor;
            const framed = parseFloat(style.borderTopWidth) > 0 && !/^(none|hidden)$/.test(style.borderTopStyle);
            look = {
                hidden:
                    style.display === 'none' ||
                    style.visibility === 'hidden' ||
                    style.opacity === '0' ||
                    /^rect\(0/.test(style.clip ?? '') ||
                    (element !== root && element.parentElement !== null && lookOf(element.parentElement).hidden),
                color: style.color,
                background: background && !NONE.test(background) ? background : undefined,
                border: framed && border && !NONE.test(border) ? border : undefined,
            };
            looks.set(element, look);
        }
        return look;
    };
    /**
     * The grounds beneath `element`: the backgrounds from `from` up; in a day of the sheet its band and disc, under the
     * elapsed part of the bar the Zeitraum's tint.
     */
    const beneath = (element: Element, from: Element | null): Ground[] => {
        const layers: string[] = [];
        for (let at = from; at && at !== stop; at = at.parentElement) {
            const { background } = lookOf(at);
            if (background) {
                layers.unshift(background);
            }
        }
        const cell = element.closest('[role="gridcell"]');
        const mark = element.getAttribute('data-mark');
        if (cell && mark !== 'band') {
            // The band lies beneath everything of a day, the disc beneath its number and mark; the ring lies around it.
            for (const name of mark === 'disc' || mark === 'ring' ? ['band'] : ['band', 'disc']) {
                const layer = cell.querySelector(`[data-mark="${name}"]:not([data-tone="none"])`);
                const background = layer && !lookOf(layer).hidden ? lookOf(layer).background : undefined;
                if (background) {
                    layers.push(background);
                }
            }
        }
        // The elapsed part of the Zeitraum's bar lies on the Zeitraum's tint.
        const segment = element.matches('[data-period-elapsed]')
            ? element.parentElement?.querySelector('[data-period-segment]')
            : undefined;
        const tint = segment ? lookOf(segment).background : undefined;
        if (tint) {
            layers.push(tint);
        }
        return layers.reduce(groundsUnder, [...grounds]);
    };
    const short: string[] = [];
    const measure = (element: Element, part: string, color: string | undefined, under: readonly Ground[]): void => {
        if (!color || NONE.test(color)) {
            return;
        }
        const failed = under.find(({ surface, minimum }) => contrastOrThrow(color, surface) < minimum);
        if (failed) {
            const name = [...element.attributes]
                .filter(({ name: key }) => key.startsWith('data-') || key === 'role')
                .map(({ name: key, value }) => (value ? `${key}=${value}` : key))
                .join(' ');
            const ratio = contrastOrThrow(color, failed.surface).toFixed(2);
            short.push(
                `${part} <${element.tagName.toLowerCase()} ${name}>: ${color} on ${failed.surface} ${ratio} < ${failed.minimum}`,
            );
        }
    };
    const at =
        (minimum: number) =>
        (ground: Ground): Ground => ({ ...ground, minimum });
    const stellmeldung = [STELLMELDUNG, reading.stellmeldung].filter(Boolean).join(', ');

    // Top down, past whatever is hidden with all it holds (the measuring rigs of the text widths among it).
    const shown: Element[] = [];
    const walk = (element: Element): void => {
        if (lookOf(element).hidden) {
            return;
        }
        shown.push(element);
        for (const child of element.children) {
            walk(child);
        }
    };
    walk(root);
    for (const element of shown) {
        const look = lookOf(element);
        const text = [...element.childNodes].some(node => node.nodeType === 3 && node.textContent?.trim());
        if (text && keyOf(look.color) !== reading.werttext) {
            const under = beneath(element, element);
            const inactive = element.closest('[aria-disabled="true"], [data-outside="true"]') !== null;
            const minimum = element.closest(stellmeldung) ? 4.5 : inactive ? 3 : undefined;
            measure(element, 'Text', look.color, minimum ? under.map(at(minimum)) : under);
        }
        if (element.tagName.toLowerCase() === 'svg' && !element.parentElement?.closest('svg')) {
            measure(element, 'Symbol', look.color, beneath(element, element.parentElement).map(at(3)));
        }
        // The Jetzt-Marke has two tones: the better of its core and its edge stands out from whatever lies beneath.
        if (element.matches('[data-period-mark]')) {
            const tones = [look.background, look.border].filter((tone): tone is string => !!tone);
            for (const ground of beneath(element, element.parentElement).map(at(3))) {
                const best = Math.max(0, ...tones.map(tone => contrastOrThrow(tone, ground.surface)));
                if (best < ground.minimum) {
                    short.push(`Jetzt-Marke: ${tones.join('/')} on ${ground.surface} ${best.toFixed(2)} < 3`);
                }
            }
            continue;
        }
        if (look.border && !reading.lines.has(keyOf(look.border))) {
            measure(element, 'Kontur', look.border, beneath(element, element.parentElement).map(at(3)));
        }
        const filled =
            element.matches('[data-mark="termin"], [data-mark="disc"][data-tone="chosen"]') ||
            element.matches('[data-period-elapsed], .MuiSwitch-thumb, [role="switch"] > * > *');
        if (filled) {
            measure(element, 'Fläche', look.background, beneath(element, element.parentElement).map(at(3)));
        }
    }
    return short;
}

/** The oracle under one theme: what it measures on the card and in the dialog, and what fell short. */
export interface DrawnContrast {
    /** The resolved theme. */
    readonly theme: Theme;
    /** Measures a mounted widget on its card; returns its container. */
    readonly onTheCard: (
        scene: string,
        mounted: Promise<{ container: HTMLElement }>,
        stellmeldung?: string,
    ) => Promise<HTMLElement>;
    /** Measures the open dialog on its paper. */
    readonly inTheDialog: (scene: string) => void;
    /** Every part that fell short, a line each. */
    readonly short: () => string[];
}

/**
 * Puts a theme on the canvas, as the Theme Studio does, and sets up the oracle under it.
 *
 * @param user - The Collection-Theme; none for vis-2's light theme alone.
 * @returns The oracle.
 */
export function drawnContrastIn(user: UserTheme | null): DrawnContrast {
    showOnCanvas(user);
    const theme = resolveCollectionTheme(HostTheme('light'), undefined, user ?? {});
    const { opaque, glass } = cardsOf(theme);
    const onCard: Ground[] = [
        ...opaque.map(surface => ({ surface, minimum: 4.5 })),
        ...glass.map(surface => ({ surface, minimum: 3 })),
    ];
    const linesOf = (of: Theme): Reading['lines'] => {
        const quiet = neutralColors(of);
        return new Set([quiet.line, quiet.hairline].map(keyOf));
    };
    const wakeLines = linesOf(wakeTheme(theme));
    const reading: Reading = {
        werttext: user ? undefined : keyOf(theme.palette.text.primary),
        lines: linesOf(theme),
    };
    const short: string[] = [];
    return {
        theme,
        onTheCard: async (scene, mounted, stellmeldung) => {
            const { container } = await mounted;
            const card = container.querySelector('.MuiPaper-root') ?? container;
            const onSky = skyGroundsOf(card);
            const own = onSky ? { ...reading, lines: wakeLines, werttext: undefined } : reading;
            short.push(
                ...shortfallsOf(container, card, onSky ?? onCard, { ...own, stellmeldung }).map(
                    line => `${scene}: ${line}`,
                ),
            );
            return container;
        },
        inTheDialog: scene => {
            // The dialog opened last.
            const paper = [...document.querySelectorAll('[role="dialog"]')].at(-1);
            if (!paper) {
                throw new Error(`${scene}: no dialog is open`);
            }
            const grounds = [{ surface: dialogPaperOf(paper), minimum: 4.5 }];
            short.push(...shortfallsOf(paper, paper, grounds, reading).map(line => `${scene}: ${line}`));
        },
        short: () => [...new Set(short)],
    };
}
