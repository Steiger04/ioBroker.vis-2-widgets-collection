/**
 * What a device in „Haus einrichten“ reports right now, read with the Wertezuordnung as it stands: the check that it
 * fits the real thing.
 *
 * @module widgets/families/house/shared/setup/ReportedNow
 * @remarks
 * Read exactly as the widgets read it (`HouseOfList`), so what stands here is what they will say.
 */
import { Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import { useMemo, type ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { useNow } from '@/widgets/families/shared/now';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import type { BarrelSituation } from '../barrelSituation';
import { barrelText } from '../barrelTexts';
import { HouseOfList, useHouse } from '../House';
import type { ListedDevice } from '../deviceList';
import type { MowerDevice } from '../gardenDevices';
import { GARDEN_IDLE } from '../gardenOperator';
import type { BedSituation, Soil } from '../gardenSituation';
import { soilNumber, soilState } from '../gardenTexts';
import type { DeviceSituation } from '../houseSituation';
import { mowerState, type MowerSituation } from '../mowerSituation';
import { batteryNumber, mowerStateText } from '../mowerTexts';
import { EMPTY_HOUSE } from './houseDraft';
import { STATE_LABELS } from '../stateLabels';
import { waterStatus } from '../waterStatus';
import { waterSaid } from '../waterTexts';

/** What a value nobody has assigned says, or that there is none. */
const unassignedText = (value: ioBroker.StateValue | undefined): string =>
    value === undefined || value === null
        ? translate('house_setup_reports_nothing')
        : translate('house_setup_reports_unassigned', String(value));

/** What a device of the house reports. */
function deviceText({ state, unit, report }: DeviceSituation, lang: string): string {
    return typeof state === 'number'
        ? translate('house_setup_reports', [state.toLocaleString(lang), unit].filter(Boolean).join(' '))
        : state !== undefined
          ? translate('house_setup_reports', translate(STATE_LABELS[state]))
          : unassignedText(report?.val);
}

/** What the moisture of a Beet reports, and what the widgets take from it. */
function soilText(soil: Soil, lang: string): string {
    const said = [soilNumber(soil, lang), soilState(soil)].filter(Boolean).join(', ');
    return said
        ? translate('house_setup_reports', said)
        : unassignedText(soil.kind === 'unreadable' ? soil.value : undefined);
}

/** No Beet that should have closed by now: the window only says what is reported. */
const NONE: ReadonlySet<string> = new Set();

/** What the valve of a Beet reports, with how long the water still runs. */
function waterSays(bed: BedSituation, now: number, lang: string): string {
    const { water } = bed;
    const said =
        water.kind === 'unreadable' ? undefined : waterSaid(waterStatus(bed, GARDEN_IDLE, NONE), { now, lang });
    return said === undefined
        ? unassignedText(water.kind === 'unreadable' ? water.value : undefined)
        : translate('house_setup_reports', said);
}

/** What the one data point of a mower that is asked for reports. */
function mowerSays(mower: MowerSituation, lang: string): string {
    const { activity, battery } = mower;
    const state = mowerState(mower);
    const said = battery ? batteryNumber(mower, lang) : state && mowerStateText(state);
    return said === undefined
        ? unassignedText(activity.kind === 'unreadable' ? activity.value : undefined)
        : translate('house_setup_reports', said);
}

/** What the level of a Regentonne reports, as the widgets take it. */
function levelSays(barrel: BarrelSituation, lang: string): string {
    const { level } = barrel;
    if (level.kind === 'percent') {
        return translate('house_setup_reports', barrelText(barrel, lang));
    }
    const value = level.kind === 'unreadable' ? level.value : undefined;
    return value === undefined || value === null
        ? translate('house_setup_reports_nothing')
        : translate('house_setup_reports_no_level', String(value));
}

/** What the one device of the house around it reports, in words; nothing before it has answered. */
function ReportedText({ part }: Pick<ReportedNowProps, 'part'>): ReactElement | null {
    const house = useHouse();
    const now = useNow('minute')?.at ?? NaN;
    if (house.kind !== 'list' || house.situation.loading || house.situation.garden.loading) {
        return null;
    }
    const {
        current,
        devices: [device],
        garden: {
            beds: [bed],
            mowers: [mower],
            barrels: [barrel],
        },
    } = house.situation;
    const lang = hostLanguage();
    const text = !current
        ? translate('house_setup_reports_nothing')
        : device
          ? deviceText(device, lang)
          : mower
            ? mowerSays(mower, lang)
            : barrel
              ? levelSays(barrel, lang)
              : part === 'valve'
                ? waterSays(bed, now, lang)
                : soilText(bed.soil, lang);
    return (
        <Typography
            variant="body2"
            data-house-reports=""
            sx={{ fontWeight: 500 }}
        >
            {text}
        </Typography>
    );
}

/** Props of {@link ReportedNow}. */
export interface ReportedNowProps {
    /** The host's connection; it is only read over. */
    readonly connection: Connection;
    /** The device as it stands in the working copy; it has a data point. */
    readonly device: ListedDevice;
    /** Which data point of a garden device is asked for, where it has several. Of a Beet it is the moisture if left out. */
    readonly part?: 'state' | 'error' | 'battery' | 'valve';
}

/** A mower that says nothing but what is asked for. */
function onlyWith({ state, error, battery, ...rest }: MowerDevice, part: ReportedNowProps['part']): MowerDevice {
    return part === 'battery' ? { ...rest, battery } : { ...rest, state: part === 'error' ? error : state };
}

/**
 * The line.
 *
 * @param props - Component props, see {@link ReportedNowProps}.
 * @param props.connection - The host's connection.
 * @param props.device - The device.
 * @param props.part - Which data point of a garden device.
 * @returns The line.
 */
export default function ReportedNow({ connection, device, part }: ReportedNowProps): ReactElement {
    const house = useMemo(
        () => ({
            kind: 'list' as const,
            list: { ...EMPTY_HOUSE, devices: [device.kind === 'mower' ? onlyWith(device, part) : device] },
            newer: false,
            dropped: 0,
        }),
        [device, part],
    );
    return (
        <HouseOfList
            connection={connection}
            list={house}
        >
            <ReportedText part={part} />
        </HouseOfList>
    );
}
