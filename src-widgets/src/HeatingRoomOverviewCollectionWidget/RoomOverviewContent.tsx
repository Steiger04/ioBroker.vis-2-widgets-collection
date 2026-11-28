/**
 * The content of the Raumübersicht: its Kartenkopf and its entries in the arrangement of its size
 * stage (spec „Raumübersicht (Typ)“; ADR-0121, ADR-0122 Nachtrag 2026-11-28, ADR-0123 Nachtrag
 * 2026-11-28).
 *
 * @module HeatingRoomOverviewCollectionWidget/RoomOverviewContent
 * @remarks
 * - Entries n = 1 … `eintragAnzahl`, read by the house types' shared reading
 *   (`lib/heating/houseEntries`: the Heizzonen-Lesung bound to n and the shared status rule), through
 *   the house types' shell (`lib/heating/useHouseType`) with name, second line and entry dialog.
 * - The Kartenkopf (`lib/heating/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; the Meldungs-Chip (`lib/heating/houseEntries`). In Voll with the fixed type symbol and as second
 *   line the Unterzeile and the Zusammenfassung; in Einfach a row of name and chip.
 * - The arrangements and every size come from the plan (`roomOverviewStages`, ADR-0122 Nachtrag K7),
 *   fed with what the content shows and the theme's measures: Voll a raster of entry cards
 *   (`EntryCard`) in its column count, all entries without scrolling; Einfach compact cards
 *   (`CompactEntryCard`) in a scroll area below the standing Kartenkopf; Mini the count tile —
 *   „k of n“ heating, its footer „n Meldungen“ or „heating zones heating“ (the tile's sign is the
 *   size-stage module's).
 * - The entry dialog (`lib/heating/EntryDialog`, ADR-0122 Nr. 10): a tap on a card opens the
 *   Raumthermostat-Inhalt of its entry by the content's dialog description, around it the
 *   Raumübersicht's own Inhaltsabstand. Its state lives in the content (`useHouseType`), above the
 *   size stages: it stays open while the stage changes, and a card in the Raumübersicht's own
 *   Mini-Dialog opens it on top of it (two levels); closing returns the focus to that card.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug. Nothing is written by reading or rendering; ± of a card writes its entry's set-point.
 */
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { countTileContent } from '../lib/heating/CountTileContent';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { messageChip } from '../lib/heating/houseEntries';
import { NO_VALUE } from '../lib/heating/readingFormat';
import SizeStages, { themeMeasures } from '../lib/heating/SizeStages';
import { useHouseType } from '../lib/heating/useHouseType';
import { translate } from '../lib/translate';
import { thermostatDialog } from '../HeatingThermostatCollectionWidget/ThermostatContent';
import CompactEntryCard from './CompactEntryCard';
import EntryCard from './EntryCard';
import { roomOverviewSummary, summaryText } from './roomOverviewSummary';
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

    const {
        entries,
        name,
        typeName,
        secondLine: secondLineOf,
        dialogEntry,
        openEntry,
        dialog,
    } = useHouseType(data, values, lang, TYPE_NAME, thermostatDialog);

    const summary = roomOverviewSummary(entries.map(({ status, zone }) => ({ status, valveMean: zone.valveMean })));
    const summaryLine = summaryText(summary);
    const chip = messageChip(summary);
    const secondLine = secondLineOf(summaryLine);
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
            headChips: chips.map(({ text }) => text),
            cardChips: entries.flatMap(({ status }) => (status.chip ? [status.chip.text] : [])),
            // A compact card shows a Meldung's triangle in place of its chip.
            compactChips: entries.flatMap(({ status }) =>
                status.chip && !status.hint?.message ? [status.chip.text] : [],
            ),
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
                renderTile={area => countTileContent(roomOverviewPlan('mini', area, shape).tile, tileMain, tileLine)}
                name={name}
                typeName={typeName}
                status={{
                    tone: 'neutral',
                    ...(summary.message ? { message: summary.message } : {}),
                    ...(chip ? { label: chip.text } : {}),
                }}
                fullSize={ROOM_OVERVIEW_FULL_SIZE}
            />
            {dialog}
        </>
    );
}
