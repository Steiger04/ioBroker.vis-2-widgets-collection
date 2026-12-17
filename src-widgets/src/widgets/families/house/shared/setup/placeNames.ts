/**
 * The names of the Plätze in „Haus einrichten“: where each lies, not which room may stand there.
 *
 * @module widgets/families/house/shared/setup/placeNames
 */
import { translate } from '@/core/util/translate';

/** The key of each name (literal keys). */
export const PLACE_LABELS: Readonly<Record<string, string>> = {
    attic: 'house_setup_place_attic',
    upperLeft: 'house_setup_place_upper_left',
    upperMiddle: 'house_setup_place_upper_middle',
    upperRight: 'house_setup_place_upper_right',
    lowerLeft: 'house_setup_place_lower_left',
    besideDoor: 'house_setup_place_beside_door',
    lowerRight: 'house_setup_place_lower_right',
    cellar: 'house_setup_place_cellar',
    garage: 'house_setup_place_garage',
    terrace: 'house_setup_place_terrace',
    balcony: 'house_setup_place_balcony',
    garden: 'house_setup_place_garden',
    farLeft: 'house_setup_place_far_left',
    left: 'house_setup_place_left',
    middle: 'house_setup_place_middle',
    right: 'house_setup_place_right',
    farRight: 'house_setup_place_far_right',
};

/**
 * The name of a Platz.
 *
 * @param id - Its id.
 * @returns The name.
 */
export const placeName = (id: string): string => translate(PLACE_LABELS[id]);
