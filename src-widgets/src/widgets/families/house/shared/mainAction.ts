/**
 * The one button of a widget that speaks of the whole house: „Alles aus“ and its undo.
 *
 * @module widgets/families/house/shared/mainAction
 * @remarks
 * Guard rail „no false reassurance“: it says that all is off only when every lamp and every lock has reported so, and
 * no water may be running. Pure but for the translation.
 */
import { translate } from '@/core/util/translate';
import type { WateringBar } from './gardenSituation';
import type { House } from './House';
import type { HouseOperation } from './HouseOperation';
import { hasValveTrouble, isWaterAwaited } from './houseSituation';

/** What the button of the garden stands for: closing a valve once more, stopping, why nothing is watered, watering. */
export type GardenActionKind = 'again' | 'stop' | 'closing' | WateringBar | 'dry' | 'all';

/** The one button of a widget. */
export interface MainAction {
    /** What the button stands for: a tap meant for one never does another. */
    readonly kind: 'off' | 'undo' | 'rest' | GardenActionKind;
    readonly label: string;
    /** What is read aloud, where the label alone does not say it; it begins with the label. */
    readonly says?: string;
    /** What a tap does; none while it does nothing. */
    readonly run?: () => void;
}

/** The button of a widget that speaks of the whole house. */
export interface HouseMainAction extends MainAction {
    /** `rest`: there is nothing to do. */
    readonly kind: 'off' | 'undo' | 'rest';
}

/**
 * Whether every lamp that goes out with the others has reported that it is out, every lock that it is locked, and every
 * valve has answered and is in no trouble.
 */
function allIsOff(house: House): boolean {
    if (
        house.kind !== 'list' ||
        house.situation.incomplete ||
        !house.situation.current ||
        hasValveTrouble(house.situation) ||
        isWaterAwaited(house.situation)
    ) {
        return false;
    }
    const { light, lock } = house.situation.counts;
    return (
        light.total + lock.total > 0 &&
        [light, lock].every(
            ({ open, unreadable, unknown, unconfirmed }) => !(open + unreadable + unknown + unconfirmed),
        )
    );
}

/**
 * That all is off; only the rest where a lamp stays on.
 *
 * @param house - The house.
 * @returns The text.
 */
export const allOffText = (house: House): string =>
    translate(house.kind === 'list' && house.situation.staying.length ? 'house_rest_ist_aus' : 'house_alles_ist_aus');

/**
 * What the button says and does: „Alles aus“ in the words of the widget, then „Rückgängig“ while that is possible. While
 * there is smoke the light stays on.
 *
 * @param house - The house.
 * @param operation - What can be operated in it.
 * @param operation.off - „Alles aus“.
 * @param operation.undo - Takes it back.
 * @param operation.running - Whether devices are still being told.
 * @param label - What the widget calls „Alles aus“.
 * @returns The button.
 */
export function mainAction(
    house: House,
    { off, undo, running }: HouseOperation,
    label: string = translate('house_alles_aus'),
): HouseMainAction {
    if (house.kind === 'list' && house.situation.smoke.length) {
        return { kind: 'rest', label: translate('house_licht_bleibt_an') };
    }
    if (undo) {
        return { kind: 'undo', label: translate('house_rueckgaengig'), run: undo };
    }
    const action = off('house');
    if (!action && !running && allIsOff(house)) {
        return { kind: 'rest', label: allOffText(house) };
    }
    return { kind: 'off', label, ...(action && !action.held ? { run: action.run } : {}) };
}
