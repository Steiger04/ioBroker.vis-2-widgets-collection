/**
 * The start-size rule of every heating type (ADR-0122 Nachtrag 2026-11-30, K2): a freshly placed
 * widget shows its Start-Anordnung at its start size, under the largest Eckeneinzug as well, and its
 * Mini-Dialog shows Voll.
 *
 * @module lib/heating/startArrangementRoster.test
 * @remarks
 * Roster over the registry's heating set: a new type is checked without an entry here. Observed at
 * the class's interface — the start size the host inserts with (`visDefaultStyle`) and the
 * Start-Anordnung the class names (`startArrangement`: its rule and its Mini-Dialog size) —, in the
 * standard frame (`ruleBoxOf`), with no pixel values. In the dom project: the classes pull the panel
 * components and `Generic` needs the host stub.
 */
import { describe, expect, it } from 'vitest';

import type { RxWidgetInfo } from '@iobroker/types-vis-2';

import { heatingWidgets } from '../../widgetsRegistry';
import { LARGEST_CORNER_INSET, ruleBoxOf } from './standardFrame';
import { miniDialogAreaOf, type StartArrangement } from './startArrangement';

import type { MeasuredBox } from './stageRule';

/** What the roster reads from a widget class. */
interface HeatingClass {
    getWidgetInfo(): RxWidgetInfo;
    startArrangement?: StartArrangement;
}

/** The spacing unit the start size counts in, in px. */
const SPACING = 8;

const load = async (name: string): Promise<HeatingClass> =>
    ((await import(`../../${name}/${name}.tsx`)) as { default: HeatingClass }).default;

/** The outer size the host inserts the widget with: its `visDefaultStyle` in px. */
const insertedSizeOf = (widgetClass: HeatingClass): MeasuredBox => {
    const style = widgetClass.getWidgetInfo().visDefaultStyle as { width?: string; height?: string } | undefined;
    return { width: Number.parseFloat(style?.width ?? ''), height: Number.parseFloat(style?.height ?? '') };
};

/** The class's Start-Anordnung; fails the test where the class names none. */
const startOf = (widgetClass: HeatingClass): StartArrangement => {
    expect(widgetClass.startArrangement).toBeDefined();
    return widgetClass.startArrangement!;
};

describe.each(heatingWidgets)('%s: the start-size rule', name => {
    it('is inserted at the start size its Start-Anordnung gives', async () => {
        const widgetClass = await load(name);

        expect(insertedSizeOf(widgetClass)).toEqual(startOf(widgetClass).size);
    });

    it('shows its Start-Anordnung at its least box', async () => {
        const start = startOf(await load(name));

        expect(start.shows(start.least)).toBe(true);
    });

    it('shows its Start-Anordnung at its start size in the standard frame, without Theme-Ecken', async () => {
        const widgetClass = await load(name);

        expect(startOf(widgetClass).shows(ruleBoxOf(insertedSizeOf(widgetClass)))).toBe(true);
    });

    it('shows its Start-Anordnung at its start size under the largest Eckeneinzug', async () => {
        const widgetClass = await load(name);

        expect(startOf(widgetClass).shows(ruleBoxOf(insertedSizeOf(widgetClass), LARGEST_CORNER_INSET))).toBe(true);
    });

    it('is the least such size: a spacing unit narrower or lower loses it under the largest Eckeneinzug', async () => {
        const widgetClass = await load(name);
        const start = startOf(widgetClass);
        const { width, height } = insertedSizeOf(widgetClass);

        expect(start.shows(ruleBoxOf({ width: width - SPACING, height }, LARGEST_CORNER_INSET))).toBe(false);
        expect(start.shows(ruleBoxOf({ width, height: height - SPACING }, LARGEST_CORNER_INSET))).toBe(false);
    });

    it('opens its Mini-Dialog at the start size less the standard Inhaltsabstand', async () => {
        const widgetClass = await load(name);
        const { width, height } = insertedSizeOf(widgetClass);

        // The standard Inhaltsabstand: 1.5 spacing units on each side.
        expect(startOf(widgetClass).dialogSize).toEqual({ width: width - 3 * SPACING, height: height - 3 * SPACING });
    });

    it('shows Voll in its Mini-Dialog', async () => {
        const start = startOf(await load(name));

        expect(start.stage(miniDialogAreaOf(start.dialogSize))).toBe('voll');
    });
});
