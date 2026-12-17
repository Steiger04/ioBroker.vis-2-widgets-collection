/**
 * Reads the Terminquelle and the Feiertag of a widget of the date-and-time family, for everything in it
 * (ADR-0130).
 *
 * @module widgets/families/datetime/shared/WidgetAppointments
 * @remarks
 * Stands around the whole widget, as `widgets/families/datetime/shared/WidgetTime` does.
 */
import { useContext, useMemo, type PropsWithChildren, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import type { CollectionContextProps } from '@/types';
import type { DateTimeEventsFieldsRxData } from '@/types/field-definitions/date-time-fields';
import { translate } from '@/core/util/translate';
import { readAppointments, unreadableEntries } from './appointments';
import { AppointmentsContext, type AppointmentSource } from './appointmentSource';
import { calendarDayOf } from './calendarDay';
import { formatDate } from './dateFormat';
import { readHolidayDate, type HolidayValues } from './holiday';
import { isNotSet, isWithoutValue, useReported } from '@/widgets/families/shared/missing';
import { useNow } from '@/widgets/families/shared/now';
import { useTellPanel } from './panelReport';
import { isStale, upcomingAppointments } from './upcoming';

/** What the source reads: its own group of fields. */
type EventsContextProps = CollectionContextProps<DateTimeEventsFieldsRxData>;

/** The fields with the data points of the holiday. */
const HOLIDAY_FIELDS = ['feiertagName', 'feiertagDatum', 'feiertagHeute'] as const;
type HolidayField = (typeof HOLIDAY_FIELDS)[number];

/** Props of {@link WidgetAppointments}. */
interface WidgetAppointmentsProps {
    /** The widget's data as the project stores it, its bindings unresolved. */
    readonly stored: Readonly<Record<string, unknown>>;
}

/**
 * The holiday of a widget.
 *
 * @param stored - The stored data.
 * @returns Whether one is set, and what its data points hold once all have reported or one counts as missing.
 */
function useHoliday(stored: WidgetAppointmentsProps['stored']): Pick<AppointmentSource, 'holidayChosen' | 'holiday'> {
    const { widget, values } = useContext(CollectionContext) as EventsContextProps;
    const { data } = widget;
    const isSet = (field: HolidayField): boolean => !isNotSet(data[field], stored[field]);
    const valueOf = (field: HolidayField): unknown => values[`${data[field]}.val`];
    const name = valueOf('feiertagName');
    const date = valueOf('feiertagDatum');
    const today = valueOf('feiertagHeute');
    const todayWritten: unknown = values[`${data.feiertagHeute}.ts`];
    const arrived = HOLIDAY_FIELDS.every(field => !isSet(field) || valueOf(field) !== undefined);
    const awaited = useReported(arrived || undefined) === undefined;
    const holiday = useMemo<HolidayValues>(
        () => ({ name, date, today, todayWritten }),
        [name, date, today, todayWritten],
    );

    const isDateMissing = useReported(readHolidayDate(date)) === null;
    useTellPanel('feiertag', isDateMissing && isSet('feiertagName') && translate('datetime_ausfall_feiertag'));

    const holidayChosen = isSet('feiertagName') || isSet('feiertagHeute');

    return { holidayChosen, holiday: holidayChosen && !awaited ? holiday : undefined };
}

/**
 * What is wrong with the list of a widget.
 *
 * @param list - The value of its data point.
 * @param source - What the widget has read from it.
 * @param lang - The language of the widget.
 * @returns The text for the panel, or `false`.
 */
function useListNote(
    list: unknown,
    source: Pick<AppointmentSource, 'chosen' | 'appointments' | 'written'>,
    lang: string,
): string | false {
    const { chosen, appointments, written } = source;
    const now = useNow('minute');
    const unreadable = useMemo(() => unreadableEntries(list), [list]);
    if (!chosen || appointments === undefined) {
        return false;
    }
    if (!appointments && isWithoutValue(list)) {
        return translate('datetime_ausfall_termine_fehlt');
    }
    if (unreadable === undefined) {
        return translate('datetime_ausfall_termine_keine_liste');
    }
    if (appointments && now && isStale(written, now) && !upcomingAppointments(appointments, now).length) {
        return written === undefined
            ? translate('datetime_ausfall_termine_alter')
            : translate(
                  'datetime_ausfall_termine_veraltet',
                  formatDate(calendarDayOf(written, now.zone), { lang, name: 'kurz' }),
              );
    }
    return unreadable > 0 && translate('datetime_ausfall_termine_unlesbar', String(unreadable));
}

/**
 * The appointments and the holiday of a widget, for its contents.
 *
 * @param props - Component props.
 * @param props.stored - The stored data.
 * @param props.children - The widget.
 * @returns The widget.
 */
export default function WidgetAppointments({
    stored,
    children,
}: PropsWithChildren<WidgetAppointmentsProps>): ReactElement {
    const { widget, values, lang } = useContext(CollectionContext) as EventsContextProps;
    const { termine } = widget.data;
    const chosen = !isNotSet(termine, stored.termine);
    const list: unknown = chosen ? values[`${termine}.val`] : undefined;
    const written = values[`${termine}.ts`] as number | undefined;
    // With the names of their calendars: only the Kalender reads them (its Feiertagskalender), the others ignore them.
    const appointments = useReported(useMemo(() => readAppointments(list, { calendars: true }), [list]));
    useTellPanel('termine', useListNote(list, { chosen, appointments, written }, lang));
    const { holidayChosen, holiday } = useHoliday(stored);
    const source = useMemo(
        () => ({ chosen, appointments, written, holidayChosen, holiday }),
        [chosen, appointments, written, holidayChosen, holiday],
    );

    return <AppointmentsContext.Provider value={source}>{children}</AppointmentsContext.Provider>;
}
