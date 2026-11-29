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
 *   fed with what the content shows — what the cards show by the cards' own derivations, what the tile
 *   says as one object (Nachtrag 2026-11-29 K7) — and the theme's measures: Voll a raster of entry cards
 *   (`EntryCard`) in its column count, all entries without scrolling; Einfach compact cards
 *   (`CompactEntryCard`) in a scroll area below the standing Kartenkopf; Mini the count tile —
 *   „k of n“ heating against the entries with a valve, its footer „n Meldungen“ or „heating zones
 *   heating“; without any valve only „n“ and „heating zones“ (the tile's sign is the size-stage
 *   module's).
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
import type { CountTileText } from '../lib/heating/countTile';
import { countTileContent } from '../lib/heating/CountTileContent';
import Kartenkopf from '../lib/heating/Kartenkopf';
import { messageChip } from '../lib/heating/houseEntries';
import { NO_VALUE } from '../lib/heating/readingFormat';
import SizeStages, { themeMeasures } from '../lib/heating/SizeStages';
import { ROOM_OVERVIEW_ENTRIES } from '../lib/heating/roomOverviewFields';
import { useHouseType } from '../lib/heating/useHouseType';
import { translate } from '../lib/translate';
import { thermostatDialog } from '../HeatingThermostatCollectionWidget/ThermostatContent';
import CompactEntryCard, { compactCardsShown } from './CompactEntryCard';
import EntryCard, { entryCardsShown } from './EntryCard';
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
    } = useHouseType(ROOM_OVERVIEW_ENTRIES, data, values, lang, TYPE_NAME, thermostatDialog);

    const summary = roomOverviewSummary(entries.map(({ status, zone }) => ({ status, valveMean: zone.valveMean })));
    const summaryLine = summaryText(summary);
    const chip = messageChip(summary);
    const secondLine = secondLineOf(summaryLine);
    const chips = chip ? [chip] : [];
    // The tile (Nachtrag 2026-11-29 „Zählkachel ohne Ventile“): „k of n“ heating against the entries with
    // a bound valve — „–“ while none has reported —; without any bound valve only the number of entries,
    // it would claim heating nothing can report. Its footer the Meldungen or what it counts.
    const counting = summary.valved > 0;
    const tile: CountTileText = {
        main: counting
            ? translate(
                  'heating_k_von_n',
                  summary.heating === undefined ? NO_VALUE : String(summary.heating),
                  String(summary.valved),
              )
            : String(summary.zones),
        line: chip
            ? { text: chip.text, message: summary.message }
            : {
                  text: translate(
                      counting
                          ? 'heating_heizzonen_heizen'
                          : summary.zones === 1
                            ? 'heating_kachel_heizzone'
                            : 'heating_kachel_heizzonen',
                  ),
              },
    };

    // What the rule and the plan read beyond the box: the theme's measures and what the content shows —
    // the cards' parts by the cards' own rule.
    const shape: RoomOverviewShapeInput = {
        measures: themeMeasures(theme),
        shown: {
            entries: entries.length,
            secondLine: secondLine !== '',
            headChips: chips.map(({ text }) => text),
            card: entryCardsShown(entries, lang),
            compact: compactCardsShown(entries, lang),
            tile,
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
                renderTile={area => countTileContent(roomOverviewPlan('mini', area, shape).tile)}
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
