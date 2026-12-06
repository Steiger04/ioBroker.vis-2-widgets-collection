/**
 * Name and time of one Ort, in the zone its line stands around it.
 *
 * @module DateTimeWorldClockCollectionWidget/PlaceRow
 * @remarks
 * Only the row reads „now“, by the minute, so a new minute draws the rows alone and nothing between two minutes. A
 * name left empty is the city of the zone (`lib/datetime/placeName`); an Ort whose zone the browser does not know
 * keeps its name and has no time.
 */
import { Box, Typography } from '@mui/material';
import { useState, type ReactElement } from 'react';

import Digits from '../lib/datetime/Digits';
import DrawnPart from '../lib/datetime/DrawnPart';
import SkyStrip from '../lib/datetime/SkyStrip';
import type { Reported } from '../lib/datetime/missing';
import { useNow, type Now } from '../lib/datetime/now';
import { cityOfZone } from '../lib/datetime/placeName';
import { TIME_TEXT, spokenTime, timeParts } from '../lib/datetime/timeAndDate';
import type { PlaceData } from '../lib/datetime/worldClockFields';
import { deviceZone } from '../lib/datetime/zones';
import type { ListForm } from '../lib/datetime/listPlan';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import { keepPlaceSun } from './placeSun';
import {
    DAY_STRIP,
    NAME_GAP,
    NAME_LINE,
    TIME_ASIDE,
    TIME_LINE,
    stripHeightOf,
    stripScaleOf,
    type WorldClockInput,
} from './worldClockPlan';

/** An ellipsis where the name does not fit. */
const ONE_LINE = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 } as const;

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
    /** The size of the name in px. */
    readonly nameFont: number;
    /** The Maßstab of everything but the time. */
    readonly scale: number;
    /** The size of the time in px. */
    readonly timeFont: number;
    /** The settings and the widths of the texts. */
    readonly input: WorldClockInput;
    /** The settled zone of the line (`lib/datetime/zoneSetting`). */
    readonly zone: Reported<string>;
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
 * Name and time of a line, by the minute.
 *
 * @param props - See {@link PlaceRowProps}.
 * @returns The row.
 */
export default function PlaceRow(props: PlaceRowProps): ReactElement {
    const { entry, place, widgetZone, form, nameFont, scale, timeFont, input, zone } = props;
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

    return (
        <Box
            data-datetime-place={entry}
            sx={{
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
                <Typography
                    variant="inherit"
                    data-datetime-place-name=""
                    sx={{ ...ONE_LINE, fontSize: nameFont, lineHeight: NAME_LINE, maxWidth: '100%' }}
                >
                    {name}
                </Typography>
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
                                />
                                {!periodFirst && period && <> {halfOfDay}</>}
                            </>
                        )}
                    </DrawnPart>
                </Box>
            </Box>
            {input.data.tagesleisteZeigen && (
                <SkyStrip
                    day={sun?.day}
                    passed={sun?.passed ?? 0}
                    withoutPlace="track"
                    height={stripHeightOf(scale)}
                    scale={stripScaleOf(scale)}
                    measures={DAY_STRIP}
                />
            )}
        </Box>
    );
}
