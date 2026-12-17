/**
 * What can be set of a Beet in „Haus einrichten“: its moisture, read as a number or as dry and not dry, and its water.
 *
 * @module widgets/families/house/shared/setup/BedFields
 */
import { Box } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox, OptionalNumberField } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import type { ListedDevice } from '../deviceList';
import { GARDEN_STATES, type BedDevice, type BedMoisture, type GardenStateOf } from '../gardenDevices';
import { dryBelowOf, DRY_BELOW_PERCENT } from '../gardenSituation';
import DataPointField from './DataPointField';
import { isOnlyRated, withMoistureFrom, withMoistureNumber, withMoistureRating, withoutBedPart } from './gardenDraft';
import ReportedNow from './ReportedNow';
import SetupField from './SetupField';
import { useCommon } from './useCommon';
import WaterFields from './WaterFields';

/** The name of each state of the soil above its values (literal keys, complete by type). */
const MOISTURE_LABELS: Readonly<Record<GardenStateOf<'moisture'>, string>> = {
    dry: 'house_setup_state_dry',
    moist: 'house_setup_state_moist',
};

/** What the fields of a Beet share. */
interface BedShared {
    readonly bed: BedDevice;
    /** Changes the Beet; changes under one key are one step to undo. */
    readonly onChange: (change: (current: BedDevice) => BedDevice, coalesceKey?: string) => void;
}

/** How the bound moisture is read: the number below which it is dry, or which of its values mean dry. */
function MoistureReading({
    bed,
    moisture,
    common,
    onChange,
}: BedShared & {
    readonly moisture: BedMoisture;
    readonly common: ioBroker.StateCommon | null;
}): ReactElement {
    const unit = common?.unit?.trim() ?? '';
    const standard = dryBelowOf({}, unit);
    const missing = !moisture.mapping && dryBelowOf(bed, unit) === undefined;
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {!isOnlyRated(common) && (
                <SetupField
                    label={translate('house_setup_moisture_reads')}
                    value={moisture.mapping ? 'rated' : 'number'}
                    options={[
                        ['number', translate('house_setup_moisture_number')],
                        ['rated', translate('house_setup_moisture_rated')],
                    ]}
                    onChange={reads =>
                        onChange(reads === 'rated' ? one => withMoistureRating(one) : one => withMoistureNumber(one))
                    }
                />
            )}
            {moisture.mapping ? (
                <ValueMappingRows
                    name={bed.id}
                    shape={{ keys: GARDEN_STATES.moisture, additions: [] }}
                    labels={MOISTURE_LABELS}
                    missingNotice="house_setup_moisture_assign"
                    object={
                        common && { type: common.type, commonStates: Object.fromEntries(valueListOf(common) ?? []) }
                    }
                    mapping={Object.keys(moisture.mapping).length ? moisture.mapping : undefined}
                    onChange={mapping => onChange(one => withMoistureRating(one, mapping))}
                />
            ) : (
                <Box>
                    <OptionalNumberField
                        label={
                            unit ? translate('house_setup_dry_below_unit', unit) : translate('house_setup_dry_below')
                        }
                        value={moisture.dryBelow}
                        placeholder={standard === undefined ? undefined : String(DRY_BELOW_PERCENT)}
                        placeholderTitle={
                            standard === undefined
                                ? translate('house_setup_dry_below_unset')
                                : translate('house_setup_dry_below_standard', String(DRY_BELOW_PERCENT))
                        }
                        onChange={dryBelow => onChange(one => withMoistureNumber(one, dryBelow), `dryBelow:${bed.id}`)}
                    />
                    {missing && (
                        <InfoBox
                            tone="warning"
                            text={translate('house_setup_dry_below_missing')}
                        />
                    )}
                </Box>
            )}
        </Box>
    );
}

/** Props of {@link BedFields}. */
export interface BedFieldsProps extends BedShared {
    /** The devices of the list. */
    readonly devices: readonly ListedDevice[];
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
}

/**
 * The fields of a Beet.
 *
 * @param props - Component props, see {@link BedFieldsProps}.
 * @param props.bed - The Beet.
 * @param props.devices - The devices of the list.
 * @param props.onChange - Changes it.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @returns The fields.
 */
export default function BedFields({ bed, devices, onChange, connection, theme }: BedFieldsProps): ReactElement {
    const { moisture } = bed;
    const common = useCommon(connection, moisture?.oid ?? '');
    return (
        <>
            <DataPointField
                connection={connection}
                theme={theme}
                label={translate('house_setup_moisture')}
                oid={moisture?.oid}
                without={translate('house_setup_moisture_without')}
                warning={common === null ? translate('house_setup_object_missing') : undefined}
                onChoose={(oid, said) => onChange(one => withMoistureFrom(one, oid, said))}
                onRemove={() => onChange(one => withoutBedPart(one, 'moisture'))}
            >
                {moisture && common !== undefined && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                        <MoistureReading
                            bed={bed}
                            moisture={moisture}
                            common={common}
                            onChange={onChange}
                        />
                        {common && (
                            <ReportedNow
                                connection={connection}
                                device={bed}
                            />
                        )}
                    </Box>
                )}
            </DataPointField>
            <WaterFields
                bed={bed}
                devices={devices}
                onChange={onChange}
                connection={connection}
                theme={theme}
            />
        </>
    );
}
