/**
 * The hint table of the heating family: the only place technology knowledge lives in the
 * Neutraler Kern (ADR-0119, ADR-0120 with its addenda).
 *
 * @module widgets/families/heating/shared/hintTable
 * @remarks
 * Pure data. An entry recognises a data point by what its objects say — the data point name (the
 * last segment of its id) and the type of its channel (`native.TYPE` of the channel object) — never
 * by the adapter namespace of its id (`hm-rpc.N`): the development copy of real devices below
 * `0_userdata` takes the same path as the original, and the channel type tells HmIP from BidCos,
 * where the same name means something else. It names the Bedeutung and its Wertezuordnung, with
 * unit or time format. Recognition (`widgets/families/heating/shared/recognition`) asks it for what the role path does
 * not recognise. The table grows per technology as data; it is not stored in widget data.
 */
import type { MeaningField, NeutralKey } from './meaningCatalog';
import type { ValueMapping } from '@/widgets/families/shared/valueMapping';

/** One entry: which data point it recognises, and as what. */
export interface HintEntry {
    /** The channel type: `native.TYPE` of the data point's channel object. */
    readonly channelType: string;
    /** The data point name: the last segment of its id. */
    readonly name: string;
    /** The Bedeutung it binds to. */
    readonly meaning: MeaningField;
    /** Its Wertezuordnung, with unit or time format; none for a Bedeutung without one. */
    readonly mapping?: ValueMapping<NeutralKey>;
}

/** The HmIP wall/radiator thermostat's climate channel (HmIP-WTH-2 channel 1). */
const HMIP_CLIMATE = 'HEATING_CLIMATECONTROL_TRANSCEIVER';

/** A HmIP floor-heating actuator's circuit channel (HmIP-FALMOT channels 1–12). */
const HMIP_FLOOR_CIRCUIT = 'CLIMATECONTROL_FLOOR_TRANSCEIVER';

/** The maintenance channel 0 of every Homematic device (HmIP and BidCos name it alike). */
const MAINTENANCE = 'MAINTENANCE';

/** A boolean reported condition: `true` reads as `on`, `false` as `off`. */
const flag = (on: NeutralKey, off: NeutralKey): ValueMapping<NeutralKey> => ({ [on]: [true], [off]: [false] });

/**
 * All entries. Stage 1: HmIP only — the data points of the HmIP-WTH-2 the role path leaves without
 * a Bedeutung or without a mapping. Its other data points of the Raumthermostat (set point, actual
 * value, humidity, `BOOST_MODE`, `WINDOW_STATE`, `UNREACH`, `LOW_BAT`, `OPERATING_VOLTAGE`) carry
 * standard roles and go the role path. Stage 3 (ADR-0119 Nachtrag 2026-11-29): the Wartungs-
 * Bedeutungen of the maintenance channel, frost protection, and the Urlaub's start and temperature
 * of Boost und Urlaub — no new role, the type-detector knows only unreach and lowbat for maintenance.
 * Deliberately not here: `BOOST_TIME_PERIOD` (a MASTER parameter, Homematic-Zusatz),
 * `DURATION_UNIT`/`DURATION_VALUE` (the time-limited set point, not the boost), `QUICK_VETO_TIME`,
 * `FIRMWARE_UPDATE_STATE` (ten values; `UPDATE_PENDING` carries the same message with two).
 */
export const HINT_TABLE: readonly HintEntry[] = [
    // Role level.mode.thermostat, but the value list AUTO-MODE/MANU-MODE/PARTY-MODE is not the
    // STATE_ROLES one; PARTY is HmIP's Urlaub (ADR-0120).
    {
        channelType: HMIP_CLIMATE,
        name: 'SET_POINT_MODE',
        meaning: 'betriebsart',
        mapping: { auto: [0], manuell: [1], urlaub: [2] },
    },
    // Write only, role `indicator`: switching back to Auto or Manuell also ends a running Urlaub.
    {
        channelType: HMIP_CLIMATE,
        name: 'CONTROL_MODE',
        meaning: 'betriebsartSetzen',
        mapping: { auto: [0], manuell: [1] },
    },
    // Assumption (stage-1 spec): the remaining boost time in minutes. No primary source states the
    // unit and the reference installation could not show it; observing it is a stage-4 check.
    { channelType: HMIP_CLIMATE, name: 'BOOST_TIME', meaning: 'boostRestzeit', mapping: { einheit: 'min' } },
    // Read only (role `indicator`, the adapter's read-only form of switch.mode.party).
    { channelType: HMIP_CLIMATE, name: 'PARTY_MODE', meaning: 'urlaub', mapping: { an: [true], aus: [false] } },
    // Text without a role; its default `2000_01_01 00:00` means „no period“.
    {
        channelType: HMIP_CLIMATE,
        name: 'PARTY_TIME_END',
        meaning: 'urlaubEnde',
        mapping: { zeitformat: 'YYYY_MM_DD HH:mm' },
    },
    // The Urlaub's start, text like its end (Boost und Urlaub, stage 3).
    {
        channelType: HMIP_CLIMATE,
        name: 'PARTY_TIME_START',
        meaning: 'urlaubBeginn',
        mapping: { zeitformat: 'YYYY_MM_DD HH:mm' },
    },
    // Read only on HmIP: the device takes SET_POINT_TEMPERATURE as the party temperature while
    // SET_POINT_MODE = 2 (ADR-0120 Nachtrag 2026-11-29).
    { channelType: HMIP_CLIMATE, name: 'PARTY_SET_POINT_TEMPERATURE', meaning: 'urlaubTemperatur' },
    // Role `indicator`, the same in the thermostat's climate channel and each floor-heating circuit.
    { channelType: HMIP_CLIMATE, name: 'FROST_PROTECTION', meaning: 'frostschutz', mapping: flag('aktiv', 'aus') },
    {
        channelType: HMIP_FLOOR_CIRCUIT,
        name: 'FROST_PROTECTION',
        meaning: 'frostschutz',
        mapping: flag('aktiv', 'aus'),
    },
    // The maintenance channel: role `indicator`, `value.rssi` (dBm), `value.dutycycle` (boolean).
    {
        channelType: MAINTENANCE,
        name: 'CONFIG_PENDING',
        meaning: 'konfigurationAusstehend',
        mapping: flag('ausstehend', 'ok'),
    },
    { channelType: MAINTENANCE, name: 'RSSI_DEVICE', meaning: 'funkGeraet' },
    { channelType: MAINTENANCE, name: 'RSSI_PEER', meaning: 'funkZentrale' },
    { channelType: MAINTENANCE, name: 'DUTY_CYCLE', meaning: 'dutyCycle', mapping: flag('erreicht', 'ok') },
    { channelType: MAINTENANCE, name: 'UPDATE_PENDING', meaning: 'firmware', mapping: flag('verfuegbar', 'aktuell') },
    // Assumptions (stage-3 spec): not in the installation extract. ERROR_CODE takes the
    // Bedeutung's preset keiner = 0; STICKY_UNREACH (role `indicator.unreach.sticky`) is named on
    // BidCos, whose channel 0 is a MAINTENANCE channel too.
    { channelType: MAINTENANCE, name: 'ERROR_CODE', meaning: 'fehlercode' },
    { channelType: MAINTENANCE, name: 'STICKY_UNREACH', meaning: 'funkausfallFrueher', mapping: flag('ja', 'nein') },
];

/** One entry for a valve's Ventilzustand: which data point beside the valve reports it. */
export interface ValveStateHint {
    /** The channel type: `native.TYPE` of the data point's channel object. */
    readonly channelType: string;
    /** The data point name: the last segment of its id. */
    readonly name: string;
    /** Its Wertezuordnung onto `justiert`, `adaption`, `stoerung`. */
    readonly mapping: ValueMapping<NeutralKey>;
}

/**
 * HmIP `VALVE_STATE`: 1–3 run to start, wait for and run the adaption, 4 adaption done, 5–7 too
 * tight or the adjustment too big or too small; 0 („state not available“) stays unmapped, so it
 * makes no Meldung and shows its value-list label — an unknown state is no fault (stage-3 spec).
 */
const HMIP_VALVE_STATE: ValueMapping<NeutralKey> = { justiert: [4], adaption: [1, 2, 3], stoerung: [5, 6, 7] };

/**
 * The Ventilzustand of a valve (ADR-0119 Nachtrag 2026-11-29): a companion found in the valve's own
 * channel on its pick, not a Bedeutung of the device. HmIP only, by data point name.
 */
export const VALVE_STATE_HINTS: readonly ValveStateHint[] = [
    // Each circuit channel of the HmIP-FALMOT, beside its LEVEL (installation extract).
    { channelType: HMIP_FLOOR_CIRCUIT, name: 'VALVE_STATE', mapping: HMIP_VALVE_STATE },
    // Assumption (not in the installation extract): the radiator thermostat HmIP-eTRV reports it in
    // its climate channel beside its LEVEL, with the same value list.
    { channelType: HMIP_CLIMATE, name: 'VALVE_STATE', mapping: HMIP_VALVE_STATE },
];
