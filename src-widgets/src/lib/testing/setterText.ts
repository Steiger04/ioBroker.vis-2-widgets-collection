/**
 * What an Uhrzeit-Steller shows as its Tageszeit: the values of its wheels without their neighbours.
 *
 * @module lib/testing/setterText
 */

/**
 * The Tageszeit an Uhrzeit-Steller shows.
 *
 * @param within - Where it stands.
 * @returns The text, e.g. „06:30“ or „6:30 AM“; empty without a Steller.
 */
export function setterText(within: ParentNode | null | undefined): string {
    const setter = within?.querySelector('[data-datetime-time-setter]');
    if (!setter) {
        return '';
    }
    const values = [...setter.querySelectorAll('[data-datetime-wheel-value]')].map(value => value.textContent ?? '');
    const period = setter.querySelector('[data-datetime-period]')?.textContent;
    return `${values.join(':')}${period ? ` ${period}` : ''}`;
}
