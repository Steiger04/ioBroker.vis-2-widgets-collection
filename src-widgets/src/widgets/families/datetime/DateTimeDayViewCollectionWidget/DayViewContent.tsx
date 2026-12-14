/**
 * The content of the Tagesblick: its parts in the sizes of its plan (`dayViewPlan`).
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/DayViewContent
 * @remarks
 * Every part reads the widget's one “now” itself (`widgets/families/datetime/shared/now`), so a new second draws the time
 * alone. The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the
 * Inhaltsabstand.
 */
import { Box } from '@mui/material';
import { Fragment, useContext, useMemo, type ComponentType, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { CardSurface } from '@/core/widget/useCardSurface';
import { useAppointments } from '@/widgets/families/datetime/shared/appointmentSource';
import { calendarNamesOf } from '@/widgets/families/datetime/shared/holidayDays';
import { leftOutPer, type LeftOutByReason } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { useTellPanel } from '@/widgets/families/datetime/shared/panelReport';
import { useTellsPlace } from '@/widgets/families/datetime/shared/placeNote';
import TapDescription from '@/widgets/families/datetime/shared/TapDescription';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { useTellTextColor } from './useSkySurface';
import { translate } from '@/core/util/translate';
import { InMiniDialogContext } from '@/widgets/families/shared/MiniDialog';
import SizeStages from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeDayViewCollectionContextProps } from '@/types';
import AppointmentList from './AppointmentList';
import ClockFace from './ClockFace';
import DateLine from './DateLine';
import { columnGap, type PartName } from './dayViewArrangements';
import type { LeftOut } from './dayViewLeftOut';
import { readDayViewData } from './dayViewFields';
import { DAY_VIEW_LEFT_OUT, DAY_VIEW_START, dayViewDialogHeight, dayViewPlan, dayViewStage } from './dayViewPlan';
import type { DayViewInput, DayViewSettings, PartProps } from './dayViewPart';
import DayViewSun from './DayViewSun';
import { dayViewTexts } from './dayViewTexts';
import PlaceNotes from './PlaceNotes';
import { useRuleColor } from './ruleColor';
import SkyObjects from './SkyObjects';

/** The components of the parts. */
const PARTS: Readonly<Record<PartName, ComponentType<PartProps>>> = {
    clock: ClockFace,
    date: DateLine,
    sun: DayViewSun,
    list: AppointmentList,
};

/** Props of {@link Arranged}. */
interface ArrangedProps {
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: DayViewInput;
    /** The sky there is for the card. */
    readonly sky: CardSurface | undefined;
    /** What it leaves out by each Weglassgrund, for the Platzhinweis. */
    readonly reasons: () => LeftOutByReason<LeftOut>;
}

/**
 * The parts as `dayViewPlan` arranges them: columns side by side, a line between them.
 *
 * @param props - Component props.
 * @param props.stage - The size stage.
 * @param props.box - The measured box.
 * @param props.input - The settings and the widths of the texts.
 * @param props.sky - The sky there is for the card.
 * @param props.reasons - What it leaves out by each Weglassgrund.
 * @returns The columns.
 */
function Arranged({ stage, box, input, sky, reasons }: ArrangedProps): ReactElement {
    const isInDialog = useContext(InMiniDialogContext);
    const isTelling = useTellsPlace();
    const plan = dayViewPlan(isInDialog ? 'dialog' : stage, box, input);
    const { columns, scale } = plan;
    // What the parts draw: the content with its sign at the end of the date line.
    const shown = { ...plan.shown, ...plan.signs };
    const line = useRuleColor();

    return (
        <Box
            data-datetime-arrangement={plan.arrangement}
            sx={{ position: 'relative', display: 'flex', height: '100%', minWidth: 0 }}
        >
            {isTelling && (
                <PlaceNotes
                    reasons={reasons}
                    input={input}
                    sky={sky}
                />
            )}
            <SkyObjects
                box={box}
                plan={plan}
            />
            {columns.map(({ width, parts }, index) => (
                <Fragment key={parts[0].name}>
                    {index > 0 && (
                        <Box sx={{ flex: 'none', width: columnGap(scale) / 2, borderRight: `1px solid ${line}` }} />
                    )}
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            flex: 'none',
                            width,
                            ml: index > 0 ? `${columnGap(scale) / 2}px` : undefined,
                        }}
                    >
                        {parts.map(({ name, gap, ...part }) => {
                            const Part = PARTS[name];
                            return (
                                <Box
                                    key={name}
                                    // The box of the part: what is read in its place lies over it (`DrawnPart`).
                                    sx={{ position: 'relative', mt: `${gap}px` }}
                                >
                                    <Part
                                        {...part}
                                        shown={shown}
                                    />
                                </Box>
                            );
                        })}
                    </Box>
                </Fragment>
            ))}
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
    const { chosen, holidayChosen, appointments } = useAppointments();
    const hasPlace = useLocation().source !== 'none';
    // The same over the beats while settings and widths are: the plan never follows the time (ADR-0122).
    const settings = useMemo<DayViewSettings>(() => {
        const read = readDayViewData(data);
        return {
            data: read,
            lang,
            systemDate,
            hasPlace,
            hasAppointments: chosen,
            // A Feiertagskalender of the chosen list fills the holiday line as the fields do (ADR-0139 Nachtrag 2026-12-08).
            hasHoliday: holidayChosen || (chosen && read.feiertagskalender.trim() !== ''),
        };
    }, [data, lang, systemDate, hasPlace, chosen, holidayChosen]);
    // The calendar names of the list, for the suggestions of the Feiertagskalender in the panel.
    useTellPanel(
        'kalendernamen',
        useMemo(() => calendarNamesOf(appointments), [appointments]),
    );
    const { textWidths, probes } = useTextWidths(useMemo(() => dayViewTexts(settings), [settings]));
    const input = useMemo<DayViewInput>(() => ({ ...settings, textWidths }), [settings, textWidths]);
    useTellTextColor(textColor);
    const typeName = translate('datetime_day_view_collection_widget');
    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweise.
    const leftOutAt = leftOutPer(DAY_VIEW_LEFT_OUT, input, false);
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <Arranged
            stage={stage}
            box={box}
            input={input}
            sky={sky}
            reasons={() => leftOutAt(stage, box).reasons()}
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
                renderStage={draw}
                renderTile={box => draw('mini', box)}
                tap={{
                    opens: (stage, box) => leftOutAt(stage, box).opens,
                    label: translate('datetime_tagesblick_oeffnen'),
                    description: <TapDescription settings={settings} />,
                }}
                name={undefined}
                typeName={typeName}
                dialogSize={DAY_VIEW_START.dialogSize}
                dialogContentHeight={area => dayViewDialogHeight(area, input)}
                surface={sky}
            />
        </>
    );
}
