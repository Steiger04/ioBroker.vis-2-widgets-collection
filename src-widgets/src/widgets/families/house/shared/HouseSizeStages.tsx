/**
 * The size stages of the house family (ADR-0122): the shared ones with the tile every house widget has, and what its
 * Mini-Dialog needs to operate the house.
 *
 * @module widgets/families/house/shared/HouseSizeStages
 * @remarks
 * A type hands over what the shared module asks for and, in place of a tile of its own, what its tile says
 * ({@link HouseTile}); most get it from the Lage in brief ({@link briefTile}). Here it is drawn: smoke takes the whole
 * tile in the colour of a Störung, whatever else the type had to show.
 *
 * Nothing is operated from the tile: a tap on it opens the dialog, and what stands in it as a picture is
 * {@link OnlyShown}. The tap that opened the dialog ends there too: for a moment nothing in the dialog takes one
 * ({@link useStrayTaps}), so a double tap reaches neither a lamp nor the front door.
 *
 * In the preview of „Haus einrichten“ there is no tile: the window wants the picture, and a tap there is its own.
 */
import { Box, useTheme } from '@mui/material';
import { useContext, type ReactElement, type ReactNode } from 'react';

import { countTilePlan } from '@/widgets/families/shared/countTile';
import { countTileContent } from '@/widgets/families/shared/CountTileContent';
import type { Hint, HintLineSizes } from '@/widgets/families/shared/HintLine';
import { UNSEEN } from '@/widgets/families/shared/LiveRegion';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import { SCALE_BOUNDS, scaled } from '@/widgets/families/shared/scaleRule';
import { themeMeasures, type TileGround } from '@/widgets/families/shared/SizeStages';
import { dialogStage } from '@/widgets/families/shared/stageRule';
import TileStages, { type TileStagesProps } from '@/widgets/families/shared/TileStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import { narrowing, type Wordings } from './FittingText';
import type { HouseBrief } from './houseBrief';
import { HouseDialogAnnouncements, OnlyShown, useHouseOperation } from './HouseOperation';
import { UNKNOWN } from './stateLabels';
import { useStrayTaps } from './useStrayTaps';

/** What the tile of a house widget says. */
export interface HouseTile {
    /** The main value: a word or a count; {@link UNKNOWN} where there is none. */
    readonly value: string;
    readonly line: Hint;
    /**
     * The text of the line in ever fewer words, for a tile that has no room for it. Where it is given at all, the line is
     * drawn smaller rather than cut off when even the one of fewest words has no room.
     */
    readonly shorterLines?: readonly string[];
    /** Whether smoke is reported. */
    readonly alarm?: boolean;
    /** What lies behind it; not drawn while smoke is reported. */
    readonly ground?: TileGround;
}

/**
 * The tile of a widget that speaks of the whole house.
 *
 * @param brief - The Lage in brief.
 * @param brief.says - What can be said of the house.
 * @param brief.line - The line to it.
 * @param words - The widget's word for each.
 * @returns The tile; without a word of the widget's while nothing is certain.
 */
export const briefTile = (
    { says, line }: HouseBrief,
    words: Readonly<Record<Exclude<HouseBrief['says'], 'unknown'>, string>>,
): HouseTile => ({ value: says === 'unknown' ? UNKNOWN : words[says], line, alarm: says === 'smoke' });

/**
 * The line in as many words as a tile has room for, at the size its plan gives it; where none has room, the one of fewest
 * words as much smaller as it takes.
 *
 * @param texts - Its wordings, the full one first.
 * @param width - The width of the tile's area (px).
 * @param sizes - The sizes of the line.
 * @param isMessage - Whether it stands on a surface of its own, with a sign.
 * @param spacing - The theme's spacing unit (px).
 * @returns The text and the sizes it is drawn at.
 */
function lineInRoom(
    texts: Wordings,
    width: number,
    sizes: HintLineSizes,
    isMessage: boolean,
    spacing: number,
): { readonly text: string; readonly sizes: HintLineSizes } {
    const { font, sign, gapUnits, padXUnits } = sizes;
    const around = isMessage ? sign + (gapUnits + 2 * padXUnits) * spacing : 0;
    const wordings = narrowing(texts);
    const { text, ems } =
        wordings.find(wording => wording.ems * font + around <= width) ?? wordings[wordings.length - 1];
    const factor = Math.min(1, Math.max(SCALE_BOUNDS.minText / font, width / (ems * font + around)));
    return { text, sizes: scaled({ ...sizes }, factor) };
}

/**
 * A stage, in the widget or its Mini-Dialog: there it says aloud what became of an action, and takes no tap at first.
 *
 * @param props - Component props.
 * @param props.children - The stage.
 * @returns The stage.
 */
function HouseStage({ children }: { children: ReactNode }): ReactElement {
    const inDialog = useContext(InMiniDialogContext);
    const openingTap = useStrayTaps('stage', { fromStart: inDialog });
    return (
        <Box
            {...openingTap}
            sx={{ display: 'contents' }}
        >
            <HouseDialogAnnouncements />
            {children}
        </Box>
    );
}

/** Props of {@link HouseSizeStages}. */
export interface HouseSizeStagesProps<Data> extends Omit<
    TileStagesProps<Data>,
    'renderTile' | 'tileGround' | 'status'
> {
    readonly tile: HouseTile;
}

/**
 * The content of a house widget by its size stage.
 *
 * @param props - Component props, see {@link HouseSizeStagesProps}.
 * @param props.tile - What its tile says.
 * @param props.rule - The type's pure rule.
 * @param props.renderStage - Draws Voll or Einfach.
 * @returns The content (empty before the first measurement).
 */
export default function HouseSizeStages<Data>({
    tile,
    rule,
    renderStage,
    ...stages
}: HouseSizeStagesProps<Data>): ReactElement {
    const { value, line, shorterLines, alarm, ground } = tile;
    const measures = themeMeasures(useTheme());
    const alarmColors = useToneColors('störung');
    const { chooseRoom } = useHouseOperation();
    const label = [...(value === UNKNOWN ? [] : [value]), line.text].join(', ');
    // The whole tile is the sign: the line needs none.
    const said = alarm ? { text: line.text } : line;

    return (
        <TileStages
            {...stages}
            rule={(box, data) => (chooseRoom ? dialogStage(rule(box, data)) : rule(box, data))}
            renderStage={(...stage) => <HouseStage>{renderStage(...stage)}</HouseStage>}
            status={{ tone: 'neutral', ...(line.message ? { message: line.message } : {}), label }}
            tileGround={
                alarm
                    ? { surface: { paint: alarmColors.surface, text: alarmColors.text } }
                    : ground && { ...ground, drawn: <OnlyShown>{ground.drawn}</OnlyShown> }
            }
            renderTile={area => {
                const plan = countTilePlan(area, { text: { main: value, line: said }, word: true, measures });
                const fitting =
                    shorterLines && plan.footer
                        ? lineInRoom(
                              [said.text, ...shorterLines],
                              area.width,
                              plan.footer,
                              !!said.message,
                              measures.spacing,
                          )
                        : undefined;
                const content = countTileContent({
                    ...plan,
                    ...(fitting && { footer: fitting.sizes }),
                    text: { main: value, line: { ...said, text: fitting?.text ?? said.text } },
                });
                return alarm
                    ? {
                          ...content,
                          main: (
                              <>
                                  {content.main}
                                  <span
                                      role="alert"
                                      style={UNSEEN}
                                  >
                                      {label}
                                  </span>
                              </>
                          ),
                      }
                    : content;
            }}
        />
    );
}
