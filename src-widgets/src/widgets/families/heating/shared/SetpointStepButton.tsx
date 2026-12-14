/**
 * One ± key of a Heizzone's set-point (stage-1 spec „Bedienen → Sollwert“): the shared ± key
 * (`widgets/families/heating/shared/StepButton`) with the heating's accessible names and its test marker
 * `data-heating-step`.
 *
 * @module widgets/families/heating/shared/SetpointStepButton
 * @remarks
 * What a tap writes, and whether it may, is the ± pair's answer (`setpointSteps`); the key only draws
 * it. The heating keeps the key's rule: a tab stop, a click, MUI's `disabled` (no holding).
 */
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { StepButton, type StepButtonProps } from './StepButton';

/** Props of {@link SetpointStepButton}: the shared key's, without name and marker. */
export type SetpointStepButtonProps = Omit<StepButtonProps, 'label' | 'marker'>;

/**
 * One ± key of a set-point.
 *
 * @param props - The shared key's props without name and marker, see {@link SetpointStepButtonProps}.
 * @returns The key.
 */
export function SetpointStepButton(props: SetpointStepButtonProps): ReactElement {
    return (
        <StepButton
            {...props}
            label={translate(props.direction === 'up' ? 'heating_soll_erhoehen' : 'heating_soll_senken')}
            marker="data-heating-step"
        />
    );
}
