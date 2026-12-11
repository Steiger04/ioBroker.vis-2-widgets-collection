/**
 * The content of Sonne & Mond: its Darstellung in the sizes of its plan, through the size stages of the family.
 *
 * @module DateTimeSunMoonCollectionWidget/SunMoonContent
 * @remarks
 * The size-stage module (`lib/widgetFamily/SizeStages`) measures the box and keeps the Inhaltsabstand. Settings and the
 * widths of the texts stay the same objects over the beats: nothing here follows the time. No box changes the
 * Darstellung (ADR-0145 no. 1); one that is not there yet shows a sign.
 */
import { Box, Typography } from '@mui/material';
import { useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { leftOutPer } from '../lib/datetime/leftOutReasons';
import { useLocation } from '../lib/datetime/location';
import { readSunMoonData } from '../lib/datetime/sunMoonFields';
import { useTextWidths } from '../lib/datetime/textWidths';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import type { DateTimeSunMoonCollectionContextProps } from '../types';
import { cycleDialogHeight } from './cyclePlan';
import { cycleTexts } from './cycleTexts';
import CycleView from './CycleView';
import { MOON_START, moonDialogHeight, type MoonSettings } from './moonPlan';
import { moonTexts } from './moonTexts';
import MoonView from './MoonView';
import { SUN_MOON_LEFT_OUT, viewOf, type SunMoonInput } from './sunMoonLeavingOut';
import SunMoonPlaceNotes from './SunMoonPlaceNotes';

/** What the host knows and the widget's data does not. */
export interface SunMoonHost {
    /** The date format of ioBroker. */
    readonly systemDate?: string;
}

/**
 * A Darstellung that is not there yet: a dash in its place.
 *
 * @returns The sign.
 */
function ViewToCome(): ReactElement {
    const { label } = useNeutralColors();
    return (
        <Box
            data-datetime-view-to-come=""
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}
        >
            <Typography
                variant="inherit"
                aria-hidden
                sx={{ fontSize: 32, color: label }}
            >
                –
            </Typography>
        </Box>
    );
}

/**
 * The content of Sonne & Mond.
 *
 * @param props - See {@link SunMoonHost}.
 * @param props.systemDate - The date format of ioBroker.
 * @returns The content (empty before the first measurement).
 */
export default function SunMoonContent({ systemDate }: SunMoonHost): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeSunMoonCollectionContextProps;
    const { data } = widget;
    // Where the Standort is set, not whether it has come: the size never follows the place.
    const { source, point } = useLocation();
    const hasPlace = source !== 'none';
    const placeHolds = !!point;
    // The same over the beats while the settings are: the plan never follows the time (ADR-0122).
    const settings = useMemo<MoonSettings>(
        () => ({ data: readSunMoonData(data), lang, systemDate, hasPlace }),
        [data, lang, systemDate, hasPlace],
    );
    // The texts of every Darstellung, measured once: the Mondzyklus shares the phase name and the time.
    const { textWidths, probes } = useTextWidths(
        useMemo(() => ({ ...moonTexts(settings), ...cycleTexts(settings) }), [settings]),
    );
    const input = useMemo<SunMoonInput>(
        () => ({ ...settings, textWidths, placeHolds }),
        [settings, textWidths, placeHolds],
    );
    const view = viewOf(input);

    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweis.
    const leftOutAt = leftOutPer(SUN_MOON_LEFT_OUT, input, false);
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <>
            <SunMoonPlaceNotes
                reasons={() => leftOutAt(stage, box).reasons()}
                input={input}
            />
            {view === 'mondzyklus' && stage !== 'mini' ? (
                <CycleView
                    stage={stage}
                    box={box}
                    input={input}
                />
            ) : view === 'kompass' ? (
                <ViewToCome />
            ) : (
                // The tile of the Mondzyklus is that of the Mond: the Mondzeichen with the phase name.
                <MoonView
                    stage={stage}
                    box={box}
                    input={input}
                />
            )}
        </>
    );

    return (
        <>
            {probes}
            <SizeStages
                rule={SUN_MOON_LEFT_OUT.stage}
                data={input}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => draw(stage, box)}
                renderTile={box => draw('mini', box)}
                // Only while it shows less than is set up, the whole surface opens the rest.
                tap={{
                    opens: (stage, box) => leftOutAt(stage, box).opens,
                    label: translate('datetime_sonne_mond_oeffnen'),
                }}
                name={undefined}
                typeName={translate('datetime_sun_moon_collection_widget')}
                dialogSize={MOON_START.dialogSize}
                dialogContentHeight={area =>
                    view === 'mond'
                        ? moonDialogHeight(area, input)
                        : view === 'mondzyklus'
                          ? cycleDialogHeight(area, input)
                          : area.height
                }
            />
        </>
    );
}
