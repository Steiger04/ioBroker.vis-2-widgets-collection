/**
 * The content of the Boost und Urlaub: its Kartenkopf, its hint line and its Boost and Urlaub surfaces
 * (stage-3 spec „Boost und Urlaub (Typ)“; ADR-0120, ADR-0121, ADR-0123 Nachtrag 2026-11-29).
 *
 * @module widgets/families/heating/HeatingBoostHolidayCollectionWidget/BoostHolidayContent
 * @remarks
 * One Heizzone, read once through the Heizzonen-Lesung (`widgets/families/heating/shared/zoneReading`) and its status rule
 * (`widgets/families/heating/shared/zoneStatus`), as the Raumthermostat reads it:
 * - **Kartenkopf** (`widgets/families/heating/shared/Kartenkopf`): the zone's Bezeichnung, else the translated type name,
 *   the Unterzeile, and the status rule's chip — Boost a neutral capsule (`heizt`), Urlaub as the rule
 *   draws it. A text such as „Alle Räume senken ab“ is one of the own zone's (ADR-0121).
 * - **Hinweiszeile** (`widgets/families/heating/shared/HintLine`) as in the Raumthermostat.
 * - **Boost surface** (`BoostSurface`, what it shows and writes in `boostSurfaceModel`): the ring counts the
 *   remaining time down, locally between two reports (`widgets/families/heating/shared/clock`); „Boost starten“ writes the
 *   ordered sequence duration → Boost (`widgets/families/heating/shared/useOrderedWrite`), „Boost beenden“ the family's
 *   Boost rule. The chosen pill is the card's own state, never stored, preselected by the reported
 *   duration.
 * - **Urlaub surface** (`HolidaySurface`, its draft and writes in `useHolidaySurface`, what it shows
 *   and writes in `holidaySurfaceModel`): switch, VON/BIS, pills and the temperature as a draft that
 *   writes nothing; switching on writes the ordered sequence Beginn → Ende → Urlaubstemperatur →
 *   trigger (→ set-point), the status line names a geplant or running Urlaub. Both surfaces share one
 *   ordered write: while one writes, the other's controls are locked.
 *
 * The size-stage module (`widgets/families/shared/SizeStages`) measures the box and keeps the Inhaltsabstand and
 * the Eckeneinzug; the type's plan (`boostHolidayStages`) chooses the stage and the arrangement and is
 * its only size source, counting what the parts draw (ADR-0122 Nachtrag 2026-11-29 K7):
 * - **Voll** the surfaces nebeneinander or gestapelt (Boost above, both across the width).
 * - **Einfach** (`BoostHolidayRows`): the Kartenkopf as a row and two rows — Boost with the ring's text
 *   and the surface's button (it starts with the chosen or preselected duration, else the device's),
 *   Urlaub with the status line and „Urlaub beenden“ as the switch's way off; without an active Urlaub
 *   „Urlaub planen“ opens the widget's one Mini-Dialog with Voll (dates do not fit a row; not inside
 *   the dialog, ADR-0122 Nr. 7).
 * - **Mini**: the count tile with the running Übersteuerung — Boost before Urlaub, as the status rule
 *   ranks them — or „Kein Boost, kein Urlaub“ with a geplant Urlaub in its footer; a tap opens the
 *   Mini-Dialog.
 *
 * The Mini-Dialog with its focus return is the size-stage module's (ADR-0122 Nachtrag 2026-11-30 K6):
 * it draws this content's stages again from the same state. Nothing is written by reading or
 * rendering.
 */
import RocketLaunchOutlined from '@mui/icons-material/RocketLaunchOutlined';
import { Box, useTheme } from '@mui/material';
import { useContext, useState, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { useClock } from '@/widgets/families/heating/shared/clock';
import { countTileContent } from '@/widgets/families/heating/shared/CountTileContent';
import HintLine from '@/widgets/families/heating/shared/HintLine';
import Kartenkopf from '@/widgets/families/heating/shared/Kartenkopf';
import { HEATING_TEMPERATURE_DEFAULTS } from '@/widgets/families/heating/shared/heatingValueFields';
import { headerKeys } from '@/widgets/families/heating/shared/meaningCatalog';
import HeatingSizeStages from '@/widgets/families/heating/shared/HeatingSizeStages';
import { themeMeasures, type StageDialog } from '@/widgets/families/shared/SizeStages';
import { useOrderedWrite } from '@/widgets/families/heating/shared/useOrderedWrite';
import { readZone } from '@/widgets/families/heating/shared/zoneReading';
import { zoneStatus } from '@/widgets/families/heating/shared/zoneStatus';
import optionalNumber from '@/core/util/optionalNumber';
import { translate } from '@/core/util/translate';
import BoostHolidayRows, { type BoostHolidayRow } from './BoostHolidayRows';
import {
    BOOST_HOLIDAY_START,
    boostHolidayPlan,
    boostHolidayStage,
    type BoostHolidayShapeInput,
    type BoostHolidayStagePlan,
} from './boostHolidayStages';
import BoostSurface, { ringText, type BoostRing } from './BoostSurface';
import HolidaySurface from './HolidaySurface';
import { useHolidaySurface } from './useHolidaySurface';
import { boostFullCircle, boostStartSteps, boostSurface } from './boostSurfaceModel';
import type { HeatingBoostHolidayCollectionContextProps } from '@/types';
import type { CountTileText } from '@/widgets/families/heating/shared/countTile';
import type { Pill } from '@/widgets/families/shared/PillRow';

import type { WidgetData } from '@iobroker/types-vis-2';

/** The translation key of the type name. */
export const BOOST_HOLIDAY_TYPE_NAME = 'heating_boost_holiday_collection_widget';

/**
 * The content of the Boost und Urlaub.
 *
 * @returns The content (empty before the first measurement).
 */
export default function BoostHolidayContent(): ReactElement {
    const {
        widget: { data: rxData },
        values,
        lang,
    } = useContext(CollectionContext) as HeatingBoostHolidayCollectionContextProps;
    const data = rxData as WidgetData;

    const header = headerKeys();
    const ownName = data[header.name];
    const name = typeof ownName === 'string' && ownName ? ownName : undefined;
    const subLine = data[header.subLine];
    const typeName = translate(BOOST_HOLIDAY_TYPE_NAME);
    const theme = useTheme();

    // The zone's data, read once (ADR-0121 Nachtrag 2026-11-27); its status counts the Boost on.
    const zone = readZone(data, values);
    const [counting, setCounting] = useState(false);
    const now = useClock(counting);
    const status = zoneStatus(zone, { now, lang });
    if (status.counting !== counting) {
        setCounting(status.counting);
    }

    // The Boost surface: what it shows and may write; the chosen pill and the largest remaining time
    // seen since the start are the card's own state.
    const boost = boostSurface(zone, status);
    const ordered = useOrderedWrite(zone);
    const { write, writing } = ordered;

    const holiday = useHolidaySurface(
        zone,
        status,
        now,
        lang,
        optionalNumber(data.absenk) ?? HEATING_TEMPERATURE_DEFAULTS.absenk,
        ordered,
    );
    const [chosen, setChosen] = useState<number | undefined>(undefined);
    const minutes = chosen ?? boost.preselected;
    const [peak, setPeak] = useState<number | undefined>(undefined);
    if (!boost.running && peak !== undefined) {
        setPeak(undefined);
    } else if (boost.running && boost.remaining !== undefined && boost.remaining > (peak ?? 0)) {
        setPeak(boost.remaining);
    }

    let ring: BoostRing;
    const full = boostFullCircle(boost, minutes, peak);
    if (boost.running) {
        ring =
            boost.remaining !== undefined && full !== undefined
                ? { kind: 'counting', remaining: boost.remaining, full }
                : { kind: 'running' };
    } else {
        const duration = minutes === undefined ? boost.reported : minutes * 60_000;
        ring = { kind: 'idle', ...(duration === undefined ? {} : { duration }) };
    }
    // The pills are chosen before a start; while Boost runs or a start is written they only show.
    const pillsLocked = boost.running || writing || !boost.canStart;
    const pills: Pill[] | undefined = boost.pills?.map(pill => ({
        key: String(pill.minutes),
        label: translate('heating_boost_minuten', String(pill.minutes)),
        active: pill.minutes === minutes,
        ...(pillsLocked ? {} : { onClick: () => setChosen(pill.minutes) }),
    }));
    let button: { key: 'start' | 'end'; label: string; onClick?: () => void } | undefined;
    if (boost.end) {
        const { end } = boost;
        button = {
            key: 'end',
            label: translate('heating_boost_stop'),
            ...(writing ? {} : { onClick: () => void write([end]) }),
        };
    } else if (boost.canStart) {
        button = {
            key: 'start',
            label: translate('heating_boost_start'),
            ...(writing ? {} : { onClick: () => void write(boostStartSteps(boost, minutes)) }),
        };
    }

    // Einfach's rows: the Boost row with the ring's text and the surface's button, the Urlaub row with
    // the status line and the way off — or, without an active Urlaub, „Urlaub planen“ opening the
    // widget's Mini-Dialog with Voll (dates do not fit a row).
    const runningText = translate('heating_status_boost');
    const boostRow: BoostHolidayRow = {
        label: translate('heating_neutral_boost'),
        value: ringText(ring, runningText),
        ...(button ? { button } : {}),
    };
    // „Urlaub planen“ only where the stage may open a dialog: never inside one (ADR-0122 Nr. 7).
    const { onToggle } = holiday;
    const holidayRow = (dialog: StageDialog | undefined): BoostHolidayRow => {
        let holidayButton: BoostHolidayRow['button'];
        if (holiday.active) {
            holidayButton = onToggle
                ? { key: 'off', label: translate('heating_urlaub_beenden'), onClick: () => onToggle(false) }
                : undefined;
        } else if (holiday.draft && dialog) {
            holidayButton = {
                key: 'plan',
                label: translate('heating_urlaub_planen'),
                ...(writing ? {} : { onClick: dialog.onOpen }),
            };
        }
        return {
            label: translate('heating_urlaub'),
            value: holiday.status ?? translate('heating_neutral_aus'),
            ...(holidayButton ? { button: holidayButton } : {}),
        };
    };

    // The tile: the running Übersteuerung — Boost before Urlaub, as the status rule ranks them —, else
    // that there is none, with a geplant Urlaub in its footer line.
    let tile: CountTileText;
    if (boost.running) {
        tile = {
            main: ringText(ring, runningText),
            line: { text: ring.kind === 'counting' ? translate('heating_neutral_boost') : '' },
        };
    } else if (status.holiday) {
        tile = { main: translate('heating_urlaub'), line: { text: holiday.status ?? '' } };
    } else {
        tile = { main: translate('heating_boost_urlaub_keine'), line: { text: holiday.status ?? '' } };
    }

    // What the plan counts, from what the parts draw (ADR-0122 Nachtrag 2026-11-29 K7).
    const secondLine = typeof subLine === 'string' && subLine ? subLine : undefined;
    const deviceDuration = !boost.pills?.length && boost.canStart;
    const shape: BoostHolidayShapeInput = {
        measures: themeMeasures(theme),
        shown: {
            secondLine: secondLine !== undefined,
            chips: status.chip ? [status.chip.text] : [],
            hint: status.hint ? (status.hint.message ? 'message' : 'line') : 'none',
            boost: { pills: Boolean(pills?.length), note: deviceDuration, button: button !== undefined },
            holiday: {
                status: holiday.status !== undefined,
                problem: holiday.problem !== undefined,
                draft: holiday.draft !== undefined,
                begin: holiday.draft?.begin !== undefined,
            },
            tile,
        },
    };

    const stageContent = ({ arrangement, sizes }: BoostHolidayStagePlan, dialog?: StageDialog): ReactElement => (
        <Box
            data-heating-stage-content=""
            data-heating-arrangement={arrangement}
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
                {arrangement === 'einfach' ? (
                    <Kartenkopf
                        form="zeile"
                        name={name ?? typeName}
                        chips={status.chip ? [status.chip] : []}
                        sizes={sizes.head}
                    />
                ) : (
                    <Kartenkopf
                        form="zeile"
                        name={name ?? typeName}
                        secondLine={secondLine}
                        chips={status.chip ? [status.chip] : []}
                        sizes={sizes.head}
                        symbol={<RocketLaunchOutlined sx={{ fontSize: sizes.head.icon }} />}
                    />
                )}
            </Box>
            {arrangement === 'einfach' ? (
                <BoostHolidayRows
                    boost={boostRow}
                    holiday={holidayRow(dialog)}
                    sizes={sizes.row}
                />
            ) : (
                <>
                    {status.hint ? (
                        <HintLine
                            hint={status.hint}
                            sizes={sizes.hint}
                        />
                    ) : null}
                    <Box
                        data-heating-region="surfaces"
                        sx={{
                            display: 'flex',
                            flexDirection: arrangement === 'gestapelt' ? 'column' : 'row',
                            gap: sizes.gapUnits,
                            flex: 1,
                            minHeight: 0,
                        }}
                    >
                        <BoostSurface
                            ring={ring}
                            {...(pills ? { pills } : {})}
                            deviceDuration={deviceDuration}
                            {...(button ? { button } : {})}
                            texts={{
                                title: translate('heating_neutral_boost'),
                                running: runningText,
                                note: translate('heating_boost_dauer_geraet'),
                                pills: translate('heating_boost_dauer'),
                            }}
                            sizes={sizes.boost}
                            pillSizes={sizes.pills}
                            stretch={arrangement === 'gestapelt'}
                        />
                        <HolidaySurface
                            {...holiday}
                            ampm={lang === 'en'}
                            lang={lang}
                            texts={{
                                title: translate('heating_urlaub'),
                                begin: translate('heating_urlaub_von'),
                                end: translate('heating_urlaub_bis'),
                                pills: translate('heating_urlaub_ende'),
                                temperature: translate('heating_urlaub_temperatur'),
                            }}
                            sizes={sizes.holiday}
                            pillSizes={sizes.pills}
                        />
                    </Box>
                </>
            )}
        </Box>
    );

    return (
        <HeatingSizeStages
            rule={boostHolidayStage}
            data={shape}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            renderStage={(stage, box, dialog) => stageContent(boostHolidayPlan(stage, box, shape), dialog)}
            renderTile={area => countTileContent(boostHolidayPlan('mini', area, shape).tile)}
            name={name}
            typeName={typeName}
            status={status.tile}
            dialogSize={BOOST_HOLIDAY_START.dialogSize}
        />
    );
}
