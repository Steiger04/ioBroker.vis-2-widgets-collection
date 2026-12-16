/**
 * The content of the widget „Haus“: its Kartenkopf, the place of the picture and the counters of windows, front door
 * and light.
 *
 * @module widgets/families/house/HouseOverviewCollectionWidget/HouseOverviewContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. What it says
 * comes from `houseOverviewTexts`, its sizes from `houseOverviewPlan`. The picture is not drawn yet: its place shows
 * the family's symbol, or the message that comes before it — smoke, no list, not set up.
 */
import DoorFrontOutlined from '@mui/icons-material/DoorFrontOutlined';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined';
import WindowOutlined from '@mui/icons-material/WindowOutlined';
import { Box, useTheme, type SvgIconProps } from '@mui/material';
import { useContext, type ComponentType, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { useHouse } from '@/widgets/families/house/shared/House';
import type { OpenKind } from '@/widgets/families/house/shared/houseSituation';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import SizeStages, { themeMeasures } from '@/widgets/families/shared/SizeStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseOverviewCollectionContextProps } from '@/types';

import { HOUSE_OVERVIEW_TYPE_NAME } from './houseOverviewFields';
import { HOUSE_OVERVIEW_START, houseOverviewPlan, type HouseOverviewPartSizes } from './houseOverviewPlan';
import { houseTexts, type HouseCounter, type HouseMessage } from './houseOverviewTexts';

/** The symbol of each counter. */
const COUNTER_ICONS: Readonly<Record<OpenKind, ComponentType<SvgIconProps>>> = {
    window: WindowOutlined,
    lock: DoorFrontOutlined,
    light: LightbulbOutlined,
};

/** One line that ends with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/**
 * What stands in the picture's place: a message, or the family's symbol.
 *
 * @param props - Component props.
 * @param props.message - The message.
 * @param props.notes - What is to know of the device list.
 * @param props.parts - The sizes.
 * @returns The content of the picture's place.
 */
function PicturePlace({
    message,
    notes,
    parts,
}: {
    message: HouseMessage | undefined;
    notes: readonly string[];
    parts: HouseOverviewPartSizes;
}): ReactElement {
    const { label, line } = useNeutralColors();
    const werttext = useWerttext();
    return (
        <>
            {message ? (
                <Box
                    role={message.alarm ? 'alert' : undefined}
                    sx={{ maxWidth: '100%', overflowWrap: 'anywhere' }}
                >
                    <Box sx={{ fontSize: parts.title, fontWeight: 600, color: message.alarm ? 'inherit' : werttext }}>
                        {message.title}
                    </Box>
                    <Box
                        sx={{
                            mt: 0.5,
                            fontSize: message.alarm ? parts.title : parts.text,
                            color: message.alarm ? 'inherit' : label,
                        }}
                    >
                        {message.text}
                    </Box>
                </Box>
            ) : (
                <HomeOutlined
                    aria-hidden
                    sx={{ fontSize: parts.pictureSymbol, color: line }}
                />
            )}
            {notes.map(note => (
                <Box
                    key={note}
                    data-house-note=""
                    sx={{ fontSize: parts.note, color: message?.alarm ? 'inherit' : label }}
                >
                    {note}
                </Box>
            ))}
        </>
    );
}

/**
 * A counter.
 *
 * @param props - Component props.
 * @param props.counter - What it says.
 * @param props.parts - The sizes.
 * @returns The counter.
 */
function Counter({ counter, parts }: { counter: HouseCounter; parts: HouseOverviewPartSizes }): ReactElement {
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    const Icon = COUNTER_ICONS[counter.kind];
    return (
        <>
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
        </>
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
    const { line, chip, message, notes, counters } = houseTexts(useHouse(), lang);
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
            // One arrangement for every box.
            rule={() => 'voll'}
            data={undefined}
            ansicht={undefined}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_OVERVIEW_START.dialogSize}
            renderTile={() => null}
            renderStage={(_stage, box) => {
                const { head, parts } = houseOverviewPlan(box, { measures: themeMeasures(theme) }).sizes;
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
                                gap: parts.gapUnits,
                                p: parts.gapUnits,
                                borderRadius: `${parts.pictureRadius}px`,
                                textAlign: 'center',
                                overflow: 'hidden',
                            }}
                        >
                            <OnRaisedSurface level="first">
                                <PicturePlace
                                    message={message}
                                    notes={notes}
                                    parts={parts}
                                />
                            </OnRaisedSurface>
                        </Box>
                        <Box
                            component="ul"
                            sx={{
                                flex: 'none',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                gap: parts.gapUnits,
                                m: 0,
                                p: 0,
                                listStyle: 'none',
                            }}
                        >
                            <OnRaisedSurface level="first">
                                {counters.map(counter => (
                                    <Box
                                        key={counter.kind}
                                        component="li"
                                        data-house-counter={counter.kind}
                                        sx={{
                                            ...raisedSx,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: parts.counterGapUnits,
                                            minWidth: 0,
                                            height: parts.counter,
                                            px: parts.counterPadUnits,
                                            borderRadius: `${parts.counterRadius}px`,
                                        }}
                                    >
                                        <Counter
                                            counter={counter}
                                            parts={parts}
                                        />
                                    </Box>
                                ))}
                            </OnRaisedSurface>
                        </Box>
                    </Box>
                );
            }}
        />
    );
}
