/**
 * The card „Gebäude“ of „Haus einrichten“: the Bauform, whether its pictures are rendered, the emergency number and
 * whether a widget may unlock.
 *
 * @module widgets/families/house/shared/setup/BuildingCard
 */
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import { InfoBox, SwitchList, SwitchRow } from '@/core/ui/controls';
import SectionCard from '@/core/ui/SectionCard';
import { translate } from '@/core/util/translate';
import { BUILDINGS, STANDARD_EMERGENCY_NUMBER, type Building, type DeviceList } from '../deviceList';
import PicturesSwitch from './PicturesSwitch';
import SetupField from './SetupField';
import type { EditHouse } from './useHouseSetup';

/** The key of each Bauform's name (literal keys, complete by type). */
const BUILDING_LABELS: Readonly<Record<Building, string>> = {
    house: 'house_setup_form_house',
    bungalow: 'house_setup_form_bungalow',
    flat: 'house_setup_form_flat',
};

/** Props of {@link BuildingCard}. */
export interface BuildingCardProps {
    readonly list: DeviceList;
    readonly edit: EditHouse;
}

/**
 * The card „Gebäude“.
 *
 * @param props - Component props, see {@link BuildingCardProps}.
 * @param props.list - The working copy.
 * @param props.edit - Changes it.
 * @returns The card.
 */
export default function BuildingCard({ list, edit }: BuildingCardProps): ReactElement {
    return (
        <SectionCard
            title={translate('house_setup_building')}
            summary={translate(BUILDING_LABELS[list.building])}
        >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <SetupField
                    label={translate('house_setup_form')}
                    value={list.building}
                    options={BUILDINGS.map(building => [building, translate(BUILDING_LABELS[building])])}
                    onChange={value => edit(house => ({ ...house, building: value as Building }))}
                />
                <PicturesSwitch
                    list={list}
                    edit={edit}
                />
                <SetupField
                    label={translate('house_setup_emergency_number')}
                    value={list.emergencyNumber}
                    standard={STANDARD_EMERGENCY_NUMBER}
                    onChange={emergencyNumber => edit(house => ({ ...house, emergencyNumber }), 'emergencyNumber')}
                />
                <Box>
                    <SwitchList>
                        <SwitchRow
                            label={translate('house_setup_unlock')}
                            checked={list.unlockAllowed}
                            onChange={unlockAllowed => edit(house => ({ ...house, unlockAllowed }))}
                        />
                    </SwitchList>
                    <InfoBox text={translate('house_setup_unlock_note')} />
                </Box>
            </Box>
        </SectionCard>
    );
}
