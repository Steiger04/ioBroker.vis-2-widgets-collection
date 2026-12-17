/**
 * „Haus einrichten“ as the user has it: opened with the button in the attributes, pressed and typed into by the
 * names its parts have on the page.
 *
 * @module testing/houseSetupScene
 */
import { act } from 'react';
import { afterEach, expect, vi } from 'vitest';

import { forgetDraft } from '@/core/util/keptDraft';
import { HOUSE_STATE_ID, readDeviceList, type DeviceList } from '@/widgets/families/house/shared/deviceList';
import { houseSetupField } from '@/widgets/families/house/shared/setup/houseSetupField';
import { HOUSE_DRAFT } from '@/widgets/families/house/shared/setup/useHouseSetup';
import { mountHouseField, settled, type HouseServer, type MountedHouseWidget } from './houseScene';

type Scene = Parameters<typeof mountHouseField>[1];

// A test that ends on changes leaves them to the next opening, as the page does.
afterEach(() => forgetDraft(HOUSE_DRAFT));

/** The window; `null` while it is closed. */
export const dialog = (): HTMLElement | null => document.querySelector('[role="dialog"][aria-labelledby]');

/** What can be pressed under a name, in the last window opened or else on the page. */
export function pressable(name: string, within: ParentNode = document): HTMLElement | undefined {
    const dialogs = [...document.querySelectorAll('[role="dialog"]')];
    const scope = within === document && dialogs.length ? dialogs[dialogs.length - 1] : within;
    const named = [...scope.querySelectorAll<HTMLElement>('button, [role="button"]')].map(
        one => [one, one.getAttribute('aria-label') ?? one.textContent ?? ''] as const,
    );
    return (named.find(([, text]) => text === name) ?? named.find(([, text]) => text.startsWith(name)))?.[0];
}
/** The button under a name. */
export const button = (name: string, within?: ParentNode): HTMLButtonElement => {
    const found = pressable(name, within);
    if (!found) {
        throw new Error(`No button „${name}“`);
    }
    return found as HTMLButtonElement;
};
/** Presses it. */
export async function press(name: string, within?: ParentNode): Promise<void> {
    act(() => button(name, within).click());
    await settled();
}
/** Types into the field with this caption. */
export function type(label: string, text: string): void {
    const input = dialog()!.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}
/** Turns the switch with this label. */
export async function turn(label: string): Promise<void> {
    const name = [...dialog()!.querySelectorAll('label')].find(one => one.textContent === label)!;
    act(() => document.getElementById(name.htmlFor)!.click());
    await settled();
}
/** Opens the list of the field with this caption, and what it has to choose from. */
export function choices(label: string): HTMLElement[] {
    const field = dialog()!.querySelector(`[role="combobox"][aria-label="${label}"]`)!;
    act(() => void field.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 })));
    return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}
/** Chooses one of them by its name. */
export async function choose(label: string, name: string): Promise<void> {
    const option = choices(label).find(({ textContent }) => textContent === name);
    if (!option) {
        throw new Error(`No „${name}“ in „${label}“`);
    }
    act(() => option.click());
    await settled();
    await vi.waitFor(() => expect(document.querySelector('[role="listbox"]')).toBeNull());
}
/** Opens the window over a scene. */
export async function open(scene?: Scene): Promise<MountedHouseWidget> {
    const mounted = await mountHouseField(houseSetupField(), scene);
    await press('Set up house');
    await vi.waitFor(() => expect(dialog()).not.toBeNull());
    await settled();
    return mounted;
}

/** What is stored, as the widgets read it. */
export function storedIn({ writes }: HouseServer): DeviceList {
    expect(writes).toHaveLength(1);
    expect(writes[0].id).toBe(HOUSE_STATE_ID);
    const reading = readDeviceList(writes[0].value);
    if (reading.kind !== 'list') {
        throw new Error(`stored as ${reading.kind}`);
    }
    return reading.list;
}

/** What the window warns of. */
export const alerts = (): string[] =>
    [...document.querySelectorAll('[role="alert"]')].map(one => one.textContent ?? '');
