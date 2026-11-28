/**
 * The content of the Raumübersicht: its Kartenkopf and its entries in a fixed raster (spec
 * „Raumübersicht (Typ)“; ADR-0121, ADR-0123 Nachtrag 2026-11-28).
 *
 * @module HeatingRoomOverviewCollectionWidget/RoomOverviewContent
 * @remarks
 * - Entries n = 1 … `eintragAnzahl`, each read through its own Heizzonen-Lesung
 *   (`lib/heating/zoneReading`, bound to n) and the shared status rule (`lib/heating/zoneStatus`).
 * - The Kartenkopf (`lib/heating/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; as second line the Unterzeile and the Zusammenfassung; the Meldungs-Chip
 *   (`roomOverviewSummary`); the fixed type symbol.
 * - The entries as cards (`EntryCard`) in a fixed raster that scrolls; arrangements and Maßstab
 *   are not part of it yet.
 * - The entry dialog (`lib/heating/EntryDialog`, ADR-0122 Nr. 10): a tap on a card opens the
 *   Raumthermostat-Inhalt of its entry by the content's dialog description, around it the
 *   Raumübersicht's own Inhaltsabstand. Its state lives here, above the size stages: it stays open
 *   while the stage changes, and a card in the Raumübersicht's own Mini-Dialog opens it on top.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule holds Voll for every box for now, and the raster stands in every
 * stage it draws. Nothing is written by reading or rendering; ± of a card writes its entry's set-point.
 */
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import { Box } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import { entryCountOf } from '../lib/heating/meaningPick';
import SizeStages from '../lib/heating/SizeStages';
import { readZone } from '../lib/heating/zoneReading';
import { zoneStatus } from '../lib/heating/zoneStatus';
import type { SizeStage } from '../lib/heating/stageRule';
import { translate } from '../lib/translate';
import EntryDialog from '../lib/heating/EntryDialog';
import { thermostatDialog } from '../HeatingThermostatCollectionWidget/ThermostatContent';
import EntryCard from './EntryCard';
import { messageChip, roomOverviewSummary, summaryText } from './roomOverviewSummary';
import { ROOM_OVERVIEW_FULL_SIZE, roomOverviewSizes } from './roomOverviewSizes';
import type { HeatingRoomOverviewCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
const TYPE_NAME = 'heating_room_overview_collection_widget';

/**
 * The type's size rule: Voll for every box until its plan chooses the arrangements.
 *
 * @returns Voll.
 */
const roomOverviewStage = (): SizeStage => 'voll';

/**
 * The content of the Raumübersicht.
 *
 * @returns The content (empty before the first measurement).
 */
export default function RoomOverviewContent(): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
    } = useContext(CollectionContext) as HeatingRoomOverviewCollectionContextProps;
    const data = rxData as WidgetData;

    // A Boost's remaining time counts on between two reports: every second while one shows.
    const [counting, setCounting] = useState(false);
    // The entry open in the entry dialog, and the card the focus returns to.
    const [dialogEntry, setDialogEntry] = useState<number | undefined>(undefined);
    const [opener, setOpener] = useState<HTMLElement | null>(null);
    const openEntry = (entry: number, element: HTMLElement): void => {
        setOpener(element);
        setDialogEntry(entry);
    };
    const now = useClock(counting);
    const entries = Array.from({ length: entryCountOf(data) }, (_, index) => {
        const entry = index + 1;
        const zone = readZone(data, values, entry);
        const name = data[headerKeys(entry).name];
        return {
            entry,
            name: typeof name === 'string' && name ? name : translate('heating_heizzone', String(entry)),
            zone,
            status: zoneStatus(zone, { now, lang }),
        };
    });
    const anyCounting = entries.some(({ status }) => status.counting);
    if (anyCounting !== counting) {
        setCounting(anyCounting);
    }

    const summary = roomOverviewSummary(entries.map(({ status, zone }) => ({ status, valveMean: zone.valveMean })));
    const summaryLine = summaryText(summary);
    const chip = messageChip(summary);
    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const secondLine = [typeof subLine === 'string' ? subLine : '', summaryLine].filter(Boolean).join(' · ');
    const typeName = translate(TYPE_NAME);
    const sizes = roomOverviewSizes();
    const { design } = sizes;

    const raster = (
        <Box
            data-heating-stage-content=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: design.gapUnits,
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
                    secondLine={secondLine}
                    chips={chip ? [chip] : []}
                    sizes={sizes.head}
                    symbol={<HomeOutlined sx={{ fontSize: sizes.head.icon }} />}
                />
            </Box>
            <Box
                data-heating-region="entries"
                sx={{
                    flex: 1,
                    minHeight: 0,
                    overflow: 'auto',
                    display: 'grid',
                    gridTemplateColumns: `repeat(${design.columns}, minmax(0, 1fr))`,
                    alignContent: 'start',
                    gap: design.gapUnits,
                }}
            >
                {entries.map(({ entry, name: entryName, zone, status }) => (
                    <EntryCard
                        key={entry}
                        entry={entry}
                        name={entryName}
                        zone={zone}
                        status={status}
                        lang={lang}
                        sizes={sizes}
                        open={dialogEntry === entry}
                        onOpen={element => openEntry(entry, element)}
                    />
                ))}
            </Box>
        </Box>
    );

    return (
        <>
            <SizeStages
                rule={roomOverviewStage}
                data={null}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={() => raster}
                // The rule gives no Mini yet: the tile states the Zusammenfassung only.
                renderTile={() => ({ main: summaryLine })}
                name={name}
                typeName={typeName}
                status={{
                    tone: 'neutral',
                    ...(summary.message ? { message: summary.message } : {}),
                    ...(chip ? { label: chip.text } : {}),
                }}
                fullSize={ROOM_OVERVIEW_FULL_SIZE}
            />
            <EntryDialog
                description={thermostatDialog}
                entry={dialogEntry}
                inset={data.inhaltsabstand}
                opener={opener}
                onClose={() => setDialogEntry(undefined)}
            />
        </>
    );
}
