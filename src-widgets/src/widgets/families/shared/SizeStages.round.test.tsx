/**
 * The size stages under circle and ellipse: the content plans for the rectangle inside the round clip.
 *
 * @module widgets/families/shared/SizeStages.round.test
 * @remarks
 * A stand-in type of no family records the box its rule reads and the box its stage draws in. The
 * frame publishes the Content-Box with its Rundungseinzug as it is (test scene); the Inhaltsabstand
 * counts side by side with the Rundungseinzug, the larger per side.
 */
import { describe, expect, it } from 'vitest';

import { type FC } from 'react';

import { collectionScene, testScopedMount, withContentBox } from '@/testing/collectionScene';
import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import { roundInsetOf, type ContentBox } from '@/core/widget/useContentBox';
import SizeStages from './SizeStages';
import type { MeasuredBox } from './stageRule';

const mountBody = testScopedMount();

/** The theme's spacing unit in the test scene, px. */
const UNIT = 8;

/**
 * Mounts the stand-in on a published box with the Inhaltsabstand `inset` (spacing units).
 *
 * @returns The box the rule read, the box the stage drew in and the stage wrapper's padding.
 */
const mount = (
    box: ContentBox,
    inset: number,
    stage: 'voll' | 'mini' = 'voll',
): { ruled: MeasuredBox; drawn: MeasuredBox; padding: string } => {
    let ruled: MeasuredBox | undefined;
    let drawn: MeasuredBox | undefined;
    const StandIn: FC = () => {
        const { data: styleData } = useData('');
        return (
            <CollectionBase
                data={styleData}
                cornerIcon={false}
            >
                <SizeStages
                    rule={measured => {
                        ruled = measured;
                        return stage;
                    }}
                    data={{}}
                    ansicht="voll"
                    inset={inset}
                    renderStage={(_stage, content) => {
                        drawn = content;
                        return <span>12:30</span>;
                    }}
                    renderTile={content => {
                        drawn = content;
                        return <span>12:30</span>;
                    }}
                    name="Flur"
                    typeName="Uhr"
                    dialogSize={{ width: 420, height: 700 }}
                />
            </CollectionBase>
        );
    };
    const { container } = mountBody(
        StandIn,
        withContentBox(collectionScene('round-test', { noHeader: true, noFooter: true }, undefined), box),
    );
    const wrapper = container.querySelector<HTMLElement>(
        stage === 'mini' ? '[data-widget-family-tile]' : '[data-widget-family-inset]',
    )!;
    return { ruled: ruled!, drawn: drawn!, padding: getComputedStyle(wrapper).paddingTop };
};

/** The circle on a 200 px square: the rectangle inside it is 200/√2 ≈ 141.4 px a side. */
const CIRCLE: ContentBox = { width: 200, height: 200, roundInset: roundInsetOf(200, 200) };

describe('SizeStages under a round form', () => {
    it('reads and draws the rectangle inside the circle, kept as padding', () => {
        const { ruled, drawn, padding } = mount(CIRCLE, 0);

        expect(ruled.width).toBeCloseTo(200 * Math.SQRT1_2, 1);
        expect(ruled.height).toBeCloseTo(200 * Math.SQRT1_2, 1);
        expect(drawn).toEqual(ruled);
        expect(parseFloat(padding)).toBeCloseTo(29.3, 1);
    });

    it('reads the rectangle inside the ellipse, each axis by 1/√2', () => {
        const { ruled } = mount({ width: 400, height: 200, roundInset: roundInsetOf(400, 200) }, 0);

        expect(ruled.width).toBeCloseTo(400 * Math.SQRT1_2, 1);
        expect(ruled.height).toBeCloseTo(200 * Math.SQRT1_2, 1);
    });

    it('counts the Inhaltsabstand side by side with the Rundungseinzug, never added', () => {
        // 2 units = 16 px lie inside the Rundungseinzug of 29.3 px: the rectangle stays.
        expect(mount(CIRCLE, 2).ruled.width).toBeCloseTo(200 * Math.SQRT1_2, 1);
        // 5 units = 40 px reach beyond it: the Inhaltsabstand decides.
        expect(mount(CIRCLE, 5).ruled.width).toBeCloseTo(200 - 2 * 5 * UNIT, 1);
    });

    it('keeps the Rundungseinzug in the tile too', () => {
        const { drawn } = mount(CIRCLE, 2, 'mini');

        expect(drawn.width).toBeCloseTo(200 * Math.SQRT1_2, 1);
    });

    it('without a round form reads the whole box less the Inhaltsabstand', () => {
        expect(mount({ width: 200, height: 200 }, 2).ruled.width).toBe(200 - 2 * 2 * UNIT);
    });
});
