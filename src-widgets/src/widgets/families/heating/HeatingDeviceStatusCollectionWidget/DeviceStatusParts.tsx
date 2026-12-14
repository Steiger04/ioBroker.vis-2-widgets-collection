/**
 * The parts of the Gerätestatus below its Kartenkopf: the Meldungsbox and the condition groups
 * (stage-3 spec „Gerätestatus (Typ)“, „Farbregel in den neuen Teilen“; ADR-0124 Nachträge 2026-11-29).
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/DeviceStatusParts
 * @remarks
 * - **Meldungsbox:** each active Meldung toned as the family tones a Meldung — a Störung filled, a
 *   Hinweis tinted, both with the warning triangle (as the Hinweiszeile) — with its „seit“ line; without
 *   one a quiet Erhöhte Fläche „Alles in Ordnung“ with a check mark in the Neutralstufe. With the
 *   Homematic-Zusatz a row with an open Servicemeldung ends in „Quittieren“, one with an acknowledged
 *   one in „Quittiert“, its triangle and texts muted at the family's one strength until the cause is
 *   gone (`widgets/families/heating/shared/AcknowledgeButton`; ADR-0124 Nachtrag 2026-11-29).
 * - **Groups:** a heading in the Neutralstufe's label colour above an Erhöhte Fläche (first level) of
 *   rows, the rows parted by the Haarlinie. A row's label is quiet, its value a Werttext stepped against
 *   the level; a value that makes a Meldung is a capsule in its tone. No dots, no state border, no
 *   warning colour.
 * - **Values (Einfach):** Batterie, Funk, Ventil side by side, each its value as in a row (Werttext, or
 *   a capsule in the tone of the Meldung it makes) above its quiet label.
 *
 * The parts draw at the sizes they are handed (the type's sizes, `deviceStatusStages`); they read
 * nothing and write nothing.
 */
import CheckRounded from '@mui/icons-material/CheckRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import { Box, useTheme } from '@mui/material';
import type { ReactElement } from 'react';

import { RowAcknowledge } from '@/widgets/families/heating/shared/AcknowledgeButton';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useToneColors } from '@/widgets/families/heating/shared/toneSurface';
import { OnRaisedSurface, useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { formatSince } from '@/widgets/families/heating/shared/readingFormat';
import { neutralColors } from '@/widgets/families/shared/neutralColors';
import { dimmedSx } from '@/widgets/families/heating/shared/zoneStatus';
import { translate } from '@/lib/translate';
import type { FindingRow } from '@/widgets/families/heating/shared/deviceFinding';
import type { DeviceStatusGroup, DeviceStatusReading, DeviceStatusRow, DeviceStatusValue } from './deviceStatusGroups';
import type { DeviceStatusPartSizes } from './deviceStatusStages';

/** An ellipsis for a text that does not fit its line. */
const ELLIPSIS = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/**
 * One Meldung of the box, in its tone.
 *
 * @param props - Component props.
 * @param props.message - The Meldung, with its Servicemeldung where the Zusatz merged one in.
 * @param props.now - The current time (ms), for its „seit“.
 * @param props.lang - The host language.
 * @param props.sizes - The sizes.
 * @param props.onAcknowledge - Acknowledges a Servicemeldung by its id.
 * @returns The Meldung.
 */
function MessageItem({
    message,
    now,
    lang,
    sizes,
    onAcknowledge,
}: {
    message: FindingRow;
    now: number;
    lang: string;
    sizes: DeviceStatusPartSizes;
    onAcknowledge?: (id: string) => void;
}): ReactElement {
    const colors = useToneColors(message.level);
    const reducedMotion = useReducedMotion();
    const service = message.serviceMessage;
    const acknowledged = service?.status === 'quittiert';
    const muted = dimmedSx(acknowledged, reducedMotion);
    return (
        <Box
            data-heating-message={message.key}
            data-tone={message.level}
            data-acknowledged={acknowledged ? '' : undefined}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: sizes.messageGapUnits,
                px: sizes.messagePadXUnits,
                py: sizes.messagePadYUnits,
                borderRadius: `${sizes.messageRadius}px`,
                bgcolor: colors.surface,
                color: colors.text,
                minWidth: 0,
            }}
        >
            <WarningAmberRounded
                aria-hidden
                data-heating-message-sign=""
                sx={{ fontSize: sizes.messageSign, flex: 'none', color: 'inherit', ...muted }}
            />
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, ...muted }}>
                <Box
                    component="span"
                    data-heating-message-text=""
                    sx={{ ...ELLIPSIS, fontSize: sizes.messageTitle, fontWeight: 600 }}
                >
                    {message.text}
                </Box>
                {message.since === undefined ? null : (
                    <Box
                        component="span"
                        data-heating-message-since=""
                        sx={{ ...ELLIPSIS, fontSize: sizes.messageSince }}
                    >
                        {translate('heating_meldung_seit', formatSince(message.since, now, lang))}
                    </Box>
                )}
            </Box>
            <RowAcknowledge
                status={service?.status}
                onAcknowledge={service && onAcknowledge ? () => onAcknowledge(service.id) : undefined}
                sizes={sizes}
            />
        </Box>
    );
}

/**
 * The Meldungsbox: the active Meldungen in precedence order, or the quiet „Alles in Ordnung“.
 *
 * @param props - Component props.
 * @param props.messages - The rows of the active Meldungen, Störungen first, Servicemeldungen merged in.
 * @param props.now - The current time (ms).
 * @param props.lang - The host language.
 * @param props.sizes - The sizes.
 * @param props.onAcknowledge - Acknowledges a Servicemeldung by its id.
 * @param props.centralUnreachable - Whether the Zusatz could not read the central unit: then the box
 *   says so instead of „Alles in Ordnung“, and below the Meldungen.
 * @returns The box.
 */
export function MessageBox({
    messages,
    now,
    lang,
    sizes,
    onAcknowledge,
    centralUnreachable = false,
}: {
    messages: readonly FindingRow[];
    now: number;
    lang: string;
    sizes: DeviceStatusPartSizes;
    onAcknowledge?: (id: string) => void;
    centralUnreachable?: boolean;
}): ReactElement {
    const quiet = neutralColors(useTheme());
    const unreachableText = translate('heating_zentrale_nicht_erreichbar');
    if (messages.length === 0 && centralUnreachable) {
        // Nothing to say „Alles in Ordnung“ about while the central unit's Servicemeldungen are unknown.
        return (
            <Box
                data-heating-messages=""
                data-heating-central-unreachable=""
                sx={{
                    px: sizes.messagePadXUnits,
                    py: sizes.messagePadYUnits,
                    borderRadius: `${sizes.messageRadius}px`,
                    bgcolor: quiet.raised.first.surface,
                    color: quiet.raised.first.label,
                    fontSize: sizes.messageTitle,
                    ...ELLIPSIS,
                }}
            >
                {unreachableText}
            </Box>
        );
    }
    if (messages.length === 0) {
        return (
            <Box
                data-heating-messages=""
                data-heating-messages-quiet=""
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: sizes.messageGapUnits,
                    px: sizes.messagePadXUnits,
                    py: sizes.messagePadYUnits,
                    borderRadius: `${sizes.messageRadius}px`,
                    bgcolor: quiet.raised.first.surface,
                    color: quiet.raised.first.label,
                    fontSize: sizes.messageTitle,
                }}
            >
                <CheckRounded
                    aria-hidden
                    sx={{ fontSize: sizes.messageSign, flex: 'none', color: 'inherit' }}
                />
                <Box
                    component="span"
                    sx={ELLIPSIS}
                >
                    {translate('heating_alles_in_ordnung')}
                </Box>
            </Box>
        );
    }
    return (
        <Box
            data-heating-messages=""
            sx={{ display: 'flex', flexDirection: 'column', gap: sizes.messageGapUnits, minWidth: 0 }}
        >
            {messages.map(message => (
                <MessageItem
                    key={message.key}
                    message={message}
                    now={now}
                    lang={lang}
                    sizes={sizes}
                    onAcknowledge={onAcknowledge}
                />
            ))}
            {centralUnreachable ? (
                <Box
                    component="span"
                    data-heating-central-unreachable=""
                    sx={{ ...ELLIPSIS, fontSize: sizes.messageSince, color: quiet.label }}
                >
                    {unreachableText}
                </Box>
            ) : null}
        </Box>
    );
}

/**
 * One value part of a row: a Werttext, or a capsule in the tone of the Meldung it makes.
 *
 * @param props - Component props.
 * @param props.value - The value part.
 * @param props.sizes - The sizes.
 * @returns The value.
 */
function RowValue({ value, sizes }: { value: DeviceStatusValue; sizes: DeviceStatusPartSizes }): ReactElement {
    const werttext = useWerttext();
    const colors = useToneColors(value.tone);
    return (
        <Box
            component="span"
            data-heating-row-value=""
            {...(value.tone ? { 'data-tone': value.tone } : {})}
            sx={{
                flex: 'none',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
                ...(colors
                    ? {
                          px: sizes.markPadXUnits,
                          borderRadius: 999,
                          bgcolor: colors.surface,
                          color: colors.text,
                          fontSize: sizes.markValue,
                          fontWeight: 600,
                      }
                    : { color: werttext, fontSize: sizes.rowValue, fontWeight: 500 }),
            }}
        >
            {value.text}
        </Box>
    );
}

/**
 * One condition row: its quiet label, then its value parts.
 *
 * @param props - Component props.
 * @param props.row - The row.
 * @param props.first - The group's first row, without the Haarlinie above it.
 * @param props.sizes - The sizes.
 * @returns The row.
 */
function ConditionRow({
    row,
    first,
    sizes,
}: {
    row: DeviceStatusRow;
    first: boolean;
    sizes: DeviceStatusPartSizes;
}): ReactElement {
    const quiet = useNeutralColors();
    return (
        <Box
            data-heating-row={row.key}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: sizes.rowGapUnits,
                height: sizes.row,
                flex: 'none',
                borderTop: first ? 'none' : `1px solid ${quiet.hairline}`,
            }}
        >
            <Box
                component="span"
                data-heating-row-label=""
                sx={{ ...ELLIPSIS, flex: 1, fontSize: sizes.rowLabel, color: quiet.label }}
            >
                {row.label}
            </Box>
            {row.values.map((value, index) => (
                <RowValue
                    // The parts of a row are fixed in number and order (level, then state).
                    key={index}
                    value={value}
                    sizes={sizes}
                />
            ))}
        </Box>
    );
}

/**
 * One condition group: its heading above its rows on the Erhöhte Fläche.
 *
 * @param props - Component props.
 * @param props.group - The group.
 * @param props.sizes - The sizes.
 * @returns The group.
 */
export function ConditionGroup({
    group,
    sizes,
}: {
    group: DeviceStatusGroup;
    sizes: DeviceStatusPartSizes;
}): ReactElement {
    const quiet = useNeutralColors();
    return (
        <Box
            data-heating-group={group.key}
            sx={{ display: 'flex', flexDirection: 'column', gap: sizes.groupGapUnits, flex: 'none' }}
        >
            <Box
                component="span"
                data-heating-group-heading=""
                sx={{
                    ...ELLIPSIS,
                    fontSize: sizes.groupHeading,
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: quiet.label,
                }}
            >
                {group.label}
            </Box>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    px: sizes.groupPadXUnits,
                    borderRadius: `${sizes.groupRadius}px`,
                    bgcolor: quiet.raised.first.surface,
                }}
            >
                <OnRaisedSurface level="first">
                    {group.rows.map((row, index) => (
                        <ConditionRow
                            key={row.key}
                            row={row}
                            first={index === 0}
                            sizes={sizes}
                        />
                    ))}
                </OnRaisedSurface>
            </Box>
        </Box>
    );
}

/**
 * Einfach's values: each its value above its quiet label, side by side in equal columns.
 *
 * @param props - Component props.
 * @param props.values - The values (Batterie, Funk, Ventil where bound).
 * @param props.sizes - The sizes.
 * @returns The values.
 */
export function DeviceValues({
    values,
    sizes,
}: {
    values: readonly DeviceStatusReading[];
    sizes: DeviceStatusPartSizes;
}): ReactElement {
    const quiet = useNeutralColors();
    return (
        <Box
            data-heating-values=""
            sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))`,
                columnGap: sizes.valueColumnGapUnits,
            }}
        >
            {values.map(value => (
                <Box
                    key={value.key}
                    data-heating-value={value.key}
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: sizes.valueGapUnits,
                        minWidth: 0,
                    }}
                >
                    <RowValue
                        value={value}
                        sizes={{ ...sizes, rowValue: sizes.valueFont, markValue: sizes.valueFont }}
                    />
                    <Box
                        component="span"
                        data-heating-value-label=""
                        sx={{ ...ELLIPSIS, maxWidth: '100%', fontSize: sizes.valueLabel, color: quiet.label }}
                    >
                        {value.label}
                    </Box>
                </Box>
            ))}
        </Box>
    );
}
