/**
 * The Monatsblatt at the widget seam: a stand-in type of the family that draws only the sheet, mounted with the
 * family's scene ({@link module:testing/dateTimeScene}) — its time, zone, theme, language and system settings
 * are the scene's; what the type hands the sheet is the test's.
 *
 * @module testing/monthSheetScene
 * @remarks
 * Kalender and Zeitraum hand the sheet their days, their Auswahl and their home month; until they are there, the
 * stand-in does. It reads the Wochenbeginn as a type does (`widgets/families/datetime/shared/weekdays`).
 */
// Before the class: it extends the host's base class.
import './hostWidgetClass';

import type { ReactElement } from 'react';

import type { RxRenderWidgetProps, RxWidgetInfo } from '@iobroker/types-vis-2';

import CollectionBase from '@/core/widget/CollectionBase';
import Generic from '@/core/widget/Generic';
import useData from '@/core/state/useData';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import MonthSheet, { type MonthSheetProps } from '@/widgets/families/datetime/shared/MonthSheet';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import WidgetSources from '@/widgets/families/datetime/shared/WidgetSources';
import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from './dateTimeScene';

/** What the test hands the sheet as its type would; its room is 280 × 304 px (Maßstab 1) by default. */
export type SheetInputs = Partial<Omit<MonthSheetProps, 'weekStart'>>;

/** What the stand-in hands the sheet right now. */
let inputs: SheetInputs = {};

/**
 * The stand-in's body: the frame with the sheet.
 *
 * @param props - Component props.
 * @param props.weekStart - The Wochenbeginn the type read.
 * @returns The frame.
 */
function SheetBody({ weekStart }: { readonly weekStart: number }): ReactElement {
    const { data } = useData('');
    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <MonthSheet
                width={280}
                height={304}
                onDay={() => undefined}
                weekStart={weekStart}
                {...inputs}
            />
        </CollectionBase>
    );
}

/** A type of the family that shows the Monatsblatt alone. */
class MonthSheetStandIn extends Generic<Record<string, unknown>> {
    static getWidgetInfo(): RxWidgetInfo {
        return { id: 'tplMonthSheetStandIn', ...DATETIME_SET, visName: 'MonthSheetStandIn', visAttrs: [], visPrev: '' };
    }

    renderWidgetBody(props: RxRenderWidgetProps): React.JSX.Element | React.JSX.Element[] | null {
        super.renderWidgetBody(props);
        const system = this.props.context.systemConfig?.common;
        return this.renderWithProvider(
            <WidgetSources
                stored={props.widget.data}
                system={system}
            >
                <SheetBody weekStart={weekStartOf(system, this.props.context.lang)} />
            </WidgetSources>,
            props,
        );
    }
}

/** The sheet on the page. */
export interface MountedMonthSheet extends MountedDateTimeWidget {
    /** Renders it anew with what the type hands it now, and what else has changed. */
    hand: (sheet: SheetInputs, changed?: DateTimeScene) => Promise<void>;
}

/**
 * Renders the Monatsblatt in a stand-in type of the family.
 *
 * @param sheet - What the type hands it.
 * @param scene - What the widget is rendered from.
 * @returns The widget.
 */
export async function mountMonthSheet(sheet: SheetInputs = {}, scene: DateTimeScene = {}): Promise<MountedMonthSheet> {
    inputs = sheet;
    const mounted = await mountDateTimeWidget(MonthSheetStandIn, scene);
    return {
        ...mounted,
        hand: async (next, changed = {}) => {
            inputs = { ...inputs, ...next };
            await mounted.update(changed);
        },
    };
}
