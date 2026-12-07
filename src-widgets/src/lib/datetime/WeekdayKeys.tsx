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
 * lower than {@link CONTROL_EDGE} px. The pill row itself stays as it is: the row lays its columns over the pill
 * row's grid by its marker, and gives each pill its full name and its place in the tab order once React has drawn
 * it, as the pill row offers neither (a deviation the type hands in, ADR-0122 Nachtrag 2026-12-04 Nr. 2, without a
 * change to the shared layer).
 */
import { Box } from '@mui/material';
import { useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactElement } from 'react';

import { translate } from '../translate';
import PillRow from '../widgetFamily/PillRow';
import type { PillSizes } from '../widgetFamily/pillSizes';
import { CONTROL_EDGE } from './controlEdge';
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

/**
 * The room the row needs in a form, for the type's plan: its keys at least {@link CONTROL_EDGE} px wide and high, the
 * pill row's gap between them.
 *
 * @param form - One row, or 4 + 3.
 * @param sizes - The pill row's sizes.
 * @param spacing - One spacing unit of the theme in px.
 * @returns Width and height in px.
 */
export function weekdayKeysNeed(
    form: WeekdayKeysForm,
    sizes: PillSizes,
    spacing: number,
): { width: number; height: number } {
    const columns = COLUMNS[form];
    const rows = Math.ceil(7 / columns);
    const edge = keyEdge(sizes);
    const gap = sizes.rowGapUnits * spacing;
    return { width: columns * edge + (columns - 1) * gap, height: rows * edge + (rows - 1) * gap };
}

/** The keys a press moves the tab stop by, from where it is to where it goes among seven. */
const MOVES: Readonly<Record<string, (index: number) => number>> = {
    ArrowRight: index => (index + 1) % 7,
    ArrowLeft: index => (index + 6) % 7,
    Home: () => 0,
    End: () => 6,
};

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
    const order = weekOrder(start);
    const firstChosen = order.findIndex(day => days.includes(day));
    const [tabStop, setTabStop] = useState<number | undefined>(undefined);
    const current = tabStop ?? Math.max(firstChosen, 0);
    const root = useRef<HTMLDivElement>(null);
    const edge = keyEdge(sizes);

    const keys = (): HTMLButtonElement[] => [
        ...(root.current?.querySelectorAll<HTMLButtonElement>('[data-widget-family-pill]') ?? []),
    ];

    // What the pill row does not offer: each pill's full name and its place in the tab order.
    useLayoutEffect(() => {
        keys().forEach((key, index) => {
            key.setAttribute('aria-label', weekdayName(order[index], lang, 'lang'));
            key.tabIndex = index === current ? 0 : -1;
        });
    });

    const indexOf = (target: EventTarget): number => keys().indexOf(target as HTMLButtonElement);

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
        const move = MOVES[event.key];
        const from = indexOf(event.target);
        if (!move || from < 0) {
            return;
        }
        event.preventDefault();
        const to = move(from);
        setTabStop(to);
        keys()[to]?.focus();
    };

    const onFocus = (event: FocusEvent<HTMLDivElement>): void => {
        const index = indexOf(event.target);
        if (index >= 0) {
            setTabStop(index);
        }
    };

    const toggle = (day: number): void =>
        onChange(days.includes(day) ? days.filter(chosen => chosen !== day) : [...days, day].sort((a, b) => a - b));

    return (
        <Box
            ref={root}
            data-datetime-weekday-keys={form}
            onKeyDown={onKeyDown}
            onFocus={onFocus}
            sx={{
                '& [data-widget-family-pills]': {
                    gridTemplateColumns: `repeat(${COLUMNS[form]}, minmax(${edge}px, 1fr))`,
                },
            }}
        >
            <PillRow
                label={translate('datetime_vorlesen_wochentage')}
                sizes={{ ...sizes, height: edge }}
                locked={locked}
                framedLit
                pills={order.map(day => ({
                    key: String(day),
                    label: weekdayName(day, lang, 'kurz'),
                    active: days.includes(day),
                    onClick: () => toggle(day),
                }))}
            />
        </Box>
    );
}
