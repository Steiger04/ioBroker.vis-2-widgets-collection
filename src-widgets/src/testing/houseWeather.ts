/**
 * The invented weather around the family's invented house.
 *
 * @module testing/houseWeather
 */
import type { HouseWeather } from '@/widgets/families/house/shared/deviceList';

/** Weather, snow depth and temperature outside; a value is called as the weather it stands for. */
export const DEMO_WEATHER: HouseWeather = {
    condition: {
        oid: 'demo.0.weather',
        mapping: { clear: ['clear'], clouds: ['clouds'], rain: ['rain'], snow: ['snow'], hail: ['hail'] },
    },
    snowDepth: 'demo.0.snow',
    outdoorTemperature: 'demo.0.outside',
    snowHours: 12,
};
