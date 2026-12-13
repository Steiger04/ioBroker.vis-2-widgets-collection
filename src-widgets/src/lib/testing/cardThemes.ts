/**
 * The resolved themes a colour must hold its contrast in (`lib/testing/contrastGrounds` has their cards).
 *
 * @module lib/testing/cardThemes
 */
import type { Theme } from '@mui/material/styles';

import { createChromeTheme } from '../theme/chromeTheme';
import { THEME_PRESETS } from '../theme/presets';
import { resolveCollectionTheme } from '../theme/resolveCollectionTheme';
import type { UserTheme } from '../theme/themeTypes';

/** vis-2 without a theme and every Vorlage, the glass ones also as clear as glass may be. */
const USER_THEMES: [string, UserTheme][] = [
    ['no theme', {}],
    ...THEME_PRESETS.flatMap(({ id, theme }): [string, UserTheme][] => {
        const { surfaceMaterial } = theme;
        return surfaceMaterial?.kind === 'glass'
            ? [
                  [id, theme],
                  [`${id} at 30 %`, { ...theme, surfaceMaterial: { ...surfaceMaterial, opacity: 0.3 } }],
              ]
            : [[id, theme]];
    }),
];

/** Each of them as it is resolved, on a dark and on a light host. */
export const CARD_THEMES = USER_THEMES.flatMap(([id, user]) =>
    (['dark', 'light'] as const).map((mode): [string, Theme] => [
        `${id} (${mode})`,
        resolveCollectionTheme(createChromeTheme(mode), undefined, user),
    ]),
);
