/**
 * The card „Jahreszeit und Wetter“ of „Haus einrichten“: the data points the picture takes the weather and the snow
 * from, how long snow stays, and what the picture makes of them right now.
 *
 * @module widgets/families/house/shared/setup/WeatherCard
 * @remarks
 * Nothing is guessed: a data point that does not say what its values or its numbers mean is asked for, and the card
 * says what the picture shows until then. It reads the weather of the working copy the way the pictures do
 * (`useWeather`).
 */
import { Box } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox, SliderField } from '@/core/ui/controls';
import SectionCard from '@/core/ui/SectionCard';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import { useNowReading } from '@/widgets/families/shared/now';
import { isEmptyMapping } from '@/widgets/families/shared/valueMapping';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import {
    SNOW_DEPTH_UNITS,
    SNOW_HOURS,
    WEATHER_STATES,
    type DeviceList,
    type HouseWeather,
    type SnowDepthUnit,
    type WeatherState,
} from '../deviceList';
import { useHouseLocation } from '../houseLocation';
import { SEASON_TEXTS, WEATHER_TEXTS } from '../outsideTexts';
import { seasonAt } from '../season';
import { useWeather, type WeatherAround } from '../useWeather';
import type { Told } from '../weather';
import DataPointField from './DataPointField';
import { withWeather, withWeatherFrom } from './houseDraft';
import SetupField from './SetupField';
import { useCommon } from './useCommon';
import type { EditHouse } from './useHouseSetup';

/** The key of each weather's name above its values (literal keys, complete by type). */
const WEATHER_LABELS: Readonly<Record<WeatherState, string>> = {
    clear: 'house_setup_weather_clear',
    clouds: 'house_setup_weather_clouds',
    rain: 'house_setup_weather_rain',
    snow: 'house_setup_weather_snow',
    hail: 'house_setup_weather_hail',
};

/** What keeps each of the settings from counting; none where nothing does. */
interface Warnings {
    readonly condition?: string;
    readonly snowDepth?: string;
    readonly outdoorTemperature?: string;
    readonly snowHours?: string;
}

/** The warning for a data point that says nothing, or nothing that can be read. */
function warningOf(told: Told<unknown>, silent: string, unclear: string): string | undefined {
    return told.kind === 'silent'
        ? translate(silent)
        : told.kind === 'unclear'
          ? translate(unclear, String(told.value))
          : undefined;
}

/** What keeps the settings from counting right now. */
function warningsOf(weather: HouseWeather, around: WeatherAround): Warnings {
    const { readings, recorded, recordingFailed, asksUnit } = around;
    const { condition, snowDepth, temperature } = readings;
    // Only then is there anything to learn from what was recorded.
    const needsRecording =
        condition.kind !== 'unbound' &&
        temperature.kind !== 'unbound' &&
        snowDepth.kind !== 'known' &&
        snowDepth.kind !== 'pending' &&
        weather.snowHours > 0;
    return {
        condition: warningOf(condition, 'house_setup_weather_silent', 'house_setup_weather_unassigned'),
        snowDepth:
            asksUnit && !weather.snowDepthUnit
                ? translate('house_setup_snow_depth_unit_missing')
                : warningOf(snowDepth, 'house_setup_snow_depth_silent', 'house_setup_snow_depth_unclear'),
        // A snow depth does without it.
        outdoorTemperature:
            snowDepth.kind === 'known'
                ? undefined
                : warningOf(temperature, 'house_setup_outdoor_silent', 'house_setup_outdoor_unclear'),
        snowHours: !needsRecording
            ? undefined
            : recorded === false
              ? translate('house_setup_weather_unrecorded')
              : recordingFailed
                ? translate('house_setup_weather_recording_failed')
                : undefined,
    };
}

/** Props of {@link WeatherCard}. */
export interface WeatherCardProps {
    readonly list: DeviceList;
    readonly edit: EditHouse;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
}

/**
 * The card „Jahreszeit und Wetter“.
 *
 * @param props - Component props, see {@link WeatherCardProps}.
 * @param props.list - The working copy.
 * @param props.list.weather - Its weather.
 * @param props.edit - Changes it.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @returns The card.
 */
export default function WeatherCard({ list: { weather }, edit, connection, theme }: WeatherCardProps): ReactElement {
    const { condition, snowDepth, snowDepthUnit, outdoorTemperature, snowHours } = weather;
    const location = useHouseLocation(connection);
    const season = useNowReading(now => (now ? seasonAt(now.at, location) : undefined));
    const around = useWeather(connection, weather);
    const common = useCommon(connection, condition?.oid ?? '');
    const warnings = warningsOf(weather, around);

    const { readings, snow, asksUnit } = around;
    const shown = [
        ...(season ? [SEASON_TEXTS[season]] : []),
        ...(readings.condition.kind === 'known' ? [WEATHER_TEXTS[readings.condition.value]] : []),
        ...(snow ? ['house_schnee_liegt'] : []),
    ];
    const change = (next: (current: HouseWeather) => HouseWeather, coalesceKey?: string): void =>
        edit(house => withWeather(house, next), coalesceKey);

    return (
        <SectionCard
            title={translate('house_setup_weather')}
            summary={shown.map(key => translate(key)).join(', ')}
            issueCount={Object.values(warnings).filter(Boolean).length}
        >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {location !== undefined && (
                    <InfoBox
                        tone={location ? 'info' : 'warning'}
                        text={translate(location ? 'house_setup_season_note' : 'house_ohne_standort')}
                    />
                )}
                <DataPointField
                    connection={connection}
                    theme={theme}
                    label={translate('house_setup_weather_condition')}
                    oid={condition?.oid}
                    without={translate('house_setup_weather_without')}
                    warning={warnings.condition}
                    onChoose={(oid, said) => change(current => withWeatherFrom(current, oid, said))}
                    onRemove={() => change(({ condition: _before, ...rest }) => rest)}
                >
                    {condition && common !== undefined && (
                        <ValueMappingRows
                            name="weather"
                            shape={{ keys: WEATHER_STATES, additions: [] }}
                            labels={WEATHER_LABELS}
                            missingNotice="house_setup_weather_assign"
                            object={
                                common && {
                                    type: common.type,
                                    commonStates: Object.fromEntries(valueListOf(common) ?? []),
                                }
                            }
                            mapping={condition.mapping}
                            onChange={mapping =>
                                change(current => ({
                                    ...current,
                                    condition: {
                                        oid: condition.oid,
                                        ...(isEmptyMapping(mapping) ? {} : { mapping }),
                                    },
                                }))
                            }
                        />
                    )}
                </DataPointField>
                <DataPointField
                    connection={connection}
                    theme={theme}
                    label={translate('house_setup_snow_depth')}
                    oid={snowDepth}
                    without={translate('house_setup_snow_depth_without')}
                    warning={warnings.snowDepth}
                    onChoose={oid =>
                        change(({ snowDepthUnit: _before, ...current }) => ({ ...current, snowDepth: oid }))
                    }
                    onRemove={() => change(({ snowDepth: _before, snowDepthUnit: _unit, ...rest }) => rest)}
                >
                    {asksUnit && (
                        <SetupField
                            label={translate('house_setup_snow_depth_unit')}
                            value={snowDepthUnit ?? ''}
                            options={SNOW_DEPTH_UNITS.map(unit => [unit, unit])}
                            onChange={unit => change(current => ({ ...current, snowDepthUnit: unit as SnowDepthUnit }))}
                        />
                    )}
                </DataPointField>
                <DataPointField
                    connection={connection}
                    theme={theme}
                    label={translate('house_setup_outdoor')}
                    oid={outdoorTemperature}
                    without={translate('house_setup_outdoor_without')}
                    warning={warnings.outdoorTemperature}
                    onChoose={oid => change(current => ({ ...current, outdoorTemperature: oid }))}
                    onRemove={() => change(({ outdoorTemperature: _before, ...rest }) => rest)}
                />
                <Box>
                    <SliderField
                        label={translate('house_setup_snow_hours')}
                        value={snowHours}
                        min={SNOW_HOURS.min}
                        max={SNOW_HOURS.max}
                        onChange={hours => change(current => ({ ...current, snowHours: hours }), 'snowHours')}
                    />
                    <InfoBox text={translate('house_setup_snow_hours_note')} />
                    {warnings.snowHours && (
                        <InfoBox
                            tone="warning"
                            text={warnings.snowHours}
                        />
                    )}
                </Box>
            </Box>
        </SectionCard>
    );
}
