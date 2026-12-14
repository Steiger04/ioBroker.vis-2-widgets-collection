/**
 * What a new minute draws again in the Zeitraum (ADR-0129, Nachtrag 2026-12-08 no. 1): only the second part of the
 * Lagezeile and the bar with its Jetzt-Marke read the minute; above them stands only what changes at a threshold — the
 * Lage itself, today — so the face, the size stages and the frame draw again only there.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/periodRedraw.test
 */
import { act, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as CollectionBaseModule from '@/core/widget/CollectionBase';
import type * as SizeStagesModule from '@/widgets/families/shared/SizeStages';
import type * as PeriodBarModule from './PeriodBar';
import type * as PeriodFaceModule from './PeriodFace';
import type * as PeriodMinuteModule from './PeriodMinute';

/** How often each was drawn. */
const drawn = vi.hoisted(() => ({ frame: 0, stages: 0, face: 0, lage: 0, bar: 0 }));

/**
 * The component as before, counting each time it is drawn: it runs as the counting one, so a redraw of its own (a new
 * „now“) counts as well as one its parent causes.
 */
const counted = vi.hoisted(
    () =>
        <P,>(name: keyof typeof drawn, component: (props: P) => ReactNode) =>
        (props: P): ReactNode => {
            drawn[name] += 1;
            return component(props);
        },
);

vi.mock('@/core/widget/CollectionBase', async importOriginal => {
    const original = await importOriginal<typeof CollectionBaseModule>();
    return { ...original, default: counted('frame', original.default) };
});
vi.mock('@/widgets/families/shared/SizeStages', async importOriginal => {
    const original = await importOriginal<typeof SizeStagesModule>();
    return { ...original, default: counted('stages', original.default) };
});
vi.mock('./PeriodFace', async importOriginal => {
    const original = await importOriginal<typeof PeriodFaceModule>();
    return { ...original, default: counted('face', original.default) };
});
vi.mock('./PeriodMinute', async importOriginal => {
    const original = await importOriginal<typeof PeriodMinuteModule>();
    return { ...original, LageSecond: counted('lage', original.LageSecond) };
});
vi.mock('./PeriodBar', async importOriginal => {
    const original = await importOriginal<typeof PeriodBarModule>();
    // The bar is a memo: count what it draws, not what its parent asks.
    const { memo } = await import('react');
    const inner = (original.default as unknown as { type: (props: PeriodBarModule.PeriodBarProps) => ReactNode }).type;
    return { ...original, default: memo(counted('bar', inner)) };
});

import { mountDateTimeWidget, type DateTimeScene, type MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { PRUEFMOMENT, setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import DateTimePeriodCollectionWidget from './DateTimePeriodCollectionWidget';

const MINUTE = 60_000;
const P = '0_userdata.0.collection-test-states.zeit-datum';
const VON = `${P}.zeitraum.von`;
const BIS = `${P}.zeitraum.bis`;

/** Von and Bis as reported a minute before the Prüfmoment. */
const reported = (states: Readonly<Record<string, unknown>>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(states).flatMap(([id, val]) => [
            [`${id}.val`, val],
            [`${id}.ts`, PRUEFMOMENT - MINUTE],
            [`${id}.lc`, PRUEFMOMENT - MINUTE],
        ]),
    );

/** A Zeitraum of an Art, both ends in a form on writable data points of a type. */
const scene = (art: string, form: string, type: string, von: unknown, bis: unknown): DateTimeScene => ({
    data: {
        art,
        von: VON,
        vonObject: { _id: VON, type, write: true },
        vonForm: form,
        bis: BIS,
        bisObject: { _id: BIS, type, write: true },
        bisForm: form,
    },
    values: reported({ [VON]: von, [BIS]: bis }),
});

/** Lets time pass; the Prüfmoment is on the minute. */
const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Zeitraum once what it waits for has come or counts as missing (5 s), still in the same minute. */
async function mountSettled(shown: DateTimeScene): Promise<MountedDateTimeWidget> {
    const mounted = await mountDateTimeWidget(DateTimePeriodCollectionWidget, { lang: 'en', ...shown });
    pass(10_000);
    return mounted;
}

/** What was drawn while `step` ran. */
function drawnWhile(step: () => void): typeof drawn {
    const before = { ...drawn };
    step();
    return Object.fromEntries(
        Object.keys(drawn).map(name => [name, drawn[name as keyof typeof drawn] - before[name as keyof typeof drawn]]),
    ) as typeof drawn;
}

/** The second part of the Lagezeile as the eye sees it. */
const secondOf = (widget: MountedDateTimeWidget): string =>
    widget.container.querySelector('[data-period-lage-second] [aria-hidden]')?.textContent ?? '';

beforeEach(() => {
    setDeviceClock();
    speak('en');
});

describe('a new minute in the Zeitraum', () => {
    it('draws the Lagezeile and the bar with its Jetzt-Marke, not the face, the size stages or the frame', async () => {
        // Runs from 08:00 to 18:00; at 14:05 it has 3 h 55 min left.
        const widget = await mountSettled(scene('tageszeiten', 'HH:mm', 'string', '08:00', '18:00'));
        const before = secondOf(widget);

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(secondOf(widget)).not.toBe(before);
        expect(redrawn).toEqual({ frame: 0, stages: 0, face: 0, lage: 1, bar: 1 });
    });

    it('draws only the bar where the Lagezeile stays the same', async () => {
        // 3–5 September: a day and more left, counted in days.
        const widget = await mountSettled(scene('kalendertage', 'YYYY-MM-DD', 'string', '2026-09-03', '2026-09-05'));
        const before = secondOf(widget);

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(secondOf(widget)).toBe(before);
        expect(redrawn).toEqual({ frame: 0, stages: 0, face: 0, lage: 0, bar: 1 });
    });

    it('locks a Dauer-Pille of Zeitpunkte in the minute its Bis has passed, with „Vergangenheit sperren“', async () => {
        // From 13:05:30 to 15:00: the Pille of an hour sets Bis to 14:05:30, which passes in the next minute.
        const shown = scene('zeitpunkte', 'iso', 'string', '2026-09-04T11:05:30Z', '2026-09-04T13:00:00Z');
        const widget = await mountSettled({ ...shown, data: { ...shown.data, vergangenheitSperren: true } });
        const hour = (): HTMLButtonElement | null =>
            widget.container.querySelector('[data-widget-family-pill="1hour"]');
        expect(hour()?.disabled).toBe(false);

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(hour()?.disabled).toBe(true);
        expect(redrawn.face).toBeGreaterThan(0);
    });

    it('draws the face again where the Lage changes at its threshold', async () => {
        // Ends at 14:06.
        const widget = await mountSettled(
            scene('zeitpunkte', 'iso', 'string', '2026-09-04T11:00:00Z', '2026-09-04T12:06:00Z'),
        );
        const first = (): string =>
            widget.container.querySelector('[data-period-lage-first] [aria-hidden]')?.textContent ?? '';
        const before = first();

        const redrawn = drawnWhile(() => pass(MINUTE));

        expect(first()).not.toBe(before);
        expect(redrawn.face).toBeGreaterThan(0);
    });
});
