/**
 * The devices without a Meldung: the listed devices that have no row, which the Servicemeldungen show
 * in Voll — and so in their Mini-Dialog — while switched on (`geraeteOhneMeldung`): below the rows,
 * or alone in place of „Keine Meldungen“ while no row stands. A row of a foreign device or an
 * acknowledged Servicemeldung hides none of them (user, 2026-12-01).
 *
 * @module widgets/families/heating/HeatingServiceMessagesCollectionWidget/QuietDeviceList
 * @remarks
 * Drawn as the Gerätestatus draws a condition group (`DeviceStatusParts`): a heading in the
 * Neutralstufe's label colour, then an Erhöhte Fläche (first level) of rows parted by the Haarlinie.
 * Each row names a listed device — its name, below it its Unterzeile where it has one — in the level's
 * quiet label colour, ending in a quiet open symbol: no tone, no symbol of a Meldung, nothing that asks
 * for attention. A row is a tap surface (`widgets/families/heating/shared/EntrySurface`, ADR-0122 Nr. 10): a tap, or Enter
 * and Space, opens the Gerätestatus of its entry as a Meldung's row does. Foreign devices have no entry
 * and are no part of it: the list shows listed devices only, in list order. Its sizes come from
 * the type's sizes; it reads nothing and writes nothing.
 */
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import { Box } from '@mui/material';
import type { ReactElement } from 'react';

import EntrySurface from '@/widgets/families/heating/shared/EntrySurface';
import { OnRaisedSurface, useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { translate } from '@/core/util/translate';
import { deviceLabel } from './serviceMessageRows';
import type { ServiceMessagesPartSizes } from './serviceMessagesStages';

/** A listed device without a Meldung. */
export interface QuietDevice {
    /** Its entry number. */
    readonly entry: number;
    /** Its name: Bezeichnung, else device object, else „Gerät n“. */
    readonly name: string;
    /** Its Unterzeile, if it has one. */
    readonly subLine?: string;
}

/** Props of {@link QuietDeviceList}. */
export interface QuietDeviceListProps {
    /** The devices, in list order. */
    devices: readonly QuietDevice[];
    /** The list's sizes. */
    sizes: ServiceMessagesPartSizes;
    /** Whether it follows rows of Meldungen: it then keeps a gap from them. */
    belowRows?: boolean;
    /** The entry whose dialog is open, if any. */
    openEntry?: number;
    /** Opens the entry dialog of a device. */
    onOpen: (entry: number, opener: HTMLElement) => void;
}

/** A text on one line, cut with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/**
 * One device on the Erhöhte Fläche.
 *
 * @param props - Component props.
 * @param props.device - The device.
 * @param props.first - The first row, without the Haarlinie above it.
 * @param props.sizes - The list's sizes.
 * @param props.open - Whether its entry dialog is open.
 * @param props.onOpen - Opens its entry dialog.
 * @returns The row.
 */
function QuietDeviceRow({
    device,
    first,
    sizes,
    open,
    onOpen,
}: {
    device: QuietDevice;
    first: boolean;
    sizes: ServiceMessagesPartSizes;
    open: boolean;
    onOpen: (opener: HTMLElement) => void;
}): ReactElement {
    const quiet = useNeutralColors();
    return (
        <EntrySurface
            data-heating-quiet-device=""
            data-entry={device.entry}
            name={deviceLabel(device.name, device.subLine)}
            open={open}
            onOpen={onOpen}
            sx={{
                display: 'flex',
                alignItems: 'center',
                gap: sizes.quietGapUnits,
                minHeight: sizes.quietRow,
                // The padding sits in the row, so its hover reaches the level's edges.
                px: sizes.quietPadXUnits,
                flex: 'none',
                // The Haarlinie between two devices, inset to the text as the padding.
                ...(first
                    ? {}
                    : {
                          '&::before': {
                              content: '""',
                              position: 'absolute',
                              top: 0,
                              left: theme => theme.spacing(sizes.quietPadXUnits),
                              right: theme => theme.spacing(sizes.quietPadXUnits),
                              borderTop: `1px solid ${quiet.hairline}`,
                          },
                      }),
            }}
        >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, flex: 1, minWidth: 0, py: 1 }}>
                <Box
                    component="span"
                    data-heating-quiet-name=""
                    sx={{
                        ...ONE_LINE,
                        fontSize: sizes.quietName,
                        fontWeight: 500,
                        lineHeight: 1.25,
                        color: quiet.label,
                    }}
                >
                    {device.name}
                </Box>
                {device.subLine ? (
                    <Box
                        component="span"
                        data-heating-quiet-detail=""
                        sx={{ ...ONE_LINE, fontSize: sizes.quietDetail, lineHeight: 1.25, color: quiet.label }}
                    >
                        {device.subLine}
                    </Box>
                ) : null}
            </Box>
            <ChevronRightRounded
                aria-hidden
                sx={{ flex: 'none', fontSize: sizes.quietOpen, color: quiet.line }}
            />
        </EntrySurface>
    );
}

/**
 * The devices without a Meldung under their heading.
 *
 * @param props - See {@link QuietDeviceListProps}.
 * @param props.devices - The devices, in list order.
 * @param props.sizes - The list's sizes.
 * @param props.belowRows - Whether it follows rows of Meldungen.
 * @param props.openEntry - The entry whose dialog is open.
 * @param props.onOpen - Opens the entry dialog of a device.
 * @returns The list.
 */
export default function QuietDeviceList({
    devices,
    sizes,
    belowRows = false,
    openEntry,
    onOpen,
}: QuietDeviceListProps): ReactElement {
    const quiet = useNeutralColors();
    return (
        <Box
            data-heating-quiet-devices=""
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: sizes.quietGapUnits,
                flex: 'none',
                mt: belowRows ? sizes.gapUnits : 0,
            }}
        >
            <Box
                component="span"
                data-heating-quiet-heading=""
                sx={{
                    ...ONE_LINE,
                    fontSize: sizes.quietHeading,
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: quiet.label,
                }}
            >
                {translate('heating_geraete_ohne_meldung')}
            </Box>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: `${sizes.quietRadius}px`,
                    // The rows' hover takes the level's corners.
                    overflow: 'hidden',
                    bgcolor: quiet.raised.first.surface,
                }}
            >
                <OnRaisedSurface level="first">
                    {devices.map((device, index) => (
                        <QuietDeviceRow
                            key={device.entry}
                            device={device}
                            first={index === 0}
                            sizes={sizes}
                            open={openEntry === device.entry}
                            onOpen={opener => onOpen(device.entry, opener)}
                        />
                    ))}
                </OnRaisedSurface>
            </Box>
        </Box>
    );
}
