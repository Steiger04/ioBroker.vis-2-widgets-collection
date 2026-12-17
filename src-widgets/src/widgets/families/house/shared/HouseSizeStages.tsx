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
 * {@link OnlyShown}. The tap that opened the dialog ends there too: for {@link REPEAT_MS} nothing in the dialog takes
 * one, so a double tap reaches neither a lamp nor the front door.
 *
 * In the preview of „Haus einrichten“ there is no tile: the window wants the picture, and a tap there is its own.
 */
import { Box, useTheme } from '@mui/material';
import { useContext, useEffect, useRef, type MouseEvent, type ReactElement, type ReactNode } from 'react';

import { countTilePlan } from '@/widgets/families/shared/countTile';
import { countTileContent } from '@/widgets/families/shared/CountTileContent';
import type { Hint } from '@/widgets/families/shared/HintLine';
import { UNSEEN } from '@/widgets/families/shared/LiveRegion';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import { themeMeasures, type TileGround } from '@/widgets/families/shared/SizeStages';
import { dialogStage } from '@/widgets/families/shared/stageRule';
import TileStages, { type TileStagesProps } from '@/widgets/families/shared/TileStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseBrief } from './houseBrief';
import { HouseDialogAnnouncements, OnlyShown, useHouseOperation } from './HouseOperation';
import { REPEAT_MS } from './houseOperator';

/** What stands for a value nobody knows. */
export const UNKNOWN = '–';

/** What the tile of a house widget says. */
export interface HouseTile {
    /** The main value: a word or a count; {@link UNKNOWN} where there is none. */
    readonly value: string;
    readonly line: Hint;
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
 * A stage, in the widget or its Mini-Dialog: there it says aloud what became of an action, and takes no tap at first.
 *
 * @param props - Component props.
 * @param props.children - The stage.
 * @returns The stage.
 */
function HouseStage({ children }: { children: ReactNode }): ReactElement {
    const inDialog = useContext(InMiniDialogContext);
    const shownAt = useRef(0);
    useEffect(() => {
        shownAt.current = performance.now();
    }, []);
    const endOpeningTap = (event: MouseEvent): void => {
        if (inDialog && performance.now() - shownAt.current < REPEAT_MS) {
            event.preventDefault();
            event.stopPropagation();
        }
    };
    return (
        <Box
            onClickCapture={endOpeningTap}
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
    const { value, line, alarm, ground } = tile;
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
                const content = countTileContent(
                    countTilePlan(area, { text: { main: value, line: said }, word: true, measures }),
                );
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
