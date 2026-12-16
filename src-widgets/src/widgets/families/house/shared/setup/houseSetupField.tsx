/**
 * The field every house widget opens „Haus einrichten“ from (ADR-0147): the button, what is monitored, and the
 * word that all of them share one device list.
 *
 * @module widgets/families/house/shared/setup/houseSetupField
 * @remarks
 * The field belongs to the widget's module and so reaches the runtime view; the window does not: it is loaded when
 * the button is pressed. A window that cannot be loaded says so and can be tried again.
 *
 * The field stores nothing: no data key carries a colon. vis-2 opens a group only while one of its fields has a
 * value, so it stands in a group that has one of its own.
 */
import { Box, Button, ThemeProvider, Typography } from '@mui/material';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    VisTheme,
} from '@iobroker/types-vis-2';
import { useEffect, useState, type ComponentType, type ReactElement } from 'react';

import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { followDeviceList, type StoredDeviceList } from '../houseWatch';
import { monitoredText } from './deviceKinds';
import { EMPTY_HOUSE } from './houseDraft';
import type { HouseSetupWindowProps } from './HouseSetupWindow';

/** What the line below the button says of the stored list; nothing while it is not read. */
function storedText(stored: StoredDeviceList | undefined): string {
    switch (stored?.kind) {
        case undefined:
            return '';
        case 'list':
            return monitoredText(stored.list);
        case 'missing':
            return monitoredText(EMPTY_HOUSE);
        default:
            return translate('house_liste_nicht_lesbar');
    }
}

/** The button with its window. */
function HouseSetupButton({ context }: RxWidgetInfoCustomComponentProperties): ReactElement {
    const { socket } = context;
    const theme: VisTheme = context.theme;
    const [stored, setStored] = useState<StoredDeviceList>();
    const [SetupWindow, setSetupWindow] = useState<ComponentType<HouseSetupWindowProps>>();
    const [load, setLoad] = useState<'idle' | 'loading' | 'failed'>('idle');
    const [open, setOpen] = useState(false);

    useEffect(() => followDeviceList(socket, setStored), [socket]);

    const openWindow = async (): Promise<void> => {
        if (!SetupWindow) {
            setLoad('loading');
            try {
                const { default: loaded } = await import('./HouseSetupWindow');
                // A component is a function: as a value it goes in by an updater.
                setSetupWindow(() => loaded);
            } catch {
                setLoad('failed');
                return;
            }
            setLoad('idle');
        }
        setOpen(true);
    };

    return (
        <ThemeProvider theme={theme}>
            <Box sx={{ width: '100%', py: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                    variant="contained"
                    fullWidth
                    loading={load === 'loading'}
                    onClick={() => void openWindow()}
                    aria-haspopup="dialog"
                    sx={{ textTransform: 'none' }}
                >
                    {translate('house_setup')}
                </Button>
                <Typography
                    variant="caption"
                    color="textSecondary"
                    data-house-monitored=""
                >
                    {storedText(stored)}
                </Typography>
                {load === 'failed' && (
                    <InfoBox
                        tone="warning"
                        text={translate('house_setup_not_loaded')}
                    />
                )}
                <InfoBox text={translate('house_setup_one_list')} />
            </Box>
            {SetupWindow && open && (
                <SetupWindow
                    connection={socket}
                    theme={theme}
                    onClose={() => setOpen(false)}
                />
            )}
        </ThemeProvider>
    );
}

/**
 * The field of „Haus einrichten“ for the attributes of a house widget.
 *
 * @returns The field.
 */
export const houseSetupField = (): RxWidgetInfoAttributesField => ({
    name: 'haus:einrichten',
    type: 'custom',
    label: '',
    noBinding: true,
    // vis-2 calls this as a function: the state lives in a component of its own.
    component: (_field, _data, _onDataChange, props) => <HouseSetupButton {...props} />,
});
