/**
 * The content of the Servicemeldungen: its Kartenkopf, the list of the active Meldungen of its
 * devices and the footer (spec stage 3 „Servicemeldungen (Typ)“; ADR-0121 and ADR-0123 Nachträge
 * 2026-11-29).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/ServiceMessagesContent
 * @remarks
 * - **Devices:** entries n = 1 … `eintragAnzahl` of the list declaration, each read by the
 *   Gerätelesung; what the list says of each — its rows, its name — is its Gerätebefund
 *   (`widgets/families/heating/shared/useDeviceFinding`, `useListedFindings`): named by its Bezeichnung, else by its device
 *   object (the device of its `erreichbarkeit{n}`), else „Gerät n“.
 * - **Kartenkopf** (`widgets/families/heating/shared/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; as second line its Unterzeile and the count of the Meldungen; the Meldungs-Chip.
 * - **List:** one row per (device, cause), Störungen first, then the newest (`serviceMessageRows`),
 *   „Gerät · seit“ by the family's clock; without a row „Keine Meldungen“.
 * - **Footer:** the central unit's duty cycle while `dutyCycleZentrale` is bound; „Alle quittieren“
 *   while a Servicemeldung is open.
 * - **Homematic-Zusatz** (`servicemeldungenZentrale`, ADR-0118 Nachtrag 2026-11-29): only while
 *   switched on, the Gerätebefunde take in the Servicemeldungen of the Suchbereich (empty = every
 *   hm-rpc instance) — merged with a listed device's Meldungen, the rest at their foreign devices;
 *   „Quittieren“ per row. An enumeration that fails or does not answer in
 *   time says so in a line above the list instead of „Keine Meldungen“.
 *
 * - **Entry dialog** (`widgets/families/heating/shared/EntryDialog`, ADR-0121, ADR-0122 Nr. 10): a tap on the row of a
 *   listed device opens the Gerätestatus-Inhalt of its entry by its dialog description
 *   (`deviceStatusDialog`), around it the Servicemeldungen' own Inhaltsabstand; closing returns the
 *   focus to the row. The content shows the list's Gerätebefund of its device — the same rows, from
 *   the list's Suchbereich — and enumerates nothing of its own (`ListedFindingsContext`). Its state lives here, above the size stages: it stays open while the stage
 *   changes, and a row in the own Mini-Dialog opens it on top of it (two levels). A row of a foreign
 *   device opens nothing; „Quittieren“ stands raised above the row and opens nothing either.
 * - **Einfach:** the Kartenkopf as a row (name and chip), the first row and „und n weitere“.
 * - **Mini:** the family's count tile: the number of the rows, its footer line in the tone of the
 *   worst; a tap opens Voll in the Mini-Dialog.
 *
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule (`serviceMessagesStage`) chooses the stage, the plan
 * (`serviceMessagesPlan`) its Maßstab and the sizes of every part. Nothing is written by reading,
 * rendering or opening a dialog; only Quittieren writes, on a tap.
 */
import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '@/components/CollectionProvider';
import { useClock } from '@/widgets/families/heating/shared/clock';
import { countTileContent } from '@/widgets/families/heating/shared/CountTileContent';
import EntryDialog from '@/widgets/families/heating/shared/EntryDialog';
import { CENTRAL_SWITCH } from '@/widgets/families/heating/shared/centralServiceMessagesFields';
import { ListedFindingsContext, useListedFindings } from '@/widgets/families/heating/shared/useDeviceFinding';
import { readListEntries } from '@/widgets/families/heating/shared/houseEntries';
import Kartenkopf from '@/widgets/families/heating/shared/Kartenkopf';
import { headerKeys } from '@/widgets/families/heating/shared/meaningCatalog';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { formatSince } from '@/widgets/families/heating/shared/readingFormat';
import {
    QUIET_DEVICES_SWITCH,
    SERVICE_MESSAGES_ENTRIES,
} from '@/widgets/families/heating/shared/serviceMessagesFields';
import HeatingSizeStages from '@/widgets/families/heating/shared/HeatingSizeStages';
import { themeMeasures } from '@/widgets/families/shared/SizeStages';
import type { DrawnStage, MeasuredBox } from '@/widgets/families/shared/stageRule';
import { readMeaning } from '@/widgets/families/heating/shared/zoneReading';
import { translate } from '@/lib/translate';
import AcknowledgeButton from '@/widgets/families/heating/shared/AcknowledgeButton';
import { deviceStatusDialog } from '@/widgets/families/heating/HeatingDeviceStatusCollectionWidget/DeviceStatusContent';
import QuietDeviceList from './QuietDeviceList';
import ServiceMessageRow from './ServiceMessageRow';
import {
    acknowledgeable,
    dutyCycleFooter,
    findingRows,
    serviceMessagesSummary,
    sortedRows,
} from './serviceMessageRows';
import {
    SERVICE_MESSAGES_START,
    serviceMessagesPlan,
    serviceMessagesStage,
    type ServiceMessagesPartSizes,
    type ServiceMessagesShapeInput,
    type ServiceMessagesSizes,
} from './serviceMessagesStages';
import type { HeatingServiceMessagesCollectionContextProps } from '@/types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const SERVICE_MESSAGES_TYPE_NAME = 'heating_service_messages_collection_widget';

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

/** A text of the widget data, if it is a non-empty one. */
const textOf = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/**
 * The content of the Servicemeldungen.
 *
 * @returns The content (empty before the first measurement).
 */
export default function ServiceMessagesContent(): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
        socket,
    } = useContext(CollectionContext) as HeatingServiceMessagesCollectionContextProps;
    const data = rxData as WidgetData;
    const now = useClock(false);
    const quiet = useNeutralColors();
    const theme = useTheme();

    const listed = readListEntries(SERVICE_MESSAGES_ENTRIES, data, values);
    const findings = useListedFindings(socket, data, listed);
    const rows = sortedRows(findingRows(findings));
    const anyOpen = rows.some(acknowledgeable);
    const acknowledgeHandler = (message: (typeof rows)[number]['serviceMessage']): (() => void) | undefined =>
        message?.status === 'offen' ? () => void findings.acknowledge(message.id) : undefined;
    const summary = serviceMessagesSummary(rows, findings.devices.length);
    const footer = dutyCycleFooter(readMeaning(data, values, 'dutyCycleZentrale'), lang);

    const header = headerKeys();
    const name = textOf(data[header.name]);
    const secondLine = [textOf(data[header.subLine]), summary.text].filter(Boolean).join(' · ');
    const typeName = translate(SERVICE_MESSAGES_TYPE_NAME);
    const chips = summary.chip ? [summary.chip] : [];
    const worst = summary.chip?.tone;
    const zusatz = data[CENTRAL_SWITCH] === true;
    // Switched on, Voll lists the listed devices without a row below the rows — alone, in place of
    // „Keine Meldungen“, while no row stands. A row of a foreign device or an acknowledged
    // Servicemeldung hides none of them (user, 2026-12-01).
    const withRow = new Set(rows.map(row => row.entry));
    const quietDevices =
        data[QUIET_DEVICES_SWITCH] === true
            ? findings.devices.flatMap(({ entry, name, subLine }) =>
                  entry === undefined || withRow.has(entry) ? [] : [{ entry, name, ...(subLine ? { subLine } : {}) }],
              )
            : [];

    // The entry dialog (ADR-0122 Nr. 10): which device is open and the row the focus returns to. Its
    // state lives here, above the size stages, so it stays open while the stage changes; a row in the
    // own Mini-Dialog opens it on top of it.
    const [dialogEntry, setDialogEntry] = useState<number | undefined>(undefined);
    const [opener, setOpener] = useState<HTMLElement | null>(null);
    const openEntry = (entry: number, element: HTMLElement): void => {
        setOpener(element);
        setDialogEntry(entry);
    };

    // What the content shows, for the plan: the one size source (ADR-0122 Nachtrag K7). The rows are the
    // plan's reserve, not counted here; the footer and „Quittieren“ follow the binding and the Zusatz.
    const shape: ServiceMessagesShapeInput = {
        secondLine: secondLine !== '',
        footer: footer !== undefined || zusatz,
        actions: zusatz,
        tile: {
            main: String(rows.length),
            line: {
                text: translate(rows.length === 1 ? 'heating_kachel_meldung' : 'heating_kachel_meldungen'),
                ...(worst ? { message: worst } : {}),
            },
        },
        measures: themeMeasures(theme),
    };

    const rowOf = (row: (typeof rows)[number], list: ServiceMessagesPartSizes): ReactElement => {
        const { entry } = row;
        return (
            <ServiceMessageRow
                key={row.key}
                row={row}
                detail={
                    row.since === undefined
                        ? row.device
                        : translate('heating_meldung_geraet_seit', row.device, formatSince(row.since, now, lang))
                }
                sizes={list}
                onAcknowledge={acknowledgeHandler(row.serviceMessage)}
                // A foreign device has no entry: its row opens nothing.
                {...(entry === undefined
                    ? {}
                    : { open: dialogEntry === entry, onOpen: element => openEntry(entry, element) })}
            />
        );
    };

    const unreachableLine = (list: ServiceMessagesPartSizes): ReactElement | null =>
        findings.unreachable ? (
            <Box
                data-heating-central-unreachable=""
                sx={{ flex: 'none', py: 1, fontSize: list.detail, color: quiet.label }}
            >
                {translate('heating_zentrale_nicht_erreichbar')}
            </Box>
        ) : null;

    const emptyLine = (list: ServiceMessagesPartSizes): ReactElement | null =>
        findings.unreachable ? null : (
            <Box
                data-heating-messages-empty=""
                sx={{ m: 'auto', fontSize: list.empty, color: quiet.label }}
            >
                {translate('heating_keine_meldungen')}
            </Box>
        );

    const voll = (sizes: ServiceMessagesSizes): ReactElement => (
        <Box
            data-heating-stage-content=""
            sx={columnSx(sizes.list.gapUnits)}
        >
            <Box data-heating-region="head">
                <Kartenkopf
                    form="zeile"
                    name={name ?? typeName}
                    secondLine={secondLine || undefined}
                    chips={chips}
                    sizes={sizes.head}
                    symbol={<NotificationsOutlined sx={{ fontSize: sizes.head.icon }} />}
                />
            </Box>
            <Box
                data-heating-region="list"
                sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflowY: 'auto' }}
            >
                {unreachableLine(sizes.list)}
                {rows.map(row => rowOf(row, sizes.list))}
                {quietDevices.length ? (
                    <QuietDeviceList
                        devices={quietDevices}
                        sizes={sizes.list}
                        belowRows={rows.length > 0}
                        openEntry={dialogEntry}
                        onOpen={openEntry}
                    />
                ) : rows.length ? null : (
                    emptyLine(sizes.list)
                )}
            </Box>
            {footer || anyOpen ? (
                <Box
                    data-heating-region="footer"
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: sizes.list.gapUnits,
                        flex: 'none',
                        height: sizes.list.footer,
                        fontSize: sizes.list.footerFont,
                        color: quiet.label,
                    }}
                >
                    <Box
                        component="span"
                        sx={{
                            flex: 1,
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {footer}
                    </Box>
                    {anyOpen ? (
                        <AcknowledgeButton
                            kind="all"
                            label={translate('heating_alle_quittieren')}
                            onClick={() => void findings.acknowledgeAll()}
                            sizes={sizes.list}
                        />
                    ) : null}
                </Box>
            ) : null}
        </Box>
    );

    const einfach = (sizes: ServiceMessagesSizes): ReactElement => {
        const [first] = rows;
        const more = rows.length - 1;
        return (
            <Box
                data-heating-stage-content=""
                sx={columnSx(sizes.list.einfachGapUnits)}
            >
                <Box
                    data-heating-region="head"
                    sx={{ flex: 'none' }}
                >
                    <Kartenkopf
                        form="zeile"
                        name={name ?? typeName}
                        chips={chips}
                        sizes={sizes.head}
                    />
                </Box>
                <Box
                    data-heating-region="list"
                    sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
                >
                    {unreachableLine(sizes.list)}
                    {first ? rowOf(first, sizes.list) : emptyLine(sizes.list)}
                    {more > 0 ? (
                        <Box
                            data-heating-more={more}
                            sx={{ flex: 'none', fontSize: sizes.list.more, color: quiet.label }}
                        >
                            {translate('heating_und_weitere', String(more))}
                        </Box>
                    ) : null}
                </Box>
            </Box>
        );
    };

    const renderStage = (stage: DrawnStage, box: MeasuredBox): ReactElement => {
        const { sizes } = serviceMessagesPlan(stage, box, shape);
        return stage === 'voll' ? voll(sizes) : einfach(sizes);
    };

    return (
        <>
            <HeatingSizeStages
                rule={serviceMessagesStage}
                data={shape}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={renderStage}
                renderTile={area => countTileContent(serviceMessagesPlan('mini', area, shape).tile)}
                name={name}
                typeName={typeName}
                status={{
                    tone: 'neutral',
                    ...(worst ? { message: worst } : {}),
                    ...(summary.chip ? { label: summary.chip.text } : {}),
                }}
                dialogSize={SERVICE_MESSAGES_START.dialogSize}
            />
            {/* The entry dialog shows the list's Gerätebefund of its device, enumerating nothing of its own. */}
            <ListedFindingsContext.Provider value={findings}>
                <EntryDialog
                    description={deviceStatusDialog}
                    entry={dialogEntry}
                    nameOf={entry => findings.devices.find(device => device.entry === entry)?.name ?? ''}
                    inset={data.inhaltsabstand}
                    opener={opener}
                    onClose={() => setDialogEntry(undefined)}
                />
            </ListedFindingsContext.Provider>
        </>
    );
}
