/**
 * The Raumthermostat-Inhalt: the Raumthermostat without the Collection frame (ADR-0122 Nr. 10,
 * Nachtrag K1).
 *
 * @module widgets/families/heating/HeatingThermostatCollectionWidget/ThermostatContent
 * @remarks
 * Takes the entry number and renders nothing of the frame: the Raumthermostat widget shows it inside
 * its frame, a house type shows it for one of its entries in the entry dialog
 * (`widgets/families/heating/shared/EntryDialog`) by its dialog description ({@link thermostatDialog}: dialog
 * size and type name, also read by its own Mini-Dialog). The size-stage module (`widgets/families/shared/SizeStages`, ADR-0122) decides by
 * the Content-Box it finds — the frame's, or the dialog's own box, where the module's dialog
 * context gives the dialog's stage (never below Einfach, no dialog in the dialog): the type's rule
 * (`thermostatStages`) gives Voll, Einfach or Mini, the plan of the box (`thermostatPlan`) the
 * arrangement, its Maßstab and the sizes of every part; the content draws all of its parts at those
 * sizes alike — none sets a size of its own — and the arrangements (`ThermostatStage`) alone place
 * them, Mini is the module's tile filled with the set-point. The parts: the Kartenkopf
 * (`widgets/families/heating/shared/Kartenkopf`: symbol, Bezeichnung, Unterzeile and status chip in Groß; name and chip
 * in Mittel and Kompakt; stacked in Quer), the set-point in the dial and big set-point places, the
 * actual temperature below it in the dial, the Hinweiszeile (`widgets/families/heating/shared/HintLine`: always in Groß, only for a
 * Meldung in Mittel; in Quer, Kompakt and the tile's footer a Meldung replaces the actual
 * temperature) and the readings bar of Groß (`ThermostatReadings`). The status (`widgets/families/heating/shared/zoneStatus`)
 * also names the tile's sign; an unreachable device is drawn dimmed and stays operable. Every value
 * reads honestly through the Heizzonen-Lesung (`widgets/families/heating/shared/zoneReading`), bound once to the entry
 * number: „–" while bound without a value or not yet reported.
 *
 * Operating (stage-1 spec „Bedienen"): what each key writes where, and whether it may, is the
 * action module's answer (`thermostatActions`): ± (dial, big set-point, tile) and the ring of the
 * dial (Voll) step the set-point on its scale, the pills of Groß (`widgets/families/shared/PillRow`) are
 * Absenk, Komfort and Aus, the operating-mode segment (`widgets/families/heating/shared/Segment`) Auto, Manuell and
 * Boost, each with its symbol, and the running Urlaub stands with its end in a pill row of its own. The content only draws them and hangs the write of each
 * action's target on it (`useThermostatWrites`): exactly one state per action through the write
 * chain (`widgets/families/heating/shared/useMeaningWrite`), never into a target the Heizzonen-Lesung reads as not
 * writable. A drag of the ring shows its value and writes it once on release into its target.
 * The segment stands in Groß and in Quer from sufficient height.
 */
import BoltOutlined from '@mui/icons-material/BoltOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import ThermostatOutlined from '@mui/icons-material/ThermostatOutlined';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import { Box, Typography, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '@/components/CollectionProvider';
import { useClock } from '@/widgets/families/heating/shared/clock';
import type { DialogDescription } from '@/widgets/families/heating/shared/EntryDialog';
import Kartenkopf from '@/widgets/families/heating/shared/Kartenkopf';
import { entryName } from '@/widgets/families/heating/shared/entryName';
import { headerKeys, NEUTRAL_LABELS } from '@/widgets/families/heating/shared/meaningCatalog';
import { formatReading, formatUntil, NO_VALUE } from '@/widgets/families/heating/shared/readingFormat';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import PillRow, { type Pill } from '@/widgets/families/shared/PillRow';
import Segment, { type SegmentPart, type SegmentSymbol } from '@/widgets/families/heating/shared/Segment';
import { setpointScale } from '@/widgets/families/heating/shared/setpointScale';
import { stepSetpoint, type SetpointStepKey } from '@/widgets/families/heating/shared/setpointSteps';
import HeatingSizeStages from '@/widgets/families/heating/shared/HeatingSizeStages';
import { themeMeasures } from '@/widgets/families/shared/SizeStages';
import { SetpointStepButton } from '@/widgets/families/heating/shared/SetpointStepButton';
import { readZone } from '@/widgets/families/heating/shared/zoneReading';
import { dimmedSx, zoneStatus } from '@/widgets/families/heating/shared/zoneStatus';
import { translate } from '@/lib/translate';
import ThermostatStage, { thermostatTileContent, type ThermostatParts } from './ThermostatStage';
import { ActualTemperature, actualTemperatureText, ReadingsBar, thermostatReadings } from './ThermostatReadings';
import HintLine from '@/widgets/families/heating/shared/HintLine';
import { SetpointDial } from './SetpointControls';
import { thermostatActions, type ModeKey, type ThermostatAction } from './thermostatActions';
import { useThermostatWrites } from './useThermostatWrites';
import {
    THERMOSTAT_START,
    thermostatPlan,
    thermostatStage,
    SETPOINT_FIT,
    type ThermostatShape,
    type ThermostatSizes,
} from './thermostatStages';
import type { HeatingThermostatCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** Props of {@link ThermostatContent}. */
export interface ThermostatContentProps {
    /**
     * The entry number whose binding the content reads (`soll3`, `soll3Object`, `bezeichnung3`): the
     * seam for the house types' list entries (ADR-0121); none for the Raumthermostat itself. The
     * widget values (`komfort`, `absenk`, `ansicht`) stay unnumbered.
     */
    entry?: number;
}

/** The label keys of the pills of Groß (literal keys). */
const PILL_LABELS = {
    absenk: 'heating_pill_absenk',
    komfort: 'heating_pill_komfort',
    aus: 'heating_neutral_aus',
} as const;

/**
 * The symbols of the operating-mode segment's parts (ADR-0124 Nachtrag 2026-11-29 design review: clock,
 * sliders, bolt as on the design canvas), in the theme's icon set.
 */
const MODE_SYMBOLS: Readonly<Record<Exclude<ModeKey, 'urlaub'>, SegmentSymbol>> = {
    auto: { name: 'clock', draw: size => <ScheduleOutlined sx={{ fontSize: size }} /> },
    manuell: { name: 'sliders', draw: size => <TuneOutlined sx={{ fontSize: size }} /> },
    boost: { name: 'bolt', draw: size => <BoltOutlined sx={{ fontSize: size }} /> },
};

/**
 * The dialog description of the Raumthermostat-Inhalt (ADR-0122 Nachtrag 2026-11-28, K6): its
 * Mini-Dialog's size (Nr. 7; from its Start-Anordnung, Nachtrag 2026-11-30 K2), its type name and
 * itself — for its own Mini-Dialog and a house type's entry dialog (`widgets/families/heating/shared/EntryDialog`).
 */
export const thermostatDialog: DialogDescription = {
    size: THERMOSTAT_START.dialogSize,
    typeName: 'heating_thermostat_collection_widget',
    Content: ThermostatContent,
};

/**
 * The Raumthermostat-Inhalt of one Heizzone.
 *
 * @param props - Component props.
 * @param props.entry - The entry number of the binding; none for the unnumbered binding.
 * @returns The content by size stage (empty before the first measurement).
 */
function ThermostatContent({ entry }: ThermostatContentProps): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
    } = useContext(CollectionContext) as HeatingThermostatCollectionContextProps;
    const widgetData = rxData as WidgetData;
    const theme = useTheme();

    // The zone's data, read once for the entry number (ADR-0121 Nachtrag 2026-11-27).
    const zone = readZone(widgetData, values, entry);
    const setpointReading = zone.meaning('soll');
    const { unit } = setpointReading;
    const header = headerKeys(entry);
    // The Bezeichnung; the tile shows its name line for it only and names itself by the type otherwise.
    const bezeichnung = widgetData[header.name];
    const name = typeof bezeichnung === 'string' && bezeichnung ? bezeichnung : undefined;
    // The Kartenkopf's name as every heating type names it: the Bezeichnung, else — as an entry of a house
    // type — the entry's name as its card shows it („Heizzone n“), else the type's name (ADR-0123
    // Nachtrag 2026-12-02).
    const headName =
        name ?? (entry !== undefined ? entryName(widgetData, entry) : translate(thermostatDialog.typeName));
    const subLine = widgetData[header.subLine] as string | undefined;
    // The set-point shows only once reported, never the device's substitute value (ADR-0119).
    const reported = setpointReading.number;

    // The write of every Bedeutung an action targets (ADR-0120: one state per action).
    const writes = useThermostatWrites(zone);
    const scale = setpointScale(setpointReading.object);
    // The value under the pointer while the ring is dragged: shown, written on release.
    const [preview, setPreview] = useState<number | undefined>(undefined);
    const shown = preview ?? reported;

    // The set-point in the theme's h3 at the plan's font size in px.
    const setpointAt = (font: number): ReactElement => (
        <Typography
            variant="h3"
            component="span"
            data-heating-setpoint=""
            sx={{ whiteSpace: 'nowrap', fontSize: `${font}px`, lineHeight: SETPOINT_FIT.lineHeight }}
        >
            {shown === undefined ? NO_VALUE : formatReading(shown, 'temperature', lang, unit)}
        </Typography>
    );

    const actualText = actualTemperatureText(zone, lang);
    const readings = thermostatReadings(zone, lang);

    // The Boost remaining time counts on between two reports: every second while it shows.
    const [counting, setCounting] = useState(false);
    const now = useClock(counting);
    const status = zoneStatus(zone, { now, lang });
    if (status.counting !== counting) {
        setCounting(status.counting);
    }
    const reducedMotion = useReducedMotion();
    const message = status.hint?.message ? status.hint : undefined;

    // What each key writes where, and whether it may (`thermostatActions`); the content only draws.
    const actions = thermostatActions(zone, status, { komfort: widgetData.komfort, absenk: widgetData.absenk });
    const { steps, ring } = actions;
    /** A discrete tap: one state, past the debounce; nothing for a locked action or one without a value. */
    const tapOf = ({ field, value, locked }: ThermostatAction): (() => void) | undefined =>
        value === undefined || locked ? undefined : () => writes[field](value, { immediate: true });

    // An unreachable device is drawn dimmed and stays operable (no pointer or focus change).
    const dimmed = (content: ReactNode): ReactNode => (
        <Box
            data-heating-dimmed={status.unreachable ? '' : undefined}
            sx={{
                display: 'contents',
                '& > *': dimmedSx(status.unreachable, reducedMotion),
            }}
        >
            {content}
        </Box>
    );

    // ± and the ring step the reported set-point (debounced); a step without a value writes nothing.
    const step = (direction: SetpointStepKey): void => stepSetpoint(steps, writes.soll, direction);
    // The ring's drag writes the value under the pointer on release into its action's target —
    // only a value other than the reported one.
    const commit = (next: number): void => {
        if (ring && !ring.locked && next !== reported) {
            writes[ring.field](next, { immediate: true });
        }
    };
    const stepButton = (
        direction: SetpointStepKey,
        { step: size, stepIcon }: Pick<ThermostatSizes, 'step' | 'stepIcon'>,
    ): ReactNode =>
        steps ? (
            <SetpointStepButton
                direction={direction}
                size={size}
                iconSize={stepIcon}
                disabled={steps[direction].locked}
                onClick={() => step(direction)}
            />
        ) : null;

    // The pills of Groß (Absenk, Komfort, Aus) and the running Urlaub's row.
    const pillOf = (action: ThermostatAction, label: string, detail?: string): Pill => {
        const onClick = tapOf(action);
        return {
            key: action.key,
            label,
            ...(detail === undefined ? {} : { detail }),
            active: action.active,
            ...(onClick ? { onClick } : {}),
        };
    };
    // Absenk and Komfort name the temperature they write; Aus names nothing.
    const pills: Pill[] = actions.pills.map(action =>
        pillOf(
            action,
            translate(PILL_LABELS[action.key]),
            action.key === 'aus' || typeof action.value !== 'number'
                ? undefined
                : formatReading(action.value, 'temperature', lang, unit),
        ),
    );
    // The running Urlaub keeps a pill row of its own, with its end.
    const holidayPills: Pill[] = actions.modes
        .filter(action => action.key === 'urlaub')
        .map(action =>
            pillOf(
                action,
                translate(NEUTRAL_LABELS[action.key]),
                action.end === undefined ? undefined : translate('heating_pill_bis', formatUntil(action.end, lang)),
            ),
        );
    // Auto, Manuell and Boost as the segment's parts, each with its symbol before its word.
    const segmentParts: SegmentPart[] = actions.modes.flatMap(action => {
        if (action.key === 'urlaub') {
            return [];
        }
        const onClick = tapOf(action);
        return [
            {
                key: action.key,
                label: translate(NEUTRAL_LABELS[action.key]),
                symbol: MODE_SYMBOLS[action.key],
                active: action.active,
                ...(onClick ? { onClick } : {}),
            },
        ];
    });

    // All parts for every arrangement alike, at the sizes of the plan of the box; the arrangement
    // (`ThermostatStage`) alone decides which part stands where (ADR-0122 Nachtrag K7).
    const partsAt = (sizes: ThermostatSizes): ThermostatParts => {
        const actualAt = (size: number, gap: number): ReactNode =>
            actualText === undefined ? null : (
                <ActualTemperature
                    text={actualText}
                    size={size}
                    gap={gap}
                />
            );
        const actual = actualAt(sizes.actual, sizes.gaps.actual);
        return {
            head: (form, full) => (
                <Kartenkopf
                    form={form}
                    name={headName}
                    chips={status.chip ? [status.chip] : []}
                    sizes={sizes.head}
                    // The full arrangement: the fixed type symbol and the Unterzeile (ADR-0123 Nr. 1, 7).
                    {...(full
                        ? { symbol: <ThermostatOutlined sx={{ fontSize: sizes.head.icon }} />, secondLine: subLine }
                        : {})}
                />
            ),
            // The dial's instrument (set-point, ±, actual temperature) follows the dial's own factor.
            dial: dial =>
                dimmed(
                    <SetpointDial
                        size={dial.size}
                        gap={dial.gap}
                        layout={dial}
                        scale={scale}
                        value={shown}
                        disabled={!ring || ring.locked}
                        onPreview={setPreview}
                        onCommit={commit}
                        onStep={step}
                        buttons={
                            steps ? (
                                <>
                                    {stepButton('down', dial)}
                                    {stepButton('up', dial)}
                                </>
                            ) : null
                        }
                    >
                        {setpointAt(dial.font)}
                        {actualAt(dial.actual, dial.actualGap)}
                    </SetpointDial>,
                ),
            setpoint: font =>
                dimmed(
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: sizes.gaps.step }}>
                        {stepButton('down', sizes)}
                        {setpointAt(font)}
                        {stepButton('up', sizes)}
                    </Box>,
                ),
            pills: (
                <PillRow
                    pills={pills}
                    sizes={sizes.pills}
                />
            ),
            modes:
                segmentParts.length > 0 || holidayPills.length > 0 ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: sizes.gaps.modes }}>
                        <Segment
                            parts={segmentParts}
                            label={translate('heating_betriebsart')}
                            sizes={sizes.segment}
                        />
                        <PillRow
                            pills={holidayPills}
                            sizes={sizes.pills}
                        />
                    </Box>
                ) : null,
            readings: readings.length ? (
                <ReadingsBar
                    readings={readings}
                    sizes={sizes.readings}
                />
            ) : null,
            hint: status.hint ? (
                <HintLine
                    hint={status.hint}
                    sizes={sizes.hint}
                />
            ) : null,
            message: look =>
                message ? (
                    <HintLine
                        hint={message}
                        sizes={sizes.hint}
                        {...look}
                    />
                ) : null,
            actual,
            tile: {
                main: font => dimmed(setpointAt(font)),
                // ± fades inside its raised layer (`Raised`), so it stays above the tile button; the
                // plan gives the tile ± only while the set-point is writable (`thermostatTile`).
                decrease: dimmed(stepButton('down', sizes)),
                increase: dimmed(stepButton('up', sizes)),
            },
        };
    };
    // Whether the set-point is writable, as the Heizzonen-Lesung reads it (ADR-0118 Nachtrag K4).
    const { writable } = setpointReading;
    // What the rule and the plan read beyond the box: the measures of the theme the parts draw in
    // and the parts the content shows (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“ Nr. 3).
    const shape: ThermostatShape = {
        measures: themeMeasures(theme),
        shown: {
            hint: status.hint ? (message ? 'message' : 'line') : 'none',
            actual: actualText !== undefined,
            pills: pills.length > 0,
            modes: segmentParts.length,
            holiday: holidayPills.length > 0,
            readings: readings.length > 0,
        },
    };

    return (
        <HeatingSizeStages
            rule={thermostatStage}
            data={shape}
            ansicht={widgetData.ansicht}
            inset={widgetData.inhaltsabstand}
            renderStage={(stage, box) => {
                const plan = thermostatPlan(stage, box, writable, shape);
                return (
                    <ThermostatStage
                        plan={plan}
                        parts={partsAt(plan.sizes)}
                    />
                );
            }}
            renderTile={area => {
                const plan = thermostatPlan('mini', area, writable, shape);
                return thermostatTileContent(partsAt(plan.sizes), plan.tile);
            }}
            name={name}
            typeName={translate(thermostatDialog.typeName)}
            status={status.tile}
            dialogSize={thermostatDialog.size}
        />
    );
}

export default ThermostatContent;
