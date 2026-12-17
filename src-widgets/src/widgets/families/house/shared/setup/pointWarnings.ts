/**
 * What „Haus einrichten“ says of a chosen data point that can not do what it is chosen for.
 *
 * @module widgets/families/house/shared/setup/pointWarnings
 * @remarks
 * Each takes the `common` of its object as `useCommon` reads it: `null` without an object, `undefined` while it is read,
 * and then there is nothing to say yet. Pure but for the translation.
 */
import isOidReadOnly from '@/core/state/isOidReadOnly';
import { translate } from '@/core/util/translate';

/**
 * What keeps a data point from being read.
 *
 * @param common - The `common` of its object.
 * @returns The warning; `undefined` while nothing speaks against it.
 */
export const readWarning = (common: ioBroker.StateCommon | null | undefined): string | undefined =>
    common === null ? translate('house_setup_object_missing') : undefined;

/**
 * What keeps a data point from being written to.
 *
 * @param common - The `common` of its object.
 * @param readOnly - The key of what is said of one that can only be read.
 * @returns The warning; `undefined` while nothing speaks against it.
 */
export const writeWarning = (
    common: ioBroker.StateCommon | null | undefined,
    readOnly = 'house_setup_command_readonly',
): string | undefined => (common && isOidReadOnly({ write: common.write }) ? translate(readOnly) : readWarning(common));
