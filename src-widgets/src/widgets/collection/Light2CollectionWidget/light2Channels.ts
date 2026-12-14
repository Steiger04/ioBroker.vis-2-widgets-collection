/**
 * The Lichttyp channel table of Light2 — which Kanäle each Lichttyp binds, per view.
 *
 * @module widgets/collection/Light2CollectionWidget/light2Channels
 * @remarks
 * ADR-0108 Nr. 1: the one place that knows the Kanäle of a Lichttyp. Per Lichttyp it declares
 * the colour model of the Hauptansicht (the `'color'` view), whether there is a CCT-Ansicht, and
 * through both the Kanäle of each view. dimmer is the Hauptansicht with the colour model
 * brightness — a deliberate widening of ADR-0108's colour view to the Hauptansicht (ADR-0116
 * Nr. 1). Per Kanal: the field, the picker property it is written from and read into, whether
 * the Hue-Skala may apply, the HSV change flag that gates its write, and — in the CCT-Ansicht —
 * whether the Kelvin- or the Helligkeits-Picker writes it. „& cct" is a property
 * of a Lichttyp (its CCT-Ansicht), not a channel set of its own.
 *
 * Its consumers ask it: the editor `hidden` rules (`light2Fields`, field literals stay —
 * ADR-0001), the widget's channel mapping (read and write), the Kanäle handed to
 * `backendSyncKey`, the picker geometry (by colour model), and the body and Button-Modus for a
 * Lichttyp without a view. Kept free of components and of iro: the editor path loads it.
 */
import type { Light2FieldsRxData } from '@/types/field-definitions/light2-fields';

/** What a Light2 widget steers of its lamp (`colorLightType`). */
export type Light2Type = NonNullable<Light2FieldsRxData['colorLightType']>;

/**
 * The two views of a Light2 widget: the Hauptansicht (`'color'` — the colour picker, or dimmer's
 * brightness slider), or the CCT-Ansicht (Kelvin + Helligkeit).
 */
export type Light2View = 'color' | 'cct';

/** The field of a Kanal — one of the eight colour states a Light2 widget binds. */
export type Light2ChannelField =
    | 'colorLightTemperatureOid'
    | 'colorLightRgbHexOid'
    | 'colorLightRedOid'
    | 'colorLightGreenOid'
    | 'colorLightBlueOid'
    | 'colorLightHueOid'
    | 'colorLightSaturationOid'
    | 'colorLightBrightnessOid';

/** The scalar `iro.Color` property a Kanal is written from and read into. */
export type Light2PickerProperty = 'kelvin' | 'hexString' | 'red' | 'green' | 'blue' | 'hue' | 'saturation' | 'value';

/** The picker of the CCT-Ansicht that writes a Kanal. */
export type Light2CctPicker = 'kelvin' | 'brightness';

/** One Kanal as a view uses it. */
export interface Light2Channel {
    /** The Kanal's field. */
    field: Light2ChannelField;
    /** The picker property the Kanal is written from and read into. */
    property: Light2PickerProperty;
    /** Percent Kanal: the Hue-Skala applies when its object's maximum is 254, else it is rounded. */
    hueScale: boolean;
    /** Hauptansicht of h/s/v: the Kanal is written only when the picker reports this component changed. */
    changeFlag?: 'h' | 's' | 'v';
    /** CCT-Ansicht: the picker that writes the Kanal. */
    picker?: Light2CctPicker;
}

/** Every Kanal field, once, in field-list order. */
export const LIGHT2_CHANNEL_FIELDS: readonly Light2ChannelField[] = [
    'colorLightTemperatureOid',
    'colorLightRgbHexOid',
    'colorLightRedOid',
    'colorLightGreenOid',
    'colorLightBlueOid',
    'colorLightHueOid',
    'colorLightSaturationOid',
    'colorLightBrightnessOid',
];

/**
 * The colour model of the Hauptansicht (the `'color'` view): a colour model of the colour picker,
 * or `brightness` — dimmer's single value slider (ADR-0116 Nr. 1).
 */
export type Light2ColorModel = 'rgb-hex' | 'r/g/b' | 'h/s/v' | 'brightness';

/** The Kanäle of each colour model, in write and sync order. */
const COLOR_MODEL_CHANNELS: Record<Light2ColorModel, readonly Light2Channel[]> = {
    'rgb-hex': [{ field: 'colorLightRgbHexOid', property: 'hexString', hueScale: false }],
    'r/g/b': [
        { field: 'colorLightRedOid', property: 'red', hueScale: false },
        { field: 'colorLightGreenOid', property: 'green', hueScale: false },
        { field: 'colorLightBlueOid', property: 'blue', hueScale: false },
    ],
    'h/s/v': [
        { field: 'colorLightHueOid', property: 'hue', hueScale: false, changeFlag: 'h' },
        { field: 'colorLightSaturationOid', property: 'saturation', hueScale: true, changeFlag: 's' },
        // Brightness is shared: the same Kanal as in the CCT-Ansicht.
        { field: 'colorLightBrightnessOid', property: 'value', hueScale: true, changeFlag: 'v' },
    ],
    // The same brightness Kanal again; its single value slider changes nothing else, so no flag.
    brightness: [{ field: 'colorLightBrightnessOid', property: 'value', hueScale: true }],
};

/**
 * The colour models whose Hauptansicht draws a picker of its own instead of the colour picker of
 * the UI component — the one list; the picker geometry keys its colour model rules by it.
 */
const OWN_PICKER_MODELS = ['brightness'] as const satisfies readonly Light2ColorModel[];

/** A colour model that draws a picker of its own (dimmer's single brightness slider, ADR-0116 Nr. 2). */
export type Light2OwnPickerModel = (typeof OWN_PICKER_MODELS)[number];

/** Whether the colour model draws a picker of its own instead of the colour picker of the UI component. */
export const drawsOwnPicker = (model: Light2ColorModel | undefined): model is Light2OwnPickerModel =>
    OWN_PICKER_MODELS.some(ownPickerModel => ownPickerModel === model);

/** The Kanäle of the CCT-Ansicht: the Kelvin-Picker writes the temperature, the Helligkeits-Picker the brightness. */
const CCT_CHANNELS: readonly Light2Channel[] = [
    { field: 'colorLightTemperatureOid', property: 'kelvin', hueScale: false, picker: 'kelvin' },
    { field: 'colorLightBrightnessOid', property: 'value', hueScale: true, picker: 'brightness' },
];

/** A Lichttyp: the colour model of its Hauptansicht (none, cct: no Hauptansicht), and whether it has a CCT-Ansicht. */
interface LightTypeEntry {
    colorModel?: Light2ColorModel;
    cctView: boolean;
}

const LIGHT_TYPES: Record<Light2Type, LightTypeEntry> = {
    none: { cctView: false },
    // A lamp that only dims: the Hauptansicht is a single brightness slider (ADR-0116 Nr. 1).
    dimmer: { colorModel: 'brightness', cctView: false },
    cct: { cctView: true },
    rgb: { colorModel: 'rgb-hex', cctView: false },
    rgbcct: { colorModel: 'rgb-hex', cctView: true },
    'r/g/b': { colorModel: 'r/g/b', cctView: false },
    'r/g/b/cct': { colorModel: 'r/g/b', cctView: true },
    'h/s/v': { colorModel: 'h/s/v', cctView: false },
    'h/s/v/cct': { colorModel: 'h/s/v', cctView: true },
};

/**
 * A Lichttyp the table does not know: the table gives it the Hauptansicht with the colour picker
 * and no Kanal, so the editor shows the picker settings and no Kanal field. The widget itself never
 * draws for one: its reading drops an unknown select value as unusable (ADR-0114), so it reads the
 * Lichttyp as unset — the default `none`.
 */
const UNKNOWN_TYPE: LightTypeEntry & { unknown: true } = { cctView: false, unknown: true };

const entryOf = (type: string | undefined): LightTypeEntry & { unknown?: true } =>
    type !== undefined && Object.hasOwn(LIGHT_TYPES, type) ? LIGHT_TYPES[type as Light2Type] : UNKNOWN_TYPE;

/** The views the Lichttyp offers: the Hauptansicht first, then the CCT-Ansicht. */
export function viewsOf(type: string | undefined): Light2View[] {
    const entry = entryOf(type);
    const views: Light2View[] = [];
    if (entry.colorModel || entry.unknown) {
        views.push('color');
    }
    if (entry.cctView) {
        views.push('cct');
    }
    return views;
}

/**
 * Whether the Lichttyp has a view at all. A Lichttyp without one (none) draws no Lampen-Bedienelement:
 * the widget shows a hint instead, and the Button-Modus has no long press and no modal (ADR-0116 Nr. 4).
 */
export const hasAnyView = (type: string | undefined): boolean => viewsOf(type).length > 0;

/** Whether the Lichttyp offers the view. */
export const hasView = (type: string | undefined, view: Light2View): boolean => viewsOf(type).includes(view);

/**
 * The colour model of the Lichttyp's Hauptansicht — `undefined` without one, and for a Lichttyp the
 * table does not know (its colour picker binds no Kanal). The picker geometry draws by it.
 */
export const colorModelOf = (type: string | undefined): Light2ColorModel | undefined => entryOf(type).colorModel;

/**
 * Whether the Hauptansicht is the colour picker of the UI component (`colorLightUIComponent`):
 * every colour Lichttyp and an unknown one; not dimmer, whose single brightness slider overrides
 * the UI component (ADR-0116 Nr. 2), nor a Lichttyp without a Hauptansicht.
 */
export const drawsColorPicker = (type: string | undefined): boolean =>
    hasView(type, 'color') && !drawsOwnPicker(colorModelOf(type));

/** Whether the Lichttyp switches between the Hauptansicht and the CCT-Ansicht („& cct"). */
export const offersViewSwitch = (type: string | undefined): boolean => viewsOf(type).length > 1;

/** The Kanäle of the Lichttyp in the view, in write order — empty when the Lichttyp lacks the view. */
export function channelsOf(type: string | undefined, view: Light2View): readonly Light2Channel[] {
    const entry = entryOf(type);
    if (view === 'cct') {
        return entry.cctView ? CCT_CHANNELS : [];
    }
    return entry.colorModel ? COLOR_MODEL_CHANNELS[entry.colorModel] : [];
}

/**
 * Whether the editor shows the Kanal field for the Lichttyp: a view of the Lichttyp uses the
 * Kanal — so the brightness shows for rgbcct and r/g/b/cct too, whose CCT-Ansicht writes and
 * reads it.
 */
export const isChannelFieldVisible = (type: string | undefined, field: Light2ChannelField): boolean =>
    viewsOf(type).some(view => channelsOf(type, view).some(channel => channel.field === field));

/**
 * The Kanäle whose foreign changes re-sync the main picker, in the fixed order handed to
 * `backendSyncKey`: the colour-view Kanäle. The CCT-Ansicht has none — its temperature and
 * brightness sync on their own keys.
 */
export const mainColorSyncFields = (type: string | undefined, view: Light2View): Light2ChannelField[] =>
    view === 'color' ? channelsOf(type, 'color').map(channel => channel.field) : [];
