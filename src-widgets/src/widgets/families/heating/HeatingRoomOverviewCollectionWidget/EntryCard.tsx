/**
 * One entry of the Raumübersicht as a card (spec „Raumübersicht (Typ)“ → Eintrag Voll).
 *
 * @module widgets/families/heating/HeatingRoomOverviewCollectionWidget/EntryCard
 * @remarks
 * Name and status chip in one row (the Kartenkopf in its row form, the chip by the status rule), the
 * short line (the Hinweiszeile in short form, `widgets/families/heating/shared/HintLine`), the actual temperature with its unit and the humidity where it
 * is bound, and the set-point in its Stepper-Leiste (`widgets/families/heating/shared/StepperBar`, ADR-0124 Nachtrag
 * 2026-11-29 design review: − and + as bare Bedienakzent signs at its ends). Every value reads through the
 * entry's Heizzonen-Lesung: „–“ while bound and not reported, nothing for an unbound Bedeutung —
 * the set-point bar stays and shows „–“ without ± for an entry without `soll{n}`. ± writes only the
 * entry's `soll{n}` (`widgets/families/heating/shared/setpointSteps`), locked while it has not reported. An unreachable
 * device draws its values dimmed and stays operable.
 *
 * What the card shows of its entry — chip, short line, actual temperature, humidity — is one rule
 * beside it; the plan reads it for all entries through {@link entryCardsShown} (ADR-0122 Nachtrag
 * 2026-11-29 K7: data, no sizes).
 *
 * A tap on the card, or Enter and Space on it, opens the entry in the entry dialog
 * (`widgets/families/heating/shared/EntrySurface`, ADR-0122 Nr. 10); ± stand above that surface and open nothing.
 *
 * Colour (ADR-0124 Nachtrag 2026-11-28): ± in the Bedienakzent, names and values as Werttext (the
 * widget's text colour), labels in the Neutralstufe; no state colour on the card, no dots. The card
 * stands as an Erhöhte Fläche with its Haarlinie (Nachtrag 2026-11-29 design review, `EntrySurface
 * raised`), not with a line; its Stepper-Leiste is the second level, so the set-point's label and value
 * are stepped against the bar. The card is no Collection surface: its corners follow the rule of the
 * pills, the bar and its keys take the same radius.
 */
import WaterDropOutlined from '@mui/icons-material/WaterDropOutlined';
import { Box, Typography, useTheme } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import EntrySurface, { Raised } from '@/widgets/families/heating/shared/EntrySurface';
import HintLine from '@/widgets/families/heating/shared/HintLine';
import Kartenkopf from '@/widgets/families/heating/shared/Kartenkopf';
import { formatReading, NO_VALUE, readingText } from '@/widgets/families/heating/shared/readingFormat';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import {
    setpointSteps,
    stepSetpoint,
    useSetpointWrite,
    type SetpointStepKey,
} from '@/widgets/families/heating/shared/setpointSteps';
import { SetpointStepButton } from '@/widgets/families/heating/shared/SetpointStepButton';
import StepperBar from '@/widgets/families/heating/shared/StepperBar';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { translate } from '@/core/util/translate';
import type { HouseEntry } from '@/widgets/families/heating/shared/houseEntries';
import type { ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import { dimmedSx, type ZoneChip, type ZoneHint, type ZoneStatus } from '@/widgets/families/heating/shared/zoneStatus';
import { ACTUAL_LINE, type EntryCardShown, type RoomOverviewSizes } from './roomOverviewStages';

/** An entry as its card reads it: its Heizzonen-Lesung and its status. */
export type CardEntry = Pick<HouseEntry, 'zone' | 'status'>;

/** What the card shows of its entry: its chip, its short line, its actual temperature and humidity. */
interface EntryCardContent {
    readonly chip: ZoneChip | undefined;
    readonly line: ZoneHint | undefined;
    /** The actual temperature's text; none while unbound. */
    readonly actual: string | undefined;
    /** The humidity's text; none while unbound. */
    readonly humidity: string | undefined;
}

/**
 * What the card shows of one entry.
 *
 * @param entry - The entry.
 * @param entry.zone - Its Heizzonen-Lesung.
 * @param entry.status - Its status.
 * @param lang - The host language.
 * @returns Its chip, short line, actual temperature and humidity.
 */
function entryCardContent({ zone, status }: CardEntry, lang: string): EntryCardContent {
    return {
        chip: status.chip,
        line: status.line,
        actual: readingText(zone.meaning('ist'), 'temperature', lang),
        humidity: readingText(zone.meaning('luftfeuchte'), 'percent', lang),
    };
}

/**
 * What the entry cards show for these entries (data, no sizes): the texts of their chips as the plan counts them, the
 * strongest short line — a Meldung over a quiet one — and whether one shows its actual temperature
 * and its humidity. The plan's input; the card draws by the same rule.
 *
 * @param entries - The entries.
 * @param lang - The host language.
 * @returns What the cards show.
 */
export function entryCardsShown(entries: readonly CardEntry[], lang: string): EntryCardShown {
    const contents = entries.map(entry => entryCardContent(entry, lang));
    const lines = contents.flatMap(({ line }) => (line ? [line] : []));
    return {
        chips: contents.flatMap(({ chip }) => (chip ? [chip.planText ?? chip.text] : [])),
        line: lines.some(({ message }) => message) ? 'message' : lines.length ? 'line' : 'none',
        actual: contents.some(({ actual }) => actual !== undefined),
        humidity: contents.some(({ humidity }) => humidity !== undefined),
    };
}

/** Props of {@link EntryCard}. */
export interface EntryCardProps {
    /** The entry number. */
    entry: number;
    /** The entry's name: its Bezeichnung, else „Heizzone n“. */
    name: string;
    /** The entry's Heizzonen-Lesung. */
    zone: ZoneReading;
    /** The entry's status. */
    status: ZoneStatus;
    /** The host language. */
    lang: string;
    /** The sizes the plan names. */
    sizes: RoomOverviewSizes;
    /** Whether the entry's dialog is open. */
    open: boolean;
    /** Opens the entry's dialog; the focus returns to `opener` on closing. */
    onOpen: (opener: HTMLElement) => void;
}

/**
 * One entry's card.
 *
 * @param props - Component props, see {@link EntryCardProps}.
 * @param props.entry - The entry number.
 * @param props.name - The entry's name.
 * @param props.zone - The entry's Heizzonen-Lesung.
 * @param props.status - The entry's status.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes the plan names.
 * @param props.open - Whether the entry's dialog is open.
 * @param props.onOpen - Opens the entry's dialog.
 * @returns The card.
 */
export default function EntryCard({
    entry,
    name,
    zone,
    status,
    lang,
    sizes,
    open,
    onOpen,
}: EntryCardProps): ReactElement {
    const theme = useTheme();
    // The card stands as the Erhöhte Fläche's first level: its own labels take that level's label.
    const { label } = neutralColors(theme).raised.first;
    // Its values are Werttexte on that level, stepped against it (the name in the Kartenkopf likewise).
    const werttext = useWerttext('first');
    const reducedMotion = useReducedMotion();
    const { card: design } = sizes;

    const setpoint = zone.meaning('soll');
    const steps = setpointSteps(zone);
    const write = useSetpointWrite(zone);
    const step = (direction: SetpointStepKey): void => stepSetpoint(steps, write, direction);
    const { chip, line, actual, humidity } = entryCardContent({ zone, status }, lang);

    const stepButton = (direction: SetpointStepKey): ReactNode =>
        steps ? (
            <Raised dimmed={status.unreachable}>
                <SetpointStepButton
                    variant="sign"
                    direction={direction}
                    size={design.step}
                    iconSize={design.stepIcon}
                    radius={design.radius}
                    disabled={steps[direction].locked}
                    onClick={() => step(direction)}
                />
            </Raised>
        ) : null;

    // An unreachable device draws its values dimmed and stays operable (no pointer or focus change);
    // a part holding a raised ± is never dimmed whole — the ± dims on its own raised layer (`Raised`).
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

    return (
        <EntrySurface
            name={name}
            open={open}
            onOpen={onOpen}
            raised
            data-heating-entry={entry}
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: design.gapUnits,
                minWidth: 0,
                boxSizing: 'border-box',
                p: design.padUnits,
                borderRadius: `${design.radius}px`,
            }}
        >
            <Kartenkopf
                form="zeile"
                name={name}
                chips={chip ? [chip] : []}
                sizes={sizes.cardHead}
            />
            {line ? (
                <HintLine
                    hint={line}
                    sizes={sizes.line}
                    align="start"
                />
            ) : null}
            {dimmed(
                actual !== undefined || humidity !== undefined ? (
                    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: design.stepGapUnits, minWidth: 0 }}>
                        {actual !== undefined ? (
                            <Typography
                                component="span"
                                data-heating-entry-actual=""
                                sx={{
                                    fontSize: design.actual,
                                    fontWeight: 500,
                                    color: werttext,
                                    lineHeight: ACTUAL_LINE,
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {actual}
                            </Typography>
                        ) : null}
                        {humidity !== undefined ? (
                            <Box
                                component="span"
                                sx={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: design.humidityGapUnits,
                                    ml: 'auto',
                                }}
                            >
                                <WaterDropOutlined
                                    aria-label={translate('heating_messwert_luftfeuchte')}
                                    sx={{ fontSize: design.humidityIcon, color: label }}
                                />
                                <Typography
                                    component="span"
                                    data-heating-entry-humidity=""
                                    sx={{ fontSize: design.humidity, whiteSpace: 'nowrap', color: werttext }}
                                >
                                    {humidity}
                                </Typography>
                            </Box>
                        ) : null}
                    </Box>
                ) : null,
            )}
            <Box
                data-heating-setpoint-bar=""
                sx={{ mt: 'auto' }}
            >
                <StepperBar
                    start={stepButton('down')}
                    end={stepButton('up')}
                    dimmed={status.unreachable}
                    height={design.step}
                    radius={design.radius}
                    gapUnits={design.stepGapUnits}
                >
                    {dimmed(
                        <BarSetpoint
                            text={
                                setpoint.number === undefined
                                    ? NO_VALUE
                                    : formatReading(setpoint.number, 'temperature', lang, setpoint.unit)
                            }
                            sizes={design}
                        />,
                    )}
                </StepperBar>
            </Box>
        </EntrySurface>
    );
}

/**
 * The set-point between the keys of the Stepper-Leiste: its label in the Neutralstufe and its value as
 * Werttext, each stepped against the bar it lies on (the second level).
 *
 * @param props - Component props.
 * @param props.text - The set-point's text („–“ while bound and not reported).
 * @param props.sizes - The card's sizes.
 * @returns Label and value.
 */
function BarSetpoint({ text, sizes }: { text: string; sizes: RoomOverviewSizes['card'] }): ReactElement {
    const { label } = useNeutralColors();
    const werttext = useWerttext();
    return (
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: sizes.setpointGapUnits, minWidth: 0 }}>
            <Typography
                component="span"
                data-heating-setpoint-label=""
                sx={{ fontSize: sizes.setpointLabel, color: label }}
            >
                {translate('heating_soll')}
            </Typography>
            <Typography
                component="span"
                data-heating-setpoint=""
                sx={{ fontSize: sizes.setpointValue, fontWeight: 600, whiteSpace: 'nowrap', color: werttext }}
            >
                {text}
            </Typography>
        </Box>
    );
}
