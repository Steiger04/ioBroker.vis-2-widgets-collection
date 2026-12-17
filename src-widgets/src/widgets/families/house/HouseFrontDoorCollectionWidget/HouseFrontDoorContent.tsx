/**
 * The content of the widget „Haustür“ by its size stage (ADR-0122): the Kartenkopf, the drawn front door, the word
 * whether one can go with what is still open, and the buttons of the farewell; in Einfach the words beside the picture,
 * which opens the whole widget in the Mini-Dialog; in the smallest the tile of the house family.
 *
 * @module widgets/families/house/HouseFrontDoorCollectionWidget/HouseFrontDoorContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it says and
 * what the button does next stands in `farewell`.
 */
import DoorFrontOutlined from '@mui/icons-material/DoorFrontOutlined';
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, ButtonBase, useTheme } from '@mui/material';
import { useContext, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { houseBrief } from '@/widgets/families/house/shared/houseBrief';
import HouseMessageText from '@/widgets/families/house/shared/HouseMessageText';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import HouseSizeStages, { briefTile } from '@/widgets/families/house/shared/HouseSizeStages';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { themeMeasures, type StageDialog } from '@/widgets/families/shared/SizeStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseFrontDoorCollectionContextProps } from '@/types';

import { farewellHead, farewellOf, farewellStep, type Farewell } from './farewell';
import FarewellButtons from './FarewellButtons';
import { HOUSE_FRONT_DOOR_TYPE_NAME } from './frontDoorFields';
import {
    HOUSE_FRONT_DOOR_START,
    houseFrontDoorDialogHeight,
    houseFrontDoorPlan,
    houseFrontDoorStage,
    LINE_HEIGHTS,
    TEXT_LINES,
    wordFont,
} from './frontDoorPlan';
import FrontDoorPicture from './FrontDoorPicture';

/** The sizes of the words. */
interface WordSizes {
    readonly word: number;
    readonly text: number;
    /** A message in place of the word. */
    readonly title: number;
    readonly gapUnits: number;
    /** The width of a row. */
    readonly width: number;
    /** How many lines of text keep their place. */
    readonly kept: number;
}

/** How far the colour of the smoke alarm reaches around its words, in px: into the gaps between the parts. */
const ALARM_REACH = 6;

/** The longest part of a word that may be broken into rows. */
const longestPart = (word: string): string =>
    word.split(' ').reduce((longest, part) => (part.length > longest.length ? part : longest), '');

/**
 * Whether one can go, and what is still open. Smoke is read aloud at once, in the colour of a Störung.
 *
 * @param props - Component props.
 * @param props.farewell - What is said.
 * @param props.text - The text to the word, as it has room here.
 * @param props.sizes - The sizes.
 * @returns The words.
 */
function Words({ farewell, text, sizes }: { farewell: Farewell; text: string; sizes: WordSizes }): ReactElement {
    const { label } = useNeutralColors();
    const alarm = useToneColors('störung');
    const { says, word } = farewell;
    const { width, kept } = sizes;
    if (says === 'message') {
        return (
            <Box
                data-house-farewell-says={says}
                sx={{ flex: 'none' }}
            >
                <HouseMessageText
                    message={{ title: word, text }}
                    sizes={sizes}
                    padding={0}
                />
            </Box>
        );
    }
    const smoke = says === 'smoke';
    return (
        <Box
            data-house-farewell-says={says}
            role={smoke ? 'alert' : undefined}
            sx={{
                flex: 'none',
                minWidth: 0,
                ...(smoke
                    ? {
                          bgcolor: alarm.surface,
                          color: alarm.text,
                          borderRadius: `${2 * ALARM_REACH}px`,
                          boxShadow: `0 0 0 ${ALARM_REACH}px ${alarm.surface}`,
                      }
                    : {}),
            }}
        >
            <Box
                data-house-word=""
                sx={{
                    fontSize: wordFont(kept > 1 ? word : longestPart(word), sizes.word, width),
                    fontWeight: 300,
                    letterSpacing: '-0.03em',
                    lineHeight: LINE_HEIGHTS.word,
                }}
            >
                {word}
            </Box>
            <Box
                data-house-farewell-text=""
                title={text}
                sx={{
                    display: '-webkit-box',
                    WebkitBoxOrient: 'vertical',
                    WebkitLineClamp: TEXT_LINES.most,
                    overflow: 'hidden',
                    overflowWrap: 'anywhere',
                    mt: sizes.gapUnits,
                    minHeight: `${(smoke ? 1 : kept) * LINE_HEIGHTS.text}em`,
                    // What to do about smoke is as important as the word.
                    fontSize: smoke ? sizes.title : sizes.text,
                    lineHeight: LINE_HEIGHTS.text,
                    color: smoke ? 'inherit' : label,
                }}
            >
                {text}
            </Box>
        </Box>
    );
}

/**
 * The place of the picture; in Einfach the button that opens the whole widget.
 *
 * @param props - Component props.
 * @param props.house - The house.
 * @param props.radius - The radius of its corners.
 * @param props.dialog - The Mini-Dialog it opens; without it the picture only shows.
 * @param props.says - What is read aloud of the button.
 * @returns The picture.
 */
function PicturePlace({
    house,
    radius,
    dialog,
    says,
}: {
    house: House;
    radius: number;
    dialog?: StageDialog;
    says?: string;
}): ReactElement {
    const reducedMotion = useReducedMotion();
    const sx = {
        position: 'relative',
        display: 'block',
        flex: 1,
        alignSelf: 'stretch',
        minWidth: 0,
        minHeight: 0,
        width: '100%',
        borderRadius: `${radius}px`,
        overflow: 'hidden',
    } as const;
    const picture: ReactNode = <FrontDoorPicture house={house} />;
    return dialog ? (
        <ButtonBase
            data-house-picture=""
            aria-haspopup="dialog"
            aria-expanded={dialog.open}
            aria-label={says}
            onClick={({ currentTarget }) => dialog.onOpen(currentTarget)}
            disableRipple={reducedMotion}
            sx={{
                ...sx,
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            {picture}
            <Box
                aria-hidden
                sx={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    display: 'flex',
                    p: 0.5,
                    borderRadius: '50%',
                    // On the drawing, whose colours are fixed as well.
                    bgcolor: 'rgba(10, 18, 40, 0.6)',
                    color: '#ffffff',
                }}
            >
                <OpenInFull sx={{ fontSize: 14 }} />
            </Box>
        </ButtonBase>
    ) : (
        <Box
            data-house-picture=""
            sx={sx}
        >
            {picture}
        </Box>
    );
}

/**
 * The content of the widget „Haustür“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseFrontDoorContent(): ReactElement {
    const {
        widget: { data },
        lang,
    } = useContext(CollectionContext) as HouseFrontDoorCollectionContextProps;
    const measures = themeMeasures(useTheme());
    const house = useHouse();
    const operation = useHouseOperation();
    const farewell = farewellOf(house, operation.silent, lang);
    const step = farewellStep(house, operation, lang);
    const { second, chip } = farewellHead(house, lang);
    const typeName = translate(HOUSE_FRONT_DOOR_TYPE_NAME);
    const name = data.bezeichnung || undefined;
    const tile = briefTile(houseBrief(house, lang), {
        smoke: translate('house_rauch'),
        open: translate('house_moment_noch'),
        calm: translate('house_geh_ruhig'),
    });

    return (
        <HouseSizeStages
            rule={(box, input) => houseFrontDoorStage(box, input)}
            data={{ measures }}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_FRONT_DOOR_START.dialogSize}
            dialogContentHeight={area => houseFrontDoorDialogHeight(area, { measures })}
            // What the house is calm with, the list may have no lock for.
            tile={farewell.says === 'calm' ? { ...tile, line: { text: farewell.line } } : tile}
            renderStage={(stage, box, dialog) => {
                const { sizes, symbol, undo } = houseFrontDoorPlan(stage, box, { measures });
                const { head, parts } = sizes;
                const gap = parts.gapUnits * measures.spacing;
                if (stage === 'einfach') {
                    const columns = [1.3, 1] as const;
                    const width = ((box.width - gap) * columns[0]) / (columns[0] + columns[1]);
                    return (
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: columns.map(share => `minmax(0, ${share}fr)`).join(' '),
                                gridTemplateRows: 'minmax(0, 1fr)',
                                gap: parts.gapUnits,
                                width: '100%',
                                height: '100%',
                            }}
                        >
                            <Box
                                sx={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    gap: parts.textGapUnits,
                                    minWidth: 0,
                                }}
                            >
                                <Kartenkopf
                                    name={name ?? typeName}
                                    chips={[]}
                                    form="zeile"
                                    sizes={head}
                                />
                                <Words
                                    farewell={farewell}
                                    text={farewell.line}
                                    sizes={{
                                        word: parts.smallWord,
                                        text: parts.smallText,
                                        title: parts.text,
                                        gapUnits: parts.textGapUnits,
                                        width,
                                        kept: 1,
                                    }}
                                />
                            </Box>
                            <PicturePlace
                                house={house}
                                radius={parts.pictureRadius}
                                dialog={dialog?.bySurface ? undefined : dialog}
                                says={[farewell.word, farewell.line].filter(Boolean).join('. ')}
                            />
                        </Box>
                    );
                }
                return (
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: parts.gapUnits,
                            width: '100%',
                            height: '100%',
                            minWidth: 0,
                            minHeight: 0,
                        }}
                    >
                        <Kartenkopf
                            name={name ?? typeName}
                            secondLine={second}
                            chips={chip ? [chip] : []}
                            form="zeile"
                            symbol={symbol ? <DoorFrontOutlined sx={{ fontSize: head.icon }} /> : undefined}
                            sizes={head}
                        />
                        <PicturePlace
                            house={house}
                            radius={parts.pictureRadius}
                        />
                        <Words
                            farewell={farewell}
                            text={farewell.text}
                            sizes={{
                                word: parts.word,
                                text: parts.text,
                                title: parts.title,
                                gapUnits: parts.textGapUnits,
                                width: box.width,
                                kept: TEXT_LINES.kept,
                            }}
                        />
                        {step ? (
                            <FarewellButtons
                                name={name ?? typeName}
                                step={step}
                                undo={operation.undo}
                                parts={parts}
                                undoShows={undo}
                            />
                        ) : null}
                    </Box>
                );
            }}
        />
    );
}
