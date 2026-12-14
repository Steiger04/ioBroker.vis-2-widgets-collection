/**
 * What the Darstellung Kompass says of the sun at a moment, written as the widget writes it: one calculation for the
 * diagram and the Kennzeilen (ADR-0145 no. 1, no. 8).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/compassFacts
 * @remarks
 * Everything comes from the family's sun (`widgets/families/datetime/shared/sun`): its height and azimuth now, the sunrises and sunsets of
 * the calendar day in the Zone des Widgets (`widgets/families/datetime/shared/sunCore`), and its path, sampled over that day. The sun
 * stands above the horizon while it is higher than the horizon of the sun times ({@link HORIZON}), as the facades
 * take it (`facades`): so its place, its sides, its path and the polar day say what its times say. Sunrise and sunset
 * are written as everywhere in the family: of several the next still to come, after the last of them the last. Pure.
 */
import type { DaySun } from '@/widgets/families/datetime/shared/sunCore';
import { HORIZON, sunAzimuth, sunHeight, type GeoPoint } from '@/widgets/families/datetime/shared/sun';
import { timeText, type TimeAndDateSettings } from '@/widgets/families/datetime/shared/timeAndDate';
import { translate } from '@/core/util/translate';
import { compassPointOf, facadesOf, type Facade } from './facades';

/** The eight points of the compass, from north clockwise, as their keys end. */
const POINTS = ['n', 'no', 'o', 'so', 's', 'sw', 'w', 'nw'] as const;

/** How often the path is sampled, in ms. */
const PATH_STEP = 10 * 60 * 1000;

/** A place of the sun in the sky, in degrees. */
export interface SkyPlace {
    /** Clockwise from north. */
    readonly azimuth: number;
    /** Above the horizon; below negative. */
    readonly height: number;
}

/** A sunrise or sunset, written: its time and its direction. */
export interface WrittenTurn {
    readonly time: string;
    /** E.g. „(74°)“. */
    readonly angle: string;
}

/** Sunrise and sunset of the day, written. */
export interface WrittenCompassTimes {
    readonly rise: WrittenTurn | undefined;
    readonly set: WrittenTurn | undefined;
    /** The name of the polar day or the polar night on a day without either; else nothing. */
    readonly polar: string | undefined;
}

/** The sun at a moment, for the Kompass. */
export interface CompassFacts {
    readonly azimuth: number;
    readonly height: number;
    /** Whether it stands above the horizon. */
    readonly up: boolean;
    /** E.g. „Sonne im Südwesten“, or that it is below the horizon. */
    readonly where: string;
    /** E.g. „43,2° hoch“, or how far below the horizon. */
    readonly high: string;
    /** E.g. „Azimut 199°“. */
    readonly bearing: string;
    /** The facades of the house, front first, and which have sun. */
    readonly facades: readonly Facade[];
    /** E.g. „Sonne auf Südseite und Westseite“, or that no side has sun. */
    readonly sides: string;
    readonly times: WrittenCompassTimes;
    /** Where the sun rises and sets on the horizon today, in degrees. */
    readonly rises: readonly number[];
    readonly sets: readonly number[];
}

/**
 * The name of a point of the compass.
 *
 * @param azimuth - A direction, clockwise from north.
 * @returns E.g. „Südwesten“.
 */
export const pointWord = (azimuth: number): string => translate(`datetime_richtung_${POINTS[compassPointOf(azimuth)]}`);

/**
 * The name of a side of the house.
 *
 * @param normal - The direction it faces.
 * @returns E.g. „Südseite“.
 */
export const sideWord = (normal: number): string => translate(`datetime_seite_${POINTS[compassPointOf(normal)]}`);

/** Degrees as the widget writes them, with one decimal. */
const degreesText = (degrees: number, lang: string): string =>
    `${new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(degrees)}°`;

/**
 * The height of the sun, written.
 *
 * @param height - The height of its centre, in degrees; below 0° negative.
 * @param lang - The language.
 * @returns E.g. „43,2° hoch“ or „12,4° unter dem Horizont“: under the horizon only below {@link HORIZON}.
 */
export const highText = (height: number, lang: string): string =>
    height > HORIZON
        ? translate('datetime_kompass_hoch', degreesText(height, lang))
        : translate('datetime_kompass_darunter', degreesText(-height, lang));

/**
 * The azimuth, written.
 *
 * @param azimuth - Clockwise from north.
 * @returns E.g. „Azimut 199°“.
 */
export const bearingText = (azimuth: number): string =>
    translate('datetime_kompass_azimut', `${Math.round(azimuth) % 360}°`);

/** The direction of a sunrise or sunset, written. */
export const angleText = (azimuth: number): string => `(${Math.round(azimuth) % 360}°)`;

/**
 * The sides in the sun, written.
 *
 * @param facades - The facades, front first.
 * @param lang - The language.
 * @returns E.g. „Sonne auf Südseite und Westseite“.
 */
export function sidesText(facades: readonly Facade[], lang: string): string {
    const lit = facades.filter(facade => facade.lit).map(facade => sideWord(facade.normal));
    return lit.length > 0
        ? translate('datetime_kompass_sonne_auf', new Intl.ListFormat(lang, { type: 'conjunction' }).format(lit))
        : translate('datetime_kompass_keine_seite');
}

/**
 * The sun at a moment.
 *
 * @param daySun - The sun of the calendar day at the Standort, now.
 * @param rotation - The Hausdrehung.
 * @param settings - What the widget writes by.
 * @returns What the Kompass says.
 */
export function compassFactsOf(daySun: DaySun, rotation: number, settings: TimeAndDateSettings): CompassFacts {
    const { day, now, height } = daySun;
    const { place } = day;
    const azimuth = sunAzimuth(now.at, place);
    const up = height > HORIZON;
    const facades = facadesOf(azimuth, height, rotation);
    const written = (times: readonly number[]): WrittenTurn | undefined => {
        const at = times.find(time => time > now.at) ?? times[times.length - 1];
        return at === undefined
            ? undefined
            : { time: timeText(at, now.zone, settings), angle: angleText(sunAzimuth(at, place)) };
    };
    const rise = written(day.rises);
    const set = written(day.sets);
    return {
        azimuth,
        height,
        up,
        where: up
            ? translate('datetime_kompass_sonne_im', pointWord(azimuth))
            : translate('datetime_kompass_unter_horizont'),
        high: highText(height, settings.lang),
        bearing: bearingText(azimuth),
        facades,
        sides: sidesText(facades, settings.lang),
        times: {
            rise,
            set,
            polar: rise || set ? undefined : translate(day.light ? 'datetime_polartag' : 'datetime_polarnacht'),
        },
        rises: day.rises.map(at => sunAzimuth(at, place)),
        sets: day.sets.map(at => sunAzimuth(at, place)),
    };
}

/**
 * The path of the sun over a day where it stands above the horizon, in runs: each run ends where it meets the
 * horizon ({@link HORIZON}), at the horizon — where its sunrise and sunset are marked.
 *
 * @param from - When the day starts, in ms.
 * @param to - When it ends.
 * @param place - The Standort.
 * @returns The runs; none in the polar night.
 */
export function dayPathOf(from: number, to: number, place: GeoPoint): SkyPlace[][] {
    const runs: SkyPlace[][] = [];
    let run: SkyPlace[] = [];
    let last: (SkyPlace & { at: number }) | undefined;
    for (let at = from; at <= to; at += PATH_STEP) {
        const here = { at, azimuth: sunAzimuth(at, place), height: sunHeight(at, place) };
        if (last && last.height > HORIZON !== here.height > HORIZON) {
            // Where the path meets the horizon, between the two samples.
            const share = (last.height - HORIZON) / (last.height - here.height);
            const crossing = last.at + share * (at - last.at);
            run.push({ azimuth: sunAzimuth(crossing, place), height: 0 });
            if (here.height <= HORIZON) {
                runs.push(run);
                run = [];
            }
        }
        if (here.height > HORIZON) {
            run.push({ azimuth: here.azimuth, height: here.height });
        }
        last = here;
    }
    if (run.length > 1) {
        runs.push(run);
    }
    return runs.filter(one => one.length > 1);
}

/** How far the sun gets north and south of the equator in a year, in degrees. */
const OBLIQUITY = 23.44;

/** How many paths of the year there are, the two solstices among them, and how many steps each has. */
const YEAR = { paths: 9, steps: 48 } as const;

/**
 * The paths of the sun over the year: from the one of the December solstice to the one of the June solstice, evenly
 * over the half year, each where it stands above the horizon.
 *
 * @param place - The Standort.
 * @returns The paths; none of a day on which the sun does not rise.
 */
export function yearPathsOf(place: GeoPoint): SkyPlace[][] {
    const degree = Math.PI / 180;
    // At a pole the paths would have no direction.
    const latitude = Math.max(-89.9, Math.min(89.9, place.latitude)) * degree;
    return Array.from({ length: YEAR.paths }, (_, index) => {
        const declination = -OBLIQUITY * Math.cos((index / (YEAR.paths - 1)) * Math.PI) * degree;
        // Where it meets the horizon, as the angle the earth turns from its highest point until then.
        const meeting = -Math.tan(latitude) * Math.tan(declination);
        const half = Math.acos(Math.max(-1, Math.min(1, meeting)));
        return half === 0
            ? []
            : Array.from({ length: YEAR.steps + 1 }, (_one, step): SkyPlace => {
                  const turn = half * ((2 * step) / YEAR.steps - 1);
                  const sine =
                      Math.sin(latitude) * Math.sin(declination) +
                      Math.cos(latitude) * Math.cos(declination) * Math.cos(turn);
                  const azimuth = Math.atan2(
                      Math.sin(turn),
                      Math.cos(turn) * Math.sin(latitude) - Math.tan(declination) * Math.cos(latitude),
                  );
                  return {
                      azimuth: (azimuth / degree + 180) % 360,
                      height: Math.max(0, Math.asin(Math.max(-1, Math.min(1, sine))) / degree),
                  };
              });
    }).filter(path => path.length > 0);
}

/**
 * The diagram for a screen reader: where the sun stands, how high, its azimuth, and the sides in the sun.
 *
 * @param facts - The sun now.
 * @returns The text.
 */
export const spokenCompass = (facts: CompassFacts): string =>
    `${facts.where}, ${facts.high}, ${facts.bearing}; ${facts.sides}`;
