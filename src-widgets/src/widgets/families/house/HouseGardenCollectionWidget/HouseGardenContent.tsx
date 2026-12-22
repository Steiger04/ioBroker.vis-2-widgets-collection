/**
 * The content of the widget „Garten“ by its size stage (ADR-0122): in Voll its Kartenkopf, the drawn garden, the
 * counters of what it has and the button that does what is to be done now; in Einfach the name with the chip over the garden; in the smallest the tile of the house
 * family with the garden behind it.
 *
 * @module widgets/families/house/HouseGardenCollectionWidget/HouseGardenContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it says comes
 * from `gardenView`, what its button does from `gardenMainAction`, its sizes from `houseGardenPlan`, the garden itself
 * from `GardenPicture`. Tapping a counter changes
 * what the plates of the picture speak of; none chosen, they say names. A message stands above the picture, and alone
 * where there is no garden to draw.
 */
import AgricultureOutlined from '@mui/icons-material/AgricultureOutlined';
import LocalFloristOutlined from '@mui/icons-material/LocalFloristOutlined';
import WaterDropOutlined from '@mui/icons-material/WaterDropOutlined';
import YardOutlined from '@mui/icons-material/YardOutlined';
import { Box, useTheme, type SvgIconProps } from '@mui/material';
import { useContext, useState, type ComponentType, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import Counter from '@/widgets/families/house/shared/Counter';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import HouseSizeStages from '@/widgets/families/house/shared/HouseSizeStages';
import MainActionButton from '@/widgets/families/house/shared/MainActionButton';
import { silentText } from '@/widgets/families/house/shared/operationTexts';
import PicturePlace from '@/widgets/families/house/shared/PicturePlace';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { OnRaisedSurface } from '@/widgets/families/shared/neutralSurface';
import { useNow } from '@/widgets/families/shared/now';
import { themeMeasures, type TileGround } from '@/widgets/families/shared/SizeStages';
import type { HouseGardenCollectionContextProps } from '@/types';

import { gardenMainAction } from './gardenMainAction';
import GardenPicture from './GardenPicture';
import { gardenView, type GardenView, type PlateTopic } from './gardenView';
import { HOUSE_GARDEN_TYPE_NAME } from './houseGardenFields';
import {
    HOUSE_GARDEN_START,
    houseGardenDialogHeight,
    houseGardenPlan,
    houseGardenStage,
    holdsLine,
} from './houseGardenPlan';

/** The symbol of each counter. */
const COUNTER_ICONS: Readonly<Record<PlateTopic, ComponentType<SvgIconProps>>> = {
    soil: YardOutlined,
    water: WaterDropOutlined,
    mower: AgricultureOutlined,
};

/** The night sky behind the tile, whatever the hour, and the colour of the text on it. */
const TILE_SURFACE: TileGround['surface'] = { paint: 'rgb(10, 18, 40)', text: '#ffffff' };

/** A note takes no more lines of the picture: what is most urgent stands first. */
const NOTE_LINES = 2;

/** The garden of a house; nothing without one. */
const Picture = ({
    house,
    view,
    topic,
    bare,
}: {
    house: House;
    view: GardenView;
    topic?: PlateTopic;
    bare?: boolean;
}): ReactElement | null =>
    house.kind === 'list' && view.drawn ? (
        <GardenPicture
            building={house.list.building}
            beds={view.beds}
            mowers={view.mowers}
            barrels={view.barrels}
            rooms={view.rooms}
            topic={topic}
            current={house.situation.garden.current}
            loading={house.situation.loading || house.situation.garden.loading}
            bare={bare}
        />
    ) : null;

/** What lies behind the tile: the garden at its end, without its plates; the night alone without one. */
const tileGroundOf = (house: House, view: GardenView): TileGround => ({
    surface: TILE_SURFACE,
    drawn: view.drawn ? (
        <Box
            sx={{
                position: 'absolute',
                inset: 0,
                left: '40%',
                opacity: 0.4,
                maskImage: 'linear-gradient(to right, transparent, #000 45%)',
            }}
        >
            <Picture
                house={house}
                view={view}
                bare
            />
        </Box>
    ) : undefined,
});

/**
 * The content of the widget „Garten“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseGardenContent(): ReactElement {
    const {
        widget: { data },
        lang,
    } = useContext(CollectionContext) as HouseGardenCollectionContextProps;
    const theme = useTheme();
    const house = useHouse();
    const { silent, garden } = useHouseOperation();
    const now = useNow('minute');
    const view = gardenView(house, lang, now?.at ?? 0);
    const { line, chip, message, notes, counters, rooms } = view;
    const main = gardenMainAction({
        beds: view.beds,
        garden,
        bar: house.kind === 'list' ? house.situation.garden.bar : undefined,
        lang,
    });
    // What was chosen last; `null`: nothing, so the plates say names. Before the first choice the first counter is.
    const [chosen, setChosen] = useState<PlateTopic | null>();
    const topic = (chosen === undefined ? counters[0] : counters.find(counter => counter.topic === chosen))?.topic;
    const typeName = translate(HOUSE_GARDEN_TYPE_NAME);
    const name = data.bezeichnung || undefined;
    const measures = themeMeasures(theme);
    const dark = silent.filter(({ room }) => rooms.some(one => one.room.id === room?.id));

    return (
        <HouseSizeStages
            rule={(box, input) => houseGardenStage(box, input)}
            data={{ measures }}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_GARDEN_START.dialogSize}
            dialogContentHeight={area => houseGardenDialogHeight(area, { measures })}
            tile={{ ...view.tile, ground: tileGroundOf(house, view) }}
            renderStage={(stage, box) => {
                const plan = houseGardenPlan(stage, box, { measures });
                const { sizes, layout } = plan;
                const { head, parts } = sizes;
                const isLineInHead = holdsLine(plan, box, { line, chip: chip?.text }, { measures });
                const below = [
                    ...(dark.length ? [silentText(dark)] : []),
                    ...(isLineInHead || !line ? [] : [line]),
                    ...notes,
                ];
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
                            secondLine={isLineInHead ? line : undefined}
                            chips={chip ? [chip] : []}
                            form="zeile"
                            symbol={layout?.symbol ? <LocalFloristOutlined sx={{ fontSize: head.icon }} /> : undefined}
                            sizes={head}
                        />
                        <PicturePlace
                            picture={
                                view.drawn ? (
                                    <Picture
                                        house={house}
                                        view={view}
                                        topic={topic}
                                    />
                                ) : undefined
                            }
                            Symbol={LocalFloristOutlined}
                            message={message}
                            notes={below}
                            noteLines={NOTE_LINES}
                            sizes={parts}
                            radius={parts.pictureRadius}
                        />
                        {layout && counters.length ? (
                            <Box
                                component="ul"
                                sx={{
                                    flex: 'none',
                                    display: 'grid',
                                    gridTemplateColumns: `repeat(${counters.length}, minmax(0, 1fr))`,
                                    gap: parts.gapUnits,
                                    m: 0,
                                    p: 0,
                                    listStyle: 'none',
                                }}
                            >
                                <OnRaisedSurface level="first">
                                    {counters.map(counter => (
                                        <Box
                                            key={counter.topic}
                                            component="li"
                                            data-house-counter={counter.topic}
                                            sx={{ minWidth: 0 }}
                                        >
                                            <Counter
                                                counter={counter}
                                                Icon={COUNTER_ICONS[counter.topic]}
                                                sizes={parts}
                                                layout={layout}
                                                pressed={topic === counter.topic}
                                                onPress={() =>
                                                    setChosen(topic === counter.topic ? null : counter.topic)
                                                }
                                            />
                                        </Box>
                                    ))}
                                </OnRaisedSurface>
                            </Box>
                        ) : null}
                        {layout && main ? (
                            <MainActionButton
                                action={main}
                                sizes={{
                                    height: parts.action,
                                    radius: parts.counterRadius,
                                    padUnits: parts.actionPadUnits,
                                    font: parts.actionText,
                                }}
                            />
                        ) : null}
                    </Box>
                );
            }}
        />
    );
}
