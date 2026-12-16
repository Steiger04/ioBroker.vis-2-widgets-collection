/**
 * Name, time, Unterzeile and Tagesleiste of one Ort, in the zone its line stands around it.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/PlaceRow
 * @remarks
 * Only the row reads „now“, by the minute, so a new minute draws the rows alone and nothing between two minutes. A
 * name left empty is the city of the zone (`widgets/families/datetime/DateTimeWorldClockCollectionWidget/placeName`); an Ort whose zone the browser does not know
 * keeps its name and has no time. The Unterzeile counts from the widget's zone (`placeSubline`) and is worked out with
 * the minute, too.
 */
import { Box, Typography } from '@mui/material';
import { useState, type ReactElement } from 'react';

import { colonBlink } from '@/widgets/families/datetime/shared/blink';
import Digits from '@/widgets/families/datetime/shared/Digits';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import OpenSign from '@/widgets/families/datetime/shared/OpenSign';
import SkyStrip from '@/widgets/families/datetime/shared/SkyStrip';
import type { Reported } from '@/widgets/families/datetime/shared/missing';
import { DEVICE_ZONE, useNow, type Now } from '@/widgets/families/datetime/shared/now';
import { cityOfZone } from './placeName';
import { TIME_TEXT, spokenTime, timeParts } from '@/widgets/families/datetime/shared/timeAndDate';
import type { PlaceData } from './worldClockFields';
import { deviceZone } from '@/widgets/families/datetime/shared/deviceZone';
import type { ListForm } from '@/widgets/families/datetime/shared/listPlan';
import { translate } from '@/core/util/translate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { placeSubline, spokenPlaceSubline } from './placeSubline';
import { keepPlaceSun } from './placeSun';
import {
    DAY_STRIP,
    NAME_GAP,
    NAME_LINE,
    SUBLINE_FONT,
    TIME_ASIDE,
    TIME_LINE,
    stripHeightOf,
    stripScaleOf,
    type LineParts,
    type WorldClockInput,
} from './worldClockPlan';

/** An ellipsis where the name does not fit. */
const ONE_LINE = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 } as const;

/** What a screen reader reads unseen, over what it stands for (`widgets/families/datetime/shared/DrawnPart`). */
const UNSEEN = { position: 'absolute', inset: 0, overflow: 'hidden', opacity: 0 } as const;

/** Props of {@link PlaceRow}. */
export interface PlaceRowProps {
    /** The Ort's number in the editor. */
    readonly entry: number;
    /** The Ort as the widget reads it. */
    readonly place: PlaceData;
    /** The widget's zone as written, for the name of an Ort without a zone while the widget's has no time. */
    readonly widgetZone: string;
    /** Lying (name beside time) or standing (name above time). */
    readonly form: ListForm;
    /** What the line shows besides name and time. */
    readonly parts: LineParts;
    /** Whether the name stands: not on a tile too small for 11 px of it. */
    readonly named: boolean;
    /** Whether the open symbol stands beside the name: on the tile, while it opens the rest. */
    readonly open: boolean;
    /** The size of the name in px. */
    readonly nameFont: number;
    /** The Maßstab of everything but the time. */
    readonly scale: number;
    /** The size of the time in px. */
    readonly timeFont: number;
    /** The settings and the widths of the texts. */
    readonly input: WorldClockInput;
    /** The settled zone of the line (`widgets/families/datetime/shared/zoneSetting`). */
    readonly zone: Reported<string>;
    /** The widget's settled zone: what the Unterzeile counts from. */
    readonly reference: Reported<string>;
}

/**
 * The zone an Ort is named after: the one it shows, else the one it is set to as written.
 *
 * @param now - The time and zone of the line.
 * @param zone - The settled zone of the line.
 * @param written - The zone as written: the Ort's own, else the widget's.
 * @returns The zone's name; empty while there is none.
 */
function zoneNamedBy(now: Reported<Now>, zone: Reported<string>, written: string): string {
    if (now) {
        return now.zone;
    }
    return typeof zone === 'string' ? zone || deviceZone() : written;
}

/**
 * The Unterzeile of a line: empty while its time or the widget's zone loads, „–“ while either is missing — never a
 * difference that could be wrong. A screen reader reads it written out; „–“ it does not read: without a time the
 * line says so by its time.
 *
 * @param now - The time and zone of the line.
 * @param reference - The widget's settled zone.
 * @param lang - The language.
 * @returns The text, and what is read of it.
 */
function sublineOf(now: Reported<Now>, reference: Reported<string>, lang: string): { text: string; said: string } {
    if (now === null || reference === null) {
        return { text: '–', said: '' };
    }
    if (!now || reference === undefined) {
        return { text: '', said: '' };
    }
    const from = reference === DEVICE_ZONE ? deviceZone() : reference;
    return {
        text: placeSubline(now.at, now.zone, from, lang),
        said: spokenPlaceSubline(now.at, now.zone, from, lang),
    };
}

/**
 * Name and time of a line, by the minute.
 *
 * @param props - See {@link PlaceRowProps}.
 * @returns The row.
 */
export default function PlaceRow(props: PlaceRowProps): ReactElement {
    const { entry, place, widgetZone, form, parts, named, open, nameFont, scale, timeFont, input, zone, reference } =
        props;
    const now = useNow('minute');
    const [sunOf] = useState(keepPlaceSun);
    const sun = now ? sunOf(now) : undefined;
    const quiet = useNeutralColors().label;
    const ownName = String(place.bezeichnung ?? '');
    const name = ownName || cityOfZone(zoneNamedBy(now, zone, place.zeitzone || widgetZone));
    const { at, zone: shownZone } = now ?? { at: 0, zone: 'UTC' };
    const { time, period, periodFirst } = timeParts(at, shownZone, input);
    const aside = timeFont * TIME_ASIDE.font;
    const halfOfDay = period && (
        <Typography
            variant="inherit"
            component="span"
            sx={{ fontSize: aside, lineHeight: TIME_LINE }}
        >
            {period}
        </Typography>
    );
    const lying = form === 'liste';
    const { text: sublineText, said: sublineSaid } = sublineOf(now, reference, input.lang);
    // Empty for the own time, it keeps its line.
    const subline = parts.subline && (
        <Box sx={{ position: 'relative', minWidth: 0, maxWidth: '100%' }}>
            <DrawnPart
                value={sublineText}
                spoken={() => sublineSaid || false}
                data-datetime-subline=""
                sx={{
                    ...ONE_LINE,
                    fontSize: SUBLINE_FONT * scale,
                    lineHeight: NAME_LINE,
                    height: `${NAME_LINE}em`,
                    maxWidth: '100%',
                    color: quiet,
                }}
            >
                {sublineText}
            </DrawnPart>
        </Box>
    );
    // Day or night at the principal place, read while the Tagesleiste stands or the night dims.
    const dayOrNight =
        sun?.day.place && (parts.strip || input.data.nachtsAbdunkeln)
            ? translate(sun.night ? 'datetime_vorlesen_nacht' : 'datetime_vorlesen_tag')
            : undefined;

    return (
        <Box
            data-datetime-place={entry}
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                rowGap: `${DAY_STRIP.gap * scale}px`,
                width: '100%',
                height: '100%',
                minWidth: 0,
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: lying ? 'row' : 'column',
                    alignItems: lying ? 'center' : 'flex-start',
                    justifyContent: lying ? 'space-between' : 'center',
                    columnGap: `${NAME_GAP * scale}px`,
                    width: '100%',
                    minWidth: 0,
                }}
            >
                {(named || (lying && subline)) && (
                    <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, maxWidth: '100%' }}>
                        {named && (
                            // The open symbol of the tile stands beside the name and goes with it.
                            <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0, maxWidth: '100%' }}>
                                <Typography
                                    variant="inherit"
                                    data-datetime-place-name=""
                                    sx={{ ...ONE_LINE, fontSize: nameFont, lineHeight: NAME_LINE, maxWidth: '100%' }}
                                >
                                    {name}
                                </Typography>
                                {open && <OpenSign font={nameFont} />}
                            </Box>
                        )}
                        {lying && subline}
                    </Box>
                )}
                <Box sx={{ position: 'relative', flex: 'none' }}>
                    <DrawnPart
                        value={now}
                        spoken={moment => spokenTime(moment, input)}
                        missing={spokenTime(null, input)}
                        data-datetime-clock=""
                        sx={{
                            ...TIME_TEXT,
                            display: 'flex',
                            alignItems: 'baseline',
                            columnGap: `${TIME_ASIDE.gap * timeFont}px`,
                            whiteSpace: 'nowrap',
                            // At night at the principal place the time steps back into the Neutralstufe.
                            ...(input.data.nachtsAbdunkeln && sun?.night && { color: quiet }),
                        }}
                    >
                        {now === null ? (
                            <Typography
                                variant="inherit"
                                component="span"
                                sx={{ fontSize: timeFont, lineHeight: TIME_LINE }}
                            >
                                –
                            </Typography>
                        ) : (
                            <>
                                {periodFirst && <>{halfOfDay} </>}
                                <Digits
                                    text={time}
                                    font={timeFont}
                                    line={TIME_LINE}
                                    textWidths={input.textWidths}
                                    blink={now && colonBlink(input.data)}
                                />
                                {!periodFirst && period && <> {halfOfDay}</>}
                            </>
                        )}
                    </DrawnPart>
                </Box>
                {!lying && subline}
            </Box>
            {parts.strip && (
                <Box sx={{ position: 'relative', flex: 'none' }}>
                    <SkyStrip
                        day={sun?.day}
                        passed={sun?.passed ?? 0}
                        withoutPlace="track"
                        height={stripHeightOf(scale)}
                        scale={stripScaleOf(scale)}
                        measures={DAY_STRIP}
                    />
                    {dayOrNight && <Box sx={UNSEEN}>{dayOrNight}</Box>}
                </Box>
            )}
            {!parts.strip && dayOrNight && <Box sx={UNSEEN}>{dayOrNight}</Box>}
        </Box>
    );
}
