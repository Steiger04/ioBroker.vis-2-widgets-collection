/**
 * The season, the weather and the snow around the house, for everything the family draws.
 *
 * @module widgets/families/house/shared/useOutside
 * @remarks
 * The weather is the one of the device list around the calling part (`House`), so a preview shows its working copy. A
 * drawing under the open sky gets it through `Outdoors`; one that sets the light itself reads it here and gives it to
 * its `Drawing`.
 */
import { useMemo } from 'react';

import type { Reported } from '@/widgets/families/shared/missing';
import { useNowReading } from '@/widgets/families/shared/now';
import type { GeoPoint } from '@/widgets/families/shared/sun';
import { SNOW_HOURS, type HouseWeather } from './deviceList';
import type { Outside } from './drawing/outside';
import { useHouse } from './House';
import type { HouseConnection } from './houseWatch';
import { isChristmas, seasonAt } from './season';
import { useWeather } from './useWeather';

/** The weather of a house nobody has set up. */
const NO_WEATHER: HouseWeather = { snowHours: SNOW_HOURS.standard };

/**
 * What it is like outside.
 *
 * @param connection - The host's connection.
 * @param location - Where the house stands.
 * @returns The season, the weather and the snow; the same object until one of them changes.
 */
export function useOutside(connection: HouseConnection, location: Reported<GeoPoint>): Outside {
    const house = useHouse();
    const { readings, snow } = useWeather(connection, house.kind === 'list' ? house.list.weather : NO_WEATHER);
    const season = useNowReading(now => (now ? seasonAt(now.at, location) : undefined));
    const christmas = useNowReading(now => !!now && isChristmas(now.at));
    const weather = readings.condition.kind === 'known' ? readings.condition.value : undefined;

    return useMemo(
        () => ({ ...(season ? { season } : {}), christmas, ...(weather ? { weather } : {}), snow }),
        [season, christmas, weather, snow],
    );
}
