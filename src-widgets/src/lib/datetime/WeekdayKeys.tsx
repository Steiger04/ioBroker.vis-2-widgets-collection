/**
 * The Wochentag keys (ADR-0132, ADR-0136 no. 6, 9; ADR-0138 no. 3): which days a Tageszeit holds, toggled on the
 * shared pill row, for the Wecker and the Zeitraum.
 *
 * @module lib/datetime/WeekdayKeys
 * @remarks
 * Seven toggles in the order of the Wochenbeginn (`lib/datetime/weekdays`), each with the short name without its dot
 * and the full name as its accessible name, `aria-pressed` while chosen. A chosen key takes the Bedienakzent's
 * border and tint, the others the Neutralstufe (the pill row with its frame of the lit pill). The row is one tab
 * stop: the arrows wander round it and take the tab stop along, Home and End go to its ends, Space and Enter toggle
 * as a button does. A lock for a while takes `aria-disabled` and keeps the focus. The last day may go too: the row
 * reports the empty set, and what it writes is the caller's (`writeWeekdays`, after the Schreibkette's rest).
 *
 * In one row or as 4 + 3 (the type's plan picks the form by {@link weekdayKeysNeed}); a key is never narrower or
 * lower than {@link CONTROL_EDGE} px. Full names, the one tab stop and the columns are the pill row's own optional
 * inputs.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { translate } from '../translate';
import PillRow from '../widgetFamily/PillRow';
import type { PillSizes } from '../widgetFamily/pillSizes';
import { CONTROL_EDGE } from './controlEdge';
import { STELLWERT_LABELS } from './stellwertFields';
import { weekdayName, weekOrder } from './weekdays';

/** One row of seven, or four above three. */
export type WeekdayKeysForm = 'row' | 'split';

/** Props of {@link WeekdayKeys}. */
export interface WeekdayKeysProps {
    /** The chosen days, 0 = Sunday; none chosen (also while nothing readable is set) is empty. */
    readonly days: readonly number[];
    /** The Wochenbeginn, 0 = Sunday. */
    readonly start: number;
    /** The language of the widget. */
    readonly lang: string;
    /** The pill row's sizes, from the type's plan. */
    readonly sizes: PillSizes;
    /** One row, or 4 + 3. */
    readonly form: WeekdayKeysForm;
    /** A lock for a while (loading, a sequence running): `aria-disabled`, the focus stays, no toggle. */
    readonly locked?: boolean;
    /** A toggle: the chosen days after it, ascending; the empty set when the last day went. */
    readonly onChange: (days: number[]) => void;
}

/** The columns of a form. */
const COLUMNS: Readonly<Record<WeekdayKeysForm, number>> = { row: 7, split: 4 };

/** The edge of a key at these sizes: never below {@link CONTROL_EDGE}. */
const keyEdge = (sizes: PillSizes): number => Math.max(CONTROL_EDGE, sizes.height);

/** The frame of a key on each side, in px: the pill row's line (`PillRow`, `border: 1`). */
const KEY_FRAME = 1;

/**
 * The room the row needs in a form, for the type's plan: its keys at least {@link CONTROL_EDGE} px wide and high and
 * wide enough for the longest short name with the pill's padding and frame, the pill row's gap between them.
 *
 * @param form - One row, or 4 + 3.
 * @param sizes - The pill row's sizes.
 * @param spacing - One spacing unit of the theme in px.
 * @param name - The longest short name of a day in em of the pill's font; none: not counted.
 * @returns Width and height in px.
 */
export function weekdayKeysNeed(
    form: WeekdayKeysForm,
    sizes: PillSizes,
    spacing: number,
    name = 0,
): { width: number; height: number } {
    const columns = COLUMNS[form];
    const rows = Math.ceil(7 / columns);
    const edge = keyEdge(sizes);
    const width = Math.max(edge, name * sizes.font + 2 * (sizes.padUnits * spacing + KEY_FRAME));
    const gap = sizes.rowGapUnits * spacing;
    return { width: columns * width + (columns - 1) * gap, height: rows * edge + (rows - 1) * gap };
}

/**
 * The Wochentag keys.
 *
 * @param props - See {@link WeekdayKeysProps}.
 * @param props.days - The chosen days.
 * @param props.start - The Wochenbeginn.
 * @param props.lang - The language.
 * @param props.sizes - The pill row's sizes.
 * @param props.form - One row, or 4 + 3.
 * @param props.locked - Locked for a while.
 * @param props.onChange - A toggle.
 * @returns The row.
 */
export default function WeekdayKeys({
    days,
    start,
    lang,
    sizes,
    form,
    locked = false,
    onChange,
}: WeekdayKeysProps): ReactElement {
    const edge = keyEdge(sizes);

    const toggle = (day: number): void =>
        onChange(days.includes(day) ? days.filter(chosen => chosen !== day) : [...days, day].sort((a, b) => a - b));

    return (
        <Box data-datetime-weekday-keys={form}>
            <PillRow
                label={translate(STELLWERT_LABELS.wochentage)}
                sizes={{ ...sizes, height: edge }}
                locked={locked}
                framedLit
                roving
                columns={COLUMNS[form]}
                columnMin={edge}
                pills={weekOrder(start).map(day => ({
                    key: String(day),
                    label: weekdayName(day, lang, 'kurz'),
                    name: weekdayName(day, lang, 'lang'),
                    active: days.includes(day),
                    onClick: () => toggle(day),
                }))}
            />
        </Box>
    );
}
