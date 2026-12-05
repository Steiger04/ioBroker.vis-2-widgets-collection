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
import { useTextWidths } from '../lib/datetime/textWidths';
import { translate } from '../lib/translate';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateTimeDayViewCollectionContextProps } from '../types';
import ClockFace from './ClockFace';
import { DAY_VIEW_START, columnGap, columnScale, dayViewStage } from './dayViewPlan';
import type { DayViewInput } from './dayViewPart';
import { dayViewTexts } from './dayViewTexts';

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
    const scale = columnScale(box, input);
    const part = { scale, input };

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: `${columnGap(scale)}px`,
                height: '100%',
                minWidth: 0,
            }}
        >
            <ClockFace {...part} />
        </Box>
    );
}

/**
 * The content of the Tagesblick.
 *
 * @returns The content (empty before the first measurement).
 */
export default function DayViewContent(): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeDayViewCollectionContextProps;
    const { data } = widget;
    const { textWidths, probes } = useTextWidths(dayViewTexts({ data, lang }));
    const input: DayViewInput = { data, lang, textWidths };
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
            />
        </>
    );
}
