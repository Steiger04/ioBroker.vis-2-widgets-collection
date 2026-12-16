/**
 * The content of the widget „Haus“: its Kartenkopf, the drawn house, the counters of windows, front door and light,
 * and the button „Alles aus“.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it says
 * comes from `houseOverviewTexts`, its sizes from `houseOverviewPlan`, the house itself from
 * `widgets/families/house/shared/drawing/HousePicture`. A message stands above the picture, never on it: smoke and
 * „not set up“; without a list there is no Bauform to draw, so the message stands alone. Tapping a counter makes the
 * rooms it speaks of stand out until it is tapped again. What a tap on a room, the door and the button does is the
 * family's (`widgets/families/house/shared/HouseOperation`); who did not react is named below the picture.
 */
import DoorFrontOutlined from '@mui/icons-material/DoorFrontOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import WindowOutlined from '@mui/icons-material/WindowOutlined';
import { Box, ButtonBase, useTheme, type SvgIconProps } from '@mui/material';
import { useContext, useState, type ComponentType, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { BUILDINGS } from '@/widgets/families/house/shared/deviceList';
import HousePicture, { type Highlight } from '@/widgets/families/house/shared/drawing/HousePicture';
import { roomsByPlace } from '@/widgets/families/house/shared/drawing/places';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import type { OpenKind } from '@/widgets/families/house/shared/houseSituation';
import { silentText } from '@/widgets/families/house/shared/operationTexts';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import SizeStages, { themeMeasures } from '@/widgets/families/shared/SizeStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseOverviewCollectionContextProps } from '@/types';

import { HOUSE_OVERVIEW_TYPE_NAME } from './houseOverviewFields';
import { HOUSE_OVERVIEW_START, houseOverviewPlan, type HouseOverviewPartSizes } from './houseOverviewPlan';
import {
    houseTexts,
    mainAction,
    type HouseCounter,
    type HouseMainAction,
    type HouseMessage,
} from './houseOverviewTexts';

/** The symbol of each counter. */
const COUNTER_ICONS: Readonly<Record<OpenKind, ComponentType<SvgIconProps>>> = {
    window: WindowOutlined,
    lock: DoorFrontOutlined,
    light: LightbulbOutlined,
};

/** One line that ends with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/** The house of an installation that has none yet. */
const NOT_SET_UP = { rooms: [], building: BUILDINGS[0] } as const;

/**
 * The place of the picture: a message, the house and the notes on its list.
 *
 * @param props - Component props.
 * @param props.house - The house.
 * @param props.highlight - What stands out in it.
 * @param props.message - The message.
 * @param props.notes - Who did not react, and what is to know of the device list.
 * @param props.parts - The sizes.
 * @returns The content of the picture's place.
 */
function PicturePlace({
    house,
    highlight,
    message,
    notes,
    parts,
}: {
    house: House;
    highlight: Highlight | undefined;
    message: HouseMessage | undefined;
    notes: readonly string[];
    parts: HouseOverviewPartSizes;
}): ReactElement {
    const { label, line } = useNeutralColors();
    const werttext = useWerttext();
    const drawn = house.kind === 'list' || house.kind === 'missing';
    const textSx = { flex: 'none', px: parts.gapUnits, maxWidth: '100%', boxSizing: 'border-box' } as const;
    return (
        <>
            {message ? (
                <Box
                    role={message.alarm ? 'alert' : undefined}
                    sx={{ ...textSx, py: 1, overflowWrap: 'anywhere' }}
                >
                    <Box sx={{ fontSize: parts.title, fontWeight: 600, color: message.alarm ? 'inherit' : werttext }}>
                        {message.title}
                    </Box>
                    <Box
                        sx={{
                            fontSize: message.alarm ? parts.title : parts.text,
                            color: message.alarm ? 'inherit' : label,
                        }}
                    >
                        {message.text}
                    </Box>
                </Box>
            ) : null}
            {drawn ? (
                <Box sx={{ position: 'relative', flex: 1, alignSelf: 'stretch', minHeight: 0 }}>
                    {house.kind === 'list' ? (
                        <HousePicture
                            list={house.list}
                            situation={house.situation}
                            highlight={highlight}
                        />
                    ) : (
                        <HousePicture list={NOT_SET_UP} />
                    )}
                </Box>
            ) : message ? null : (
                <HomeOutlined
                    aria-hidden
                    sx={{ fontSize: parts.pictureSymbol, color: line }}
                />
            )}
            {notes.map(note => (
                <Box
                    key={note}
                    data-house-note=""
                    sx={{ ...textSx, py: 0.75, fontSize: parts.note, color: message?.alarm ? 'inherit' : label }}
                >
                    {note}
                </Box>
            ))}
        </>
    );
}

/**
 * What a counter speaks of, as far as it is in the picture: what is open and what is not readable.
 *
 * @param house - The house.
 * @param kind - The Geräteart of the counter.
 * @returns The rooms and the door; `undefined` when nothing of it is in the picture.
 */
function highlightOf(house: House, kind: OpenKind): Highlight | undefined {
    if (house.kind !== 'list' || !house.situation.current) {
        return undefined;
    }
    const { open, unreadable } = house.situation;
    const about = [...open, ...unreadable].filter(({ device }) => device.kind === kind);
    if (kind === 'lock') {
        return about.length ? { rooms: new Set(), door: true } : undefined;
    }
    const ids = new Set(about.map(({ room }) => room?.id));
    const rooms = new Set([...roomsByPlace(house.list).values()].map(({ id }) => id).filter(id => ids.has(id)));
    return rooms.size ? { rooms, door: false } : undefined;
}

/**
 * A counter: the button that makes its rooms stand out in the picture.
 *
 * @param props - Component props.
 * @param props.counter - What it says.
 * @param props.parts - The sizes.
 * @param props.pressed - Whether its rooms stand out.
 * @param props.onPress - Lets them stand out, or no more; none while nothing of it is in the picture.
 * @returns The counter.
 */
function Counter({
    counter,
    parts,
    pressed,
    onPress,
}: {
    counter: HouseCounter;
    parts: HouseOverviewPartSizes;
    pressed: boolean;
    onPress: (() => void) | undefined;
}): ReactElement {
    const neutral = useNeutralColors();
    const accent = useAccentColors();
    const reducedMotion = useReducedMotion();
    const werttext = useWerttext();
    const Icon = COUNTER_ICONS[counter.kind];
    const label = pressed ? accent.text : neutral.label;
    return (
        <ButtonBase
            aria-pressed={pressed}
            disableRipple={reducedMotion || !onPress}
            // Not `disabled`: what is open may close while the focus is here.
            {...(onPress ? { onClick: onPress } : { 'aria-disabled': true })}
            sx={{
                justifyContent: 'flex-start',
                gap: parts.counterGapUnits,
                width: '100%',
                height: parts.counter,
                px: parts.counterPadUnits,
                borderRadius: `${parts.counterRadius}px`,
                boxSizing: 'border-box',
                border: 1,
                // The translucent Haarlinie lies over the card beneath, not over the part's own surface.
                backgroundClip: 'padding-box',
                borderColor: pressed ? 'transparent' : neutral.hairline,
                bgcolor: pressed ? accent.surface : neutral.raised.first.surface,
                color: 'inherit',
                font: 'inherit',
                textAlign: 'start',
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                ...(onPress
                    ? { '&:hover': { bgcolor: pressed ? accent.surface : neutral.raised.first.hover } }
                    : { cursor: 'default' }),
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            <Icon
                aria-hidden
                sx={{ flex: 'none', fontSize: parts.counterIcon, color: label }}
            />
            <Box sx={{ minWidth: 0 }}>
                <Box
                    data-house-counter-label=""
                    title={counter.label}
                    sx={{ ...ONE_LINE, fontSize: parts.counterLabel, color: label }}
                >
                    {counter.label}
                </Box>
                <Box
                    data-house-counter-value=""
                    title={counter.value}
                    sx={{ ...ONE_LINE, fontSize: parts.counterValue, fontWeight: 600, color: werttext }}
                >
                    {counter.value}
                </Box>
            </Box>
        </ButtonBase>
    );
}

/**
 * The button „Alles aus“.
 *
 * @param props - Component props.
 * @param props.action - What it says and does.
 * @param props.parts - The sizes.
 * @param props.beside - Whether it stands in the row of the counters.
 * @returns The button.
 */
function MainButton({
    action: { label, run },
    parts,
    beside,
}: {
    action: HouseMainAction;
    parts: HouseOverviewPartSizes;
    beside: boolean;
}): ReactElement {
    const height = beside ? parts.counter : parts.action;
    const neutral = useNeutralColors();
    const accent = useAccentColors();
    const reducedMotion = useReducedMotion();
    return (
        <ButtonBase
            data-house-action=""
            disableRipple={reducedMotion || !run}
            // Not `disabled`: what it does changes while the focus is here.
            {...(run ? { onClick: run } : { 'aria-disabled': true })}
            sx={{
                gridColumn: beside ? undefined : '1 / -1',
                minWidth: 0,
                height,
                px: parts.actionPadUnits,
                borderRadius: `${Math.min(parts.counterRadius, height / 2)}px`,
                boxSizing: 'border-box',
                border: 1,
                borderColor: run ? 'transparent' : neutral.hairline,
                bgcolor: run ? accent.surface : 'transparent',
                color: run ? accent.text : neutral.label,
                fontSize: parts.actionText,
                fontWeight: 600,
                transition: reducedMotion ? 'none' : 'background-color 150ms',
                ...(run ? { '&:hover': { bgcolor: accent.hover } } : { cursor: 'default' }),
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            <Box
                component="span"
                title={label}
                sx={ONE_LINE}
            >
                {label}
            </Box>
        </ButtonBase>
    );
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
    const { raised, hairline } = useNeutralColors();
    const alarm = useToneColors('störung');
    const house = useHouse();
    const operation = useHouseOperation();
    const { silent } = operation;
    const { line, chip, message, notes, counters } = houseTexts(house, lang);
    const action = mainAction(house, operation);
    const [chosen, setChosen] = useState<OpenKind>();
    const highlight = chosen && highlightOf(house, chosen);
    const typeName = translate(HOUSE_OVERVIEW_TYPE_NAME);
    const name = data.bezeichnung || undefined;
    // The translucent Haarlinie lies over the card beneath, not over the part's own surface.
    const raisedSx = {
        bgcolor: raised.first.surface,
        backgroundClip: 'padding-box',
        border: 1,
        borderColor: hairline,
        boxSizing: 'border-box',
    } as const;

    return (
        <SizeStages
            // Voll in every box.
            rule={() => 'voll'}
            data={undefined}
            ansicht={undefined}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_OVERVIEW_START.dialogSize}
            renderTile={() => null}
            renderStage={(_stage, box) => {
                const plan = houseOverviewPlan(box, { measures: themeMeasures(theme) });
                const { head, parts } = plan.sizes;
                const beside = plan.action === 'beside';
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
                            secondLine={line}
                            chips={chip ? [chip] : []}
                            form="zeile"
                            symbol={<HomeOutlined sx={{ fontSize: head.icon }} />}
                            sizes={head}
                        />
                        <Box
                            data-house-picture=""
                            sx={{
                                ...raisedSx,
                                ...(message?.alarm
                                    ? { bgcolor: alarm.surface, color: alarm.text, borderColor: 'transparent' }
                                    : {}),
                                flex: 1,
                                minHeight: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: `${parts.pictureRadius}px`,
                                textAlign: 'center',
                                overflow: 'hidden',
                            }}
                        >
                            <OnRaisedSurface level="first">
                                <PicturePlace
                                    house={house}
                                    highlight={highlight}
                                    message={message}
                                    notes={silent.length ? [silentText(silent), ...notes] : notes}
                                    parts={parts}
                                />
                            </OnRaisedSurface>
                        </Box>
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
                                    {counters.map(counter => {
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
                                                    parts={parts}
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
                            <MainButton
                                action={action}
                                parts={parts}
                                beside={beside}
                            />
                        </Box>
                    </Box>
                );
            }}
        />
    );
}
