/**
 * The Mini tile of the size-stage module takes its whole content from the type (ADR-0122 Nachtrag
 * 2026-12-04, shared parts).
 *
 * @module widgets/families/shared/SizeStages.tile.test
 * @remarks
 * A stand-in type of no family fills the tile: the module adds the tap surface with its accessible
 * name, the keyboard, the dialog and the focus — no head row, no name, no sign of its own.
 */
import { describe, expect, it } from 'vitest';

import { act, type FC } from 'react';

import {
    collectionScene,
    installInertResizeObserver,
    testScopedMount,
    withContentBox,
} from '@/testing/collectionScene';
import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import SizeStages from './SizeStages';
import type { MeasuredBox } from './stageRule';

installInertResizeObserver();

const mountBody = testScopedMount();

/** A stand-in type that is always Mini and records the box its tile gets. */
const standIn = (boxes: MeasuredBox[], statusText?: string): FC =>
    function StandInBody() {
        const { data } = useData('');
        return (
            <CollectionBase
                data={data}
                cornerIcon={false}
            >
                <SizeStages
                    rule={() => 'mini'}
                    data={{}}
                    ansicht="voll"
                    inset={2}
                    renderStage={() => null}
                    renderTile={box => {
                        boxes.push(box);
                        return <span data-stand-in="tile">12:30</span>;
                    }}
                    name="Flur"
                    typeName="Uhr"
                    {...(statusText ? { statusText } : {})}
                    dialogSize={{ width: 420, height: 700 }}
                />
            </CollectionBase>
        );
    };

/** The stand-in's tile in a 120 × 60 px Content-Box. */
const mountTile = (statusText?: string): { tile: HTMLElement; button: HTMLElement; box: MeasuredBox | undefined } => {
    const boxes: MeasuredBox[] = [];
    const { container } = mountBody(
        standIn(boxes, statusText),
        withContentBox(collectionScene('tile-test', { noHeader: true, noFooter: true }, undefined), {
            width: 120,
            height: 60,
        }),
    );
    return {
        tile: container.querySelector<HTMLElement>('[data-widget-family-tile]')!,
        button: container.querySelector<HTMLElement>('[data-widget-family-tile] button')!,
        box: boxes.at(-1),
    };
};

describe('SizeStages: the tile is filled by the type', () => {
    it('shows what the type draws and nothing else but the tap surface', () => {
        const { tile, button } = mountTile();

        expect(tile.textContent).toBe('12:30');
        expect([...tile.children].map(child => child.getAttribute('data-stand-in'))).toEqual(['tile', null]);
        expect(tile.lastElementChild).toBe(button);
    });

    it('hands the type the whole box inside half the Inhaltsabstand', () => {
        // 2 units of 8 px, half of them a side: 120 − 16, 60 − 16.
        expect(mountTile().box).toEqual({ width: 104, height: 44 });
    });

    it('names the tap surface by the name and, where the type gives one, its status in words', () => {
        expect(mountTile().button.getAttribute('aria-label')).toBe('Flur');
        expect(mountTile('Gestört').button.getAttribute('aria-label')).toBe('Flur, Gestört');
    });

    it('opens the Mini-Dialog on a tap and returns the focus to the tile', () => {
        const { button } = mountTile();

        act(() => button.click());
        expect(document.body.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Flur');

        act(() => document.body.querySelector<HTMLElement>('[role="dialog"] button')!.click());
        expect(document.activeElement).toBe(button);
    });
});
