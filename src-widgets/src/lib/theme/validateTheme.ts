/**
 * Deep, schema-driven validator for a user-supplied MUI theme object.
 *
 * @module lib/theme/validateTheme
 * @remarks
 * Unlike the previous string-based validator, this module validates a PLAIN
 * OBJECT against the {@link module:lib/theme/themeSchema.THEME_OPTIONS_SCHEMA}
 * tree. JSON (de)serialization happens only at the ioBroker state boundary —
 * the validator itself never touches JSON.
 *
 * Validation philosophy:
 * - Unknown keys are warnings (MUI allows module augmentation), never fatal.
 * - Structural / type mistakes (a color that is not a color, `mode: "purple"`,
 *   non-serializable functions) are errors.
 * - A palette colour MUI cannot compute with (a colour name, `transparent`, `var()`) is an
 *   error too: MUI's components run colour maths on the palette and throw on such a value. This
 *   is the one place that decides it — reading the stored theme, the Studio's Save and a theme
 *   order all follow the verdict given here.
 * - The accepted object is returned unchanged as `theme` when valid, so callers
 *   can merge it straight into `createTheme`.
 */

import { decomposeColor } from '@mui/material/styles';

import type { SchemaNode, UnknownKeyPolicy } from './themeSchema';
import { THEME_OPTIONS_SCHEMA } from './themeSchema';
import type { ThemeValidationIssue, ThemeValidationResult, ThemeValueKeys } from './themeTypes';
import { isPlainObject } from './themeUtils';
import { readStoredColor } from '../helper/colorInputRules';
import { supportsCssColor } from '../helper/colorValidation';
import { readGradient } from '../helper/gradientReading';

/**
 * Validates a plain object against the MUI `ThemeOptions` schema.
 *
 * @param value - Anything (typically `JSON.parse(state.val)`). `null` /
 * `undefined` / `{}` are treated as "no theme" and are valid.
 * @returns A structured result with `isValid`, the optional `theme` object and
 * a list of `issues` (errors and warnings).
 */
export function validateThemeOptions(value: unknown): ThemeValidationResult {
    const issues: ThemeValidationIssue[] = [];

    if (value === null || value === undefined) {
        return { isValid: true, theme: {}, issues };
    }
    if (!isPlainObject(value)) {
        issues.push({
            path: '',
            keys: [],
            severity: 'error',
            code: 'invalid-shape',
            message: 'Theme must be a plain object.',
        });
        return { isValid: false, issues };
    }
    if (Object.keys(value).length === 0) {
        return { isValid: true, theme: {}, issues };
    }

    validateNode(value, THEME_OPTIONS_SCHEMA, [], issues);

    const isValid = !issues.some(issue => issue.severity === 'error');
    return { isValid, theme: isValid ? value : undefined, issues };
}

/**
 * The display form of a value's location: object keys joined by dots, list positions in
 * brackets (`palette.primary.main`, `shadows[3]`).
 *
 * @remarks
 * For reading only — a key may itself contain a dot (`&.Mui-disabled`), so the text cannot be
 * split back into its keys. Code that needs the location takes the issue's `keys`.
 */
function formatPath(keys: ThemeValueKeys): string {
    let path = '';
    for (const key of keys) {
        if (typeof key === 'number') {
            path = `${path}[${key}]`;
        } else {
            path = path ? `${path}.${key}` : key;
        }
    }
    return path;
}

/** Pushes the "not serializable" error for a function or symbol value. */
function reportNotSerializable(keys: ThemeValueKeys, value: unknown, issues: ThemeValidationIssue[]): void {
    const path = formatPath(keys);
    issues.push({
        path,
        keys,
        severity: 'error',
        message: `Value at "${path}" is a ${typeof value}, which is not serializable.`,
    });
}

/**
 * Walks a single value against its schema node, pushing issues as it goes.
 */
function validateNode(value: unknown, schema: SchemaNode, keys: ThemeValueKeys, issues: ThemeValidationIssue[]): void {
    // Non-serializable guard — fires for every value the walker visits.
    if (typeof value === 'function' || typeof value === 'symbol') {
        reportNotSerializable(keys, value, issues);
        return;
    }

    switch (schema.kind) {
        case 'object':
            validateObjectValue(value, schema, keys, issues);
            break;
        case 'string':
            if (typeof value !== 'string') {
                reportTypeError(keys, 'string', value, issues);
            }
            break;
        case 'number':
            validateNumberValue(value, schema, keys, issues);
            break;
        case 'boolean':
            if (typeof value !== 'boolean') {
                reportTypeError(keys, 'boolean', value, issues);
            }
            break;
        case 'color':
            if (!isValidCssColor(value)) {
                reportTypeError(keys, 'color', value, issues, 'invalid-color');
            } else if (!isComputableColor(value)) {
                const path = formatPath(keys);
                issues.push({
                    path,
                    keys,
                    severity: 'error',
                    code: 'uncomputable-color',
                    message: `Value at "${path}" is a colour MUI cannot compute with (use hex, rgb() or hsl()).`,
                });
            }
            break;
        case 'gradient':
            if (!isThemeGradient(value)) {
                reportTypeError(keys, 'linear or radial gradient', value, issues, 'invalid-gradient');
            }
            break;
        case 'literal':
            if (!schema.values.includes(value as string | number)) {
                const path = formatPath(keys);
                issues.push({
                    path,
                    keys,
                    severity: 'error',
                    code: 'invalid-choice',
                    message: `Value at "${path}" must be one of: ${schema.values.join(', ')}.`,
                    params: [schema.values.join(', ')],
                });
            }
            break;
        case 'union':
            validateUnionValue(value, schema, keys, issues);
            break;
        case 'array':
            validateArrayValue(value, schema.items, keys, issues);
            break;
        case 'record':
            validateRecordValue(value, schema, keys, issues);
            break;
        case 'cssObject':
            validateCssObjectValue(value, keys, issues);
            break;
    }
}

type ObjectSchema = Extract<SchemaNode, { kind: 'object' }>;

/** Validates an `object` schema node: known keys recurse, unknown keys follow policy. */
function validateObjectValue(
    value: unknown,
    schema: ObjectSchema,
    keys: ThemeValueKeys,
    issues: ThemeValidationIssue[],
): void {
    if (!isPlainObject(value)) {
        reportTypeError(keys, 'object', value, issues);
        return;
    }

    const policy: UnknownKeyPolicy = schema.allowUnknown ?? 'warn';

    for (const key of Object.keys(value)) {
        const childKeys = [...keys, key];
        const childSchema = schema.properties[key];
        const childValue = value[key];

        if (childSchema) {
            validateNode(childValue, childSchema, childKeys, issues);
        } else if (typeof childValue === 'function' || typeof childValue === 'symbol') {
            reportNotSerializable(childKeys, childValue, issues);
        } else if (policy === 'warn') {
            const childPath = formatPath(childKeys);
            issues.push({
                path: childPath,
                keys: childKeys,
                severity: 'warning',
                code: 'unknown-key',
                message: `Unknown theme option "${childPath}" — it may be ignored by MUI.`,
            });
        } else if (policy === 'error') {
            const childPath = formatPath(childKeys);
            issues.push({
                path: childPath,
                keys: childKeys,
                severity: 'error',
                code: 'unknown-key',
                message: `Unknown theme option "${childPath}".`,
            });
        }
        // 'ignore' → skip silently.
    }

    // Required known properties that are missing.
    for (const [key, childSchema] of Object.entries(schema.properties)) {
        if (childSchema.required && !(key in value)) {
            reportMissing([...keys, key], issues);
        }
    }
}

type NumberSchema = Extract<SchemaNode, { kind: 'number' }>;

/** Validates a `number` schema node, including optional bounds. */
function validateNumberValue(
    value: unknown,
    schema: NumberSchema,
    keys: ThemeValueKeys,
    issues: ThemeValidationIssue[],
): void {
    if (typeof value !== 'number' || Number.isNaN(value)) {
        reportTypeError(keys, 'number', value, issues, 'invalid-number');
        return;
    }
    const path = formatPath(keys);
    // The bounds for the localized "out of range (min–max)"; an open side reads as infinity.
    const params = [
        schema.min === undefined ? '-∞' : String(schema.min),
        schema.max === undefined ? '∞' : String(schema.max),
    ];
    if (schema.min !== undefined && value < schema.min) {
        issues.push({
            path,
            keys,
            severity: 'error',
            code: 'number-out-of-range',
            message: `Value at "${path}" must be >= ${schema.min}.`,
            params,
        });
    }
    if (schema.max !== undefined && value > schema.max) {
        issues.push({
            path,
            keys,
            severity: 'error',
            code: 'number-out-of-range',
            message: `Value at "${path}" must be <= ${schema.max}.`,
            params,
        });
    }
    if (schema.integer && !Number.isInteger(value)) {
        issues.push({
            path,
            keys,
            severity: 'error',
            code: 'number-not-integer',
            message: `Value at "${path}" must be a whole number.`,
        });
    }
}

/** Reports an option that has to be there and is not. */
function reportMissing(keys: ThemeValueKeys, issues: ThemeValidationIssue[]): void {
    const path = formatPath(keys);
    issues.push({ path, keys, severity: 'error', message: `Missing required option "${path}".` });
}

/**
 * A value without the values at `paths` (keys from the value on), and without every branch
 * that leaves empty; `undefined` when nothing is left, or when a path leads through a list
 * (positions carry meaning there).
 */
function withoutValues(value: unknown, paths: ThemeValueKeys[]): Record<string, unknown> | undefined {
    if (!isPlainObject(value)) {
        return undefined;
    }
    const rest = { ...value };
    for (const [key, ...below] of paths) {
        if (typeof key === 'number' || !(key in rest)) {
            return undefined;
        }
        const child = below.length ? withoutValues(rest[key], [below]) : undefined;
        if (child) {
            rest[key] = child;
        } else {
            delete rest[key];
        }
    }
    return Object.keys(rest).length ? rest : undefined;
}

type UnionSchema = Extract<SchemaNode, { kind: 'union' }>;

/**
 * Validates a `union` schema node: accepts the first option that produces no
 * new errors, keeping its warnings; otherwise reports the value as a whole.
 *
 * @remarks
 * - The error is a generic type error — unless an option broke on nothing but a colour MUI
 *   cannot compute with (a colour slot whose `main` is a colour name): then it keeps that
 *   code, so a reader of the slot's error still learns what to change.
 * - A union that is checked part by part ({@link UnionSchema.byPart}) reports the errors of the
 *   first option the value fits once the values at these errors are taken out — the parts that
 *   broke it, not the value: what reads the stored theme then drops the parts and keeps the rest
 *   ({@link module:lib/theme/storedTheme}).
 */
function validateUnionValue(
    value: unknown,
    schema: UnionSchema,
    keys: ThemeValueKeys,
    issues: ThemeValidationIssue[],
): void {
    let uncomputableOnly = false;
    let partwise: ThemeValidationIssue[] | undefined;
    for (const option of schema.options) {
        const trial: ThemeValidationIssue[] = [];
        validateNode(value, option, keys, trial);
        const errors = trial.filter(issue => issue.severity === 'error');
        if (errors.length === 0) {
            issues.push(...trial);
            return;
        }
        uncomputableOnly ||= errors.every(error => error.code === 'uncomputable-color');
        if (schema.byPart && !partwise && errors.every(error => (error.keys?.length ?? 0) > keys.length)) {
            const rest = withoutValues(
                value,
                errors.map(error => (error.keys ?? []).slice(keys.length)),
            );
            const left: ThemeValidationIssue[] = [];
            if (rest) {
                validateNode(rest, option, keys, left);
                partwise = left.some(issue => issue.severity === 'error') ? undefined : trial;
            }
        }
    }
    if (partwise) {
        issues.push(...partwise);
        return;
    }
    reportTypeError(
        keys,
        'one of the allowed types',
        value,
        issues,
        uncomputableOnly ? 'uncomputable-color' : undefined,
    );
}

/** Validates an `array` schema node against its `items` schema. */
function validateArrayValue(
    value: unknown,
    items: SchemaNode,
    keys: ThemeValueKeys,
    issues: ThemeValidationIssue[],
): void {
    if (!Array.isArray(value)) {
        reportTypeError(keys, 'array', value, issues);
        return;
    }
    value.forEach((item, index) => {
        validateNode(item, items, [...keys, index], issues);
    });
}

type RecordSchema = Extract<SchemaNode, { kind: 'record' }>;

/**
 * Validates a `record` schema node: every entry must match the `values` schema, and the key
 * the record needs must be there.
 */
function validateRecordValue(
    value: unknown,
    schema: RecordSchema,
    keys: ThemeValueKeys,
    issues: ThemeValidationIssue[],
): void {
    if (!isPlainObject(value)) {
        reportTypeError(keys, 'object', value, issues);
        return;
    }
    for (const key of Object.keys(value)) {
        validateNode(value[key], schema.values, [...keys, key], issues);
    }
    if (schema.needs !== undefined && !(schema.needs in value)) {
        reportMissing([...keys, schema.needs], issues);
    }
}

/**
 * Validates a `cssObject` schema node: a `CSSProperties`-ish value.
 *
 * @remarks
 * Accepts strings / numbers, and plain objects (recursing, ignoring unknown
 * keys so nested selectors and media queries pass). Rejects everything else and
 * non-serializable values.
 */
function validateCssObjectValue(value: unknown, keys: ThemeValueKeys, issues: ThemeValidationIssue[]): void {
    if (typeof value === 'function' || typeof value === 'symbol') {
        reportNotSerializable(keys, value, issues);
        return;
    }
    if (typeof value === 'string' || typeof value === 'number') {
        return;
    }
    if (isPlainObject(value)) {
        for (const key of Object.keys(value)) {
            validateCssObjectValue(value[key], [...keys, key], issues);
        }
        return;
    }
    reportTypeError(keys, 'CSS value', value, issues);
}

/** Pushes a "wrong type" error describing what was expected vs. received. */
function reportTypeError(
    keys: ThemeValueKeys,
    expected: string,
    value: unknown,
    issues: ThemeValidationIssue[],
    code = 'invalid-type',
): void {
    const actual = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
    const path = formatPath(keys);
    issues.push({
        path,
        keys,
        severity: 'error',
        code,
        message: `Value at "${path}" must be a ${expected} (got ${actual}).`,
    });
}

/** Matches CSS gradient function names (invalid for MUI palette colors). */
const GRADIENT_RE = /\b(?:linear|radial|conic)-gradient\b/i;

/**
 * Whether a text is meant as a gradient — any CSS gradient function, usable or not: what the
 * palette rejects as a gradient.
 */
export function isGradientText(value: unknown): value is string {
    return typeof value === 'string' && GRADIENT_RE.test(value);
}

/**
 * Checks whether a value is a solid CSS color.
 *
 * @remarks
 * Uses the browser-native `CSS.supports('color', value)` check (covers hex, rgb,
 * hsl, named colors, `transparent`, `currentColor`, …). Gradients are rejected
 * explicitly — they are valid backgrounds but invalid MUI palette colors. This
 * intentionally does NOT reuse the Regeln für Farbeingaben (`lib/helper/colorInputRules`),
 * which accept gradients for widget backgrounds; only the browser check itself is shared
 * (`supportsCssColor`), the fallback without it stays permissive.
 */
function isValidCssColor(value: unknown): value is string {
    if (typeof value !== 'string') {
        return false;
    }
    const trimmed = value.trim();
    if (!trimmed || GRADIENT_RE.test(trimmed)) {
        return false;
    }
    // Defensive fallback (no CSS.supports, e.g. node) — modern browsers always expose it.
    return supportsCssColor(trimmed) ?? true;
}

/**
 * Whether MUI's colour maths (alpha/lighten/darken/contrast) can take the value apart: hex,
 * `rgb()`, `hsl()` and `color()` — not a colour name, `transparent`, `currentColor` or `var()`.
 *
 * @remarks
 * MUI's components compute with the palette (`alpha(palette.text.primary, …)`,
 * `lighten(palette.divider, …)`, `getContrastText(palette.grey[100])`) and throw
 * "MUI: Unsupported color" on anything else, which takes the whole widget down. Asks MUI's own
 * parser, so the answer never drifts from what the components accept; it needs no browser and is
 * the same under node. The value is taken as stored (untrimmed), as MUI gets it.
 */
export function isComputableColor(value: string): boolean {
    try {
        decomposeColor(value);
        return true;
    } catch {
        return false;
    }
}

/**
 * Whether a value is a usable Theme-Verlauf (ADR-0126 no. 5): a linear or radial gradient by the
 * Regeln für Farbeingaben whose every stop a colour calculation reads (the Verlaufs-Lesung,
 * `lib/helper/gradientReading`: hex, `rgb()`, `hsl()`, `color(srgb …)`), so it has the
 * Repräsentative Vollfarbe its surface's palette slot carries. A solid colour, a conic or repeating
 * gradient and a gradient with a colour name, `var(…)` or `transparent` among its stops are none.
 * A translucent stop is allowed, like a translucent surface colour: the Kontrastprüfung reports
 * such a surface as unreadable (what lies beneath is unknown) instead of measuring it.
 */
export function isThemeGradient(value: unknown): value is string {
    if (typeof value !== 'string' || readStoredColor(value) !== value.trim()) {
        return false;
    }
    const reading = readGradient(value);
    return (
        reading !== undefined &&
        reading.stops.every(stop => stop.channels !== undefined) &&
        isPaletteColor(reading.representative)
    );
}

/**
 * Whether a value is a colour the palette may carry: a solid CSS colour the widgets can compute
 * with. What the validator accepts for a palette colour, as a predicate for code that walks a
 * theme without it (the resolution, which also gets the Studio's unvalidated draft).
 */
export function isPaletteColor(value: unknown): value is string {
    return isValidCssColor(value) && isComputableColor(value);
}
