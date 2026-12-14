/**
 * The Himmelsstreifen: a day in the colours of its sky, with the Jetzt-Marke, and what a type shows without a place.
 *
 * @module widgets/families/datetime/shared/SkyStrip.test
 */
import { createTheme } from '@mui/material';
import { afterEach, describe, expect, it } from 'vitest';

import { channelsOf } from '@/lib/helper/colorDerivation';
import { renderComponent, type RenderComponentHandle } from '@/testing/testHarness';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import SkyStrip, { type SkyStripProps } from './SkyStrip';

const BERLIN = { latitude: 52.52, longitude: 13.405 };
/** 4 September 2026 in Berlin, from midnight to midnight. */
const DAY = { from: Date.parse('2026-09-03T22:00Z'), to: Date.parse('2026-09-04T22:00Z') };
const MEASURES = { reach: 3, core: 2, edge: 2 };

const mounted: RenderComponentHandle<SkyStripProps>[] = [];
afterEach(() => mounted.splice(0).forEach(strip => strip.unmount()));

function mountStrip(props: Partial<SkyStripProps>): HTMLElement {
    const strip = renderComponent(SkyStrip, {
        day: { ...DAY, place: BERLIN },
        passed: 0.25,
        withoutPlace: 'room',
        height: 12,
        scale: 1,
        measures: MEASURES,
        ...props,
    });
    mounted.push(strip);
    return strip.container;
}

const skyOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-sky]');
const trackOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-track]');
const markOf = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-now]');
const roomOf = (container: HTMLElement): HTMLElement => container.firstElementChild as HTMLElement;

describe('the Himmelsstreifen of a day at a place', () => {
    it('runs from the night of midnight through the day of noon, a colour for every quarter of an hour', () => {
        const tones = skyOf(mountStrip({}))?.style.backgroundImage.match(/rgba?\([^)]*\)/g) ?? [];

        expect(tones).toHaveLength(97);
        expect([tones[0], tones[48], tones[96]]).toEqual([
            'rgba(36, 56, 140, 0.9)',
            'rgba(98, 172, 240, 0.9)',
            'rgba(36, 56, 140, 0.9)',
        ]);
    });

    it('sets the Jetzt-Marke where the day has come to', () => {
        const mark = markOf(mountStrip({ passed: 0.75 }));

        expect(mark?.style.left).toBe('75%');
        expect(mark?.style.transform).toBe('translateX(-75%)');
    });
});

describe('the Himmelsstreifen without a place', () => {
    const placeless = { day: DAY };

    it('is only room where the type wants room', () => {
        const container = mountStrip({ ...placeless, withoutPlace: 'room' });

        expect([skyOf(container), trackOf(container), markOf(container)]).toEqual([null, null, null]);
        expect(getComputedStyle(roomOf(container)).height).toBe('12px');
    });

    it('is a neutral track with the Jetzt-Marke where the type wants a track', () => {
        const container = mountStrip({ ...placeless, withoutPlace: 'track', passed: 0.5 });
        const track = trackOf(container) as HTMLElement;
        const { raised, hairline } = neutralColors(createTheme());
        const style = getComputedStyle(track);

        expect(skyOf(container)).toBeNull();
        expect(channelsOf(style.backgroundColor)).toEqual(channelsOf(raised.first.surface));
        expect(channelsOf(style.borderTopColor)).toEqual(channelsOf(hairline));
        expect(markOf(container)?.style.left).toBe('50%');
    });

    it.each(['room', 'track'] as const)('is only room without a time, where the type wants %s', withoutPlace => {
        const container = mountStrip({ day: undefined, withoutPlace });

        expect([skyOf(container), trackOf(container), markOf(container)]).toEqual([null, null, null]);
    });
});
