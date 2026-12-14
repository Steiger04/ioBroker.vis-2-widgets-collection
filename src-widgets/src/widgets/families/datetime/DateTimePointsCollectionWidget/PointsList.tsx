/**
 * The rows of the Zeitpunkte as their plan lays them out, or the Ruhetext of an empty list.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/PointsList
 * @remarks
 * Fields of one size, filled row by row, with the Haarlinie between them (`widgets/families/datetime/shared/ListGrid`); in a Liste the name
 * stands beside the value, in a Raster above it. Each row shows the parts of its rung (Symbol, Unterzeile, Fortschritt),
 * as the plan gives them. The name in the Werttext ends with an ellipsis, the value is never shortened. A row with a
 * Gesamtdauer set up holds its Fortschritt under the value: lying as wide as the value's column, standing as wide as
 * the row. Nothing here reads „now“: only the values, the Unterzeilen, the Fortschritte and the titles of Termine do.
 */
import { Box, Typography, useTheme } from '@mui/material';

import SafeImg from '@/core/ui/SafeImg';
import { getIconColorStyles } from '@/core/util/getIconColorStyles';
import { memo, type ReactElement } from 'react';

import ListGrid from '@/widgets/families/datetime/shared/ListGrid';
import OpenSign from '@/widgets/families/datetime/shared/OpenSign';
import type { ListPlan } from '@/widgets/families/datetime/shared/listPlan';
import type { DigitsText } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import type { TextWidths } from '@/widgets/families/shared/stageChoice';
import { mayCarryProgress } from './pointReading';
import type { PointRow } from './pointRows';
import PointName from './PointName';
import PointProgress from './PointProgress';
import {
    capsuleRoom,
    NAME_GAP,
    NAME_LEAST,
    POINT_FONTS,
    POINT_PROGRESS,
    sublineFont,
    symbolSize,
    type PointParts,
    type RowParts,
} from './pointsPlan';
import PointSubline from './PointSubline';
import PointValue from './PointValue';

/** Props of {@link PointsList}. */
export interface PointsListProps {
    readonly plan: ListPlan<PointParts>;
    /** The rows that show, in the order they stand. */
    readonly rows: readonly PointRow[];
    /** The entries set up: none is a list without entries, else the rows left are hidden. */
    readonly count: number;
    readonly lang: string;
    readonly textWidths: TextWidths<DigitsText>;
    /** The width of the widest value in em of its size, as the plan counts it. */
    readonly valueWidth: number;
    /** What the entries hold beside name and value by their settings; what a row shows of it is the plan's. */
    readonly parts: RowParts;
    /** The stored `stundenformat`, for the Unterzeile. */
    readonly hours: unknown;
}

/**
 * The rows of a plan.
 *
 * @param props - See {@link PointsListProps}.
 * @param props.plan - How they are laid out.
 * @param props.rows - The rows.
 * @param props.count - The entries set up.
 * @param props.lang - The language.
 * @param props.textWidths - The measured widths of a Ziffernplatz.
 * @param props.valueWidth - The width of the widest value in em of its size.
 * @param props.parts - What the entries hold beside name and value.
 * @param props.hours - The stored `stundenformat`.
 * @returns The rows.
 */
function PointsList({ plan, rows, count, lang, textWidths, valueWidth, parts, hours }: PointsListProps): ReactElement {
    const { label } = neutralColors(useTheme());
    const lying = plan.form === 'liste';
    const shows = plan.parts;
    const iconSize = symbolSize(plan.scale, lying && shows.subline);
    // A Symbol stands without a surface in the Neutralstufe; in a Liste every row keeps its room once one entry has
    // one, so the names stand in line.
    const symbol = (row: PointRow): ReactElement | null =>
        shows.symbol && (lying || row.symbol) ? (
            <Box
                data-datetime-symbol-room=""
                data-datetime-symbol={row.symbol ? '' : undefined}
                sx={{ width: iconSize, height: iconSize, flex: 'none', overflow: 'hidden' }}
            >
                {row.symbol ? (
                    <SafeImg
                        src={row.symbol}
                        style={{
                            width: iconSize,
                            height: iconSize,
                            objectFit: 'contain',
                            ...getIconColorStyles(row.symbol, label),
                        }}
                    />
                ) : null}
            </Box>
        ) : null;
    const subline = (row: PointRow): ReactElement | null =>
        shows.subline ? (
            <PointSubline
                reading={row.reading}
                lang={lang}
                hours={hours}
                font={sublineFont(plan.scale)}
            />
        ) : null;
    const nameFont = POINT_FONTS.name * plan.scale;
    const name = (row: PointRow): ReactElement => (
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
            }}
        >
            {row.titled ? <PointName row={row} /> : row.name}
        </Typography>
    );

    const value = (row: PointRow): ReactElement => (
        <PointValue
            reading={row.reading}
            settings={row.settings}
            font={plan.valueFont}
            lang={lang}
            textWidths={textWidths}
            capsule={row.settings.warning !== undefined}
            wrapped={plan.wrapped}
        />
    );

    const fields =
        rows.length === 0
            ? [
                  <Typography
                      key="rest"
                      variant="inherit"
                      data-datetime-rest=""
                      sx={{ fontSize: nameFont, lineHeight: POINT_FONTS.nameLine, color: label, alignSelf: 'center' }}
                  >
                      {translate(count === 0 ? 'datetime_keine_eintraege' : 'datetime_zurzeit_nichts')}
                  </Typography>,
              ]
            : rows.slice(0, plan.places).map(row => (
                  <Box
                      key={row.entry}
                      data-datetime-entry={row.entry}
                      sx={{
                          display: 'flex',
                          flexDirection: lying ? 'row' : 'column',
                          alignItems: lying ? 'center' : 'flex-start',
                          columnGap: `${NAME_GAP * plan.scale}px`,
                          flex: '1 1 auto',
                          minWidth: 0,
                          position: 'relative',
                      }}
                  >
                      {lying ? (
                          <>
                              {symbol(row)}
                              <Box sx={{ display: 'flex', flexDirection: 'column', flex: '1 1 0', minWidth: 0 }}>
                                  {plan.named && name(row)}
                                  {subline(row)}
                              </Box>
                          </>
                      ) : (
                          (plan.named || shows.symbol) && (
                              <Box
                                  sx={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      columnGap: `${NAME_GAP * plan.scale}px`,
                                      minWidth: 0,
                                      maxWidth: '100%',
                                  }}
                              >
                                  {symbol(row)}
                                  {plan.named && (
                                      // The open symbol of the tile stands beside the name and goes with it.
                                      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
                                          {name(row)}
                                          {plan.open && <OpenSign font={nameFont} />}
                                      </Box>
                                  )}
                              </Box>
                          )
                      )}
                      {row.progress && shows.progress ? (
                          <Box
                              sx={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: lying ? 'flex-end' : 'flex-start',
                                  rowGap: `${POINT_PROGRESS.gap * plan.scale}px`,
                                  width: lying
                                      ? valueWidth * plan.valueFont +
                                        (parts.capsule ? capsuleRoom(plan.valueFont).width : 0)
                                      : '100%',
                                  flexShrink: 0,
                              }}
                          >
                              {value(row)}
                              <PointProgress
                                  progress={mayCarryProgress(row.reading) ? row.reading.progress : undefined}
                                  scale={plan.scale}
                                  lang={lang}
                              />
                          </Box>
                      ) : (
                          value(row)
                      )}
                      {lying ? null : subline(row)}
                  </Box>
              ));

    return (
        <ListGrid
            name="points"
            label={translate('datetime_vorlesen_zeitpunkte')}
            plan={plan}
            fields={fields}
        />
    );
}

export default memo(PointsList);
