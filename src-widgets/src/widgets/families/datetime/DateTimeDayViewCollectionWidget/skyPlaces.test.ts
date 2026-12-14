/**
 * The sun and the stars on the sky: never behind a text.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/skyPlaces.test
 */
import { describe, expect, it } from 'vitest';

import { fixedTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import { readDayViewData } from './dayViewFields';
import type { Area, DayViewInput, DayViewSettings } from './dayViewPart';
import { dayViewPlan, dayViewStage } from './dayViewPlan';
import { dayViewTexts } from './dayViewTexts';
import { discOn, starsOn } from './skyPlaces';

const SETTINGS: DayViewSettings = {
    data: readDayViewData({ sonnendarstellung: 'himmel' }),
    lang: 'de',
    hasPlace: true,
    hasAppointments: true,
    hasHoliday: false,
};
const INPUT: DayViewInput = { ...SETTINGS, textWidths: fixedTextWidths(dayViewTexts(SETTINGS)) };

const BOXES: [number, number][] = [
    [120, 60],
    [200, 120],
    [320, 200],
    [320, 320],
    [360, 480],
    [240, 600],
    [700, 110],
    [620, 380],
    [1280, 800],
    [1920, 1080],
    // With frame and Inhaltsabstand: in quer and schmal there is little sky left.
    [652, 62],
    [192, 552],
];

/** Whether two areas share more than an edge. */
const meet = (one: Area, other: Area): boolean =>
    Math.min(one.left + one.width, other.left + other.width) - Math.max(one.left, other.left) > 0.001 &&
    Math.min(one.top + one.height, other.top + other.height) - Math.max(one.top, other.top) > 0.001;

/** Every place the sun takes: from midnight to midnight, from the horizon to the zenith. */
const SUNS = [0, 0.3, 0.5, 0.8, 1].flatMap(passed => [0, 14, 61, 90].map(height => ({ passed, height })));

describe('sun and stars', () => {
    it.each(BOXES)('lie on the free sky alone in %d × %d', (width, height) => {
        const box: MeasuredBox = { width, height };
        const plan = dayViewPlan(dayViewStage(box, INPUT), box, INPUT);
        const { scale, texts } = plan;
        const objects = [...starsOn(box, texts, scale), ...SUNS.flatMap(sun => discOn(box, plan, sun) ?? [])];

        expect(texts.length).toBeGreaterThan(0);
        for (const object of objects) {
            expect(texts.filter(text => meet(object, text))).toEqual([]);
            expect(object.left).toBeGreaterThanOrEqual(0);
            expect(object.top).toBeGreaterThanOrEqual(0);
            expect(object.left + object.width).toBeLessThanOrEqual(width + 0.001);
            expect(object.top + object.height).toBeLessThanOrEqual(height + 0.001);
        }
    });

    it('are left out where a text fills the box', () => {
        const box = { width: 300, height: 200 };
        const full = [{ left: 0, top: 0, ...box }];

        expect(starsOn(box, full, 1)).toEqual([]);
        expect(discOn(box, { texts: full, scale: 1 }, { passed: 0.5, height: 45 })).toBeUndefined();
    });
});

describe('the sun on the sky', () => {
    const box = { width: 300, height: 300 };
    const texts = [{ left: 0, top: 0, width: 300, height: 100 }];
    const at = (passed: number, height: number): Area => discOn(box, { texts, scale: 1 }, { passed, height }) as Area;

    it('moves to the right with the day and up with its height', () => {
        expect(at(0.7, 30).left).toBeGreaterThan(at(0.4, 30).left);
        expect(at(0.5, 60).top).toBeLessThan(at(0.5, 14).top);
    });
});
