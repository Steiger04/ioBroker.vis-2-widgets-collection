/**
 * The plan of a picture with its Kennzeilen, as the Darstellungen Mond and Kompass lay them out: how the picture and
 * its lines lie in a box and how large the picture is; and the height a Darstellung needs in the Mini-Dialog.
 *
 * @module widgets/families/datetime/DateTimeSunMoonCollectionWidget/pictureWithLines
 * @remarks
 * The picture is the main display: it is never left out and takes the room the lines leave. Breit puts the lines
 * beside it, Hoch below; of the arrangements of a rank the one with the larger picture wins, Breit on a tie. The tile
 * shows a small picture with one text beside it, as long as both have room; else the picture alone. What a
 * Darstellung shows and leaves out is its own (`moonPlan`, `compassPlan`). Pure; all sizes in px.
 */
import {
    arrangementHolds,
    chooseArrangement,
    type Arrangement,
    type StageRanks,
} from '@/widgets/families/shared/stageChoice';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

/** One line: its width, its height, and the gap above it. */
export interface KennLine {
    readonly width: number;
    readonly height: number;
    readonly gap: number;
}

/** A picture with its Kennzeilen as a Darstellung lays it out, for the texts of its settings. */
export interface PictureLayout<Shown> {
    /** The least picture and the gap between picture and lines, at Maßstab 1. */
    readonly measures: { readonly picture: number; readonly gap: number };
    /** The least Maßstab. */
    readonly least: number;
    /** The lines of a content at a Maßstab, from the top. */
    readonly linesOf: (shown: Shown, scale: number) => readonly KennLine[];
}

/** An arrangement with a content, as the shared choice takes it. */
export interface PictureCandidate<Shown> extends Arrangement {
    readonly name: 'breit' | 'hoch';
    readonly shown: Shown;
}

/** The size of the lines together: the widest and all of them one below the other. */
export const linesBox = (lines: readonly KennLine[]): MeasuredBox => ({
    width: Math.max(0, ...lines.map(line => line.width)),
    height: lines.reduce((sum, line) => sum + line.gap + line.height, 0),
});

/** The lines of a content at a Maßstab together, and the gap they keep from the picture. */
function linesAt<Shown>(layout: PictureLayout<Shown>, shown: Shown, scale: number): MeasuredBox & { gap: number } {
    const lines = linesBox(layout.linesOf(shown, scale));
    return { ...lines, gap: lines.height > 0 ? layout.measures.gap * scale : 0 };
}

/**
 * An arrangement of a content: what it needs at a Maßstab with its least picture.
 *
 * @param layout - The layout of the Darstellung.
 * @param name - Breit or Hoch.
 * @param shown - What its lines show.
 * @returns The arrangement.
 */
export function pictureCandidate<Shown>(
    layout: PictureLayout<Shown>,
    name: PictureCandidate<Shown>['name'],
    shown: Shown,
): PictureCandidate<Shown> {
    return {
        name,
        shown,
        least: layout.least,
        need: scale => {
            const lines = linesAt(layout, shown, scale);
            const picture = layout.measures.picture * scale;
            return name === 'breit'
                ? { width: lines.width + lines.gap + picture, height: Math.max(lines.height, picture) }
                : { width: Math.max(lines.width, picture), height: picture + lines.gap + lines.height };
        },
    };
}

/**
 * The arrangements of the contents in ranks: both arrangements of each content.
 *
 * @param layout - The layout of the Darstellung.
 * @param contents - The contents, the fullest first.
 * @returns The ranks.
 */
export const pictureRanks = <Shown>(
    layout: PictureLayout<Shown>,
    contents: readonly Shown[],
): PictureCandidate<Shown>[][] =>
    contents.map(shown => [pictureCandidate(layout, 'breit', shown), pictureCandidate(layout, 'hoch', shown)]);

/**
 * The picture an arrangement draws at a Maßstab in a box: as large as the lines leave room.
 *
 * @param layout - The layout of the Darstellung.
 * @param candidate - The arrangement.
 * @param scale - The Maßstab.
 * @param box - The box.
 * @returns The width of the picture.
 */
function pictureOf<Shown>(
    layout: PictureLayout<Shown>,
    candidate: PictureCandidate<Shown>,
    scale: number,
    box: MeasuredBox,
): number {
    const lines = linesAt(layout, candidate.shown, scale);
    const room =
        candidate.name === 'breit'
            ? Math.min(box.height, box.width - lines.width - lines.gap)
            : Math.min(box.width, box.height - lines.height - lines.gap);
    return Math.max(0, room);
}

/** How a picture with its lines lies in a box. */
export interface PictureChoice<Shown> {
    readonly arrangement: 'breit' | 'hoch';
    readonly scale: number;
    /** The width of the picture. */
    readonly picture: number;
    /** The width the lines take. */
    readonly lines: number;
    readonly shown: Shown;
}

/**
 * How a picture with its lines lies in a box: of the ranks the first that holds, in it the larger picture; in a box
 * too small for all of them the picture alone, as large as the box.
 *
 * @param layout - The layout of the Darstellung.
 * @param ranks - The arrangements in ranks.
 * @param box - The box.
 * @param alone - The content of the picture alone.
 * @returns The choice.
 */
export function choosePicture<Shown>(
    layout: PictureLayout<Shown>,
    ranks: StageRanks<PictureCandidate<Shown>>,
    box: MeasuredBox,
    alone: Shown,
): PictureChoice<Shown> {
    const floor = pictureCandidate(layout, 'hoch', alone);
    const { arrangement, scale } = chooseArrangement(ranks, box, floor, {
        compareBy: choice => pictureOf(layout, choice.arrangement, choice.scale, box),
    });
    return {
        arrangement: arrangement.name,
        scale,
        picture: arrangement === floor ? Math.min(box.width, box.height) : pictureOf(layout, arrangement, scale, box),
        lines: linesBox(layout.linesOf(arrangement.shown, scale)).width,
        shown: arrangement.shown,
    };
}

/** The tile at every size, in px: its text, the gap between picture and text, the least picture beside a text. */
export interface PictureTile {
    readonly font: number;
    readonly gap: number;
    readonly least: number;
}

/**
 * The tile: a small picture with one text beside it, as long as both have room; else the picture alone.
 *
 * @param box - The box of the tile.
 * @param tile - The measures of the tile.
 * @param text - The width of the text in em.
 * @param line - Its line in em.
 * @returns Whether the text stands beside the picture, the width of the picture and that of the text.
 */
export function pictureTile(
    box: MeasuredBox,
    tile: PictureTile,
    text: number,
    line: number,
): { readonly hasText: boolean; readonly picture: number; readonly text: number } {
    const width = text * tile.font;
    const beside = Math.min(box.height, box.width - tile.gap - width);
    const hasText = beside >= tile.least && box.height >= tile.font * line;
    return {
        hasText,
        picture: Math.max(0, hasText ? beside : Math.min(box.width, box.height)),
        text: hasText ? width : 0,
    };
}

/**
 * The height a Darstellung needs in the Mini-Dialog: the lower of its arrangements that are not too wide for it.
 *
 * @param arrangements - The arrangements of everything it shows.
 * @param width - The width of the dialog.
 * @returns The height in px.
 */
export function dialogHeightOf(arrangements: readonly Arrangement[], width: number): number {
    const box = { width, height: Infinity };
    const heights = arrangements.filter(one => arrangementHolds(one, box)).map(one => one.need(one.least, box).height);
    return heights.length > 0 ? Math.min(...heights) : 0;
}
