/**
 * What the Tagesring shows in its box, how it arranges it and how large: from the box, the settings and the widths
 * of its texts.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/dayRingPlan.test
 * @remarks
 * Counted with narrow letters ({@link NARROW_RING_WIDTHS}) where nothing says otherwise; the boxes are those the
 * ring's plan reads, inside frame and Inhaltsabstand.
 */
import { describe, expect, it } from 'vitest';

import { readDayRingData } from './dayRingFields';
import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { NARROW_RING_WIDTHS } from '@/testing/dayRingTextWidths';
import { cappedStage, type SizeStage } from '@/widgets/families/shared/stageRule';
import { dayRingPlan, dayRingStage, type DayRingInput, type DayRingPlan } from './dayRingPlan';
import { dayRingTexts } from './dayRingTexts';

/** Everything the ring can show: three appointments, sunrise and sunset, the date in full, the hours. */
const ALL: DayRingInput = {
    data: readDayRingData({}),
    lang: 'de',
    hasPlace: true,
    hasAppointments: true,
    textWidths: NARROW_RING_WIDTHS,
    placeHolds: true,
};

/** The same with seconds. */
const WITH_SECONDS: DayRingInput = { ...ALL, data: readDayRingData({ sekundenZeigen: true }) };

/** The plan of a box as the widget draws it: in the stage the box allows, capped by `ansicht`. */
const planIn = (width: number, height: number, input: DayRingInput = ALL, ansicht = 'voll'): DayRingPlan => {
    const box = { width, height };
    return dayRingPlan(box, input, cappedStage(dayRingStage(box, input), ansicht));
};

/** What stands in a box beside ring, Jetzt-Marke and time, as one reads it. */
const shownIn = (...box: Parameters<typeof planIn>): string => {
    const { arrangement, stage, shown } = planIn(...box);
    const { legend, hours, date, sun, arcs, seconds } = shown;
    return [
        arrangement,
        stage,
        legend && `${legend} lines`,
        hours && 'hours',
        date,
        sun && 'sun',
        arcs && 'arcs',
        seconds && 'seconds',
    ]
        .filter(Boolean)
        .join(' ');
};

describe('the arrangement', () => {
    it('is Hoch in a box higher than wide, Breit in one wider than high, Quer in a strip', () => {
        expect(planIn(360, 520).arrangement).toBe('hoch');
        expect(planIn(620, 380).arrangement).toBe('breit');
        expect(planIn(436, 96).arrangement).toBe('quer');
    });

    it('stands in Hoch and Breit with time and date inside the ring, in Quer beside it, as high as the box', () => {
        const hoch = planIn(360, 520);
        const breit = planIn(620, 380);
        const quer = planIn(436, 96);

        expect([hoch.centre, breit.centre, quer.centre].map(Boolean)).toEqual([true, true, false]);
        expect(quer.outer).toBe(96);
        // Breit: the ring as high as the box, the legend beside it.
        expect(breit.outer).toBe(380);
    });

    it('is the one that shows the most, then the one with the larger ring', () => {
        // Breit would draw the larger ring, but only Hoch keeps all three lines in a box this narrow.
        expect(shownIn(300, 560)).toBe('hoch voll 3 lines hours long sun arcs');
        // Without a legend there is nothing to stand beside the ring: Hoch draws it as large as the box.
        const withoutLegend = { ...ALL, data: readDayRingData({ legendeZeigen: false }) };
        expect(planIn(620, 380, withoutLegend).arrangement).toBe('hoch');
        expect(planIn(620, 380, withoutLegend).outer).toBe(380);
    });

    it('is the same in a box with appointments, without them and while they load: it reads only the choice', () => {
        // The plan reads that a Terminquelle is chosen, never what it holds; one without a choice has no lane.
        const withoutSource = { ...ALL, hasAppointments: false };

        expect(shownIn(620, 380, withoutSource)).toBe('hoch voll hours long sun');
    });
});

describe('what gives way', () => {
    it('is in the order of the spec as a square box shrinks', () => {
        const steps: [number, string][] = [
            [286, 'hoch voll 3 lines hours long sun arcs seconds'],
            // The hours would stand below 11 px: they go already in Voll.
            [285, 'hoch voll 3 lines long sun arcs seconds'],
            [244, 'hoch voll 3 lines long sun arcs seconds'],
            [243, 'hoch voll 2 lines long sun arcs seconds'],
            [224, 'hoch voll 2 lines long sun arcs seconds'],
            [223, 'hoch voll 1 lines long sun arcs seconds'],
            [204, 'hoch voll 1 lines long sun arcs seconds'],
            // Sunrise and sunset and the last line go in one step here.
            [203, 'hoch einfach long arcs seconds'],
            [182, 'hoch einfach long arcs seconds'],
            [181, 'hoch einfach short arcs seconds'],
            [130, 'hoch einfach short arcs seconds'],
            [129, 'hoch mini arcs seconds'],
            [120, 'hoch mini arcs seconds'],
            // The lane would narrow below 3 px.
            [119, 'hoch mini seconds'],
            [98, 'hoch mini seconds'],
            // The time would fall below its least size with the seconds.
            [97, 'hoch mini'],
        ];

        expect(steps.map(([side]) => [side, shownIn(side, side, WITH_SECONDS)])).toEqual(steps);
    });

    it('in the boxes of the design canvas: Quer 436 × 96, 240 × 240, the tile 110 × 110', () => {
        expect(shownIn(436, 96)).toBe('quer einfach long arcs');
        expect(shownIn(240, 240)).toBe('hoch voll 2 lines long sun arcs');
        expect(shownIn(110, 110)).toBe('hoch mini');
        // Without a Terminquelle the strip has room for sunrise and sunset, the tile still none for the date.
        const withoutSource = { ...ALL, hasAppointments: false };
        expect(shownIn(436, 96, withoutSource)).toBe('quer voll long sun');
        expect(shownIn(240, 240, withoutSource)).toBe('hoch voll hours long sun');
        expect(shownIn(110, 110, withoutSource)).toBe('hoch mini');
    });

    it('leaves the hours out already in Voll where they would stand below 11 px', () => {
        // The ring inside its lane is 180 px: the hours would stand at 9.75 px.
        const plan = planIn(240, 240);

        expect([plan.stage, plan.shown.hours, plan.fonts.hours]).toEqual(['voll', false, 0]);
    });

    it('keeps the Terminbögen at `termineAnzahl` while the legend gives way', () => {
        const plan = planIn(240, 240);

        expect([plan.shown.legend, plan.shown.arcs]).toEqual([2, true]);
    });

    it('never leaves out ring, Jetzt-Marke and time: in the least box the time is drawn smaller', () => {
        const plan = planIn(24, 24);

        expect(plan.fonts.time).toBeGreaterThan(0);
        expect(plan.fonts.time).toBeLessThan(11);
        expect(plan.diameter).toBe(24);
        expect(plan.stage).toBe('mini');
    });

    it('keeps the time at least 2.5 times as large as the date', () => {
        for (const side of [160, 240, 360, 520, 900]) {
            const { fonts, shown } = planIn(side, side);
            expect([side, shown.date === false || fonts.time >= 2.5 * fonts.date]).toEqual([side, true]);
        }
    });
});

describe('the measures', () => {
    /** Boxes from the tile to the wall tablet, every arrangement. */
    const BOXES: [number, number][] = [
        [110, 110],
        [140, 76],
        [240, 240],
        [436, 96],
        [320, 480],
        [620, 380],
        [1280, 200],
        [1280, 800],
    ];

    it('have no line below 1 px, a band of at least 6 px, a lane of 3 px and a Jetzt-Marke with a core of 2 px', () => {
        for (const [width, height] of BOXES) {
            for (const input of [ALL, WITH_SECONDS, { ...ALL, hasAppointments: false }]) {
                const { band, mark, lane, shown } = planIn(width, height, input);
                expect([width, height, band >= 6, mark.core >= 2, mark.edge >= 1, mark.reach >= 1]).toEqual([
                    width,
                    height,
                    true,
                    true,
                    true,
                    true,
                ]);
                if (shown.arcs) {
                    expect([width, height, lane!.width >= 3, lane!.gap >= 1]).toEqual([width, height, true, true]);
                }
            }
        }
    });

    it('have every text but the time at 11 px or more', () => {
        for (const [width, height] of BOXES) {
            const { fonts, shown, legendScale } = planIn(width, height);
            const texts = [
                ...(shown.date || shown.sun ? [fonts.date] : []),
                ...(shown.hours ? [fonts.hours] : []),
                ...(shown.legend ? [12 * legendScale] : []),
            ];
            expect([width, height, texts.every(font => font >= 11)]).toEqual([width, height, true]);
        }
    });
});

describe('the stage', () => {
    it('is Voll while the legend alone gives way, Einfach while the date stands, the tile without it', () => {
        const stageOf = (side: number): SizeStage => dayRingStage({ width: side, height: side }, ALL);

        expect([stageOf(204), stageOf(203), stageOf(130), stageOf(129)]).toEqual([
            'voll',
            'einfach',
            'einfach',
            'mini',
        ]);
    });

    it('shortens the legend to one line in `ansicht` `einfach`, however large the box', () => {
        expect(shownIn(900, 1200, ALL, 'einfach')).toBe('hoch voll 1 lines hours long sun arcs');
    });

    it('reaches Voll in a field 320 px wide where it is high enough, before any text is measured', () => {
        // Frame and Inhaltsabstand take 48 px; the widest texts in the language with the longest, AM and PM.
        const settings = { ...ALL, lang: 'en', data: readDayRingData({ stundenformat: 'h12' }) };
        const widest = { ...settings, textWidths: fixedTextWidths(dayRingTexts(settings)) };

        expect(shownIn(272, 600, widest)).toBe('hoch voll 3 lines hours long sun arcs');
    });
});

describe('what opens the Mini-Dialog', () => {
    const opensIn = (...box: Parameters<typeof planIn>): boolean => planIn(...box).opens;

    it('is anything of the Zählliste left out: lines of the legend, the Terminbögen, the date, the seconds', () => {
        expect([opensIn(286, 286, WITH_SECONDS), opensIn(243, 243, WITH_SECONDS)]).toEqual([false, true]);
        expect([opensIn(129, 129, WITH_SECONDS), opensIn(97, 97, WITH_SECONDS)]).toEqual([true, true]);
        // Only the hours are left out: they are labels of the drawing.
        expect(opensIn(285, 285, WITH_SECONDS)).toBe(false);
        // The short form of the date counts as the date.
        expect(planIn(181, 181).leftOut).toEqual({ legend: 3, arcs: false, sun: true, date: false, seconds: false });
    });

    it('counts the lines of the legend only with a legend, the sun only with a Standort', () => {
        const withoutLegend = { ...ALL, data: readDayRingData({ legendeZeigen: false }) };
        const withoutPlace = { ...ALL, hasPlace: false, placeHolds: false, hasAppointments: false };

        expect(planIn(243, 243, withoutLegend).leftOut.legend).toBe(0);
        expect(planIn(160, 160, withoutPlace).leftOut).toEqual({
            legend: 0,
            arcs: false,
            sun: false,
            date: false,
            seconds: false,
        });
        expect(planIn(160, 160, withoutPlace).opens).toBe(false);
    });

    it('counts the sun only while the Standort holds: not while it is awaited or cannot be used', () => {
        // The ring keeps the room of the sun line all the same: the size never follows the place.
        const awaited = { ...ALL, placeHolds: false };

        expect(shownIn(160, 160, awaited)).toBe(shownIn(160, 160));
        expect([planIn(160, 160).leftOut.sun, planIn(160, 160, awaited).leftOut.sun]).toEqual([true, false]);
    });

    it('is the seconds alone, where nothing else is set up', () => {
        const onlySeconds = {
            ...ALL,
            hasAppointments: false,
            data: readDayRingData({ datumZeigen: false, sonnenzeitenZeigen: false, sekundenZeigen: true }),
        };
        const sides = [...Array(200).keys()].map(index => 200 - index);
        const withoutSeconds = sides.filter(side => !planIn(side, side, onlySeconds).shown.seconds);

        expect(withoutSeconds.length).toBeGreaterThan(0);
        for (const side of sides) {
            const { shown, opens } = planIn(side, side, onlySeconds);
            expect([side, opens]).toEqual([side, !shown.seconds]);
        }
    });

    it('is the legend cut to one line by `ansicht` `einfach`', () => {
        expect(planIn(900, 1200, ALL, 'einfach').leftOut.legend).toBe(2);
    });

    it('is never a part of the day: the plan reads the box and the settings alone', () => {
        // With a Terminquelle that holds nothing today the box leaves out what it would leave out on a busy day.
        expect(planIn(243, 243).opens).toBe(true);
    });
});

describe('the open symbol', () => {
    it('stands beside the date while something is left out, and goes with the date', () => {
        expect(planIn(243, 243).shown.open).toBe(true);
        expect(planIn(400, 400).shown.open).toBe(false);
        expect(planIn(110, 110).shown.open).toBe(false);
    });

    it('costs nothing the ring shows: without room beside the date it stays away', () => {
        const sides = [...Array(250).keys()].map(index => 350 - index);
        const seen = sides.map(side => {
            const box = { width: side, height: side };
            const stage = dayRingStage(box, ALL);
            // In the dialog nothing opens: there the plan has no symbol.
            const [without, beside] = [dayRingPlan(box, ALL, stage, true), dayRingPlan(box, ALL, stage)];
            const { open, ...shown } = beside.shown;
            expect([side, beside.arrangement, { ...shown, open: false }]).toEqual([
                side,
                without.arrangement,
                without.shown,
            ]);
            return beside.opens && !!shown.date && !open;
        });

        // Somewhere the date has no room for it beside itself.
        expect(seen.some(Boolean)).toBe(true);
    });
});
