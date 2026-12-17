/**
 * The field of the attribute panel that says which room of the house the widget shows.
 *
 * @module widgets/families/house/HouseRoomCollectionWidget/RoomField
 * @remarks
 * It offers the rooms of the device list by their names and stores the id, so a room can be renamed and put to another
 * place in „Haus einrichten“ without a widget losing it. It follows the list: a room that is added there can be chosen
 * at once. A stored room the list does not have stays until another one is chosen, and the field says so.
 */
import { MenuItem, TextField, ThemeProvider } from '@mui/material';
import type {
    RxWidgetInfoAttributesField,
    RxWidgetInfoCustomComponentProperties,
    WidgetData,
} from '@iobroker/types-vis-2';
import { useEffect, useState, type ReactElement } from 'react';

import { guardWidgetData } from '@/core/fields/fieldFactories';
import { readSelectedWidgetDatas } from '@/core/fields/selectedWidgets';
import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { followDeviceList, type StoredDeviceList } from '@/widgets/families/house/shared/houseWatch';

import type { ExtendedField } from '@/types/field-definitions/extended-field';

/** The stored key. */
const NAME = 'raum';

/** What is to say below the field. */
function noteOf(stored: StoredDeviceList, chosen: string): { text: string; tone: 'info' | 'warning' } | undefined {
    if (stored.kind === 'failed' || stored.kind === 'unreadable') {
        return { text: translate('house_liste_nicht_lesbar'), tone: 'warning' };
    }
    const rooms = stored.kind === 'list' ? stored.list.rooms : [];
    if (chosen && !rooms.some(({ id }) => id === chosen)) {
        return { text: translate('house_raumkarte_raum_weg_text'), tone: 'warning' };
    }
    return rooms.length ? undefined : { text: translate('house_raumkarte_keine_raeume'), tone: 'info' };
}

/** Props of {@link RoomField}. */
interface RoomFieldProps {
    readonly data: WidgetData;
    /** Writes a patch into every selected widget. */
    readonly onDataChange: (patch: WidgetData) => void;
    readonly props: RxWidgetInfoCustomComponentProperties;
}

/** The choice. */
function RoomField({ data, onDataChange, props }: RoomFieldProps): ReactElement {
    const { socket, theme } = props.context;
    const [stored, setStored] = useState<StoredDeviceList>();
    useEffect(() => followDeviceList(socket, setStored), [socket]);

    const all = readSelectedWidgetDatas(data, props).map(one => String(one[NAME] ?? ''));
    const differ = all.some(id => id !== all[0]);
    const chosen = differ ? '' : (all[0] ?? '');
    const rooms = stored?.kind === 'list' ? stored.list.rooms : [];
    const known = rooms.some(({ id }) => id === chosen);
    const note = stored && noteOf(stored, chosen);

    /** What stands in the field while no room of the list is chosen. */
    const without = (): string => {
        if (!stored) {
            return '';
        }
        return translate(
            differ ? 'frame_field_mixed' : chosen ? 'house_raumkarte_raum_weg' : 'house_raumkarte_kein_raum',
        );
    };

    return (
        <ThemeProvider theme={theme}>
            <TextField
                select
                fullWidth
                size="small"
                variant="standard"
                disabled={!rooms.length}
                value={known ? chosen : ''}
                onChange={({ target: { value } }) => onDataChange({ [NAME]: value })}
                slotProps={{
                    select: {
                        displayEmpty: true,
                        renderValue: id => rooms.find(one => one.id === id)?.name ?? without(),
                    },
                    htmlInput: { 'aria-label': translate('house_raumkarte_raum') },
                }}
            >
                {rooms.map(({ id, name }) => (
                    <MenuItem
                        key={id}
                        value={id}
                    >
                        {name}
                    </MenuItem>
                ))}
            </TextField>
            {note ? <InfoBox tone={note.tone}>{note.text}</InfoBox> : null}
        </ThemeProvider>
    );
}

/**
 * The field `raum`: the id of a room of the device list, empty (none) by default.
 *
 * @returns The custom field.
 */
export const roomField = (): RxWidgetInfoAttributesField | ExtendedField => ({
    name: NAME,
    type: 'custom',
    label: 'house_raumkarte_raum',
    storedValue: 'string',
    default: '',
    noBinding: true,
    component: guardWidgetData((_field: unknown, data, onDataChange, props) => (
        <RoomField
            data={data}
            onDataChange={onDataChange}
            props={props}
        />
    )),
});
