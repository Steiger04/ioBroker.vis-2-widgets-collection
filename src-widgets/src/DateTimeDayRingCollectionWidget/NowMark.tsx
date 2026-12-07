/**
 * The Jetzt-Marke of the 24-hour ring: the two-coloured radial mark of the family across the band, at the time on the
 * clock in the widget's zone.
 *
 * @module DateTimeDayRingCollectionWidget/NowMark
 * @remarks
 * It reads „now“ by the minute and moves each minute; without a time there is none. Its two colours stand out from
 * whatever lies beneath (`NOW_MARK`).
 */
import type { ReactElement } from 'react';

import { useNow } from '../lib/datetime/now';
import { NOW_MARK } from '../lib/datetime/sky';
import { angleOfMoment } from './ringAxis';

/** Props of {@link NowMark}. */
export interface NowMarkProps {
    readonly diameter: number;
    readonly band: number;
    /** How far it reaches beyond the band on both sides, its light core and its dark edge, in px. */
    readonly reach: number;
    readonly core: number;
    readonly edge: number;
}

/**
 * The mark.
 *
 * @param props - See {@link NowMarkProps}.
 * @param props.diameter - The ring's diameter.
 * @param props.band - The width of its band.
 * @param props.reach - How far it reaches beyond the band.
 * @param props.core - The width of its light core.
 * @param props.edge - The width of its dark edge.
 * @returns The mark, as large as the ring; nothing without a time.
 */
export default function NowMark({ diameter, band, reach, core, edge }: NowMarkProps): ReactElement | null {
    const now = useNow('minute');
    if (!now) {
        return null;
    }
    const middle = diameter / 2;
    const width = core + 2 * edge;
    const length = band + 2 * reach;

    return (
        <svg
            width={diameter}
            height={diameter}
            viewBox={`0 0 ${diameter} ${diameter}`}
            aria-hidden
            style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
        >
            <g
                data-datetime-now=""
                transform={`rotate(${angleOfMoment(now.at, now.zone)} ${middle} ${middle})`}
            >
                <rect
                    x={middle - width / 2}
                    y={0}
                    width={width}
                    height={length}
                    rx={edge * 2}
                    fill={NOW_MARK.edge}
                />
                <rect
                    x={middle - core / 2}
                    y={edge}
                    width={core}
                    height={length - 2 * edge}
                    rx={core / 2}
                    fill={NOW_MARK.core}
                />
            </g>
        </svg>
    );
}
