/**
 * What a device in „Haus einrichten“ reports right now, read with the Wertezuordnung as it stands: the check that it
 * fits the real thing.
 *
 * @module widgets/families/house/shared/setup/ReportedNow
 * @remarks
 * Read exactly as the widgets read it (`HouseOfList`), so what stands here is what they will say. A lock is more than
 * a wrong picture: with its values swapped „Abschließen“ would unlock it, and nothing at runtime can tell. So the
 * window asks to check it at the door, and warns where the Wertezuordnung is not the one the data point names.
 */
import { Box, Typography } from '@mui/material';
import type { Connection } from '@iobroker/gui-components';
import { useMemo, type ReactElement } from 'react';

import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { hostLanguage } from '@/widgets/families/shared/objectName';
import { HouseOfList, useHouse } from '../House';
import type { HouseDevice } from '../deviceList';
import { isOtherwiseMapped } from '../deviceRecognition';
import { EMPTY_HOUSE } from './houseDraft';
import { STATE_LABELS } from '../stateLabels';

/** What the one device of the house around it reports, in words; nothing before it has answered. */
function ReportedText(): ReactElement | null {
    const house = useHouse();
    if (house.kind !== 'list' || house.situation.loading) {
        return null;
    }
    const {
        current,
        devices: [{ state, unit, report }],
    } = house.situation;
    const text = !current
        ? translate('house_setup_reports_nothing')
        : typeof state === 'number'
          ? translate('house_setup_reports', [state.toLocaleString(hostLanguage()), unit].filter(Boolean).join(' '))
          : state !== undefined
            ? translate('house_setup_reports', translate(STATE_LABELS[state]))
            : report
              ? translate('house_setup_reports_unassigned', String(report.val))
              : translate('house_setup_reports_nothing');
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
    readonly device: HouseDevice;
    /** The `common` of its data point. */
    readonly common: ioBroker.StateCommon;
}

/**
 * The line, and for a lock what to do with it.
 *
 * @param props - Component props, see {@link ReportedNowProps}.
 * @param props.connection - The host's connection.
 * @param props.device - The device.
 * @param props.common - The `common` of its data point.
 * @returns The line.
 */
export default function ReportedNow({ connection, device, common }: ReportedNowProps): ReactElement {
    const house = useMemo(
        () => ({ kind: 'list' as const, list: { ...EMPTY_HOUSE, devices: [device] }, newer: false, dropped: 0 }),
        [device],
    );
    const differs = device.kind === 'lock' && isOtherwiseMapped(device.kind, device.mapping, common);
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <HouseOfList
                connection={connection}
                list={house}
            >
                <ReportedText />
            </HouseOfList>
            {device.kind === 'lock' && device.mapping && (
                <InfoBox
                    tone={differs ? 'warning' : undefined}
                    text={translate(differs ? 'house_setup_lock_differs' : 'house_setup_lock_check')}
                />
            )}
        </Box>
    );
}
