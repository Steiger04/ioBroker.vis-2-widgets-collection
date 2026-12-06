/**
 * The rows of the Zeitpunkte as their plan lays them out, or the Ruhetext of an empty list.
 *
 * @module DateTimePointsCollectionWidget/PointsList
 * @remarks
 * Fields of one size, filled row by row; in a Liste the name stands beside the value, in a Raster above it. The name
 * in the Werttext ends with an ellipsis, the value is never shortened. Nothing here reads „now“: only the values do.
 */
import { Box, Typography, useTheme } from '@mui/material';
import { memo, type ReactElement } from 'react';

import type { ListPlan } from '../lib/datetime/listPlan';
import type { TimeText } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
import { neutralColors } from '../lib/widgetFamily/neutralColors';
import type { TextWidths } from '../lib/widgetFamily/stageChoice';
import type { PointRow } from './pointRows';
import { NAME_GAP, NAME_LEAST, POINT_FONTS, type PointParts } from './pointsPlan';
import PointValue from './PointValue';

/** Props of {@link PointsList}. */
export interface PointsListProps {
    readonly plan: ListPlan<PointParts>;
    /** The rows in the order they are shown. */
    readonly rows: readonly PointRow[];
    readonly lang: string;
    readonly textWidths: TextWidths<Extract<TimeText, 'digit' | 'digitLeft' | 'digitRight'>>;
}

/**
 * The rows of a plan.
 *
 * @param props - See {@link PointsListProps}.
 * @param props.plan - How they are laid out.
 * @param props.rows - The rows.
 * @param props.lang - The language.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @returns The rows.
 */
function PointsList({ plan, rows, lang, textWidths }: PointsListProps): ReactElement {
    const { label } = neutralColors(useTheme());
    const nameFont = POINT_FONTS.name * plan.scale;
    const lying = plan.form === 'liste';
    const name = (text: string): ReactElement => (
        <Typography
            variant="inherit"
            data-datetime-name=""
            sx={{
                fontSize: nameFont,
                lineHeight: POINT_FONTS.nameLine,
                minWidth: NAME_LEAST * plan.scale,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flex: lying ? '1 1 0' : undefined,
            }}
        >
            {text}
        </Typography>
    );

    return (
        <Box
            data-datetime-points=""
            data-datetime-form={plan.form}
            sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${plan.columns}, minmax(0, 1fr))`,
                gridAutoRows: `${plan.field.height}px`,
                gap: `${plan.gap}px`,
                width: '100%',
            }}
        >
            {rows.length === 0 ? (
                <Typography
                    variant="inherit"
                    data-datetime-rest=""
                    sx={{ fontSize: nameFont, lineHeight: POINT_FONTS.nameLine, color: label }}
                >
                    {translate('datetime_keine_eintraege')}
                </Typography>
            ) : (
                rows.slice(0, plan.places).map(row => (
                    <Box
                        key={row.entry}
                        data-datetime-entry={row.entry}
                        sx={{
                            display: 'flex',
                            flexDirection: lying ? 'row' : 'column',
                            alignItems: lying ? 'center' : 'flex-start',
                            columnGap: `${NAME_GAP * plan.scale}px`,
                            minWidth: 0,
                            position: 'relative',
                        }}
                    >
                        {name(row.name)}
                        <PointValue
                            reading={row.reading}
                            font={plan.valueFont}
                            lang={lang}
                            textWidths={textWidths}
                        />
                    </Box>
                ))
            )}
        </Box>
    );
}

export default memo(PointsList);
