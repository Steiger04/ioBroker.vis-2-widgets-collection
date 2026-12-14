/**
 * The texts a screen reader gets of the Tagesblick, written out.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/spokenTexts
 */
import { calendarDayOf, daySpanOf, isoWeekOf } from '@/widgets/families/datetime/shared/calendarDay';
import { moonNameOf } from '@/widgets/families/datetime/shared/moon';
import { moonWord } from '@/widgets/families/datetime/shared/moonWords';
import type { Now } from '@/widgets/families/datetime/shared/now';
import { spokenDate } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import type { Content } from './dayViewPart';

/** The date with what stands beside it. */
export function spokenDateLine(now: Now, lang: string, { week, moon }: Content): string {
    const { from, to } = daySpanOf(now);
    return [
        spokenDate(now, lang),
        week && translate('datetime_vorlesen_kalenderwoche', String(isoWeekOf(calendarDayOf(now.at, now.zone)))),
        moon && moonWord(moonNameOf(from, to)),
    ]
        .filter(Boolean)
        .join(', ');
}
