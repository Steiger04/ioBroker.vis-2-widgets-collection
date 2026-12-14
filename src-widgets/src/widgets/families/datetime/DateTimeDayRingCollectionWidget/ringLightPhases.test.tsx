/**
 * The Lichtphasen of the Tagesring, rendered from raw data: the six phases on the band of the ring by the clock in
 * the widget's zone, the current one in the Ringmitte, the next changes instead of the Ringlegende — also over
 * midnight and on days a phase never comes —, what it leaves out by size, what stands without a Standort and what a
 * screen reader gets. The changes are those of the family's calculation (`widgets/families/datetime/DateTimeDayRingCollectionWidget/lightPhases`, its USNO test).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringLightPhases.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APPOINTMENTS_ID, icalTable } from '@/testing/calendarSource';
import type { DateTimeScene, MountedDateTimeWidget } from '@/testing/dateTimeScene';
import { mountDayRing } from '@/testing/dayRingScene';
import { NARROW_RING_WIDTHS } from '@/testing/dayRingTextWidths';
import { setDeviceClock } from '@/testing/deviceClock';
import { speak } from '@/testing/hostLanguage';
import { panelNote } from '@/testing/panelNote';
import { readAloud } from '@/testing/readAloud';
import { reportedStates } from '@/testing/reportedStates';
import DateTimeDayRingCollectionWidget from './DateTimeDayRingCollectionWidget';

/** The host's stand-in: without a catalog it writes the key and its values. */
const HOST_T = window.visRxWidget.t;

beforeEach(() => {
    setDeviceClock();
    window.visRxWidget.t = HOST_T;
});

const pass = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));

/** The Lichtphasen, without an Inhaltsabstand: the box is what the plan reads. */
const LIGHT = { darstellung: 'lichtphasen', inhaltsabstand: 0 };

/** The colours of the phases, fixed for every theme. */
const COLOR = {
    day: '#7cc0f0',
    goldenHour: '#f2a64a',
    blueHour: '#3f68c4',
    nauticalTwilight: '#2c4488',
    astronomicalTwilight: '#1e2b5e',
    night: '#141b3a',
} as const;

/** The names of the phases as the catalog's keys. */
const NAME = {
    day: 'datetime_lichtphase_tag',
    goldenHour: 'datetime_lichtphase_goldene_stunde',
    blueHour: 'datetime_lichtphase_blaue_stunde',
    nauticalTwilight: 'datetime_lichtphase_nautische_daemmerung',
    astronomicalTwilight: 'datetime_lichtphase_astronomische_daemmerung',
    night: 'datetime_lichtphase_nacht',
} as const;

/** The angle of a time on the clock, from midnight at the bottom clockwise, as the band's gradient counts. */
const at = (hours: number, minutes: number): number => ((hours * 60 + minutes) / 1440) * 360;

/** A stretch of the band: its colour, where it begins and ends, in degrees from midnight at the bottom. */
interface Stretch {
    readonly color: string;
    readonly from: number;
    readonly to: number;
}

/** The stretches of the band; none without one. */
function bandOf(container: HTMLElement): Stretch[] | undefined {
    const band = container.querySelector<HTMLElement>('[data-datetime-light-phases]');
    return band
        ? [...band.style.backgroundImage.matchAll(/(#[0-9a-f]{6}) ([\d.]+)deg ([\d.]+)deg/g)].map(
              ([, color, from, to]) => ({ color, from: Number(from), to: Number(to) }),
          )
        : undefined;
}

/** The current phase in the Ringmitte, as it stands; none where it is not drawn. */
const centreOf = (container: HTMLElement): string | undefined => {
    const line = container.querySelector<HTMLElement>('[data-datetime-ring] [data-datetime-light-phase]');
    return line?.style.visibility === 'hidden' ? '' : line?.textContent.trim();
};

/** The lines of the changes, Zeitangabe and name; none where there is no list. */
const changesOf = (container: HTMLElement): string[] | undefined => {
    const list = container.querySelector('[data-datetime-light-changes]');
    return list
        ? Array.from(list.querySelectorAll('[data-datetime-light-change]'), line =>
              line.textContent.replace(/\s+/g, ' ').trim(),
          )
        : undefined;
};

/** Berlin, Friday 4 September 2026, at a time on the clock there. */
const berlinAt = (time: string): void => setDeviceClock(Date.parse(`2026-09-04T${time}:00+02:00`));

describe('the measuring of the texts', () => {
    /** The texts the widget measures, by the probes it draws for them. */
    const probedOf = (container: HTMLElement): string[] =>
        Array.from(
            container.querySelectorAll('[data-datetime-text]'),
            probe => probe.getAttribute('data-datetime-text') ?? '',
        );
    /** What the 24-hour ring and the clock face measured before the Lichtphasen came. */
    const RING_TEXTS = [
        'digit',
        'digitLeft',
        'digitRight',
        'colon',
        'colonRise',
        'period',
        'date',
        'dateShort',
        'hours',
        'sunTime',
        'polarDay',
        'legendWhen',
    ];

    it.each(['ring', 'zifferblatt'])('draws no probe more for `darstellung` `%s`', async darstellung => {
        const { container } = await mountDayRing({ data: { darstellung } });

        expect(probedOf(container)).toEqual(RING_TEXTS);
    });

    it('measures the names of the Lichtphasen where it shows them', async () => {
        const { container } = await mountDayRing({ data: LIGHT });

        expect(probedOf(container)).toEqual([...RING_TEXTS, 'lightPhase']);
    });
});

describe('the band of the Lichtphasen', () => {
    it('shows the six phases of the day at their times on the clock, the day at the top, the night at the bottom', async () => {
        const { container } = await mountDayRing({ data: LIGHT });

        expect(bandOf(container)).toEqual([
            { color: COLOR.night, from: 0, to: at(4, 15) },
            { color: COLOR.astronomicalTwilight, from: at(4, 15), to: at(5, 3) },
            { color: COLOR.nauticalTwilight, from: at(5, 3), to: at(5, 47) },
            { color: COLOR.blueHour, from: at(5, 47), to: at(6, 0) },
            { color: COLOR.goldenHour, from: at(6, 0), to: at(7, 8) },
            { color: COLOR.day, from: at(7, 8), to: at(19, 2) },
            { color: COLOR.goldenHour, from: at(19, 2), to: at(20, 9) },
            { color: COLOR.blueHour, from: at(20, 9), to: at(20, 23) },
            { color: COLOR.nauticalTwilight, from: at(20, 23), to: at(21, 6) },
            { color: COLOR.astronomicalTwilight, from: at(21, 6), to: at(21, 54) },
            { color: COLOR.night, from: at(21, 54), to: 360 },
        ]);
    });

    it('goes by the clock in the zone of the widget, the sun by the Standort', async () => {
        // Berlin's evening seen on a clock in Tokyo: its day ends there at 2:05, the night lasts until 11:15.
        const { container } = await mountDayRing({ data: { ...LIGHT, zeitzone: 'Asia/Tokyo' } });
        const band = bandOf(container) ?? [];

        expect(band[0]).toEqual({ color: COLOR.day, from: 0, to: at(2, 5) });
        expect(band.find(({ color }) => color === COLOR.night)).toEqual({
            color: COLOR.night,
            from: at(4, 57),
            to: at(11, 15),
        });
    });

    it('leaves out a phase that never comes: no night at Berlin’s midsummer, only day and Goldene Stunde in Tromsø', async () => {
        setDeviceClock(Date.parse('2026-06-21T12:00:00+02:00'));
        const berlin = bandOf((await mountDayRing({ data: LIGHT })).container) ?? [];
        const tromso =
            bandOf(
                (await mountDayRing({ data: { ...LIGHT, standortBreite: '69.65', standortLaenge: '18.96' } }))
                    .container,
            ) ?? [];

        expect(berlin.map(({ color }) => color)).not.toContain(COLOR.night);
        expect(berlin[0]).toEqual({ color: COLOR.astronomicalTwilight, from: 0, to: at(2, 29) });
        expect(tromso).toEqual([
            { color: COLOR.goldenHour, from: 0, to: at(2, 57) },
            { color: COLOR.day, from: at(2, 57), to: at(22, 35) },
            { color: COLOR.goldenHour, from: at(22, 35), to: 360 },
        ]);
    });

    it('lies under the Jetzt-Marke, framed by the neutral hairlines, and draws no Terminbögen, even with a Terminquelle', async () => {
        const { container } = await mountDayRing({
            data: { ...LIGHT, termine: APPOINTMENTS_ID },
            values: reportedStates({
                [APPOINTMENTS_ID]: icalTable({ today: '2026-09-04', zone: 'Europe/Berlin' }),
            }),
        });
        const ring = container.querySelector('[data-datetime-ring]')!;
        const parts = [
            ...ring.querySelectorAll('[data-datetime-track], [data-datetime-light-phases], [data-datetime-now]'),
        ];

        expect(
            parts.map(part =>
                [...part.attributes].map(({ name }) => name).find(name => name.startsWith('data-datetime-')),
            ),
        ).toEqual(['data-datetime-track', 'data-datetime-light-phases', 'data-datetime-now']);
        expect(ring.querySelectorAll('[data-datetime-light-phases] ~ svg circle')).toHaveLength(2);
        expect(container.querySelector('[data-datetime-arc]')).toBeNull();
        expect(container.querySelector('[data-datetime-sky]')).toBeNull();
        expect(container.querySelector('[data-datetime-legend]')).toBeNull();
    });
});

describe('the Ringmitte of the Lichtphasen', () => {
    it.each<[string, string, keyof typeof NAME]>([
        ['in the day', '14:05', 'day'],
        ['in the Goldene Stunde of the evening', '19:30', 'goldenHour'],
        ['in the Blaue Stunde', '20:15', 'blueHour'],
        ['in the night', '23:30', 'night'],
    ])(
        'names the current phase %s, below the time and without the date, instead of sunrise and sunset',
        async (_case, time, phase) => {
            berlinAt(time);
            const { container } = await mountDayRing({ data: LIGHT });

            expect(centreOf(container)).toBe(NAME[phase]);
            expect(container.querySelector('[data-datetime-ring] [data-datetime-clock]')).not.toBeNull();
            expect(container.querySelector('[data-datetime-date]')).toBeNull();
            expect(container.querySelector('[data-datetime-sun]')).toBeNull();
        },
    );

    it('follows the sun: from the day into the Goldene Stunde at 19:02', async () => {
        berlinAt('19:01');
        const { container } = await mountDayRing({ data: LIGHT });
        expect(centreOf(container)).toBe(NAME.day);

        pass(60_000);
        expect(centreOf(container)).toBe(NAME.goldenHour);
    });

    it('stands even where sunrise and sunset are switched off: they are not its', async () => {
        const { container } = await mountDayRing({ data: { ...LIGHT, sonnenzeitenZeigen: false } });

        expect(centreOf(container)).toBe(NAME.day);
    });
});

describe('the next changes', () => {
    it('stand below the ring instead of the Ringlegende, three with their times', async () => {
        const { container } = await mountDayRing({ data: LIGHT });

        expect(changesOf(container)).toEqual([
            `19:02 ${NAME.goldenHour}`,
            `20:09 ${NAME.blueHour}`,
            `20:23 ${NAME.nauticalTwilight}`,
        ]);
    });

    it('go on into the next day after the last change of the day', async () => {
        berlinAt('21:00');
        const { container } = await mountDayRing({ data: LIGHT });
        expect(changesOf(container)).toEqual([
            `21:06 ${NAME.astronomicalTwilight}`,
            `21:54 ${NAME.night}`,
            `04:18 ${NAME.astronomicalTwilight}`,
        ]);

        // Past the last change of the day all come from the next one.
        pass(60 * 60_000);
        expect(changesOf(container)).toEqual([
            `04:18 ${NAME.astronomicalTwilight}`,
            `05:05 ${NAME.nauticalTwilight}`,
            `05:48 ${NAME.blueHour}`,
        ]);
    });

    it('skip a phase that never comes: no night at Berlin’s midsummer', async () => {
        setDeviceClock(Date.parse('2026-06-21T23:00:00+02:00'));
        const { container } = await mountDayRing({ data: LIGHT });

        expect(centreOf(container)).toBe(NAME.nauticalTwilight);
        expect(changesOf(container)).toEqual([
            `23:47 ${NAME.astronomicalTwilight}`,
            `02:30 ${NAME.nauticalTwilight}`,
            `03:53 ${NAME.blueHour}`,
        ]);
    });

    it('show fewer lines where the next day has fewer changes: the midnight sun of Tromsø', async () => {
        setDeviceClock(Date.parse('2026-06-21T23:00:00+02:00'));
        const { container } = await mountDayRing({
            data: { ...LIGHT, standortBreite: '69.65', standortLaenge: '18.96' },
        });

        expect(centreOf(container)).toBe(NAME.goldenHour);
        expect(changesOf(container)).toEqual([`02:57 ${NAME.day}`, `22:35 ${NAME.goldenHour}`]);
    });

    it('say so where nothing changes until the day after tomorrow: the polar day of Longyearbyen', async () => {
        setDeviceClock(Date.parse('2026-06-21T12:00:00+02:00'));
        const { container } = await mountDayRing({
            data: { ...LIGHT, standortBreite: '78.22', standortLaenge: '15.65' },
        });

        expect(bandOf(container)).toEqual([{ color: COLOR.day, from: 0, to: 360 }]);
        expect(changesOf(container)).toEqual(['datetime_kein_lichtwechsel']);
    });

    it('write their times in the Stundenformat', async () => {
        const { container } = await mountDayRing({ data: { ...LIGHT, stundenformat: 'h12' }, lang: 'en' });

        expect(changesOf(container)?.[0]?.replace(/[\u202f\u00a0]/g, ' ')).toBe(`7:02 PM ${NAME.goldenHour}`);
    });
});

describe('by size', () => {
    /** A Lichtphasen ring on the canvas of the editor, with narrow letters. */
    const mountEdited = (scene: DateTimeScene): Promise<MountedDateTimeWidget> =>
        mountDayRing({ textWidths: NARROW_RING_WIDTHS, ...scene, editMode: true });
    const note = (): (() => string | undefined) => panelNote(DateTimeDayRingCollectionWidget, 'platzSonne');

    it('shows everything in a box of the Start-Anordnung, and the panel says nothing', async () => {
        const said = note();
        const { container } = await mountEdited({ data: LIGHT, box: { width: 360, height: 520 } });
        pass(5000);

        expect(changesOf(container)).toHaveLength(3);
        expect(centreOf(container)).toBe(NAME.day);
        expect(said()).toBeUndefined();
    });

    it('takes the changes from the back first, then the phase, and the panel says why', async () => {
        const said = note();
        const { container, update } = await mountEdited({ data: LIGHT, box: { width: 180, height: 180 } });

        expect(changesOf(container)).toHaveLength(1);
        expect(centreOf(container)).toBe(NAME.day);
        expect(said()).toBe('datetime_platz_groesse(datetime_platz_lichtwechsel(2|3))');

        await update({ box: { width: 110, height: 110 } });
        expect(changesOf(container)).toBeUndefined();
        expect(centreOf(container)).toBeUndefined();
        expect(said()).toBe('datetime_platz_groesse(datetime_aktuelle_lichtphase, datetime_platz_lichtwechsel(3|3))');
    });

    it('keeps one change in `ansicht` `einfach`, however large the box', async () => {
        const said = note();
        const { container } = await mountEdited({
            data: { ...LIGHT, ansicht: 'einfach' },
            box: { width: 900, height: 1200 },
        });

        expect(changesOf(container)).toHaveLength(1);
        expect(said()).toBe('datetime_platz_ansicht(widget_family_ansicht_einfach|datetime_platz_lichtwechsel(2|3))');
    });

    it('says nothing of the date, which it does not show', async () => {
        const said = panelNote(DateTimeDayRingCollectionWidget, 'platzUhr');
        await mountEdited({ data: LIGHT, box: { width: 110, height: 110 } });
        pass(5000);

        expect(said()).toBeUndefined();
    });

    it('says nothing of Termine, whatever is left out', async () => {
        const said = panelNote(DateTimeDayRingCollectionWidget, 'platzTermine');
        await mountEdited({ data: { ...LIGHT, termine: APPOINTMENTS_ID }, box: { width: 110, height: 110 } });

        expect(said()).toBeUndefined();
    });
});

describe('without a Standort', () => {
    it('shows the neutral track, the Jetzt-Marke and the time, and neither phase nor changes', async () => {
        const { container } = await mountDayRing({ data: LIGHT, system: {} });

        expect(bandOf(container)).toBeUndefined();
        expect(container.querySelector('[data-datetime-track]')).not.toBeNull();
        expect(container.querySelector('[data-datetime-now]')).not.toBeNull();
        expect(centreOf(container)).toBeUndefined();
        expect(changesOf(container)).toBeUndefined();
    });

    it('tells the panel that the Lichtphasen need one, as the 24-hour ring does', async () => {
        const said = panelNote(DateTimeDayRingCollectionWidget, 'platzSonne');
        await mountDayRing({ data: LIGHT, system: {}, editMode: true, box: { width: 400, height: 400 } });
        pass(5000);

        expect(said()).toBe('datetime_platz_standort(datetime_lichtphasen_am_ring)');
    });

    it('with one at the widget that cannot be used: a dash for the phase, no changes', async () => {
        const { container } = await mountDayRing({
            data: { ...LIGHT, standortBreite: '95', standortLaenge: '13' },
        });
        pass(5000);

        expect(bandOf(container)).toBeUndefined();
        expect(centreOf(container)).toBe('–');
        expect(changesOf(container)).toEqual([]);
    });
});

describe('read aloud', () => {
    /** What one hears, text by text, and the lists in it: each its name and its items. */
    async function heard(scene: DateTimeScene): Promise<{ texts: string[]; lists: string[][] }> {
        const { container } = await mountDayRing(scene);
        return {
            texts: readAloud(container).map(text => text.replace(/[\u202f\u00a0]/g, ' ')),
            lists: [...container.querySelectorAll('[role="list"]')].map(list => [
                list.getAttribute('aria-label') ?? '',
                ...Array.from(list.querySelectorAll('[role="listitem"]'), item => readAloud(item).join(' | ')),
            ]),
        };
    }

    it('reads time, the current phase and the next changes in this order; the drawing is silent', async () => {
        speak('en');
        const { texts, lists } = await heard({
            data: { ...LIGHT, stundenformat: 'h24' },
            lang: 'en',
            box: { width: 480, height: 800 },
        });

        expect(texts).toEqual([
            '14:05',
            'Light phase: Day',
            '19:02, Golden hour',
            '20:09, Blue hour',
            '20:23, Nautical twilight',
        ]);
        expect(lists).toEqual([
            ['Next light phases', '19:02, Golden hour', '20:09, Blue hour', '20:23, Nautical twilight'],
        ]);
    });

    it('says that the phase is unknown where the Standort cannot be used', async () => {
        speak('en');
        const { container } = await mountDayRing({
            data: { ...LIGHT, standortBreite: '95', standortLaenge: '13' },
            lang: 'en',
            box: { width: 480, height: 800 },
        });
        pass(5000);

        expect(readAloud(container)).toContain('Light phase unknown');
    });
});
