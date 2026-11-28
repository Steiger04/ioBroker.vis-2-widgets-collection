/**
 * The content of the Fußbodenheizung: its Kartenkopf, the circuit bars, the zone buttons and the
 * detail bar of the selected zone (spec „Fußbodenheizung (Typ)“; ADR-0121 Nachtrag 2026-11-28,
 * ADR-0123 Nachtrag 2026-11-28).
 *
 * @module HeatingFloorCollectionWidget/FloorHeatingContent
 * @remarks
 * - Zones n = 1 … `eintragAnzahl`, read by the house types' shared reading
 *   (`lib/heating/houseEntries`); circuits in circuit order (`floorCircuits`).
 * - The Kartenkopf (`lib/heating/Kartenkopf`): the widget's Bezeichnung, else the translated type
 *   name; as second line the Unterzeile and „n Heizkreise · b belegt“; the chip „k von b Kreisen
 *   geöffnet“ and the Meldungs-Chip (`lib/heating/houseEntries`); the fixed type symbol.
 * - The selected zone is view state only — the first zone at the start and again when the selected
 *   one goes; selecting writes nothing. It highlights its circuits, the others are dimmed.
 *
 * The size-stage module (`lib/heating/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's rule holds Voll for every box for now, and the fixed layout stands in
 * every stage it draws. Nothing is written by reading, rendering or selecting; ± of the detail bar
 * writes the selected zone's set-point, never a circuit.
 */
import WavesOutlined from '@mui/icons-material/WavesOutlined';
import { Box } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '../components/CollectionProvider';
import { useClock } from '../lib/heating/clock';
import { messageChip, readHouseEntries, zoneMessages } from '../lib/heating/houseEntries';
import Kartenkopf, { type KartenkopfChip } from '../lib/heating/Kartenkopf';
import { headerKeys } from '../lib/heating/meaningCatalog';
import SizeStages from '../lib/heating/SizeStages';
import type { SizeStage } from '../lib/heating/stageRule';
import { translate } from '../lib/translate';
import CircuitBar from './CircuitBar';
import { circuitListText, circuitSummary, circuitSummaryText, openChip, readCircuits } from './floorCircuits';
import { FLOOR_HEATING_FULL_SIZE, floorHeatingSizes } from './floorHeatingSizes';
import ZoneButton from './ZoneButton';
import ZoneDetail from './ZoneDetail';
import type { HeatingFloorCollectionContextProps } from '../types';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
const TYPE_NAME = 'heating_floor_collection_widget';

/**
 * The type's size rule: Voll for every box until its plan chooses the arrangements.
 *
 * @returns Voll.
 */
const floorHeatingStage = (): SizeStage => 'voll';

/**
 * The content of the Fußbodenheizung.
 *
 * @returns The content (empty before the first measurement).
 */
export default function FloorHeatingContent(): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
    } = useContext(CollectionContext) as HeatingFloorCollectionContextProps;
    const data = rxData as WidgetData;

    // A Boost's remaining time counts on between two reports: every second while one shows.
    const [counting, setCounting] = useState(false);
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
    const chips = [openChip(summary), messageChip(messages)].filter((chip): chip is KartenkopfChip => !!chip);
    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const secondLine = [typeof subLine === 'string' ? subLine : '', summaryLine].filter(Boolean).join(' · ');
    const typeName = translate(TYPE_NAME);
    const sizes = floorHeatingSizes();
    const { design } = sizes;

    const layout = (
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
                    chips={chips}
                    sizes={sizes.head}
                    symbol={<WavesOutlined sx={{ fontSize: sizes.head.icon }} />}
                />
            </Box>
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
                    sx={{ display: 'flex', flexWrap: 'wrap', gap: design.zoneGapUnits }}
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
                />
            ) : null}
        </Box>
    );

    return (
        <SizeStages
            rule={floorHeatingStage}
            data={null}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={() => layout}
            // The rule gives no Mini yet: the tile states the Zusammenfassung only.
            renderTile={() => ({ main: summaryLine })}
            name={name}
            typeName={typeName}
            status={{
                tone: 'neutral',
                ...(messages.message ? { message: messages.message } : {}),
                ...(chips[0] ? { label: chips[0].text } : {}),
            }}
            fullSize={FLOOR_HEATING_FULL_SIZE}
        />
    );
}
