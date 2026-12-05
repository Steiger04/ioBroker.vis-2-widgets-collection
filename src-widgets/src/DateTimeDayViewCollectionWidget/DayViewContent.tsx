/**
 * The content of the Tagesblick: its parts in the sizes of its plan (`dayViewPlan`).
 *
 * @module DateTimeDayViewCollectionWidget/DayViewContent
 * @remarks
 * Every part reads the widget's one „jetzt“ itself (`lib/datetime/now`), so a new second draws the time
 * alone. The size-stage module (`lib/widgetFamily/SizeStages`) measures the box and keeps the
 * Inhaltsabstand.
 */
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import type { CardSurface } from '../hooks/useCardSurface';
import { useAppointments } from '../lib/datetime/appointmentSource';
import { useLocation } from '../lib/datetime/location';
import { useTextWidths } from '../lib/datetime/textWidths';
import { useTellTextColor } from '../lib/datetime/useSkySurface';
import { translate } from '../lib/translate';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateTimeDayViewCollectionContextProps } from '../types';
import AppointmentList from './AppointmentList';
import ClockFace from './ClockFace';
import DateLine from './DateLine';
import { DAY_VIEW_START, columnGap, columnPlan, dayViewStage } from './dayViewPlan';
import type { DayViewInput, DayViewSettings } from './dayViewPart';
import { dayViewTexts } from './dayViewTexts';
import SunCurve from './SunCurve';
import SkyBand from './SkyBand';
import SkyObjects from './SkyObjects';
import SunTimes from './SunTimes';

/** Props of {@link Column}. */
interface ColumnProps {
    readonly box: MeasuredBox;
    readonly input: DayViewInput;
}

/**
 * The parts one below the other, as `dayViewPlan` counts them.
 *
 * @param props - Component props.
 * @param props.box - The measured box.
 * @param props.input - The settings and the widths of the texts.
 * @returns The column.
 */
function Column({ box, input }: ColumnProps): ReactElement {
    const { scale, clockScale, input: shown, texts } = columnPlan(box, input);
    const part = { scale, input: shown };

    return (
        <Box
            sx={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: `${columnGap(scale)}px`,
                height: '100%',
                minWidth: 0,
            }}
        >
            <SkyObjects
                box={box}
                texts={texts}
                scale={scale}
            />
            <ClockFace
                {...part}
                scale={clockScale}
            />
            <DateLine {...part} />
            <SunCurve {...part} />
            <SkyBand {...part} />
            <SunTimes {...part} />
            <AppointmentList {...part} />
        </Box>
    );
}

/** What the host knows and the widget's data does not. */
export interface DayViewHost {
    /** The date format of ioBroker. */
    readonly systemDate?: string;
}

/** Props of {@link DayViewContent}. */
interface DayViewContentProps extends DayViewHost {
    /** The sky behind the widget, for its Mini-Dialog. */
    readonly sky?: CardSurface;
    /** The text colour of the widget. */
    readonly textColor?: string;
}

/**
 * The content of the Tagesblick.
 *
 * @param props - See {@link DayViewContentProps}.
 * @param props.systemDate - The date format of ioBroker.
 * @param props.sky - The sky behind the widget.
 * @param props.textColor - The text colour of the widget.
 * @returns The content (empty before the first measurement).
 */
export default function DayViewContent({ systemDate, sky, textColor }: DayViewContentProps): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeDayViewCollectionContextProps;
    const { data } = widget;
    const { chosen, holidayChosen } = useAppointments();
    const settings: DayViewSettings = {
        data,
        lang,
        systemDate,
        hasPlace: useLocation().source !== 'none',
        hasAppointments: chosen,
        hasHoliday: holidayChosen,
    };
    const { textWidths, probes } = useTextWidths(dayViewTexts(settings));
    const input: DayViewInput = { ...settings, textWidths };
    useTellTextColor(textColor);
    const typeName = translate('datetime_day_view_collection_widget');
    const draw = (box: MeasuredBox): ReactElement => (
        <Column
            box={box}
            input={input}
        />
    );

    return (
        <>
            {probes}
            <SizeStages
                rule={dayViewStage}
                data={input}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(_stage, box) => draw(box)}
                renderTile={draw}
                // It shows everything there is to see.
                tap={{ opens: () => false, label: typeName }}
                name={undefined}
                typeName={typeName}
                dialogSize={DAY_VIEW_START.dialogSize}
                surface={sky}
            />
        </>
    );
}
