/**
 * What can be set of the water of a Beet in „Haus einrichten“: its valve, what waters it, when that ends, what stops it
 * and how long it still runs (ADR-0147).
 *
 * @module widgets/families/house/shared/setup/WaterFields
 * @remarks
 * Guard rail „no water without a safe end“: the switch for it is never on by itself. Why a Beet is not watered, or can
 * not be stopped, says `CommandLack`.
 */
import { Box } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { InfoBox, SliderField, SwitchList, SwitchRow } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { valueListOf } from '@/widgets/families/shared/mappingEncoding';
import ValueMappingRows from '@/widgets/families/shared/ValueMappingRows';
import type { ListedDevice } from '../deviceList';
import type { Lack } from '../gardenCommands';
import {
    GARDEN_STATES,
    TOO_LONG_MINUTES,
    type BedDevice,
    type GardenStateOf,
    type WateringStart,
} from '../gardenDevices';
import CommandField, { CommandValue, writeWarning } from './CommandField';
import CommandLack from './CommandLack';
import DataPointField from './DataPointField';
import DurationFields from './DurationFields';
import {
    isStartOpen,
    lacksForm,
    wateredFor,
    wateringRange,
    withoutBedPart,
    withRemainingAt,
    withSafeEnd,
    withStartAt,
    withStartDurationAt,
    withStartForm,
    withStartValue,
    withStop,
    withStopSaid,
    withValveAt,
    withWrittenDuration,
} from './gardenDraft';
import { lacksValue } from './commandDraft';
import ReportedNow from './ReportedNow';
import SetupField from './SetupField';
import { useCommon } from './useCommon';

/** The name of each state of the valve above its values (literal keys, complete by type). */
const VALVE_LABELS: Readonly<Record<GardenStateOf<'valve'>, string>> = {
    open: 'house_setup_state_valve_open',
    closed: 'house_setup_state_valve_closed',
};

/** The same of the queue of its adapter. */
const QUEUE_LABELS: Readonly<Record<GardenStateOf<'queue'>, string>> = { waiting: 'house_setup_state_waiting' };

/** The forms of a start, in the order they are offered. */
const FORMS: Readonly<Record<WateringStart['form'], string>> = {
    duration: 'house_setup_start_form_duration',
    separate: 'house_setup_start_form_separate',
    open: 'house_setup_start_form_open',
};

/** What keeps the widgets from a command, where its own field does not say it already. */
const LACKS: Readonly<Record<'start' | 'stop', Readonly<Partial<Record<Lack, string>>>>> = {
    start: {
        door: 'house_setup_command_door',
        value: 'house_setup_start_value_wrong',
        duration: 'house_setup_start_no_duration',
        unreported: 'house_setup_start_unreported',
        unsafe: 'house_setup_start_unsafe',
    },
    stop: {
        door: 'house_setup_command_door',
        value: 'house_setup_stop_value_wrong',
        standing: 'house_setup_stop_standing',
    },
};

/** Props of {@link WaterFields}. */
export interface WaterFieldsProps {
    readonly bed: BedDevice;
    /** The devices of the list: one of them may be a lock on the same data point. */
    readonly devices: readonly ListedDevice[];
    /** Changes the Beet; changes under one key are one step to undo. */
    readonly onChange: (change: (current: BedDevice) => BedDevice, coalesceKey?: string) => void;
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
}

/** From when on water runs too long, with what comes of it. */
function TooLongField({ bed, onChange }: Pick<WaterFieldsProps, 'bed' | 'onChange'>): ReactElement {
    const { tooLongAfter } = bed;
    const { min, max } = TOO_LONG_MINUTES;
    const watered = wateredFor(bed);
    return (
        <Box>
            <SliderField
                label={translate('house_setup_too_long')}
                value={tooLongAfter}
                min={min}
                max={max}
                onChange={next => onChange(one => ({ ...one, tooLongAfter: next }), `tooLong:${bed.id}`)}
            />
            <InfoBox text={translate('house_setup_too_long_note')} />
            {watered !== undefined && watered >= tooLongAfter && (
                <InfoBox
                    tone="warning"
                    text={translate('house_setup_too_long_watered', String(watered))}
                />
            )}
        </Box>
    );
}

/** The valve: the data point that reports it, what its values mean and what it reports right now. */
function ValveField({ bed, onChange, connection, theme }: WaterFieldsProps): ReactElement {
    const { valve } = bed;
    const common = useCommon(connection, valve?.oid ?? '');
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_valve')}
            oid={valve?.oid}
            without={translate('house_setup_valve_without')}
            warning={common === null ? translate('house_setup_object_missing') : undefined}
            onChoose={oid => onChange(one => withValveAt(one, oid))}
            onRemove={() => onChange(one => withoutBedPart(one, 'valve'))}
        >
            {valve && common !== undefined && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <ValueMappingRows
                        name={`${bed.id}-valve`}
                        shape={{ keys: GARDEN_STATES.valve, additions: [] }}
                        labels={VALVE_LABELS}
                        missingNotice="house_setup_valve_assign"
                        object={
                            common && {
                                type: common.type,
                                commonStates: Object.fromEntries(valueListOf(common) ?? []),
                            }
                        }
                        mapping={valve.mapping}
                        onChange={mapping => onChange(one => withValveAt(one, valve.oid, mapping))}
                    />
                    {common && (
                        <ReportedNow
                            connection={connection}
                            device={bed}
                            part="valve"
                        />
                    )}
                    <TooLongField
                        bed={bed}
                        onChange={onChange}
                    />
                </Box>
            )}
        </DataPointField>
    );
}

/**
 * What an adapter that waters one after the other says of that. Only the search binds it, so nobody is asked for it who
 * has no such adapter.
 */
function QueueField({
    bed,
    queue,
    onChange,
    connection,
    theme,
}: WaterFieldsProps & { readonly queue: NonNullable<BedDevice['queue']> }): ReactElement {
    const common = useCommon(connection, queue.oid);
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_queue')}
            oid={queue.oid}
            without=""
            warning={common === null ? translate('house_setup_object_missing') : undefined}
            onChoose={oid => onChange(one => ({ ...one, queue: { oid } }))}
            onRemove={() => onChange(one => withoutBedPart(one, 'queue'))}
        >
            <ValueMappingRows
                name={`${bed.id}-queue`}
                shape={{ keys: GARDEN_STATES.queue, additions: [] }}
                labels={QUEUE_LABELS}
                missingNotice="house_setup_queue_assign"
                object={common && { type: common.type, commonStates: Object.fromEntries(valueListOf(common) ?? []) }}
                mapping={queue.mapping}
                onChange={mapping => onChange(one => ({ ...one, queue: { oid: queue.oid, mapping } }))}
            />
            <InfoBox text={translate('house_setup_queue_note')} />
        </DataPointField>
    );
}

/** The data point a duration of its own is written to. */
function DurationPointField({ bed, onChange, connection, theme }: WaterFieldsProps): ReactElement | null {
    const duration = bed.start?.form === 'separate' ? bed.start.duration : undefined;
    const common = useCommon(connection, duration?.oid ?? '');
    return duration ? (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_watering_duration')}
            oid={duration.oid || undefined}
            without={translate('house_setup_watering_duration_without')}
            warning={writeWarning(common)}
            onChoose={(oid, said) => onChange(one => withStartDurationAt(one, oid, said))}
            onRemove={() => onChange(one => withStartDurationAt(one, undefined))}
        >
            {common !== undefined && (
                <DurationFields
                    duration={duration}
                    common={common}
                    onChange={change => onChange(one => withWrittenDuration(one, change))}
                />
            )}
        </DataPointField>
    ) : null;
}

/** What waters the Beet: the data point, the form of its duration and what is written. */
function StartField({ bed, onChange, connection, theme }: WaterFieldsProps): ReactElement {
    const { start } = bed;
    const common = useCommon(connection, start?.oid ?? '');
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_start')}
            oid={start?.oid}
            without={translate('house_setup_start_without')}
            warning={writeWarning(common)}
            onChoose={(oid, said) => onChange(one => withStartAt(one, oid, said))}
            onRemove={() => onChange(one => withoutBedPart(one, 'start'))}
        >
            {start && common !== undefined && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <SetupField
                        label={translate('house_setup_start_form')}
                        value={start.form}
                        options={Object.entries(FORMS).map(([form, name]) => [form, translate(name)])}
                        onChange={form =>
                            onChange(one => withStartForm(one, form as WateringStart['form'], common ?? undefined))
                        }
                    />
                    {start.form === 'duration' ? (
                        <DurationFields
                            duration={start.duration}
                            common={common}
                            onChange={change => onChange(one => withWrittenDuration(one, change))}
                        />
                    ) : (
                        <Box>
                            <CommandValue
                                label={translate('house_setup_start_value')}
                                command={start}
                                common={common}
                                onChange={value => onChange(one => withStartValue(one, value), `startValue:${bed.id}`)}
                            />
                        </Box>
                    )}
                </Box>
            )}
        </DataPointField>
    );
}

/** How long it is watered and that this ends, once it is said what is written. */
function EndFields({ bed, devices, onChange, connection }: WaterFieldsProps): ReactElement | null {
    const { start } = bed;
    if (!start || isStartOpen(start)) {
        return null;
    }
    const range = start.form === 'open' ? undefined : wateringRange(start.duration);
    return (
        <>
            {range && (
                <SliderField
                    label={translate('house_setup_watering_minutes')}
                    value={wateredFor(bed) ?? range.min}
                    {...range}
                    onChange={next => onChange(one => ({ ...one, minutes: next }), `minutes:${bed.id}`)}
                />
            )}
            <Box>
                <SwitchList>
                    <SwitchRow
                        label={translate('house_setup_safe_end')}
                        checked={!!start.ends}
                        onChange={isSafe => onChange(one => withSafeEnd(one, isSafe))}
                    />
                </SwitchList>
                <InfoBox
                    text={translate(
                        start.ends === 'adapter'
                            ? 'house_setup_safe_end_adapter'
                            : range
                              ? 'house_setup_safe_end_check'
                              : 'house_setup_safe_end_check_open',
                    )}
                />
                <CommandLack
                    device={bed}
                    devices={devices}
                    connection={connection}
                    commandOf={({ beds }) => beds[0]?.start}
                    says={LACKS.start}
                />
            </Box>
        </>
    );
}

/** What stops the water. */
function StopField({ bed, devices, onChange, connection, theme }: WaterFieldsProps): ReactElement {
    const { start, stop } = bed;
    // Also without such a duration: the widgets do not stop then, and here it can be taken back.
    const resets = start?.form === 'separate' || !!stop?.resetsDuration;
    return (
        <CommandField
            connection={connection}
            theme={theme}
            name={`${bed.id}-stop`}
            label={translate('house_setup_stop')}
            valueLabel={translate('house_setup_stop_value')}
            command={stop}
            without={translate('house_setup_stop_without')}
            onChange={(command, coalesceKey) => onChange(one => withStop(one, command), coalesceKey)}
            onRemove={() => onChange(one => withoutBedPart(one, 'stop'))}
        >
            {stop && (
                <>
                    {!lacksValue(stop) && (
                        <CommandLack
                            device={bed}
                            devices={devices}
                            connection={connection}
                            commandOf={({ beds }) => beds[0]?.stop}
                            says={LACKS.stop}
                        />
                    )}
                    <SwitchList sx={{ mt: 1 }}>
                        <SwitchRow
                            label={translate('house_setup_stops_all')}
                            checked={!!stop.stopsAll}
                            onChange={isSo => onChange(one => withStopSaid(one, 'stopsAll', isSo))}
                        />
                        {resets && (
                            <SwitchRow
                                label={translate('house_setup_resets_duration')}
                                checked={!!stop.resetsDuration}
                                onChange={isSo => onChange(one => withStopSaid(one, 'resetsDuration', isSo))}
                            />
                        )}
                    </SwitchList>
                    {resets && <InfoBox text={translate('house_setup_resets_duration_note')} />}
                </>
            )}
        </CommandField>
    );
}

/** How long the water still runs. */
function RemainingField({ bed, onChange, connection, theme }: WaterFieldsProps): ReactElement {
    const { remaining } = bed;
    const common = useCommon(connection, remaining?.oid ?? '');
    return (
        <DataPointField
            connection={connection}
            theme={theme}
            label={translate('house_setup_remaining')}
            oid={remaining?.oid}
            without={translate('house_setup_remaining_without')}
            warning={common === null ? translate('house_setup_object_missing') : undefined}
            onChoose={(oid, said) => onChange(one => withRemainingAt(one, oid, said))}
            onRemove={() => onChange(one => withoutBedPart(one, 'remaining'))}
        >
            {remaining && common !== undefined && (
                <Box>
                    <SetupField
                        label={translate('house_setup_remaining_form')}
                        value={lacksForm(remaining) ? '' : remaining.form}
                        options={[
                            ['s', translate('widget_family_einheit_s')],
                            ['min', translate('widget_family_einheit_min')],
                            ['clock', translate('house_setup_remaining_clock')],
                        ]}
                        onChange={form =>
                            onChange(one => ({
                                ...one,
                                remaining: { oid: remaining.oid, form: form as typeof remaining.form },
                            }))
                        }
                    />
                    {lacksForm(remaining) && (
                        <InfoBox
                            tone="warning"
                            text={translate('house_setup_remaining_form_missing')}
                        />
                    )}
                </Box>
            )}
        </DataPointField>
    );
}

/**
 * The fields.
 *
 * @param props - Component props, see {@link WaterFieldsProps}.
 * @returns The fields.
 */
export default function WaterFields(props: WaterFieldsProps): ReactElement {
    return (
        <>
            <ValveField {...props} />
            {props.bed.queue && (
                <QueueField
                    {...props}
                    queue={props.bed.queue}
                />
            )}
            <StartField {...props} />
            <DurationPointField {...props} />
            <EndFields {...props} />
            <StopField {...props} />
            <RemainingField {...props} />
        </>
    );
}
