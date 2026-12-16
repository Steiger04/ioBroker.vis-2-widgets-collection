/**
 * The zone of the device.
 *
 * @module widgets/families/datetime/shared/deviceZone
 */

/**
 * The zone of the device.
 *
 * @returns Its IANA name.
 */
export const deviceZone = (): string => new Intl.DateTimeFormat().resolvedOptions().timeZone;
