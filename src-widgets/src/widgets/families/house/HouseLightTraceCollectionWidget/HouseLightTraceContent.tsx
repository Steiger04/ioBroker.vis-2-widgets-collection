/**
 * The content of the widget „Lichtspur“ by its size stage (ADR-0122): in Voll the Kartenkopf with what the lanes say
 * of the moment, its time and the play button over the lanes of the last 24 hours; in Einfach the name and the time
 * over the lanes; in the smallest the tile of the house family with where light is on now.
 *
 * @module widgets/families/house/HouseLightTraceCollectionWidget/HouseLightTraceContent
 * @remarks
 * Operates nothing. Smoke and everything that keeps the house from being read stands above the lanes
 * (`widgets/families/house/shared/houseMessages`); whose day is not known stands in its lane or, where the lane shows
 * something else, below them.
 */
import FastForwardRounded from '@mui/icons-material/FastForwardRounded';
import PauseRounded from '@mui/icons-material/PauseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import ViewTimelineOutlined from '@mui/icons-material/ViewTimelineOutlined';
import { Box, ButtonBase, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { useHouseLocation } from '@/widgets/families/house/shared/houseLocation';
import { houseMessage, listNotes, smokeText, type HouseMessage } from '@/widgets/families/house/shared/houseMessages';
import HouseMessageText from '@/widgets/families/house/shared/HouseMessageText';
import HouseSizeStages from '@/widgets/families/house/shared/HouseSizeStages';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import LiveRegion, { DialogLiveRegion, type Announcement } from '@/widgets/families/shared/LiveRegion';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { themeMeasures } from '@/widgets/families/shared/SizeStages';
import { useToneColors } from '@/widgets/families/shared/toneSurface';
import type { HouseLightTraceCollectionContextProps } from '@/types';

import { HOUSE_LIGHT_TRACE_TYPE_NAME } from './houseLightTraceFields';
import LightTraceLanes, { laneSilence } from './LightTraceLanes';
import {
    LIGHT_TRACE_START,
    lightTraceDialogHeight,
    lightTracePlan,
    lightTraceStage,
    namesWidth,
    type LightTracePartSizes,
} from './lightTracePlan';
import { gapNotes, laneName, momentLine, spokenMoment, timeText, traceTile } from './lightTraceTexts';
import { useLightTrace, type LightTrace } from './useLightTrace';
import { useMomentOfDay, type MomentOfDay } from './useMomentOfDay';

/** The day while there is none to show. */
const NO_DAY = { start: 0, end: 0 } as const;

/** One line that ends with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/**
 * The second line of the Kartenkopf: what the lanes say of the moment, or why they say nothing.
 *
 * @param house - The house.
 * @param trace - The lanes.
 * @param moment - The moment.
 * @param moment.at - When it is.
 * @param moment.isNow - Whether it is now.
 * @param message - What stands above the lanes.
 * @returns The line.
 */
function lineOf(
    house: House,
    trace: LightTrace | undefined,
    { at, isNow }: MomentOfDay,
    message: HouseMessage | undefined,
): string {
    if (house.kind === 'list' && house.situation.smoke.length) {
        return smokeText(house.situation.smoke);
    }
    if (message) {
        return '';
    }
    if (isNow && house.kind === 'list' && !house.situation.current) {
        return translate('house_keine_verbindung');
    }
    return trace ? momentLine(house, trace.lanes, at) : translate('house_wird_gelesen');
}

/**
 * The play button; without motion it goes on by an hour at a tap.
 *
 * @param props - Component props.
 * @param props.moment - The moment.
 * @param props.parts - The sizes.
 * @param props.onSay - Says aloud where the moment stands then.
 * @returns The button.
 */
function PlayButton({
    moment: { playing, play, halt, goOn, at },
    parts,
    onSay,
}: {
    moment: MomentOfDay;
    parts: LightTracePartSizes;
    onSay: (at: number) => void;
}): ReactElement {
    const accent = useAccentColors();
    const still = useReducedMotion();
    const Icon = still ? FastForwardRounded : playing ? PauseRounded : PlayArrowRounded;
    const label = translate(
        still ? 'house_spur_stunde_weiter' : playing ? 'house_spur_anhalten' : 'house_spur_abspielen',
    );
    const press = (): void => {
        if (still) {
            onSay(goOn());
        } else if (playing) {
            halt();
            onSay(at);
        } else {
            play();
        }
    };
    return (
        <ButtonBase
            aria-label={label}
            title={label}
            disableRipple={still}
            onClick={press}
            sx={{
                flex: 'none',
                width: parts.button,
                height: parts.button,
                borderRadius: `${parts.buttonRadius}px`,
                bgcolor: accent.surface,
                color: accent.text,
                transition: still ? 'none' : 'background-color 150ms',
                '&:hover': { bgcolor: accent.hover },
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 },
            }}
        >
            <Icon
                aria-hidden
                sx={{ fontSize: parts.buttonIcon }}
            />
        </ButtonBase>
    );
}

/**
 * The content of the widget „Lichtspur“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseLightTraceContent(): ReactElement {
    const {
        widget: { data },
        lang,
        socket,
    } = useContext(CollectionContext) as HouseLightTraceCollectionContextProps;
    const theme = useTheme();
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    const alarm = useToneColors('störung');
    const house = useHouse();
    const place = useHouseLocation(socket);
    const followed = useLightTrace(socket);
    // A list without anything to trace has no day to play either.
    const trace = followed?.lanes.length ? followed : undefined;
    const moment = useMomentOfDay(trace?.span ?? NO_DAY);
    const [announcement, setAnnouncement] = useState<Announcement>();
    const message =
        houseMessage(house) ??
        (followed && !trace
            ? { title: translate('house_spur_nichts'), text: translate('house_spur_nichts_text') }
            : undefined);
    const line = lineOf(house, trace, moment, message);
    const typeName = translate(HOUSE_LIGHT_TRACE_TYPE_NAME);
    const name = data.bezeichnung || undefined;
    const measures = themeMeasures(theme);
    const time = trace && timeText(moment.at, trace.zone, lang);
    const say = (at: number): void => {
        if (trace) {
            setAnnouncement(before => ({ text: spokenMoment(trace, at, lang), count: (before?.count ?? 0) + 1 }));
        }
    };
    const { devices = [], current = true } = house.kind === 'list' ? house.situation : {};
    const notes = [
        // Where the line speaks of another moment than now.
        ...(trace && !current && !moment.isNow ? [translate('house_keine_verbindung')] : []),
        ...(trace
            ? gapNotes(
                  trace.lanes.filter(lane => !laneSilence(lane, trace.span)),
                  devices,
              )
            : []),
        ...listNotes(house, lang),
    ];

    return (
        <>
            <LiveRegion announcement={announcement} />
            <HouseSizeStages
                rule={(box, input) => lightTraceStage(box, input)}
                data={{ measures }}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                name={name}
                typeName={typeName}
                dialogSize={LIGHT_TRACE_START.dialogSize}
                dialogContentHeight={area => lightTraceDialogHeight(area, { measures })}
                tile={traceTile(house, followed?.lanes, followed?.span.end ?? 0, lang)}
                renderStage={(stage, box) => {
                    const { sizes, layout } = lightTracePlan(stage, box, { measures });
                    const { head, parts } = sizes;
                    const gap = parts.gapUnits * measures.spacing;
                    return (
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: `${gap}px`,
                                width: '100%',
                                height: '100%',
                                minWidth: 0,
                                minHeight: 0,
                            }}
                        >
                            <DialogLiveRegion announcement={announcement} />
                            <Box sx={{ flex: 'none', display: 'flex', alignItems: 'center', gap: `${gap}px` }}>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Kartenkopf
                                        name={name ?? typeName}
                                        secondLine={layout && line}
                                        chips={[]}
                                        form="zeile"
                                        symbol={
                                            layout?.symbol ? (
                                                <ViewTimelineOutlined sx={{ fontSize: head.icon }} />
                                            ) : undefined
                                        }
                                        sizes={head}
                                    />
                                </Box>
                                {time ? (
                                    <Box
                                        data-house-time=""
                                        sx={{
                                            flex: 'none',
                                            fontSize: layout ? parts.time : parts.simpleTime,
                                            fontWeight: 300,
                                            lineHeight: 1,
                                            letterSpacing: '-0.03em',
                                            fontVariantNumeric: 'tabular-nums',
                                            whiteSpace: 'nowrap',
                                            color: werttext,
                                        }}
                                    >
                                        {time}
                                    </Box>
                                ) : null}
                                {layout && trace ? (
                                    <PlayButton
                                        moment={moment}
                                        parts={parts}
                                        onSay={say}
                                    />
                                ) : null}
                            </Box>
                            {message ? (
                                <Box
                                    sx={{
                                        // Without lanes it has the whole room.
                                        ...(trace
                                            ? { flex: 'none' }
                                            : { flex: 1, minHeight: 0, justifyContent: 'center', overflowY: 'auto' }),
                                        display: 'flex',
                                        flexDirection: 'column',
                                        textAlign: 'center',
                                        borderRadius: `${parts.laneRadius}px`,
                                        ...(message.alarm ? { bgcolor: alarm.surface, color: alarm.text } : {}),
                                    }}
                                >
                                    <HouseMessageText
                                        message={message}
                                        sizes={parts}
                                        padding={parts.gapUnits}
                                    />
                                </Box>
                            ) : null}
                            {trace ? (
                                <LightTraceLanes
                                    trace={trace}
                                    at={moment.at}
                                    onPick={moment.pick}
                                    place={place ?? undefined}
                                    lang={lang}
                                    parts={parts}
                                    names={
                                        layout?.names
                                            ? namesWidth(trace.lanes.map(laneName), parts.name, box.width)
                                            : undefined
                                    }
                                    gap={gap}
                                />
                            ) : message ? null : (
                                <Box sx={{ flex: 1 }} />
                            )}
                            {notes.map(note => (
                                <Box
                                    key={note}
                                    data-house-note=""
                                    title={note}
                                    sx={{ ...ONE_LINE, flex: 'none', fontSize: parts.note, color: label }}
                                >
                                    {note}
                                </Box>
                            ))}
                        </Box>
                    );
                }}
            />
        </>
    );
}
