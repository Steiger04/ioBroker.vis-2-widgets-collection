/**
 * Sunrise and sunset in the centre of the 24-hour ring, below the date.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/RingSun
 * @remarks
 * Written as in the Tagesblick (`widgets/families/datetime/shared/sunTimes`): each time behind its arrow, „–“ where one is missing, the
 * name of a polar day where both are; no length of the day. In the size of the date. It reads the sun each minute.
 * Without a time or while the Standort is awaited its room stays empty; with a Standort that cannot be used it says
 * „–“. Without any Standort it is not there at all (`dayRingPlan`).
 */
import SunriseIcon from '@mui/icons-material/ArrowUpward';
import SunsetIcon from '@mui/icons-material/ArrowDownward';
import { Typography } from '@mui/material';
import type { ReactElement } from 'react';

import { useDaySun } from '@/widgets/families/datetime/shared/daySun';
import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { spokenSunTimes, sunTimesOf } from '@/widgets/families/datetime/shared/sunTimes';
import { translate } from '@/core/util/translate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import type { DayRingInput } from './dayRingPlan';
import { LABEL_TEXT, SUN_LINE, TEXT_LINE } from './dayRingTexts';

/** Props of {@link RingSun}. */
export interface RingSunProps {
    /** The size in px. */
    readonly font: number;
    readonly input: DayRingInput;
}

/**
 * The sun line.
 *
 * @param props - See {@link RingSunProps}.
 * @param props.font - The size.
 * @param props.input - The widget's settings.
 * @returns The line.
 */
export default function RingSun({ font, input }: RingSunProps): ReactElement {
    const daySun = useDaySun();
    const { label } = useNeutralColors();
    const { rise, set, polar } = sunTimesOf(daySun, input);
    const arrow = { fontSize: '1em', color: label, mr: `${SUN_LINE.arrow - 1}em` };

    return (
        <DrawnPart
            value={daySun}
            spoken={() => polar || spokenSunTimes(rise, set, false)}
            missing={translate('datetime_vorlesen_sonnenzeiten_unbekannt')}
            data-datetime-sun=""
            style={{ fontSize: font }}
            sx={{ ...LABEL_TEXT, lineHeight: TEXT_LINE, whiteSpace: 'pre', textAlign: 'center' }}
        >
            <Typography
                variant="inherit"
                component="span"
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    columnGap: `${SUN_LINE.gap}em`,
                    '& > span': { display: 'flex', alignItems: 'center' },
                }}
            >
                {polar || (
                    <>
                        <span>
                            <SunriseIcon sx={arrow} />
                            {rise ?? '–'}
                        </span>{' '}
                        <span>
                            <SunsetIcon sx={arrow} />
                            {set ?? '–'}
                        </span>
                    </>
                )}
            </Typography>
        </DrawnPart>
    );
}
