/**
 * The Darstellungen of Sonne & Mond, each with its stage rule, what it leaves out, the height it needs in the
 * Mini-Dialog and the view that draws it; and what the widget hands the family to say why it leaves something out and
 * whether its Mini-Dialog exists (`widgets/families/datetime/shared/leftOutReasons`).
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/sunMoonViews
 * @remarks
 * No box changes the Darstellung (ADR-0145 no. 1): the settings choose it, the stage only what it shows. The tile of
 * the Mondzyklus is that of the Mond: the Mondzeichen with the phase name.
 */
import type { ReactElement } from 'react';

import type { LeavingOut } from '@/widgets/families/datetime/shared/leftOutReasons';
import type { SunMoonView } from './sunMoonFields';
import type { MeasuredBox, SizeRule, SizeStage } from '@/widgets/families/shared/stageRule';
import { compassDialogHeight, compassStage } from './compassPlan';
import CompassView from './CompassView';
import { cycleDialogHeight, cycleStage } from './cyclePlan';
import CycleView from './CycleView';
import { moonDialogHeight, moonStage } from './moonPlan';
import MoonView from './MoonView';
import {
    SUN_MOON_PARTS,
    compassLeftOut,
    cycleLeftOut,
    moonLeftOut,
    viewOf,
    withShortPattern,
    type SunMoonInput,
    type SunMoonLeftOut,
} from './sunMoonLeavingOut';

/** Props of the view of a Darstellung. */
export interface SunMoonViewProps {
    /** The stage it is drawn in; `mini`: the tile. */
    readonly stage: SizeStage;
    readonly box: MeasuredBox;
    readonly input: SunMoonInput;
}

/** A Darstellung of Sonne & Mond. */
interface SunMoonMode {
    readonly stage: SizeRule<SunMoonInput>;
    readonly leftOut: (stage: SizeStage, box: MeasuredBox, input: SunMoonInput) => SunMoonLeftOut;
    readonly dialogHeight: (area: MeasuredBox, input: SunMoonInput) => number;
    readonly View: (props: SunMoonViewProps) => ReactElement;
}

/**
 * The Mondzyklus in its stage and box; its tile is the Mond's.
 *
 * @param props - See {@link SunMoonViewProps}.
 * @returns The view.
 */
function CycleOrTile(props: SunMoonViewProps): ReactElement {
    const { stage, box, input } = props;
    return stage === 'mini' ? (
        <MoonView
            stage={stage}
            box={box}
            input={input}
        />
    ) : (
        <CycleView
            stage={stage}
            box={box}
            input={input}
        />
    );
}

/** Each Darstellung. */
const MODES: Readonly<Record<SunMoonView, SunMoonMode>> = {
    mond: { stage: moonStage, leftOut: moonLeftOut, dialogHeight: moonDialogHeight, View: MoonView },
    mondzyklus: { stage: cycleStage, leftOut: cycleLeftOut, dialogHeight: cycleDialogHeight, View: CycleOrTile },
    kompass: { stage: compassStage, leftOut: compassLeftOut, dialogHeight: compassDialogHeight, View: CompassView },
};

/**
 * The Darstellung of the settings.
 *
 * @param input - The settings.
 * @returns Its stage rule, what it leaves out, its height in the Mini-Dialog and its view.
 */
export const modeOf = (input: SunMoonInput): SunMoonMode => MODES[viewOf(input)];

/** What Sonne & Mond leaves out in a stage and box, in the Darstellung of its settings. */
export const SUN_MOON_LEFT_OUT: LeavingOut<SunMoonInput, SunMoonLeftOut> = {
    stage: (box, input) => modeOf(input).stage(box, input),
    leftOut: (stage, box, input) => modeOf(input).leftOut(stage, box, input),
    parts: SUN_MOON_PARTS,
    withShortPattern,
};
