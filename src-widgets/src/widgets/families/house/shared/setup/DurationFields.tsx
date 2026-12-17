/**
 * How a duration is written to its data point: in which unit, and as a number or as text.
 *
 * @module widgets/families/house/shared/setup/DurationFields
 * @remarks
 * Names no device. What the object of the data point says is not asked for again: the unit is, where it has none, and
 * number or text, where it takes both.
 */
import type { ReactElement } from 'react';

import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import type { WrittenDuration } from '../gardenDevices';
import { lacksUnit, writtenDurationOf } from './commandDraft';
import SetupField from './SetupField';

/** Props of {@link DurationFields}. */
export interface DurationFieldsProps {
    readonly duration: WrittenDuration;
    /** The `common` of its data point; `null` without one. */
    readonly common: ioBroker.StateCommon | null;
    readonly onChange: (change: Pick<WrittenDuration, 'unit'> | Pick<WrittenDuration, 'written'>) => void;
}

/**
 * The fields.
 *
 * @param props - Component props, see {@link DurationFieldsProps}.
 * @param props.duration - How the duration is written.
 * @param props.common - The `common` of its data point.
 * @param props.onChange - Changes it.
 * @returns The fields; none where the object says everything.
 */
export default function DurationFields({ duration, common, onChange }: DurationFieldsProps): ReactElement {
    const said = writtenDurationOf(common ?? undefined);
    const isOpen = lacksUnit(duration);
    const asksUnit = lacksUnit(said) || said.unit !== duration.unit;
    const asksWritten = common?.type !== 'number' && common?.type !== 'string';
    return (
        <>
            {asksUnit && (
                <SetupField
                    label={translate('house_setup_duration_unit')}
                    value={isOpen ? '' : duration.unit}
                    options={[
                        ['s', translate('widget_family_einheit_s')],
                        ['min', translate('widget_family_einheit_min')],
                    ]}
                    onChange={unit => onChange({ unit: unit as WrittenDuration['unit'] })}
                />
            )}
            {isOpen && (
                <InfoBox
                    tone="warning"
                    text={translate('house_setup_duration_unit_missing')}
                />
            )}
            {asksWritten && (
                <SetupField
                    label={translate('house_setup_duration_written')}
                    value={duration.written}
                    options={[
                        ['number', translate('house_setup_moisture_number')],
                        ['text', translate('house_setup_duration_text')],
                    ]}
                    onChange={written => onChange({ written: written as WrittenDuration['written'] })}
                />
            )}
        </>
    );
}
