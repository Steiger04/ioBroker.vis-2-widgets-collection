/**
 * The size a drawn picture keeps in the plan of a house widget (ADR-0122 Nachtrag „Maßstab und Anordnungswahl“).
 *
 * @module widgets/families/house/shared/pictureNeed
 */
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';

/** What a picture keeps at the least Maßstab and at the design, in px. */
export interface PictureNeed {
    readonly least: MeasuredBox;
    readonly design: MeasuredBox;
}

/**
 * The size a picture keeps at a Maßstab: from its least to its design, then growing with the Maßstab.
 *
 * @param need - What it keeps.
 * @param need.least - At the least Maßstab.
 * @param need.design - At the design.
 * @param scale - The Maßstab.
 * @param leastScale - The least Maßstab of the plan.
 * @returns The size in px.
 */
export function pictureAt({ least, design }: PictureNeed, scale: number, leastScale: number): MeasuredBox {
    const share = (scale - leastScale) / (1 - leastScale);
    const at = (key: keyof MeasuredBox): number =>
        scale < 1 ? least[key] + (design[key] - least[key]) * share : design[key] * scale;
    return { width: at('width'), height: at('height') };
}
