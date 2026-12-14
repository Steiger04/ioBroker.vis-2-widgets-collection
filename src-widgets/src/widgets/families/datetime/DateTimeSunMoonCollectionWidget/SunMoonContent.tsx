/**
 * The content of Sonne & Mond: its Darstellung in the sizes of its plan, through the size stages of the family.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/SunMoonContent
 * @remarks
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand. Settings and the
 * widths of the texts stay the same objects over the beats: nothing here follows the time. No box changes the
 * Darstellung (ADR-0145 no. 1).
 */
import { useContext, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { readSunMoonData } from './sunMoonFields';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { translate } from '@/core/util/translate';
import SizeStages from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeSunMoonCollectionContextProps } from '@/types';
import { compassTexts } from './compassTexts';
import { cycleTexts } from './cycleTexts';
import { MOON_START } from './moonPlan';
import { moonTexts } from './moonTexts';
import type { SunMoonInput } from './sunMoonLeavingOut';
import SunMoonPlaceNotes from './SunMoonPlaceNotes';
import type { SunMoonSettings } from './sunMoonSettings';
import { SUN_MOON_LEFT_OUT, modeOf } from './sunMoonViews';

/** What the host knows and the widget's data does not. */
export interface SunMoonHost {
    /** The date format of ioBroker. */
    readonly systemDate?: string;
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
    const settings = useMemo<SunMoonSettings>(
        () => ({ data: readSunMoonData(data), lang, systemDate, hasPlace }),
        [data, lang, systemDate, hasPlace],
    );
    // The texts of every Darstellung, measured once: the Mondzyklus shares the phase name and the time, the Kompass
    // the time.
    const { textWidths, probes } = useTextWidths(
        useMemo(() => ({ ...moonTexts(settings), ...cycleTexts(settings), ...compassTexts(settings) }), [settings]),
    );
    const input = useMemo<SunMoonInput>(
        () => ({ ...settings, textWidths, placeHolds }),
        [settings, textWidths, placeHolds],
    );
    const { View, dialogHeight } = modeOf(input);

    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweis.
    const leftOutAt = leftOutPer(SUN_MOON_LEFT_OUT, input, false);
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <>
            <SunMoonPlaceNotes
                reasons={() => leftOutAt(stage, box).reasons()}
                input={input}
            />
            <View
                stage={stage}
                box={box}
                input={input}
            />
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
                dialogContentHeight={area => dialogHeight(area, input)}
            />
        </>
    );
}
