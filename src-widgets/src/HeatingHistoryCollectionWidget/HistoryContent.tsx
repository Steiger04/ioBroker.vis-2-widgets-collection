/**
 * The content of the Verlauf: its Kartenkopf (ADR-0123 Nachtrag 2026-11-29).
 *
 * @module HeatingHistoryCollectionWidget/HistoryContent
 * @remarks
 * The Kartenkopf (`lib/heating/Kartenkopf`) names the widget's Bezeichnung, else the translated
 * type name, with the Unterzeile as second line. The range segment, „Ist jetzt“, the chart and the
 * stages' contents join with the type's own tickets. The size-stage module (`lib/heating/SizeStages`)
 * measures the box and keeps the Inhaltsabstand and the Eckeneinzug; the type's rule holds Voll for
 * every box for now. Nothing is written by reading or rendering.
 */
import ShowChartOutlined from '@mui/icons-material/ShowChartOutlined';
import { Box } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import { kartenkopfSizes } from '../lib/heating/partSizes';
import SizeStages from '../lib/heating/SizeStages';
import { translate } from '../lib/translate';
import { HISTORY_FULL_SIZE, historyStage } from './historyStages';
import type { HeatingHistoryCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const HISTORY_TYPE_NAME = 'heating_history_collection_widget';

/**
 * The content of the Verlauf.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HistoryContent(): ReactElement {
    const {
        widget: { data: rxData },
    } = useContext(CollectionContext) as HeatingHistoryCollectionContextProps;
    const data = rxData as WidgetData;

    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const typeName = translate(HISTORY_TYPE_NAME);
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
                    symbol={<ShowChartOutlined sx={{ fontSize: head.icon }} />}
                />
            </Box>
        </Box>
    );

    return (
        <SizeStages
            rule={historyStage}
            data={null}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={() => stage}
            renderTile={() => ({ main: name ?? typeName })}
            name={name}
            typeName={typeName}
            status={{ tone: 'neutral' }}
            fullSize={HISTORY_FULL_SIZE}
        />
    );
}
