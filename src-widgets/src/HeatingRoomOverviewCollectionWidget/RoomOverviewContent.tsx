/**
 * The content of the Raumübersicht: its Kartenkopf and its entries in the arrangement of its size
 * stage (spec „Raumübersicht (Typ)“; ADR-0121, ADR-0122 Nachtrag 2026-11-28, ADR-0123 Nachtrag
 * 2026-11-28).
 *
 * @module HeatingRoomOverviewCollectionWidget/RoomOverviewContent
 * @remarks
 * - Entries n = 1 … `eintragAnzahl`, each read through its own Heizzonen-Lesung
 *   (`lib/heating/zoneReading`, bound to n) and the shared status rule (`lib/heating/zoneStatus`).
 * - The Kartenkopf (`lib/heating/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; the Meldungs-Chip (`roomOverviewSummary`). In Voll with the fixed type symbol and as second
 *   line the Unterzeile and the Zusammenfassung; in Einfach a row of name and chip.
 * - The arrangements and every size come from the plan (`roomOverviewStages`, ADR-0122 Nachtrag K7),
 *   fed with what the content shows and the theme's measures: Voll a raster of entry cards
 *   (`EntryCard`) in its column count, all entries without scrolling; Einfach compact cards
 *   (`CompactEntryCard`) in a scroll area below the standing Kartenkopf; Mini the count tile —
 *   „k of n“ heating, its footer „n Meldungen“ or „heating zones heating“ (the tile's sign is the
 *   size-stage module's).
 * - The entry dialog (`lib/heating/EntryDialog`, ADR-0122 Nr. 10): a tap on a card opens the
 *   Raumthermostat-Inhalt of its entry by the content's dialog description, around it the
 *   Raumübersicht's own Inhaltsabstand. Its state lives here, above the size stages: it stays open
 *   while the stage changes, and a card in the Raumübersicht's own Mini-Dialog opens it on top of it
 *   (two levels); closing returns the focus to that card.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug. Nothing is written by reading or rendering; ± of a card writes its entry's set-point.
 */
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import { Box, Typography, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import { COUNT_TILE_DESIGN } from '../lib/heating/countTile';
import EntryDialog from '../lib/heating/EntryDialog';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import { entryCountOf } from '../lib/heating/meaningPick';
import { NO_VALUE } from '../lib/heating/readingFormat';
import SizeStages, { themeMeasures } from '../lib/heating/SizeStages';
import ZoneLine from '../lib/heating/ZoneLine';
import { readZone } from '../lib/heating/zoneReading';
import { zoneStatus } from '../lib/heating/zoneStatus';
import { translate } from '../lib/translate';
import { thermostatDialog } from '../HeatingThermostatCollectionWidget/ThermostatContent';
import CompactEntryCard from './CompactEntryCard';
import EntryCard from './EntryCard';
import { messageChip, roomOverviewSummary, summaryText } from './roomOverviewSummary';
import {
    ROOM_OVERVIEW_FULL_SIZE,
    roomOverviewPlan,
    roomOverviewStage,
    type RoomOverviewShapeInput,
    type RoomOverviewStagePlan,
} from './roomOverviewStages';
import type { HeatingRoomOverviewCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
const TYPE_NAME = 'heating_room_overview_collection_widget';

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
    const theme = useTheme();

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
    const chips = chip ? [chip] : [];
    // The tile: „k of n“ heating — „–“ while no valve has reported —, its footer the Meldungen or what it counts.
    const tileMain = translate(
        'heating_k_von_n',
        summary.heating === undefined ? NO_VALUE : String(summary.heating),
        String(summary.zones),
    );
    const tileLine = chip
        ? { text: chip.text, message: summary.message }
        : { text: translate('heating_heizzonen_heizen') };

    // What the rule and the plan read beyond the box: the theme's measures and what the content shows.
    const shape: RoomOverviewShapeInput = {
        measures: themeMeasures(theme),
        shown: {
            entries: entries.length,
            secondLine: secondLine !== '',
            headChip: chip !== undefined,
            cardChip: entries.some(({ status }) => status.chip !== undefined || status.hint?.message !== undefined),
            line: entries.some(({ status }) => status.line?.message)
                ? 'message'
                : entries.some(({ status }) => status.line)
                  ? 'line'
                  : 'none',
            actual: entries.some(({ zone }) => zone.meaning('ist').kind !== 'unbound'),
            humidity: entries.some(({ zone }) => zone.meaning('luftfeuchte').kind !== 'unbound'),
            tileMain,
            tileFooter: chip ? 'message' : 'line',
        },
    };

    const stageContent = (plan: RoomOverviewStagePlan): ReactElement => {
        const { sizes, columns, cardHeight } = plan;
        const voll = plan.arrangement === 'voll';
        return (
            <Box
                data-heating-stage-content=""
                data-heating-columns={columns}
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: sizes.gapUnits,
                    width: '100%',
                    height: '100%',
                    minWidth: 0,
                    minHeight: 0,
                }}
            >
                <Box data-heating-region="head">
                    {voll ? (
                        <Kartenkopf
                            form="zeile"
                            name={name ?? typeName}
                            secondLine={secondLine}
                            chips={chips}
                            sizes={sizes.head}
                            symbol={<HomeOutlined sx={{ fontSize: sizes.head.icon }} />}
                        />
                    ) : (
                        <Kartenkopf
                            form="zeile"
                            name={name ?? typeName}
                            chips={chips}
                            sizes={sizes.head}
                        />
                    )}
                </Box>
                <Box
                    data-heating-region="entries"
                    // Einfach scrolls below the standing Kartenkopf; Voll holds every entry without scrolling.
                    data-heating-scroll={voll ? undefined : ''}
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        overflow: voll ? 'hidden' : 'auto',
                        display: 'grid',
                        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                        // Voll's cards share the height the plan left; Einfach's keep their own.
                        gridAutoRows: voll ? `minmax(${cardHeight}px, 1fr)` : `${cardHeight}px`,
                        alignContent: 'start',
                        gap: sizes.gapUnits,
                    }}
                >
                    {entries.map(({ entry, name: entryName, zone, status }) => {
                        const Card = voll ? EntryCard : CompactEntryCard;
                        return (
                            <Card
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
                        );
                    })}
                </Box>
            </Box>
        );
    };

    return (
        <>
            <SizeStages
                rule={roomOverviewStage}
                data={shape}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => stageContent(roomOverviewPlan(stage, box, shape))}
                renderTile={area => {
                    const { tile } = roomOverviewPlan('mini', area, shape);
                    return {
                        main: (
                            <Typography
                                component="span"
                                data-heating-tile-count=""
                                noWrap
                                sx={{
                                    fontSize: tile.mainFont,
                                    fontWeight: 500,
                                    lineHeight: COUNT_TILE_DESIGN.mainLine,
                                }}
                            >
                                {tileMain}
                            </Typography>
                        ),
                        line: tile.footer ? (
                            <ZoneLine
                                line={tileLine}
                                sizes={tile.footer}
                            />
                        ) : undefined,
                        headScale: tile.headScale,
                    };
                }}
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
