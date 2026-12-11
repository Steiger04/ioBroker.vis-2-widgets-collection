/**
 * What Sonne & Mond hands the family to say why it leaves something out and whether its Mini-Dialog exists
 * (`lib/datetime/leftOutReasons`): the Zählliste of its Darstellung and its stage rule.
 *
 * @module DateTimeSunMoonCollectionWidget/sunMoonLeavingOut
 * @remarks
 * No box changes the Darstellung (ADR-0145 no. 1). One Zählliste for all of them: each Darstellung leaves out only
 * its own parts, the phase name they share. A Darstellung that is not there yet shows a sign and leaves nothing out.
 * A Datumsmuster longer than a short date may cost the next phases of the Mond and the main phases of the Mondzyklus,
 * whose dates it writes. The Mondzyklus has the tile of the Mond: there it leaves out its age and its main phases.
 */
import { withShortDate, type LeavingOut } from '../lib/datetime/leftOutReasons';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { MAIN_PHASES } from './cycleFacts';
import { cyclePlan, cycleStage, type CycleInput, type CycleLeftOut } from './cyclePlan';
import { MOON_PARTS, moonPlan, moonStage, type MoonInput, type MoonLeftOut } from './moonPlan';

/** What every Darstellung reads: the settings and the widths of all their texts. */
export type SunMoonInput = MoonInput & CycleInput;

/** What is left out, of whichever Darstellung. */
export type SunMoonLeftOut = MoonLeftOut & CycleLeftOut;

/** The parts of what is left out: each counts for the Mini-Dialog. */
export const SUN_MOON_PARTS = { ...MOON_PARTS, age: 'content', mains: 'content' } as const;

/** Nothing left out. */
const NOTHING: SunMoonLeftOut = { name: false, light: false, times: false, phases: 0, age: false, mains: 0 };

/** The Darstellungen of Sonne & Mond. */
export type SunMoonView = 'mond' | 'mondzyklus' | 'kompass';

/**
 * The Darstellung of the settings; an unknown stored one reads as the Mond.
 *
 * @param input - The settings.
 * @param input.data - The widget's data.
 * @returns The Darstellung.
 */
export const viewOf = ({ data }: Pick<MoonInput, 'data'>): SunMoonView =>
    data.darstellung === 'mondzyklus' || data.darstellung === 'kompass' ? data.darstellung : 'mond';

/**
 * What the Mondzyklus leaves out in a stage and box.
 *
 * @param stage - The stage; `mini`: the tile of the Mond.
 * @param box - The box.
 * @param input - The settings and the widths of the texts.
 * @returns What is missing.
 */
function cycleLeftOut(stage: SizeStage, box: MeasuredBox, input: SunMoonInput): SunMoonLeftOut {
    if (stage === 'mini') {
        return { ...NOTHING, name: !moonPlan('mini', box, input).shown.name, age: true, mains: MAIN_PHASES };
    }
    return { ...NOTHING, ...cyclePlan(stage, box, input).leftOut };
}

/** What Sonne & Mond leaves out in a stage and box, in the Darstellung of its settings. */
export const SUN_MOON_LEFT_OUT: LeavingOut<SunMoonInput, SunMoonLeftOut> = {
    stage: (box, input) => {
        const view = viewOf(input);
        return view === 'mond' ? moonStage(box, input) : view === 'mondzyklus' ? cycleStage(box, input) : 'voll';
    },
    leftOut: (stage, box, input) => {
        const view = viewOf(input);
        if (view === 'mond') {
            return { ...NOTHING, ...moonPlan(stage, box, input).leftOut };
        }
        return view === 'mondzyklus' ? cycleLeftOut(stage, box, input) : NOTHING;
    },
    parts: SUN_MOON_PARTS,
    withShortPattern: input => withShortDate(input, ['phaseDate', 'mainDate']),
};
