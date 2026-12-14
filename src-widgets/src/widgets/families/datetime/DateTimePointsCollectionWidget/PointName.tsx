/**
 * The name of a row that shows the next Termin of a list and has no name of its own: the title of that Termin.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/PointName
 * @remarks
 * It hears the beat, and draws again only when another Termin comes next. While there is none — and for one without a
 * title — the effective name of the entry stands: its Suchwort, else „Termin“.
 */
import type { ReactElement } from 'react';

import { useMomentReading } from '@/widgets/families/datetime/shared/now';
import { currentPoint } from './pointAppointment';
import type { PointRow } from './pointRows';

/** Props of {@link PointName}. */
export interface PointNameProps {
    readonly row: Pick<PointRow, 'reading' | 'name'>;
}

/**
 * The title of the Termin a row shows.
 *
 * @param props - See {@link PointNameProps}.
 * @param props.row - The row.
 * @param props.row.reading - What its entry reads.
 * @param props.row.name - Its effective name.
 * @returns The title, or the effective name.
 */
export default function PointName({ row: { reading, name } }: PointNameProps): ReactElement {
    const title = useMomentReading(now => currentPoint(reading, now).title);
    return <>{title || name}</>;
}
