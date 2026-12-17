/**
 * Holds a button that comes and goes with what can be operated.
 *
 * @module widgets/families/house/shared/KeepsFocus
 * @remarks
 * Where the button goes away with the focus on it, a part around it gets the focus: never another button, which the next
 * press of a key would meet.
 */
import { Box } from '@mui/material';
import { useLayoutEffect, useRef, type ReactElement, type ReactNode } from 'react';

/** Props of {@link KeepsFocus}. */
export interface KeepsFocusProps {
    /** The selector of the part around it that gets the focus. */
    readonly home: string;
    /** Where it stands. */
    readonly sx?: Readonly<Record<string, unknown>>;
    /** The button. */
    readonly children: ReactNode;
}

/**
 * The button in its place.
 *
 * @param props - Component props, see {@link KeepsFocusProps}.
 * @param props.home - What gets the focus when it goes away.
 * @param props.sx - Where it stands.
 * @param props.children - The button.
 * @returns The button.
 */
export default function KeepsFocus({ home, sx, children }: KeepsFocusProps): ReactElement {
    const ref = useRef<HTMLSpanElement>(null);
    useLayoutEffect(() => {
        const place = ref.current;
        const around = place?.closest<HTMLElement>(home);
        return () => {
            if (place?.contains(document.activeElement)) {
                around?.focus({ preventScroll: true });
            }
        };
    }, [home]);
    return (
        <Box
            component="span"
            ref={ref}
            sx={{ display: 'flex', flex: 'none', ...sx }}
        >
            {children}
        </Box>
    );
}
