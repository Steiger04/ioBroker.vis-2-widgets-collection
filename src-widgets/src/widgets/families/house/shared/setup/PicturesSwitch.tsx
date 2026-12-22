/**
 * „Bilder in 3D“ in the card „Gebäude“ of „Haus einrichten“ (ADR-0148): on or off for all house widgets, and why
 * this device renders none.
 *
 * @module widgets/families/house/shared/setup/PicturesSwitch
 * @remarks
 * The reason is about this device alone, so it changes nothing of the switch, which is for all of them. That it has no
 * graphics is said without a picture in the preview too: there is none before the house has devices.
 */
import { Box, Button } from '@mui/material';
import type { ReactElement } from 'react';

import { InfoBox, SwitchList, SwitchRow } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import type { DeviceList } from '../deviceList';
import KeepsFocus from '../KeepsFocus';
import type { Refusal } from '../rendering/studio/pictureOrder';
import { useStudioRefusal } from '../rendering/studio/StudioContext';
import { withRenderedPictures } from './houseDraft';
import type { EditHouse } from './useHouseSetup';

/** What is said of each reason (literal keys, complete by type). */
const REASONS: Readonly<Record<Refusal, string>> = {
    noWebGl: 'house_setup_pictures_no_webgl',
    noGpu: 'house_setup_pictures_no_gpu',
    tooSlow: 'house_setup_pictures_too_slow',
    contextLost: 'house_setup_pictures_lost',
    notLoaded: 'house_setup_pictures_not_loaded',
    failed: 'house_setup_pictures_failed',
};

/** Props of {@link PicturesSwitch}. */
export interface PicturesSwitchProps {
    readonly list: DeviceList;
    readonly edit: EditHouse;
}

/**
 * The switch with what is to know of it.
 *
 * @param props - Component props, see {@link PicturesSwitchProps}.
 * @param props.list - The working copy.
 * @param props.edit - Changes it.
 * @returns The switch.
 */
export default function PicturesSwitch({ list, edit }: PicturesSwitchProps): ReactElement {
    const isOn = list.renderedPictures !== false;
    const { refusal, tryAgain } = useStudioRefusal(isOn);
    return (
        <Box
            data-house-pictures=""
            tabIndex={-1}
            sx={{ outline: 'none' }}
        >
            <SwitchList>
                <SwitchRow
                    label={translate('house_setup_pictures')}
                    checked={isOn}
                    onChange={on => edit(house => withRenderedPictures(house, on))}
                />
            </SwitchList>
            <InfoBox text={translate('house_setup_pictures_note')} />
            {/* It comes a moment after the window: it is read out then. */}
            <Box role="status">
                {isOn && refusal ? (
                    <InfoBox tone="warning">
                        {translate(REASONS[refusal])}
                        {/* A browser without WebGL 2 is still the same one. */}
                        {refusal === 'noWebGl' ? null : (
                            <KeepsFocus
                                home="[data-house-pictures]"
                                sx={{ mt: 0.5 }}
                            >
                                <Button
                                    size="small"
                                    onClick={tryAgain}
                                    sx={{ textTransform: 'none', ml: -0.5 }}
                                >
                                    {translate('house_setup_pictures_retry')}
                                </Button>
                            </KeepsFocus>
                        )}
                    </InfoBox>
                ) : null}
            </Box>
        </Box>
    );
}
