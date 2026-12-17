/**
 * The walls and the roofs of the three Bauformen with the snow on them, without what a room or the front door shows.
 *
 * @module widgets/families/house/shared/drawing/Building
 */
import { memo, type ReactElement } from 'react';

import type { Building as BuildingForm } from '../deviceList';
import BesideDoor from './BesideDoor';
import { ink } from './dayPhase';
import LyingSnow, { snowOnGable } from './LyingSnow';
import { path } from './pathText';
import { BUILDING_PLANS, type Rect } from './places';

/** What lies in the shadow of a wall or a roof. */
const shade = (opacity: number): string => `rgba(0, 0, 0, ${opacity})`;

/** The joints between boards, from their upper ends to one lower end. */
function Boards({ from, to, step, top, bottom }: BoardsProps): ReactElement {
    const joints: string[] = [];
    for (let x = from + step; x < to; x += step) {
        joints.push(path`M${x} ${top(x)}V${bottom}`);
    }
    return (
        <path
            d={joints.join('')}
            stroke={shade(0.16)}
            strokeWidth={2}
        />
    );
}

/** Props of {@link Boards}. */
interface BoardsProps {
    from: number;
    to: number;
    step: number;
    top: (x: number) => number;
    bottom: number;
}

/** A flat piece of the building. */
const face = (d: string, fill: string): ReactElement => (
    <path
        d={d}
        fill={fill}
    />
);

/** The garage around its gate. */
const garage = ({ x, width, height }: Rect): ReactElement => (
    <>
        {face(path`M${x} 0v${-height}h${width}V0z`, ink('wallGarage'))}
        {face(path`M${x} 0v${-height}h${width}v9H${x + 9}V0z`, shade(0.18))}
        {face(path`M${x - 4} ${-height}h${width + 12}v-9H${x - 4}z`, ink('roof'))}
        <LyingSnow
            d={path`M${x - 4} ${-height - 7}q2-15 18-14 ${width * 0.4}-5 ${width * 0.7} 0 22-1 ${width * 0.3 - 6} 14v3q-9 6-14 0${-width * 0.2} 5${-width * 0.4} 0${-width * 0.2} 6${-width * 0.5} 0z`}
        />
    </>
);

/** Half the width of the gable, its ridge and its eaves. */
const GABLE = { middle: -30, half: 200, ridge: -414, eaves: -278 } as const;

const SNOW_ON_HOUSE = snowOnGable(-30, -430, 243, 167);

const House = (): ReactElement => (
    <>
        {face('M78-320v-100h30v118z', ink('brick'))}
        {face('M78-420h11v104l-11-4z', shade(0.2))}
        <LyingSnow d="M74-418q-2-13 10-14 10-4 20 0 10 2 8 14z" />
        {face('M-230 0v-276L-30-412 170-276V0z', ink('wall'))}
        {face('M-230-40h400V0h-400z', ink('base'))}
        {face('M-230-276v-2L-30-414 170-278v2z', ink('wood'))}
        <Boards
            from={-230}
            to={170}
            step={19}
            top={x => GABLE.ridge + ((GABLE.eaves - GABLE.ridge) * Math.abs(x - GABLE.middle)) / GABLE.half}
            bottom={-268}
        />
        {face('M-230 0v-276l34-23V0z', shade(0.13))}
        {face('M-230-266h400v13h-400z', shade(0.2))}
        {face('M-264-250L-30-409 204-250l9-13L-30-430-273-263z', ink('roof'))}
        <LyingSnow d={SNOW_ON_HOUSE} />
    </>
);

const Bungalow = (): ReactElement => (
    <>
        {face('M26-150v-74h30v74z', ink('brick'))}
        <LyingSnow d="M22-222q0-13 12-14 8-3 16 0 10 2 9 14z" />
        {face('M-306 0v-142h498V0z', ink('wall'))}
        {face('M-306 0v-142h122V0z', ink('wood'))}
        <Boards
            from={-306}
            to={-184}
            step={17}
            top={() => -142}
            bottom={0}
        />
        {face('M-306-12h498V0h-498z', ink('base'))}
        {face('M-306-142h498v12h-498z', shade(0.22))}
        {face('M-334-138l74-60h404l74 60z', ink('roof'))}
        <LyingSnow d="M-340-140q-4-9 8-16l62-50q8-7 20-7h386q12 0 20 7l62 50q12 8 8 16-10 8-22 0-40 8-76 0-46 9-90 0-50 8-98 0-46 9-96 0-42 8-84 0-38 7-78 0-12 8-22 0z" />
    </>
);

/** The windows of the neighbours, floor by floor: where they stand, how wide, and behind which a curtain is drawn. */
const NEIGHBOURS = {
    floors: [-360, -270, -90],
    windows: [
        [-226, 68],
        [-128, 42],
        [-56, 70],
        [44, 60],
        [136, 92],
    ],
    curtains: [[1, 4], [2], [0]],
} as const;

/** The second window of the ground floor gives way to the entrance. */
const isEntrance = (floor: number, index: number): boolean => floor === 2 && index === 2;

const Flats = (): ReactElement => (
    <>
        {face('M-254 0v-392h508V0z', ink('wood'))}
        {face('M-254 0v-392h36V0z', shade(0.14))}
        {face('M-262-208h524v86h-524z', ink('wall'))}
        {face('M-262-122h524v7h-524z', shade(0.25))}
        {face('M-254-26h508V0h-508z', ink('base'))}
        {face('M-264-392h528v-12h-528z', ink('roof'))}
        <LyingSnow d="M-268-402q0-16 18-16 60-6 120 0 70-5 140 0 70-6 130 0 60-4 112 0 16 0 16 16-8 8-18 0-50 8-100 0-60 8-120 0-60 8-130 0-70 8-150 0-8 8-18 0z" />
        {NEIGHBOURS.floors.flatMap((y, floor) =>
            NEIGHBOURS.windows.map(([x, width], index) =>
                isEntrance(floor, index) ? null : (
                    <g key={`${floor}-${index}`}>
                        {face(path`M${x - 4} ${y - 4}h${width + 8}v60h${-width - 8}z`, ink('frame'))}
                        {face(
                            path`M${x} ${y}h${width}v52h${-width}z`,
                            ink(
                                (NEIGHBOURS.curtains[floor] as readonly number[]).includes(index)
                                    ? 'neighbour'
                                    : 'glass',
                            ),
                        )}
                        <path
                            d={path`M${x + width / 2} ${y}v52`}
                            stroke={ink('frame')}
                            strokeWidth={4}
                        />
                    </g>
                ),
            ),
        )}
    </>
);

const FORMS: Readonly<Record<BuildingForm, () => ReactElement>> = { house: House, bungalow: Bungalow, flat: Flats };

/** Props of {@link Building}. */
export interface BuildingProps {
    readonly form: BuildingForm;
    /** The garage beside it. */
    readonly beside?: Rect;
}

/**
 * The building, behind its windows.
 *
 * @param props - Component props, see {@link BuildingProps}.
 * @param props.form - The Bauform.
 * @param props.beside - The garage beside it.
 * @returns The walls and roofs.
 */
export const Building = memo(function Building({ form, beside }: BuildingProps): ReactElement {
    const Form = FORMS[form];
    return (
        <>
            {beside ? garage(beside) : null}
            <Form />
        </>
    );
});

/**
 * The railing of the balcony with its floor, where they are at the flat.
 *
 * @returns The railing.
 */
export const BalconyRailing = (): ReactElement => (
    <>
        {face('M126-146h118v4H126zM126-118h118v5H126z', ink('frame'))}
        <path
            d={`M130-142v24${'m11-24v24'.repeat(10)}`}
            stroke={ink('frame')}
            strokeWidth={2.5}
        />
        <LyingSnow d="M124-146q4-6 14-5 46-4 92 0 12 0 14 5z" />
    </>
);

/**
 * What stands before the windows: the balcony of the flat, and what the season puts beside the front door.
 *
 * @param props - Component props.
 * @param props.form - The Bauform.
 * @returns What is there.
 */
export const BeforeWindows = memo(function BeforeWindows({ form }: { form: BuildingForm }): ReactElement {
    return (
        <>
            {form === 'flat' ? <BalconyRailing /> : null}
            <BesideDoor
                {...BUILDING_PLANS[form].besideDoor}
                size={0.95}
            />
        </>
    );
});
