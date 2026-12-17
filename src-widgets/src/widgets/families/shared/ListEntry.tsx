/**
 * What stands in a row of a list of things to see to: a round symbol in the colours of its tone, the text and the line
 * below it.
 *
 * @module widgets/families/shared/ListEntry
 * @remarks
 * The text stays in the Werttext of where the row lies, the line in the Neutralstufe's label colour; both end with an
 * ellipsis where they do not fit. The row itself, what stands at its end and every size are the type's.
 */
import { Box } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import { useNeutralColors } from './neutralSurface';
import type { ToneColors } from './tones';

/** A text on one line, cut with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/** Props of {@link ListEntry}. */
export interface ListEntryProps {
    /** The symbol; without one the row has none. */
    readonly icon?: ReactElement;
    /** The colours of the symbol's round surface. */
    readonly colors: Pick<ToneColors, 'surface' | 'text'>;
    readonly text: ReactNode;
    readonly detail: ReactNode;
    /** The symbol's surface and the two fonts, in px. */
    readonly sizes: { readonly symbol: number; readonly text: number; readonly detail: number };
    /** The colour of the line below; left out, the label colour. */
    readonly detailColor?: string;
    /** Laid over symbol and texts: an Abblendung. */
    readonly sx?: Readonly<Record<string, unknown>>;
    /** The names the family's own tests and tools find the two texts by. */
    readonly textProps?: Readonly<Record<`data-${string}`, string>>;
    readonly detailProps?: Readonly<Record<`data-${string}`, string>>;
}

/**
 * The symbol and the texts of a row.
 *
 * @param props - Component props, see {@link ListEntryProps}.
 * @param props.icon - The symbol.
 * @param props.colors - The colours of its surface.
 * @param props.text - The text.
 * @param props.detail - The line below.
 * @param props.sizes - The sizes.
 * @param props.detailColor - The colour of the line.
 * @param props.sx - Laid over both.
 * @param props.textProps - Names the text.
 * @param props.detailProps - Names the line.
 * @returns Both, to stand in a flex row.
 */
export default function ListEntry({
    icon,
    colors,
    text,
    detail,
    sizes,
    detailColor,
    sx,
    textProps,
    detailProps,
}: ListEntryProps): ReactElement {
    const quiet = useNeutralColors();
    return (
        <>
            {icon ? (
                <Box
                    aria-hidden
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flex: 'none',
                        width: sizes.symbol,
                        height: sizes.symbol,
                        borderRadius: '50%',
                        bgcolor: colors.surface,
                        color: colors.text,
                        ...sx,
                    }}
                >
                    {icon}
                </Box>
            ) : null}
            <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, ...sx }}>
                <Box
                    component="span"
                    {...textProps}
                    sx={{ ...ONE_LINE, fontSize: sizes.text, fontWeight: 600 }}
                >
                    {text}
                </Box>
                <Box
                    component="span"
                    {...detailProps}
                    sx={{ ...ONE_LINE, fontSize: sizes.detail, color: detailColor ?? quiet.label }}
                >
                    {detail}
                </Box>
            </Box>
        </>
    );
}
