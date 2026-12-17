/**
 * The content of the widget „Gute Nacht“ by its size stage (ADR-0122): in Voll its Kartenkopf, the small house under
 * the moon, the word with its line and the button; in Einfach the word beside the moon; in the smallest the tile of the
 * house family.
 *
 * @module widgets/families/house/HouseGoodNightCollectionWidget/HouseGoodNightContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it says and
 * how full the moon is comes from `goodNightView`, its sizes from `houseGoodNightPlan`. A message stands above the
 * house, never on it, and takes the place of the words; in Einfach it stands alone.
 *
 * The moon and the button do the same, „Alles aus“ of the family (`widgets/families/house/shared/HouseOperation`); only
 * the button takes it back, and neither ever unlocks. Nothing else can be tapped here: the rooms are too small for a
 * finger; in the preview of „Haus einrichten“ they are chosen as in every picture there. Who did not react is named
 * below the house, in Einfach in the line.
 *
 * With reduced motion there is no sequence to see: the house stays as it was until all have been told, then it changes
 * once. Smoke and a lost connection show at once.
 */
import BedtimeOutlined from '@mui/icons-material/BedtimeOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import ActionButton from '@/widgets/families/house/shared/ActionButton';
import { BUILDINGS } from '@/widgets/families/house/shared/deviceList';
import HousePicture from '@/widgets/families/house/shared/drawing/HousePicture';
import Outdoors from '@/widgets/families/house/shared/drawing/Outdoors';
import { TAP_FOCUS_SX, type Tap } from '@/widgets/families/house/shared/drawing/TapTarget';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { houseBrief } from '@/widgets/families/house/shared/houseBrief';
import HouseMessageText from '@/widgets/families/house/shared/HouseMessageText';
import { OnlyShown, useHouseOperation, type HouseAction } from '@/widgets/families/house/shared/HouseOperation';
import HouseSizeStages, { briefTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { houseTexts } from '@/widgets/families/house/shared/houseTexts';
import { mainAction } from '@/widgets/families/house/shared/mainAction';
import { silentText } from '@/widgets/families/house/shared/operationTexts';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { themeMeasures } from '@/widgets/families/shared/SizeStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseGoodNightCollectionContextProps } from '@/types';

import { goodNightView, type GoodNightView } from './goodNightView';
import { HOUSE_GOOD_NIGHT_TYPE_NAME } from './houseGoodNightFields';
import {
    HOUSE_GOOD_NIGHT_START,
    houseGoodNightDialogHeight,
    houseGoodNightPlan,
    houseGoodNightStage,
    SIMPLE_WORDS_SHARE,
    WORD_LINE,
    type GoodNightPartSizes,
} from './houseGoodNightPlan';
import Moon, { type MoonProps } from './Moon';

/** One line that ends with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/** Two lines that end with an ellipsis. */
const TWO_LINES = {
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
} as const;

/** The large word. */
const WORD = { fontWeight: 300, lineHeight: WORD_LINE, letterSpacing: '-0.03em' } as const;

/** The house of an installation that has none yet. */
const NOT_SET_UP = { rooms: [], building: BUILDINGS[0] } as const;

/** Where the moon stands above the small house, and its radius, as shares of the height of the picture. */
const ABOVE_HOUSE = { middle: 0.31, radius: 0.17 } as const;

/** The drawing of the moon that stands alone: its box around the middle, and its radius in it. */
const ALONE = { viewBox: '-100 -100 200 200', at: { x: 0, y: 0, radius: 62 } } as const;

/** What the moon shows and does. */
type MoonLook = Omit<MoonProps, 'at'>;

/** A house as it was while something changes step by step; anything else shows at once. */
function useWhileHeld(house: House, held: boolean): House {
    const [kept, setKept] = useState(house);
    if (!held && kept !== house) {
        setKept(house);
    }
    return held ? kept : house;
}

/** Whether the way to what was asked for may stay unseen: not when there is smoke, or nobody knows how it goes on. */
const mayWait = (house: House): boolean =>
    house.kind === 'list' && house.situation.current && !house.situation.smoke.length;

/** What a tap on the moon does. */
const moonTap = (action: HouseAction | undefined, does: string | undefined): Tap | undefined =>
    action && { hint: action.held ? undefined : does, held: !!action.held, onTap: action.run };

/** The small house under the moon; nothing while nobody knows its Bauform. */
function SmallHouse({ house, moon }: { house: House; moon: MoonLook }): ReactElement | null {
    const { chooseRoom } = useHouseOperation();
    if (house.kind !== 'list' && house.kind !== 'missing') {
        return null;
    }
    const picture = (
        <HousePicture
            {...(house.kind === 'list' ? { list: house.list, situation: house.situation } : { list: NOT_SET_UP })}
            atNight={({ x, y, width, height }) => (
                <Moon
                    {...moon}
                    at={{
                        x: x + width / 2,
                        y: y + height * ABOVE_HOUSE.middle,
                        radius: height * ABOVE_HOUSE.radius,
                    }}
                />
            )}
        />
    );
    return (
        <Box sx={{ position: 'relative', flex: 1, alignSelf: 'stretch', minHeight: 0 }}>
            {chooseRoom ? picture : <OnlyShown>{picture}</OnlyShown>}
        </Box>
    );
}

/** Props of {@link Place}. */
interface PlaceProps {
    readonly radius: number;
    /** Whether it stands in the colours of the smoke alarm. */
    readonly alarm: boolean;
    /** Where it stands beside the other parts. */
    readonly sx?: Readonly<Record<string, unknown>>;
    readonly children: ReactNode;
}

/** The raised place of the picture and of a message. */
function Place({ radius, alarm, sx, children }: PlaceProps): ReactElement {
    const { raised, hairline } = useNeutralColors();
    const colors = useToneColors('störung');
    return (
        <Box
            data-house-picture=""
            sx={{
                position: 'relative',
                flex: 1,
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxSizing: 'border-box',
                border: 1,
                // The translucent Haarlinie lies over the card beneath, not over the part's own surface.
                backgroundClip: 'padding-box',
                borderColor: alarm ? 'transparent' : hairline,
                bgcolor: alarm ? colors.surface : raised.first.surface,
                color: alarm ? colors.text : undefined,
                borderRadius: `${radius}px`,
                textAlign: 'center',
                overflow: 'hidden',
                ...sx,
            }}
        >
            <OnRaisedSurface level="first">{children}</OnRaisedSurface>
        </Box>
    );
}

/** Props of {@link Simple}. */
interface SimpleProps {
    readonly name: string;
    readonly view: GoodNightView;
    readonly moon: MoonLook;
    /** Who did not react. */
    readonly silent: string | undefined;
    readonly parts: GoodNightPartSizes;
}

/** Einfach. */
function Simple({ name, view: { message, words }, moon, silent, parts }: SimpleProps): ReactElement {
    const { socket } = useContext(CollectionContext);
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    if (message) {
        return (
            <Place
                radius={parts.simpleRadius}
                alarm={!!message.alarm}
                // A message of many rooms can be read to its end.
                sx={{ width: '100%', height: '100%', justifyContent: 'safe center', overflow: 'auto' }}
            >
                <HouseMessageText
                    message={message}
                    oneLine
                    sizes={parts}
                    padding={parts.gapUnits}
                />
            </Place>
        );
    }
    const line = silent ?? words?.short;
    return (
        <Box sx={{ display: 'flex', gap: parts.simpleGapUnits, width: '100%', height: '100%', minHeight: 0 }}>
            <Box
                sx={{
                    flex: `${SIMPLE_WORDS_SHARE} 1 0`,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                }}
            >
                <Box
                    data-heating-head-name=""
                    title={name}
                    sx={{ ...ONE_LINE, fontSize: parts.simpleName, lineHeight: 1.4, fontWeight: 500, color: werttext }}
                >
                    {name}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                    <Box
                        data-house-word=""
                        title={words?.word}
                        sx={{ ...TWO_LINES, ...WORD, fontSize: parts.simpleWord, color: werttext }}
                    >
                        {words?.word}
                    </Box>
                    <Box
                        data-house-word-line=""
                        title={line}
                        sx={{ ...TWO_LINES, fontSize: parts.simpleLine, lineHeight: 1.5, color: label }}
                    >
                        {line}
                    </Box>
                </Box>
            </Box>
            <Place
                radius={parts.simpleRadius}
                alarm={false}
                sx={{ flex: '1 1 0' }}
            >
                <Outdoors
                    connection={socket}
                    alwaysNight
                >
                    <Box
                        component="svg"
                        viewBox={ALONE.viewBox}
                        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', ...TAP_FOCUS_SX }}
                    >
                        <Moon
                            {...moon}
                            at={ALONE.at}
                        />
                    </Box>
                </Outdoors>
            </Place>
        </Box>
    );
}

/** The large word with its line, below the picture in Voll. */
function Words({ words, parts }: { words: GoodNightView['words']; parts: GoodNightPartSizes }): ReactElement | null {
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    return words ? (
        <Box sx={{ flex: 'none', minWidth: 0, px: 0.5 }}>
            <Box
                data-house-word=""
                title={words.word}
                sx={{ ...ONE_LINE, ...WORD, fontSize: parts.word, color: werttext }}
            >
                {words.word}
            </Box>
            <Box
                data-house-word-line=""
                title={words.line}
                sx={{ ...TWO_LINES, fontSize: parts.line, lineHeight: 1.5, color: label }}
            >
                {words.line}
            </Box>
        </Box>
    ) : null;
}

/**
 * The content of the widget „Gute Nacht“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseGoodNightContent(): ReactElement {
    const {
        widget: { data },
        lang,
    } = useContext(CollectionContext) as HouseGoodNightCollectionContextProps;
    const theme = useTheme();
    const { label, line: symbolColor } = useNeutralColors();
    const reducedMotion = useReducedMotion();
    const now = useHouse();
    const operation = useHouseOperation();
    const off = operation.off('house');
    const house = useWhileHeld(now, reducedMotion && operation.running && mayWait(now));
    const view = goodNightView(house, operation.running || off?.held === 'busy', lang);
    const { line, chip, notes } = houseTexts(house, lang);
    const { message, words, tapDoes } = view;
    const brief = houseBrief(house, lang);
    const silent = operation.silent.length ? silentText(operation.silent) : undefined;
    const typeName = translate(HOUSE_GOOD_NIGHT_TYPE_NAME);
    const action = mainAction(house, operation, typeName);
    const moon: MoonLook = { share: view.moon, says: view.moonSays, tap: moonTap(off, tapDoes) };
    const name = data.bezeichnung || undefined;
    const measures = themeMeasures(theme);

    return (
        <HouseSizeStages
            rule={(box, input) => houseGoodNightStage(box, input)}
            data={{ measures }}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_GOOD_NIGHT_START.dialogSize}
            dialogContentHeight={() => houseGoodNightDialogHeight({ measures })}
            tile={briefTile(brief, {
                smoke: translate('house_rauch'),
                open: translate('house_noch', String(brief.open)),
                calm: translate('house_nacht_schlaf_gut'),
            })}
            renderStage={(stage, box) => {
                const { sizes, layout } = houseGoodNightPlan(stage, box, { measures });
                const { head, parts } = sizes;
                if (!layout) {
                    return <Simple {...{ name: name ?? typeName, view, moon, silent, parts }} />;
                }
                const picture = (
                    <SmallHouse
                        house={house}
                        moon={moon}
                    />
                );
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
                            symbol={layout.symbol ? <BedtimeOutlined sx={{ fontSize: head.icon }} /> : undefined}
                            sizes={head}
                        />
                        <Place
                            radius={parts.pictureRadius}
                            alarm={!!message?.alarm}
                        >
                            {message ? (
                                <HouseMessageText
                                    message={message}
                                    sizes={parts}
                                    padding={parts.gapUnits}
                                />
                            ) : house.kind === 'list' ? null : (
                                <BedtimeOutlined
                                    aria-hidden
                                    sx={{ fontSize: parts.pictureSymbol, color: symbolColor }}
                                />
                            )}
                            {picture}
                            {[...(silent ? [silent] : []), ...notes].map(note => (
                                <Box
                                    key={note}
                                    data-house-note=""
                                    sx={{
                                        flex: 'none',
                                        maxWidth: '100%',
                                        boxSizing: 'border-box',
                                        px: parts.gapUnits,
                                        py: 0.75,
                                        fontSize: parts.note,
                                        color: message?.alarm ? 'inherit' : label,
                                    }}
                                >
                                    {note}
                                </Box>
                            ))}
                        </Place>
                        <Words {...{ words, parts }} />
                        <ActionButton
                            data-house-action=""
                            label={action.label}
                            says={action.run && action.label === typeName ? `${typeName}: ${tapDoes}` : undefined}
                            onPress={action.run}
                            sizes={{
                                height: parts.action,
                                radius: parts.actionRadius,
                                padUnits: parts.actionPadUnits,
                                font: parts.actionText,
                            }}
                            sx={{ flex: 'none', minWidth: 0 }}
                        />
                    </Box>
                );
            }}
        />
    );
}
