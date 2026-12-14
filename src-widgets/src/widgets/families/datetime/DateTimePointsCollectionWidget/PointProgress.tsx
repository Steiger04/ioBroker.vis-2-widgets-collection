/**
 * The Fortschritt of a Restdauer against its Gesamtdauer: a track filled by 1 − Rest/Gesamt, held within 0…1, full
 * once the Restdauer has run out.
 *
 * @module widgets/families/datetime/DateTimePointsCollectionWidget/PointProgress
 * @remarks
 * Drawn like the valve bar of the heating (ADR-0124 Nachtrag 2026-11-29): the track as the Erhöhte Fläche of the
 * first level, without a line; the fill a value, not a Tönung — the Werttext stepped against that level to 3:1 for a
 * graphic. Its place stays, empty and without a track, while there is no Gesamtdauer that reads, no value and no
 * time. It hears the beat of the family by the minute, as the value does (ADR-0129); nothing moves in between. It needs
 * no zone: a share of two moments is right in every one.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import DrawnPart from '@/widgets/families/datetime/shared/DrawnPart';
import { MINUTE } from '@/widgets/families/datetime/shared/durations';
import { useMomentReading } from '@/widgets/families/datetime/shared/now';
import { MIN_GRAPHIC_CONTRAST } from '@/widgets/families/shared/colorStepping';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import type { PointProgress as Progress } from './pointReading';
import { POINT_PROGRESS } from './pointsPlan';

/** The share by language, each formatter made once. */
const percents = new Map<string, Intl.NumberFormat>();

/** The share of a Fortschritt as a screen reader reads it, the unit written out („60 Prozent“). */
function percentOf(share: number, lang: string): string {
    let format = percents.get(lang);
    if (!format) {
        format = new Intl.NumberFormat(lang, {
            style: 'unit',
            unit: 'percent',
            unitDisplay: 'long',
            maximumFractionDigits: 0,
        });
        percents.set(lang, format);
    }
    return format.format(share * 100);
}

/**
 * The share filled at a moment.
 *
 * @param progress - The Fortschritt.
 * @param progress.total - Its Gesamtdauer in ms.
 * @param progress.end - When the Restdauer runs out; none once it has run out.
 * @param at - The moment in ms.
 * @returns 1 − Rest/Gesamt within 0…1; 1 once it has run out.
 */
const shareAt = ({ total, end }: Progress, at: number): number =>
    end === undefined ? 1 : Math.min(1, Math.max(0, 1 - Math.max(0, end - at) / total));

/** Props of {@link PointProgress}. */
export interface PointProgressProps {
    /** The Fortschritt; none while its Gesamtdauer does not read, or the entry has nothing to show. */
    readonly progress: Progress | undefined;
    /** The Maßstab of the row. */
    readonly scale: number;
    readonly lang: string;
}

/**
 * The track of a Fortschritt, filled by its share.
 *
 * @param props - See {@link PointProgressProps}.
 * @param props.share - The share filled, 0…1.
 * @param props.height - Its height in px.
 * @returns The track.
 */
function Track({ share, height }: { readonly share: number; readonly height: number }): ReactElement {
    const { raised } = useNeutralColors();
    // The fill lies on the track, the first level of the Erhöhte Fläche, and stands on it as a graphic.
    const fill = useWerttext('first', MIN_GRAPHIC_CONTRAST);
    return (
        <Box
            data-datetime-progress-track=""
            sx={{ height, borderRadius: height / 2, overflow: 'hidden', bgcolor: raised.first.surface }}
        >
            <Box
                data-datetime-progress-fill=""
                // Inline style, not sx: the share is continuous and emotion would mint a class per value.
                style={{ width: `${share * 100}%` }}
                sx={{ height: '100%', borderRadius: height / 2, bgcolor: fill }}
            />
        </Box>
    );
}

/**
 * A Fortschritt that reads, by the minute; no track while the widget has no time.
 *
 * @param props - See {@link PointProgressProps}.
 * @param props.progress - The Fortschritt.
 * @param props.height - The height of its track in px.
 * @param props.lang - The language.
 * @returns The track, or nothing.
 */
function CountedProgress({
    progress,
    height,
    lang,
}: {
    readonly progress: Progress;
    readonly height: number;
    readonly lang: string;
}): ReactElement | null {
    const at = useMomentReading(now => now && Math.floor(now.at / MINUTE) * MINUTE);
    if (!at) {
        return null;
    }
    const share = shareAt(progress, at);
    return (
        <DrawnPart
            value={share}
            spoken={shown => percentOf(shown, lang)}
        >
            <Track
                share={share}
                height={height}
            />
        </DrawnPart>
    );
}

/**
 * The Fortschritt of a row with a Gesamtdauer set up: its place, with the track while it has one. Only a Fortschritt
 * that reads hears the beat.
 *
 * @param props - See {@link PointProgressProps}.
 * @param props.progress - The Fortschritt, if it reads.
 * @param props.scale - The Maßstab.
 * @param props.lang - The language.
 * @returns Its place.
 */
export default function PointProgress({ progress, scale, lang }: PointProgressProps): ReactElement {
    const height = Math.max(POINT_PROGRESS.least, POINT_PROGRESS.height * scale);
    return (
        <Box
            data-datetime-progress=""
            sx={{ position: 'relative', height, width: '100%' }}
        >
            {progress ? (
                <CountedProgress
                    progress={progress}
                    height={height}
                    lang={lang}
                />
            ) : null}
        </Box>
    );
}
