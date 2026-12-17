/**
 * Whether it rains on the garden, by the weather of the device list.
 *
 * @module widgets/families/house/shared/useRain
 * @remarks
 * The weather is followed apart from the devices, as everywhere in the family (`useWeather`): one that does not answer
 * holds nothing up. Nobody follows it without a Beet to be watered. Rain is only what the weather data point says by its
 * Wertezuordnung; whatever it leaves open is no rain, and nothing is kept from being watered.
 */
import { useMemo } from 'react';

import { SNOW_HOURS, type DeviceList } from './deviceList';
import type { HouseConnection } from './houseWatch';
import { useAnswers } from './useAnswers';
import { weatherReadings } from './weather';

/**
 * Whether it rains on the Beete of a list.
 *
 * @param connection - The host's connection.
 * @param list - The list; `undefined` without one.
 * @returns Whether it does; never without a Beet.
 */
export function useRain(connection: HouseConnection, list: DeviceList | undefined): boolean {
    const condition = list?.devices.some(({ kind }) => kind === 'bed') ? list.weather.condition : undefined;
    const { reports } = useAnswers(connection, [condition?.oid]);
    return useMemo(() => {
        const read = weatherReadings({ condition, snowHours: SNOW_HOURS.standard }, reports).condition;
        return read.kind === 'known' && read.value === 'rain';
    }, [condition, reports]);
}
