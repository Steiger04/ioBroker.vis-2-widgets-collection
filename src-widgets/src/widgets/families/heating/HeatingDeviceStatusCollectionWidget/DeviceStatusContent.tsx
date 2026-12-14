/**
 * The Gerätestatus-Inhalt: the Gerätestatus of one device without the Collection frame (stage-3 spec
 * „Gerätestatus (Typ)“; ADR-0119, ADR-0122, ADR-0123 and ADR-0124 Nachträge 2026-11-29).
 *
 * @module widgets/families/heating/HeatingDeviceStatusCollectionWidget/DeviceStatusContent
 * @remarks
 * The counterpart of the Raumthermostat-Inhalt: it takes the entry number and renders nothing of the
 * frame. The Gerätestatus widget shows it inside its frame without a number; the Servicemeldungen show
 * it for one of their entries in the entry dialog (`widgets/families/heating/shared/EntryDialog`) by its dialog description
 * ({@link deviceStatusDialog}: dialog size and type name, also read by its own Mini-Dialog). The
 * numbered binding of the entry (`erreichbarkeit3`, `bezeichnung3`, valves of zone 3) is read through
 * the Gerätelesung; the widget values (`ansicht`, `inhaltsabstand`) stay unnumbered, the opening
 * widget's. In that dialog it shows the list's Gerätebefund of its entry (`useListedFinding`) — the rows
 * of the list beside it — and enumerates nothing of its own.
 *
 * Everything reads through the Gerätelesung (`widgets/families/heating/shared/zoneReading` `readZone`) and the device's
 * Gerätebefund (`widgets/families/heating/shared/useDeviceFinding` `useDeviceFinding`: its rows, the worst and its name) —
 * nothing is written by reading or rendering.
 * - **Kartenkopf** (`widgets/families/heating/shared/Kartenkopf`): the Gerätebefund's name — the Bezeichnung, else the
 *   name of the device above the main Bedeutung's data point, else the translated type name; the chip
 *   of the worst Meldung in its tone, none without a Meldung. Voll adds the symbol and the Unterzeile.
 * - **Voll:** the Meldungsbox and the condition groups (`DeviceStatusParts`, `deviceStatusGroups`),
 *   the groups scrolling where they do not fit.
 * - **Einfach:** one line (`widgets/families/heating/shared/HintLine`: the first Meldung toned, else the quiet „Alles in
 *   Ordnung“) and the values Batterie, Funk, Ventil (`deviceStatusValues`).
 * - **Mini:** the family's value tile: the worst Meldung's short text with its „seit“, else „OK“ in the
 *   Neutralstufe; a tap opens Voll in the Mini-Dialog.
 * - **Abblendung:** while the device reads unreachable its rows and values are drawn dimmed
 *   (`dimmedSx`); the Kartenkopf, the Meldungsbox and the line say why, at full strength.
 *
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule (`deviceStatusStage`) chooses the stage, the plan
 * (`deviceStatusPlan`) its Maßstab and the sizes of every part from what the content shows.
 */
import SettingsInputAntennaOutlined from '@mui/icons-material/SettingsInputAntennaOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '@/components/CollectionProvider';
import { useClock } from '@/widgets/families/heating/shared/clock';
import { countTileContent } from '@/widgets/families/heating/shared/CountTileContent';
import {
    useDeviceFinding,
    useListedFinding,
    type OwnFinding,
} from '@/widgets/families/heating/shared/useDeviceFinding';
import type { DialogDescription } from '@/widgets/families/heating/shared/EntryDialog';
import HintLine from '@/widgets/families/heating/shared/HintLine';
import Kartenkopf, { type KartenkopfChip } from '@/widgets/families/heating/shared/Kartenkopf';
import { headerKeys } from '@/widgets/families/heating/shared/meaningCatalog';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { formatSince } from '@/widgets/families/heating/shared/readingFormat';
import HeatingSizeStages from '@/widgets/families/heating/shared/HeatingSizeStages';
import { themeMeasures } from '@/widgets/families/shared/SizeStages';
import type { DrawnStage, MeasuredBox } from '@/widgets/families/shared/stageRule';
import { readZone, type ZoneReading } from '@/widgets/families/heating/shared/zoneReading';
import { dimmedSx, type ZoneHint } from '@/widgets/families/heating/shared/zoneStatus';
import { translate } from '@/lib/translate';
import { ConditionGroup, DeviceValues, MessageBox } from './DeviceStatusParts';
import { deviceStatusGroups, deviceStatusValues } from './deviceStatusGroups';
import {
    DEVICE_STATUS_START,
    deviceStatusPlan,
    deviceStatusStage,
    type DeviceStatusShapeInput,
    type DeviceStatusSizes,
} from './deviceStatusStages';
import type { HeatingDeviceStatusCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const DEVICE_STATUS_TYPE_NAME = 'heating_device_status_collection_widget';

/** Props of {@link DeviceStatusContent}. */
export interface DeviceStatusContentProps {
    /**
     * The entry number whose binding the content reads (`erreichbarkeit3`, `funkGeraet3Object`,
     * `bezeichnung3`, the valves of zone 3): the seam for the Servicemeldungen's entries (ADR-0121);
     * none for the Gerätestatus itself. The widget values (`ansicht`, `inhaltsabstand`) stay unnumbered.
     */
    entry?: number;
}

/**
 * The dialog description of the Gerätestatus-Inhalt (ADR-0122 Nachtrag 2026-11-28, K6): its
 * Mini-Dialog's size (Nr. 7; from its Start-Anordnung, Nachtrag 2026-11-30 K2), its type name and
 * itself — for its own Mini-Dialog and the Servicemeldungen's entry dialog (`widgets/families/heating/shared/EntryDialog`).
 */
export const deviceStatusDialog: DialogDescription = {
    size: DEVICE_STATUS_START.dialogSize,
    typeName: DEVICE_STATUS_TYPE_NAME,
    Content: DeviceStatusContent,
};

/** The stage's column: the regions one below the other, as large as the box. */
const columnSx = (gap: number): Record<string, unknown> => ({
    display: 'flex',
    flexDirection: 'column',
    gap,
    width: '100%',
    height: '100%',
    minWidth: 0,
    minHeight: 0,
});

/** Props of {@link DeviceStatusView}: the device's reading and its Gerätebefund. */
interface DeviceStatusViewProps extends DeviceStatusContentProps {
    /** The device's Gerätelesung. */
    device: ZoneReading;
    /** Its Gerätebefund with Quittieren. */
    central: OwnFinding;
}

/**
 * The Gerätestatus-Inhalt of one device: inside a list's entry dialog with the list's Gerätebefund of
 * the entry, else with its own (the Homematic-Zusatz looking at this device only, behind its switch).
 *
 * @param props - Component props.
 * @param props.entry - The entry number of the binding; none for the unnumbered binding.
 * @returns The content by size stage (empty before the first measurement).
 */
function DeviceStatusContent({ entry }: DeviceStatusContentProps): ReactElement {
    const {
        widget: { data },
        values,
    } = useContext(CollectionContext) as HeatingDeviceStatusCollectionContextProps;
    // The device's data, read once for the entry number (ADR-0121).
    const device = readZone(data as WidgetData, values, entry);
    const listed = useListedFinding(entry);
    return listed ? (
        <DeviceStatusView
            entry={entry}
            device={device}
            central={listed}
        />
    ) : (
        <OwnDeviceStatus
            entry={entry}
            device={device}
        />
    );
}

/**
 * The Gerätestatus-Inhalt with its own Gerätebefund.
 *
 * @param props - Component props.
 * @param props.entry - The entry number of the binding; none for the unnumbered binding.
 * @param props.device - The device's Gerätelesung.
 * @returns The content.
 */
function OwnDeviceStatus({ entry, device }: Omit<DeviceStatusViewProps, 'central'>): ReactElement {
    const {
        widget: { data },
        socket,
    } = useContext(CollectionContext) as HeatingDeviceStatusCollectionContextProps;
    const central = useDeviceFinding(socket, data as WidgetData, device, entry, translate(DEVICE_STATUS_TYPE_NAME));
    return (
        <DeviceStatusView
            entry={entry}
            device={device}
            central={central}
        />
    );
}

/**
 * The Gerätestatus-Inhalt of one device from its reading and its Gerätebefund.
 *
 * @param props - Component props.
 * @param props.entry - The entry number of the binding; none for the unnumbered binding.
 * @param props.device - The device's Gerätelesung.
 * @param props.central - Its Gerätebefund with Quittieren.
 * @returns The content by size stage (empty before the first measurement).
 */
function DeviceStatusView({ entry, device, central }: DeviceStatusViewProps): ReactElement {
    const {
        widget: { data: rxData },
        lang,
    } = useContext(CollectionContext) as HeatingDeviceStatusCollectionContextProps;
    const data = rxData as WidgetData;
    const theme = useTheme();
    const typeName = translate(DEVICE_STATUS_TYPE_NAME);
    // Its Gerätebefund: one row per cause, the worst and its name.
    const { rows: messages, worst, name, ownName } = central.finding;
    const groups = deviceStatusGroups(device, lang);
    const readings = deviceStatusValues(device, lang);
    const unreachable = device.meaning('erreichbarkeit').neutral === 'unerreichbar';
    // „seit“ names a time of day: the minute clock keeps „today“ honest across midnight.
    const now = useClock(false);
    const reducedMotion = useReducedMotion();

    const subLine = data[headerKeys(entry).subLine];
    const secondLine = typeof subLine === 'string' && subLine ? subLine : undefined;
    // Acknowledged rows still count: their cause holds.
    const chips: KartenkopfChip[] = worst ? [{ text: worst.shortText, tone: worst.level }] : [];
    const line: ZoneHint = worst
        ? { text: worst.text, message: worst.level }
        : { text: translate('heating_alles_in_ordnung') };

    // What the content shows, for the plan: the one size source (ADR-0122 Nachtrag K7).
    const shape: DeviceStatusShapeInput = {
        ...(worst ? { chip: worst.shortText } : {}),
        secondLine: secondLine !== undefined,
        messages: messages.length,
        acknowledge: messages.some(message => message.serviceMessage !== undefined),
        centralUnreachable: central.unreachable,
        groups: groups.map(group => group.rows.length),
        values: readings.length,
        tile: {
            main: worst ? worst.shortText : translate('heating_neutral_ok'),
            line: {
                text:
                    worst?.since === undefined
                        ? ''
                        : translate('heating_meldung_seit', formatSince(worst.since, now, lang)),
            },
        },
        measures: themeMeasures(theme),
    };
    const dimmed = dimmedSx(unreachable, reducedMotion);

    const head = (sizes: DeviceStatusSizes, voll: boolean): ReactElement => (
        <Box
            data-heating-region="head"
            sx={{ flex: 'none' }}
        >
            <Kartenkopf
                form="zeile"
                name={name}
                secondLine={voll ? secondLine : undefined}
                chips={chips}
                sizes={sizes.head}
                symbol={voll ? <SettingsInputAntennaOutlined sx={{ fontSize: sizes.head.icon }} /> : undefined}
            />
        </Box>
    );

    const voll = (sizes: DeviceStatusSizes): ReactElement => (
        <Box
            data-heating-stage-content=""
            sx={columnSx(sizes.parts.regionGapUnits)}
        >
            {head(sizes, true)}
            <Box
                data-heating-region="messages"
                sx={{ flex: 'none' }}
            >
                <MessageBox
                    messages={messages}
                    now={now}
                    lang={lang}
                    sizes={sizes.parts}
                    onAcknowledge={id => void central.acknowledge(id)}
                    centralUnreachable={central.unreachable}
                />
            </Box>
            {groups.length ? (
                <Box
                    data-heating-region="groups"
                    data-heating-dimmed={unreachable ? '' : undefined}
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: sizes.parts.regionGapUnits,
                        flex: 1,
                        minHeight: 0,
                        overflowY: 'auto',
                        ...dimmed,
                    }}
                >
                    {groups.map(group => (
                        <ConditionGroup
                            key={group.key}
                            group={group}
                            sizes={sizes.parts}
                        />
                    ))}
                </Box>
            ) : null}
        </Box>
    );

    const einfach = (sizes: DeviceStatusSizes): ReactElement => (
        <Box
            data-heating-stage-content=""
            sx={columnSx(sizes.parts.einfachGapUnits)}
        >
            {head(sizes, false)}
            <Box
                data-heating-region="line"
                sx={{ flex: 'none', minWidth: 0 }}
            >
                <HintLine
                    hint={line}
                    sizes={sizes.hint}
                    align="start"
                />
            </Box>
            {readings.length ? (
                <Box
                    data-heating-region="values"
                    data-heating-dimmed={unreachable ? '' : undefined}
                    sx={{ flex: 'none', minWidth: 0, ...dimmed }}
                >
                    <DeviceValues
                        values={readings}
                        sizes={sizes.parts}
                    />
                </Box>
            ) : null}
        </Box>
    );

    const renderStage = (stage: DrawnStage, box: MeasuredBox): ReactElement => {
        const { sizes } = deviceStatusPlan(stage, box, shape);
        return stage === 'voll' ? voll(sizes) : einfach(sizes);
    };

    return (
        <HeatingSizeStages
            rule={deviceStatusStage}
            data={shape}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={renderStage}
            renderTile={area => {
                const tile = countTileContent(deviceStatusPlan('mini', area, shape).tile);
                // Without a „seit“ the tile has no footer line: „OK“ stands alone.
                return shape.tile?.line.text ? tile : { ...tile, line: undefined };
            }}
            name={ownName}
            typeName={typeName}
            status={{ tone: 'neutral', ...(worst ? { message: worst.level, label: worst.shortText } : {}) }}
            dialogSize={deviceStatusDialog.size}
        />
    );
}

export default DeviceStatusContent;
