/**
 * What the Zeitraum shows and reads aloud of an end, and of the cause of ungültig (ADR-0138, ADR-0143 Nr. 8): the text
 * of a field, its value as a screen reader reads it, what an Uhrzeit-Steller shows, the cause in the hint line's
 * words. Pure.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodShown
 */
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import { DAY, MINUTE } from '@/widgets/families/datetime/shared/durations';
import type { TimeSetterValue } from '@/widgets/families/datetime/shared/TimeSetter';
import { clockAt } from '@/widgets/families/datetime/shared/zoneClock';
import { translate } from '@/core/util/translate';
import type { PeriodEnd, periodValidity } from './periodLage';
import { valueText, type PeriodTextSettings } from './periodTexts';

/**
 * The text of a field: its value, „Nicht gesetzt“, nothing while it loads, else „–“.
 *
 * @param end - The end.
 * @param zone - The widget's zone.
 * @param settings - What the words are written by.
 * @returns The text.
 */
export const fieldText = (end: PeriodEnd, zone: string | undefined, settings: PeriodTextSettings): string => {
    const value = valueText(end, zone, settings);
    if (value !== undefined) {
        return value;
    }
    if (end.kind === 'leer') {
        return translate('datetime_stellmeldung_nicht_gesetzt');
    }
    return end.kind === 'laedt' ? '' : '–';
};

/** What a screen reader hears of an end for each kind without a value; nothing while it loads. */
const MISSING_SAID: Readonly<Partial<Record<PeriodEnd['kind'], string>>> = {
    leer: 'datetime_vorlesen_nicht_gesetzt',
    unlesbar: 'datetime_vorlesen_unlesbar',
    ohneZone: 'datetime_vorlesen_unbekannt',
};

/**
 * The value of a field as a screen reader reads it (ADR-0143 Nr. 8): whole, else „nicht gesetzt“, „unlesbar“ or
 * „unbekannt“ (a Zeitpunkt without the zone), nothing while it loads.
 *
 * @param end - The end.
 * @param zone - The widget's zone.
 * @param settings - What the words are written by.
 * @param framed - Read after a framing word: its weekday in the case the word asks for.
 * @returns The text.
 */
export const fieldSaid = (
    end: PeriodEnd,
    zone: string | undefined,
    settings: PeriodTextSettings,
    framed = false,
): string => {
    const value = valueText(end, zone, settings, true, framed);
    if (value !== undefined) {
        return value;
    }
    const key = MISSING_SAID[end.kind];
    return key ? translate(key) : '';
};

/**
 * What an Uhrzeit-Steller shows of an end: the time of a Tageszeit, or of a Zeitpunkt on the zone's clock.
 *
 * @param end - The end.
 * @param zone - The widget's zone, for a Zeitpunkt.
 * @returns What the Steller shows.
 */
export function setterValueOf(end: PeriodEnd, zone: string | undefined): TimeSetterValue {
    if (end.kind === 'time') {
        return { kind: 'time', minutes: Math.floor(end.time / MINUTE) };
    }
    if (end.kind === 'moment' && zone !== undefined) {
        const clock = clockAt(end.at, zone);
        return { kind: 'time', minutes: Math.floor((clock - calendarDayOf(end.at, zone) * DAY) / MINUTE) };
    }
    return end.kind === 'unlesbar' ? { kind: 'unlesbar' } : { kind: 'leer' };
}

/** The words of each cause of ungültig. */
const CAUSE_KEYS = {
    bisVorVon: 'datetime_ursache_bis_vor_von',
    gleich: 'datetime_ursache_gleich',
    vonUnlesbar: 'datetime_ursache_von_unlesbar',
    bisUnlesbar: 'datetime_ursache_bis_unlesbar',
} as const;

/**
 * The cause of an Offene Eingabe in the words of the hint line.
 *
 * @param validity - The Gültigkeit of the shown ends.
 * @returns The words; none while nothing is wrong.
 */
export function causeOf(validity: ReturnType<typeof periodValidity>): string | undefined {
    if (validity.kind === 'ungueltig') {
        return translate(CAUSE_KEYS[validity.cause]);
    }
    return undefined;
}
