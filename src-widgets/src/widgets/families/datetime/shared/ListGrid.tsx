/**
 * The fields of a list as its plan lays them out (`widgets/families/datetime/shared/listPlan`): one size for all, filled row by row, with
 * the Haarlinie between them.
 *
 * @module widgets/families/datetime/shared/ListGrid
 * @remarks
 * The grid of the Zeitpunkte and the Weltzeit (ADR-0122 Nachtrag „the lists at little room“): what a field shows stays
 * with the type. The Haarlinie stands in the middle of the gap, 1 px in the Neutralstufe, across between two rows and
 * down between two columns; it runs on over the gap where a field stands beyond it, so the lines of neighbouring fields
 * meet. Around a single field there is none.
 *
 * With a label it is a list for a screen reader, each field an item of it (Spec „Was ein Vorleseprogramm bekommt“):
 * only the fields that stand are read, the Haarlinie is empty and silent.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { ListPlan } from './listPlan';

/** The thickness of the Haarlinie in px: no line below 1 px. */
export const LIST_HAIRLINE = 1;

/** Props of {@link ListGrid}. */
export interface ListGridProps {
    /** How the fields are laid out. */
    readonly plan: Pick<ListPlan<unknown>, 'form' | 'columns' | 'field' | 'gap'>;
    /** One element per field, in the order they are filled. */
    readonly fields: readonly ReactElement[];
    /** A name for the grid, as `data-datetime-<name>`. */
    readonly name: string;
    /** What a screen reader calls the list („Zeitpunkte“, „Orte“); without one the grid is no list. */
    readonly label?: string;
}

/**
 * The fields of a list.
 *
 * @param props - See {@link ListGridProps}.
 * @param props.plan - How they are laid out.
 * @param props.fields - What each shows.
 * @param props.name - The grid's name.
 * @param props.label - What a screen reader calls the list.
 * @returns The grid.
 */
export default function ListGrid({ plan, fields, name, label }: ListGridProps): ReactElement {
    const { hairline } = useNeutralColors();
    const { columns, field, gap, form } = plan;
    const middle = gap / 2 + LIST_HAIRLINE / 2;
    const reach = gap / 2;
    const line = { position: 'absolute', backgroundColor: hairline, pointerEvents: 'none' } as const;

    return (
        <Box
            {...{ [`data-datetime-${name}`]: '' }}
            data-datetime-form={form}
            role={label === undefined ? undefined : 'list'}
            aria-label={label}
            sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${columns}, ${field.width}px)`,
                gridAutoRows: `${field.height}px`,
                gap: `${gap}px`,
                width: '100%',
                height: '100%',
            }}
        >
            {fields.map((content, index) => {
                const column = index % columns;
                const row = Math.floor(index / columns);
                const hasRight = column < columns - 1 && index + 1 < fields.length;
                const hasBelow = index + columns < fields.length;
                return (
                    <Box
                        key={content.key ?? index}
                        role={label === undefined ? undefined : 'listitem'}
                        sx={{ position: 'relative', minWidth: 0, minHeight: 0, display: 'flex' }}
                    >
                        {content}
                        {row > 0 && (
                            <Box
                                data-datetime-hairline="across"
                                sx={{
                                    ...line,
                                    top: -middle,
                                    left: column > 0 ? -reach : 0,
                                    right: hasRight ? -reach : 0,
                                    // A string: MUI reads a number up to 1 as a share of the parent.
                                    height: `${LIST_HAIRLINE}px`,
                                }}
                            />
                        )}
                        {column > 0 && (
                            <Box
                                data-datetime-hairline="down"
                                sx={{
                                    ...line,
                                    left: -middle,
                                    top: row > 0 ? -reach : 0,
                                    bottom: hasBelow ? -reach : 0,
                                    width: `${LIST_HAIRLINE}px`,
                                }}
                            />
                        )}
                    </Box>
                );
            })}
        </Box>
    );
}
