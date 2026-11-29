/**
 * The content of the Servicemeldungen: its Kartenkopf, the list of the active Meldungen of its
 * devices and the footer (spec stage 3 „Servicemeldungen (Typ)“; ADR-0121 and ADR-0123 Nachträge
 * 2026-11-29).
 *
 * @module HeatingServiceMessagesCollectionWidget/ServiceMessagesContent
 * @remarks
 * - **Devices:** entries n = 1 … `eintragAnzahl` of the list declaration, each read by the
 *   Gerätelesung; a device is named by its Bezeichnung, else by its device object (the device of
 *   its `erreichbarkeit{n}`, `lib/heating/useDeviceName`), else „Gerät n“.
 * - **Kartenkopf** (`lib/heating/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; as second line its Unterzeile and the count of the Meldungen; the Meldungs-Chip.
 * - **List:** one row per (device, cause), Störungen first, then the newest (`serviceMessageRows`),
 *   „Gerät · seit“ by the family's clock; without a row „Keine Meldungen“.
 * - **Footer:** the central unit's duty cycle while `dutyCycleZentrale` is bound; „Alle quittieren“
 *   while a Servicemeldung is open.
 * - **Homematic-Zusatz** (`servicemeldungenZentrale`, ADR-0118 Nachtrag 2026-11-29): only while
 *   switched on, the Servicemeldungen of the Suchbereich (`lib/heating/useCentralServiceMessages`;
 *   empty = every hm-rpc instance) join the rows — merged with a listed device's Meldungen, the rest
 *   at their foreign devices; „Quittieren“ per row. An enumeration that fails or does not answer in
 *   time says so in a line above the list instead of „Keine Meldungen“.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule holds Voll for every box for now, its sizes come from the type's
 * sizes. Nothing is written by reading or rendering; only Quittieren writes, on a tap.
 */
import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import { useCentralServiceMessages } from '../lib/heating/useCentralServiceMessages';
import { useDeviceNames } from '../lib/heating/useDeviceName';
import { boundMeaningIds } from '../lib/heating/mergedMessages';
import { readListEntries } from '../lib/heating/houseEntries';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys, meaningKeys } from '../lib/heating/meaningCatalog';
import { useNeutralColors } from '../lib/heating/neutralSurface';
import { formatSince } from '../lib/heating/readingFormat';
import { DEVICE_NAME, SERVICE_MESSAGES_ENTRIES } from '../lib/heating/serviceMessagesFields';
import SizeStages from '../lib/heating/SizeStages';
import { boundIdOf, readMeaning } from '../lib/heating/zoneReading';
import { translate } from '../lib/translate';
import AcknowledgeButton from '../lib/heating/AcknowledgeButton';
import ServiceMessageRow from './ServiceMessageRow';
import {
    acknowledgeable,
    deviceMessageRows,
    dutyCycleFooter,
    serviceMessagesSummary,
    sortedRows,
} from './serviceMessageRows';
import { SERVICE_MESSAGES_FULL_SIZE, serviceMessagesSizes, serviceMessagesStage } from './serviceMessagesStages';
import type { HeatingServiceMessagesCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const SERVICE_MESSAGES_TYPE_NAME = 'heating_service_messages_collection_widget';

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

    const { subset } = SERVICE_MESSAGES_ENTRIES;
    const listed = readListEntries(SERVICE_MESSAGES_ENTRIES, data, values);
    const mainIds = listed.map(({ entry }) => boundIdOf(data, meaningKeys(subset.main, entry).field));
    const objectNames = useDeviceNames(socket, mainIds);
    const central = useCentralServiceMessages(socket, {
        enabled: data.servicemeldungenZentrale === true,
        suchbereich: textOf(data.suchbereich),
    });
    const devices = listed.map(({ entry, reading }, index) => {
        const objectName = mainIds[index] && objectNames.get(mainIds[index]);
        return {
            entry,
            reading,
            bound: boundMeaningIds(data, entry),
            name: textOf(data[headerKeys(entry).name]) ?? objectName ?? translate(DEVICE_NAME, String(entry)),
        };
    });
    const rows = sortedRows(deviceMessageRows(devices, central.messages));
    const anyOpen = rows.some(acknowledgeable);
    const acknowledgeHandler = (message: (typeof rows)[number]['serviceMessage']): (() => void) | undefined =>
        message?.status === 'offen' ? () => void central.acknowledge(message.id) : undefined;
    const summary = serviceMessagesSummary(rows, devices.length);
    const footer = dutyCycleFooter(readMeaning(data, values, 'dutyCycleZentrale'), lang);

    const header = headerKeys();
    const name = textOf(data[header.name]);
    const secondLine = [textOf(data[header.subLine]), summary.text].filter(Boolean).join(' · ');
    const typeName = translate(SERVICE_MESSAGES_TYPE_NAME);
    const sizes = serviceMessagesSizes();

    const stage = (
        <Box
            data-heating-stage-content=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.list.gapUnits,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
            }}
        >
            <Box data-heating-region="head">
                <Kartenkopf
                    form="zeile"
                    name={name ?? typeName}
                    secondLine={secondLine || undefined}
                    chips={summary.chip ? [summary.chip] : []}
                    sizes={sizes.head}
                    symbol={<NotificationsOutlined sx={{ fontSize: sizes.head.icon }} />}
                />
            </Box>
            <Box
                data-heating-region="list"
                sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflowY: 'auto' }}
            >
                {central.unreachable ? (
                    <Box
                        data-heating-central-unreachable=""
                        sx={{ flex: 'none', py: 1, fontSize: sizes.list.detail, color: quiet.label }}
                    >
                        {translate('heating_zentrale_nicht_erreichbar')}
                    </Box>
                ) : null}
                {rows.length ? (
                    rows.map(row => (
                        <ServiceMessageRow
                            key={row.key}
                            row={row}
                            detail={
                                row.since === undefined
                                    ? row.device
                                    : translate(
                                          'heating_meldung_geraet_seit',
                                          row.device,
                                          formatSince(row.since, now, lang),
                                      )
                            }
                            sizes={sizes.list}
                            onAcknowledge={acknowledgeHandler(row.serviceMessage)}
                        />
                    ))
                ) : central.unreachable ? null : (
                    <Box
                        data-heating-messages-empty=""
                        sx={{ m: 'auto', fontSize: sizes.list.empty, color: quiet.label }}
                    >
                        {translate('heating_keine_meldungen')}
                    </Box>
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
                        sx={{ flex: 1, minWidth: 0 }}
                    >
                        {footer}
                    </Box>
                    {anyOpen ? (
                        <AcknowledgeButton
                            kind="all"
                            label={translate('heating_alle_quittieren')}
                            onClick={() => void central.acknowledgeAll()}
                            sizes={sizes.list}
                        />
                    ) : null}
                </Box>
            ) : null}
        </Box>
    );

    return (
        <SizeStages
            rule={serviceMessagesStage}
            data={null}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={() => stage}
            renderTile={() => ({ main: name ?? typeName })}
            name={name}
            typeName={typeName}
            status={{ tone: 'neutral' }}
            fullSize={SERVICE_MESSAGES_FULL_SIZE}
        />
    );
}
