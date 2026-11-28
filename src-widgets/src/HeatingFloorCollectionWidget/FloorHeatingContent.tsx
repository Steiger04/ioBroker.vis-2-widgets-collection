/**
 * The content of the Fußbodenheizung: its Kartenkopf, the circuit bars, the zone buttons and the
 * detail bar of the selected zone — or one row per zone, or the tile — by its size stages (spec
 * „Fußbodenheizung (Typ)“; ADR-0121 Nachtrag 2026-11-28, ADR-0122 Nachtrag 2026-11-28, ADR-0123
 * Nachtrag 2026-11-28).
 *
 * @module HeatingFloorCollectionWidget/FloorHeatingContent
 * @remarks
 * - Zones n = 1 … `eintragAnzahl`, read by the house types' shared reading
 *   (`lib/heating/houseEntries`); circuits in circuit order (`floorCircuits`).
 * - The Kartenkopf (`lib/heating/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; the chip „k von b Kreisen geöffnet“ and the Meldungs-Chip (`lib/heating/houseEntries`).
 *   In Voll as a row with the fixed type symbol and as second line the Unterzeile and „n Heizkreise
 *   · b belegt“; in Einfach a row of name and chips that stands above the scrolling zone rows.
 * - The size stages (`lib/heating/SizeStages`) measure the box and keep the Inhaltsabstand and the
 *   Eckeneinzug; the type's rule and plan (`floorHeatingStages`) choose the stage and size every
 *   part. Voll: bars, zone buttons and the detail bar; Einfach: one row per zone (`ZoneRow`); Mini:
 *   the house types' count tile (`lib/heating/CountTileContent`) with „k von b“ and „Heizkreise
 *   geöffnet“ — the triangle for a Meldung is the size-stage module's.
 * - The selected zone is view state only — the first zone at the start and again when the selected
 *   one goes; selecting writes nothing. It highlights its circuits, the others are dimmed.
 * - The entry dialog (`lib/heating/EntryDialog`, ADR-0122 Nr. 10): the detail bar's open symbol and
 *   a tap on an Einfach row open the Raumthermostat-Inhalt of that zone by the content's dialog
 *   description, around it the Fußbodenheizung's own Inhaltsabstand. Its state lives here, above
 *   the size stages: it stays open while the stage changes, and the open symbol in the type's own
 *   Mini-Dialog opens it on top of that dialog.
 *
 * Nothing is written by reading, rendering, selecting or opening; ± writes the selected zone's
 * set-point, never a circuit.
 */
import WavesOutlined from '@mui/icons-material/WavesOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement, type ReactNode } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { thermostatDialog } from '../HeatingThermostatCollectionWidget/ThermostatContent';
import { useClock } from '../lib/heating/clock';
import { countTileContent } from '../lib/heating/CountTileContent';
import EntryDialog from '../lib/heating/EntryDialog';
import { messageChip, readHouseEntries, zoneMessages } from '../lib/heating/houseEntries';
import Kartenkopf, { type KartenkopfChip } from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import { NO_VALUE } from '../lib/heating/readingFormat';
import SizeStages, { themeMeasures } from '../lib/heating/SizeStages';
import { translate } from '../lib/translate';
import CircuitBar from './CircuitBar';
import { circuitListText, circuitSummary, circuitSummaryText, openChip, readCircuits } from './floorCircuits';
import {
    FLOOR_HEATING_FULL_SIZE,
    floorHeatingPlan,
    floorHeatingStage,
    type FloorHeatingShapeInput,
    type FloorHeatingSizes,
} from './floorHeatingStages';
import ZoneButton from './ZoneButton';
import ZoneDetail from './ZoneDetail';
import ZoneRow from './ZoneRow';
import type { HeatingFloorCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
const TYPE_NAME = 'heating_floor_collection_widget';

/**
 * The content of the Fußbodenheizung.
 *
 * @returns The content (empty before the first measurement) and the entry dialog.
 */
export default function FloorHeatingContent(): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
    } = useContext(CollectionContext) as HeatingFloorCollectionContextProps;
    const data = rxData as WidgetData;
    const theme = useTheme();

    // A Boost's remaining time counts on between two reports: every second while one shows.
    const [counting, setCounting] = useState(false);
    // The zone open in the entry dialog, and the control the focus returns to.
    const [dialogEntry, setDialogEntry] = useState<number | undefined>(undefined);
    const [opener, setOpener] = useState<HTMLElement | null>(null);
    const openEntry = (entry: number, element: HTMLElement): void => {
        setOpener(element);
        setDialogEntry(entry);
    };
    const now = useClock(counting);
    const zones = readHouseEntries(data, values, { now, lang });
    const anyCounting = zones.some(({ status }) => status.counting);
    if (anyCounting !== counting) {
        setCounting(anyCounting);
    }

    // The selection is view state: back to the first zone when the selected one goes.
    const [selected, setSelected] = useState(1);
    if (selected !== 1 && selected > zones.length) {
        setSelected(1);
    }
    const selectedZone = zones.find(({ entry }) => entry === selected) ?? zones[0];

    const circuits = readCircuits(data, values, zones.length);
    const summary = circuitSummary(circuits);
    const summaryLine = circuitSummaryText(summary);
    const messages = zoneMessages(zones.map(({ status }) => status));
    const open = openChip(summary);
    const message = messageChip(messages);
    const chips = [open, message].filter((chip): chip is KartenkopfChip => !!chip);
    // The tile: „k von b“ open — „–“ while no belegt circuit has reported.
    const tileMain = translate(
        'heating_k_von_n',
        summary.open === undefined ? NO_VALUE : String(summary.open),
        String(summary.assigned),
    );
    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const secondLine = [typeof subLine === 'string' ? subLine : '', summaryLine].filter(Boolean).join(' · ');
    const typeName = translate(TYPE_NAME);

    // What the rule and the plan read beyond the box: the parts the content shows and the measures
    // of the theme they draw in (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
    const shape: FloorHeatingShapeInput = {
        circuits: circuits.length,
        zones: zones.length,
        labelChars: translate('heating_kreis', String(circuits.length)).length,
        chips: chips.map(({ text }) => text.length),
        tileMain,
        measures: themeMeasures(theme),
    };

    const head = (sizes: FloorHeatingSizes, full: boolean): ReactNode => (
        <Box
            data-heating-region="head"
            sx={{ flex: 'none', minWidth: 0 }}
        >
            <Kartenkopf
                form="zeile"
                name={name ?? typeName}
                secondLine={full ? secondLine : undefined}
                chips={chips}
                sizes={sizes.head}
                symbol={full ? <WavesOutlined sx={{ fontSize: sizes.head.icon }} /> : undefined}
            />
        </Box>
    );

    const column = (gap: number, children: ReactNode): ReactNode => (
        <Box
            data-heating-stage-content=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
            }}
        >
            {children}
        </Box>
    );

    const voll = (sizes: FloorHeatingSizes): ReactNode => {
        const { design } = sizes;
        return column(
            design.gapUnits,
            <>
                {head(sizes, true)}
                <Box
                    data-heating-region="circuits"
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        display: 'flex',
                        justifyContent: 'center',
                        gap: design.barGapUnits,
                    }}
                >
                    {circuits.map(circuit => (
                        <CircuitBar
                            key={circuit.m}
                            circuit={circuit}
                            dimmed={circuit.zone === undefined || circuit.zone !== selectedZone?.entry}
                            lang={lang}
                            sizes={sizes}
                        />
                    ))}
                </Box>
                {zones.length ? (
                    <Box
                        data-heating-region="zones"
                        sx={{ flex: 'none', display: 'flex', flexWrap: 'wrap', gap: design.zoneGapUnits }}
                    >
                        {zones.map(zone => (
                            <ZoneButton
                                key={zone.entry}
                                zone={zone}
                                selected={zone.entry === selectedZone?.entry}
                                onSelect={() => setSelected(zone.entry)}
                                lang={lang}
                                sizes={sizes}
                            />
                        ))}
                    </Box>
                ) : null}
                {selectedZone ? (
                    <ZoneDetail
                        // A zone of its own: its set-point write binds to its entry.
                        key={selectedZone.entry}
                        zone={selectedZone}
                        circuits={circuitListText(
                            circuits.filter(({ zone }) => zone === selectedZone.entry).map(({ m }) => m),
                        )}
                        lang={lang}
                        sizes={sizes}
                        open={dialogEntry === selectedZone.entry}
                        onOpen={element => openEntry(selectedZone.entry, element)}
                    />
                ) : null}
            </>,
        );
    };

    const einfach = (sizes: FloorHeatingSizes): ReactNode =>
        column(
            sizes.design.gapUnits,
            <>
                {head(sizes, false)}
                {zones.length ? (
                    <Box
                        data-heating-region="rows"
                        sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}
                    >
                        {zones.map(zone => (
                            <ZoneRow
                                key={zone.entry}
                                zone={zone}
                                lang={lang}
                                sizes={sizes}
                                open={dialogEntry === zone.entry}
                                onOpen={element => openEntry(zone.entry, element)}
                            />
                        ))}
                    </Box>
                ) : null}
            </>,
        );

    return (
        <>
            <SizeStages
                rule={floorHeatingStage}
                data={shape}
                ansicht={data.ansicht}
                inset={data.inhaltsabstand}
                renderStage={(stage, box) => {
                    const { sizes } = floorHeatingPlan(stage, box, shape);
                    return stage === 'voll' ? voll(sizes) : einfach(sizes);
                }}
                renderTile={area =>
                    countTileContent(floorHeatingPlan('mini', area, shape).tile, tileMain, {
                        text: translate('heating_heizkreise_geoeffnet'),
                    })
                }
                name={name}
                typeName={typeName}
                status={{
                    tone: open?.tone === 'heizt' ? 'heizt' : 'neutral',
                    ...(messages.message ? { message: messages.message } : {}),
                    // The tile names a Meldung first, else what it counts.
                    ...((message ?? open) ? { label: (message ?? open)!.text } : {}),
                }}
                fullSize={FLOOR_HEATING_FULL_SIZE}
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
