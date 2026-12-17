/**
 * The card „Garten“ of „Haus einrichten“: the Winterpause.
 *
 * @module widgets/families/house/shared/setup/GardenCard
 * @remarks
 * Only the user turns it on and off: neither the date nor the frost says whether the water in the pipes is turned off.
 * It keeps the widgets from watering, and nothing else; what a schedule of the device does is not theirs to stop.
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { InfoBox, SwitchList, SwitchRow } from '@/core/ui/controls';
import SectionCard from '@/core/ui/SectionCard';
import { translate } from '@/core/util/translate';
import type { DeviceList } from '../deviceList';
import { withWinterBreak } from './houseDraft';
import type { EditHouse } from './useHouseSetup';

/** Props of {@link GardenCard}. */
export interface GardenCardProps {
    readonly list: DeviceList;
    readonly edit: EditHouse;
}

/**
 * The card „Garten“.
 *
 * @param props - Component props, see {@link GardenCardProps}.
 * @param props.list - The working copy.
 * @param props.edit - Changes it.
 * @returns The card; none where there is nothing to water and no Winterpause to end.
 */
export default function GardenCard({ list, edit }: GardenCardProps): ReactElement | null {
    const { winterBreak = false, devices } = list;
    if (!winterBreak && !devices.some(({ kind }) => kind === 'bed')) {
        return null;
    }
    const label = translate('house_winterpause');
    return (
        <SectionCard
            title={translate('house_setup_garden')}
            summary={winterBreak ? label : undefined}
        >
            <Box>
                <SwitchList>
                    <SwitchRow
                        label={label}
                        checked={winterBreak}
                        onChange={rests => edit(house => withWinterBreak(house, rests))}
                    />
                </SwitchList>
                <InfoBox text={translate('house_setup_winter_note')} />
            </Box>
        </SectionCard>
    );
}
