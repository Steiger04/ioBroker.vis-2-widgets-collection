/**
 * The content of the Wecker (ADR-0136): its Stellwerte read and written, through the size stages of the family.
 *
 * @module widgets/families/datetime/DateTimeAlarmCollectionWidget/AlarmContent
 * @remarks
 * The writing and the Stellwerte live here, above the stages (`widgets/families/datetime/shared/stellwerte`): a stage change or the
 * Mini-Dialog loses no waiting value. The Wecker writes only from the handler of a user action — a turn of a wheel, a
 * tap on a Wochentag key (both after the Schreibkette's rest), the switch (at once) —, never on mount, by a timer or
 * an effect (ADR-0134). Its start value — now in its zone, rounded down to the Minutenschritt, 00:00 without a now —
 * is where the first step begins and is never written by itself. The Nächste-Zeile is read on the family's beat and
 * draws again only when its text changes (ADR-0129).
 */
import { useContext, useLayoutEffect, useMemo, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { readAlarmData } from './alarmFields';
import { leftOutPer } from '@/widgets/families/datetime/shared/leftOutReasons';
import { useLocation } from '@/widgets/families/datetime/shared/location';
import { minuteStepOf } from '@/widgets/families/datetime/shared/minuteStep';
import { useNowReading } from '@/widgets/families/datetime/shared/now';
import { stellmeldungOf } from '@/widgets/families/datetime/shared/stellmeldung';
import {
    StellwertDialogLiveRegion,
    StellwertLiveRegion,
    useStellwert,
    useStellwertWriting,
    type StellwertStep,
} from '@/widgets/families/datetime/shared/stellwerte';
import { STELLWERT_LABELS } from '@/widgets/families/datetime/shared/stellwertFields';
import { useMeldungLine } from '@/widgets/families/datetime/shared/meldungLine';
import { sunHeight } from '@/widgets/families/datetime/shared/sun';
import { useTextWidths } from '@/widgets/families/datetime/shared/textWidths';
import { useTimeHold } from '@/widgets/families/datetime/shared/TimeSetter';
import { has12Hours } from '@/widgets/families/datetime/shared/timeOfDay';
import { weekStartOf } from '@/widgets/families/datetime/shared/weekdays';
import { heightWithoutPlace } from '@/widgets/families/datetime/shared/wakeSky';
import { clockAt, nextOccurrence } from '@/widgets/families/datetime/shared/zoneClock';
import { translate } from '@/core/util/translate';
import SizeStages from '@/widgets/families/shared/SizeStages';
import type { MeasuredBox, SizeStage } from '@/widgets/families/shared/stageRule';
import type { DateTimeAlarmCollectionContextProps } from '@/types';
import AlarmFace from './AlarmFace';
import AlarmPlaceNotes from './AlarmPlaceNotes';
import { nextLineSaid, nextLineText } from './alarmNext';
import { ALARM_LEFT_OUT, ALARM_START, alarmPlan, alarmStage, alarmTexts, type AlarmInput } from './alarmPlan';
import { alarmActiveOf, alarmDaysOf, alarmTimeOf, alarmTimeSaid } from './alarmState';
import { alarmDaysWords, alarmKeyWords, alarmMeldungWords, alarmNextWords } from './alarmWords';
import { WAKE_SURFACE } from './wakeScene';

/** A minute in ms; a day in minutes. */
const MINUTE = 60_000;
const DAY_MINUTES = 1440;

/** In steps of so many degrees the sky of a Wecker follows the sun: finer ones no eye tells apart. */
const SKY_STEP = 0.5;

/** Props of {@link AlarmContent}. */
export interface AlarmContentProps {
    /** Told whether the Wecker will ring: then its card is the sky of that moment. */
    readonly onRinging?: (ringing: boolean) => void;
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
 * @param props.onRinging - Told whether the Wecker will ring.
 * @returns The content (empty before the first measurement).
 */
export default function AlarmContent({ weekStart, onRinging }: AlarmContentProps): ReactElement {
    const { widget, lang } = useContext(CollectionContext) as DateTimeAlarmCollectionContextProps;
    const data = useMemo(() => readAlarmData(widget.data), [widget.data]);
    const writing = useStellwertWriting();
    // Each Stellwert by its Art; its handle tells the panel its note (ADR-0142 no. 9).
    const tageszeit = useStellwert('tageszeit', writing, { art: 'tageszeit' });
    const wochentage = useStellwert('wochentage', writing, { art: 'wochentage' });
    const aktiv = useStellwert('aktiv', writing, { art: 'aktiv' });
    const step = minuteStepOf(data.minutenschritt);
    const start = weekStart ?? weekStartOf(undefined, lang);

    // What a press, hold or drag has stepped to is the Uhrzeit-Steller's; the Wecker shows it at once (ADR-0136 no. 4).
    const timeHold = useTimeHold();
    const read = alarmTimeOf(tageszeit);
    const time = timeHold.at === undefined ? read : { ...read, value: { kind: 'time' as const, minutes: timeHold.at } };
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
    // The sun over the moment it rings next; none while it will not: off, on no day, without a readable time.
    const rings = minutes !== undefined && !active.off && days.recurs?.length !== 0;
    const { point } = useLocation();
    const height = useNowReading(now => {
        if (!rings) {
            return undefined;
        }
        const at = now && point && nextOccurrence(minutes * MINUTE, now, days.recurs);
        return Math.round((at ? sunHeight(at, point) : heightWithoutPlace(minutes)) / SKY_STEP) * SKY_STEP;
    });
    const sun = useMemo(
        () => (height === undefined || minutes === undefined ? undefined : { height, minutes }),
        [height, minutes],
    );
    useLayoutEffect(() => onRinging?.(rings), [onRinging, rings]);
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

    // Beside the keys the Nächste-Zeile is the one place, and says „An keinem Tag“ where there is no next.
    const joined = stellmeldungOf({
        notSaved,
        unreadable: timeUnreadable || days.candidates.unreadable,
        notSet: tageszeit.status === 'notSet' || days.candidates.notSet,
        off,
        usual: next || days.candidates.usual,
    });

    // „Beim Ändern einschalten“: Aktiv = on as the last step, while it has controls and reads off (the writing checks
    // that), as in the Zeitraum.
    const activate: StellwertStep | undefined =
        data.beimAendernEinschalten === true && aktiv.operable ? aktiv.step({ kind: 'aktiv', on: true }) : undefined;
    // The Uhrzeit-Steller holds a press or hold itself and sets the final value once (ADR-0136 no. 4).
    const onSet = (to: number): void =>
        void writing.write([tageszeit.step({ kind: 'tageszeit', time: to * MINUTE })], { kind: 'stepping', activate });
    const onDays = (chosen: number[]): void =>
        void writing.write([wochentage.step({ kind: 'wochentage', days: chosen })], { kind: 'stepping', activate });
    const onSwitch = (): void =>
        void writing.write([aktiv.step({ kind: 'aktiv', on: !active.on })], { kind: 'discrete' });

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
    const readOnly = [tageszeit, wochentage, aktiv]
        .filter(stellwert => stellwert.readOnly)
        .map(({ name: stellwert }) => translate(STELLWERT_LABELS[stellwert]));

    const meldungLine = useMeldungLine();
    // What it leaves out, asked once per stage and box for the Mini-Dialog and the Platzhinweis.
    const leftOutAt = leftOutPer(ALARM_LEFT_OUT, input, writable);
    /** Whether a line of a plan shows the Stellmeldung: the Nächste-Zeile, the short text, or the Bezeichnung's line. */
    const carriesMeldung = (plan: ReturnType<typeof alarmPlan>): boolean =>
        plan.lines.some(line => line !== 'name') ||
        (plan.lines.includes('name') && (name !== undefined || (plan.controls && active.operable)));
    const draw = (stage: SizeStage, box: MeasuredBox): ReactElement => (
        <>
            <StellwertDialogLiveRegion writing={writing} />
            {meldungLine.tell(carriesMeldung(alarmPlan(stage, box, input)))}
            <AlarmPlaceNotes
                reasons={() => leftOutAt(stage, box).reasons()}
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
                joined={joined}
                sun={sun}
                carried={carried}
                onSet={onSet}
                timeHold={timeHold}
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
                    opens: (stage, box) => leftOutAt(stage, box).opens,
                    label: translate('datetime_wecker_oeffnen'),
                    // Where only the Tageszeit stands, the name of the surface carries the Stellmeldung.
                    description: !meldungLine.shown && carried && carried.tone !== 'usual' ? carried.text : undefined,
                    controls: ['voll'],
                }}
                name={name}
                typeName={typeName}
                dialogSize={ALARM_START.dialogSize}
                surface={rings ? WAKE_SURFACE : undefined}
            />
        </>
    );
}
