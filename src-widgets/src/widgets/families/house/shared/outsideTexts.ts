/**
 * What it is like outside, in words.
 *
 * @module widgets/families/house/shared/outsideTexts
 */
import { translate } from '@/core/util/translate';
import type { WeatherState } from './deviceList';
import type { Outside } from './drawing/outside';
import type { Season } from './season';

/** The name of each weather. */
export const WEATHER_TEXTS = {
    clear: 'house_wetter_klar',
    clouds: 'house_wetter_wolken',
    rain: 'house_wetter_regen',
    snow: 'house_wetter_schnee',
    hail: 'house_wetter_hagel',
} as const satisfies Readonly<Record<WeatherState, string>>;

/** The name of each season. */
export const SEASON_TEXTS = {
    spring: 'house_jahreszeit_fruehling',
    summer: 'house_jahreszeit_sommer',
    autumn: 'house_jahreszeit_herbst',
    winter: 'house_jahreszeit_winter',
} as const satisfies Readonly<Record<Season, string>>;

/**
 * The weather and the snow around the house.
 *
 * @param outside - What it is like outside.
 * @param outside.weather - The weather.
 * @param outside.snow - Whether snow lies.
 * @returns The text; empty where there is nothing to say: no weather is known and no snow lies.
 */
export function outsideText({ weather, snow }: Pick<Outside, 'weather' | 'snow'>): string {
    const said = [
        ...(weather ? [translate(WEATHER_TEXTS[weather])] : []),
        ...(snow ? [translate('house_schnee_liegt')] : []),
    ];
    return said.length ? translate('house_draussen', said.join(', ')) : '';
}
