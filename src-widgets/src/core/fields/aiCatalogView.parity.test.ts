/**
 * Naht 1 — what the vis-2 assistant (Bauzeit-KI) learns about each type from `getWidgetInfo()`.
 *
 * @module core/fields/aiCatalogView.parity.test
 * @remarks
 * The test rebuilds the host's projection of a widget type and asserts on it, not on the
 * declaration: the catalog entry (`label` and `help` carry the set's i18n prefix,
 * vis-2 `Vis/visWidgetsCatalog.tsx` getWidgetTypes), the set listing of `list_widget_types`
 * (`{ tpl, label: I18n.t(label), help: I18n.t(help) }`) and the field list of
 * `describe_widget_type` (`name`, `type` with `'text'` as default, translated `label`, the option
 * values, the raw `default`; `AiChat/aiTools.ts`). The palette tooltip shows the same
 * `I18n.t(help)` (`Palette/Widget.tsx`). `I18n.t` is emulated over `en.json` with the prefix the
 * translations module registers, as `I18n.extendTranslations` stores it. The catalog's `style`
 * (`visDefaultStyle`) and `grid` (`visDefaultGrid`) decide the rows a widget starts with in the
 * host's grid layout; the last block checks that its standard configuration fits them.
 *
 * The KI-Leitfaden reaches the assistant as the label of a help-text field: the field list hides
 * nothing, while the attribute panel drops a hidden field before it renders anything of it
 * (`Attributes/Widget/index.tsx` renderFieldRow) and the palette stores only fields with a default.
 * The block over the language files projects the same view with the words of each language.
 *
 * A type placed as an order (`ORDER_TYPES`: the Theme-Auftrag, ADR-0115) is listed and described
 * like a widget. Its block checks what sets it apart: the attribute panel shows nothing of it,
 * whatever its data, and no field has a default — only what the assistant sets counts.
 *
 * Roster: `testing/aiSeams`. Like the other introspection tests it runs
 * isolated (`DOM_TS_TESTS`): it mocks `Generic`, the widget bodies and the heavy editors, none of
 * which contributes a field.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { RxWidgetInfo } from '@iobroker/types-vis-2';

import en from '@/i18n/en.json';
import { STUDIO_COLOR_FIELDS } from '@/widgets/collection/ThemeConfigWizard/studioColorFields';
import { CONTENT_INSET } from '@/widgets/families/shared/contentInset';
import { entryListDeclarationOf } from '@/widgets/families/heating/shared/entryListShape';
import {
    BOOST_HOLIDAY,
    DEVICE,
    HISTORY,
    meaningKeys,
    ROOM_THERMOSTAT,
    VALVE_LIST,
    VALVE_STATE,
    type MeaningSubset,
} from '@/widgets/families/heating/shared/meaningCatalog';
import { CIRCUIT_LIST, VALVE_NUMBERED_LIST, valveKeys } from '@/widgets/families/heating/shared/valveListShape';
import { CENTRAL_SWITCH, SEARCH_RANGE } from '@/widgets/families/heating/shared/centralServiceMessagesFields';
import { POINT_LIST, pointFieldsOf } from '@/widgets/families/datetime/DateTimePointsCollectionWidget/pointsFields';
import {
    PLACE_FIELDS,
    PLACE_LIST,
} from '@/widgets/families/datetime/DateTimeWorldClockCollectionWidget/worldClockFields';
import { aiGuideExampleOf } from '@/testing/aiGuideExample';
import { HINT_TABLE } from '@/widgets/families/heating/shared/hintTable';
import { recognisePair, recogniseState } from '@/widgets/families/heating/shared/recognition';
import type { NumberedList } from '@/widgets/families/shared/numberedList';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import type { StartArrangement } from '@/widgets/families/shared/startArrangement';
import { ROLE_TABLE } from '@/widgets/families/heating/shared/roleTable';
import { FONT_CATALOGUE } from '@/core/theme/fontCatalogue';
import { THEME_PRESETS } from '@/widgets/collection/ThemeConfigWizard/presets';
import { parentIdOf } from './commonObjectFields';
import { decodeBlob } from '@/core/util/encoding';
import {
    isUiOnlyCustomField,
    ORDER_TYPES,
    paletteInsertData,
    PLACEABLE_TYPES,
    PLACEABLE_WIDGETS,
    SHARED_FIELD_NAMES,
    UI_ONLY_CUSTOM_FIELDS,
    type WidgetName,
} from '@/testing/aiSeams';
import { ANLAGE_WTH2, heatingTestDevices, NEUTRAL_PAIR_DEVICE } from '@/testing/heatingTestDevices';
import { loadWidgetClass } from '@/testing/loadWidgetClass';
import { fieldDefaultOf } from '@/testing/widgetReading';
import { I18N_PREFIX } from '@/core/util/translate';
import { datetimeWidgets, familyWidgets, type heatingWidgets, houseWidgets, widgetFolder } from '@/widgetsRegistry';
import { fieldRulesOf, usableWidgetData, type FieldRule } from '@/core/util/usableWidgetData';
import {
    isWidgetFrameKey,
    WIDGET_FRAME_KEYS,
    WIDGET_FRAME_SETTINGS,
    widgetFrameKeysOf,
    type WidgetFrameKey,
} from '@/core/theme/widgetFrame';

vi.mock('@/core/widget/Generic', () => ({ default: class {} }));
vi.mock('./ContractColorField', () => ({ default: () => null }));
vi.mock('./PlainColorField', () => ({ default: () => null }));
vi.mock('@/core/ui/CollectionDivider', () => ({ default: () => null }));
vi.mock('@/widgets/collection/JsonTableCollectionWidget/JsonTableColumnEditor', () => ({ default: () => null }));
vi.mock('@/widgets/collection/EchartsCollectionWidget/EchartsConfigEditor', () => ({ default: () => null }));

/** The render body each placeable type's module imports (mocked: it contributes no field). */
const WIDGET_BODIES: Record<WidgetName, string> = {
    StateCollectionWidget: 'StateCollection',
    SliderCollectionWidget: 'SliderCollection',
    InputCollectionWidget: 'InputCollection',
    ButtonGroupCollectionWidget: 'ButtonGroupCollection',
    SwitchCollectionWidget: 'SwitchCollection',
    CheckboxCollectionWidget: 'CheckboxCollection',
    DialogCollectionWidget: 'DialogCollection',
    SelectCollectionWidget: 'SelectCollection',
    RadioGroupCollectionWidget: 'RadioGroupCollection',
    GaugeCollectionWidget: 'GaugeCollection',
    Light2CollectionWidget: 'Light2Collection',
    JsonTableCollectionWidget: 'JsonTableCollection',
    EchartsCollectionWidget: 'EchartsCollection',
    ThemeConfigWizard: 'ThemeWizardButton',
    HeatingThermostatCollectionWidget: 'HeatingThermostatCollection',
    HeatingRoomOverviewCollectionWidget: 'HeatingRoomOverviewCollection',
    HeatingFloorCollectionWidget: 'HeatingFloorCollection',
    HeatingBoostHolidayCollectionWidget: 'HeatingBoostHolidayCollection',
    HeatingHistoryCollectionWidget: 'HeatingHistoryCollection',
    HeatingDeviceStatusCollectionWidget: 'HeatingDeviceStatusCollection',
    HeatingServiceMessagesCollectionWidget: 'HeatingServiceMessagesCollection',
    DateTimeDayViewCollectionWidget: 'DateTimeDayViewCollection',
    DateTimeDayRingCollectionWidget: 'DateTimeDayRingCollection',
    DateTimePointsCollectionWidget: 'DateTimePointsCollection',
    DateTimeWorldClockCollectionWidget: 'DateTimeWorldClockCollection',
    DateTimeCalendarCollectionWidget: 'DateTimeCalendarCollection',
    DateTimeAlarmCollectionWidget: 'DateTimeAlarmCollection',
    DateTimePeriodCollectionWidget: 'DateTimePeriodCollection',
    DateTimeSunMoonCollectionWidget: 'DateTimeSunMoonCollection',
    HouseOverviewCollectionWidget: 'HouseOverviewCollection',
    HouseOpenItemsCollectionWidget: 'HouseOpenItemsCollection',
    HouseLightTraceCollectionWidget: 'HouseLightTraceCollection',
    HouseRoomCollectionWidget: 'HouseRoomCollection',
    HouseFrontDoorCollectionWidget: 'HouseFrontDoorCollection',
    HouseGoodNightCollectionWidget: 'HouseGoodNightCollection',
    HouseGardenCollectionWidget: 'HouseGardenCollection',
};
for (const name of PLACEABLE_TYPES) {
    vi.doMock(`../../${widgetFolder(name)}/${WIDGET_BODIES[name]}`, () => ({ default: () => null }));
}

/** The prefix vis-2 takes from the translations module (`translations.default.prefix`). */
const REGISTERED_PREFIX = /prefix:\s*'([^']+)'/.exec(
    readFileSync(resolve(process.cwd(), 'src', 'translations.js'), 'utf8'),
)?.[1];

/** `I18n.t` of one language. */
type Translate = (key: string) => string;

/** `I18n.t` over the words of a language as `I18n.extendTranslations` stores them: every key prefixed once. */
const translatorOf = (texts: Record<string, string>): Translate => {
    const words: Record<string, string> = Object.fromEntries(
        Object.entries(texts).map(([key, text]) => [key.startsWith(I18N_PREFIX) ? key : `${I18N_PREFIX}${key}`, text]),
    );
    return key => words[key] ?? key;
};
const t = translatorOf(en);

/** The language files, as the translations module loads them: one per interface language. */
const I18N_DIR = resolve(process.cwd(), 'src', 'i18n');
const LANGUAGE_FILES = readdirSync(I18N_DIR).filter(file => file.endsWith('.json'));
const readLanguage = (file: string): Record<string, string> =>
    JSON.parse(readFileSync(resolve(I18N_DIR, file), 'utf8')) as Record<string, string>;

/** The host's catalog entry of an RX widget (getWidgetTypes), as far as the assistant reads it. */
interface CatalogType {
    name: string;
    title: string;
    label: string | undefined;
    help: string | undefined;
    set: string;
}

const catalogType = (info: RxWidgetInfo, i18nPrefix: string): CatalogType => ({
    name: info.id,
    title: info.visName,
    label: info.visWidgetLabel ? i18nPrefix + info.visWidgetLabel : undefined,
    help: info.visHelp ? i18nPrefix + info.visHelp : undefined,
    set: info.visSet,
});

/** One entry of `list_widget_types` with a set. */
const listEntry = (
    type: CatalogType,
    translate: Translate = t,
): { tpl: string; label: string; help: string | undefined } => ({
    tpl: type.name,
    label: type.label ? translate(type.label) : type.title,
    help: type.help ? translate(type.help) : undefined,
});

/** One field of `describe_widget_type`. */
interface DescribedField {
    name: string | undefined;
    type: string;
    label: string | undefined;
    options: unknown[] | undefined;
    default: unknown;
}

/** The field list of `describe_widget_type`: the groups flattened, nothing else of a field. */
const describedFields = (info: RxWidgetInfo, i18nPrefix: string, translate: Translate = t): DescribedField[] =>
    (info.visAttrs ?? []).flatMap(group =>
        ((group.fields ?? []) as unknown as Record<string, unknown>[]).map(field => ({
            name: field.name as string | undefined,
            type: (field.type as string | undefined) || 'text',
            label: field.label ? translate(i18nPrefix + (field.label as string)) : undefined,
            options: Array.isArray(field.options)
                ? field.options.map(option =>
                      typeof option === 'string' ? option : (option as { value: unknown }).value,
                  )
                : undefined,
            default: field.default,
        })),
    );

/** The KI-Leitfaden fields of a field list: the assistant tells them by the help-text type. */
const guideFieldsOf = (fields: readonly DescribedField[]): DescribedField[] =>
    fields.filter(field => field.type === 'help');

/** A field as the widget declares it, as far as the checks read past the type description. */
interface DeclaredField {
    name?: string;
    label?: string;
    hidden?: unknown;
}

/** The declaration behind a described field, with whether its group is a vis-2 indexed group. */
const declarationOf = (info: RxWidgetInfo, name: string): { field: DeclaredField; indexed: boolean } => {
    for (const group of info.visAttrs ?? []) {
        const field = (group.fields as readonly DeclaredField[] | undefined)?.find(one => one.name === name);
        if (field) {
            return { field, indexed: group.indexFrom !== undefined };
        }
    }
    throw new Error(`no field "${name}"`);
};

/**
 * Whether the attribute panel drops a field for a widget's data (`Attributes/Widget/index.tsx`
 * renderFieldRow with `Widget.checkFunction`): `true`, a predicate, or the source of an expression.
 * A group is dropped by the same rule before any of its fields (the panel's `render`).
 */
const isHiddenFor = (field: { hidden?: unknown }, data: Record<string, unknown>): boolean => {
    const { hidden } = field;
    if (typeof hidden === 'function') {
        return Boolean((hidden as (data: Record<string, unknown>) => unknown)(data));
    }
    return typeof hidden === 'string' ? Boolean(new Function('data', `return ${hidden};`)(data)) : hidden === true;
};

/** Whether a parsed value is empty but shaped: an empty list, or an object whose values are all empty. */
const isStructurallyEmpty = (value: unknown): boolean => {
    if (value === '' || value === 0 || value === false || value === null) {
        return true;
    }
    if (Array.isArray(value)) {
        return value.length === 0;
    }
    return typeof value === 'object' && value !== undefined && Object.values(value).every(isStructurallyEmpty);
};

/**
 * Whether a data-bearing custom field shows its shape through its default: declared at all
 * (`storedValue`), with a default; a JSON field with JSON text that is strukturiert-leer (every
 * JSON default is new, so it carries no example content), a scalar field with any default.
 */
const isShapedDefault = (rule: FieldRule | undefined, value: unknown): boolean => {
    if (rule === undefined || value === undefined) {
        return false;
    }
    if (typeof rule !== 'object' || !('json' in rule)) {
        return true;
    }
    try {
        return typeof value === 'string' && isStructurallyEmpty(JSON.parse(decodeBlob(value)));
    } catch {
        return false;
    }
};

/** Whether a field stores JSON: a declared JSON rule, on a custom field or on a text field's configuration blob. */
const isJsonRule = (rule: FieldRule | undefined): boolean => typeof rule === 'object' && 'json' in rule;

/**
 * Sentences of a help text: split after `.`, `!` or `?` followed by a space or the end, and after
 * the full-width marks of Chinese (`。`, `！`, `？`), which no space follows.
 */
const sentencesOf = (text: string): string[] =>
    text
        .trim()
        .split(/(?<=[.!?])\s+|(?<=[。！？])/)
        .filter(sentence => sentence !== '');

/** The most characters a help text has in any language: the palette tooltip stays one short sentence. */
const HELP_MAX_LENGTH = 120;

/** The characters of a text, a surrogate pair counted once. */
const lengthOf = (text: string): number => Array.from(text).length;

const infos = new Map<WidgetName, RxWidgetInfo>();

/** The Start-Anordnung each widget family's type names (ADR-0122 Nachtrag 2026-11-30, K2). */
const starts = new Map<WidgetName, StartArrangement>();

/** Whether a type belongs to a widget family. */
const isFamilyWidget = (name: string): boolean => (familyWidgets as readonly string[]).includes(name);

beforeAll(async () => {
    for (const name of PLACEABLE_TYPES) {
        const widget = await loadWidgetClass<{
            getWidgetInfo: () => RxWidgetInfo;
            startArrangement?: StartArrangement;
        }>(name);
        infos.set(name, widget.getWidgetInfo());
        if (isFamilyWidget(name) && widget.startArrangement) {
            starts.set(name, widget.startArrangement);
        }
    }
    // The first run pays the cold Vite transform of every field module.
});

describe('Naht 1: the assistant’s view of the widget catalog', () => {
    it('reads the prefix the translations module registers', () => {
        expect(REGISTERED_PREFIX).toBe(I18N_PREFIX);
    });

    it('checks every type of the registry: the placeable widgets and the order', () => {
        expect(PLACEABLE_TYPES).toHaveLength(36);
        expect(PLACEABLE_WIDGETS).toHaveLength(35);
        expect(Object.keys(ORDER_TYPES)).toEqual(['ThemeConfigWizard']);
    });

    describe.each(PLACEABLE_TYPES)('%s', name => {
        const entry = (): ReturnType<typeof listEntry> => listEntry(catalogType(infos.get(name)!, I18N_PREFIX));

        it('lists a translated label (the resolution visHelp has to follow)', () => {
            const info = infos.get(name)!;
            expect(entry().label).toBe((en as Record<string, string>)[info.visWidgetLabel!]);
        });

        it('lists a translated help of one sentence and at most 120 characters, resolved like the label', () => {
            const info = infos.get(name)!;
            const help = entry().help;

            expect(info.visHelp, 'visHelp').toBeTruthy();
            // Translated: the text of en.json, not the key the host would show for a miss.
            expect(help).toBe((en as Record<string, string>)[info.visHelp!]);
            expect(sentencesOf(help!)).toHaveLength(1);
            expect(lengthOf(help!)).toBeLessThanOrEqual(HELP_MAX_LENGTH);
        });

        it('describes exactly one KI-Leitfaden field: the first field, a help text with a translated label and no default', () => {
            const info = infos.get(name)!;
            const fields = describedFields(info, I18N_PREFIX);
            const guides = guideFieldsOf(fields);

            expect(guides).toHaveLength(1);
            const [guide] = guides;
            expect(guide.name).toBeTruthy();
            const { field, indexed } = declarationOf(info, guide.name!);
            expect(fields[0]).toBe(guide);
            expect(indexed, 'in an indexed group').toBe(false);
            // Translated: the text of en.json, not the key the host would show for a miss.
            expect(guide.label).toBeTruthy();
            expect(guide.label).toBe((en as Record<string, string>)[field.label!]);
            expect(guide.default).toBeUndefined();
        });

        it('keeps the KI-Leitfaden field hidden for any data, and out of the data a palette insert stores', () => {
            const info = infos.get(name)!;
            const guide = guideFieldsOf(describedFields(info, I18N_PREFIX))[0]?.name;
            expect(guide, 'the name of the KI-Leitfaden field').toBeTruthy();
            const { field } = declarationOf(info, guide!);
            const inserted = paletteInsertData(info.visAttrs ?? []);

            for (const data of [{}, inserted, { ...inserted, [guide!]: 'set by the assistant' }]) {
                expect(isHiddenFor(field, data)).toBe(true);
            }
            expect(Object.keys(inserted)).not.toContain(guide);
        });

        it('shows a strukturiert-leerer default for every data-bearing custom field and configuration blob, or lists it as UI only', () => {
            const info = infos.get(name)!;
            const rules = fieldRulesOf(info.visAttrs ?? []);
            const missing = describedFields(info, I18N_PREFIX)
                .filter(
                    field =>
                        field.name &&
                        (field.type === 'custom' || isJsonRule(rules.named.get(field.name))) &&
                        !isUiOnlyCustomField(field.name) &&
                        // A frame setting has no default on purpose (ADR-0117); see its own block.
                        !isWidgetFrameKey(field.name),
                )
                .filter(field => !isShapedDefault(rules.named.get(field.name!), field.default))
                .map(field => `${field.name} (default ${JSON.stringify(field.default)})`);

            expect(missing).toEqual([]);
        });

        // An emptied field that reads as unset (`emptiedReadsUnset`) is checked too: its default is no ''.
        it('shows only defaults the Rückfall-Regel keeps (a default is a valid start value)', () => {
            const info = infos.get(name)!;
            const rules = fieldRulesOf(info.visAttrs ?? []);
            const dropped = describedFields(info, I18N_PREFIX)
                .filter(
                    field =>
                        field.name &&
                        field.default !== undefined &&
                        (rules.named.has(field.name) || rules.emptiedReadsUnset.has(field.name)),
                )
                .filter(field => !(field.name! in usableWidgetData({ [field.name!]: field.default }, rules)))
                .map(field => `${field.name}: ${JSON.stringify(field.default)}`);

            expect(dropped).toEqual([]);
        });
    });

    describe.each(PLACEABLE_WIDGETS)('%s: the fields of the shared modules', name => {
        /** The described fields this widget takes from the shared modules. */
        const sharedFields = (): DescribedField[] =>
            describedFields(infos.get(name)!, I18N_PREFIX).filter(
                field => field.name !== undefined && SHARED_FIELD_NAMES.has(field.name),
            );

        it('shows a strukturiert-leerer default for every data-bearing custom field, or lists it as UI only', () => {
            const rules = fieldRulesOf(infos.get(name)!.visAttrs ?? []);
            const missing = sharedFields()
                .filter(
                    field =>
                        field.type === 'custom' && !isUiOnlyCustomField(field.name!) && !isWidgetFrameKey(field.name!),
                )
                .filter(field => !isShapedDefault(rules.named.get(field.name!), field.default))
                .map(field => `${field.name} (default ${JSON.stringify(field.default)})`);

            expect(missing).toEqual([]);
        });

        it('shows only defaults the Rückfall-Regel keeps (a default is a valid start value)', () => {
            const rules = fieldRulesOf(infos.get(name)!.visAttrs ?? []);
            const dropped = sharedFields()
                .filter(
                    field =>
                        field.default !== undefined &&
                        (rules.named.has(field.name!) || rules.emptiedReadsUnset.has(field.name!)),
                )
                .filter(field => !(field.name! in usableWidgetData({ [field.name!]: field.default }, rules)))
                .map(field => `${field.name}: ${JSON.stringify(field.default)}`);

            expect(sharedFields().length).toBeGreaterThan(0);
            expect(dropped).toEqual([]);
        });
    });

    // The panel predicate of the header and footer and the colour fields' swatch read the frame
    // settings from stored data without the widget's fields (core/theme/widgetFrame): they rely on this.
    describe.each(PLACEABLE_WIDGETS)('%s: the Widget-Rahmen', name => {
        it('offers all eight frame settings under their own names', () => {
            expect(widgetFrameKeysOf(infos.get(name)!.visAttrs ?? [])).toEqual([
                'noHeader',
                'noHeaderIcon',
                'noFooter',
                'noCard',
                'outlined',
                'outlinedFrame',
                'basePadding',
                'baseElevation',
            ]);
        });
    });

    describe.each(PLACEABLE_WIDGETS)('ticket 05: %s — the frame settings as the assistant reads them', name => {
        /** The label each frame setting carried as a vis-2 checkbox or slider, before its Erb-Adapter. */
        const LABELS: Record<string, string> = {
            noHeader: 'no_header',
            noHeaderIcon: 'no_header_icon',
            noFooter: 'no_footer',
            noCard: 'without_card',
            outlined: 'outlined',
            outlinedFrame: 'outlined_frame',
            basePadding: 'base_padding',
            baseElevation: 'base_elevation',
        };

        it('describes all eight under their name and translated label, without a default', () => {
            const info = infos.get(name)!;
            const offered = widgetFrameKeysOf(info.visAttrs ?? []);
            const described = describedFields(info, I18N_PREFIX).filter(
                field => field.name !== undefined && isWidgetFrameKey(field.name),
            );

            expect(described.map(field => [field.name, field.label, field.default])).toEqual(
                offered.map(key => [key, (en as Record<string, string>)[LABELS[key]], undefined]),
            );
        });

        // The shadow narrows the slider's rule to the shadows MUI draws: whole numbers from 0 to 24.
        it('keeps the rule of the former field: a boolean like a checkbox, a number like a slider', () => {
            const rules = fieldRulesOf(infos.get(name)!.visAttrs ?? []);

            for (const key of widgetFrameKeysOf(infos.get(name)!.visAttrs ?? [])) {
                expect(rules.named.get(key), key).toEqual(
                    WIDGET_FRAME_SETTINGS[key].kind === 'boolean'
                        ? 'boolean'
                        : key === 'baseElevation'
                          ? { whole: { min: 0, max: 24 } }
                          : 'number',
                );
            }
        });
    });

    it('gives every type a help and a KI-Leitfaden of its own', () => {
        const helps = PLACEABLE_TYPES.map(name => listEntry(catalogType(infos.get(name)!, I18N_PREFIX)).help);
        const guides = PLACEABLE_TYPES.map(
            name => guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label,
        );

        expect(new Set(helps).size).toBe(PLACEABLE_TYPES.length);
        expect(new Set(guides).size).toBe(PLACEABLE_TYPES.length);
    });

    describe.each(Object.keys(ORDER_TYPES) as WidgetName[])('%s: an order, not a widget a person edits', name => {
        /** The described fields that store a value. */
        const namedFields = (): DescribedField[] =>
            describedFields(infos.get(name)!, I18N_PREFIX).filter(field => field.name !== undefined);

        /** Data an order may hold: none, what the assistant sets, and anything under every field name. */
        const dataSets = (): Record<string, unknown>[] => {
            const withEvery = (valueOf: (field: DescribedField) => unknown): Record<string, unknown> =>
                Object.fromEntries(namedFields().map(field => [field.name!, valueOf(field)]));
            return [
                {},
                // What the host stores for an insert without data (`AiChat/aiTools.ts` add_widget).
                { bindings: [] },
                withEvery(field => field.options?.[0] ?? 'set by the assistant'),
                ...[true, false, 0, 1, '', 'anything', null, [], {}].map(value => ({
                    ...withEvery(() => value),
                    notAField: value,
                    bindings: [],
                })),
            ];
        };

        it('shows nothing in the attribute panel: every group and every field is hidden for empty, set and any data', () => {
            const info = infos.get(name)!;
            const shown = dataSets().flatMap(data => [
                ...(info.visAttrs ?? [])
                    .filter(group => !isHiddenFor(group, data))
                    .map(group => `group ${group.name} for ${JSON.stringify(data)}`),
                ...namedFields()
                    .filter(field => !isHiddenFor(declarationOf(info, field.name!).field, data))
                    .map(field => `${field.name} for ${JSON.stringify(data)}`),
            ]);

            expect(namedFields().length).toBeGreaterThan(1);
            expect(shown).toEqual([]);
        });

        it('has no default: only what the assistant sets changes something', () => {
            const info = infos.get(name)!;
            const defaults = describedFields(info, I18N_PREFIX)
                .filter(field => field.default !== undefined)
                .map(field => `${field.name}: ${JSON.stringify(field.default)}`);

            expect(defaults).toEqual([]);
            expect(paletteInsertData(info.visAttrs ?? [])).toEqual({});
        });
    });

    describe('the settings of a Theme-Auftrag, as the type description shows them', () => {
        /** The described fields of the order without its KI-Leitfaden. */
        const settings = (): DescribedField[] =>
            describedFields(infos.get('ThemeConfigWizard')!, I18N_PREFIX).filter(field => field.type !== 'help');
        const setting = (fieldName: string): DescribedField | undefined =>
            settings().find(field => field.name === fieldName);
        const text = (key: string): string => (en as Record<string, string>)[key];

        it('describes the colour mode as a selection of light and dark', () => {
            expect(setting('mode')).toEqual({
                name: 'mode',
                type: 'select',
                label: 'Color mode',
                options: ['light', 'dark'],
                default: undefined,
            });
        });

        it('describes one colour field for every colour of the studio’s register, under the studio’s label', () => {
            const colours = settings().filter(field => field.type === 'color');

            // A colour added to the register without a field of its own breaks the equality.
            expect(STUDIO_COLOR_FIELDS).toHaveLength(11);
            expect(colours.map(field => field.label)).toEqual(STUDIO_COLOR_FIELDS.map(field => text(field.labelKey)));
            expect(new Set(colours.map(field => field.name)).size).toBe(STUDIO_COLOR_FIELDS.length);
            expect(colours.every(field => field.options === undefined)).toBe(true);
        });

        it('offers exactly the presets of the studio to pick from', () => {
            expect(THEME_PRESETS).toHaveLength(20);
            expect(setting('preset')).toEqual({
                name: 'preset',
                type: 'select',
                label: 'Presets',
                options: THEME_PRESETS.map(preset => preset.id),
                default: undefined,
            });
        });

        it('offers exactly the entries of the studio’s font catalogue to pick from, by their names', () => {
            expect(setting('fontFamily')).toEqual({
                name: 'fontFamily',
                type: 'select',
                label: 'Font family',
                options: FONT_CATALOGUE.map(font => font.label),
                default: undefined,
            });
            expect(new Set(FONT_CATALOGUE.map(font => font.label)).size).toBe(FONT_CATALOGUE.length);
        });

        it('describes the reset as a switch, and font size, corner radius and spacing as numbers in px', () => {
            expect(setting('reset')).toEqual({
                name: 'reset',
                type: 'checkbox',
                label: 'Reset all to default',
                options: undefined,
                default: undefined,
            });
            expect(
                ['fontSize', 'cornerRadius', 'spacing'].map(fieldName => {
                    const field = setting(fieldName);
                    return [field?.name, field?.type, field?.label];
                }),
            ).toEqual([
                ['fontSize', 'number', 'Base font size (px)'],
                ['cornerRadius', 'number', 'Border radius (px)'],
                ['spacing', 'number', 'Spacing unit (px)'],
            ]);
        });

        // ADR-0126 no. 4: the Flächenmaterial under the labels of the studio's switch and sliders.
        it('describes the Flächenmaterial as a pick of opaque or glass, opacity in % and blur in px', () => {
            expect(setting('surfaceMaterial')).toEqual({
                name: 'surfaceMaterial',
                type: 'select',
                label: 'Surface material',
                options: ['opaque', 'glass'],
                default: undefined,
            });
            expect(
                ['glassOpacity', 'glassBlur'].map(fieldName => {
                    const field = setting(fieldName);
                    return [field?.name, field?.type, field?.label];
                }),
            ).toEqual([
                ['glassOpacity', 'number', 'Opacity (%)'],
                ['glassBlur', 'number', 'Blur (px)'],
            ]);
        });

        it('describes nothing else: reset, preset, mode, eleven colours, font, size, radius, spacing, Flächenmaterial, eight Rahmenvorgaben', () => {
            const names = settings().map(field => field.name);

            // The names are what an order's data is keyed by: the wiki and every stored example use them.
            expect(names).toEqual([
                'reset',
                'preset',
                'mode',
                'primary',
                'secondary',
                'error',
                'warning',
                'info',
                'success',
                'textPrimary',
                'textSecondary',
                'backgroundDefault',
                'backgroundPaper',
                'divider',
                'fontFamily',
                'fontSize',
                'cornerRadius',
                'spacing',
                'surfaceMaterial',
                'glassOpacity',
                'glassBlur',
                'noHeader',
                'noHeaderIcon',
                'noFooter',
                'noCard',
                'outlined',
                'outlinedFrame',
                'basePadding',
                'baseElevation',
            ]);
            expect(names).toHaveLength(3 + STUDIO_COLOR_FIELDS.length + 4 + 3 + 8);
        });
    });

    // ADR-0117: a widget's frame settings have no default, so vis-2 stores nothing and they erben;
    // the order sets the Rahmenvorgaben under the same names (addendum ADR-0115).
    describe('ticket 07: the Widget-Rahmen in the assistant’s view', () => {
        /** The frame settings a widget's type description shows, by name. */
        const frameFieldsOf = (name: WidgetName): DescribedField[] =>
            describedFields(infos.get(name)!, I18N_PREFIX).filter(field =>
                (WIDGET_FRAME_KEYS as readonly (string | undefined)[]).includes(field.name),
            );

        it.each(PLACEABLE_WIDGETS)('%s describes the eight frame settings, none with a default', name => {
            const fields = frameFieldsOf(name);

            expect(fields.map(field => field.name).sort()).toEqual([...WIDGET_FRAME_KEYS].sort());
            expect(fields.filter(field => field.default !== undefined).map(field => field.name)).toEqual([]);
            expect(Object.keys(paletteInsertData(infos.get(name)!.visAttrs ?? []))).not.toEqual(
                expect.arrayContaining([expect.stringMatching(/^(noCard|basePadding|baseElevation)$/)]),
            );
        });

        /**
         * Widgets whose KI-Leitfaden still names a frame setting their panel hides (written before the
         * rule below; the 13 collection widgets stay unchanged): ECharts hides `noHeaderIcon`.
         */
        const GUIDE_NAMES_HIDDEN_FRAME_SETTINGS: readonly WidgetName[] = ['EchartsCollectionWidget'];

        /**
         * The frame settings a widget's KI-Leitfaden names: those its panel shows — a setting hidden
         * in every state does nothing on this type (the Raumthermostat's frame shows no corner icon).
         */
        const guideFrameKeysOf = (name: WidgetName): string[] =>
            GUIDE_NAMES_HIDDEN_FRAME_SETTINGS.includes(name)
                ? [...WIDGET_FRAME_KEYS]
                : WIDGET_FRAME_KEYS.filter(key => !isHiddenFor(declarationOf(infos.get(name)!, key).field, {}));

        /** The frame settings as a KI-Leitfaden lists them: quoted, the last one after „and“. */
        const frameListOf = (keys: readonly string[]): string =>
            `${keys
                .slice(0, -1)
                .map(key => `"${key}"`)
                .join(', ')} and "${keys[keys.length - 1]}"`;

        /** The sentence of a widget's KI-Leitfaden that names the frame settings. */
        const frameSentenceOf = (name: WidgetName): string[] =>
            sentencesOf(guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '').filter(
                sentence => sentence.includes(`Set the frame fields ${frameListOf(guideFrameKeysOf(name))} only`),
            );

        it.each(PLACEABLE_WIDGETS)(
            '%s: its KI-Leitfaden names the frame settings it shows, to set only on an explicit request for this widget',
            name => {
                const sentences = frameSentenceOf(name);
                const named = WIDGET_FRAME_KEYS.filter(key =>
                    guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label?.includes(`"${key}"`),
                );

                expect(sentences).toHaveLength(1);
                expect(sentences[0]).toContain('only when the user explicitly asks for them on this widget');
                expect(sentences[0]).toContain('follow the theme');
                expect(named).toEqual(guideFrameKeysOf(name));
            },
        );

        it('words the frame sentence alike in every widget’s KI-Leitfaden, apart from the settings it names', () => {
            const withoutList = PLACEABLE_WIDGETS.flatMap(name =>
                frameSentenceOf(name).map(sentence => sentence.replace(frameListOf(guideFrameKeysOf(name)), '…')),
            );

            expect(new Set(withoutList).size).toBe(1);
        });

        /** The number of on/off fields as the KI-Leitfaden writes it. */
        const COUNT_WORDS: Readonly<Record<number, string>> = { 5: 'five', 6: 'six' };

        // The type description shows the frame settings as custom fields without a default (the
        // Erb-Adapter, ticket 05): the KI-Leitfaden names the values an explicit request sets.
        // The ranges are the one table's (core/theme/widgetFrame): a changed bound turns this red instead
        // of leaving the hand-kept sentence behind (ADR-0117 addendum, decision 6).
        it.each(PLACEABLE_WIDGETS)(
            'ticket 05: %s: its KI-Leitfaden names the format of the frame settings for an explicit request',
            name => {
                const sentences = sentencesOf(
                    guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '',
                );
                const format = sentences.filter(sentence => sentence.includes('"basePadding" a number'));
                const { basePadding: padding, baseElevation: elevation } = WIDGET_FRAME_SETTINGS;

                const onOff = guideFrameKeysOf(name).filter(
                    key => WIDGET_FRAME_SETTINGS[key as keyof typeof WIDGET_FRAME_SETTINGS].kind === 'boolean',
                ).length;

                expect(format).toHaveLength(1);
                expect(format[0]).toContain(
                    `the ${COUNT_WORDS[onOff]} on/off fields take true or false as their names say`,
                );
                expect(format[0]).toContain(`"basePadding" a number from ${padding.min} to ${padding.max}`);
                expect(format[0]).toContain(`"baseElevation" a whole number from ${elevation.min} to ${elevation.max}`);
                // It follows the sentence that names all eight and says that unset means the theme.
                expect(sentences[sentences.indexOf(format[0]) - 1]).toBe(frameSentenceOf(name)[0]);
            },
        );

        it.each(Object.keys(ORDER_TYPES) as WidgetName[])(
            '%s describes each Rahmenvorgabe like the widget field it stands in for: name, type and label',
            name => {
                const settings = describedFields(infos.get(name)!, I18N_PREFIX).filter(field =>
                    (WIDGET_FRAME_KEYS as readonly (string | undefined)[]).includes(field.name),
                );
                const widgetField = (key: string): DescribedField | undefined =>
                    frameFieldsOf('StateCollectionWidget').find(field => field.name === key);

                expect(settings.map(field => field.name)).toEqual([...WIDGET_FRAME_KEYS]);
                for (const setting of settings) {
                    const { kind } = WIDGET_FRAME_SETTINGS[setting.name as keyof typeof WIDGET_FRAME_SETTINGS];
                    expect(setting.type, setting.name).toBe(kind === 'boolean' ? 'checkbox' : 'number');
                    expect(setting.label, setting.name).toBe(widgetField(setting.name!)?.label);
                    expect(setting.default, setting.name).toBeUndefined();
                }
            },
        );
    });

    it('lists only UI-only exceptions that some widget still has', () => {
        const names = [...infos.values()].flatMap(info =>
            describedFields(info, I18N_PREFIX).flatMap(field =>
                field.type === 'custom' && field.name ? [field.name] : [],
            ),
        );
        const stale = UI_ONLY_CUSTOM_FIELDS.filter(entry =>
            entry.name.endsWith(':') ? !names.some(n => n.startsWith(entry.name)) : !names.includes(entry.name),
        ).map(entry => entry.name);

        expect(stale).toEqual([]);
    });
});

describe('the hidden base fields of the house types in the assistant’s view (ADR-0121 Nachtrag 2026-11-28)', () => {
    it.each([
        'HeatingRoomOverviewCollectionWidget',
        'HeatingFloorCollectionWidget',
        'HeatingServiceMessagesCollectionWidget',
    ] as const)('%s: names only the counter, a label that fits every Bedeutung of every subset', name => {
        const subset = name === 'HeatingServiceMessagesCollectionWidget' ? DEVICE : ROOM_THERMOSTAT;
        const labels = describedFields(infos.get(name)!, I18N_PREFIX)
            .filter(field => (subset.meanings as readonly (string | undefined)[]).includes(field.name))
            .map(field => field.label ?? '');
        const quoted = new Set(labels.flatMap(label => [...label.matchAll(/"([^"]*)"/g)].map(match => match[1])));

        expect(labels).toHaveLength(subset.meanings.length);
        expect([...quoted]).toEqual(['eintragAnzahl']);
    });
});

describe('Raumthermostat: valve list and operating mode in the assistant’s view', () => {
    const name: WidgetName = 'HeatingThermostatCollectionWidget';
    const fieldIn = (language: Translate, field: string): DescribedField | undefined =>
        describedFields(infos.get(name)!, I18N_PREFIX, language).find(one => one.name === field);

    it('tells the assistant at the hidden base field "ventil" to leave it empty and where the valves go', () => {
        const label = fieldIn(t, 'ventil')?.label ?? '';

        expect(label).toContain('leave it empty');
        expect(label).toContain('"ventil1"');
        expect(label).toContain('"ventilAnzahl"');
    });

    it('says the same in the KI-Leitfaden', () => {
        const guide = guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';

        expect(guide).toContain('"ventil1", "ventil2" and so on, with their number in "ventilAnzahl"');
        expect(guide).toContain('the base field "ventil" itself stays empty');
    });

    it('names the operating-mode pair as recognition binds it (installation extract and neutral pair device)', () => {
        const guide = guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';
        const entry = ROLE_TABLE.find(one => one.pair)!;
        const { objects } = heatingTestDevices('');
        /** Partner and pair as recognition and its pair rule find them on a device: the last segments of their ids. */
        const pairOn = (device: string): { partner: string[]; paired: string[]; meaning?: string } => {
            const states = Object.values(objects).filter(
                object => object.type === 'state' && object._id.startsWith(`${device}.`),
            );
            const partners = states.filter(
                state => recogniseState(state, objects[parentIdOf(state._id)])?.meaning === entry.meaning,
            );
            const pair = partners.length === 1 ? recognisePair(entry.meaning, partners[0], states) : undefined;
            return {
                partner: partners.map(state => state._id),
                paired: pair?.states.map(state => state._id) ?? [],
                meaning: pair?.meaning,
            };
        };
        const hint = (meaning: string): string | undefined => HINT_TABLE.find(one => one.meaning === meaning)?.name;
        const wth2 = `${ANLAGE_WTH2.id}.1`;

        // The installation extract (HmIP-WTH-2): the rule finds the hint table's pair without it.
        expect(pairOn(ANLAGE_WTH2.id)).toEqual({
            partner: [`${wth2}.${hint('betriebsart')}`],
            paired: [`${wth2}.${hint('betriebsartSetzen')}`],
            meaning: 'betriebsartSetzen',
        });
        expect(pairOn(NEUTRAL_PAIR_DEVICE.id)).toEqual({
            partner: [NEUTRAL_PAIR_DEVICE.binding.betriebsart],
            paired: [NEUTRAL_PAIR_DEVICE.binding.betriebsartSetzen],
            meaning: 'betriebsartSetzen',
        });
        expect(guide).toContain(`take the state with the role "${entry.roles[0]}" as "${entry.meaning}"`);
        expect(guide).toContain(
            `as "${entry.pair}" a further writable state of the same channel whose value list ("states") equals that of "${entry.meaning}", whatever its role`,
        );
    });

    it.each(LANGUAGE_FILES)('words the base field for the assistant in English in %s, like the KI-Leitfaden', file => {
        expect(fieldIn(translatorOf(readLanguage(file)), 'ventil')?.label).toBe(fieldIn(t, 'ventil')?.label);
    });
});

/**
 * The quoted words of a text, without the values of an example (a quoted word right after `": `): keys, and
 * the few values a KI-Leitfaden names in prose.
 */
const quotedOf = (text: string): string[] =>
    [...text.matchAll(/"([^"]*)"/g)]
        .filter(match => !text.slice(0, match.index).endsWith('": '))
        .map(match => match[1]);

/** The heating types (the second `common.visWidgets` entry). */
type HeatingType = Extract<WidgetName, (typeof heatingWidgets)[number]>;

/** The keys of valve n where the valves belong to no list entry: its id, object and Ventilzustand. */
const singleValveKeys = (n: number): string[] => [
    valveKeys(n).field,
    valveKeys(n).object,
    ...VALVE_NUMBERED_LIST.optionalKeysOf!(n),
];

/** What the KI-Leitfaden of a heating type binds (ADR-0121 Nachtrag 2026-11-28). */
interface GuideScheme {
    /** The subset whose Bedeutungen it names by their base field. */
    readonly subset: MeaningSubset;
    /**
     * The keys it stores under number n, as its lists name them: entry n (house types), valve n
     * with its Ventilzustand, and — Fußbodenheizung — circuit n with its label.
     */
    readonly numbered: (n: number) => readonly string[];
    /** Whether its entries are numbered: a house type, counted by `eintragAnzahl`. */
    readonly entries: boolean;
    /** Whether it reads the Ventilzustand of its valves (the Verlauf draws only their level). */
    readonly valveStates: boolean;
}

/** Each heating type's scheme. */
const GUIDE_SCHEMES: Readonly<Record<HeatingType, GuideScheme>> = {
    HeatingThermostatCollectionWidget: {
        subset: ROOM_THERMOSTAT,
        numbered: singleValveKeys,
        entries: false,
        valveStates: true,
    },
    HeatingRoomOverviewCollectionWidget: {
        subset: ROOM_THERMOSTAT,
        numbered: n => [
            ...entryListDeclarationOf(ROOM_THERMOSTAT).list.keysOf(n),
            ...VALVE_NUMBERED_LIST.keysOf(n),
            ...VALVE_NUMBERED_LIST.optionalKeysOf!(n),
        ],
        entries: true,
        valveStates: true,
    },
    HeatingFloorCollectionWidget: {
        subset: ROOM_THERMOSTAT,
        numbered: n => [
            ...entryListDeclarationOf(ROOM_THERMOSTAT).list.keysOf(n),
            ...CIRCUIT_LIST.keysOf(n),
            ...CIRCUIT_LIST.optionalKeysOf!(n),
        ],
        entries: true,
        valveStates: true,
    },
    HeatingBoostHolidayCollectionWidget: {
        subset: BOOST_HOLIDAY,
        numbered: singleValveKeys,
        entries: false,
        valveStates: true,
    },
    HeatingHistoryCollectionWidget: {
        subset: HISTORY,
        numbered: singleValveKeys,
        entries: false,
        valveStates: false,
    },
    HeatingDeviceStatusCollectionWidget: {
        subset: DEVICE,
        numbered: singleValveKeys,
        entries: false,
        valveStates: true,
    },
    HeatingServiceMessagesCollectionWidget: {
        subset: DEVICE,
        numbered: n => [
            ...entryListDeclarationOf(DEVICE).list.keysOf(n),
            ...VALVE_NUMBERED_LIST.keysOf(n),
            ...VALVE_NUMBERED_LIST.optionalKeysOf!(n),
        ],
        entries: true,
        valveStates: true,
    },
};

describe.each(Object.keys(GUIDE_SCHEMES) as HeatingType[])(
    '%s: its KI-Leitfaden against its fields and the numbering scheme (ADR-0121 Nachtrag 2026-11-28)',
    name => {
        const scheme = GUIDE_SCHEMES[name];
        const described = (): DescribedField[] => describedFields(infos.get(name)!, I18N_PREFIX);
        const guide = (): string => guideFieldsOf(described())[0]?.label ?? '';
        /** What the assistant reads about the keys: the guide and the labels of the hidden base fields. */
        const texts = (): string[] => {
            const bases = new Set<string>([...scheme.subset.meanings, VALVE_LIST.field, VALVE_STATE.field]);
            return [
                guide(),
                ...described()
                    .filter(field => bases.has(field.name ?? ''))
                    .map(field => field.label ?? ''),
            ];
        };
        /**
         * Whether a quoted word is a key the type stores: declared, or numbered after a declared base
         * with the number before any suffix (`soll1`, `ventil1Zone`) as its lists store it.
         */
        const isStoredKey = (word: string): boolean => {
            const declared = new Set(described().map(field => field.name));
            if (declared.has(word)) {
                return true;
            }
            const numbered = /^([a-z][a-zA-Z]*?)(\d{1,2})(?:[A-Z][a-zA-Z]*)?$/.exec(word);
            return (
                numbered !== null && declared.has(numbered[1]) && scheme.numbered(Number(numbered[2])).includes(word)
            );
        };
        /**
         * The values the guide names in prose: the set ID, type ids, option values, the roles the
         * recognition binds, the suffix of the value mappings, and the value list of an ioBroker
         * object (`common.states`).
         */
        const proseValues = (): Set<unknown> =>
            new Set([
                infos.get(name)!.visSet,
                ...[...infos.values()].map(info => info.id),
                ...described().flatMap(field => field.options ?? []),
                ...ROLE_TABLE.flatMap(entry => entry.roles),
                meaningKeys('soll').mapping.slice('soll'.length),
                'states',
            ]);
        const main = scheme.subset.main;

        it('names only keys it stores: declared, or numbered after a declared base', () => {
            const words = texts().flatMap(quotedOf);
            const values = proseValues();

            expect(words.filter(word => !isStoredKey(word) && !values.has(word))).toEqual([]);
        });

        it('names every Bedeutung of its subset by its base field', () => {
            const words = new Set(quotedOf(guide()));

            expect(scheme.subset.meanings.filter(meaning => !words.has(meaning))).toEqual([]);
        });

        it('names the set ID literally', () => {
            expect(guide()).toContain(`"${infos.get(name)!.visSet}"`);
        });

        it('leaves the mappings to the Lese-Naht and the prefill to the editor', () => {
            expect(guide()).toContain('Leave the value mappings (the fields ending in "Zuordnung") empty');
            expect(guide()).toContain(
                'but only in the editor: data written without it sets every state ID it needs itself',
            );
        });

        it('stores the valves as a numbered list, with their Ventilzustand where the type reads it', () => {
            const words = quotedOf(guide());

            expect(words).toEqual(expect.arrayContaining(['ventil1', 'ventilAnzahl']));
            if (scheme.valveStates) {
                expect(words).toEqual(expect.arrayContaining(['ventilZustand1', 'ventilZustand2']));
                expect(guide()).toContain('the base field "ventilZustand" stays empty');
            } else {
                expect(guide()).not.toContain('ventilZustand');
            }
        });

        it.runIf(scheme.entries)(
            'numbers its entries: counter, main Bedeutung, name and second line of entry n',
            () => {
                const words = quotedOf(guide());

                expect(words).toEqual(
                    expect.arrayContaining(['eintragAnzahl', `${main}1`, 'bezeichnung1', 'unterzeile1', 'ventil1Zone']),
                );
            },
        );

        it.runIf(scheme.subset.meanings.includes('betriebsartSetzen'))(
            'names the operating-mode pair as recognition binds it',
            () => {
                const entry = ROLE_TABLE.find(one => one.pair)!;

                expect(guide()).toContain(`take the state with the role "${entry.roles[0]}" as "${entry.meaning}"`);
                expect(guide()).toContain(
                    `as "${entry.pair}" a further writable state of the same channel whose value list ("states") equals that of "${entry.meaning}", whatever its role`,
                );
            },
        );

        // The hint table leaves HmIP DURATION_VALUE out; the guide says so too (ADR-0120 Nachtrag 2026-11-30).
        it.runIf(scheme.subset.meanings.includes('boostDauer'))(
            'binds the Boost-Dauer only to a real boost duration, never to the duration of a time-limited set point',
            () => {
                expect(guide()).toContain(
                    'Bind "boostDauer" only to a real boost duration, never to the duration of a time-limited set point (on HmIP DURATION_VALUE)',
                );
            },
        );

        it('keeps the Homematic-Zusatz off unless the user asks for it, the Suchbereich empty unless named', () => {
            const declares = (field: string): boolean => described().some(one => one.name === field);
            if (!declares(CENTRAL_SWITCH)) {
                expect(guide()).not.toContain(CENTRAL_SWITCH);
                return;
            }
            const example = aiGuideExampleOf(`${infos.get(name)!.visWidgetLabel}_ai_guide`, key => key);

            expect(guide()).toContain(`"${CENTRAL_SWITCH}" stays unset unless the user asks for`);
            expect(guide()).toContain(`set "${CENTRAL_SWITCH}" to true`);
            expect(Object.keys(example)).not.toContain(CENTRAL_SWITCH);
            expect(guide().includes(`"${SEARCH_RANGE}" stays empty unless the user names`)).toBe(
                declares(SEARCH_RANGE),
            );
            expect(Object.keys(example)).not.toContain(SEARCH_RANGE);
        });
    },
);

/**
 * The Nummernliste of a date-and-time type: its entries' keys reach the assistant through the KI-Leitfaden alone,
 * since the panel shows them in detail hulls (`eintrag:…`), notes of the editor.
 */
interface DateTimeList {
    readonly list: NumberedList;
    /** The fields of entry n, as the detail hull declares them. */
    readonly fieldsOf: (n: number) => readonly { name?: string; options?: unknown }[];
    /** The fields the guide names for entry 2 as well, by their key of entry 1: the numbering reads on. */
    readonly second: readonly string[];
}

const DATETIME_LISTS: Partial<Record<(typeof datetimeWidgets)[number], DateTimeList>> = {
    DateTimePointsCollectionWidget: {
        list: POINT_LIST,
        fieldsOf: pointFieldsOf,
        second: ['bezeichnung1', 'datenpunkt1'],
    },
    DateTimeWorldClockCollectionWidget: {
        list: PLACE_LIST,
        fieldsOf: PLACE_FIELDS,
        second: ['bezeichnung1', 'zeitzone1'],
    },
};

/** The stored values of a choice, as the type description lists them. */
const optionValuesOf = (field: { options?: unknown }): unknown[] =>
    Array.isArray(field.options)
        ? field.options.map(option => (typeof option === 'string' ? option : (option as { value: unknown }).value))
        : [];

// The type description tells the assistant a field's name, its label and, of a choice, the stored values alone:
// what they mean it learns from the KI-Leitfaden.
describe.each(datetimeWidgets)('%s: its KI-Leitfaden explains the fields', name => {
    const guide = (): string => guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';
    /** The fields of the type's own groups that store something. */
    const ownFields = (): DescribedField[] =>
        describedFields(
            { ...infos.get(name)!, visAttrs: infos.get(name)!.visAttrs.filter(group => group.name !== 'common') },
            I18N_PREFIX,
        ).filter(field => field.name && !isUiOnlyCustomField(field.name));

    it('names every field that stores something', () => {
        const words = new Set(quotedOf(guide()));

        expect(ownFields().length).toBeGreaterThan(0);
        expect(
            ownFields()
                .filter(field => !words.has(field.name!))
                .map(field => field.name),
        ).toEqual([]);
    });

    it('explains the stored values of every choice in the sentence that names its field', () => {
        const sentences = sentencesOf(guide()).map(sentence => new Set(quotedOf(sentence)));
        const unexplained = ownFields()
            .filter(field => field.options)
            .filter(
                field =>
                    !sentences.some(words => [field.name, ...field.options!].every(word => words.has(word as string))),
            )
            .map(field => field.name);

        expect(unexplained).toEqual([]);
    });

    it('names only keys the type has and values they hold', () => {
        const info = infos.get(name)!;
        const described = describedFields(info, I18N_PREFIX);
        const list = DATETIME_LISTS[name];
        const known = new Set<unknown>([
            info.visSet,
            ...described.flatMap(field => [field.name, ...(field.options ?? [])]),
            ...(list ? Array.from({ length: list.list.max }, (_, index) => list.list.keysOf(index + 1)).flat() : []),
            ...(list ? list.fieldsOf(1).flatMap(optionValuesOf) : []),
        ]);

        expect(quotedOf(guide()).filter(word => !known.has(word))).toEqual([]);
        expect(guide()).toContain(`the widget set "${info.visSet}"`);
    });

    it('names its counter, every key of the first entry of its Nummernliste, and numbers on with the second', () => {
        const list = DATETIME_LISTS[name];
        const words = new Set(quotedOf(guide()));
        const first = list?.list.keysOf(1) ?? [];
        const second = (list?.second ?? []).map(key => list!.list.keysOf(2)[first.indexOf(key)]);

        expect(second.every(Boolean)).toBe(true);
        expect([list?.list.counter, ...first, ...second].filter(key => key && !words.has(key))).toEqual([]);
    });

    it('explains the stored values of every choice of an entry in the sentence that names it for entry 1', () => {
        const sentences = sentencesOf(guide()).map(sentence => new Set(quotedOf(sentence)));
        const unexplained = (DATETIME_LISTS[name]?.fieldsOf(1) ?? [])
            .filter(field => optionValuesOf(field).length > 0)
            .filter(
                field =>
                    !sentences.some(words =>
                        [field.name, ...optionValuesOf(field)].every(word => words.has(word as string)),
                    ),
            )
            .map(field => field.name);

        expect(unexplained).toEqual([]);
    });

    // Termine are private (ADR-0130): the example is the assistant's model, so it binds none.
    it('leaves the appointments empty unless the user names their source, and binds nothing in its example', () => {
        const example = aiGuideExampleOf(`${infos.get(name)!.visWidgetLabel}_ai_guide`, key => key);
        const ids = ownFields()
            .filter(field => field.type === 'id')
            .map(field => field.name!);
        // A type without appointments has nothing to keep private.
        expect(guide().includes('"termine" stays empty unless the user names where they come from')).toBe(
            ids.includes('termine'),
        );
        expect(Object.keys(example).filter(key => ids.includes(key))).toEqual([]);
    });
});

// The devices of the house set stand in the device list of the installation, which the assistant never writes
// (ADR-0147): its KI-Leitfaden sends the user to the window that does.
describe.each(houseWidgets)('%s: its KI-Leitfaden sends the user to „Haus einrichten“', name => {
    const guide = (): string => guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';

    it('says that it takes no state ID, and that the devices belong into the window', () => {
        expect(guide()).toContain('It needs no state ID and takes none');
        expect(guide()).toContain('one device list for the whole installation');
        expect(guide()).toMatch(/Never look for devices for it(?: and|,) never write that list/);
        expect(guide()).toContain('opened from the attributes of this widget');
        expect(guide()).toContain(`"${en.house_setup}"`);
        // What it shows until then: the garden may be missing in a house that is set up.
        const until = name === 'HouseGardenCollectionWidget' ? en.house_kein_garten : en.house_nicht_eingerichtet;
        expect(guide()).toContain(`"${until}"`);
    });

    it('names every field of its own, and quotes nothing but keys, values and texts of the interface', () => {
        const info = infos.get(name)!;
        const described = describedFields(info, I18N_PREFIX);
        const own = describedFields(
            { ...info, visAttrs: info.visAttrs.filter(group => group.name !== 'common') },
            I18N_PREFIX,
        ).filter(field => field.name && field.type !== 'custom');
        const words = quotedOf(guide());
        const known = new Set<unknown>([
            info.visSet,
            ...described.flatMap(field => [field.name, ...(field.options ?? [])]),
            ...Object.values(en),
            // What the field of the room must not be given.
            'enum.rooms.kitchen',
        ]);

        expect(own.length).toBeGreaterThan(0);
        expect(own.map(field => field.name).filter(field => !words.includes(field!))).toEqual([]);
        expect(words.filter(word => !known.has(word))).toEqual([]);
        expect(guide()).toContain(`the widget set "${info.visSet}"`);
    });
});

// Spec „KI“: what the KI-Leitfaden of the Zeitpunkte and of the Weltzeit says besides the fields.
describe('the KI-Leitfaden of the Zeitpunkte and of the Weltzeit beyond their fields', () => {
    const guideOf = (name: WidgetName): string =>
        guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';

    describe('Zeitpunkte', () => {
        const guide = (): string => guideOf('DateTimePointsCollectionWidget');

        it('leaves Deutung, form, comment and unit to the Lese-Naht, which derives them from the object', () => {
            expect(guide()).toContain(
                '"deutung1", "form1", "ausKommentar1" and "einheit1" may be left out: the widget then reads them from the object of the state as picking the state in the editor would have stored them',
            );
        });

        it('says which clock „since“ counts from, and when to take the server', () => {
            expect(guide()).toContain(
                '"aenderung" and "aktualisierung" count from the clock of the process that wrote the state; set "zeitquelle" to "server" when the clock of the device may be wrong',
            );
        });

        it('keeps the seconds for one running countdown', () => {
            expect(guide()).toContain(
                'Seconds show only with "aufloesung1" "sekunden", meant for one running countdown',
            );
        });

        it('says that counting on widens the value column', () => {
            expect(guide()).toContain('"nachAblauf1" "weiter" makes the value column wider than "fertig"');
        });
    });

    describe('Weltzeit', () => {
        const guide = (): string => guideOf('DateTimeWorldClockCollectionWidget');

        it('needs no state ID, and a place zone is a fixed full IANA name', () => {
            expect(guide()).toContain('It needs no state ID');
            expect(guide()).toContain(
                'the full IANA name of the time zone of place 2 such as Asia/Tokyo, never a state ID',
            );
        });

        it('has no home line', () => {
            expect(guide()).toContain('There is no home line');
        });

        it('takes day and night from the principal place of the zone, without a location', () => {
            expect(guide()).toContain(
                'Day and night follow the principal place of the time zone; there is no location to set',
            );
        });

        it('shows no seconds and no date', () => {
            expect(guide()).toContain('It shows no seconds and no date');
        });
    });
});

// Spec „KI“: what the KI-Leitfaden of the Wecker, the Zeitraum and the Kalender says besides the fields — the types
// that write. The host's assistant only places and changes widgets; it writes no state.
describe('the KI-Leitfaden of the Wecker, the Zeitraum and the Kalender beyond their fields', () => {
    const guideOf = (name: WidgetName): string =>
        guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';
    /** The names of the family's Stellwerte (ADR-0142 no. 2). */
    const STELLWERT_NAMES: readonly string[] = ['tageszeit', 'wochentage', 'aktiv', 'von', 'bis', 'datum'];
    /** The id fields of a type that are Stellwerte. */
    const stellwerteOf = (name: WidgetName): string[] =>
        describedFields(infos.get(name)!, I18N_PREFIX)
            .filter(field => field.type === 'id' && STELLWERT_NAMES.includes(field.name!))
            .map(field => field.name!);
    /** The sentences of a guide that name every one of the keys. */
    const sentencesNaming = (guide: string, keys: readonly string[]): string[] =>
        sentencesOf(guide).filter(sentence => keys.every(key => quotedOf(sentence).includes(key)));

    describe.each<[WidgetName, string[]]>([
        ['DateTimeAlarmCollectionWidget', ['tageszeit', 'wochentage', 'aktiv']],
        ['DateTimePeriodCollectionWidget', ['von', 'bis', 'wochentage', 'aktiv']],
        ['DateTimeCalendarCollectionWidget', ['datum']],
    ])('%s', (name, stellwerte) => {
        const guide = (): string => guideOf(name);

        it('binds its Stellwerte only to states meant to be set, and leaves them empty unless the user names them', () => {
            expect(stellwerteOf(name)).toEqual(stellwerte);
            const sentence = sentencesNaming(guide(), stellwerte).find(each =>
                each.includes('as soon as someone operates it'),
            );

            expect(sentence).toContain('unless the user names');
            expect(sentence).toContain('only to states that are meant to be set');
            expect(sentence).toContain('never to device states that mean something else');
        });

        it('says that the values live in the states, which the assistant cannot set', () => {
            expect(guide()).toMatch(/lives? in the states?, not in the widget, and cannot be set from here/);
        });

        it('leaves the forms to the Lese-Naht and sets them only for a format the user names', () => {
            const forms = describedFields(infos.get(name)!, I18N_PREFIX)
                .map(field => field.name!)
                .filter(key => stellwerte.some(stellwert => key === `${stellwert}Form`));
            const sentence = sentencesNaming(guide(), forms).find(each => each.includes('may be left out'));

            expect(forms.length).toBeGreaterThan(0);
            expect(sentence).toContain('as picking the state in the editor would have stored');
            expect(sentence).toContain('only when the user names a format');
        });

        it('says that „einfach“ shows without the controls and sets in the mini dialog', () => {
            expect(sentencesNaming(guide(), ['ansicht', 'einfach'])[0]).toContain('mini dialog');
            expect(sentencesNaming(guide(), ['onlyDisplay'])).not.toEqual([]);
        });

        it('types Aktiv as boolean or mixed and the Wochentage as a JSON list with 0 for Sunday', () => {
            if (stellwerte.includes('aktiv')) {
                expect(sentencesNaming(guide(), ['aktiv']).some(each => each.includes('boolean or mixed'))).toBe(true);
            }
            if (stellwerte.includes('wochentage')) {
                expect(
                    sentencesNaming(guide(), ['wochentage']).some(
                        each => each.includes('string, json or array') && /0 (for|=) Sunday/.test(each),
                    ),
                ).toBe(true);
            }
        });
    });

    it('Wecker: it only sets the alarm, holidays are not skipped, and alarmclock takes exactly the default', () => {
        const guide = guideOf('DateTimeAlarmCollectionWidget');

        expect(guide).toContain(
            'a script or an adapter has to trigger the alarm, and holidays or vacation are not skipped',
        );
        expect(guide).toContain('"HH:mm" (the default for a text or mixed state, exactly what alarmclock needs)');
    });

    it('Zeitraum: „art“ first, the Wochentage only with Tageszeiten, the Bis day counted in', () => {
        const guide = guideOf('DateTimePeriodCollectionWidget');

        expect(guide).toContain('Set "art" first');
        expect(sentencesNaming(guide, ['wochentage', 'tageszeiten'])[0]).toContain('only for');
        expect(guide).toContain('the Bis day counted in');
    });

    it('Kalender: only shows without „datum“, and its holiday calendar is the exact _calName', () => {
        const guide = guideOf('DateTimeCalendarCollectionWidget');

        expect(guide).toContain('without it a tap only shows the day');
        expect(guide).toContain('exactly as the list writes it in _calName');
    });

    // Spec „Größe und Anordnung“ and calendarPlan: Einfach keeps the sheet operable with the head line of the day, and
    // shows the KW column (where set) and the first row where they fit.
    it('Kalender: „einfach“ shows the sheet with the head line, and the calendar weeks and a first row where they fit', () => {
        const [einfach] = sentencesNaming(guideOf('DateTimeCalendarCollectionWidget'), ['ansicht', 'einfach']);

        expect(einfach).not.toContain('only the top line');
        expect(einfach).toContain(
            'the month sheet with the top line of the day details and, where they fit, the column of the calendar weeks if it is set and the first row of the day',
        );
        expect(einfach).toContain('a tap on a day still works there');
    });
});

/** The phrase of a KI-Leitfaden that names a start size: width × height in px. */
const START_SIZE_PHRASE = /start size of (\d+) × (\d+) px/g;

/** The start sizes a guide names, in the order it names them. */
const startSizesIn = (guide: string): MeasuredBox[] =>
    [...guide.matchAll(START_SIZE_PHRASE)].map(match => ({ width: Number(match[1]), height: Number(match[2]) }));

describe("the start size in the KI-Leitfaden of every widget family's type (ADR-0122 Nachtrag 2026-11-29)", () => {
    it('covers every type of every family', () => {
        expect([...starts.keys()].sort()).toEqual([...familyWidgets].sort());
    });

    describe.each(familyWidgets)('%s', name => {
        const startSize = (): MeasuredBox => starts.get(name)!.size;
        const guide = (): string => guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX))[0]?.label ?? '';

        it('names its start size once, width × height in px as its Start-Anordnung gives it', () => {
            expect(startSizesIn(guide())).toEqual([startSize()]);
        });

        it('turns red when the text and the constant part: a drifted text, a drifted constant', () => {
            const size = startSize();
            const drifted = guide().replace(`${size.width} × ${size.height}`, `${size.width + 8} × ${size.height}`);

            expect(drifted).not.toBe(guide());
            expect(startSizesIn(drifted)).not.toEqual([size]);
            expect(startSizesIn(guide())).not.toEqual([{ ...size, height: size.height + 8 }]);
        });

        it('starts at that size where the assistant inserts it without a size of its own', () => {
            const { width, height } = startSize();

            expect(infos.get(name)!.visDefaultStyle).toMatchObject({ width: `${width}px`, height: `${height}px` });
        });
    });
});

describe('Every language file: what the assistant and the palette read in each interface language', () => {
    describe.each(LANGUAGE_FILES)('%s', file => {
        const translate = translatorOf(readLanguage(file));

        it.each(PLACEABLE_TYPES)('%s: lists a translated help of one sentence and at most 120 characters', name => {
            const type = catalogType(infos.get(name)!, I18N_PREFIX);
            const help = listEntry(type, translate).help;

            // Translated: a text of the file, not the key the host would show for a miss.
            expect(help).toBeTruthy();
            expect(help).not.toBe(type.help);
            expect(sentencesOf(help!)).toHaveLength(1);
            expect(lengthOf(help!)).toBeLessThanOrEqual(HELP_MAX_LENGTH);
        });

        it.each(PLACEABLE_TYPES)('%s: describes the KI-Leitfaden with the English text', name => {
            const guideIn = (language: Translate): string | undefined =>
                guideFieldsOf(describedFields(infos.get(name)!, I18N_PREFIX, language))[0]?.label;

            expect(guideIn(t)).toBeTruthy();
            expect(guideIn(translate)).toBe(guideIn(t));
        });

        // The label is all the assistant reads of a field no person ever sees.
        it.each(Object.keys(ORDER_TYPES) as WidgetName[])('%s: describes every field with a translated label', name => {
            const info = infos.get(name)!;
            const untranslated = describedFields(info, I18N_PREFIX, translate)
                .filter(
                    field =>
                        !field.label || field.label === I18N_PREFIX + declarationOf(info, field.name!).field.label!,
                )
                .map(field => field.name);

            expect(untranslated).toEqual([]);
        });

        // A family's types may bind through hidden base fields (ADR-0121: the assistant sees only the declared
        // base fields); a label without its key reaches the assistant raw (and the host logs a miss).
        it.each(PLACEABLE_TYPES.filter(isFamilyWidget))(
            '%s: translates the label of every field that has one',
            name => {
                const info = infos.get(name)!;
                const untranslated = describedFields(info, I18N_PREFIX, translate)
                    .filter(
                        field =>
                            field.label !== undefined &&
                            field.label === I18N_PREFIX + declarationOf(info, field.name!).field.label!,
                    )
                    .map(field => field.name);

                expect(untranslated).toEqual([]);
            },
        );
    });
});

/**
 * The host's grid layout with its default cells (vis-2 `Vis/visGridLayout.ts` GRID_LAYOUT_DEFAULTS:
 * `rowHeight: 56`, `gridGap: 8`).
 */
const GRID_ROW_HEIGHT = 56;
const GRID_GAP = 8;

/**
 * The rows the host gives a widget type's style (`Vis/visGridLayout.ts` getRowSpan): `gridRows`,
 * else a px `height` rounded to cells, else `auto`. The assistant inserts with this style
 * (`AiChat/aiTools.ts` newWidgetStyle, no `visDefaultGrid`).
 */
const rowsOfStyle = (style: Record<string, unknown> | undefined): number | 'auto' => {
    if (style?.gridRows === 'auto') {
        return 'auto';
    }
    if (typeof style?.gridRows === 'number' && style.gridRows >= 1) {
        return Math.round(style.gridRows);
    }
    const raw = style?.height;
    const height = /^(\d+(?:\.\d+)?)(px)?$/.exec(
        typeof raw === 'number' || typeof raw === 'string' ? `${raw}`.trim() : '',
    );
    if (height && Number(height[1]) > 0) {
        return Math.max(1, Math.round((Number(height[1]) + GRID_GAP) / (GRID_ROW_HEIGHT + GRID_GAP)));
    }
    return 'auto';
};

/**
 * The rows a palette drop into a section gets (`Vis/visGridLayout.ts` getDefaultGridSpan):
 * `visDefaultGrid.rows`, else the rows of `visDefaultStyle`, kept within `minRows`/`maxRows`.
 */
const rowsOfPaletteDrop = (info: RxWidgetInfo): number | 'auto' => {
    const grid = info.visDefaultGrid;
    const rows = grid?.rows ?? rowsOfStyle(info.visDefaultStyle as Record<string, unknown>);
    if (rows === 'auto') {
        return 'auto';
    }
    return Math.max(Math.min(rows, grid?.maxRows ?? Infinity), grid?.minRows ?? 1);
};

/** The height of `n` grid rows: n cells and the gaps between them. */
const heightOfRows = (rows: number): number => rows * GRID_ROW_HEIGHT + (rows - 1) * GRID_GAP;

/** One line of MUI `body2` (0.875rem × 1.43): the header and the footer line of the frame. */
const BODY2_LINE = 20;

/**
 * A frame setting in the standard configuration: the definition's default, or — the frame settings
 * have none since ADR-0117 — the built-in standard an unset setting reads without a Rahmenvorgabe.
 */
const frameSettingOf = (info: RxWidgetInfo, key: WidgetFrameKey): unknown =>
    fieldDefaultOf(info, key) ?? WIDGET_FRAME_SETTINGS[key].standard;

/**
 * The frame around the control in the standard configuration (the defaults of the definition,
 * as a palette insert sets them, and the standard of the frame settings; with an OID its name
 * heads the frame and its value foots it): the card's inset (`Generic.wrapContent`,
 * `calc(100% - 8px)`), the header and the footer line (`CollectionBase`; their ± half padding
 * margins cancel out) and the base padding on both sides (MUI spacing: 8 px per unit).
 */
const frameHeightOf = (info: RxWidgetInfo): number =>
    (frameSettingOf(info, 'noCard') ? 0 : 8) +
    (frameSettingOf(info, 'noHeader') ? 0 : BODY2_LINE) +
    (frameSettingOf(info, 'noFooter') ? 0 : BODY2_LINE) +
    2 * 8 * Number(frameSettingOf(info, 'basePadding'));

/**
 * The least height the control of each widget of no family needs in its standard configuration, in px, with
 * the reason (MUI minimum heights; controls that scale with the Content-Box get the size at
 * which MUI draws them).
 */
const CONTROL_MIN_HEIGHT: Partial<Record<WidgetName, { px: number; reason: string }>> = {
    StateCollectionWidget: { px: 37, reason: 'MUI Button: 2 × 6 px padding + 24.5 px line' },
    SliderCollectionWidget: { px: 30, reason: 'MUI Slider: 4 px rail + 2 × 13 px padding' },
    InputCollectionWidget: {
        px: 29,
        reason: 'editing: TextField small standard, 1 px + 1.4375em (23 px) + 5 px; at rest a value line',
    },
    ButtonGroupCollectionWidget: { px: 37, reason: 'MUI Button: 2 × 6 px padding + 24.5 px line' },
    SwitchCollectionWidget: { px: 38, reason: 'MUI Switch (medium): 38 px root' },
    CheckboxCollectionWidget: { px: 42, reason: 'MUI Checkbox: 24 px icon + 2 × 9 px padding' },
    DialogCollectionWidget: { px: 37, reason: 'the opening card: one value line and its icon, button-sized' },
    SelectCollectionWidget: { px: 32, reason: 'MUI Select standard: 4 px + 1.4375em (23 px) + 5 px' },
    RadioGroupCollectionWidget: { px: 42, reason: 'MUI Radio: 24 px icon + 2 × 9 px padding' },
    GaugeCollectionWidget: { px: 42, reason: 'the canvas scales with the box; legible from a radio-sized dial' },
    Light2CollectionWidget: { px: 42, reason: 'the power IconButton: 26 px icon + 2 × 8 px padding' },
    JsonTableCollectionWidget: {
        px: 212,
        reason: 'standard density: 56 px header row + 3 data rows of 52 px, the rest scrolls',
    },
    EchartsCollectionWidget: {
        px: 220,
        reason: 'ECharts grid default margins (60 px above and below the plot) + a 100 px plot',
    },
};

/**
 * The least height a widget's content needs in its standard configuration, in px. The rule of a family's
 * type reads the box inside the Inhaltsabstand (ADR-0122 Nachtrag 2026-11-27): its Start-Anordnung's least
 * height (ADR-0122 Nachtrag 2026-11-30, K2) and the standard Inhaltsabstand in spacing units at the standard
 * 8 px, on both sides.
 */
const contentMinHeight = (name: WidgetName): number =>
    isFamilyWidget(name)
        ? starts.get(name)!.least.height + 2 * CONTENT_INSET.standard * 8
        : CONTROL_MIN_HEIGHT[name]!.px;

/** The least rows that hold a height. */
const rowsFor = (height: number): number => {
    let rows = 1;
    while (heightOfRows(rows) < height) {
        rows++;
    }
    return rows;
};

describe('Startspanne im Raster: each widget fits its rows in the standard configuration', () => {
    it('names the content height of every placeable widget', () => {
        expect([...Object.keys(CONTROL_MIN_HEIGHT), ...starts.keys()].sort()).toEqual([...PLACEABLE_WIDGETS].sort());
    });

    describe.each(PLACEABLE_WIDGETS)('%s', name => {
        const needed = (): number => rowsFor(frameHeightOf(infos.get(name)!) + contentMinHeight(name));

        it('gets enough rows from its default style where the assistant inserts it', () => {
            const rows = rowsOfStyle(infos.get(name)!.visDefaultStyle as Record<string, unknown>);

            expect(rows === 'auto' || rows >= needed(), `${rows} rows, ${needed()} needed`).toBe(true);
        });

        it('gets enough rows where the palette drops it into a section (visDefaultGrid consistent)', () => {
            const info = infos.get(name)!;
            const rows = rowsOfPaletteDrop(info);

            expect(rows === 'auto' || rows >= needed(), `${rows} rows, ${needed()} needed`).toBe(true);
            // A declared minimum for resizing stays within the start rows of both ways in.
            if (info.visDefaultGrid?.minRows !== undefined && rows !== 'auto') {
                expect(info.visDefaultGrid.minRows).toBeLessThanOrEqual(rows);
            }
        });
    });
});

// ADR-0139 Nachtrag 2026-12-08: the Tagesblick takes the Feiertagskalender as the Kalender does.
describe('the KI-Leitfaden of the Tagesblick on its Feiertagskalender', () => {
    it('names the exact _calName and where its entries stand', () => {
        const guide =
            guideFieldsOf(describedFields(infos.get('DateTimeDayViewCollectionWidget')!, I18N_PREFIX))[0]?.label ?? '';

        expect(guide).toContain(
            '"feiertagskalender" is the calendar name in that list whose entries are holidays here, exactly as the list writes it in _calName',
        );
        expect(guide).toContain('they then stand in the holiday line instead of among the appointments');
    });
});
