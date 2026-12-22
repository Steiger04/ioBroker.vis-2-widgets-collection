/**
 * The content of the widget „Haus“ by its size stage (ADR-0122): in Voll its Kartenkopf, the drawn house, the counters
 * of windows, front door and light, and the button „Alles aus“; in Einfach the name with the chip over the house; in
 * the smallest the tile of the house family with the house behind it.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it says
 * comes from `houseTexts` and `houseOverviewTexts`, its sizes from `houseOverviewPlan`, the house itself from
 * `widgets/families/house/shared/drawing/HousePicture`. A message stands above the picture, never on it: smoke and
 * „not set up“; without a list there is no Bauform to draw, so the message stands alone. Tapping a counter makes the
 * rooms it speaks of stand out until it is tapped again. What a tap on a room, the door and the button does is the
 * family's (`widgets/families/house/shared/HouseOperation`); who did not react is named below the picture.
 *
 * Einfach has no line and no counters: what they say beyond the chip stands below the picture there.
 */
import DoorFrontOutlined from '@mui/icons-material/DoorFrontOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import WindowOutlined from '@mui/icons-material/WindowOutlined';
import { Box, useTheme, type SvgIconProps } from '@mui/material';
import { useContext, useState, type ComponentType, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { NOT_SET_UP } from '@/widgets/families/house/shared/deviceList';
import HousePicture, { type Highlight } from '@/widgets/families/house/shared/drawing/HousePicture';
import { roomsByPlace } from '@/widgets/families/house/shared/drawing/places';
import Counter from '@/widgets/families/house/shared/Counter';
import { isDrawn, useHouse, type House } from '@/widgets/families/house/shared/House';
import { doubtTexts, houseBrief } from '@/widgets/families/house/shared/houseBrief';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import HouseSizeStages, { briefTile } from '@/widgets/families/house/shared/HouseSizeStages';
import type { OpenKind } from '@/widgets/families/house/shared/houseSituation';
import { houseVerdict } from '@/widgets/families/house/shared/houseVerdict';
import { openValveTexts } from '@/widgets/families/house/shared/valveTexts';
import { houseTexts, type HouseTexts } from '@/widgets/families/house/shared/houseTexts';
import { mainAction } from '@/widgets/families/house/shared/mainAction';
import MainActionButton from '@/widgets/families/house/shared/MainActionButton';
import { silentText } from '@/widgets/families/house/shared/operationTexts';
import PicturePlace from '@/widgets/families/house/shared/PicturePlace';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { OnRaisedSurface } from '@/widgets/families/shared/neutralSurface';
import { themeMeasures, type TileGround } from '@/widgets/families/shared/SizeStages';
import type { HouseOverviewCollectionContextProps } from '@/types';

import { HOUSE_OVERVIEW_TYPE_NAME } from './houseOverviewFields';
import {
    HOUSE_OVERVIEW_START,
    houseOverviewDialogHeight,
    houseOverviewPlan,
    houseOverviewStage,
} from './houseOverviewPlan';
import { houseCounters } from './houseOverviewTexts';

/** The symbol of each counter. */
const COUNTER_ICONS: Readonly<Record<OpenKind, ComponentType<SvgIconProps>>> = {
    window: WindowOutlined,
    lock: DoorFrontOutlined,
    light: LightbulbOutlined,
};

/** The night sky behind the tile, whatever the hour, and the colour of the text on it. */
const TILE_SURFACE: TileGround['surface'] = { paint: 'rgb(10, 18, 40)', text: '#ffffff' };

/** How much of the house is seen behind the tile: white text reads on the brightest part of it. */
export const TILE_PICTURE_OPACITY = 0.4;

/** Props of {@link Drawing}. */
interface DrawingProps {
    readonly house: House;
    readonly highlight?: Highlight;
    /** Whether it is the ground of the tile. */
    readonly isGround?: boolean;
}

/** The house without its message: the picture of the list, dark while there is none. */
function Drawing({ house, highlight, isGround }: DrawingProps): ReactElement {
    return house.kind === 'list' ? (
        <HousePicture
            list={house.list}
            situation={house.situation}
            highlight={highlight}
            onlyDrawn={isGround}
        />
    ) : (
        <HousePicture
            list={NOT_SET_UP}
            onlyDrawn={isGround}
        />
    );
}

/**
 * What lies behind the tile: the house at its end, without its names.
 *
 * @param house - The house.
 * @returns The ground; the night alone while there is no house to draw.
 */
const tileGroundOf = (house: House): TileGround => ({
    surface: TILE_SURFACE,
    drawn: isDrawn(house) ? (
        <Box
            sx={{
                position: 'absolute',
                inset: 0,
                left: '40%',
                opacity: TILE_PICTURE_OPACITY,
                maskImage: 'linear-gradient(to right, transparent, #000 45%)',
                '& .house-label': { display: 'none' },
            }}
        >
            <Drawing
                house={house}
                isGround
            />
        </Box>
    ) : undefined,
});

/**
 * What stands below the picture in Einfach, which has no line and no counters: what the chip leaves out.
 *
 * @param house - The house.
 * @param texts - What the widget says of it.
 * @param texts.line - The line of the Kartenkopf.
 * @param texts.chip - Its chip.
 * @returns The notes.
 */
function leftOutIn(house: House, { line, chip }: HouseTexts): string[] {
    if (!chip) {
        return line ? [line] : [];
    }
    if (house.kind !== 'list') {
        return [];
    }
    const { current, garden } = house.situation;
    const { says, doubts } = houseVerdict(house.situation);
    const unsaid = [...(current ? openValveTexts(garden.valves) : []), ...doubtTexts({ ...doubts, incomplete: false })];
    return unsaid.length && (says === 'smoke' || says === 'open') ? [unsaid.join(' · ')] : [];
}

/**
 * What a counter speaks of, as far as it is in the picture: what is open and what can not be relied on.
 *
 * @param house - The house.
 * @param kind - The Geräteart of the counter.
 * @returns The rooms and the door; `undefined` when nothing of it is in the picture.
 */
function highlightOf(house: House, kind: OpenKind): Highlight | undefined {
    if (house.kind !== 'list' || !house.situation.current) {
        return undefined;
    }
    const { open, unreadable, unconfirmed } = house.situation;
    const about = [...open, ...unreadable, ...unconfirmed].filter(({ device }) => device.kind === kind);
    if (kind === 'lock') {
        return about.length ? { rooms: new Set(), door: true } : undefined;
    }
    const ids = new Set(about.map(({ room }) => room?.id));
    const rooms = new Set([...roomsByPlace(house.list).values()].map(({ id }) => id).filter(id => ids.has(id)));
    return rooms.size ? { rooms, door: false } : undefined;
}

/**
 * The content of the widget „Haus“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseOverviewContent(): ReactElement {
    const {
        widget: { data },
        lang,
    } = useContext(CollectionContext) as HouseOverviewCollectionContextProps;
    const theme = useTheme();
    const house = useHouse();
    const operation = useHouseOperation();
    const { silent } = operation;
    const texts = houseTexts(house, lang);
    const { line, chip, message, notes } = texts;
    const brief = houseBrief(house, lang);
    const action = mainAction(house, operation);
    const [chosen, setChosen] = useState<OpenKind>();
    const highlight = chosen && highlightOf(house, chosen);
    const typeName = translate(HOUSE_OVERVIEW_TYPE_NAME);
    const name = data.bezeichnung || undefined;
    const measures = themeMeasures(theme);
    return (
        <HouseSizeStages
            rule={(box, input) => houseOverviewStage(box, input)}
            data={{ measures }}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_OVERVIEW_START.dialogSize}
            dialogContentHeight={area => houseOverviewDialogHeight(area, { measures })}
            tile={{
                ...briefTile(brief, {
                    smoke: translate('house_rauch'),
                    open: translate('house_noch', String(brief.open)),
                    calm: translate('house_ruhe'),
                }),
                ground: tileGroundOf(house),
            }}
            renderStage={(stage, box) => {
                const { sizes, layout } = houseOverviewPlan(stage, box, { measures });
                const { head, parts } = sizes;
                const beside = layout?.action === 'beside';
                // The short line names first what is not certain: it is not the part that is cut off.
                const second = layout?.line === 'short' && brief.says === 'open' ? brief.line.text : line;
                const below = [
                    ...(silent.length ? [silentText(silent)] : []),
                    ...(layout ? [] : leftOutIn(house, texts)),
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
                            secondLine={layout && second}
                            chips={chip ? [chip] : []}
                            form="zeile"
                            symbol={layout?.symbol ? <HomeOutlined sx={{ fontSize: head.icon }} /> : undefined}
                            sizes={head}
                        />
                        <PicturePlace
                            picture={
                                isDrawn(house) ? (
                                    <Drawing
                                        house={house}
                                        highlight={highlight}
                                    />
                                ) : undefined
                            }
                            Symbol={HomeOutlined}
                            message={message}
                            notes={below}
                            sizes={parts}
                            radius={parts.pictureRadius}
                        />
                        {layout ? (
                            <Box
                                sx={{
                                    flex: 'none',
                                    display: 'grid',
                                    // As wide as a counter in their row: it keeps its width whatever it says.
                                    gridTemplateColumns: `repeat(${beside ? 4 : 3}, minmax(0, 1fr))`,
                                    gap: parts.gapUnits,
                                }}
                            >
                                <Box
                                    component="ul"
                                    sx={{
                                        gridColumn: 'span 3',
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                        gap: parts.gapUnits,
                                        m: 0,
                                        p: 0,
                                        listStyle: 'none',
                                    }}
                                >
                                    <OnRaisedSurface level="first">
                                        {houseCounters(house, lang).map(counter => {
                                            const { kind } = counter;
                                            const pressed = chosen === kind && !!highlight;
                                            return (
                                                <Box
                                                    key={kind}
                                                    component="li"
                                                    data-house-counter={kind}
                                                    sx={{ minWidth: 0 }}
                                                >
                                                    <Counter
                                                        counter={counter}
                                                        Icon={COUNTER_ICONS[kind]}
                                                        sizes={parts}
                                                        layout={layout}
                                                        pressed={pressed}
                                                        onPress={
                                                            highlightOf(house, kind)
                                                                ? () => setChosen(pressed ? undefined : kind)
                                                                : undefined
                                                        }
                                                    />
                                                </Box>
                                            );
                                        })}
                                    </OnRaisedSurface>
                                </Box>
                                <MainActionButton
                                    action={action}
                                    sizes={{
                                        height: beside ? parts.counter : parts.action,
                                        radius: parts.counterRadius,
                                        padUnits: parts.actionPadUnits,
                                        font: parts.actionText,
                                    }}
                                    sx={{ gridColumn: beside ? undefined : '1 / -1' }}
                                />
                            </Box>
                        ) : null}
                    </Box>
                );
            }}
        />
    );
}
