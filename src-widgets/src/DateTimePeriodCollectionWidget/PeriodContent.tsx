/**
 * The content of the Zeitraum: its Stellwerte read once for every stage, and the face of each stage (ADR-0138).
 *
 * @module DateTimePeriodCollectionWidget/PeriodContent
 * @remarks
 * The writing and the Stellwerte live here, above the size stages, so a stage change or the Mini-Dialog keeps them
 * (spec „Zustände über den Stufen“). The face shows only reported values; the Lage is computed from them and the
 * widget's „now“, which draws again on the shared change of the minute and never between two minutes.
 */
import { Box, ButtonBase } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { calendarDayOf } from '../lib/datetime/calendarDay';
import type { SheetDayInfo, SheetSelection } from '../lib/datetime/MonthSheet';
import { useNow } from '../lib/datetime/now';
import { artAsStored, readPeriodData } from '../lib/datetime/periodFields';
import { stellmeldungErrorColour, stellmeldungOf, useStellmeldungColour } from '../lib/datetime/stellmeldung';
import { StellwertLiveRegion, useStellwert, useStellwertWriting, type StellwertStep } from '../lib/datetime/stellwerte';
import { writtenValue } from '../lib/datetime/stellwertForms';
import PillRow, { type Pill } from '../lib/widgetFamily/PillRow';
import { pillSizes } from '../lib/widgetFamily/pillSizes';
import { translate } from '../lib/translate';
import { useNeutralColors } from '../lib/widgetFamily/neutralSurface';
import MiniDialog from '../lib/widgetFamily/MiniDialog';
import SizeStages, { contentInsetPx } from '../lib/widgetFamily/SizeStages';
import { useAccentColors } from '../lib/widgetFamily/accentSurface';
import type { DrawnStage, MeasuredBox } from '../lib/widgetFamily/stageRule';
import type { DateTimePeriodCollectionContextProps } from '../types';
import { isArt, periodLage, periodValidity, type PeriodEnd, type PeriodLage } from './periodLage';
import { fieldsBeside, PERIOD_DESIGN, PERIOD_START, periodStage, SETTING_BOX } from './periodPlan';
import {
    END_KEYS,
    heldEnds,
    isValid,
    nextStep,
    sheetSelectionOf,
    shownEnds,
    tapDay,
    type EndKey,
    type Ends,
    type OpenInput,
} from './periodInput';
import PeriodSetting, { type HeadView, type HintView } from './PeriodSetting';
import { readPeriodActive, readPeriodEnd, readPeriodWeekdays } from './periodReading';
import { lagezeile, valueText, type PeriodTextSettings } from './periodTexts';
import { bisAfter, DURATIONS, durationLabel, sameEnd, setValueOf } from './periodDurations';
import PeriodSwitch from './PeriodSwitch';
import PeriodBar from './PeriodBar';
import { barGeometry, type BarGeometry } from './barGeometry';

const D = PERIOD_DESIGN;

/** The Lagen that need the Wochentage: while they load, the Lagezeile waits. */
const BY_WEEKDAYS: readonly PeriodLage['kind'][] = ['laeuft', 'geplant', 'keinTag'];

/** One of the fields Von and Bis as the face shows it. */
interface FieldView {
    readonly key: 'von' | 'bis';
    readonly caption: string;
    readonly text: string;
    /** `neutral`: nicht gesetzt; `error`: the field at fault, in the palette's error outline. */
    readonly tone: 'value' | 'neutral' | 'error';
    /** Opens the Stellfläche from this field, the element the focus returns to; none: the field only shows. */
    readonly onOpen?: (field: HTMLElement) => void;
    /** Its accessible name as a button. */
    readonly name: string;
}

/** What every stage of the face shows. */
interface PeriodView {
    readonly name: string | undefined;
    readonly first: string;
    readonly firstColour: string | undefined;
    readonly second: string;
    readonly secondColour: string | undefined;
    readonly fields: readonly FieldView[];
    /** The switch, only with a writable Aktiv. */
    readonly toggle?: {
        readonly on: boolean;
        readonly locked: boolean;
        readonly name: string;
        readonly onToggle: () => void;
    };
    /** The bar. */
    readonly bar: BarGeometry;
    /** The Dauer-Pillen, only while shown and with a writable Bis. */
    readonly pills?: { readonly pills: readonly Pill[]; readonly locked: boolean; readonly label: string };
}

/** The sizes of the pill row at Maßstab 1. */
const PILL_SIZES = pillSizes(1);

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

/** Props of {@link PeriodFace}. */
interface PeriodFaceProps {
    readonly view: PeriodView;
    readonly stage: DrawnStage;
    readonly box: MeasuredBox;
}

/**
 * The Lagezeile: the first part, the Hauptanzeige, and the second, the place of the Stellmeldung.
 *
 * @param props - Component props.
 * @param props.view - What the face shows.
 * @returns The line.
 */
function LageLine({ view }: { readonly view: PeriodView }): ReactElement {
    return (
        <Box data-period-lage>
            <Box
                sx={{ fontSize: D.lage, lineHeight: D.lageLine, minHeight: `${D.lage * D.lageLine}px` }}
                style={{ color: view.firstColour }}
            >
                {view.first}
            </Box>
            <Box
                sx={{ fontSize: D.second, lineHeight: D.secondLine, minHeight: `${D.second * D.secondLine}px` }}
                style={{ color: view.secondColour }}
            >
                {view.second}
            </Box>
        </Box>
    );
}

/**
 * The name line: the Bezeichnung, cut short where it is long.
 *
 * @param props - Component props.
 * @param props.name - The Bezeichnung.
 * @returns The line; none without a name.
 */
function NameLine({ name }: { readonly name: string | undefined }): ReactElement | null {
    if (!name) {
        return null;
    }
    return (
        <Box
            data-period-name
            sx={{
                flex: 1,
                minWidth: 64,
                fontSize: D.name,
                lineHeight: D.nameLine,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
            }}
        >
            {name}
        </Box>
    );
}

/**
 * The face of a stage.
 *
 * @param props - Component props.
 * @param props.view - What it shows.
 * @param props.stage - Voll or Einfach.
 * @param props.box - Its box.
 * @returns The face.
 */
function PeriodFace({ view, stage, box }: PeriodFaceProps): ReactElement {
    const theme = useTheme();
    const { line, label } = useNeutralColors();
    const accentLine = useAccentColors().line;
    const error = stellmeldungErrorColour(theme);
    if (stage === 'einfach') {
        const [von, bis] = view.fields;
        return (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${D.gap}px` }}>
                <NameLine name={view.name} />
                <LageLine view={view} />
                <Box
                    data-period-span
                    sx={{ fontSize: D.value, lineHeight: D.valueLine }}
                >
                    {`${von.text} – ${bis.text}`}
                </Box>
            </Box>
        );
    }
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: `${D.gap}px` }}>
            {view.name || view.toggle ? (
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: `${D.gap}px` }}>
                    <NameLine name={view.name} />
                    {view.toggle ? <PeriodSwitch {...view.toggle} /> : null}
                </Box>
            ) : null}
            <LageLine view={view} />
            <PeriodBar geometry={view.bar} />
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: fieldsBeside(box) ? '1fr 1fr' : '1fr',
                    gap: `${D.gap}px`,
                }}
            >
                {view.fields.map(field => (
                    <Box
                        key={field.key}
                        data-period-field={field.key}
                        {...(field.onOpen && {
                            component: ButtonBase,
                            'aria-label': field.name,
                            onClick: (event: { currentTarget: HTMLElement }) => field.onOpen?.(event.currentTarget),
                        })}
                        sx={{
                            display: 'block',
                            textAlign: 'left',
                            width: '100%',
                            boxSizing: 'border-box',
                            '&.Mui-focusVisible': { outline: '2px solid', outlineColor: accentLine, outlineOffset: 2 },
                            padding: `${D.fieldPad}px`,
                            borderRadius: 1,
                            border: '1px solid',
                            borderStyle: 'solid',
                            minWidth: 0,
                        }}
                        style={{ borderColor: field.tone === 'error' ? error : line }}
                    >
                        <Box
                            component="span"
                            sx={{ display: 'block', fontSize: D.caption, lineHeight: D.captionLine }}
                            style={{ color: label }}
                        >
                            {field.caption}
                        </Box>
                        <Box
                            component="span"
                            sx={{
                                display: 'block',
                                fontSize: D.value,
                                lineHeight: D.valueLine,
                                minHeight: `${D.value * D.valueLine}px`,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                            }}
                            style={{ color: field.tone === 'neutral' ? label : undefined }}
                        >
                            {field.text}
                        </Box>
                    </Box>
                ))}
            </Box>
            {view.pills ? (
                <PillRow
                    pills={view.pills.pills}
                    label={view.pills.label}
                    sizes={PILL_SIZES}
                    locked={view.pills.locked}
                />
            ) : null}
        </Box>
    );
}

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
    readonly heads: readonly HeadView[];
    readonly selection: SheetSelection;
    readonly home: number | undefined;
    readonly dayInfo: (day: number) => SheetDayInfo;
    readonly onDay: (day: number) => void;
    readonly hint: HintView | undefined;
    readonly pills: PillsView | undefined;
    /** The end changed from outside and its `ts`, while the Offene Eingabe holds it. */
    readonly conflictKey: string | undefined;
    readonly conflictText: string | undefined;
}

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
 * The size of the Stellfläche's dialog: its content at Maßstab 1 and the hull's spacing.
 *
 * @param inset - The Inhaltsabstand in px.
 * @returns The size.
 */
const settingSize = (inset: number): MeasuredBox => ({
    width: SETTING_BOX.width + 2 * inset,
    height: SETTING_BOX.height + inset,
});

/**
 * The content of the Zeitraum.
 *
 * @param props - Component props.
 * @param props.weekStart - The Wochenbeginn, 0 = Sunday.
 * @param props.storedArt - `art` as the project stores it.
 * @returns The content (empty before the first measurement).
 */
export default function PeriodContent({
    weekStart,
    storedArt,
}: {
    readonly weekStart: number;
    readonly storedArt: unknown;
}): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimePeriodCollectionContextProps;
    const data = useMemo(() => readPeriodData(widget.data), [widget.data]);
    const writing = useStellwertWriting();
    const von = useStellwert('von', writing);
    const bis = useStellwert('bis', writing);
    const wochentage = useStellwert('wochentage', writing);
    const aktiv = useStellwert('aktiv', writing);
    const now = useNow('minute');
    const zone = now ? now.zone : undefined;
    const { label } = useNeutralColors();

    const storedAs = artAsStored(storedArt, data.art);
    const art = isArt(storedAs) ? storedAs : undefined;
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
    const line = lagezeile(lage, { art, von: vonEnd, bis: bisEnd, weekdays: weekdays.days, now }, settings);
    const meldung = stellmeldungOf({
        notSaved: [von, bis, wochentage, aktiv].some(stellwert => stellwert.notSaved),
        unreadable: line.cause ?? (weekdays.unreadable && translate('datetime_stellmeldung_wochentage_unlesbar')),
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

    // The Stellfläche: open or not, its pressed head and the Offene Eingabe — above the stages, so a change of the
    // stage keeps them; only closing discards the Offene Eingabe (ADR-0134 Nr. 5).
    const [stell, setStell] = useState<SettingState | undefined>(undefined);
    /** The field it was opened from: the focus returns there. */
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);
    /** The `ts` each end reports now. */
    const ts: Record<EndKey, unknown> = { von: von.ts, bis: bis.ts };
    const wasOpen = useRef(false);
    useEffect(() => {
        if (wasOpen.current && !stell && trigger?.isConnected) {
            trigger.focus();
        }
        wasOpen.current = stell !== undefined;
    }, [stell, trigger]);

    const settingArt = art === 'kalendertage' ? art : undefined;
    const valueOfEnd = (key: EndKey, end: PeriodEnd | undefined): StellwertStep['value'] => {
        const set = end && setValueOf(end);
        return set && writtenValue(set, { form: formOf[key], type: stellwertOf[key].type, zone });
    };
    const aktivStep = (value: boolean): StellwertStep => ({
        stellwert: aktiv,
        value: writtenValue({ kind: 'aktiv', on: value }, { type: aktiv.type }),
    });
    const activate = data.beimAendernEinschalten && aktiv.writable ? aktivStep(true) : undefined;
    const nextWords = (key: EndKey): string => translate(`datetime_zeitraum_${key}_waehlen`);

    /**
     * Holds what the user set, or writes it once Von and Bis fit together: the held ends in their order, as one
     * sequence, „Beim Ändern einschalten“ as its last step. What the sequence does not save becomes the Offene
     * Eingabe again while the Stellfläche stays open (ADR-0134 Nr. 8).
     */
    const commit = (input: OpenInput, pressed: EndKey): void => {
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
        setStell({ ...stell, pressed, input: undefined });
        const thisOpening = stell.opening;
        void writing
            .write(steps, { kind: 'discrete', activate: input.activate ? undefined : activate })
            .then(report => {
                if (!report.current) {
                    return;
                }
                const failed = held.filter(key => report.notSaved.includes(key));
                const aktivFailed = report.notSaved.includes('aktiv');
                if (!failed.length && !aktivFailed) {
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
        const text = fieldText(end, zone, settings);
        const caption = translate(`datetime_stellwert_${key}`);
        return {
            key,
            caption,
            text,
            tone: faulty === key ? 'error' : end.kind === 'leer' ? 'neutral' : 'value',
            name: [translate('datetime_zeitraum_einstellen', caption), text].filter(Boolean).join(', '),
            onOpen: settingArt && stellwertOf[key].writable ? field => openSetting(key, field) : undefined,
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
    const toggle = aktiv.writable
        ? {
              on,
              locked: aktiv.held || (!on && !valid),
              name: translate('datetime_zeitraum_aktiv_name', name ?? typeName),
              onToggle: () => void writing.write([aktivStep(!on)], { kind: 'discrete' }),
          }
        : undefined;
    // „Vergangenheit sperren“: no new choice before today; without a known today it locks nothing.
    const beforeToday = (end: PeriodEnd | undefined): boolean =>
        !!data.vergangenheitSperren && today !== undefined && end?.kind === 'day' && end.day < today;
    /** The Dauer-Pillen for a Von and the Bis they compare with; a tap hands the Bis it sets. */
    const pillsFor = (
        vonShown: PeriodEnd,
        bisShown: PeriodEnd,
        pick: (target: PeriodEnd, value: StellwertStep['value']) => void,
    ): PillsView | undefined =>
        art !== undefined && data.dauerPillenZeigen && bis.writable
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
        firstColour: line.firstTone === 'neutral' ? label : undefined,
        second: meldung?.text ?? '',
        secondColour,
        fields: [fieldOf('von', vonEnd), fieldOf('bis', bisEnd)],
        toggle,
        bar,
        pills,
    };

    const setting = stell && settingArt ? settingOf(stell.pressed, stell.input, settingArt) : undefined;
    /** What the Stellfläche shows and does, for its pressed head and Offene Eingabe. */
    function settingOf(pressed: EndKey, input: OpenInput | undefined, settingKind: 'kalendertage'): SettingView {
        const shown = shownEnds(reportedEnds, input);
        const validity = periodValidity(settingKind, shown.von, shown.bis);
        const shownFaulty =
            validity.kind === 'ungueltig' ? (validity.cause === 'vonUnlesbar' ? 'von' : 'bis') : undefined;
        const heads: HeadView[] = END_KEYS.map(key => ({
            key,
            caption: translate(`datetime_stellwert_${key}`),
            text: fieldText(shown[key], zone, settings),
            pressed: pressed === key,
            open: input?.[key] !== undefined,
            tone: shownFaulty === key && !input ? 'error' : shown[key].kind === 'leer' ? 'neutral' : 'value',
            locked: !stellwertOf[key].writable,
        }));
        // A day in the form `tag` cannot be written without the zone (ADR-0137); a running sequence locks its days.
        const withoutZone = zone === undefined && END_KEYS.some(key => stellwertOf[key].bound && formOf[key] === 'tag');
        const running = von.inSequence || bis.inSequence;
        const selection = sheetSelectionOf(settingKind, shown);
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
                locked: withoutZone || running || beforeToday({ kind: 'day', day }),
                words,
            };
        };
        const onDay = (day: number): void => {
            const tapped = tapDay(settingKind, pressed, day, reportedEnds, input, ts);
            commit(tapped.input, tapped.pressed);
        };
        const conflict = heldEnds(input).find(key => !Object.is(input?.base[key], stellwertOf[key].ts));
        const discardAction = { key: 'discard', label: translate('datetime_zeitraum_verwerfen'), onClick: discard };
        let hint: HintView | undefined;
        if (input?.notSaved) {
            hint = {
                text: translate('datetime_stellmeldung_nicht_gespeichert'),
                tone: 'error',
                actions: [
                    {
                        key: 'retry',
                        label: translate('datetime_zeitraum_erneut_schreiben'),
                        onClick: () => commit({ ...input, notSaved: undefined }, pressed),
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
        } else if (input) {
            const next = nextStep(input, validity);
            hint = {
                text: [causeOf(validity), next && nextWords(next)].filter(Boolean).join(' · '),
                tone: 'usual',
                actions: [discardAction],
            };
        } else if (withoutZone) {
            hint = { text: translate('datetime_stellmeldung_zeitzone_unbekannt'), tone: 'error', actions: [] };
        }
        const pickedPills = pillsFor(shown.von, shown.bis, target =>
            commit({ ...input, bis: target, base: { ...input?.base, bis: ts.bis }, notSaved: undefined }, 'bis'),
        );
        const homeEnd = shown[pressed];
        return {
            heads,
            selection,
            home: homeEnd.kind === 'day' ? homeEnd.day : undefined,
            dayInfo,
            onDay,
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

    return (
        <>
            {stell ? null : <StellwertLiveRegion writing={writing} />}
            <SizeStages
                rule={periodStage}
                data={undefined}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => (
                    <PeriodFace
                        view={view}
                        stage={stage}
                        box={box}
                    />
                )}
                renderTile={() => (
                    <Box sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <NameLine name={name} />
                        <Box
                            sx={{ fontSize: D.second, lineHeight: D.secondLine }}
                            style={{ color: view.firstColour }}
                        >
                            {view.first}
                        </Box>
                    </Box>
                )}
                // Voll shows everything; a smaller stage shows less, and the whole surface opens the rest.
                tap={{
                    opens: stage => stage !== 'voll',
                    label: translate('datetime_zeitraum_oeffnen'),
                    controls: ['voll'],
                }}
                name={name}
                typeName={typeName}
                statusText={view.first}
                dialogSize={PERIOD_START.dialogSize}
            />
            <MiniDialog
                open={setting !== undefined}
                onClose={closeSetting}
                title={name ?? typeName}
                label={name ?? typeName}
                size={settingSize(contentInsetPx(theme, data.inhaltsabstand))}
                inset={contentInsetPx(theme, data.inhaltsabstand)}
            >
                {setting && stell ? (
                    <PeriodSetting
                        heads={setting.heads}
                        onPress={key => setStell(current => current && { ...current, pressed: key })}
                        weekStart={weekStart}
                        selection={setting.selection}
                        home={setting.home}
                        dayInfo={setting.dayInfo}
                        onDay={setting.onDay}
                        onPaged={title => writing.announce(title)}
                        pills={setting.pills}
                        hint={setting.hint}
                        writing={writing}
                    />
                ) : null}
            </MiniDialog>
        </>
    );
}
