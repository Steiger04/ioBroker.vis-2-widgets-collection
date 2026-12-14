/**
 * The Werttext of the Tagesring in the widget's own text colour (vis-2 „Farbe“): the hands of the clock face and the
 * Terminbögen of the ring take it like the time and the date do, and keep the theme's text colour without it.
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringOwnColour.test
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '@/testing/calendarSource';
import { mountDayRing } from '@/testing/dayRingScene';
import { setDeviceClock } from '@/testing/deviceClock';
import { reportedStates } from '@/testing/reportedStates';

beforeEach(() => setDeviceClock());

const OWN = '#b00020';
/** As the page computes it: happy-dom keeps a hex colour as it is written. */
const OWN_RGB = '#b00020';

/** The paint of a drawn part, `currentColor` as the text colour there. */
function paintsOf(part: Element | null): string[] {
    if (!part) {
        return [];
    }
    return [part, ...part.querySelectorAll('*')].flatMap(element =>
        ['fill', 'stroke']
            .map(attribute => element.getAttribute(attribute))
            .filter((paint): paint is string => !!paint && paint !== 'none')
            .map(paint => (/^currentcolor$/i.test(paint) ? getComputedStyle(element).color : paint).toLowerCase()),
    );
}

describe("the Werttext of the Tagesring in the widget's own text colour", () => {
    it('draws the hands of the clock face in it, as the date', async () => {
        const { container } = await mountDayRing({
            data: { darstellung: 'zifferblatt', sekundenZeigen: true },
            style: { color: OWN },
        });

        for (const hand of ['hour', 'minute', 'second']) {
            const paints = paintsOf(container.querySelector(`[data-datetime-hand="${hand}"]`));
            expect(paints.length).toBeGreaterThan(0);
            expect(new Set(paints)).toEqual(new Set([OWN_RGB]));
        }
    });

    it('draws the Terminbögen of the ring in it, as the time', async () => {
        const { container } = await mountDayRing({
            data: { termine: APPOINTMENTS_ID },
            values: reportedStates({ [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }) }),
            style: { color: OWN },
        });

        const arcs = [...container.querySelectorAll('[data-datetime-arc]')];
        expect(arcs.length).toBeGreaterThan(0);
        expect(new Set(arcs.flatMap(paintsOf))).toEqual(new Set([OWN_RGB]));
    });

    it("keeps the theme's text colour without one", async () => {
        const plain = await mountDayRing({ data: { darstellung: 'zifferblatt' } });
        const own = await mountDayRing({ data: { darstellung: 'zifferblatt' }, style: { color: '' } });

        const paint = (c: HTMLElement): string[] => paintsOf(c.querySelector('[data-datetime-hand="minute"]'));
        expect(paint(own.container)).toEqual(paint(plain.container));
        expect(paint(plain.container)).not.toContain(OWN_RGB);
    });
});
