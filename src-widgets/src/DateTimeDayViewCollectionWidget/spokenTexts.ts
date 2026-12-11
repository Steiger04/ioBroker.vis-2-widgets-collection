/**
 * The texts a screen reader gets of the Tagesblick, written out.
 *
 * @module DateTimeDayViewCollectionWidget/spokenTexts
 */
import { calendarDayOf, daySpanOf, isoWeekOf } from '../lib/datetime/calendarDay';
import { moonNameOf } from '../lib/datetime/moon';
import { moonWord } from '../lib/datetime/moonWords';
import type { Now } from '../lib/datetime/now';
import { spokenDate } from '../lib/datetime/timeAndDate';
import { translate } from '../lib/translate';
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
