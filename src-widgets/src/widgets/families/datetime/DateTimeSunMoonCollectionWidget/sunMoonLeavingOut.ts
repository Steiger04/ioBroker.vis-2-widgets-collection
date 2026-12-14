/**
 * What each Darstellung of Sonne & Mond leaves out, in one Zählliste, and the Darstellung of the settings; the
 * Darstellungen hand it to the family (`sunMoonViews`, `widgets/families/datetime/shared/leftOutReasons`).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonLeavingOut
 * @remarks
 * No box changes the Darstellung (ADR-0145 no. 1). One Zählliste for all of them: each Darstellung leaves out only
 * its own parts, the phase name the Mond and the Mondzyklus share; the Kompass has its own lines. A Datumsmuster
 * longer than a short date may cost the next phases of the Mond and the main phases of the Mondzyklus, whose dates it
 * writes. The Mondzyklus has the tile of the Mond: there it leaves out its age and its main phases.
 */
import { withShortDate } from '@/widgets/families/datetime/shared/leftOutReasons';
import { sunMoonViewOf, type SunMoonView } from './sunMoonFields';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import { compassPlan, type CompassInput, type CompassLeftOut } from './compassPlan';
import { MAIN_PHASES } from './cycleFacts';
import { cyclePlan, type CycleInput, type CycleLeftOut } from './cyclePlan';
import { MOON_PARTS, moonPlan, type MoonInput, type MoonLeftOut } from './moonPlan';

/** What every Darstellung reads: the settings and the widths of all their texts. */
export type SunMoonInput = MoonInput & CycleInput & CompassInput;

/** What is left out, of whichever Darstellung. */
export type SunMoonLeftOut = MoonLeftOut & CycleLeftOut & CompassLeftOut;

/** The parts of what is left out: each counts for the Mini-Dialog; the compiler holds them to every left-out part. */
export const SUN_MOON_PARTS = {
    ...MOON_PARTS,
    age: 'content',
    mains: 'content',
    where: 'content',
    position: 'content',
    sides: 'content',
    sunTimes: 'content',
} as const satisfies Record<keyof SunMoonLeftOut, 'content'>;

/** Nothing left out. */
const NOTHING: SunMoonLeftOut = {
    name: false,
    light: false,
    times: false,
    phases: 0,
    age: false,
    mains: 0,
    where: false,
    position: false,
    sides: false,
    sunTimes: false,
};

/**
 * The Darstellung of the settings; an unknown stored one reads as the Mond.
 *
 * @param input - The settings.
 * @param input.data - The widget's data.
 * @returns The Darstellung.
 */
export const viewOf = ({ data }: Pick<MoonInput, 'data'>): SunMoonView => sunMoonViewOf(data.darstellung);

/**
 * What the Mond leaves out in a stage and box.
 *
 * @param stage - The stage; `mini`: the tile.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns What is missing.
 */
export const moonLeftOut = (stage: SizeStage, box: MeasuredBox, input: SunMoonInput): SunMoonLeftOut => ({
    ...NOTHING,
    ...moonPlan(stage, box, input).leftOut,
});

/**
 * What the Mondzyklus leaves out in a stage and box.
 *
 * @param stage - The stage; `mini`: the tile of the Mond.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns What is missing.
 */
export function cycleLeftOut(stage: SizeStage, box: MeasuredBox, input: SunMoonInput): SunMoonLeftOut {
    if (stage === 'mini') {
        return { ...NOTHING, name: !moonPlan('mini', box, input).shown.name, age: true, mains: MAIN_PHASES };
    }
    return { ...NOTHING, ...cyclePlan(stage, box, input).leftOut };
}

/**
 * What the Kompass leaves out in a stage and box.
 *
 * @param stage - The stage; `mini`: the tile.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns What is missing.
 */
export const compassLeftOut = (stage: SizeStage, box: MeasuredBox, input: SunMoonInput): SunMoonLeftOut => ({
    ...NOTHING,
    ...compassPlan(stage, box, input).leftOut,
});

/** The settings with a Datumsmuster no longer than a short date, for the dates of the next and the main phases. */
export const withShortPattern = (input: SunMoonInput): SunMoonInput => withShortDate(input, ['phaseDate', 'mainDate']);
