/**
 * The content of the Wecker (ADR-0136): its Stellwerte read and written, through the size stages of the family.
 *
 * @module DateTimeAlarmCollectionWidget/AlarmContent
 * @remarks
 * The writing and the Stellwerte live here, above the stages (`lib/datetime/stellwerte`): a stage change or the
 * Mini-Dialog loses no waiting value. The Wecker writes only from the handler of a user action — a step of the ±, a
 * tap on a Wochentag key (both after the Schreibkette's rest), the switch (at once) —, never on mount, by a timer or
 * an effect (ADR-0134). Its start value — now in its zone, rounded down to the Minutenschritt, 00:00 without a now —
 * is where the first step begins and is never written by itself. The Nächste-Zeile is read on the family's beat and
 * draws again only when its text changes (ADR-0129).
 */
import { useContext, useMemo, useRef, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { readAlarmData } from '../lib/datetime/alarmFields';
import { minuteStepOf } from '../lib/datetime/minuteStep';
import { useNowReading } from '../lib/datetime/now';
import { stellmeldungOf } from '../lib/datetime/stellmeldung';
import {
    StellwertDialogLiveRegion,
    StellwertLiveRegion,
    useStellwert,
    useStellwertWriting,
    type StellwertStep,
} from '../lib/datetime/stellwerte';
import { isWritableStellwert, STELLWERT_LABELS } from '../lib/datetime/stellwertFields';
import { writtenValue } from '../lib/datetime/stellwertForms';
import { useStellwertNote } from '../lib/datetime/stellwertNote';
import { useMeldungLine } from '../lib/datetime/meldungLine';
import { useTextWidths } from '../lib/datetime/textWidths';
import { has12Hours } from '../lib/datetime/timeOfDay';
import { weekStartOf } from '../lib/datetime/weekdays';
import { clockAt } from '../lib/datetime/zoneClock';
import { translate } from '../lib/translate';
import SizeStages from '../lib/widgetFamily/SizeStages';
import type { MeasuredBox, SizeStage } from '../lib/widgetFamily/stageRule';
import type { DateTimeAlarmCollectionContextProps } from '../types';
import type { WidgetData } from '@iobroker/types-vis-2';
import AlarmFace from './AlarmFace';
import AlarmPlaceNotes from './AlarmPlaceNotes';
import { nextLineSaid, nextLineText } from './alarmNext';
import { ALARM_START, alarmLeftOut, alarmPlan, alarmStage, alarmTexts, type AlarmInput } from './alarmPlan';
import { alarmActiveOf, alarmDaysOf, alarmTimeOf, alarmTimeSaid } from './alarmState';
import { alarmDaysWords, alarmKeyWords, alarmMeldungWords, alarmNextWords } from './alarmWords';

/** A minute in ms; a day in minutes. */
const MINUTE = 60_000;
const DAY_MINUTES = 1440;

/** Props of {@link AlarmContent}. */
export interface AlarmContentProps {
    /**
     * The Wochenbeginn (ADR-0132 no. 6) as the class read it from the system settings, 0 = Sunday; without them (a
     * body rendered on its own) that of the language.
     */
    readonly weekStart?: number;
}

/**
 * The content of the Wecker.
 *
 * @param props - See {@link AlarmContentProps}.
 * @param props.weekStart - The Wochenbeginn.
 * @returns The content (empty before the first measurement).
 */
export default function AlarmContent({ weekStart }: AlarmContentProps): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeAlarmCollectionContextProps;
    const data = useMemo(() => readAlarmData(widget.data), [widget.data]);
    const writing = useStellwertWriting();
    const tageszeit = useStellwert('tageszeit', writing);
    const wochentage = useStellwert('wochentage', writing);
    const aktiv = useStellwert('aktiv', writing);
    const step = minuteStepOf(data.minutenschritt);
    const start = weekStart ?? weekStartOf(undefined, lang);
    // What the panel says under each Stellwert (ADR-0142 no. 9).
    useStellwertNote('tageszeit', {
        stellwert: tageszeit,
        kind: 'tageszeit',
        form: data.tageszeitForm,
        kindName: translate(STELLWERT_LABELS.tageszeit),
    });
    useStellwertNote('wochentage', { stellwert: wochentage, kind: 'wochentage' });
    useStellwertNote('aktiv', {
        stellwert: aktiv,
        kind: 'aktiv',
        operation:
            data.beimAendernEinschalten === true &&
            !isWritableStellwert(widget.data as unknown as WidgetData, 'aktiv') &&
            translate('datetime_ausfall_einschalten'),
    });

    // The Tageszeit a press or hold of a ± has stepped to: shown at once, written once it ends (ADR-0136 no. 4).
    const [pressed, setPressed] = useState<number | undefined>(undefined);
    const pressedRef = useRef<number | undefined>(undefined);
    const read = alarmTimeOf(tageszeit, data.tageszeitForm);
    const time = pressed === undefined ? read : { ...read, value: { kind: 'time' as const, minutes: pressed } };
    const days = alarmDaysOf(wochentage, lang, start);
    const active = alarmActiveOf(aktiv);
    // Where the first step begins without a readable value: now in the widget's zone, down to the step.
    const startMinutes = useNowReading(now =>
        now ? Math.floor((Math.floor(clockAt(now.at, now.zone) / MINUTE) % DAY_MINUTES) / step) * step : 0,
    );
    const minutes = time.value.kind === 'time' ? time.value.minutes : undefined;
    const next = useNowReading(now =>
        now && minutes !== undefined && !active.off ? nextLineText(minutes, days.recurs, now, lang) : '',
    );
    const nextSaid = useNowReading(now =>
        now && minutes !== undefined && !active.off ? nextLineSaid(minutes, days.recurs, now, lang) : '',
    );
    const notSaved = tageszeit.notSaved || wochentage.notSaved || aktiv.notSaved;
    const timeUnreadable = time.value.kind === 'unlesbar' && translate('datetime_wecker_uhrzeit_unlesbar');
    const off = active.off && translate('datetime_wecker_aus');
    const nextMeldung = stellmeldungOf({
        notSaved,
        unreadable: timeUnreadable,
        notSet: tageszeit.status === 'notSet',
        off,
        usual: next,
    });
    // The Nächste-Zeile's Stellmeldung where a stage has no Nächste-Zeile: ranked together with the short text's in
    // the last line the stage shows (ADR-0143 no. 4).
    const carried = stellmeldungOf({
        notSaved,
        unreadable: timeUnreadable || days.candidates.unreadable,
        notSet: tageszeit.status === 'notSet' || days.candidates.notSet,
        off,
        usual: days.candidates.usual,
    });

    // „Beim Ändern einschalten“: Aktiv = on as the last step, while it is bound and off (the writing checks that).
    const activate: StellwertStep | undefined =
        data.beimAendernEinschalten === true && aktiv.bound
            ? { stellwert: aktiv, value: writtenValue({ kind: 'aktiv', on: true }, { type: aktiv.type }) }
            : undefined;
    const writeTime = (to: number): void =>
        void writing.write(
            [
                {
                    stellwert: tageszeit,
                    value: writtenValue(
                        { kind: 'tageszeit', time: to * MINUTE },
                        { form: time.form, type: tageszeit.type },
                    ),
                },
            ],
            { kind: 'stepping', activate },
        );
    const onStep = (to: number, byPress?: boolean): void => {
        if (byPress) {
            pressedRef.current = to;
            setPressed(to);
            return;
        }
        writeTime(to);
    };
    const onHoldEnd = (): void => {
        const to = pressedRef.current;
        pressedRef.current = undefined;
        setPressed(undefined);
        if (to !== undefined) {
            writeTime(to);
        }
    };
    const onDays = (chosen: number[]): void =>
        void writing.write(
            [
                {
                    stellwert: wochentage,
                    value: writtenValue({ kind: 'wochentage', days: chosen }, { type: wochentage.type }),
                },
            ],
            { kind: 'stepping', activate },
        );
    const onSwitch = (): void =>
        void writing.write(
            [{ stellwert: aktiv, value: writtenValue({ kind: 'aktiv', on: !active.on }, { type: aktiv.type }) }],
            { kind: 'discrete' },
        );

    const hours = data.stundenformat;
    const period = has12Hours({ lang, hours });
    const { textWidths, probes } = useTextWidths(
        useMemo(
            () =>
                alarmTexts(lang, {
                    days: () => alarmDaysWords(lang, start),
                    next: () => alarmNextWords(lang),
                    meldungen: alarmMeldungWords,
                    keys: () => alarmKeyWords(lang),
                }),
            [lang, start],
        ),
    );
    const name = typeof data.bezeichnung === 'string' && data.bezeichnung.trim() ? data.bezeichnung : undefined;
    const input: AlarmInput = useMemo(
        () => ({
            content: {
                named: name !== undefined,
                switched: active.operable,
                keyed: days.operable,
                stepped: time.operable,
                period,
            },
            textWidths,
        }),
        [name, active.operable, days.operable, time.operable, period, textWidths],
    );
    const typeName = translate('datetime_alarm_collection_widget');
    const writable = time.operable || days.operable || active.operable;
    // What cannot be written by its data point, not by the user's choice to only show (ADR-0143 no. 3).
    const readOnly =
        data.onlyDisplay === true
            ? []
            : (
                  [
                      [tageszeit, STELLWERT_LABELS.tageszeit],
                      [wochentage, STELLWERT_LABELS.wochentage],
                      [aktiv, STELLWERT_LABELS.aktiv],
                  ] as const
              )
                  .filter(([stellwert]) => stellwert.bound && !stellwert.writable)
                  .map(([, key]) => translate(key));

    const meldungLine = useMeldungLine();
    /** Whether a line of a plan shows the Stellmeldung: the Nächste-Zeile, the short text, or the Bezeichnung's line. */
    const carriesMeldung = (plan: ReturnType<typeof alarmPlan>): boolean =>
        plan.lines.some(line => line !== 'name') ||
        (plan.lines.includes('name') && (name !== undefined || (plan.controls && active.operable)));
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <>
            <StellwertDialogLiveRegion writing={writing} />
            {meldungLine.tell(carriesMeldung(alarmPlan(stage, box, input)))}
            <AlarmPlaceNotes
                stage={stage}
                box={box}
                input={input}
                readOnly={readOnly}
            />
            <AlarmFace
                plan={alarmPlan(stage, box, input)}
                name={name}
                typeName={typeName}
                lang={lang}
                hours={hours}
                textWidths={textWidths}
                time={time}
                timeSaid={alarmTimeSaid(time, tageszeit.status === 'loading', { lang, hours })}
                startMinutes={startMinutes}
                step={step}
                timeHeld={tageszeit.held}
                off={active.off}
                days={days}
                daysHeld={wochentage.held}
                weekStart={start}
                active={active}
                activeHeld={aktiv.held}
                next={nextMeldung}
                nextSaid={nextSaid}
                carried={carried}
                onStep={onStep}
                onHoldEnd={onHoldEnd}
                onDays={onDays}
                onSwitch={onSwitch}
            />
        </>
    );

    return (
        <>
            {probes}
            {/* One per widget, above the stages; the Mini-Dialog, which hides it, says from within. */}
            <StellwertLiveRegion writing={writing} />
            <SizeStages
                rule={alarmStage}
                data={input}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={draw}
                renderTile={box => draw('mini', box)}
                // Voll carries everything bound: no dialog. Einfach only shows and opens the rest while there is
                // something to set or a line is missing; the tile always lacks the Nächste-Zeile.
                tap={{
                    opens: (stage, box) =>
                        stage === 'mini' ||
                        (stage === 'einfach' && (writable || alarmLeftOut(stage, box, input).lines.length > 0)),
                    label: translate('datetime_wecker_oeffnen'),
                    // Where only the Tageszeit stands, the name of the surface carries the Stellmeldung.
                    description: !meldungLine.shown && carried && carried.tone !== 'usual' ? carried.text : undefined,
                    controls: ['voll'],
                }}
                name={name}
                typeName={typeName}
                dialogSize={ALARM_START.dialogSize}
            />
        </>
    );
}
