/**
 * The rows that show and change a Wertezuordnung (ADR-0120 „Panel“): one row per neutral value, the
 * switch „Wert umkehren“ for a boolean data point, one row for unit or time format, and an InfoBox
 * while there is no mapping.
 *
 * @module widgets/families/shared/ValueMappingRows
 * @remarks
 * Controlled, and bound to no place: they show the mapping handed in and report the whole next one.
 * Where it is read from and stored is the caller's, as are the neutral values, their labels, what a
 * missing mapping means and the theme, so the rows stand in the attribute panel as well as in a
 * dialog.
 *
 * A neutral value's row is a multiple choice with chips: the device values in stored order (the
 * first is the write value), „nicht vorhanden“ (an empty list) first among the options. With a
 * value list (`commonStates` of the object) the row chooses from it, without one it takes
 * free input; a value is stored in the data point's type (`convertToOidType`, the write chain's
 * conversion). Taking the last chip out takes the neutral value out („noch nicht zugeordnet“); the
 * mapping reported may then hold nothing (`isEmptyMapping`).
 */
import { Autocomplete, Box, FormControlLabel, Switch, TextField } from '@mui/material';
import { useState } from 'react';
import type React from 'react';

import { InfoBox } from '@/core/ui/controls';
import { convertToOidType } from '@/core/state/useValueState';
import { translate } from '@/core/util/translate';
import {
    booleanMapping,
    isInvertedMapping,
    NAMED_TIME_FORMATS,
    UNITS,
    withAddition,
    withNeutralValues,
} from './valueMapping';

import type {
    DeviceValue,
    MappingAdditionValue,
    MappingShape,
    MappingUnit,
    NamedTimeFormat,
    ValueMapping,
} from './valueMapping';
import type { OidType } from '@/types';

/** What the mapped data point says of its values, as far as the rows read it; nothing while it is not known. */
export type MappedObject =
    | {
          /** Its value type (`common.type`). */
          readonly type?: string;
          /** Its value list as label per device value; anything else reads as none. */
          readonly commonStates?: unknown;
      }
    | null
    | undefined;

/** Props of {@link ValueMappingRows}. */
export interface ValueMappingRowsProps<Key extends string> {
    /** What is mapped, unique where it stands: names the block of rows in the document. */
    readonly name: string;
    /** The shape of the mapping. */
    readonly shape: MappingShape<Key>;
    /** The translation key of each neutral value's label. */
    readonly labels: Readonly<Record<Key, string>>;
    /** The translation key of the notice while there is no mapping: it says what then holds. */
    readonly missingNotice: string;
    /** The mapped data point. */
    readonly object: MappedObject;
    /** The mapping to show; `undefined` while there is none. */
    readonly mapping: ValueMapping<Key> | undefined;
    /** Locks every row. */
    readonly disabled?: boolean;
    /** Takes the whole next mapping; it may hold nothing. */
    readonly onChange: (next: ValueMapping<Key>) => void;
}

/** One option of a neutral value's row: „nicht vorhanden“ or a device value. */
type ValueOption =
    { readonly none: true; readonly label: string } | { readonly value: DeviceValue; readonly label: string };

/** The data point's type as the write chain converts to it; none while it is not known. */
const oidTypeOf = (object: MappedObject): OidType | undefined =>
    typeof object?.type === 'string' ? (object.type as OidType) : undefined;

/**
 * A text in the data point's type: the write chain's conversion.
 *
 * @returns The value; `undefined` for a text that is no value of the type (no number).
 */
const asDeviceValue = (text: string, type: OidType | undefined): DeviceValue | undefined =>
    convertToOidType(text, type);

/**
 * The device values a row chooses from: the data point's value list in its type, for a
 * boolean data point without one `true` and `false`.
 *
 * @returns The options; `undefined` for free input.
 */
const deviceOptionsOf = (object: MappedObject): ValueOption[] | undefined => {
    const type = oidTypeOf(object);
    const states = object?.commonStates;
    if (states !== null && typeof states === 'object' && !Array.isArray(states) && Object.keys(states).length > 0) {
        return Object.entries(states as Record<string, unknown>).flatMap(([key, label]) => {
            const value = asDeviceValue(key, type) ?? key;
            return [{ value, label: typeof label === 'string' && label ? label : key }];
        });
    }
    return type === 'boolean' ? [true, false].map(value => ({ value, label: String(value) })) : undefined;
};

/**
 * Whether an option and a chosen value are the same (type included); typed free input arrives as
 * a text before the row converts it.
 */
const sameValue = (a: ValueOption | string, b: ValueOption | string): boolean =>
    typeof a === 'string' || typeof b === 'string'
        ? a === b
        : 'none' in a
          ? 'none' in b
          : !('none' in b) && a.value === b.value;

/** The props a row hands its control. */
type RowProps<Key extends string> = {
    shape: MappingShape<Key>;
    disabled: boolean;
    mapping: ValueMapping<Key> | undefined;
    object: MappedObject;
    commit: (next: ValueMapping<Key>) => void;
};

/**
 * One neutral value's row.
 *
 * @param props - The row.
 * @param props.neutral - Its neutral value.
 * @param props.label - The translation key of its label.
 * @param props.mapping - The current mapping.
 * @param props.object - What its data point says of its values.
 * @param props.disabled - Locks the row.
 * @param props.commit - Stores a new mapping.
 * @returns The labelled multiple choice.
 */
function NeutralRow<Key extends string>({
    neutral,
    label,
    mapping,
    object,
    disabled,
    commit,
}: RowProps<Key> & { neutral: Key; label: string }): React.JSX.Element {
    const type = oidTypeOf(object);
    const deviceOptions = deviceOptionsOf(object);
    const none: ValueOption = { none: true, label: translate('widget_family_zuordnung_nicht_vorhanden') };
    const stored: readonly DeviceValue[] | undefined = mapping?.[neutral];
    const selected: ValueOption[] =
        stored === undefined
            ? []
            : stored.length === 0
              ? [none]
              : stored.map(
                    value =>
                        deviceOptions?.find(option => !('none' in option) && option.value === value) ?? {
                            value,
                            label: String(value),
                        },
                );
    const [input, setInput] = useState('');

    /** Stores the row's device values; `undefined` takes the neutral value out. */
    const store = (values: readonly DeviceValue[] | undefined): void => {
        if (JSON.stringify(values) !== JSON.stringify(stored)) {
            commit(withNeutralValues(mapping, neutral, values));
        }
    };

    /** Adds a typed device value (free input): Enter or leaving the field. */
    const addTyped = (text: string): void => {
        const value = text.trim() ? asDeviceValue(text.trim(), type) : undefined;
        setInput('');
        if (value !== undefined && !(stored ?? []).includes(value)) {
            store([...(stored ?? []), value]);
        }
    };

    const onChange = (
        next: readonly (ValueOption | string)[],
        reason: string,
        option: ValueOption | string | undefined,
    ): void => {
        if (reason === 'createOption' && typeof option === 'string') {
            addTyped(option);
            return;
        }
        if (reason === 'selectOption' && typeof option === 'object' && 'none' in option) {
            store([]);
            return;
        }
        const values = next.flatMap(one => (typeof one === 'string' ? [] : 'none' in one ? [] : [one.value]));
        store(values.length > 0 ? values : undefined);
    };

    return (
        <Box data-neutral-key={neutral}>
            <Autocomplete
                multiple
                disabled={disabled}
                freeSolo={deviceOptions === undefined}
                size="small"
                options={[none, ...(deviceOptions ?? [])]}
                value={selected}
                inputValue={input}
                // Every reason: a chosen option resets the filter text, typed text stays until it is taken.
                onInputChange={(_event, text) => setInput(text)}
                filterSelectedOptions
                getOptionLabel={option => (typeof option === 'string' ? option : option.label)}
                isOptionEqualToValue={sameValue}
                onChange={(_event, next, reason, details) => onChange(next, reason, details?.option)}
                slotProps={{ chip: { size: 'small' } }}
                renderInput={params => (
                    <TextField
                        {...params}
                        variant="standard"
                        label={translate(label)}
                        onBlur={() => deviceOptions === undefined && addTyped(input)}
                    />
                )}
            />
        </Box>
    );
}

/**
 * The switch „Wert umkehren“ of a boolean data point.
 *
 * @param props - The row.
 * @param props.shape - The mapping's shape (with its `trueKey`).
 * @param props.mapping - The current mapping.
 * @param props.disabled - Locks the row.
 * @param props.commit - Stores a new mapping.
 * @returns The labelled switch.
 */
function InvertRow<Key extends string>({ shape, mapping, disabled, commit }: RowProps<Key>): React.JSX.Element {
    return (
        <Box data-invert-value>
            <FormControlLabel
                control={
                    <Switch
                        size="small"
                        disabled={disabled}
                        checked={isInvertedMapping(mapping, shape)}
                        onChange={event => commit(booleanMapping(shape, event.target.checked))}
                    />
                }
                label={translate('widget_family_wert_umkehren')}
            />
        </Box>
    );
}

/** One option of the unit / time format row. */
type AdditionOption = { readonly addition: NonNullable<MappingAdditionValue>; readonly label: string };

/** The label key of each unit (literal keys, complete by type). */
const UNIT_LABELS: Readonly<Record<MappingUnit, string>> = {
    s: 'widget_family_einheit_s',
    min: 'widget_family_einheit_min',
};

/** The label key of each named time format (literal keys, complete by type). */
const TIME_FORMAT_LABELS: Readonly<Record<NamedTimeFormat, string>> = {
    timestamp: 'widget_family_zeitformat_timestamp',
    iso: 'widget_family_zeitformat_iso',
};

/** The named options the addition row offers: units, then named time formats. */
const additionOptionsOf = (shape: MappingShape<string>): AdditionOption[] => [
    ...(shape.additions.includes('einheit')
        ? UNITS.map(unit => ({ addition: { einheit: unit }, label: translate(UNIT_LABELS[unit]) }))
        : []),
    ...(shape.additions.includes('zeitformat')
        ? NAMED_TIME_FORMATS.map(format => ({
              addition: { zeitformat: format },
              label: translate(TIME_FORMAT_LABELS[format]),
          }))
        : []),
];

/** The label key of the addition row: unit, time format, or either. */
const additionLabelOf = (shape: MappingShape<string>): string =>
    shape.additions.length > 1
        ? 'widget_family_zuordnung_einheit_zeitformat'
        : shape.additions[0] === 'einheit'
          ? 'widget_family_zuordnung_einheit'
          : 'widget_family_zuordnung_zeitformat';

/**
 * The row of unit or time format: a choice of the named ones, a pattern as free input where the
 * shape takes a time format.
 *
 * @param props - The row.
 * @param props.shape - The mapping's shape.
 * @param props.mapping - The current mapping.
 * @param props.disabled - Locks the row.
 * @param props.commit - Stores a new mapping.
 * @returns The labelled choice.
 */
function AdditionRow<Key extends string>({ shape, mapping, disabled, commit }: RowProps<Key>): React.JSX.Element {
    const options = additionOptionsOf(shape);
    const takesPattern = shape.additions.includes('zeitformat');
    const current: AdditionOption | string | null =
        options.find(
            option =>
                ('einheit' in option.addition && option.addition.einheit === mapping?.einheit) ||
                ('zeitformat' in option.addition && option.addition.zeitformat === mapping?.zeitformat),
        ) ??
        mapping?.zeitformat ??
        null;
    const shown = current === null ? '' : typeof current === 'string' ? current : current.label;
    const [input, setInput] = useState<string | undefined>(undefined);

    /** Stores a new addition unless it is the current one. */
    const store = (addition: MappingAdditionValue): void => {
        setInput(undefined);
        const next = withAddition(mapping, addition);
        if (next.einheit !== mapping?.einheit || next.zeitformat !== mapping?.zeitformat) {
            commit(next);
        }
    };

    /** Stores a typed pattern: Enter or leaving the field. */
    const storeTyped = (text: string): void => {
        const pattern = text.trim();
        const named = options.find(option => option.label === pattern);
        store(named ? named.addition : pattern ? { zeitformat: pattern } : undefined);
    };

    return (
        <Box data-mapping-addition>
            <Autocomplete
                disabled={disabled}
                freeSolo={takesPattern}
                size="small"
                options={options}
                value={current}
                inputValue={input ?? shown}
                onInputChange={(_event, text, reason) => {
                    if (reason === 'input') {
                        setInput(text);
                    }
                }}
                getOptionLabel={option => (typeof option === 'string' ? option : option.label)}
                isOptionEqualToValue={(option, value) => typeof value !== 'string' && option.label === value.label}
                onChange={(_event, next) =>
                    next === null
                        ? store(undefined)
                        : typeof next === 'string'
                          ? storeTyped(next)
                          : store(next.addition)
                }
                renderInput={params => (
                    <TextField
                        {...params}
                        variant="standard"
                        label={translate(additionLabelOf(shape))}
                        onBlur={() => takesPattern && input !== undefined && storeTyped(input)}
                    />
                )}
            />
        </Box>
    );
}

/**
 * Renders the rows of a Wertezuordnung.
 *
 * @param props - See {@link ValueMappingRowsProps}.
 * @param props.name - What is mapped.
 * @param props.shape - The shape of the mapping.
 * @param props.labels - The label key of each neutral value.
 * @param props.missingNotice - The key of the notice while there is no mapping.
 * @param props.object - The mapped data point.
 * @param props.mapping - The mapping to show.
 * @param props.disabled - Locks every row.
 * @param props.onChange - Takes the next mapping.
 * @returns The rows of the mapping and, while there is none, the InfoBox.
 */
function ValueMappingRows<Key extends string>({
    name,
    shape,
    labels,
    missingNotice,
    object,
    mapping,
    disabled = false,
    onChange,
}: ValueMappingRowsProps<Key>): React.JSX.Element {
    const rowProps: RowProps<Key> = { shape, disabled, mapping, object, commit: onChange };
    const switchable = shape.trueKey !== undefined && object?.type === 'boolean';

    return (
        <Box
            data-value-mapping={name}
            sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}
        >
            {switchable ? (
                <InvertRow {...rowProps} />
            ) : (
                shape.keys.map(neutral => (
                    <NeutralRow
                        key={neutral}
                        neutral={neutral}
                        label={labels[neutral]}
                        {...rowProps}
                    />
                ))
            )}
            {shape.additions.length > 0 && <AdditionRow {...rowProps} />}
            {!mapping && <InfoBox text={translate(missingNotice)} />}
        </Box>
    );
}

export default ValueMappingRows;
