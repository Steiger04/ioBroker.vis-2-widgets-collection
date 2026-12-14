/**
 * The lines of the Orte in a box, as the plan lays them out (`worldClockPlan`).
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/PlaceLines
 * @remarks
 * Nothing here reads „now“: each line reads it itself, so a new minute draws the lines alone. Without Orte the
 * Ruhetext stands in place of the first line, in the Neutralstufe and the size of a name. The tile stands the first Ort,
 * its name above its time; in the Mini-Dialog every Ort stands with everything. The fields and the Haarlinie
 * between them are the family's (`widgets/families/datetime/shared/ListGrid`).
 */
import { Typography, useTheme } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import ListGrid from '@/widgets/families/datetime/shared/ListGrid';
import { PLACE_LIST, readPlace } from './worldClockFields';
import { numberedListCountOf } from '@/widgets/families/shared/numberedList';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import { translate } from '@/core/util/translate';
import PlaceLine from './PlaceLine';
import { NAME_FONT, NAME_LINE, worldClockPlan, type WorldClockInput } from './worldClockPlan';

/** Props of {@link PlaceLines}. */
export interface PlaceLinesProps {
    /** The stage they are drawn in; `mini`: the tile. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: WorldClockInput;
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
}

/**
 * The lines of the Orte.
 *
 * @param props - See {@link PlaceLinesProps}.
 * @param props.stage - The stage they are drawn in.
 * @param props.box - The box.
 * @param props.input - The settings and the widths of the texts.
 * @param props.stored - The stored data.
 * @returns The lines, or the Ruhetext.
 */
export default function PlaceLines({ stage, box, input, stored }: PlaceLinesProps): ReactElement {
    const theme = useTheme();
    // In the Mini-Dialog everything, in one column.
    const plan = worldClockPlan(useContext(InMiniDialogContext) ? 'dialog' : stage, box, input);
    const { data } = input;
    const nameFont = NAME_FONT * plan.scale;
    const isEmpty = numberedListCountOf(PLACE_LIST, data) === 0;

    return (
        <ListGrid
            name="places"
            label={translate('datetime_vorlesen_orte')}
            plan={plan}
            fields={
                isEmpty
                    ? [
                          <Typography
                              key="quiet"
                              variant="inherit"
                              data-datetime-quiet=""
                              sx={{
                                  fontSize: nameFont,
                                  lineHeight: NAME_LINE,
                                  color: neutralColors(theme).label,
                                  alignSelf: 'center',
                              }}
                          >
                              {translate('datetime_keine_orte')}
                          </Typography>,
                      ]
                    : Array.from({ length: plan.places }, (_place, index) => {
                          const entry = index + 1;
                          return (
                              <PlaceLine
                                  key={entry}
                                  entry={entry}
                                  place={readPlace(data, entry)}
                                  storedZone={stored[`zeitzone${entry}`]}
                                  widgetZone={String(data.zeitzone)}
                                  form={plan.form}
                                  parts={plan.parts}
                                  named={plan.named}
                                  open={plan.open}
                                  nameFont={nameFont}
                                  scale={plan.scale}
                                  timeFont={plan.valueFont}
                                  input={input}
                              />
                          );
                      })
            }
        />
    );
}
