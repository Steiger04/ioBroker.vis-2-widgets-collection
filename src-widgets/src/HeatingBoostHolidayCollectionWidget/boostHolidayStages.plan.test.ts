/**
 * The plan of Boost und Urlaub (ADR-0122 Nachträge „Maßstab und Anordnungswahl“ and 2026-11-29): the
 * one size source of the type.
 *
 * @module HeatingBoostHolidayCollectionWidget/boostHolidayStages.plan.test
 */
import { describe, expect, it } from 'vitest';

import { boostHolidaySizes } from './boostHolidayStages';

describe('boostHolidaySizes: the Urlaub temperature’s Stepper-Leiste', () => {
    it('keeps its keys at the Stepper-Leiste’s 44 px hit area (ADR-0124 Nachtrag 2026-11-29)', () => {
        expect(boostHolidaySizes().holiday.stepper).toBe(44);
    });
});
