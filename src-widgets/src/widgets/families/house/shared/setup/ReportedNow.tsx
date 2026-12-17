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
import { hostLanguage } from '@/widgets/families/shared/objectName';
import { HouseOfList, useHouse } from '../House';
import type { ListedDevice } from '../deviceList';
import type { Soil } from '../gardenSituation';
import { soilNumber, soilState } from '../gardenTexts';
import type { DeviceSituation } from '../houseSituation';
import { EMPTY_HOUSE } from './houseDraft';
import { STATE_LABELS } from '../stateLabels';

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

/** What the one device of the house around it reports, in words; nothing before it has answered. */
function ReportedText(): ReactElement | null {
    const house = useHouse();
    if (house.kind !== 'list' || house.situation.loading || house.situation.garden.loading) {
        return null;
    }
    const {
        current,
        devices: [device],
        garden: {
            beds: [bed],
        },
    } = house.situation;
    const lang = hostLanguage();
    const text = !current
        ? translate('house_setup_reports_nothing')
        : device
          ? deviceText(device, lang)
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
    /** The device as it stands in the working copy, one of the house or a Beet; it has a data point. */
    readonly device: Exclude<ListedDevice, { kind: 'mower' | 'barrel' }>;
}

/**
 * The line.
 *
 * @param props - Component props, see {@link ReportedNowProps}.
 * @param props.connection - The host's connection.
 * @param props.device - The device.
 * @returns The line.
 */
export default function ReportedNow({ connection, device }: ReportedNowProps): ReactElement {
    const house = useMemo(
        () => ({ kind: 'list' as const, list: { ...EMPTY_HOUSE, devices: [device] }, newer: false, dropped: 0 }),
        [device],
    );
    return (
        <HouseOfList
            connection={connection}
            list={house}
        >
            <ReportedText />
        </HouseOfList>
    );
}
