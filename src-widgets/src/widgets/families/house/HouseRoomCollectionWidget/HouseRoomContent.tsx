/**
 * The content of the widget „Raum“ by its size stage (ADR-0122): in Voll its Kartenkopf, the window of the room and
 * below it the temperature and the switch of its lamps; in Einfach the window beside all of it; in the smallest the
 * tile of the house family.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/HouseRoomContent
 * @remarks
 * Shows a room of the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it
 * says comes from `roomView`, its sizes from `roomPlan`, the window from `RoomPicture`. A message stands above the
 * window, never on it: smoke, in this room or in another; without a room it stands alone. In Einfach it takes the place
 * of the window and leaves the name and the switch: light is of use on the way out.
 *
 * The switch does what the family's action of the room does (`widgets/families/house/shared/HouseOperation`) and shows
 * what that would change: a lamp that „stays on“ lights the window, but is not switched. Where the lamps can not be
 * operated it shows their state and is locked. Who did not react is named below the window.
 */
import MeetingRoomOutlined from '@mui/icons-material/MeetingRoomOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { useHouseOperation, type HouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import HouseSizeStages from '@/widgets/families/house/shared/HouseSizeStages';
import { silentText } from '@/widgets/families/house/shared/operationTexts';
import PicturePlace from '@/widgets/families/house/shared/PicturePlace';
import { UNKNOWN } from '@/widgets/families/house/shared/stateLabels';
import { ONE_LINE } from '@/widgets/families/house/shared/textLines';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { themeMeasures } from '@/widgets/families/shared/SizeStages';
import ToggleSwitch from '@/widgets/families/shared/ToggleSwitch';
import type { HouseRoomCollectionContextProps } from '@/types';

import { HOUSE_ROOM_TYPE_NAME } from './houseRoomFields';
import RoomPicture from './RoomPicture';
import { ROOM_START, roomDialogHeight, roomPlan, roomStage, simpleColumn, type RoomPartSizes } from './roomPlan';
import { shortTemperature, type RoomTemperature } from './roomTemperature';
import { roomView, type RoomView } from './roomView';

/** Two lines that end with an ellipsis. */
const TWO_LINES = {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
} as const;

/** Digits that do not jump as the number changes. */
const NUMBER = {
    fontWeight: 300,
    lineHeight: 1,
    letterSpacing: '-0.03em',
    fontVariantNumeric: 'tabular-nums',
} as const;

/** Props of {@link LightSwitch}. */
interface LightSwitchProps {
    readonly name: string;
    readonly light: NonNullable<RoomView['light']>;
    readonly action: ReturnType<HouseOperation['room']>;
}

/** The switch of all lamps of the room. */
const LightSwitch = ({ name, light, action }: LightSwitchProps): ReactElement => (
    <ToggleSwitch
        on={action ? action.does === 'off' : light === 'on'}
        locked={!action || !!action.held}
        name={translate('house_raumkarte_schalter', name)}
        says={light === 'unknown' ? translate('house_zustand_unbekannt') : undefined}
        onToggle={() => action?.run()}
    />
);

/** The temperature with its unit raised beside it. */
const LargeTemperature = ({
    temperature: { number, unit },
    parts,
}: {
    temperature: RoomTemperature;
    parts: RoomPartSizes;
}): ReactElement => (
    <Box
        data-house-temperature=""
        sx={{ display: 'flex', alignItems: 'flex-start', color: useWerttext() }}
    >
        <Box
            component="span"
            sx={{ ...NUMBER, fontSize: parts.temperature }}
        >
            {number}
        </Box>
        <Box
            component="span"
            sx={{
                ml: 0.6,
                mt: `${parts.unitLift}px`,
                fontSize: parts.unit,
                lineHeight: 1,
                color: useNeutralColors().label,
            }}
        >
            {number === UNKNOWN ? null : unit}
        </Box>
    </Box>
);

/** The window of the room, or what is outside; nothing without a room. */
const windowOf = (house: House, { room, state, garden }: RoomView): ReactElement | undefined =>
    room && house.kind === 'list' ? (
        <RoomPicture
            room={room}
            building={house.list.building}
            state={state}
            garden={garden}
            hasLamp={house.situation.devices.some(
                ({ device, room: its }) => device.kind === 'light' && its?.id === room.id,
            )}
            current={house.situation.current}
        />
    ) : undefined;

/** Props of {@link Simple}. */
interface SimpleProps extends Omit<LightSwitchProps, 'light'> {
    readonly house: House;
    readonly view: RoomView;
    readonly silent: string | undefined;
    readonly parts: RoomPartSizes;
    readonly spacing: number;
}

/** Einfach. */
function Simple({ house, view, name, action, silent, parts, spacing }: SimpleProps): ReactElement {
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    const { room, message, light, temperature, short } = view;
    const toggle = room && light ? <LightSwitch {...{ name, light, action }} /> : null;
    const place = { Symbol: MeetingRoomOutlined, sizes: parts, radius: parts.simpleRadius };
    const title = (
        <Box
            data-heating-head-name=""
            title={name}
            sx={{ ...ONE_LINE, fontSize: parts.simpleName, lineHeight: 1.4, fontWeight: 500, color: werttext }}
        >
            {name}
        </Box>
    );
    if (message) {
        return (
            <Box
                sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, width: '100%', height: '100%', minHeight: 0 }}
            >
                <PicturePlace
                    {...place}
                    message={message}
                    oneLine
                />
                {toggle ? (
                    <Box sx={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        {title}
                        {toggle}
                    </Box>
                ) : null}
            </Box>
        );
    }
    const said = silent ?? short;
    return (
        <Box sx={{ display: 'flex', gap: parts.simpleGapUnits, width: '100%', height: '100%', minHeight: 0 }}>
            <PicturePlace
                {...place}
                picture={windowOf(house, view)}
                flex="1.15 1 0"
            />
            <Box
                sx={{
                    flex: '1 1 0',
                    minWidth: simpleColumn(parts, spacing),
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                }}
            >
                <Box sx={{ minWidth: 0 }}>
                    {title}
                    <Box
                        data-heating-head-second=""
                        title={said}
                        sx={{ ...TWO_LINES, fontSize: parts.simpleLine, lineHeight: 1.5, color: label }}
                    >
                        {said}
                    </Box>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Box
                        data-house-temperature={temperature ? '' : undefined}
                        sx={{ ...NUMBER, fontSize: parts.simpleTemperature, color: werttext }}
                    >
                        {temperature ? shortTemperature(temperature) : null}
                    </Box>
                    {toggle}
                </Box>
            </Box>
        </Box>
    );
}

/**
 * The content of the widget „Raum“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseRoomContent(): ReactElement {
    const {
        widget: { data },
        lang,
    } = useContext(CollectionContext) as HouseRoomCollectionContextProps;
    const theme = useTheme();
    const { label } = useNeutralColors();
    const house = useHouse();
    const operation = useHouseOperation();
    const view = roomView(house, data.raum ?? '', lang);
    const { room, line, chip, notes, temperature, light, tile } = view;
    const action = room && operation.room(room.id);
    const notReacting = operation.silent.filter(one => one.room && one.room.id === room?.id);
    const silent = notReacting.length ? silentText(notReacting) : undefined;
    const typeName = translate(HOUSE_ROOM_TYPE_NAME);
    const name = data.bezeichnung || room?.name || undefined;
    const measures = themeMeasures(theme);

    return (
        <HouseSizeStages
            rule={(box, input) => roomStage(box, input)}
            data={{ measures }}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={ROOM_START.dialogSize}
            dialogContentHeight={area => roomDialogHeight(area, { measures })}
            tile={tile}
            renderStage={(stage, box) => {
                const { sizes, layout } = roomPlan(stage, box, { measures });
                const { head, parts } = sizes;
                if (!layout) {
                    return (
                        <Simple
                            {...{ house, view, action, silent, parts }}
                            name={name ?? typeName}
                            spacing={measures.spacing}
                        />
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
                            secondLine={layout.labels ? line : view.brief.text}
                            chips={chip && layout.labels ? [chip] : []}
                            form="zeile"
                            symbol={layout.symbol ? <MeetingRoomOutlined sx={{ fontSize: head.icon }} /> : undefined}
                            sizes={head}
                        />
                        <PicturePlace
                            picture={windowOf(house, view)}
                            Symbol={MeetingRoomOutlined}
                            message={view.message}
                            notes={[...(silent ? [silent] : []), ...notes]}
                            sizes={parts}
                            radius={parts.pictureRadius}
                        />
                        {room && (temperature || light) ? (
                            <Box
                                sx={{
                                    flex: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 1,
                                    px: 0.5,
                                }}
                            >
                                {temperature ? (
                                    <LargeTemperature
                                        temperature={temperature}
                                        parts={parts}
                                    />
                                ) : (
                                    <span />
                                )}
                                {light ? (
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
                                        {layout.labels ? (
                                            <Box
                                                data-house-light-label=""
                                                sx={{ fontSize: parts.light, color: label, textAlign: 'end' }}
                                            >
                                                {translate(
                                                    action?.held === 'smoke'
                                                        ? 'house_licht_bleibt_an'
                                                        : 'house_zaehler_licht',
                                                )}
                                            </Box>
                                        ) : null}{' '}
                                        <LightSwitch {...{ name: name ?? typeName, light, action }} />
                                    </Box>
                                ) : null}
                            </Box>
                        ) : null}
                    </Box>
                );
            }}
        />
    );
}
