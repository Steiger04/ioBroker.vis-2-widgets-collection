/**
 * The content of the Zeitraum: its Stellwerte read once for every stage, and the face of each stage (ADR-0138).
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/PeriodContent
 * @remarks
 * The writing, the Stellwerte and the open Stellfläche with its Offene Eingabe live here, above the size stages, so a
 * stage change or the Mini-Dialog keeps them (spec „Zustände über den Stufen“); what each event of the Stellfläche
 * makes of the Offene Eingabe and what it writes is `periodInput`'s, the content only carries it out and draws it.
 * Closing the Stellfläche returns the focus to its field, else to the tile's button, else to the widget. The face
 * shows only reported values; the Lage is computed from them and the widget's „now“ as a reading that changes only at
 * its thresholds, and what changes every minute — what is left, how far ahead, the Jetzt-Marke — its parts read
 * themselves (`PeriodMinute`, ADR-0129 Nachtrag 2026-12-08 no. 1). The plan (`periodPlan`) counts the content and
 * the longest texts in the language, measured once (`periodTexts`), never a value: Voll carries the controls, a
 * smaller stage only shows and opens the Mini-Dialog.
 */
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { calendarDayOf } from '@/widgets/families/datetime/shared/calendarDay';
import type { SheetDayInfo } from '@/widgets/families/datetime/shared/MonthSheet';
import { useNowReading, useWidgetZone, type Now } from '@/widgets/families/datetime/shared/now';
import { clockAt, momentOnClock } from '@/widgets/families/datetime/shared/zoneClock';
import { DAY, MINUTE } from '@/widgets/families/datetime/shared/durations';
import { ART_KINDS, artAsStored, readPeriodData } from './periodFields';
import { stellmeldungOf, useStellmeldungColour } from '@/widgets/families/datetime/shared/stellmeldung';
import {
    activeSaysOf,
    StellwertDialogLiveRegion,
    StellwertLiveRegion,
    useStellwert,
    useStellwertWriting,
    type StellwertStep,
} from '@/widgets/families/datetime/shared/stellwerte';
import { STELLWERT_LABELS } from '@/widgets/families/datetime/shared/stellwertFields';
import type { Pill } from '@/widgets/families/shared/PillRow';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import { themeSpacingPx } from '@/core/theme/themeSpacing';
import { translate } from '@/core/util/translate';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import MiniDialog from '@/widgets/families/shared/MiniDialog';
import useCardElement from '@/core/widget/useCardElement';
import SizeStages, { contentInsetPx } from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import { useMeldungLine } from '@/widgets/families/datetime/shared/meldungLine';
import { minuteStepOf } from '@/widgets/families/datetime/shared/minuteStep';
import type { DateTimePeriodCollectionContextProps } from '@/types';
import { isArt, periodLage, periodValidity, type Art, type PeriodEnd, type PeriodLage } from './periodLage';
import { PERIOD_LEFT_OUT, PERIOD_START, periodPlan, periodStage, SETTING_DESIGN, type PeriodInput } from './periodPlan';
import PeriodFace, { PeriodTile, type FieldView, type PeriodView } from './PeriodFace';
import { onTheMinute } from './PeriodMinute';
import PeriodPlaceNotes from './PeriodPlaceNotes';
import { causeOf, fieldSaid, fieldText, setterValueOf } from './periodShown';
import { stellflaecheSizeOf, useScreen } from './stellflaecheSize';
import {
    CALENDAR_DAYS,
    END_KEYS,
    momentDays,
    stellflaecheStep,
    stellflaecheView,
    type EndDays,
    type EndKey,
    type Ends,
    type OpenInputContext,
    type OpenInputEvent,
    type Stellflaeche,
} from './periodInput';
import PeriodSetting, {
    type HeadView,
    type HintView,
    type SetterView,
    type SheetView,
    type WeekdaysView,
} from './PeriodSetting';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { useTimeHold, type TimeHold } from '@/widgets/families/datetime/shared/TimeSetter';
import { SET_TIME_TEXT, timeTexts } from '@/widgets/families/datetime/shared/timeAndDate';
import { readPeriodActive, readPeriodEnd, readPeriodWeekdays } from './periodReading';
import {
    lagezeile,
    lagezeileSaid,
    periodMeasuredTexts,
    periodTextWidthsOf,
    type PeriodTextSettings,
} from './periodTexts';
import { bisAfter, DURATIONS, durationLabel, sameEnd, setValueOf } from './periodDurations';

/** The Lagen that need the Wochentage: while they load, the Lagezeile waits. */
const BY_WEEKDAYS: readonly PeriodLage['kind'][] = ['laeuft', 'geplant', 'keinTag'];

/** Whether two Lagen are the same: the Lage stays until its kind or its span changes. */
const sameLage = (a: PeriodLage, b: PeriodLage): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Whether two readings of the widget's time on its minute are the same. */
const sameNow = (a: Now | undefined, b: Now | undefined): boolean =>
    a === b || (!!a && !!b && a.at === b.at && a.zone === b.zone);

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

/** Zeitpunkte without a known zone: no end lies on a day, and the days are locked. */
const NO_DAYS: EndDays = {
    dayOf: () => undefined,
    endOn: () => ({ kind: 'ohneZone' }),
};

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
    const storedAs = artAsStored(storedArt, data.art);
    const art = isArt(storedAs) ? storedAs : undefined;
    const writing = useStellwertWriting();
    // Each Stellwert by its Art, and its note from the same reading (ADR-0142 no. 9): Von and Bis by the Art of the
    // Zeitraum, an Art this version does not know in both; the Wochentage only for Tageszeiten.
    const endHow = {
        art: art && ART_KINDS[art],
        artName: art && translate(`datetime_zeitraum_art_${art}`),
        unknownSetting: art === undefined ? String(storedAs) : undefined,
    };
    const von = useStellwert('von', writing, endHow);
    const bis = useStellwert('bis', writing, endHow);
    // Read on any data point that takes them, as the Stellfläche counts them; told only for Tageszeiten.
    const wochentage = useStellwert('wochentage', writing, { art: 'wochentage', quiet: art !== 'tageszeiten' });
    const aktiv = useStellwert('aktiv', writing, { art: 'aktiv' });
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
                    { digits: SETTING_DESIGN.setterDigits, period: SETTING_DESIGN.setterPeriod, text: SET_TIME_TEXT },
                ),
            [lang],
        ),
    );

    const { textWidths: measuredWidths, probes: textProbes } = useTextWidths(
        useMemo(
            () => periodMeasuredTexts(art, { lang, hours: data.stundenformat, weekStart }),
            [art, lang, data.stundenformat, weekStart],
        ),
    );
    const vonEnd = readPeriodEnd(von);
    const bisEnd = readPeriodEnd(bis);
    const weekdays = readPeriodWeekdays(storedAs, wochentage);
    const active = readPeriodActive(aktiv);
    // Above the parts only what changes at a threshold, each read so it stays the same until then (ADR-0129, Nachtrag
    // 2026-12-08 no. 1): the Lage, today and the zone of the widget's time. What changes every minute — what is left,
    // how far ahead, the Jetzt-Marke — its parts read themselves (`PeriodMinute`).
    const period = {
        art: art ?? 'kalendertage',
        von: vonEnd,
        bis: bisEnd,
        weekdays: weekdays.days,
        off: active === false,
    } as const;
    const computed = useNowReading(now => periodLage(period, now && onTheMinute(now)), sameLage);
    const timeZone = useNowReading(now => (now ? now.zone : now));
    const today = useNowReading(now => (now ? calendarDayOf(now.at, now.zone) : undefined));
    const lage: PeriodLage = weekdays.loading && BY_WEEKDAYS.includes(computed.kind) ? { kind: 'laedt' } : computed;
    const settings: PeriodTextSettings = { lang, hours: data.stundenformat, weekStart };
    const lagezeileInput = {
        art,
        von: vonEnd,
        bis: bisEnd,
        weekdays: weekdays.days,
        now: typeof timeZone === 'string' ? { zone: timeZone } : timeZone,
    };
    const line = lagezeile(lage, lagezeileInput, settings);
    const lineSaid = lagezeileSaid(lage, lagezeileInput, settings);
    /**
     * Whether an end shows no value for want of the zone: a Zeitpunkt or a Kalendertag in the form `tag` that reads,
     * while the zone is awaited or unknown (ADR-0143 no. 6) — empty, then „–“.
     */
    const awaitsZone = (key: EndKey, end: PeriodEnd): boolean =>
        zone === undefined &&
        { von, bis }[key].needsZone &&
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
        // The usual text reads the minute: its own part writes it (`PeriodMinute`).
        usual: '',
    });
    const secondColour = useStellmeldungColour(meldung);
    const faulty = lage.kind === 'ungueltig' ? (lage.cause === 'vonUnlesbar' ? 'von' : 'bis') : undefined;
    const name = typeof data.bezeichnung === 'string' && data.bezeichnung.trim() ? data.bezeichnung : undefined;
    const typeName = translate('datetime_period_collection_widget');
    const theme = useTheme();
    const stellwertOf = { von, bis } as const;
    const reportedEnds: Ends = { von: vonEnd, bis: bisEnd };
    /**
     * Whether a Stellwert has its controls: writable, and a form of the Art that fits its data point. A form that does
     * not fit is never written (spec „Unbekannte gespeicherte Werte“), so it has no controls, as one that cannot be
     * written (spec „Sperre je Stellwert“).
     */
    const operable = {
        von: von.operable,
        bis: bis.operable,
        wochentage: wochentage.operable,
        aktiv: aktiv.operable,
    } as const;

    // The Stellfläche: open or not, its pressed head and the Offene Eingabe — above the stages, so a change of the
    // stage keeps them; only closing discards the Offene Eingabe (ADR-0134 Nr. 5).
    const [stell, setStell] = useState<Stellflaeche | undefined>(undefined);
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
    // While the Stellfläche is open it reads the minute — the start value of its Uhrzeit-Steller, a tap's time of day,
    // how far „Vergangenheit sperren“ reaches today —, closed nothing of it (ADR-0129, Nachtrag 2026-12-08 no. 1).
    const openNow = useNowReading((now): Now | undefined => (stell && now ? onTheMinute(now) : undefined), sameNow);
    const startMinutes = openNow
        ? Math.floor((Math.floor(clockAt(openNow.at, openNow.zone) / MINUTE) % 1440) / step) * step
        : 0;
    // How the ends lie on the sheet: Zeitpunkte only with a known zone (their days are locked without one).
    const endDays: EndDays =
        art === 'zeitpunkte' ? (zone === undefined ? NO_DAYS : momentDays(zone, startMinutes)) : CALENDAR_DAYS;
    /** The step that writes an end as set: none written for an end that sets nothing. */
    const endStep = (key: EndKey, end: PeriodEnd | undefined): StellwertStep => {
        const set = end && setValueOf(end);
        return set ? stellwertOf[key].step(set) : { name: key, value: undefined };
    };
    const aktivStep = (value: boolean): StellwertStep => aktiv.step({ kind: 'aktiv', on: value });
    const activate = data.beimAendernEinschalten && operable.aktiv ? aktivStep(true) : undefined;
    const nextWords = (key: EndKey): string => translate(`datetime_zeitraum_${key}_waehlen`);

    // What a press, hold or drag has stepped an end to is its Uhrzeit-Steller's; the Stellfläche shows it at once.
    const holds: Record<EndKey, TimeHold> = { von: useTimeHold(), bis: useTimeHold() };
    /** The day the time of a Zeitpunkt is set on: its end's, else today; none without a known zone. */
    const settingDay = (key: EndKey): number | undefined =>
        endDays.dayOf(stell?.input?.[key] ?? reportedEnds[key]) ?? today;
    /** The end an Uhrzeit-Steller sets to a Tageszeit: that time, or for Zeitpunkte that time on its day. */
    const endAt = (key: EndKey, minutes: number): PeriodEnd | undefined => {
        if (settingArt === 'tageszeiten') {
            return { kind: 'time', time: minutes * MINUTE };
        }
        const day = settingDay(key);
        return zone !== undefined && day !== undefined
            ? { kind: 'moment', at: momentOnClock(day * DAY + minutes * MINUTE, zone) }
            : undefined;
    };
    const heldKey = END_KEYS.find(key => holds[key].at !== undefined);
    const heldEnd = heldKey && endAt(heldKey, holds[heldKey].at!);
    // What the Offene Eingabe reads of this moment (`periodInput`): the Fremdänderung is the `ts` an end reports.
    const openContext: OpenInputContext | undefined = settingArt && {
        art: settingArt,
        reported: reportedEnds,
        ts,
        days: endDays,
        vonLocked: !operable.von,
        ...(heldKey && heldEnd && { held: { key: heldKey, end: heldEnd } }),
    };
    /**
     * Hands an event of the Stellfläche to the Offene Eingabe and carries out what it leaves: the held ends in their
     * order as one sequence, „Beim Ändern einschalten“ as its last step, and the report of that write back to it
     * (ADR-0134 Nr. 5, 8).
     */
    const act = (event: OpenInputEvent): void => {
        if (!openContext) {
            setStell(undefined);
            return;
        }
        const outcome = stellflaecheStep(stell, event, openContext);
        setStell(outcome.state);
        if (outcome.acted) {
            writing.acted();
        }
        if (outcome.ask) {
            writing.announce(nextWords(outcome.ask));
        }
        const out = outcome.write;
        if (!out) {
            return;
        }
        const steps: StellwertStep[] = out.ends.map(({ key, end }) => endStep(key, end));
        if (out.activate) {
            steps.push(aktivStep(true));
        }
        void writing
            .write(steps, { kind: out.kind, activate: out.activate ? undefined : activate })
            .then(report =>
                setStell(
                    current =>
                        stellflaecheStep(
                            current,
                            { kind: 'report', sent: out.sent, current: report.current, notSaved: report.notSaved },
                            openContext,
                        ).state,
                ),
            );
    };
    const openSetting = (key: EndKey, field: HTMLElement): void => {
        setTrigger(field);
        act({ kind: 'open', key });
    };
    const closeSetting = (): void => act({ kind: 'close' });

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
        const caption = translate(STELLWERT_LABELS[key]);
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
    // `past` tells whether a moment lies before now, on its minute.
    const beforeToday = (end: PeriodEnd | undefined, past: (at: number) => boolean): boolean =>
        !!data.vergangenheitSperren &&
        today !== undefined &&
        ((end?.kind === 'day' && end.day < today) || (end?.kind === 'moment' && past(end.at)));
    const pillsOffered = !!data.dauerPillenZeigen && operable.bis;
    // Of the moments the Dauer-Pillen on the face set, the last one now has passed: the same until the next passes, so
    // the face draws again at that threshold and not every minute.
    const facePillMoments =
        art !== undefined && pillsOffered
            ? DURATIONS[art].flatMap(duration => {
                  const target = bisAfter(vonEnd, duration, zone);
                  return target?.kind === 'moment' ? [target.at] : [];
              })
            : [];
    const lastPassed = useNowReading(now => {
        const minute = now ? Math.floor(now.at / MINUTE) * MINUTE : undefined;
        return Math.max(-Infinity, ...facePillMoments.filter(at => minute !== undefined && at < minute));
    });
    /** The Dauer-Pillen for a Von and the Bis they compare with; a tap hands the Bis it sets. */
    const pillsFor = (
        vonShown: PeriodEnd,
        bisShown: PeriodEnd,
        pick: (target: PeriodEnd, step: StellwertStep) => void,
        past: (at: number) => boolean,
    ): PillsView | undefined =>
        art !== undefined && pillsOffered
            ? {
                  label: translate('datetime_dauer_pillen'),
                  locked: von.held || bis.held,
                  pills: DURATIONS[art].map((duration): Pill => {
                      const target = bisAfter(vonShown, duration, zone);
                      const step = target && !beforeToday(target, past) ? endStep('bis', target) : undefined;
                      return {
                          key: duration.key,
                          label: durationLabel(duration, lang),
                          name: translate('datetime_zeitraum_pille_name', durationLabel(duration, lang, true)),
                          active: !!target && sameEnd(target, bisShown),
                          onClick: step?.value === undefined || !target ? undefined : () => pick(target, step),
                      };
                  }),
              }
            : undefined;
    const pills = pillsFor(
        vonEnd,
        bisEnd,
        (_target, step) => void writing.write([step], { kind: 'discrete', activate }),
        at => at <= lastPassed,
    );
    const view: PeriodView = {
        name,
        first: line.first,
        firstSaid: lineSaid.first,
        firstColour: line.firstTone === 'neutral' ? label : undefined,
        meldung,
        meldungColour: secondColour,
        fields: [fieldOf('von', vonEnd), fieldOf('bis', bisEnd)],
        toggle,
        minute: { art, von: vonEnd, bis: bisEnd, weekdays: weekdays.days, lage, settings },
        pills,
    };

    /** An end set by the Uhrzeit-Steller, which holds a press or hold itself and sets the final value once. */
    const stepped = (key: EndKey, minutes: number): void => {
        const end = endAt(key, minutes);
        if (end) {
            act({ kind: 'step', key, end });
        }
    };
    /** What the Stellfläche shows and does, for its pressed head and Offene Eingabe. */
    let setting: SettingView | undefined;
    if (stell && openContext) {
        const shownView = stellflaecheView(stell, openContext);
        const { pressed, shown } = shownView;
        const settingKind: Art = openContext.art;
        const toneOf = (key: EndKey): HeadView['tone'] => shownView.tone[key];
        // A day in the form `tag` cannot be written without the zone (ADR-0137); a running sequence locks its days.
        // Zeitpunkte need the zone for every day and every step.
        const withoutZone =
            zone === undefined && END_KEYS.some(key => stellwertOf[key].bound && stellwertOf[key].needsZone);
        const running = von.inSequence || bis.inSequence;
        const setters: SetterView[] = [];
        let sheet: SheetView | undefined;
        if (settingKind === 'tageszeiten') {
            for (const key of END_KEYS) {
                const end = shown[key];
                setters.push({
                    key,
                    caption: translate(STELLWERT_LABELS[key]),
                    value: setterValueOf(end, undefined),
                    start: startMinutes,
                    locked: stellwertOf[key].held || !operable[key],
                    open: shownView.open[key],
                    tone: toneOf(key),
                    onSet: minutes => stepped(key, minutes),
                    hold: holds[key],
                });
            }
        } else {
            const heads: HeadView[] = END_KEYS.map(key => ({
                key,
                caption: translate(STELLWERT_LABELS[key]),
                text: fieldText(shown[key], zone, settings),
                said: fieldSaid(shown[key], zone, settings),
                pressed: pressed === key,
                open: shownView.open[key],
                tone: toneOf(key),
                locked: !operable[key],
            }));
            const { selection } = shownView;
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
            sheet = {
                heads,
                onPress: key => act({ kind: 'press', key }),
                selection,
                home: shownView.home,
                dayInfo,
                onDay: day => act({ kind: 'tap', day }),
                onPaged: title => writing.announce(title),
            };
            if (settingKind === 'zeitpunkte') {
                const end = shown[pressed];
                const day = settingDay(pressed);
                setters.push({
                    key: pressed,
                    caption: translate(STELLWERT_LABELS[pressed]),
                    value: setterValueOf(end, zone),
                    start: startMinutes,
                    ...(data.vergangenheitSperren && openNow && today !== undefined && day !== undefined && day <= today
                        ? {
                              min:
                                  day < today
                                      ? 1440
                                      : Math.floor((clockAt(openNow.at, openNow.zone) - today * DAY) / MINUTE),
                          }
                        : undefined),
                    locked: withoutZone || day === undefined || stellwertOf[pressed].held || !operable[pressed],
                    open: false,
                    tone: toneOf(pressed),
                    onSet: minutes => stepped(pressed, minutes),
                    hold: holds[pressed],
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
                          void writing.write([wochentage.step({ kind: 'wochentage', days: chosen })], {
                              kind: 'stepping',
                              activate,
                          }),
                  }
                : undefined;
        const discardAction = {
            key: 'discard',
            label: translate('datetime_zeitraum_verwerfen'),
            onClick: () => act({ kind: 'discard' }),
        };
        const said = shownView.hint;
        let hint: HintView | undefined;
        if (said?.kind === 'notSaved') {
            hint = {
                text: translate('datetime_stellmeldung_nicht_gespeichert'),
                tone: 'error',
                actions: [
                    {
                        key: 'retry',
                        label: translate('datetime_zeitraum_erneut_schreiben'),
                        onClick: () => act({ kind: 'retry' }),
                    },
                    discardAction,
                ],
            };
        } else if (said?.kind === 'conflict') {
            hint = {
                text: translate(
                    'datetime_zeitraum_konflikt',
                    translate(STELLWERT_LABELS[said.key]),
                    fieldText(reportedEnds[said.key], zone, settings),
                ),
                tone: 'usual',
                actions: [discardAction],
            };
        } else if (said?.kind === 'open') {
            hint = {
                text: [causeOf(said.validity), said.next && nextWords(said.next)].filter(Boolean).join(' · '),
                tone: 'usual',
                actions: [discardAction],
            };
        } else if (withoutZone && zoneReading === null) {
            // Only once the zone is unknown: while it loads the days are locked and the line stays empty.
            hint = { text: translate('datetime_stellmeldung_zeitzone_unbekannt'), tone: 'error', actions: [] };
        }
        const pickedPills = pillsFor(
            shown.von,
            shown.bis,
            target => act({ kind: 'pill', bis: target }),
            at => openNow !== undefined && at < openNow.at,
        );
        const { conflict } = shownView;
        setting = {
            ...(sheet && { sheet }),
            setters,
            ...(weekdaysView && { weekdays: weekdaysView }),
            hint,
            pills: pickedPills,
            conflictKey: conflict ? `${conflict.key} ${String(conflict.ts)}` : undefined,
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
    /** The Stellwerte whose data point says it cannot be written (not those chosen to be only shown, ADR-0143 no. 3). */
    const readOnly = [von, bis, wochentage, aktiv].filter(stellwert => stellwert.readOnly).map(({ name }) => name);
    const meldungLine = useMeldungLine();
    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweis.
    const leftOutAt = leftOutPer(PERIOD_LEFT_OUT, input, writable);
    const drawStage = (stage: SizeStage, box: MeasuredBox): ReactElement => {
        const plan = periodPlan(box, input, stage === 'mini' ? 'mini' : stage);
        return (
            <>
                {/* The tile shows it in its Lagezeile; a stage in its plan's place, if it has one. */}
                {meldungLine.tell(stage === 'mini' || plan.meldungAt !== 'none')}
                <PeriodPlaceNotes
                    reasons={() => leftOutAt(stage, box).reasons()}
                    readOnly={readOnly}
                />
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
    const opens = (stage: SizeStage, box: MeasuredBox): boolean => leftOutAt(stage, box).opens;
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
                        {drawStage(stage, box)}
                    </>
                )}
                renderTile={box => drawStage('mini', box)}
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
                size={stellflaecheSizeOf(setting, inset, screen, themeSpacingPx(theme, 1))}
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
