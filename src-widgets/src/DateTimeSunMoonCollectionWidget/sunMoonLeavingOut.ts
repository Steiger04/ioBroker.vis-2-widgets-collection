/**
 * What Sonne & Mond hands the family to say why it leaves something out and whether its Mini-Dialog exists
 * (`lib/datetime/leftOutReasons`): the Zählliste of its Darstellung and its stage rule.
 *
 * @module DateTimeSunMoonCollectionWidget/sunMoonLeavingOut
 * @remarks
 * No box changes the Darstellung (ADR-0145 no. 1). A Darstellung that is not there yet shows a sign and leaves
 * nothing out. A Datumsmuster longer than a short date may cost the next phases, whose dates it writes.
 */
import { withShortDate, type LeavingOut } from '../lib/datetime/leftOutReasons';
import { MOON_PARTS, moonPlan, moonStage, type MoonInput, type MoonLeftOut } from './moonPlan';

/** Nothing left out. */
const NOTHING: MoonLeftOut = { name: false, light: false, times: false, phases: 0 };

/** Whether the settings show the Darstellung Mond; an unknown stored one reads as it. */
export const showsMoon = (input: Pick<MoonInput, 'data'>): boolean =>
    !['mondzyklus', 'kompass'].includes(input.data.darstellung);

/** What Sonne & Mond leaves out in a stage and box, in the Darstellung of its settings. */
export const SUN_MOON_LEFT_OUT: LeavingOut<MoonInput, MoonLeftOut> = {
    stage: (box, input) => (showsMoon(input) ? moonStage(box, input) : 'voll'),
    leftOut: (stage, box, input) => (showsMoon(input) ? moonPlan(stage, box, input).leftOut : NOTHING),
    parts: MOON_PARTS,
    withShortPattern: input => withShortDate(input, ['phaseDate']),
};
