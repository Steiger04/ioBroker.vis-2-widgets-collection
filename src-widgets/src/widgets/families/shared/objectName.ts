/**
 * The name of an ioBroker object as text, the way the host shows it.
 *
 * @module widgets/families/shared/objectName
 * @remarks
 * One rule for every place of the families that names a device or a room from its object — the prefill of
 * the panel, the device of a Servicemeldung and the device of a bound data point — and the way up to
 * that object. Pure; no component.
 */

/**
 * The language of the host, for an object name with one text per language.
 *
 * @returns The language; English without a host.
 */
export const hostLanguage = (): ioBroker.Languages => {
    const host = typeof window === 'undefined' ? undefined : window.visRxWidget;
    return (host as { getLanguage?: () => ioBroker.Languages } | undefined)?.getLanguage?.() ?? 'en';
};

/**
 * An object name as text, in the host language or else English (as the host's `getText`).
 *
 * @param name - The object's `common.name`.
 * @returns The text, or `''` without a name.
 */
export const textOf = (name: ioBroker.StringOrTranslated | undefined): string => {
    if (typeof name === 'string') {
        return name;
    }
    if (!name || typeof name !== 'object') {
        return '';
    }
    const texts = name as Partial<Record<ioBroker.Languages, string>>;
    return texts[hostLanguage()] || texts.en || '';
};

/**
 * The ids above an object id, nearest first: where its channel and its device are looked for.
 *
 * @param id - The object id.
 * @returns E.g. `a.b`, `a` for `a.b.c`.
 */
export function ancestorsOf(id: string): string[] {
    const parts = id.split('.');
    const ancestors: string[] = [];
    for (let length = parts.length - 1; length > 0; length--) {
        ancestors.push(parts.slice(0, length).join('.'));
    }
    return ancestors;
}

/** A device above an object: its id and its name as text (`''` without one). */
export interface DeviceAbove {
    readonly id: string;
    readonly name: string;
}

/**
 * The device an object id belongs to: the nearest object above it of type `device` — not its
 * channel, whose name a Homematic adapter writes as „Thermostat Bad:0“ —, named by {@link textOf}.
 *
 * @param id - The object id.
 * @param objectAt - The object at an id above, where known; a missing one is no device.
 * @returns The device, or `undefined` without one among the known objects.
 */
export function deviceAbove(
    id: string,
    objectAt: (ancestor: string) => ioBroker.Object | null | undefined,
): DeviceAbove | undefined {
    for (const ancestor of ancestorsOf(id)) {
        const object = objectAt(ancestor);
        if (object?.type === 'device') {
            return { id: ancestor, name: textOf(object.common.name) };
        }
    }
    return undefined;
}
