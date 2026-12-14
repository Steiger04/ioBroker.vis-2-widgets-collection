/**
 * Studio colour-field registry — consistency with the theme schema and the error routing.
 *
 * @module widgets/collection/ThemeConfigWizard/studioColorFields.test
 * @remarks
 * The registry is the one place that declares the studio's 11 colour fields (spec A4). These
 * tests pin it against the validation schema (every registered path is a colour node; every
 * schema colour path is registered or explicitly left out) and pin where a validation issue
 * lands: the field it belongs to and the section that renders that field.
 */
import { describe, expect, it } from 'vitest';

import en from '@/i18n/en.json';
import de from '@/i18n/de.json';
import { createChromeTheme } from './chromeTheme';
import { resolveCollectionTheme } from '@/core/theme/resolveCollectionTheme';
import { THEME_OPTIONS_SCHEMA, type SchemaNode } from '@/core/theme/themeSchema';
import type { UserTheme } from '@/core/theme/themeTypes';
import {
    STUDIO_COLOR_FIELDS,
    colorFieldForIssuePath,
    colorSectionForPath,
    derivationMarkerKey,
    type StudioColorField,
} from './studioColorFields';

/** Every colour leaf path of a schema tree; record keys appear as `*`. */
function schemaColorPaths(node: SchemaNode, path: string, out: Set<string>): Set<string> {
    const child = (key: string): string => (path ? `${path}.${key}` : key);
    switch (node.kind) {
        case 'color':
            out.add(path);
            break;
        case 'object':
            for (const [key, value] of Object.entries(node.properties)) {
                schemaColorPaths(value, child(key), out);
            }
            break;
        case 'union':
            for (const option of node.options) {
                schemaColorPaths(option, path, out);
            }
            break;
        case 'record':
            schemaColorPaths(node.values, child('*'), out);
            break;
        case 'array':
            schemaColorPaths(node.items, child('*'), out);
            break;
        default:
            break;
    }
    return out;
}

const AUGMENTED_SLOTS = ['primary', 'secondary', 'error', 'warning', 'info', 'success'];

/**
 * Schema colour paths the studio deliberately offers no field for: MUI computes the slot
 * variants and shade scales from `main`, and the remaining colours are MUI internals.
 */
const EXCLUDED_COLOR_PATHS: ReadonlySet<string> = new Set([
    ...AUGMENTED_SLOTS.flatMap(slot => [
        `palette.${slot}.light`,
        `palette.${slot}.dark`,
        `palette.${slot}.contrastText`,
        `palette.${slot}.*`,
    ]),
    'palette.text.disabled',
    'palette.common.black',
    'palette.common.white',
    'palette.grey.*',
    'palette.action.active',
    'palette.action.hover',
    'palette.action.selected',
    'palette.action.disabled',
    'palette.action.disabledBackground',
    'palette.action.focus',
]);

describe('studio colour fields ⇔ theme schema', () => {
    const schemaPaths = schemaColorPaths(THEME_OPTIONS_SCHEMA, '', new Set());

    it('declares the 11 colour fields once each', () => {
        const paths = STUDIO_COLOR_FIELDS.map(field => field.path);
        expect(paths).toHaveLength(11);
        expect(new Set(paths).size).toBe(11);
    });

    it.each(STUDIO_COLOR_FIELDS.map(field => [field.path]))('%s is a colour node of the schema', path => {
        expect(schemaPaths.has(path)).toBe(true);
    });

    it('registers every schema colour path or leaves it out explicitly', () => {
        const registered = new Set(STUDIO_COLOR_FIELDS.map(field => field.path));
        const homeless = [...schemaPaths].filter(path => !registered.has(path) && !EXCLUDED_COLOR_PATHS.has(path));
        expect(homeless).toEqual([]);
    });

    it('excludes only paths the schema knows (no stale exclusions)', () => {
        const stale = [...EXCLUDED_COLOR_PATHS].filter(path => !schemaPaths.has(path));
        expect(stale).toEqual([]);
    });
});

describe('error path → section', () => {
    it.each([
        ['palette.primary.main', 'palette'],
        ['palette.secondary.main', 'palette'],
        ['palette.background.default', 'palette'],
        ['palette.background.paper', 'palette'],
        ['palette.divider', 'palette'],
        ['palette.error.main', 'statusText'],
        ['palette.warning.main', 'statusText'],
        ['palette.info.main', 'statusText'],
        ['palette.success.main', 'statusText'],
        ['palette.text.primary', 'statusText'],
        ['palette.text.secondary', 'statusText'],
    ])('%s → %s', (path, section) => {
        expect(colorSectionForPath(path)).toBe(section);
    });

    it.each([
        // A broken slot is reported at the slot (union type error), not at its `main`.
        ['palette.primary', 'palette'],
        ['palette.success', 'statusText'],
        ['palette.text', 'statusText'],
        // Slot variants without a field of their own belong to the slot's section.
        ['palette.error.dark', 'statusText'],
        ['palette.secondary.light', 'palette'],
    ])('%s (no field of its own) → %s', (path, section) => {
        expect(colorSectionForPath(path)).toBe(section);
    });

    it.each(['palette.mode', 'palette.action.hover', 'typography.fontSize', 'corners.topLeft', ''])(
        '%s is not a colour-field path',
        path => {
            expect(colorSectionForPath(path)).toBeUndefined();
        },
    );
});

describe('error path → field', () => {
    it('maps a field path to its field', () => {
        expect(colorFieldForIssuePath('palette.divider')?.path).toBe('palette.divider');
        expect(colorFieldForIssuePath('palette.text.secondary')?.path).toBe('palette.text.secondary');
    });

    it("maps a slot's own error to the slot's only field", () => {
        // A broken `palette.<slot>.main` is reported at `palette.<slot>` (union type error).
        expect(colorFieldForIssuePath('palette.primary')?.path).toBe('palette.primary.main');
        expect(colorFieldForIssuePath('palette.info')?.path).toBe('palette.info.main');
    });

    it('keeps errors without a single field home unmapped', () => {
        // Two fields share the parent — the error belongs to neither alone.
        expect(colorFieldForIssuePath('palette.text')).toBeUndefined();
        expect(colorFieldForIssuePath('palette.background')).toBeUndefined();
        expect(colorFieldForIssuePath('palette')).toBeUndefined();
        expect(colorFieldForIssuePath('palette.primary.light')).toBeUndefined();
        expect(colorFieldForIssuePath('corners.topLeft')).toBeUndefined();
    });
});

/** The registered field at `path`. */
const field = (path: string): StudioColorField => {
    const found = STUDIO_COLOR_FIELDS.find(entry => entry.path === path);
    if (!found) {
        throw new Error(`no field ${path}`);
    }
    return found;
};

/** The marker shown on the field at `path` for a user theme (resolved against the light editor theme). */
const markerOf = (path: string, theme: UserTheme): string | undefined =>
    derivationMarkerKey(field(path), theme, resolveCollectionTheme(createChromeTheme('light'), {}, theme));

describe('derivation markers', () => {
    const SECONDARY = 'palette.secondary.main';
    const TEXT = 'palette.text.primary';

    it('marks the secondary as derived while it inherits from a user primary', () => {
        expect(markerOf(SECONDARY, { palette: { primary: { main: '#ff0000' } } })).toBe(
            'theme_studio_secondary_derived',
        );
    });

    it('does not mark the secondary without a user primary (it is the editor secondary then)', () => {
        expect(markerOf(SECONDARY, {})).toBeUndefined();
    });

    it('does not mark the secondary when the user primary is unusable (nothing is derived)', () => {
        expect(markerOf(SECONDARY, { palette: { primary: { main: 'nope' } } })).toBeUndefined();
    });

    it('drops the secondary marker once the secondary is chosen', () => {
        expect(
            markerOf(SECONDARY, { palette: { primary: { main: '#ff0000' }, secondary: { main: '#00ff00' } } }),
        ).toBeUndefined();
    });

    it('marks the primary text as following the primary while it inherits — with or without a user primary', () => {
        expect(markerOf(TEXT, {})).toBe('theme_studio_text_follows_primary');
        expect(markerOf(TEXT, { palette: { primary: { main: '#ff0000' } } })).toBe('theme_studio_text_follows_primary');
    });

    it('drops the text marker once the primary text is chosen', () => {
        expect(markerOf(TEXT, { palette: { text: { primary: '#222222' } } })).toBeUndefined();
    });

    it('marks no other field', () => {
        const others = STUDIO_COLOR_FIELDS.filter(entry => entry.path !== SECONDARY && entry.path !== TEXT);
        for (const theme of [{}, { palette: { primary: { main: '#ff0000' } } }] as UserTheme[]) {
            expect(others.map(entry => markerOf(entry.path, theme)).filter(Boolean)).toEqual([]);
        }
    });
});

describe('field texts', () => {
    it('gives every field its own location hint', () => {
        const hints = STUDIO_COLOR_FIELDS.map(entry => entry.hintKey);
        expect(new Set(hints).size).toBe(STUDIO_COLOR_FIELDS.length);
        expect(hints.every(key => key.startsWith('theme_studio_hint_'))).toBe(true);
    });

    /** The English hint of the field at `path`. */
    const hintOf = (path: string): string =>
        (en as Record<string, string>)[STUDIO_COLOR_FIELDS.find(entry => entry.path === path)!.hintKey];

    // ADR-0124 no. 7: whoever changes a status colour learns that the heating widgets take it.
    it.each([
        { path: 'palette.error.main', meaning: 'faults and notices' },
        { path: 'palette.info.main', meaning: 'cool, e.g. window open' },
    ])('names what $path means in the heating widgets', ({ path, meaning }) => {
        expect(hintOf(path)).toContain(`In the heating widgets: ${meaning}.`);
    });

    // ADR-0124 Nachtrag 2026-12-04: its sky is mixed into the one and may step the other.
    it.each(['palette.background.paper', 'palette.text.primary'])('names the day view beside %s', path => {
        expect(hintOf(path)).toContain(`In “${en.datetime_day_view_collection_widget}”: `);
    });

    // ADR-0124 Nachtrag 2026-12-05 no. 3: an Eintrag past its Warnschwelle is tinted in it.
    it('names the Zeitpunkte beside the heating widgets for the error colour', () => {
        expect(hintOf('palette.error.main')).toContain(`In “${en.datetime_points_collection_widget}”: `);
    });

    // Spec „Theme und Farbe“ (stage 2): their sky lies on the one, their Werttext is the other.
    it.each(['palette.background.paper', 'palette.text.primary'])(
        'names the Tagesring and the Weltzeit beside the day view at %s',
        path => {
            expect(hintOf(path)).toContain(
                `In “${en.datetime_day_ring_collection_widget}” and “${en.datetime_world_clock_collection_widget}”: `,
            );
        },
    );

    // Spec „Theme und Farbe“ (stage 3): the three writing types set in the primary colour, say in the error colour
    // that a Stellwert needs the user, stand on the Widget-Fläche and state their values in the text colour.
    it.each(['palette.primary.main', 'palette.error.main', 'palette.background.paper', 'palette.text.primary'])(
        'names the Kalender, the Wecker and the Zeitraum at %s',
        path => {
            expect(hintOf(path)).toContain(
                `In “${en.datetime_calendar_collection_widget}”, “${en.datetime_alarm_collection_widget}” and “${en.datetime_period_collection_widget}”: `,
            );
        },
    );

    it('keeps naming the heating widgets beside them for the primary colour', () => {
        expect(hintOf('palette.primary.main')).toContain('In the heating widgets: the ring, the chosen pills and ±.');
    });

    // ADR-0124 Nachtrag 2026-11-29 („the warm tone leaves the family“): the heating widgets read no warning colour.
    it('names no heating meaning for the warning colour', () => {
        expect(hintOf('palette.warning.main')).not.toMatch(/heating/i);
    });

    it.each([
        ['en', en as Record<string, string>],
        ['de', de as Record<string, string>],
    ])('has every label, hint and marker key translated (%s)', (_lang, dict) => {
        const keys = STUDIO_COLOR_FIELDS.flatMap(entry =>
            [entry.labelKey, entry.hintKey, entry.markerKey ?? []].flat(),
        );
        expect(keys.filter(key => !dict[key])).toEqual([]);
    });
});
