/**
 * What can be set of a Regentonne in „Haus einrichten“: the data point of its level, and what that one reports when the
 * Regentonne is empty and when it is full.
 *
 * @module widgets/families/house/shared/setup/BarrelFields
 * @remarks
 * Many sensors measure how far away the water is, or how deep: the two values make a percentage of it, whichever of them
 * is the larger. They belong to their data point, so another one starts without them.
 */
import { Box } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { FieldGrid, InfoBox, OptionalNumberField } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { rangeOf } from '../barrelSituation';
import { PERCENT } from '../deviceReports';
import type { BarrelDevice } from '../gardenDevices';
import DataPointField from './DataPointField';
import ReportedNow from './ReportedNow';
import { useCommon } from './useCommon';

type Level = NonNullable<BarrelDevice['level']>;

/** One of the two values a level is converted with. */
type End = keyof Omit<Level, 'oid'>;

/** The captions of the two values, without and with the unit of the data point (literal keys, complete by type). */
const ENDS: Readonly<Record<End, readonly [plain: string, inUnit: string]>> = {
    empty: ['house_setup_level_empty', 'house_setup_level_empty_unit'],
    full: ['house_setup_level_full', 'house_setup_level_full_unit'],
};

/** The level with one of its two values changed; `undefined` takes it out. */
function withEnd(level: Level, end: End, value: number | undefined): Level {
    const { [end]: _before, ...rest } = level;
    return value === undefined ? rest : { ...rest, [end]: value };
}

/** What is to be said of the two values as they stand. */
function rangeNote(level: Level, unit: string): ReactElement | null {
    if (rangeOf(level)) {
        return null;
    }
    const isBegun = level.empty !== undefined || level.full !== undefined;
    return isBegun || unit !== PERCENT ? (
        <InfoBox
            tone="warning"
            text={translate(isBegun ? 'house_setup_level_incomplete' : 'house_setup_level_missing')}
        />
    ) : (
        <InfoBox text={translate('house_setup_level_note')} />
    );
}

/** Props of {@link BarrelFields}. */
export interface BarrelFieldsProps {
    readonly barrel: BarrelDevice;
    /** Changes the Regentonne; changes under one key are one step to undo. */
    readonly onChange: (change: (current: BarrelDevice) => BarrelDevice, coalesceKey?: string) => void;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
}

/**
 * The fields of a Regentonne.
 *
 * @param props - Component props, see {@link BarrelFieldsProps}.
 * @param props.barrel - The Regentonne.
 * @param props.onChange - Changes it.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @returns The fields.
 */
export default function BarrelFields({ barrel, onChange, connection, theme }: BarrelFieldsProps): ReactElement {
    const { level } = barrel;
    const common = useCommon(connection, level?.oid ?? '');
    const unit = common?.unit?.trim() ?? '';
    const endField = (end: End, { [end]: value }: Level): ReactElement => {
        const [plain, inUnit] = ENDS[end];
        return (
            <OptionalNumberField
                label={unit ? translate(inUnit, unit) : translate(plain)}
                value={value}
                placeholderTitle={translate('house_setup_dry_below_unset')}
                onChange={next =>
                    onChange(
                        one => (one.level ? { ...one, level: withEnd(one.level, end, next) } : one),
                        `${end}:${barrel.id}`,
                    )
                }
            />
        );
    };
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_level')}
            oid={level?.oid}
            without={translate('house_setup_level_without')}
            warning={common === null ? translate('house_setup_object_missing') : undefined}
            onChoose={oid => onChange(one => ({ ...one, level: { oid } }))}
            onRemove={() => onChange(({ level: _before, ...rest }) => rest)}
        >
            {level && common !== undefined && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box>
                        <FieldGrid>
                            {endField('empty', level)}
                            {endField('full', level)}
                        </FieldGrid>
                        {common && rangeNote(level, unit)}
                    </Box>
                    {common && (
                        <ReportedNow
                            connection={connection}
                            device={barrel}
                        />
                    )}
                </Box>
            )}
        </DataPointField>
    );
}
