/**
 * The ± button's keyboard focus.
 *
 * @module lib/widgetFamily/StepButton.test
 */
import { act, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { collectionScene, testScopedMount } from '../testing/collectionScene';
import { ruleValue } from '../testing/cssRules';
import { mockReducedMotion } from '../testing/reducedMotion';
import { StepButton, type StepButtonProps } from './StepButton';

const mountBody = testScopedMount();

/** One ± key in a scene, with the given inputs over a plain round key. */
const mountKey = (props: Partial<StepButtonProps> = {}): HTMLButtonElement =>
    mountBody(
        () => (
            <StepButton
                direction="up"
                label="Raise"
                disabled={false}
                size={40}
                iconSize={20}
                onClick={() => {}}
                {...props}
            />
        ),
        collectionScene('step-button', {}, undefined),
    ).container.querySelector('button')!;

describe('StepButton', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it.each(['round', 'sign'] as const)(
        'shows its keyboard focus without the ripple under prefers-reduced-motion (%s)',
        variant => {
            mockReducedMotion(true);
            const { container } = mountBody(
                () => (
                    <StepButton
                        direction="up"
                        label="Raise"
                        disabled={false}
                        size={40}
                        iconSize={20}
                        variant={variant}
                        onClick={() => {}}
                    />
                ),
                collectionScene('step-button', {}, undefined),
            );
            const button = container.querySelector('button')!;
            act(() => button.focus());

            expect(ruleValue(button, 'outline-style')).toBe('solid');
        },
    );

    it('is a tab stop by default, and none when the caller takes it out of the tab order', () => {
        expect(mountKey().tabIndex).toBe(0);
        expect(mountKey({ tabStop: false }).tabIndex).toBe(-1);
    });

    it('hands pointer down, up, cancel and leave to the caller, who holds', () => {
        const seen: string[] = [];
        const button = mountKey({
            pointer: {
                onPointerDown: () => seen.push('down'),
                onPointerUp: () => seen.push('up'),
                onPointerCancel: () => seen.push('cancel'),
                onPointerLeave: () => seen.push('leave'),
            },
        });
        act(() => {
            for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
                button.dispatchEvent(new PointerEvent(type, { bubbles: true }));
            }
            // A browser leaves with pointerout towards what lies outside; React derives the leave from it.
            button.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body }));
        });

        expect(seen).toEqual(['down', 'up', 'cancel', 'leave']);
    });

    it('locks for a while with aria-disabled: the focus stays, a tap does nothing, it looks as MUI locks it', () => {
        const onClick = vi.fn();
        const onPointerDown = vi.fn();
        let lock: (locked: boolean) => void = () => {};
        const Body = (): ReturnType<typeof StepButton> => {
            const [locked, setLocked] = useState(false);
            lock = setLocked;
            return (
                <StepButton
                    direction="up"
                    label="Raise"
                    disabled={false}
                    size={40}
                    iconSize={20}
                    onClick={onClick}
                    pointer={{ onPointerDown }}
                    locked={locked}
                />
            );
        };
        const button = mountBody(Body, collectionScene('step-button', {}, undefined)).container.querySelector(
            'button',
        )!;
        act(() => button.focus());
        act(() => lock(true));

        expect(document.activeElement).toBe(button);
        expect([button.getAttribute('aria-disabled'), button.disabled, button.tabIndex]).toEqual(['true', false, 0]);
        act(() => {
            button.click();
            button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        });
        expect([onClick, onPointerDown].map(handler => handler.mock.calls.length)).toEqual([0, 0]);

        const disabled = getComputedStyle(mountKey({ disabled: true }));
        const locked = getComputedStyle(button);
        expect([locked.color, locked.backgroundColor]).toEqual([disabled.color, disabled.backgroundColor]);
    });

    it('draws no ripple while locked, as MUI locks it, and shows its keyboard focus with a ring instead', () => {
        // MUI mounts the ripple on its first use: press, then look.
        const rippleOnPress = (key: HTMLButtonElement): Element | null => {
            act(() => {
                key.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
            });
            return key.querySelector('.MuiTouchRipple-root');
        };
        expect(rippleOnPress(mountKey())).not.toBeNull();

        const button = mountKey({ locked: true });
        expect(rippleOnPress(button)).toBeNull();
        act(() => button.focus());
        expect(ruleValue(button, 'outline-style')).toBe('solid');
    });

    it('still hands release, cancel and leave to the caller while locked, so a hold can end', () => {
        const seen: string[] = [];
        const button = mountKey({
            locked: true,
            pointer: {
                onPointerDown: () => seen.push('down'),
                onPointerUp: () => seen.push('up'),
                onPointerCancel: () => seen.push('cancel'),
                onPointerLeave: () => seen.push('leave'),
            },
        });
        act(() => {
            for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
                button.dispatchEvent(new PointerEvent(type, { bubbles: true }));
            }
            button.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body }));
        });

        expect(seen).toEqual(['up', 'cancel', 'leave']);
    });

});
