/**
 * The Kontrast-Orakel of the Tagesring, the Zeitpunkte and the Weltzeit: every part they draw, read from the drawing
 * and measured with the Kontrastprüfung on every card it may lie on — in vis-2 without a Collection-Theme and under
 * every Vorlage, Glas among them (spec „Theme und Farbe“, „Glas und Himmel“; ADR-0124, ADR-0126).
 *
 * @module lib/datetime/familyContrast.test
 * @remarks
 * Zeiger, Striche, Bögen, Fortschritt and the Jetzt-Marke are graphics: 3:1. Ziffern and texts: 4.5:1, on a glass card
 * at its worst 3:1 (ADR-0126 addendum 2026-12-01). The Warnkapsel: its text 4.5:1 on its tint. A card is measured as it
 * paints: each stop of a Theme-Verlauf, in dark mode also under MUI's strongest elevation overlay, under Glas the inner
 * tint over the glass drawn over black and over white (darkened under dark glass). Without a Collection-Theme the
 * Werttext is vis-2's own colour: its texts stay at about 4:1 and are not measured (spec „Ohne Collection-Theme“).
 */
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Theme } from '@mui/material/styles';

import { Theme as HostTheme } from '@iobroker/gui-components';

import { channelsOf } from '../helper/colorDerivation';
import { readGradient } from '../helper/gradientReading';
import { APPOINTMENTS_ID, icalTable } from '../testing/calendarSource';
import { contrastOrThrow } from '../testing/contrastOracle';
import { mountDayRing } from '../testing/dayRingScene';
import { PRUEFMOMENT, setDeviceClock } from '../testing/deviceClock';
import { mountPoints } from '../testing/pointsScene';
import { reportedState } from '../testing/reportedState';
import { reportedStates } from '../testing/reportedStates';
import { mountWorldClock } from '../testing/worldClockScene';
import { createChromeTheme } from '../theme/chromeTheme';
import { GLASS_BACKDROPS, glassMix, solidMix } from '../theme/contrast';
import { setDraftTheme } from '../theme/draftThemeStore';
import { THEME_PRESETS } from '../theme/presets';
import { resolveCollectionTheme } from '../theme/resolveCollectionTheme';
import { surfacePaintOf } from '../theme/surfaceGradient';
import { GLASS_INNER_TINT, surfaceMaterialOf } from '../theme/surfaceMaterial';
import type { UserTheme } from '../theme/themeTypes';
import { MIN_GRAPHIC_CONTRAST } from '../widgetFamily/colorStepping';
import { neutralColors } from '../widgetFamily/neutralColors';
import { tintedSurface } from '../widgetFamily/tintedSurface';
import { werttextOn } from '../widgetFamily/werttext';
import { dialTick } from '../../DateTimeDayRingCollectionWidget/dialTick';
import { NOW_MARK, skyAt } from './sky';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** MUI's strongest white overlay on a dark elevated card (elevation 24). */
const STRONGEST_OVERLAY = 0.16;

/** Where a colour stands and what it must hold there. */
interface Ground {
    readonly surface: string;
    readonly minimum: number;
}

/** Every card of a theme as it paints, opaque: on glass the worst cases besides. */
function cardsOf(theme: Theme): { opaque: string[]; glass: string[] } {
    const paint = surfacePaintOf(theme, 'paper');
    const stops = /gradient/.test(paint)
        ? (readGradient(paint)?.points ?? []).map(({ r, g, b }) => `rgb(${r}, ${g}, ${b})`)
        : [solidMix(paint, '#000', 1) ?? paint];
    const opaque =
        theme.palette.mode === 'dark'
            ? stops.flatMap(stop => [stop, solidMix('#ffffff', stop, STRONGEST_OVERLAY) ?? stop])
            : stops;
    const material = surfaceMaterialOf(theme);
    if (!material) {
        return { opaque, glass: [] };
    }
    const { color, alpha } = GLASS_INNER_TINT[theme.palette.mode];
    const glass = stops.flatMap(stop =>
        GLASS_BACKDROPS.map(backdrop => {
            const behind = material.brightness !== undefined && backdrop === '#ffffff' ? '#999999' : backdrop;
            return solidMix(color, glassMix(stop, material.opacity, behind) ?? '', alpha) ?? '';
        }),
    );
    return { opaque, glass };
}

/** A graphic: 3:1 on every card. */
const graphicGrounds = (theme: Theme): Ground[] => {
    const { opaque, glass } = cardsOf(theme);
    return [...opaque, ...glass].map(surface => ({ surface, minimum: 3 }));
};

/** A text: 4.5:1 on every opaque card, 3:1 on a glass card at its worst. */
const textGrounds = (theme: Theme): Ground[] => {
    const { opaque, glass } = cardsOf(theme);
    return [...opaque.map(surface => ({ surface, minimum: 4.5 })), ...glass.map(surface => ({ surface, minimum: 3 }))];
};

/** `over` drawn over each ground, keeping its minimum. */
const groundsUnder = (grounds: readonly Ground[], over: string): Ground[] =>
    grounds.map(({ surface, minimum }) => ({ surface: solidMix(over, surface, 1) ?? surface, minimum }));

/** Where a colour falls short of a ground, as a line to read. */
const shortOf = (part: string, color: string, grounds: readonly Ground[]): string[] =>
    grounds.flatMap(({ surface, minimum }) => {
        const ratio = contrastOrThrow(color, surface);
        return ratio < minimum ? [`${part}: ${color} on ${surface} ${ratio.toFixed(2)} < ${minimum}`] : [];
    });

/** Where the better of the Jetzt-Marke's two tones falls short of 3:1 on a ground. */
const markShortOf = (part: string, tones: readonly string[], grounds: readonly Ground[]): string[] =>
    grounds.flatMap(({ surface }) => {
        const ratio = Math.max(...tones.map(tone => contrastOrThrow(tone, surface)));
        return ratio < 3 ? [`${part}: ${tones.join('/')} on ${surface} ${ratio.toFixed(2)} < 3`] : [];
    });

/** The elements of a part; the part must be drawn. */
function partsOf(container: HTMLElement, selector: string): Element[] {
    const found = [...container.querySelectorAll(selector)];
    if (found.length === 0) {
        throw new Error(`${selector} is not drawn`);
    }
    return found;
}

/** The text colours of a part and, unless `alone`, everything in it. */
const textColorsOf = (container: HTMLElement, selector: string, alone = false): string[] => [
    ...new Set(
        partsOf(container, selector).flatMap(part =>
            [part, ...(alone ? [] : part.querySelectorAll('*'))].map(element => getComputedStyle(element).color),
        ),
    ),
];

/** The paint of a drawn part and everything in it: its fills and strokes, `currentColor` as the text colour there. */
const paintsOf = (container: HTMLElement, selector: string): string[] => [
    ...new Set(
        partsOf(container, selector).flatMap(part =>
            [part, ...part.querySelectorAll('*')].flatMap(element =>
                ['fill', 'stroke']
                    .map(name => element.getAttribute(name))
                    .filter((paint): paint is string => !!paint && paint !== 'none')
                    .map(paint => (/^currentcolor$/i.test(paint) ? getComputedStyle(element).color : paint)),
            ),
        ),
    ),
];

/** The colours of the sky a part draws, nine tenths strong. */
const skyOf = (container: HTMLElement, selector: string): string[] =>
    partsOf(container, selector)
        .flatMap(sky => [...(sky as HTMLElement).style.backgroundImage.matchAll(/rgba?\([^)]*\)/g)])
        .map(([color]) => color);

/** Lets the Theme Studio's draft reach the canvas. */
function showOnCanvas(user: UserTheme | null): void {
    setDraftTheme(user);
    act(() => void vi.advanceTimersByTime(20));
}

/** vis-2's light theme alone, and under every Vorlage — as the canvas shows it while the Theme Studio has it open. */
const THEMES: [string, UserTheme | null][] = [
    ['no Collection-Theme', null],
    ...THEME_PRESETS.map(({ id, theme }): [string, UserTheme] => [id, theme]),
];

/** The mounted types the oracle reads. */
interface MountedTypes {
    readonly ring: HTMLElement;
    readonly dial: HTMLElement;
    readonly points: HTMLElement;
    readonly world: HTMLElement;
}

/**
 * The three types with every part they draw: a 24-hour ring with Terminbögen, sky and legend; a clock face with
 * seconds; Zeitpunkte with a warned, a running, a past entry and one with a Symbol; a Weltzeit by day (Berlin), by
 * night (Tokyo) and without a principal place (`Etc/GMT+5`).
 *
 * @returns Their containers.
 */
async function mountTypes(): Promise<MountedTypes> {
    const ring = (
        await mountDayRing({
            data: { termine: APPOINTMENTS_ID },
            values: reportedStates({ [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) }),
        })
    ).container;
    const dial = (await mountDayRing({ data: { darstellung: 'zifferblatt', sekundenZeigen: true } })).container;
    const points = (
        await mountPoints({
            data: {
                eintragAnzahl: 4,
                bezeichnung1: 'Abfahrt',
                datenpunkt1: 'p.1',
                form1: 'timestamp',
                warnschwelle1: 15,
                bezeichnung2: 'Waschmaschine',
                datenpunkt2: 'r.1',
                deutung2: 'restdauer',
                einheit2: 'min',
                gesamtdauer2: 'r.total',
                bezeichnung3: 'Ankunft',
                datenpunkt3: 'p.3',
                form3: 'timestamp',
                bezeichnung4: 'Abholung',
                datenpunkt4: 'p.4',
                form4: 'timestamp',
                symbol4: 'data:image/svg+xml;base64,PHN2Zy8+',
            },
            values: {
                ...reportedState('p.1', { val: PRUEFMOMENT + 10 * MINUTE }),
                ...reportedState('r.1', { val: 30 }),
                ...reportedState('r.total', { val: 60 }),
                ...reportedState('p.3', { val: PRUEFMOMENT - HOUR }),
                ...reportedState('p.4', { val: PRUEFMOMENT + 3 * HOUR }),
            },
            box: { width: 480, height: 600 },
        })
    ).container;
    const world = (
        await mountWorldClock({
            data: { ortAnzahl: 3, zeitzone1: 'Europe/Berlin', zeitzone2: 'Asia/Tokyo', zeitzone3: 'Etc/GMT+5' },
        })
    ).container;
    return { ring, dial, points, world };
}

beforeEach(() => setDeviceClock());
afterEach(() => showOnCanvas(null));

describe('every part of the three types holds its contrast', () => {
    it.each(THEMES)('in %s', async (_name, user) => {
        showOnCanvas(user);
        const theme = resolveCollectionTheme(HostTheme('light'), undefined, user ?? {});
        const graphic = graphicGrounds(theme);
        const text = textGrounds(theme);
        // Without a Collection-Theme the Werttext is vis-2's own colour (spec „Ohne Collection-Theme“).
        const werttext = user ? text : [];
        const { ring, dial, points, world } = await mountTypes();
        const short: string[] = [];
        const texts = (container: HTMLElement, selector: string, grounds: readonly Ground[], alone = false): void => {
            for (const color of textColorsOf(container, selector, alone)) {
                short.push(...shortOf(selector, color, grounds));
            }
        };

        for (const color of paintsOf(ring, '[data-datetime-arc]')) {
            short.push(...shortOf('Terminbogen', color, graphic));
        }
        texts(ring, '[data-datetime-hour]', text);
        // The times of the sun line in the Werttext, its arrows in the Neutralstufe.
        texts(ring, '[data-datetime-sun]', werttext, true);
        texts(ring, '[data-datetime-sun] svg', text);
        texts(ring, '[data-datetime-ring] [data-datetime-clock]', werttext);
        texts(ring, '[data-datetime-ring] [data-datetime-date]', werttext);
        texts(ring, '[data-datetime-legend]', werttext);
        const ringMark = partsOf(ring, '[data-datetime-ring] [data-datetime-now] rect').map(
            rect => rect.getAttribute('fill') ?? '',
        );
        const track = partsOf(ring, '[data-datetime-track] circle')[0].getAttribute('stroke') ?? '';
        const onTrack = groundsUnder(graphic, track);
        short.push(
            ...markShortOf('Jetzt-Marke am Ring', ringMark, [...graphic, ...onTrack]),
            ...skyOf(ring, '[data-datetime-ring] [data-datetime-sky]').flatMap(sky =>
                markShortOf('Jetzt-Marke am Ring', ringMark, groundsUnder(onTrack, sky)),
            ),
        );

        for (const color of paintsOf(dial, '[data-datetime-tick]')) {
            short.push(...shortOf('Strich', color, graphic));
        }
        for (const color of paintsOf(dial, '[data-datetime-hand], [data-datetime-centre]')) {
            short.push(...shortOf('Zeiger', color, graphic));
        }
        texts(dial, '[data-datetime-numeral]', text);
        texts(dial, '[data-datetime-date]', werttext);

        texts(points, '[data-datetime-name]', werttext);
        texts(points, '[data-datetime-value]:not([data-datetime-quiet]):not(:has([data-datetime-warning]))', werttext);
        texts(points, '[data-datetime-value][data-datetime-quiet]', text);
        texts(points, '[data-datetime-subline]', text);
        for (const capsule of partsOf(points, '[data-datetime-warning]')) {
            const { color, backgroundColor } = getComputedStyle(capsule);
            const surfaces = groundsUnder(
                text.map(({ surface }) => ({ surface, minimum: 4.5 })),
                backgroundColor,
            );
            short.push(...shortOf('Warnkapsel', color, surfaces));
        }
        const fill = getComputedStyle(partsOf(points, '[data-datetime-progress-fill]')[0]).backgroundColor;
        const bed = getComputedStyle(partsOf(points, '[data-datetime-progress-track]')[0]).backgroundColor;
        short.push(...shortOf('Fortschritt', fill, groundsUnder(graphic, bed)));

        texts(world, '[data-datetime-place-name]', werttext);
        texts(world, '[data-datetime-place="1"] [data-datetime-clock]', werttext);
        // Tokyo at 21:05: abgedunkelt.
        texts(world, '[data-datetime-place="2"] [data-datetime-clock]', text);
        texts(world, '[data-datetime-subline]', text);
        for (const mark of partsOf(world, '[data-datetime-place] [data-datetime-now]')) {
            const { borderTopColor, backgroundColor } = getComputedStyle(mark);
            const tones = [borderTopColor, backgroundColor];
            const strip = mark.parentElement!;
            const stripTrack = strip.querySelector('[data-datetime-track]');
            const under = stripTrack ? groundsUnder(graphic, getComputedStyle(stripTrack).backgroundColor) : [];
            short.push(
                ...markShortOf('Jetzt-Marke der Tagesleiste', tones, [...graphic, ...under]),
                ...[...strip.querySelectorAll<HTMLElement>('[data-datetime-sky]')]
                    .flatMap(sky => [...sky.style.backgroundImage.matchAll(/rgba?\([^)]*\)/g)].map(([color]) => color))
                    .flatMap(sky => markShortOf('Jetzt-Marke der Tagesleiste', tones, groundsUnder(graphic, sky))),
            );
        }

        expect([...new Set(short)]).toEqual([]);
    });
});

// The scene shows vis-2's light theme; the dark one without a Collection-Theme is measured on what its parts take.
describe('in vis-2 dark without a Collection-Theme', () => {
    const theme = resolveCollectionTheme(createChromeTheme('dark'), undefined, {});
    const quiet = neutralColors(theme);

    it('keeps the Neutralstufe 4.5:1 for texts and the ticks 3:1', () => {
        expect([
            ...shortOf('Neutralstufe', quiet.label, textGrounds(theme)),
            ...shortOf('Strich', dialTick(theme), graphicGrounds(theme)),
        ]).toEqual([]);
    });

    it('draws Zeiger and Bögen in a Werttext of 3:1 on the bare card', () => {
        const [paper] = cardsOf(theme).opaque;

        expect(shortOf('Werttext', theme.palette.text.primary, [{ surface: paper, minimum: 3 }])).toEqual([]);
    });

    it('keeps the Jetzt-Marke 3:1 on every height of the sun', () => {
        const graphic = graphicGrounds(theme);
        const unders = [...graphic, ...groundsUnder(graphic, quiet.raised.first.surface)];
        const short: string[] = [];
        for (let height = -20; height <= 20; height += 0.5) {
            short.push(
                ...markShortOf(
                    `Jetzt-Marke bei ${height}°`,
                    [NOW_MARK.core, NOW_MARK.edge],
                    groundsUnder(unders, `${skyAt(height).low}e6`),
                ),
            );
        }

        expect([...new Set(short)]).toEqual([]);
    });
});

describe('the colour sources of the three types', () => {
    /** A colour by its channels and alpha, for comparing whatever way it is written. */
    const keyOf = (color: string): string | undefined => {
        const channels = channelsOf(color);
        return (
            channels &&
            `${Math.round(channels.r)},${Math.round(channels.g)},${Math.round(channels.b)},${Math.round(channels.alpha * 100)}`
        );
    };
    /** Whether an element is a part of the type or lies in one, not of the frame around it. */
    const inPart = (element: Element | null): boolean =>
        element !== null &&
        ([...element.attributes].some(({ name }) => name.startsWith('data-datetime-')) ||
            inPart(element.parentElement));
    /** What paints no colour of its own. */
    const NONE = /^(currentcolor|transparent|none|inherit|rgba\(0, 0, 0, 0\))$/i;

    it.each(THEMES)(
        'are the Werttext, the Neutralstufe, the Himmelstöne on the sky and the Meldungsfarbe in the Warnkapsel alone, in %s',
        async (_name, user) => {
            showOnCanvas(user);
            const theme = resolveCollectionTheme(HostTheme('light'), undefined, user ?? {});
            const quiet = neutralColors(theme);
            const levels = [quiet.raised.first, quiet.raised.second].flatMap(level => Object.values(level));
            const own = [
                // The Werttext and the card the frame gives the widget.
                theme.palette.text.primary,
                theme.palette.background.paper,
                quiet.line,
                quiet.tick,
                quiet.label,
                quiet.surface,
                quiet.hover,
                quiet.hairline,
                ...levels,
                dialTick(theme),
                werttextOn(theme, undefined, 'first', MIN_GRAPHIC_CONTRAST),
                NOW_MARK.core,
                NOW_MARK.edge,
            ];
            const { surface, text } = tintedSurface(theme, theme.palette.error.main);
            const allowed = new Set(own.map(keyOf));
            const warning = new Set([surface, text].map(keyOf));
            // The card under Glas or a Theme-Verlauf: the frame's paint, whatever its alpha.
            const card = new Set(cardsOf(theme).opaque.map(color => keyOf(color)?.replace(/,\d+$/, '')));
            const foreign: string[] = [];

            for (const [type, container] of Object.entries(await mountTypes())) {
                for (const element of [...container.querySelectorAll('*')].filter(inPart)) {
                    const style = getComputedStyle(element);
                    const images = [...(style.backgroundImage ?? '').matchAll(/rgba?\([^)]*\)|#[0-9a-f]{3,8}\b/gi)];
                    const colors = [
                        style.color,
                        style.backgroundColor,
                        style.borderTopColor,
                        element.getAttribute('fill'),
                        element.getAttribute('stroke'),
                        ...(element.closest('[data-datetime-sky]') ? [] : images.map(([color]) => color)),
                    ];
                    for (const color of colors) {
                        if (!color || NONE.test(color)) {
                            continue;
                        }
                        const key = keyOf(color);
                        const isOwn = allowed.has(key) || card.has(key?.replace(/,\d+$/, ''));
                        const isWarning = warning.has(key) && element.closest('[data-datetime-warning]') !== null;
                        if (!isOwn && !isWarning) {
                            foreign.push(`${type} ${element.tagName.toLowerCase()}: ${color}`);
                        }
                    }
                }
            }

            expect([...new Set(foreign)]).toEqual([]);
        },
    );
});
