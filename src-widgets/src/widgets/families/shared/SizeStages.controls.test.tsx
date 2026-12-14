/**
 * A type one operates: its dialog exists only while the widget shows less than there is to see, and
 * a stage with controls opens it from an open button of its own (ADR-0122 Nachtrag 2026-12-07, the
 * types one operates).
 *
 * @module widgets/families/shared/SizeStages.controls.test
 * @remarks
 * A stand-in type of no family in the body scene. In a stage that carries controls the whole surface
 * never opens: the stage is handed the dialog, only while there is one, and draws its open button in
 * its top text line. Stages without controls open from the whole surface as before.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { act, type FC } from 'react';

import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    withContentBox,
} from '@/testing/collectionScene';
import { installDialogBoxObserver } from '@/testing/dialogBoxObserver';
import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import SizeStages, { type SizeStagesProps } from './SizeStages';
import type { DrawnStage, MeasuredBox, SizeStage } from './stageRule';

/** The box the ResizeObserver fake reports for the Mini-Dialog's content area. */
let dialogBox: MeasuredBox | undefined;

installDialogBoxObserver({ box: () => dialogBox });
installInertResizeObserver();

const mountBody = testScopedMount();

afterEach(() => {
    dialogBox = undefined;
});

/** The stand-in's boxes per stage; from 400 px on it shows everything. */
const BOXES: Record<SizeStage, MeasuredBox> = {
    voll: { width: 300, height: 200 },
    einfach: { width: 200, height: 200 },
    mini: { width: 100, height: 60 },
};
const ALL = 400;

type Deviation = Partial<SizeStagesProps<object>>;

/**
 * A stand-in type one operates: its top line names the stage and, where it is handed a dialog, carries
 * an open button; below it a step it writes by.
 */
const standIn = (deviation: Deviation): FC =>
    function StandInBody() {
        const { data } = useData('');
        return (
            <CollectionBase
                data={data}
                cornerIcon={false}
            >
                <SizeStages
                    rule={({ width }) => (width >= 300 ? 'voll' : width >= 150 ? 'einfach' : 'mini')}
                    data={{}}
                    ansicht="voll"
                    inset={0}
                    renderStage={(stage, _box, dialog) => (
                        <div data-stand-in={stage}>
                            <span>
                                Stand-in
                                {dialog && !dialog.bySurface ? (
                                    <button
                                        type="button"
                                        data-stand-in="open"
                                        aria-label="Open the stand-in"
                                        onClick={event => dialog.onOpen(event.currentTarget)}
                                    />
                                ) : null}
                            </span>
                            {stage === 'voll' ? (
                                <button
                                    type="button"
                                    data-stand-in="step"
                                    aria-label="Später"
                                />
                            ) : null}
                        </div>
                    )}
                    renderTile={() => <span>06:30</span>}
                    name={undefined}
                    typeName="Stand-in"
                    dialogSize={{ width: 420, height: 700 }}
                    {...deviation}
                />
            </CollectionBase>
        );
    };

const scene = (box: MeasuredBox): ReturnType<typeof withContentBox> =>
    withContentBox(collectionScene('surface-test', { noHeader: true, noFooter: true }, undefined), box);

const dialog = (): HTMLElement | null => document.body.querySelector<HTMLElement>('[role="dialog"]');
const openButton = (container: HTMLElement): HTMLElement | null =>
    container.querySelector<HTMLElement>('[data-stand-in="open"]');
/** The button over the whole surface: any button that is not the stand-in's own. */
const surfaceButton = (container: HTMLElement): HTMLElement | null =>
    container.querySelector<HTMLElement>('button:not([data-stand-in])');

/** The stand-in opens its dialog while it shows less than there is to see; controls stand in Voll. */
const operated = (controls: readonly DrawnStage[]): Deviation => ({
    tap: { opens: (_stage, { width }) => width < ALL, label: 'Open the stand-in', controls },
});

describe('SizeStages: a stage with controls opens its dialog from an open button of its own', () => {
    it('Voll: the stage is handed the dialog, the whole surface does not open', () => {
        const { container } = mountBody(standIn(operated(['voll'])), scene(BOXES.voll));

        expect(openButton(container)).not.toBeNull();
        expect(surfaceButton(container)).toBeNull();
        expect(container.querySelectorAll('[aria-haspopup]')).toHaveLength(0);
    });

    it.each([
        ['einfach', BOXES.einfach],
        ['mini', BOXES.mini],
    ] as const)('%s, a stage without controls: the whole surface opens, no open button', (_stage, box) => {
        const { container } = mountBody(standIn(operated(['voll'])), scene(box));

        expect(openButton(container)).toBeNull();
        expect(surfaceButton(container)?.getAttribute('aria-label')).toBe('Open the stand-in');
    });

    it('Einfach carries an open button where the type names it a stage with controls', () => {
        const { container } = mountBody(standIn(operated(['voll', 'einfach'])), scene(BOXES.einfach));

        expect(openButton(container)).not.toBeNull();
        expect(surfaceButton(container)).toBeNull();
    });

    it('has no open button and no tap surface while the widget shows everything', () => {
        const { container } = mountBody(standIn(operated(['voll'])), scene({ width: ALL, height: 200 }));

        expect(openButton(container)).toBeNull();
        expect(surfaceButton(container)).toBeNull();
        // Its controls stay.
        expect(container.querySelector('[data-stand-in="step"]')).not.toBeNull();
    });

    it('opens the dialog from the open button, offers none inside, and returns the focus on closing', () => {
        dialogBox = { width: 388, height: 684 };
        const { container } = mountBody(standIn(operated(['voll'])), scene(BOXES.voll));
        const open = openButton(container)!;

        act(() => open.click());
        expect(dialog()?.querySelector('[data-stand-in="voll"]')).not.toBeNull();
        expect(openButton(dialog()!)).toBeNull();

        act(() => dialog()!.querySelector<HTMLElement>('button:not([data-stand-in])')!.click());
        expect(document.activeElement).toBe(open);
    });

    it('keeps the dialog open over a stage change; the focus goes to the whole surface the new stage opens from', () => {
        dialogBox = { width: 388, height: 684 };
        const handle = mountBody(standIn(operated(['voll'])), scene(BOXES.voll));
        act(() => openButton(handle.container)!.click());

        handle.rerender(scene(BOXES.einfach));
        expect(dialog()?.querySelector('[data-stand-in="voll"]')).not.toBeNull();

        act(() => dialog()!.querySelector<HTMLElement>('button:not([data-stand-in])')!.click());
        expect(document.activeElement).toBe(surfaceButton(handle.container));
    });
});
