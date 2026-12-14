/**
 * The colours of the Lichtphasen against the card in every theme — vis-2 dark without a Collection-Theme and every
 * Vorlage, Glas among them (the family's Kontrastprüfung, `widgets/families/datetime/shared/familyContrast.test`).
 *
 * @module widgets/families/datetime/DateTimeDayRingCollectionWidget/ringLightPhasesContrast.test
 * @remarks
 * The colours are fixed for every theme (ADR-0145 no. 4), so no single one holds 3:1 on every card: the day is light,
 * the night dark. What the band says reads all the same:
 * - its shape is the neutral track's, framed by the Haarlinie at both edges (`ringLightPhases.test`);
 * - on every card the day or the night stands out at 3:1, so day and night read in every theme;
 * - neighbouring phases look different (CIEDE2000 ≥ 5, perceptible at a glance);
 * - the Jetzt-Marke, the only graphic on the band, holds 3:1 on every phase.
 * No text lies on the band; the names stand in the Werttext beside their dot.
 */
import { describe, expect, it } from 'vitest';

import { Theme as HostTheme } from '@iobroker/gui-components';

import { LIGHT_PHASES } from './lightPhases';
import { NOW_MARK } from '@/widgets/families/datetime/shared/sky';
import { deltaE2000, labOf } from '@/testing/colorDifference';
import { THEMES, graphicGrounds } from '@/testing/contrastGrounds';
import { contrastOrThrow } from '@/testing/contrastOracle';
import { createChromeTheme } from '@/widgets/collection/ThemeConfigWizard/chromeTheme';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { LIGHT_PHASE_COLORS } from './ringLightPhases';

/** vis-2 dark without a Collection-Theme, then every theme of the family's oracle over vis-2 light. */
const ALL_THEMES = [
    ['vis-2 dark', resolveCollectionTheme(createChromeTheme('dark'), undefined, {})] as const,
    ...THEMES.map(([name, user]) => [name, resolveCollectionTheme(HostTheme('light'), undefined, user ?? {})] as const),
];

describe('the colours of the Lichtphasen', () => {
    it.each(ALL_THEMES)('let day or night stand out at 3:1 on every card, in %s', (_name, theme) => {
        const short = graphicGrounds(theme).flatMap(({ surface }) => {
            const ratio = Math.max(
                contrastOrThrow(LIGHT_PHASE_COLORS.day, surface),
                contrastOrThrow(LIGHT_PHASE_COLORS.night, surface),
            );
            return ratio < 3 ? [`${surface} ${ratio.toFixed(2)}`] : [];
        });

        expect(short).toEqual([]);
    });

    it('look different from their neighbours', () => {
        const alike = LIGHT_PHASES.slice(1).flatMap((phase, index) => {
            const before = LIGHT_PHASES[index];
            const difference = deltaE2000(labOf(LIGHT_PHASE_COLORS[before]), labOf(LIGHT_PHASE_COLORS[phase]));
            return difference < 5 ? [`${before}/${phase} ${difference.toFixed(1)}`] : [];
        });

        expect(alike).toEqual([]);
    });

    it('keep the Jetzt-Marke at 3:1 on every phase', () => {
        const short = LIGHT_PHASES.flatMap(phase => {
            const ratio = Math.max(
                contrastOrThrow(NOW_MARK.core, LIGHT_PHASE_COLORS[phase]),
                contrastOrThrow(NOW_MARK.edge, LIGHT_PHASE_COLORS[phase]),
            );
            return ratio < 3 ? [`${phase} ${ratio.toFixed(2)}`] : [];
        });

        expect(short).toEqual([]);
    });
});
