/**
 * The language of the heating family's date-time pickers: the date-fns locale of the date adapter
 * (month and weekday names, the first day of the week, the field's format) and the pickers' own
 * texts (toolbar, buttons), both after the vis-2 language.
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/pickerLocale
 * @remarks
 * One entry per language the collection ships (`src-widgets/src/i18n/`); any other language falls
 * back to English. Pure; no component.
 */
import { de, enUS, es, fr, it, nl, pl, pt, ru, uk, zhCN, type Locale } from 'date-fns/locale';
import {
    deDE,
    enUS as pickersEnUS,
    esES,
    frFR,
    itIT,
    nlNL,
    plPL,
    ptPT,
    ruRU,
    ukUA,
    zhCN as pickersZhCN,
} from '@mui/x-date-pickers/locales';

/** The pickers' own texts, as `LocalizationProvider` takes them. */
type PickerTexts = NonNullable<typeof deDE.components.MuiLocalizationProvider.defaultProps.localeText>;

/** A picker language: the adapter's locale and the pickers' texts. */
export interface PickerLocale {
    readonly adapterLocale: Locale;
    readonly localeText: PickerTexts;
}

/** The pickers' texts of a MUI X locale. */
const textsOf = (locale: typeof deDE): PickerTexts => locale.components.MuiLocalizationProvider.defaultProps.localeText;

/** The picker languages by vis-2 language. */
const LOCALES: Readonly<Record<string, PickerLocale>> = {
    en: { adapterLocale: enUS, localeText: textsOf(pickersEnUS) },
    de: { adapterLocale: de, localeText: textsOf(deDE) },
    ru: { adapterLocale: ru, localeText: textsOf(ruRU) },
    pt: { adapterLocale: pt, localeText: textsOf(ptPT) },
    nl: { adapterLocale: nl, localeText: textsOf(nlNL) },
    fr: { adapterLocale: fr, localeText: textsOf(frFR) },
    it: { adapterLocale: it, localeText: textsOf(itIT) },
    es: { adapterLocale: es, localeText: textsOf(esES) },
    pl: { adapterLocale: pl, localeText: textsOf(plPL) },
    uk: { adapterLocale: uk, localeText: textsOf(ukUA) },
    'zh-cn': { adapterLocale: zhCN, localeText: textsOf(pickersZhCN) },
};

/**
 * The picker language of a vis-2 language.
 *
 * @param lang - The vis-2 language.
 * @returns Its locale and texts; English for a language without its own.
 */
export const pickerLocale = (lang: string | undefined): PickerLocale => LOCALES[lang ?? 'en'] ?? LOCALES.en;
