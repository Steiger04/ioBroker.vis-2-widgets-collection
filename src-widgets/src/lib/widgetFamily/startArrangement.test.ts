/**
 * The Start-Anordnung's sizes where a type's rule is broken: the widget still loads.
 *
 * @module lib/widgetFamily/startArrangement.test
 * @remarks
 * The Start-Anordnung runs when a type's stage module loads; a broken rule must not fail the widget's
 * import in the host — the roster test (`startArrangementRoster.test`) catches the break instead.
 */
import { describe, expect, it } from 'vitest';

import { startArrangementOf, type StartArrangementRule } from './startArrangement';

/** A least box of the type's plan, in px. */
const LEAST = { width: 300, height: 200 };

/** A rule whose Start-Anordnung shows in every box. */
const holding: StartArrangementRule = { least: LEAST, stage: () => 'voll', shows: () => true };

/** A rule whose Start-Anordnung shows in no box: the type's rule is broken. */
const broken: StartArrangementRule = { least: LEAST, stage: () => 'einfach', shows: () => false };

describe('startArrangementOf with a broken rule', () => {
    it('does not throw', () => {
        expect(() => startArrangementOf(broken)).not.toThrow();
    });

    it('starts at the size its least box gives, as a holding rule would', () => {
        const start = startArrangementOf(broken);
        const held = startArrangementOf(holding);

        expect(start.least).toEqual(held.least);
        expect(start.size).toEqual(held.size);
        expect(start.dialogSize).toEqual(held.dialogSize);
    });
});
