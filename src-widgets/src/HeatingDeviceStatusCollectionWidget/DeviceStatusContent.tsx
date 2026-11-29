/**
 * The content of the Gerätestatus: Kartenkopf, Meldungsbox and the condition groups of one device
 * (stage-3 spec „Gerätestatus (Typ)“; ADR-0119, ADR-0123 and ADR-0124 Nachträge 2026-11-29).
 *
 * @module HeatingDeviceStatusCollectionWidget/DeviceStatusContent
 * @remarks
 * Everything reads through the Gerätelesung (`lib/heating/deviceReading`) and the Meldungs-Regel
 * (`lib/heating/deviceMessages`) — nothing is written by reading or rendering.
 * - **Kartenkopf** (`lib/heating/Kartenkopf`): the Bezeichnung, else the name of the device above the
 *   main Bedeutung's data point (`useDeviceName`), else the translated type name; the Unterzeile as
 *   second line; the chip of the worst Meldung in its tone, none without a Meldung.
 * - **Meldungsbox** and **groups** (`DeviceStatusParts`, `deviceStatusGroups`): the active Meldungen,
 *   Störungen first, each with its „seit“; the bound condition rows of „Funk und Energie“ and „Ventil
 *   und Gerät“, the groups scrolling where they do not fit.
 * - **Abblendung:** while the device reads unreachable its rows are drawn dimmed (`dimmedSx`); the
 *   Kartenkopf and the Meldungsbox say why, at full strength.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule holds Voll for every box for now, at the design's sizes
 * (`deviceStatusVollSizes`).
 */
import SettingsInputAntennaOutlined from '@mui/icons-material/SettingsInputAntennaOutlined';
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import { messagesOf } from '../lib/heating/deviceMessages';
import { readDevice } from '../lib/heating/deviceReading';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys, meaningKeys } from '../lib/heating/meaningCatalog';
import { useReducedMotion } from '../lib/heating/motion';
import SizeStages from '../lib/heating/SizeStages';
import { useDeviceName } from '../lib/heating/useDeviceName';
import { boundIdOf } from '../lib/heating/zoneReading';
import { dimmedSx } from '../lib/heating/zoneStatus';
import { translate } from '../lib/translate';
import { ConditionGroup, MessageBox } from './DeviceStatusParts';
import { deviceStatusGroups } from './deviceStatusGroups';
import { DEVICE_STATUS_FULL_SIZE, deviceStatusStage, deviceStatusVollSizes } from './deviceStatusStages';
import type { HeatingDeviceStatusCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const DEVICE_STATUS_TYPE_NAME = 'heating_device_status_collection_widget';

/**
 * The content of the Gerätestatus.
 *
 * @returns The content (empty before the first measurement).
 */
export default function DeviceStatusContent(): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
        socket,
    } = useContext(CollectionContext) as HeatingDeviceStatusCollectionContextProps;
    const data = rxData as WidgetData;

    const device = readDevice(data, values);
    const messages = messagesOf(device);
    const groups = deviceStatusGroups(device, lang);
    const unreachable = device.meaning('erreichbarkeit').neutral === 'unerreichbar';
    // „seit“ names a time of day: the minute clock keeps „today“ honest across midnight.
    const now = useClock(false);
    const reducedMotion = useReducedMotion();

    const header = headerKeys();
    const ownName = data[header.name];
    const deviceName = useDeviceName(socket, boundIdOf(data, meaningKeys('erreichbarkeit').field));
    const name = typeof ownName === 'string' && ownName ? ownName : deviceName;
    const subLine = data[header.subLine];
    const typeName = translate(DEVICE_STATUS_TYPE_NAME);
    const sizes = deviceStatusVollSizes();
    const [worst] = messages;

    const stage = (
        <Box
            data-heating-stage-content=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.parts.regionGapUnits,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
            }}
        >
            <Box
                data-heating-region="head"
                sx={{ flex: 'none' }}
            >
                <Kartenkopf
                    form="zeile"
                    name={name ?? typeName}
                    secondLine={typeof subLine === 'string' ? subLine : undefined}
                    chips={worst ? [{ text: worst.shortText, tone: worst.level }] : []}
                    sizes={sizes.head}
                    symbol={<SettingsInputAntennaOutlined sx={{ fontSize: sizes.head.icon }} />}
                />
            </Box>
            <Box
                data-heating-region="messages"
                sx={{ flex: 'none' }}
            >
                <MessageBox
                    messages={messages}
                    now={now}
                    lang={lang}
                    sizes={sizes.parts}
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
                        ...dimmedSx(unreachable, reducedMotion),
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

    return (
        <SizeStages
            rule={deviceStatusStage}
            data={null}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={() => stage}
            renderTile={() => ({ main: name ?? typeName })}
            name={name}
            typeName={typeName}
            status={{ tone: 'neutral', ...(worst ? { message: worst.level, label: worst.shortText } : {}) }}
            fullSize={DEVICE_STATUS_FULL_SIZE}
        />
    );
}
