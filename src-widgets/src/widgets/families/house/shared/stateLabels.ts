/**
 * The names of the neutral states, in „Haus einrichten“ and in a list of devices, and what stands for one nobody knows.
 *
 * @module widgets/families/house/shared/stateLabels
 */
import type { DeviceStateOf, MappedKind } from './deviceList';

/** The key of each neutral state's name (literal keys, complete by type). */
export const STATE_LABELS: Readonly<Record<DeviceStateOf<MappedKind>, string>> = {
    on: 'house_setup_state_on',
    off: 'house_setup_state_off',
    closed: 'house_setup_state_closed',
    tilted: 'house_setup_state_tilted',
    open: 'house_setup_state_open',
    clear: 'house_setup_state_clear',
    smoke: 'house_setup_state_smoke',
    locked: 'house_setup_state_locked',
    unlocked: 'house_setup_state_unlocked',
};

/** What stands for a value nobody knows. */
export const UNKNOWN = '–';
