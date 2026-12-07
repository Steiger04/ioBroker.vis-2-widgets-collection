/**
 * The Kontrast-Orakel of the Zeitraum and its Stellfläche (spec „Zeitraum: Fläche und Stellfläche“ → Töne, „Theme und
 * Farbe“; ADR-0124, ADR-0138, ADR-0143 Nr. 4): the face running, past and ungültig, the Stellfläche of Kalendertage,
 * Zeitpunkte and Tageszeiten on the Mini-Dialog's paper — in vis-2 without a Collection-Theme and under every Vorlage, Glas
 * among them ({@link module:lib/testing/drawnContrast}). Under Glas the Stellfläche stays opaque, with the theme's
 * corners.
 *
 * @module DateTimePeriodCollectionWidget/periodContrast.test
 */
import { mountDateTimeWidget, type DateTimeScene } from '../lib/testing/dateTimeScene';

import { act } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { channelsOf } from '../lib/helper/colorDerivation';
import { THEMES, showOnCanvas } from '../lib/testing/contrastGrounds';
import { PRUEFMOMENT, setDeviceClock } from '../lib/testing/deviceClock';
import { installDialogBoxObserver } from '../lib/testing/dialogBoxObserver';
import { ORACLE_TIMEOUT, drawnContrastIn } from '../lib/testing/drawnContrast';
import { reportedStates } from '../lib/testing/reportedStates';
import { SIMULATED_STELLWERT_IDS } from '../lib/testing/simulatedStellwerte';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

const { tage: TAGE, nacht: NACHT, punkte: PUNKTE } = SIMULATED_STELLWERT_IDS.zeitraum;
const HOUR = 3_600_000;

// The Stellfläche's content area at its size of Maßstab 1, and its paper around it.
installDialogBoxObserver({
    box: () => ({ width: 348, height: 456 }),
    paper: () => ({ width: 380, height: 520 }),
});

/** A Stellwert bound and writable. */
const bound = (key: string, id: string, type = 'string'): Record<string, unknown> => ({
    [key]: id,
    [`${key}Object`]: { _id: id, type, write: true },
});

/** A Zeitraum of Kalendertage from Von to Bis. */
const days = (von: string, bis: string, on = true): DateTimeScene => ({
    lang: 'en',
    data: {
        art: 'kalendertage',
        ...bound('von', TAGE.von),
        vonForm: 'YYYY-MM-DD',
        ...bound('bis', TAGE.bis),
        bisForm: 'YYYY-MM-DD',
        ...bound('aktiv', TAGE.aktiv, 'boolean'),
    },
    values: reportedStates({ [TAGE.von]: von, [TAGE.bis]: bis, [TAGE.aktiv]: on }, PRUEFMOMENT - 60_000),
});

/** A Zeitraum of Tageszeiten over midnight on weekdays. */
const NIGHT: DateTimeScene = {
    lang: 'en',
    data: {
        art: 'tageszeiten',
        ...bound('von', NACHT.von),
        vonForm: 'HH:mm',
        ...bound('bis', NACHT.bis),
        bisForm: 'HH:mm',
        ...bound('wochentage', NACHT.wochentage),
        ...bound('aktiv', NACHT.aktiv, 'boolean'),
    },
    values: reportedStates(
        { [NACHT.von]: '22:00', [NACHT.bis]: '06:00', [NACHT.wochentage]: '[1,2,3,4,5]', [NACHT.aktiv]: true },
        PRUEFMOMENT - 60_000,
    ),
};

/** A Zeitraum of Zeitpunkte around the Prüfmoment, stored as timestamps. */
const POINTS: DateTimeScene = {
    lang: 'en',
    data: {
        art: 'zeitpunkte',
        ...bound('von', PUNKTE.von, 'number'),
        vonForm: 'timestamp',
        ...bound('bis', PUNKTE.bis, 'number'),
        bisForm: 'timestamp',
    },
    values: reportedStates(
        { [PUNKTE.von]: PRUEFMOMENT - 2 * HOUR, [PUNKTE.bis]: PRUEFMOMENT + 3 * HOUR },
        PRUEFMOMENT - 60_000,
    ),
};

/** Mounts a Zeitraum. */
const mount = (scene: DateTimeScene): ReturnType<typeof mountDateTimeWidget> =>
    mountDateTimeWidget(DateTimePeriodCollectionWidget, scene);

/** Opens the Stellfläche from a field. */
const openFrom = (container: HTMLElement, key: 'von' | 'bis'): Promise<void> =>
    act(async () => {
        container.querySelector<HTMLElement>(`[data-period-field="${key}"]`)!.click();
        await Promise.resolve();
    });

beforeEach(() => setDeviceClock());

describe('every part of the Zeitraum and its Stellfläche holds its contrast', () => {
    it.each(THEMES)(
        'in %s',
        async (_name, user) => {
            const oracle = drawnContrastIn(user);

            await oracle.onTheCard('past', mount(days('2026-08-03', '2026-08-05', false)));
            await oracle.onTheCard('ungültig', mount(days('2026-09-08', '2026-09-05')), '[data-period-lage-second]');
            const running = await oracle.onTheCard('running', mount(days('2026-09-03', '2026-09-05')));
            await openFrom(running, 'von');
            oracle.inTheDialog('Stellfläche of Kalendertage');
            const nightly = await oracle.onTheCard('Tageszeiten', mount(NIGHT));
            await openFrom(nightly, 'bis');
            oracle.inTheDialog('Stellfläche of Tageszeiten');
            const points = await oracle.onTheCard('Zeitpunkte', mount(POINTS));
            await openFrom(points, 'bis');
            oracle.inTheDialog('Stellfläche of Zeitpunkte');

            expect(oracle.short()).toEqual([]);
        },
        ORACLE_TIMEOUT,
    );
});

describe('the Stellfläche under Glas', () => {
    /** The open Stellfläche's paper and its content area, under a Vorlage with Theme-Ecken of a size. */
    const openUnder = async (preset: string, corner: number): Promise<{ paper: Element; area: Element }> => {
        const [, user] = THEMES.find(([name]) => name === preset)!;
        const corners = { topLeft: corner, topRight: corner, bottomRight: corner, bottomLeft: corner };
        showOnCanvas({ ...user, corners });
        const { container } = await mount(days('2026-09-03', '2026-09-05'));
        await openFrom(container, 'von');
        const paper = [...document.querySelectorAll('[role="dialog"]')].at(-1)!;
        return { paper, area: paper.querySelector('[data-widget-family-dialog-box]')! };
    };

    it.each(['klarglas', 'rauchglas'])('stays opaque in %s, with the Theme-Ecken and out of them', async preset => {
        const paddings = (area: Element): number[] => {
            const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(area);
            return [paddingTop, paddingRight, paddingBottom, paddingLeft].map(parseFloat);
        };
        const square = paddings((await openUnder(preset, 0)).area);
        // An arc of 80 px reaches about 23 px into a corner, past the Inhaltsabstand of 12 px.
        const { paper, area } = await openUnder(preset, 80);
        const style = getComputedStyle(paper);

        expect(channelsOf(style.backgroundColor)?.alpha).toBe(1);
        expect(style.backdropFilter || 'none').toBe('none');
        expect(style.borderTopLeftRadius).toBe('80px');
        const [, right, bottom, left] = paddings(area);
        expect(Math.min(right, left)).toBeGreaterThan(square[3]);
        expect(bottom).toBeGreaterThan(square[2]);
    });
});
