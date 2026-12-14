/**
 * The Kartenkopf of the heating family (ADR-0123 Nr. 1, Nachtrag): the head inside the content,
 * shared by every heating type.
 *
 * @module widgets/families/heating/shared/Kartenkopf
 * @remarks
 * Interface: the name, an optional second line (sub-line or summary), zero or more chips as
 * {text, tone}, the form (`zeile` | `gestapelt`) and — in a type's full arrangement — its fixed
 * type symbol, and its sizes (`widgets/families/heating/shared/partSizes`: the type's plan scales them with the damped
 * Maßstab, ADR-0122 Nachtrag „Maßstab und Anordnungswahl“). The type chooses what it hands over per
 * size stage; the status logic stays with it.
 *
 * Hidden behind it: the arrangement (row: symbol, name over second line, chips at the end;
 * stacked: name, second line, chips below), the truncation (name and second line end with an
 * ellipsis, chips keep their width), the chip's appearance (a toned capsule, the triangle for a
 * Meldung; the neutral chip quiet text in the Neutralstufe without a surface — no dots, ADR-0124
 * Nachtrag 2 2026-11-27) and tone → colour through the tone module (`widgets/families/heating/shared/tones`); the type
 * symbol stands without a surface in the Bedienakzent's line colour (ADR-0124 Nachtrag 2026-11-27,
 * Nachtrag 2). An empty name or second line shows no line. The frame's
 * `noHeader` never reaches it; the Mini tile has its own head (ADR-0122).
 *
 * Its space need sits beside it (ADR-0123 Nachtrag 2026-11-29 K3): {@link kartenkopfNeed} counts what
 * it shows — symbol, second line, the chips' texts — at its sizes, as it draws; every type's plan
 * takes the Kartenkopf's width and height from there.
 */
import { Box, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

import WarningTriangle from '@/widgets/families/shared/WarningTriangle';
import { useNeutralColors, useWerttext } from '@/widgets/families/shared/neutralSurface';
import { useToneColors } from './toneSurface';
import { useAccentColors } from '@/widgets/families/shared/accentSurface';
import type { HeatingTone } from './tones';
import { textWidth, type KartenkopfSizes } from './partSizes';

/** The form of the Kartenkopf. */
export type KartenkopfForm = 'zeile' | 'gestapelt';

/** A chip of the Kartenkopf. */
export interface KartenkopfChip {
    /** Its text. */
    readonly text: string;
    /** Its tone; the colours come from the tone module. */
    readonly tone: HeatingTone;
}

/** Props of {@link Kartenkopf}. */
export interface KartenkopfProps {
    /** The name; empty shows no name line. */
    name: string | undefined;
    /** The second line (sub-line or summary); empty shows none. */
    secondLine?: string;
    /** The chips, in order. */
    chips: readonly KartenkopfChip[];
    /** Row or stacked. */
    form: KartenkopfForm;
    /** The type's fixed symbol (an icon at `sizes.icon`) in its full arrangement; none elsewhere. */
    symbol?: ReactNode;
    /** Its sizes, from the type's plan. */
    sizes: KartenkopfSizes;
}

/**
 * What the name keeps before its ellipsis, in em of its font: the one name reserve of the family.
 * The Raumthermostat's results bound it: its stacked head is as wide as a chip not known while
 * planning ({@link UNKNOWN_CHIP_EM}), so any reserve up to 140 / 19 ≈ 7.4 em keeps them; 4 em is the
 * Raumübersicht's former reserve, with which its start size keeps three columns.
 */
const NAME_RESERVE_EM = 4;

/**
 * The whole width of a chip whose text is not known while planning, in em of its font: the
 * Raumthermostat's stacked head column at the design (140 px of 12.5 px — the status chip
 * „Nicht erreichbar“ with its triangle and padding at the standard spacing), so its plan stays exact.
 */
const UNKNOWN_CHIP_EM = 11.2;

/** A chip's text as the plan knows it: `null` while it is not known (the chip takes {@link UNKNOWN_CHIP_EM}). */
export type KartenkopfChipText = string | null;

/** What the Kartenkopf shows, as its need counts it. */
export interface KartenkopfShown {
    /** Row or stacked. */
    readonly form: KartenkopfForm;
    /** The type symbol. */
    readonly symbol?: boolean;
    /** The second line. */
    readonly secondLine?: boolean;
    /** The chips' texts, in order. */
    readonly chips: readonly KartenkopfChipText[];
    /**
     * The characters of name and second line where they stand unshortened (a Start-Anordnung):
     * the lines then take their texts' width, at least the name reserve; left out, the name keeps
     * its reserve and the rest ends with an ellipsis.
     */
    readonly lines?: KartenkopfLines;
}

/** The characters of the Kartenkopf's lines that stand unshortened. */
export interface KartenkopfLines {
    /** The name's characters. */
    readonly name?: number;
    /** The second line's characters; counted where the second line shows. */
    readonly second?: number;
}

/**
 * The Kartenkopf's need as it draws (ADR-0123 Nachtrag 2026-11-29 K3): the name keeps its reserve
 * ({@link NAME_RESERVE_EM}) and the second line ends with an ellipsis beside it — where the lines
 * stand unshortened (`lines`), they take their texts' width —, the chips keep their
 * width — each its text (estimated by its characters), padding and a triangle's room, one unit apart.
 * In the row form symbol, lines and chips stand side by side a gap apart, as high as the highest; in
 * the stacked form below one another, as wide as the widest.
 *
 * @param sizes - Its sizes, from the type's plan.
 * @param shown - What it shows.
 * @param measures - The theme's measures.
 * @param measures.spacing - One spacing unit in px.
 * @param measures.textLine - The text's line height as a factor of its font.
 * @returns Its width and height in px.
 */
export function kartenkopfNeed(
    sizes: KartenkopfSizes,
    shown: KartenkopfShown,
    measures: { readonly spacing: number; readonly textLine: number },
): { readonly width: number; readonly height: number } {
    const { spacing, textLine } = measures;
    const chip = (text: KartenkopfChipText): number =>
        text === null
            ? UNKNOWN_CHIP_EM * sizes.chipFont
            : textWidth(text.length, sizes.chipFont) +
              2 * sizes.chipPadUnits * spacing +
              sizes.chipMarkWidth +
              sizes.chipGap;
    const chips = shown.chips.reduce(
        (sum, text, index) => sum + (index ? sizes.chipRowGapUnits * spacing : 0) + chip(text),
        0,
    );
    const name = Math.max(
        NAME_RESERVE_EM * sizes.name,
        textWidth(shown.lines?.name ?? 0, sizes.name),
        shown.secondLine ? textWidth(shown.lines?.second ?? 0, sizes.second) : 0,
    );
    const lines = sizes.nameLine + (shown.secondLine ? sizes.textGapUnits * spacing + sizes.second * textLine : 0);
    const symbol = shown.symbol ? sizes.symbol : 0;
    const chipHeight = shown.chips.length ? sizes.chipHeight : 0;
    if (shown.form === 'gestapelt') {
        const gap = sizes.stackGapUnits * spacing;
        return {
            width: Math.max(symbol, name, chips),
            height: (symbol ? symbol + gap : 0) + lines + (chipHeight ? gap + chipHeight : 0),
        };
    }
    const gap = sizes.rowGapUnits * spacing;
    return {
        width: (symbol ? symbol + gap : 0) + name + (chips ? gap + chips : 0),
        height: Math.max(symbol, lines, chipHeight),
    };
}

/**
 * One chip: a capsule in its tone, with the triangle for a Meldung; the neutral chip is quiet text
 * without a surface (ADR-0124 Nachtrag 2 2026-11-27).
 *
 * @param props - Component props.
 * @param props.chip - The chip.
 * @param props.sizes - The Kartenkopf's sizes.
 * @returns The chip.
 */
function Chip({ chip, sizes }: { chip: KartenkopfChip; sizes: KartenkopfSizes }): ReactElement {
    const quiet = chip.tone === 'neutral';
    // On an entry card a tinted chip is mixed over the card's surface, not against the paper.
    const colors = useToneColors(chip.tone);
    const label = useNeutralColors().label;

    return (
        <Box
            component="span"
            data-heating-chip=""
            data-tone={chip.tone}
            sx={{
                display: 'inline-flex',
                flex: 'none',
                alignItems: 'center',
                gap: `${sizes.chipGap}px`,
                height: sizes.chipHeight,
                // Without a capsule the quiet text needs no inner padding: it lines up with the name.
                px: quiet ? 0 : sizes.chipPadUnits,
                borderRadius: 999,
                fontSize: sizes.chipFont,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                ...(quiet ? { color: label } : { bgcolor: colors.surface, color: colors.text }),
            }}
        >
            {colors.mark === 'triangle' ? (
                <WarningTriangle
                    width={sizes.chipMarkWidth}
                    height={sizes.chipMarkHeight}
                    color="currentColor"
                    data-heating-chip-sign="triangle"
                />
            ) : null}
            <span>{chip.text}</span>
        </Box>
    );
}

/**
 * The Kartenkopf.
 *
 * @param props - Component props, see {@link KartenkopfProps}.
 * @param props.name - The name.
 * @param props.secondLine - The second line.
 * @param props.chips - The chips.
 * @param props.form - Row or stacked.
 * @param props.symbol - The type's fixed symbol.
 * @param props.sizes - Its sizes.
 * @returns The head.
 */
export default function Kartenkopf({ name, secondLine, chips, form, symbol, sizes }: KartenkopfProps): ReactElement {
    const accent = useAccentColors();
    const quiet = useNeutralColors();
    // The name is a Werttext: stepped on a level of the Erhöhte Fläche, left to the frame on the card.
    const werttext = useWerttext();
    const stacked = form === 'gestapelt';
    const nameLine = name ? (
        <Typography
            data-heating-head-name=""
            component="div"
            noWrap
            sx={{
                maxWidth: '100%',
                fontSize: sizes.name,
                fontWeight: 500,
                letterSpacing: '-0.01em',
                lineHeight: `${sizes.nameLine}px`,
                color: werttext,
            }}
        >
            {name}
        </Typography>
    ) : null;
    const second = secondLine ? (
        <Typography
            data-heating-head-second=""
            component="div"
            noWrap
            sx={{ maxWidth: '100%', fontSize: sizes.second, color: quiet.label }}
        >
            {secondLine}
        </Typography>
    ) : null;
    const chipRow = chips.length ? (
        <Box sx={{ display: 'flex', flex: 'none', flexWrap: 'wrap', gap: sizes.chipRowGapUnits }}>
            {chips.map(chip => (
                <Chip
                    key={`${chip.tone}:${chip.text}`}
                    chip={chip}
                    sizes={sizes}
                />
            ))}
        </Box>
    ) : null;

    return (
        <Box
            data-heating-head={form}
            sx={{
                display: 'flex',
                flexDirection: stacked ? 'column' : 'row',
                alignItems: stacked ? 'flex-start' : 'center',
                gap: stacked ? sizes.stackGapUnits : sizes.rowGapUnits,
                minWidth: 0,
            }}
        >
            {symbol ? (
                <Box
                    data-heating-head-symbol=""
                    aria-hidden
                    sx={{
                        width: sizes.symbol,
                        height: sizes.symbol,
                        flex: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: accent.line,
                    }}
                >
                    {symbol}
                </Box>
            ) : null}
            {nameLine || second ? (
                <Box
                    sx={{
                        flex: stacked ? 'none' : 1,
                        maxWidth: '100%',
                        minWidth: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: sizes.textGapUnits,
                    }}
                >
                    {nameLine}
                    {second}
                </Box>
            ) : (
                <Box sx={{ flex: stacked ? 'none' : 1 }} />
            )}
            {chipRow}
        </Box>
    );
}
