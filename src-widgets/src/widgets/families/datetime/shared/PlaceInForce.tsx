/**
 * The Standort that holds, in the attribute panel: as the widget reports it, with where it comes from.
 *
 * @module widgets/families/datetime/shared/PlaceInForce
 */
import { ThemeProvider, Typography } from '@mui/material';
import type { RxWidgetInfoCustomComponentProperties } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import { useToldBy } from './panelReport';

/** Props of {@link PlaceInForce}: what vis-2 hands a custom field. */
interface PlaceInForceProps {
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** The label key of each source. */
const SOURCES = {
    widget: 'datetime_standort_von_widget',
    system: 'datetime_standort_von_system',
} as const;

/** Four decimals are about ten metres. */
const written = (degrees: number): string => String(Number(degrees.toFixed(4)));

/**
 * Renders the field.
 *
 * @param fieldProps - See {@link PlaceInForceProps}.
 * @param fieldProps.props - The vis-2 editor context.
 * @returns The field under the theme of the editor; nothing while the widget says nothing.
 */
export default function PlaceInForce({ props }: PlaceInForceProps): ReactElement | null {
    const place = useToldBy(props, 'place');
    // Still awaited, as while one types.
    if (!place || (place.source !== 'none' && place.point === undefined)) {
        return null;
    }
    const { source, point } = place;

    return (
        <ThemeProvider theme={props.context.theme}>
            <div>
                <Typography variant="body2">
                    {point
                        ? `${written(point.latitude)}, ${written(point.longitude)}`
                        : translate('datetime_standort_keiner')}
                </Typography>
                {point && source !== 'none' && (
                    <Typography
                        variant="caption"
                        color="textSecondary"
                    >
                        {translate(SOURCES[source])}
                    </Typography>
                )}
            </div>
        </ThemeProvider>
    );
}
