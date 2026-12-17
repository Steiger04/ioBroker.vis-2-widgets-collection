/**
 * A row of the widget „Noch offen“: what is open and since when, and the button that turns it off, locks it or stops it.
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/OpenItemRow
 * @remarks
 * Smoke takes the whole row in the colour of a Störung and has no button. Lamps and the front door are operated by the
 * family (`widgets/families/house/shared/HouseOperation`); a row never turns anything on, never waters and never unlocks. Where the
 * button goes away with the focus on it, the list gets the focus, not the button of another row.
 */
import LockOpenOutlined from '@mui/icons-material/LockOpenOutlined';
import WaterDropOutlined from '@mui/icons-material/WaterDropOutlined';
import { Box, ButtonBase } from '@mui/material';
import type { ReactElement } from 'react';

import { translate } from '@/core/util/translate';
import ActionButton from '@/widgets/families/house/shared/ActionButton';
import { useHouseOperation, type HouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import KeepsFocus from '@/widgets/families/house/shared/KeepsFocus';
import { deedText } from '@/widgets/families/house/shared/operationTexts';
import { KIND_LOOKS } from '@/widgets/families/house/shared/kindLooks';
import ListEntry from '@/widgets/families/shared/ListEntry';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import type { Tone } from '@/widgets/families/shared/tones';
import { useToneColors } from '@/widgets/families/shared/toneSurface';

import type { HouseOpenItemsPartSizes } from './openItemsPlan';
import type { OpenRow } from './openRows';

/** The tone of a row's symbol. */
const toneOf = ({ because, kind }: OpenRow): Tone => {
    if (because === 'smoke') {
        return 'störung';
    }
    if (because === 'unreadable' || because === 'unconfirmed' || (because === 'open' && kind === 'bed')) {
        return 'hinweis';
    }
    return because === 'open' && kind === 'window' ? 'kühl' : 'neutral';
};

/** What the button of a row says and does. */
interface RowDeed {
    readonly does: string;
    readonly label: string;
    /** What is read aloud; it begins with what the label says. */
    readonly says: string;
    /** Does it; none while something holds it. */
    readonly run?: () => void;
}

/** What the button of a row does; `undefined` where the row has none. */
function deedOf({ id, because, title, stops }: OpenRow, operation: HouseOperation): RowDeed | undefined {
    if (stops !== undefined) {
        const action = operation.garden('stop', [id]);
        return (
            action && {
                does: action.does,
                label: translate('house_knopf_stoppen'),
                says: stops,
                ...(action.held ? {} : { run: action.run }),
            }
        );
    }
    const action = because === 'open' || because === 'unreadable' ? operation.device(id) : undefined;
    if (!action || (action.does !== 'off' && action.does !== 'lock') || action.held === 'smoke') {
        return undefined;
    }
    const label = action.does === 'off' ? translate('house_knopf_aus') : deedText(action.does);
    // While the devices are told one after the other nothing else is taken; the buttons do not blink for that moment.
    const waits = action.held && !(action.held === 'busy' && operation.running);
    return { does: action.does, label, says: `${label}: ${title}`, ...(waits ? {} : { run: action.run }) };
}

/**
 * The button of a row.
 *
 * @param props - Component props.
 * @param props.row - The row.
 * @param props.parts - The sizes.
 * @returns The button; nothing where the row has none.
 */
function RowAction({ row, parts }: { row: OpenRow; parts: HouseOpenItemsPartSizes }): ReactElement | null {
    const deed = deedOf(row, useHouseOperation());
    return deed ? (
        <KeepsFocus
            home="[data-house-list]"
            sx={{ maxWidth: '50%' }}
        >
            <ActionButton
                data-house-row-action={deed.does}
                label={deed.label}
                says={deed.says}
                onPress={deed.run}
                sizes={{
                    height: parts.action,
                    radius: parts.actionRadius,
                    padUnits: parts.actionPadUnits,
                    font: parts.actionText,
                }}
                sx={{ minWidth: parts.action }}
            />
        </KeepsFocus>
    ) : null;
}

/** Props of {@link OpenItemRow}. */
export interface OpenItemRowProps {
    readonly row: OpenRow;
    readonly parts: HouseOpenItemsPartSizes;
    /** Whether it has its symbol. */
    readonly symbol: boolean;
}

/**
 * The row.
 *
 * @param props - Component props, see {@link OpenItemRowProps}.
 * @param props.row - What it says.
 * @param props.parts - The sizes.
 * @param props.symbol - Whether it has its symbol.
 * @returns The list item.
 */
export default function OpenItemRow({ row, parts, symbol }: OpenItemRowProps): ReactElement {
    const { chooseRoom } = useHouseOperation();
    const reducedMotion = useReducedMotion();
    const tone = useToneColors(toneOf(row));
    const { because, kind, title, detail, room } = row;
    const smoke = because === 'smoke';
    const Icon =
        kind === 'bed'
            ? WaterDropOutlined
            : kind === 'lock' && because !== 'settled'
              ? LockOpenOutlined
              : KIND_LOOKS[kind].Icon;
    const placeSx = {
        display: 'flex',
        alignItems: 'center',
        gap: parts.rowGapUnits,
        width: '100%',
        height: parts.row,
        boxSizing: 'border-box',
        textAlign: 'start',
        font: 'inherit',
        color: 'inherit',
        ...(smoke
            ? { px: parts.rowGapUnits, borderRadius: `${parts.rowRadius}px`, bgcolor: tone.surface, color: tone.text }
            : {}),
    } as const;
    const said = (
        <ListEntry
            icon={symbol ? <Icon sx={{ fontSize: parts.icon, color: 'inherit' }} /> : undefined}
            colors={smoke ? { surface: 'transparent', text: tone.text } : tone}
            text={title}
            detail={detail}
            sizes={parts}
            detailColor={smoke ? tone.text : undefined}
            sx={
                because === 'settled'
                    ? { opacity: 0.7, transition: reducedMotion ? 'none' : 'opacity 150ms' }
                    : undefined
            }
            textProps={{ 'data-house-row-title': '' }}
            detailProps={{ 'data-house-row-detail': '' }}
        />
    );
    return (
        <Box
            component="li"
            data-house-row={because}
            data-kind={kind}
            sx={{ flex: 'none' }}
        >
            {chooseRoom && room !== undefined ? (
                <ButtonBase
                    onClick={() => chooseRoom(room)}
                    disableRipple={reducedMotion}
                    sx={{
                        ...placeSx,
                        justifyContent: 'flex-start',
                        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                    }}
                >
                    {said}
                </ButtonBase>
            ) : (
                <Box sx={placeSx}>
                    {said}
                    <RowAction
                        row={row}
                        parts={parts}
                    />
                </Box>
            )}
        </Box>
    );
}
