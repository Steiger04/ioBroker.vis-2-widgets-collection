/**
 * The Himmel im Hintergrund of the Tagesblick, rendered from raw data.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/sky.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { readGradient } from '@/core/util/gradientReading';
import { ruleValue } from '@/testing/cssRules';
import { setDeviceClock } from '@/testing/deviceClock';
import { mountDayView, type DayViewScene } from '@/testing/dayViewScene';
import { solidRatio } from '@/core/theme/contrast';

beforeEach(() => setDeviceClock());

const NIGHT = '2026-09-04T23:30+02:00';
const SUNSET = '2026-09-04T19:50+02:00';

const mountSky = (scene: DayViewScene = {}): ReturnType<typeof mountDayView> =>
    mountDayView({ ...scene, data: { sonnendarstellung: 'himmel', ...scene.data } });

/** The colours of the card from top to bottom; none while it is a card like every other. */
function skyOf(container: HTMLElement): { r: number; g: number; b: number }[] {
    const paint = ruleValue(container.querySelector('.BASE-PAPER-0') as HTMLElement, 'background');
    return [...(readGradient(paint ?? '')?.points ?? [])];
}

describe('the card of the Tagesblick as sky', () => {
    it.each([
        ['is light blue by day', undefined, ({ r, b }: { r: number; b: number }) => b > r && b > 230],
        ['is red at the horizon at sunset', SUNSET, ({ r, b }: { r: number; b: number }) => r > b],
        ['is darker by night', NIGHT, ({ r, b }: { r: number; b: number }) => b > r && b < 225],
    ])('%s', async (_case, at, low) => {
        setDeviceClock(at ? Date.parse(at) : undefined);
        const { container } = await mountSky();

        expect(skyOf(container)).toHaveLength(2);
        expect(skyOf(container)[1]).toSatisfy(low);
    });
});

describe('the sky as a setting', () => {
    it('comes and goes with it', async () => {
        const { container, update } = await mountDayView({ data: { sonnendarstellung: 'tageskurve' } });
        const sky = skyOf((await mountSky()).container);

        await update({ data: { sonnendarstellung: 'himmel' } });
        expect(skyOf(container)).toEqual(sky);

        await update({ data: { sonnendarstellung: 'tageskurve' } });
        expect(skyOf(container)).toEqual([]);

        await update({ data: { sonnendarstellung: 'himmel' } });
        expect(skyOf(container)).toEqual(sky);
    });
});

describe('what is written on the sky', () => {
    it('has one colour that reads everywhere on it, at the edges of the frame as well', async () => {
        const { container } = await mountSky({ data: { header: 'Flur', noHeader: false } });
        const texts = [...container.querySelectorAll<HTMLElement>('.MuiTypography-root, svg')];
        const colors = new Set(texts.map(text => getComputedStyle(text).color));

        expect(texts.map(text => text.textContent)).toEqual(
            expect.arrayContaining(['Flur', '14:05', 'datetime_kw(36)']),
        );
        expect(colors.size).toBe(1);
        for (const { r, g, b } of skyOf(container)) {
            expect(solidRatio([...colors][0], `rgb(${r}, ${g}, ${b})`)).toBeGreaterThanOrEqual(4.5);
        }
    });
});

describe('the card of the Tagesblick is no sky', () => {
    it.each<[string, DayViewScene]>([
        ['under a background of its own', { data: { background: '#00aa00' } }],
        ['under a frame of its own', { data: { frameBackground: '#00aa00' } }],
        ['without the card', { data: { noCard: true } }],
    ])('%s, but the times of the sun stay', async (_case, scene) => {
        const { container } = await mountSky(scene);

        expect(skyOf(container)).toEqual([]);
        expect(container.textContent).toContain('06:22');
    });

    it.each<[string, DayViewScene]>([
        ['without a place', { system: {} }],
        ['with a place that cannot be', { data: { standortBreite: '95', standortLaenge: '13' } }],
        ['without a time', { data: { zeitzone: 'Europe/Berln' } }],
    ])('%s', async (_case, scene) => {
        const { container } = await mountSky(scene);

        expect(skyOf(container)).toEqual([]);
    });
});

describe('sun and stars on the sky', () => {
    const roomy = { box: { width: 320, height: 520 } };
    const sunIn = (container: HTMLElement): HTMLElement | null => container.querySelector('[data-datetime-disc]');
    const starsIn = (container: HTMLElement): NodeListOf<Element> => container.querySelectorAll('[data-datetime-star]');

    it('are the sun by day and the stars by night', async () => {
        const { container } = await mountSky(roomy);
        expect(sunIn(container)).not.toBeNull();
        expect(starsIn(container)).toHaveLength(0);

        setDeviceClock(Date.parse(NIGHT));
        const night = await mountSky(roomy);
        expect(sunIn(night.container)).toBeNull();
        expect(starsIn(night.container).length).toBeGreaterThan(0);
    });

    it('are gone where there is no sky', async () => {
        const { container } = await mountSky({ ...roomy, data: { background: '#00aa00' } });

        expect(sunIn(container)).toBeNull();
    });

    it('are gone in a dialog that scrolls', async () => {
        const { container } = await mountSky(roomy);
        container.setAttribute('data-widget-family-scroll', '');

        expect(getComputedStyle(sunIn(container)?.parentElement as Element).display).toBe('none');
    });
});
