/**
 * The size of the Zeitraum's Stellfläche dialog (ADR-0138 Nr. 3, ADR-0122 Nachtrag „the types one operates“ Nr. 6):
 * its content at Maßstab 1 in the arrangement the screen gives it, and the hull's spacing.
 *
 * @module widgets/families/datetime/DateTimePeriodCollectionWidget/stellflaecheSize
 */
import { useEffect, useState } from 'react';

import { weekdayKeysNeed } from '@/widgets/families/datetime/shared/WeekdayKeys';
import { pillSizes } from '@/widgets/families/shared/pillSizes';
import type { MeasuredBox } from '@/widgets/families/shared/stageRule';
import { SETTING_DESIGN, settingArrangementOn, settingSize, type SettingParts } from './periodPlan';

/**
 * The height of the Wochentag keys in the Stellfläche: in one row where it fits its width, else 4 + 3 — as it draws
 * them.
 *
 * @param spacing - One spacing unit of the theme in px.
 * @param name - The longest short name of a day in em of the pill's font.
 * @returns The height in px.
 */
const weekdaysHeight = (spacing: number, name: number): number => {
    const sizes = pillSizes(1);
    const row = weekdayKeysNeed('row', sizes, spacing, name);
    return row.width <= SETTING_DESIGN.width ? row.height : weekdayKeysNeed('split', sizes, spacing, name).height;
};

/**
 * The room the screen leaves a dialog's content: less its margin and the title line.
 *
 * @returns The room, anew on every resize.
 */
export function useScreen(): MeasuredBox {
    const read = (): MeasuredBox => ({ width: window.innerWidth - 32, height: window.innerHeight - 32 - 56 });
    const [screen, setScreen] = useState(read);
    useEffect(() => {
        const onResize = (): void => setScreen(read());
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return screen;
}

/**
 * The size of the Stellfläche's dialog: its content at Maßstab 1 in the arrangement the screen gives it, and the
 * hull's spacing; the hull keeps it within the screen.
 *
 * @param setting - What the Stellfläche shows; none while it is closed.
 * @param inset - The Inhaltsabstand in px.
 * @param screen - The room the screen leaves.
 * @param spacing - One spacing unit of the theme in px.
 * @returns The size.
 */
export function stellflaecheSizeOf(
    setting:
        | {
              readonly sheet?: unknown;
              readonly setters: readonly unknown[];
              readonly weekdays?: { readonly name: number };
              readonly pills?: unknown;
          }
        | undefined,
    inset: number,
    screen: MeasuredBox,
    spacing: number,
): MeasuredBox {
    const parts: SettingParts = {
        sheet: setting?.sheet !== undefined,
        setter: setting?.sheet !== undefined && (setting?.setters.length ?? 0) > 0,
        weekdays: setting?.weekdays ? weekdaysHeight(spacing, setting.weekdays.name) : 0,
        pills: setting?.pills !== undefined,
    };
    const content = settingSize(parts, settingArrangementOn(parts, screen));
    return { width: content.width + 2 * inset, height: content.height + inset };
}
