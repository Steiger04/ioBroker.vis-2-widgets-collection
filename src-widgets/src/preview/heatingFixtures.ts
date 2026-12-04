/**
 * The data of the stage-3 heating scenes: the test devices of the widget tests behind the socket.
 *
 * @module preview/heatingFixtures
 * @remarks
 * The scenes of Gerätestatus, Servicemeldungen, Boost und Urlaub and Verlauf bind the heating test
 * devices the widget tests render over (`lib/testing/heatingTestDevices`): the stored data holds
 * the ids, and the objects come through the socket's `getObject`, as the read seam reads them for
 * an inserted widget. So the images follow the tests' devices instead of a second set of demo data.
 * All four run on one clock, a Thursday afternoon after the test devices reported.
 */

import { heatingTestDevices, valuesOf } from '../lib/testing/heatingTestDevices';

import type { StartArrangement } from '../lib/widgetFamily/startArrangement';

/** Where the test devices live in the scenes. */
export const PREVIEW_PREFIX = 'demo.0.heating.';

/** The test devices: objects behind the socket, states as the host's values. */
export const PREVIEW_DEVICES = heatingTestDevices(PREVIEW_PREFIX);

/** The clock of the heating scenes: Thursday, 26 November 2026, 17:30 local time. */
export const PREVIEW_NOW = new Date(2026, 10, 26, 17, 30).getTime();

/** A point in time on the scene's Thursday (or `day` of November 2026), local time. */
export const previewAt = (hour: number, minute = 0, day = 26): number =>
    new Date(2026, 10, day, hour, minute).getTime();

/** A test-device id with the scenes' prefix. */
export const previewId = (id: string): string => `${PREVIEW_PREFIX}${id}`;

/**
 * The socket's `getObject` over the given objects (the test devices where left out): what the read
 * seam and the device-name lookup ask for.
 */
export const objectsSocket = (
    objects: Record<string, ioBroker.Object> = PREVIEW_DEVICES.objects,
): { getObject: (id: string) => Promise<ioBroker.Object | null> } => ({
    getObject: (id: string) => Promise.resolve(objects[id] ?? null),
});

/**
 * Every test device's values as the host spreads them, with the given ids reporting `[val, lc]`.
 *
 * @param reports - The changed reports by id.
 */
export const previewValues = (reports: Record<string, [unknown, number]> = {}): Record<string, unknown> => ({
    ...valuesOf(PREVIEW_DEVICES.states),
    ...Object.fromEntries(
        Object.entries(reports).flatMap(([id, [val, lc]]) => [
            [`${id}.val`, val],
            [`${id}.ack`, true],
            [`${id}.ts`, lc],
            [`${id}.lc`, lc],
            [`${id}.q`, 0],
        ]),
    ),
});

/** The frame's standard (ADR-0117), as a placed widget inherits it; the preview provider gets no frame keys. */
export const PREVIEW_FRAME = { basePadding: 1, baseElevation: 4 } as const;

/** The scene's default inner padding in px (`PreviewScene.padding`), on every side. */
const SCENE_PADDING = 24;

/**
 * The screenshot size of a heating scene: the type's start size inside the scene's default padding,
 * so the image shows the widget as it is inserted, in its Start-Anordnung.
 *
 * @param start - The type's Start-Anordnung.
 * @returns The scene size in CSS px.
 */
export const previewSizeOf = (start: StartArrangement): { width: number; height: number } => ({
    width: start.size.width + 2 * SCENE_PADDING,
    height: start.size.height + 2 * SCENE_PADDING,
});
