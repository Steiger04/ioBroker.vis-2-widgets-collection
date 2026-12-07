/**
 * The content of the Zeitraum: its Stellwerte read once for every stage, and the face of each stage (ADR-0138).
 *
 * @module DateTimePeriodCollectionWidget/PeriodContent
 * @remarks
 * The writing, the Stellwerte and the open Stellfläche with its Offene Eingabe live here, above the size stages, so a
 * stage change or the Mini-Dialog keeps them (spec „Zustände über den Stufen“); closing the Stellfläche returns the
 * focus to its field, else to the tile's button, else to the widget. The face shows only reported values; the Lage is
 * computed from them and the widget's „now“, which draws again on the shared change of the minute and never between
 * two minutes. The plan (`periodPlan`) counts the content and the longest texts in the language, measured once
 * (`periodTexts`), never a value: Voll carries the controls, a smaller stage only shows and opens the Mini-Dialog.
 */
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { calendarDayOf } from '../lib/datetime/calendarDay';
import type { SheetDayInfo } from '../lib/datetime/MonthSheet';
import { useNow, useNowReading, useWidgetZone } from '../lib/datetime/now';
import { clockAt, momentOnClock } from '../lib/datetime/zoneClock';
import { DAY, MINUTE } from '../lib/datetime/durations';
import { ART_KINDS, artAsStored, readPeriodData } from '../lib/datetime/periodFields';
import { stellmeldungOf, useStellmeldungColour } from '../lib/datetime/stellmeldung';
import {
    activeSaysOf,
    StellwertDialogLiveRegion,
    StellwertLiveRegion,
    useStellwert,
    useStellwertWriting,
    type StellwertStep,
} from '../lib/datetime/stellwerte';
import { isWritableStellwert } from '../lib/datetime/stellwertFields';
import { fitsDataPoint, writtenValue } from '../lib/datetime/stellwertForms';
import { useStellwertNote } from '../lib/datetime/stellwertNote';
import type { Pill } from '../lib/widgetFamily/PillRow';
import { pillSizes } from '../lib/widgetFamily/pillSizes';
import { weekdayKeysNeed } from '../lib/datetime/WeekdayKeys';
import { weekStartOf } from '../lib/datetime/weekdays';
import { themeSpacingPx } from '../lib/theme/themeSpacing';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import MiniDialog from '../lib/widgetFamily/MiniDialog';
import useCardElement from '../hooks/useCardElement';
import SizeStages, { contentInsetPx } from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import { useTellsPlace } from '../lib/datetime/placeNote';
import { useMeldungLine } from '../lib/datetime/meldungLine';
import { minuteStepOf } from '../lib/datetime/minuteStep';
import type { DateTimePeriodCollectionContextProps } from '../types';
import type { WidgetData } from '@iobroker/types-vis-2';
import { isArt, periodLage, periodValidity, type Art, type PeriodEnd, type PeriodLage } from './periodLage';
import {
    leftOutOf,
    PERIOD_START,
    periodPlan,
    periodStage,
    SETTING_DESIGN,
    settingArrangementOn,
    settingSize,
    type PeriodInput,
    type SettingParts,
} from './periodPlan';
import PeriodFace, { PeriodTile, type FieldView, type PeriodView } from './PeriodFace';
import PeriodPlaceNotes from './PeriodPlaceNotes';
import {
    CALENDAR_DAYS,
    END_KEYS,
    momentDays,
    heldEnds,
    isValid,
    nextStep,
    sheetSelectionOf,
    shownEnds,
    stepEnd,
    tapDay,
    type EndDays,
    type EndKey,
    type Ends,
    type OpenInput,
} from './periodInput';
import PeriodSetting, {
    type HeadView,
    type HintView,
    type SetterView,
    type SheetView,
    type WeekdaysView,
} from './PeriodSetting';
import { useTextWidths } from '../lib/datetime/textWidths';
import { timeTexts } from '../lib/datetime/timeAndDate';
import type { TimeSetterValue } from '../lib/datetime/TimeSetter';
import { readPeriodActive, readPeriodEnd, readPeriodWeekdays } from './periodReading';
import {
    lagezeile,
    lagezeileSaid,
    periodMeasuredTexts,
    periodTextWidthsOf,
    valueText,
    type PeriodTextSettings,
} from './periodTexts';
import { bisAfter, DURATIONS, durationLabel, sameEnd, setValueOf } from './periodDurations';
import { barGeometry } from './barGeometry';

/** The Lagen that need the Wochentage: while they load, the Lagezeile waits. */
const BY_WEEKDAYS: readonly PeriodLage['kind'][] = ['laeuft', 'geplant', 'keinTag'];

/**
 * The text of a field: its value, „Nicht gesetzt“, nothing while it loads, else „–“.
 *
 * @param end - The end.
 * @param zone - The widget's zone.
 * @param settings - What the words are written by.
 * @returns The text.
 */
const fieldText = (end: PeriodEnd, zone: string | undefined, settings: PeriodTextSettings): string => {
    const value = valueText(end, zone, settings);
    if (value !== undefined) {
        return value;
    }
    if (end.kind === 'leer') {
        return translate('datetime_stellmeldung_nicht_gesetzt');
    }
    return end.kind === 'laedt' ? '' : '–';
};

/** What a screen reader hears of an end for each kind without a value; nothing while it loads. */
const MISSING_SAID: Readonly<Partial<Record<PeriodEnd['kind'], string>>> = {
    leer: 'datetime_vorlesen_nicht_gesetzt',
    unlesbar: 'datetime_vorlesen_unlesbar',
    ohneZone: 'datetime_vorlesen_unbekannt',
};

/**
 * The value of a field as a screen reader reads it (ADR-0143 Nr. 8): whole, else „nicht gesetzt“, „unlesbar“ or
 * „unbekannt“ (a Zeitpunkt without the zone), nothing while it loads.
 *
 * @param end - The end.
 * @param zone - The widget's zone.
 * @param settings - What the words are written by.
 * @param framed - Read after a framing word: its weekday in the case the word asks for.
 * @returns The text.
 */
const fieldSaid = (end: PeriodEnd, zone: string | undefined, settings: PeriodTextSettings, framed = false): string => {
    const value = valueText(end, zone, settings, true, framed);
    if (value !== undefined) {
        return value;
    }
    const key = MISSING_SAID[end.kind];
    return key ? translate(key) : '';
};

/** The Stellfläche while open: its pressed head, the Offene Eingabe, and its opening (a new object per opening). */
interface SettingState {
    readonly pressed: EndKey;
    readonly input?: OpenInput;
    readonly opening: object;
}

/** The Dauer-Pillen as a row shows them. */
interface PillsView {
    readonly pills: readonly Pill[];
    readonly locked: boolean;
    readonly label: string;
}

/** What the open Stellfläche shows and does. */
interface SettingView {
    /** The heads and the sheet; none for Tageszeiten. */
    readonly sheet?: SheetView;
    readonly setters: readonly SetterView[];
    readonly weekdays?: WeekdaysView;
    readonly hint: HintView | undefined;
    readonly pills: PillsView | undefined;
    /** The end changed from outside and its `ts`, while the Offene Eingabe holds it. */
    readonly conflictKey: string | undefined;
    readonly conflictText: string | undefined;
}

/**
 * What an Uhrzeit-Steller shows of an end: the time of a Tageszeit, or of a Zeitpunkt on the zone's clock.
 *
 * @param end - The end.
 * @param zone - The widget's zone, for a Zeitpunkt.
 * @returns What the Steller shows.
 */
function setterValueOf(end: PeriodEnd, zone: string | undefined): TimeSetterValue {
    if (end.kind === 'time') {
        return { kind: 'time', minutes: Math.floor(end.time / MINUTE) };
    }
    if (end.kind === 'moment' && zone !== undefined) {
        const clock = clockAt(end.at, zone);
        return { kind: 'time', minutes: Math.floor((clock - calendarDayOf(end.at, zone) * DAY) / MINUTE) };
    }
    return end.kind === 'unlesbar' ? { kind: 'unlesbar' } : { kind: 'leer' };
}

/** A value a handler holds for a later handler of the same gesture, between two renders. */
interface Held<T> {
    readonly hold: (value: T) => void;
    readonly peek: () => T | undefined;
    /** The value, and it is let go. */
    readonly take: () => T | undefined;
}

/**
 * A value a press of a ± holds until its end: the press and its release may come before the next render.
 *
 * @returns The holder, the same over the renders.
 */
function useHeld<T>(): Held<T> {
    const held = useRef<T | undefined>(undefined);
    return useMemo(
        () => ({
            hold: (value: T) => {
                held.current = value;
            },
            peek: () => held.current,
            take: () => {
                const value = held.current;
                held.current = undefined;
                return value;
            },
        }),
        [],
    );
}

/** Zeitpunkte without a known zone: no end lies on a day, and the days are locked. */
const NO_DAYS: EndDays = {
    dayOf: () => undefined,
    endOn: () => ({ kind: 'ohneZone' }),
};

/** The words of each cause of ungültig. */
const CAUSE_KEYS = {
    bisVorVon: 'datetime_ursache_bis_vor_von',
    gleich: 'datetime_ursache_gleich',
    vonUnlesbar: 'datetime_ursache_von_unlesbar',
    bisUnlesbar: 'datetime_ursache_bis_unlesbar',
} as const;

/**
 * The cause of an Offene Eingabe in the words of the hint line.
 *
 * @param validity - The Gültigkeit of the shown ends.
 * @returns The words; none while nothing is wrong.
 */
function causeOf(validity: ReturnType<typeof periodValidity>): string | undefined {
    if (validity.kind === 'ungueltig') {
        return translate(CAUSE_KEYS[validity.cause]);
    }
    return undefined;
}

/**
 * The content of the Zeitraum.
 *
 * @param props - Component props.
 * @param props.weekStart - The Wochenbeginn (ADR-0132 no. 6) as the class read it from the system settings, 0 = Sunday;
 *     without them (a body rendered on its own) that of the language.
 * @param props.storedArt - `art` as the project stores it.
 * @returns The content (empty before the first measurement).
 */
export default function PeriodContent({
    weekStart: handedWeekStart,
    storedArt,
}: {
    readonly weekStart?: number;
    readonly storedArt: unknown;
}): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimePeriodCollectionContextProps;
    const weekStart = handedWeekStart ?? weekStartOf(undefined, lang);
    const data = useMemo(() => readPeriodData(widget.data), [widget.data]);
    const writing = useStellwertWriting();
    const von = useStellwert('von', writing);
    const bis = useStellwert('bis', writing);
    const wochentage = useStellwert('wochentage', writing);
    const aktiv = useStellwert('aktiv', writing);
    const now = useNow('minute');
    // The zone alone: a Zeitpunkt and a Kalendertag in the form `tag` need it, not the now (ADR-0143 no. 6), so they
    // stay while only the server is silent.
    const zoneReading = useWidgetZone();
    const zone = typeof zoneReading === 'string' ? zoneReading : undefined;
    const { label } = useNeutralColors();
    const { textWidths: setterWidths, probes: setterProbes } = useTextWidths(
        useMemo(
            () =>
                timeTexts(
                    { data: {}, lang },
                    { digits: SETTING_DESIGN.setterDigits, period: SETTING_DESIGN.setterPeriod },
                ),
            [lang],
        ),
    );

    const storedAs = artAsStored(storedArt, data.art);
    const art = isArt(storedAs) ? storedAs : undefined;
    const { textWidths: measuredWidths, probes: textProbes } = useTextWidths(
        useMemo(
            () => periodMeasuredTexts(art, { lang, hours: data.stundenformat, weekStart }),
            [art, lang, data.stundenformat, weekStart],
        ),
    );
    // What the panel says under each Stellwert (ADR-0142 no. 9): Von and Bis by the Art, an Art this version does not
    // know in both; the Wochentage only for Tageszeiten.
    const endNote = { kind: art && ART_KINDS[art], kindName: art && translate(`datetime_zeitraum_art_${art}`) };
    const unknownArt = art === undefined ? String(storedAs) : undefined;
    useStellwertNote('von', { ...endNote, stellwert: von, form: data.vonForm, unknownSetting: unknownArt });
    useStellwertNote('bis', { ...endNote, stellwert: bis, form: data.bisForm, unknownSetting: unknownArt });
    useStellwertNote('wochentage', { stellwert: wochentage, kind: art === 'tageszeiten' ? 'wochentage' : undefined });
    useStellwertNote('aktiv', {
        stellwert: aktiv,
        kind: 'aktiv',
        operation:
            data.beimAendernEinschalten === true &&
            !isWritableStellwert(widget.data as unknown as WidgetData, 'aktiv') &&
            translate('datetime_ausfall_einschalten'),
    });
    const vonEnd = readPeriodEnd(storedAs, von, data.vonForm, zone);
    const bisEnd = readPeriodEnd(storedAs, bis, data.bisForm, zone);
    const weekdays = readPeriodWeekdays(storedAs, wochentage);
    const active = readPeriodActive(aktiv);
    const computed = periodLage(
        { art: art ?? 'kalendertage', von: vonEnd, bis: bisEnd, weekdays: weekdays.days, off: active === false },
        now,
    );
    const lage: PeriodLage = weekdays.loading && BY_WEEKDAYS.includes(computed.kind) ? { kind: 'laedt' } : computed;
    const settings: PeriodTextSettings = { lang, hours: data.stundenformat, weekStart };
    const lagezeileInput = { art, von: vonEnd, bis: bisEnd, weekdays: weekdays.days, now };
    const line = lagezeile(lage, lagezeileInput, settings);
    const lineSaid = lagezeileSaid(lage, lagezeileInput, settings);
    /**
     * Whether an end shows no value for want of the zone: a Zeitpunkt or a Kalendertag in the form `tag` that reads,
     * while the zone is awaited or unknown (ADR-0143 no. 6) — empty, then „–“.
     */
    const awaitsZone = (key: EndKey, end: PeriodEnd): boolean =>
        zone === undefined &&
        (art === 'zeitpunkte' || (art === 'kalendertage' && data[`${key}Form`] === 'tag')) &&
        (end.kind === 'day' || end.kind === 'moment' || end.kind === 'ohneZone');
    const zoneUnknown =
        zoneReading === null &&
        (awaitsZone('von', vonEnd) || awaitsZone('bis', bisEnd)) &&
        translate('datetime_stellmeldung_zeitzone_unbekannt');
    const meldung = stellmeldungOf({
        notSaved: [von, bis, wochentage, aktiv].some(stellwert => stellwert.notSaved),
        unreadable:
            line.cause ??
            ((weekdays.unreadable && translate('datetime_stellmeldung_wochentage_unlesbar')) || zoneUnknown),
        usual: line.second,
    });
    const secondColour = useStellmeldungColour(meldung);
    const faulty = lage.kind === 'ungueltig' ? (lage.cause === 'vonUnlesbar' ? 'von' : 'bis') : undefined;
    const name = typeof data.bezeichnung === 'string' && data.bezeichnung.trim() ? data.bezeichnung : undefined;
    const typeName = translate('datetime_period_collection_widget');
    const theme = useTheme();
    const today = now ? calendarDayOf(now.at, now.zone) : undefined;
    const stellwertOf = { von, bis } as const;
    const formOf = { von: data.vonForm, bis: data.bisForm } as const;
    const reportedEnds: Ends = { von: vonEnd, bis: bisEnd };
    /**
     * Whether a Stellwert has its controls: writable, and — for Von and Bis — a form of the Art that fits its data
     * point. A form that does not fit is never written (spec „Unbekannte gespeicherte Werte“), so it has no controls,
     * as one that cannot be written (spec „Sperre je Stellwert“).
     */
    const endOperable = (key: EndKey): boolean => {
        const form = formOf[key];
        return (
            stellwertOf[key].writable &&
            art !== undefined &&
            typeof form === 'string' &&
            fitsDataPoint(ART_KINDS[art], form, stellwertOf[key].type)
        );
    };
    const operable = {
        von: endOperable('von'),
        bis: endOperable('bis'),
        wochentage: wochentage.writable && fitsDataPoint('wochentage', undefined, wochentage.type),
        aktiv: aktiv.writable && fitsDataPoint('aktiv', undefined, aktiv.type),
    } as const;

    // The Stellfläche: open or not, its pressed head and the Offene Eingabe — above the stages, so a change of the
    // stage keeps them; only closing discards the Offene Eingabe (ADR-0134 Nr. 5).
    const [stell, setStell] = useState<SettingState | undefined>(undefined);
    /** What a press or hold of a ± has stepped to, until it ends: written then (ADR-0136 Nr. 4). */
    const pressedInput = useHeld<OpenInput>();
    /** The field it was opened from: the focus returns there. */
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);
    /** The `ts` each end reports now. */
    const ts: Record<EndKey, unknown> = { von: von.ts, bis: bis.ts };
    /** The widget's own box: where the focus goes when neither the field nor the tile is there any more. */
    const [root, setRoot] = useState<HTMLElement | null>(null);
    const card = useCardElement();
    const screen = useScreen();
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current && !stell) {
            // To the field, else to the tile's (or the whole surface's) button, else to the widget.
            const tile = (card ?? root)?.querySelector<HTMLElement>('[aria-haspopup="dialog"]');
            (trigger?.isConnected ? trigger : (tile ?? root))?.focus();
        }
        wasOpen.current = stell !== undefined;
    }, [stell, trigger, root, card]);

    const settingArt = art;
    // Where a step or a tapped day of Zeitpunkte begins without a time of its end: now in the zone, down to the step.
    const step = minuteStepOf(data.minutenschritt);
    const startMinutes = useNowReading(reading =>
        reading ? Math.floor((Math.floor(clockAt(reading.at, reading.zone) / MINUTE) % 1440) / step) * step : 0,
    );
    // How the ends lie on the sheet: Zeitpunkte only with a known zone (their days are locked without one).
    const endDays: EndDays =
        art === 'zeitpunkte' ? (zone === undefined ? NO_DAYS : momentDays(zone, startMinutes)) : CALENDAR_DAYS;
    const valueOfEnd = (key: EndKey, end: PeriodEnd | undefined): StellwertStep['value'] => {
        const set = end && setValueOf(end);
        return set && writtenValue(set, { form: formOf[key], type: stellwertOf[key].type, zone });
    };
    const aktivStep = (value: boolean): StellwertStep => ({
        stellwert: aktiv,
        value: writtenValue({ kind: 'aktiv', on: value }, { type: aktiv.type }),
    });
    const activate = data.beimAendernEinschalten && operable.aktiv ? aktivStep(true) : undefined;
    const nextWords = (key: EndKey): string => translate(`datetime_zeitraum_${key}_waehlen`);

    /**
     * Holds what the user set, or writes it once Von and Bis fit together: the held ends in their order, as one
     * sequence, „Beim Ändern einschalten“ as its last step. What the sequence does not save becomes the Offene
     * Eingabe again while the Stellfläche stays open (ADR-0134 Nr. 8).
     */
    const commit = (input: OpenInput, pressed: EndKey, how: 'discrete' | 'stepping' = 'discrete'): void => {
        if (!settingArt || !stell) {
            return;
        }
        const ends = shownEnds(reportedEnds, input);
        if (!isValid(settingArt, ends)) {
            const before = nextStep(stell?.input, periodValidity(settingArt, ...shownPair(stell?.input)));
            const next = nextStep(input, periodValidity(settingArt, ends.von, ends.bis));
            setStell({ ...stell, pressed, input });
            writing.acted();
            if (next && next !== before) {
                writing.announce(nextWords(next));
            }
            return;
        }
        const held = heldEnds(input);
        const steps: StellwertStep[] = held.map(key => ({
            stellwert: stellwertOf[key],
            value: valueOfEnd(key, input[key]),
        }));
        if (input.activate) {
            steps.push(aktivStep(true));
        }
        // A step is written after the rest: until its outcome the Stellfläche shows what was set (ADR-0134 Nr. 3).
        const stepping = how === 'stepping';
        setStell({ ...stell, pressed, input: stepping ? { ...input, notSaved: undefined, writing: true } : undefined });
        const thisOpening = stell.opening;
        void writing.write(steps, { kind: how, activate: input.activate ? undefined : activate }).then(report => {
            if (!report.current) {
                return;
            }
            const failed = held.filter(key => report.notSaved.includes(key));
            const aktivFailed = report.notSaved.includes('aktiv');
            if (!failed.length && !aktivFailed) {
                if (stepping) {
                    setStell(open =>
                        open?.opening === thisOpening && open.input?.writing ? { ...open, input: undefined } : open,
                    );
                }
                return;
            }
            // What a sequence reports after its Stellfläche closed belongs to no Offene Eingabe.
            setStell(current =>
                current?.opening !== thisOpening
                    ? current
                    : {
                          ...current,
                          input: {
                              ...Object.fromEntries(failed.map(key => [key, input[key]])),
                              base: Object.fromEntries(failed.map(key => [key, ts[key]])),
                              notSaved: true,
                              activate: aktivFailed,
                          },
                      },
            );
        });
    };
    /** The pair the Stellfläche shows for an Offene Eingabe, as the Gültigkeit takes it. */
    function shownPair(input: OpenInput | undefined): [PeriodEnd, PeriodEnd] {
        const ends = shownEnds(reportedEnds, input);
        return [ends.von, ends.bis];
    }

    const openSetting = (key: EndKey, field: HTMLElement): void => {
        setTrigger(field);
        setStell({ pressed: key, opening: {} });
    };
    const closeSetting = (): void => setStell(undefined);
    const discard = (): void => {
        writing.acted();
        setStell(current => current && { ...current, input: undefined });
    };

    const fieldOf = (key: 'von' | 'bis', end: PeriodEnd): FieldView => {
        const text = awaitsZone(key, end) ? (zoneReading === undefined ? '' : '–') : fieldText(end, zone, settings);
        // Read as it shows: nothing while the zone is awaited, „unbekannt“ once it is missing.
        const saidAs = (framed: boolean): string =>
            awaitsZone(key, end)
                ? zoneReading === undefined
                    ? ''
                    : translate('datetime_vorlesen_unbekannt')
                : fieldSaid(end, zone, settings, framed);
        const said = saidAs(false);
        const caption = translate(`datetime_stellwert_${key}`);
        return {
            key,
            caption,
            text,
            said,
            framedSaid: saidAs(true),
            tone: faulty === key ? 'error' : end.kind === 'leer' ? 'neutral' : 'value',
            name: [translate('datetime_zeitraum_einstellen', caption), said].filter(Boolean).join(', '),
            onOpen: settingArt && operable[key] ? field => openSetting(key, field) : undefined,
        };
    };
    // The same object while where its parts lie stays: the bar draws again on the change of the minute at most.
    const geometry = barGeometry({ art: art ?? 'kalendertage', von: vonEnd, bis: bisEnd, lage, now });
    const geometryKey = JSON.stringify(geometry);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by its content
    const bar = useMemo(() => geometry, [geometryKey]);
    const valid = periodValidity(art ?? 'kalendertage', vonEnd, bisEnd).kind === 'gueltig';
    const on = active === true;
    // Switching on waits for a valid Zeitraum; switching off works always and never clears Von or Bis.
    const toggle = operable.aktiv
        ? {
              on,
              locked: aktiv.held || (!on && !valid),
              name: translate('datetime_zeitraum_aktiv_name', name ?? typeName),
              says: activeSaysOf(aktiv),
              onToggle: () => void writing.write([aktivStep(!on)], { kind: 'discrete' }),
          }
        : undefined;
    // „Vergangenheit sperren“: no new choice before today, or now for Zeitpunkte; without a known now it locks nothing.
    const beforeToday = (end: PeriodEnd | undefined): boolean =>
        !!data.vergangenheitSperren &&
        !!now &&
        today !== undefined &&
        ((end?.kind === 'day' && end.day < today) || (end?.kind === 'moment' && end.at < now.at));
    /** The Dauer-Pillen for a Von and the Bis they compare with; a tap hands the Bis it sets. */
    const pillsFor = (
        vonShown: PeriodEnd,
        bisShown: PeriodEnd,
        pick: (target: PeriodEnd, value: StellwertStep['value']) => void,
    ): PillsView | undefined =>
        art !== undefined && data.dauerPillenZeigen && operable.bis
            ? {
                  label: translate('datetime_dauer_pillen'),
                  locked: von.held || bis.held,
                  pills: DURATIONS[art].map((duration): Pill => {
                      const target = bisAfter(vonShown, duration, zone);
                      const value = target && !beforeToday(target) ? valueOfEnd('bis', target) : undefined;
                      return {
                          key: duration.key,
                          label: durationLabel(duration, lang),
                          name: translate('datetime_zeitraum_pille_name', durationLabel(duration, lang, true)),
                          active: !!target && sameEnd(target, bisShown),
                          onClick: value === undefined || !target ? undefined : () => pick(target, value),
                      };
                  }),
              }
            : undefined;
    const pills = pillsFor(
        vonEnd,
        bisEnd,
        (_target, value) => void writing.write([{ stellwert: bis, value }], { kind: 'discrete', activate }),
    );
    const view: PeriodView = {
        name,
        first: line.first,
        firstSaid: lineSaid.first,
        firstColour: line.firstTone === 'neutral' ? label : undefined,
        meldung,
        secondSaid: lineSaid.second,
        meldungColour: secondColour,
        fields: [fieldOf('von', vonEnd), fieldOf('bis', bisEnd)],
        toggle,
        bar,
        pills,
    };

    /** The Offene Eingabe after a step of an end: written after the rest once Von and Bis fit together. */
    const stepped = (key: EndKey, end: PeriodEnd, byPress: boolean | undefined): void => {
        const next = stepEnd(pressedInput.peek() ?? stell?.input, key, end, ts);
        if (byPress) {
            // A press or hold is written once it ends.
            pressedInput.hold(next);
            setStell(current => current && { ...current, input: next });
            return;
        }
        commit(next, stell?.pressed ?? key, 'stepping');
    };
    const holdEnded = (): void => {
        const held = pressedInput.take();
        if (held) {
            commit(held, stell?.pressed ?? 'von', 'stepping');
        }
    };
    /** What the Stellfläche shows and does, for its pressed head and Offene Eingabe. */
    let setting: SettingView | undefined;
    if (stell && settingArt) {
        const { pressed, input } = stell;
        const settingKind: Art = settingArt;
        const shown = shownEnds(reportedEnds, input);
        const validity = periodValidity(settingKind, shown.von, shown.bis);
        const shownFaulty =
            validity.kind === 'ungueltig' ? (validity.cause === 'vonUnlesbar' ? 'von' : 'bis') : undefined;
        // While a step's sequence runs, what was set is no Offene Eingabe: no „nicht gespeichert“, no conflict.
        const open = input?.writing ? undefined : input;
        const toneOf = (key: EndKey): HeadView['tone'] =>
            shownFaulty === key && !open ? 'error' : shown[key].kind === 'leer' ? 'neutral' : 'value';
        // A day in the form `tag` cannot be written without the zone (ADR-0137); a running sequence locks its days.
        // Zeitpunkte need the zone for every day and every step.
        const withoutZone =
            zone === undefined &&
            END_KEYS.some(key => stellwertOf[key].bound && (settingKind === 'zeitpunkte' || formOf[key] === 'tag'));
        const running = von.inSequence || bis.inSequence;
        const setters: SetterView[] = [];
        let sheet: SheetView | undefined;
        if (settingKind === 'tageszeiten') {
            for (const key of END_KEYS) {
                const end = shown[key];
                setters.push({
                    key,
                    caption: translate(`datetime_stellwert_${key}`),
                    value: setterValueOf(end, undefined),
                    start: startMinutes,
                    locked: stellwertOf[key].held || !operable[key],
                    open: open?.[key] !== undefined,
                    tone: toneOf(key),
                    onStep: (minutes, byPress) => stepped(key, { kind: 'time', time: minutes * MINUTE }, byPress),
                    onHoldEnd: holdEnded,
                });
            }
        } else {
            const heads: HeadView[] = END_KEYS.map(key => ({
                key,
                caption: translate(`datetime_stellwert_${key}`),
                text: fieldText(shown[key], zone, settings),
                said: fieldSaid(shown[key], zone, settings),
                pressed: pressed === key,
                open: open?.[key] !== undefined,
                tone: toneOf(key),
                locked: !operable[key],
            }));
            const selection = sheetSelectionOf(settingKind, shown, endDays);
            const range = selection.kind === 'range' ? selection : undefined;
            const dayInfo = (day: number): SheetDayInfo => {
                const words: string[] = [];
                if (range?.from === day) {
                    words.push(translate('datetime_zeitraum_beginn'));
                }
                if (range?.to !== undefined) {
                    if (range.to === day) {
                        words.push(translate('datetime_zeitraum_ende'));
                    } else if (day > range.from && day < range.to) {
                        words.push(translate('datetime_zeitraum_im_zeitraum'));
                    }
                }
                return {
                    locked:
                        withoutZone || running || (!!data.vergangenheitSperren && today !== undefined && day < today),
                    words,
                };
            };
            const onDay = (day: number): void => {
                const tapped = tapDay(settingKind, pressed, day, reportedEnds, input, ts, endDays, !operable.von);
                commit(tapped.input, tapped.pressed);
            };
            sheet = {
                heads,
                onPress: key => setStell(current => current && { ...current, pressed: key }),
                selection,
                home: endDays.dayOf(shown[pressed]),
                dayInfo,
                onDay,
                onPaged: title => writing.announce(title),
            };
            if (settingKind === 'zeitpunkte') {
                const end = shown[pressed];
                // The day the time is set on: the pressed end's, else today; none without a known zone.
                const day = endDays.dayOf(end) ?? today;
                setters.push({
                    key: pressed,
                    caption: translate(`datetime_stellwert_${pressed}`),
                    value: setterValueOf(end, zone),
                    start: startMinutes,
                    ...(data.vergangenheitSperren && now && today !== undefined && day !== undefined && day <= today
                        ? { min: day < today ? 1440 : Math.floor((clockAt(now.at, now.zone) - today * DAY) / MINUTE) }
                        : undefined),
                    locked: withoutZone || day === undefined || stellwertOf[pressed].held || !operable[pressed],
                    open: false,
                    tone: toneOf(pressed),
                    onStep: (minutes, byPress) => {
                        if (zone !== undefined && day !== undefined) {
                            const at = momentOnClock(day * DAY + minutes * MINUTE, zone);
                            stepped(pressed, { kind: 'moment', at }, byPress);
                        }
                    },
                    onHoldEnd: holdEnded,
                });
            }
        }
        const weekdaysView: WeekdaysView | undefined =
            settingKind === 'tageszeiten' && operable.wochentage
                ? {
                      days: weekdays.days ?? [],
                      name: measuredWidths.key,
                      locked: wochentage.held,
                      onChange: chosen =>
                          void writing.write(
                              [
                                  {
                                      stellwert: wochentage,
                                      value: writtenValue(
                                          { kind: 'wochentage', days: chosen },
                                          { type: wochentage.type },
                                      ),
                                  },
                              ],
                              { kind: 'stepping', activate },
                          ),
                  }
                : undefined;
        const conflict = heldEnds(open).find(key => !Object.is(open?.base[key], stellwertOf[key].ts));
        const discardAction = { key: 'discard', label: translate('datetime_zeitraum_verwerfen'), onClick: discard };
        let hint: HintView | undefined;
        if (open?.notSaved) {
            hint = {
                text: translate('datetime_stellmeldung_nicht_gespeichert'),
                tone: 'error',
                actions: [
                    {
                        key: 'retry',
                        label: translate('datetime_zeitraum_erneut_schreiben'),
                        onClick: () => commit({ ...open, notSaved: undefined }, pressed),
                    },
                    discardAction,
                ],
            };
        } else if (conflict) {
            hint = {
                text: translate(
                    'datetime_zeitraum_konflikt',
                    translate(`datetime_stellwert_${conflict}`),
                    fieldText(reportedEnds[conflict], zone, settings),
                ),
                tone: 'usual',
                actions: [discardAction],
            };
        } else if (open) {
            const next = nextStep(open, validity);
            hint = {
                text: [causeOf(validity), next && nextWords(next)].filter(Boolean).join(' · '),
                tone: 'usual',
                actions: [discardAction],
            };
        } else if (withoutZone && zoneReading === null) {
            // Only once the zone is unknown: while it loads the days are locked and the line stays empty.
            hint = { text: translate('datetime_stellmeldung_zeitzone_unbekannt'), tone: 'error', actions: [] };
        }
        const pickedPills = pillsFor(shown.von, shown.bis, target =>
            commit(
                {
                    ...input,
                    bis: target,
                    base: { ...input?.base, bis: ts.bis },
                    notSaved: undefined,
                    writing: undefined,
                },
                'bis',
            ),
        );
        setting = {
            ...(sheet && { sheet }),
            setters,
            ...(weekdaysView && { weekdays: weekdaysView }),
            hint,
            pills: pickedPills,
            conflictKey: conflict ? `${conflict} ${String(stellwertOf[conflict].ts)}` : undefined,
            conflictText: hint?.text,
        };
    }
    // A conflict is said once (ADR-0143 Nr. 7): it changes what the next tap does.
    const conflictKey = setting?.conflictKey;
    const conflictText = setting?.conflictText;
    const saidConflict = useRef<string | undefined>(undefined);
    useEffect(() => {
        if (conflictKey && conflictText && saidConflict.current !== conflictKey) {
            saidConflict.current = conflictKey;
            writing.announce(conflictText);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- said once per conflict
    }, [conflictKey]);

    // The size of the face never follows a value or a state: the plan counts the content and the longest texts.
    const switched = toggle !== undefined;
    const pillsShown = pills !== undefined;
    const input: PeriodInput = useMemo(
        () => ({
            content: { named: name !== undefined, switched, pills: pillsShown },
            textWidths: periodTextWidthsOf(measuredWidths),
        }),
        [name, switched, pillsShown, measuredWidths],
    );
    const writable = Object.values(operable).some(Boolean);
    /** The Stellwerte whose data point says it cannot be written (not those chosen to be only shown). */
    const readOnly = (['von', 'bis', 'wochentage', 'aktiv'] as const).filter(
        key =>
            (({ von, bis, wochentage, aktiv }) as const)[key].bound &&
            (data as unknown as Record<string, { write?: unknown } | undefined>)[`${key}Object`]?.write === false,
    );
    const meldungLine = useMeldungLine();
    const drawStage = (stage: SizeStage, box: MeasuredBox, tells: boolean): ReactElement => {
        const plan = periodPlan(box, input, stage === 'mini' ? 'mini' : stage);
        const ruled = periodStage(box, input);
        return (
            <>
                {/* The tile shows it in its Lagezeile; a stage in its plan's place, if it has one. */}
                {meldungLine.tell(stage === 'mini' || plan.meldungAt !== 'none')}
                {tells ? (
                    <PeriodPlaceNotes
                        leftOut={leftOutOf(plan, input.content)}
                        bySize={leftOutOf(periodPlan(box, input, ruled), input.content)}
                        stage={stage}
                        readOnly={readOnly}
                    />
                ) : null}
                {stage === 'mini' ? (
                    <PeriodTile
                        view={view}
                        plan={plan}
                    />
                ) : (
                    <PeriodFace
                        view={view}
                        plan={plan}
                    />
                )}
            </>
        );
    };
    /** Whether a stage shows less than Voll: then there is a dialog. A Zeitraum that can be set always has one there. */
    const opens = (stage: SizeStage, box: MeasuredBox): boolean => {
        if (stage === 'voll') {
            return false;
        }
        if (writable || stage === 'mini') {
            return true;
        }
        const gone = leftOutOf(periodPlan(box, input, stage), input.content);
        return gone.name || gone.second;
    };
    const away = meldung && meldung.tone !== 'usual' ? meldung.text : undefined;
    const inset = contentInsetPx(theme, data.inhaltsabstand);

    return (
        <Box
            ref={setRoot}
            tabIndex={-1}
            sx={{ width: '100%', height: '100%', outline: 'none' }}
        >
            {setterProbes}
            {textProbes}
            {stell ? null : <StellwertLiveRegion writing={writing} />}
            <SizeStages
                rule={periodStage}
                data={input}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => (
                    <>
                        {/* The Stellfläche says from its hint line while it is open. */}
                        {stell ? null : <StellwertDialogLiveRegion writing={writing} />}
                        <Stage draw={tells => drawStage(stage, box, tells)} />
                    </>
                )}
                renderTile={box => <Stage draw={tells => drawStage('mini', box, tells)} />}
                // Voll carries the controls and shows everything; a smaller stage only shows, and the whole surface
                // opens the rest.
                tap={{
                    opens,
                    label: translate('datetime_zeitraum_oeffnen'),
                    // Where no line shows the Stellmeldung, the name of the surface carries it.
                    description: [view.firstSaid, !meldungLine.shown && away].filter(Boolean).join(', '),
                    controls: ['voll'],
                }}
                name={name}
                typeName={typeName}
                statusText={view.firstSaid}
                dialogSize={PERIOD_START.dialogSize}
            />
            <MiniDialog
                open={setting !== undefined}
                onClose={closeSetting}
                title={name ?? typeName}
                label={name ?? typeName}
                size={dialogSizeOf(setting, inset, screen, themeSpacingPx(theme, 1))}
                inset={inset}
            >
                {setting && stell ? (
                    <PeriodSetting
                        {...(setting.sheet && { sheet: setting.sheet })}
                        setters={setting.setters}
                        setterSettings={{ step, hours: data.stundenformat, lang, textWidths: setterWidths }}
                        {...(setting.weekdays && { weekdays: setting.weekdays })}
                        weekStart={weekStart}
                        pills={setting.pills}
                        hint={setting.hint}
                        writing={writing}
                        label={name ?? typeName}
                        inset={inset}
                    />
                ) : null}
            </MiniDialog>
        </Box>
    );
}

/**
 * Where a stage or the tile is drawn: in the widget, where it may tell its panel, or in its Mini-Dialog.
 *
 * @param props - What draws it.
 * @param props.draw - Draws it, knowing whether it tells the panel.
 * @returns What it draws.
 */
function Stage({ draw }: { readonly draw: (tells: boolean) => ReactElement }): ReactElement {
    return draw(useTellsPlace());
}

/**
 * The height of the Wochentag keys in the Stellfläche: in one row where it fits its width, else 4 + 3 — as it draws
 * them.
 *
 * @param spacing - One spacing unit of the theme in px.
 * @param name - The longest short name of a day in em of the pill's font.
 * @returns The height in px.
 */
const weekdaysHeight = (spacing: number, name: number): number => {
    const sizes = pillSizes(1);
    const row = weekdayKeysNeed('row', sizes, spacing, name);
    return row.width <= SETTING_DESIGN.width ? row.height : weekdayKeysNeed('split', sizes, spacing, name).height;
};

/** The room the screen leaves a dialog's content: less its margin and the title line. */
function useScreen(): MeasuredBox {
    const read = (): MeasuredBox => ({ width: window.innerWidth - 32, height: window.innerHeight - 32 - 56 });
    const [screen, setScreen] = useState(read);
    useEffect(() => {
        const onResize = (): void => setScreen(read());
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return screen;
}

/**
 * The size of the Stellfläche's dialog: its content at Maßstab 1 in the arrangement the screen gives it, and the
 * hull's spacing; the hull keeps it within the screen.
 *
 * @param setting - What the Stellfläche shows; none while it is closed.
 * @param inset - The Inhaltsabstand in px.
 * @param screen - The room the screen leaves.
 * @param spacing - One spacing unit of the theme in px.
 * @returns The size.
 */
function dialogSizeOf(
    setting:
        | {
              readonly sheet?: unknown;
              readonly setters: readonly unknown[];
              readonly weekdays?: { readonly name: number };
              readonly pills?: unknown;
          }
        | undefined,
    inset: number,
    screen: MeasuredBox,
    spacing: number,
): MeasuredBox {
    const parts: SettingParts = {
        sheet: setting?.sheet !== undefined,
        setter: setting?.sheet !== undefined && (setting?.setters.length ?? 0) > 0,
        weekdays: setting?.weekdays ? weekdaysHeight(spacing, setting.weekdays.name) : 0,
        pills: setting?.pills !== undefined,
    };
    const content = settingSize(parts, settingArrangementOn(parts, screen));
    return { width: content.width + 2 * inset, height: content.height + inset };
}
