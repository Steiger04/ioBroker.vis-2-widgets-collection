/**
 * The house alone, where the box has no room for what lies beside it: styles for every stage of the picture, so the
 * picture and what lies over it change at the same size.
 *
 * @module widgets/families/house/shared/drawing/houseAlone
 * @remarks
 * Settled by container units, so no size is measured. In a box that is smaller still the names go too.
 */
import { unitOf, units } from './DrawingStage';
import { LEAST_UNIT_WITH_NAMES, type PictureLayout } from './pictureLayout';
import type { Rect } from './places';

/** What of a layout the styles are made from. */
type Extent = Pick<PictureLayout, 'view' | 'house'>;

/** Holds while a part of the picture is shown at a smaller unit than the names need, less an amount of px. */
const tooSmallFor = ({ width, height }: Rect, less = 0): string =>
    `@container (max-width: ${width * LEAST_UNIT_WITH_NAMES - less}px) or (max-height: ${height * LEAST_UNIT_WITH_NAMES - less}px)`;

/** The stage keeps what stands on it and is moved and enlarged until the house fills the box. */
const houseAloneSx = ({ view, house }: Extent): object =>
    house
        ? {
              // Just below the least unit: at it the names still stand.
              [tooSmallFor(view, 0.01)]: {
                  '--house-unit': unitOf(house),
                  left: `calc(50% + ${units(view.x + view.width / 2 - house.x - house.width / 2)})`,
                  '& [data-house-beside="gone"]': { display: 'none' },
                  '& [data-house-beside="moved"]': {
                      left: 'var(--house-alone-left) !important',
                      top: 'var(--house-alone-top) !important',
                      maxWidth: 'var(--house-alone-width) !important',
                  },
              },
          }
        : {};

/**
 * What is different where the box is small: the house alone, its names gone.
 *
 * @param extent - How far the picture reaches.
 * @returns The styles for its stage.
 */
export const smallSx = (extent: Extent): object => ({
    ...houseAloneSx(extent),
    [tooSmallFor(extent.house ?? extent.view)]: {
        '& [data-house-label="quiet"]': { display: 'none' },
        // Nothing for a pointer: the front door is next to it, and no tap meant for the room may reach the lock.
        '& [data-house-narrow]': { pointerEvents: 'none' },
    },
});

/**
 * Marks what lies beside the house with what becomes of it while the house is alone in the picture.
 *
 * @param then - `gone`, or `moved` to where it is read there.
 * @returns The mark.
 */
export const beside = (then: 'gone' | 'moved'): { 'data-house-beside': string } => ({ 'data-house-beside': then });
