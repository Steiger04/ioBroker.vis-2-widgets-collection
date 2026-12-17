/**
 * A row of the widget „Noch offen“: what is open and since when, and the button that turns it off or locks it.
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/OpenItemRow
 * @remarks
 * Smoke takes the whole row in the colour of a Störung and has no button. Lamps and the front door are operated by the
 * family (`widgets/families/house/shared/HouseOperation`); a row never turns anything on and never unlocks. Where the
 * button goes away with the focus on it, the list gets the focus, not the button of another row.
 */
import LockOpenOutlined from '@mui/icons-material/LockOpenOutlined';
import { Box, ButtonBase } from '@mui/material';
import { useLayoutEffect, useRef, type ReactElement, type ReactNode } from 'react';

import { translate } from '@/core/util/translate';
import ActionButton from '@/widgets/families/house/shared/ActionButton';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import { deedText } from '@/widgets/families/house/shared/operationTexts';
import { KIND_LOOKS } from '@/widgets/families/house/shared/setup/deviceKinds';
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
    if (because === 'unreadable') {
        return 'hinweis';
    }
    return because === 'open' && kind === 'window' ? 'kühl' : 'neutral';
};

/**
 * Holds the button of a row; when it goes away with the focus, the list gets the focus.
 *
 * @param props - Component props.
 * @param props.children - The button.
 * @returns The button.
 */
function KeepsFocus({ children }: { children: ReactNode }): ReactElement {
    const ref = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
        const place = ref.current;
        const list = place?.closest<HTMLElement>('[data-house-list]');
        return () => {
            if (place?.contains(document.activeElement)) {
                list?.focus({ preventScroll: true });
            }
        };
    }, []);
    return (
        <Box
            component="span"
            ref={ref}
            sx={{ display: 'flex', flex: 'none', maxWidth: '50%' }}
        >
            {children}
        </Box>
    );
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
    const { device, running } = useHouseOperation();
    const action = row.because === 'open' || row.because === 'unreadable' ? device(row.id) : undefined;
    if (!action || (action.does !== 'off' && action.does !== 'lock') || action.held === 'smoke') {
        return null;
    }
    const label = action.does === 'off' ? translate('house_knopf_aus') : deedText(action.does);
    // While the devices are told one after the other nothing else is taken; the buttons do not blink for that moment.
    const waits = action.held && !(action.held === 'busy' && running);
    return (
        <KeepsFocus>
            <ActionButton
                data-house-row-action={action.does}
                label={label}
                says={`${label}: ${row.title}`}
                onPress={waits ? undefined : action.run}
                sizes={{
                    height: parts.action,
                    radius: parts.actionRadius,
                    padUnits: parts.actionPadUnits,
                    font: parts.actionText,
                }}
                sx={{ minWidth: parts.action }}
            />
        </KeepsFocus>
    );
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
    const Icon = kind === 'lock' && because !== 'settled' ? LockOpenOutlined : KIND_LOOKS[kind].Icon;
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
