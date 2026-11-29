/**
 * The content of the Servicemeldungen: its Kartenkopf (ADR-0123 Nachtrag 2026-11-29).
 *
 * @module HeatingServiceMessagesCollectionWidget/ServiceMessagesContent
 * @remarks
 * The Kartenkopf (`lib/heating/Kartenkopf`) names the widget's Bezeichnung, else the translated
 * type name, with the Unterzeile as second line. The count of Meldungen, the chip, the list, the
 * footer and the stages' contents join with the type's own tickets. The size-stage module (`lib/heating/SizeStages`)
 * measures the box and keeps the Inhaltsabstand and the Eckeneinzug; the type's rule holds Voll for
 * every box for now. Nothing is written by reading or rendering.
 */
import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import { kartenkopfSizes } from '../lib/heating/partSizes';
import SizeStages from '../lib/heating/SizeStages';
import { translate } from '../lib/translate';
import { SERVICE_MESSAGES_FULL_SIZE, serviceMessagesStage } from './serviceMessagesStages';
import type { HeatingServiceMessagesCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const SERVICE_MESSAGES_TYPE_NAME = 'heating_service_messages_collection_widget';

/**
 * The content of the Servicemeldungen.
 *
 * @returns The content (empty before the first measurement).
 */
export default function ServiceMessagesContent(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingServiceMessagesCollectionContextProps;
    const data = rxData as WidgetData;

    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const typeName = translate(SERVICE_MESSAGES_TYPE_NAME);
    const head = kartenkopfSizes(1);

    const stage = (
        <Box
            data-heating-stage-content=""
            sx={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}
        >
            <Box data-heating-region="head">
                <Kartenkopf
                    form="zeile"
                    name={name ?? typeName}
                    secondLine={typeof subLine === 'string' ? subLine : undefined}
                    chips={[]}
                    sizes={head}
                    symbol={<NotificationsOutlined sx={{ fontSize: head.icon }} />}
                />
            </Box>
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
