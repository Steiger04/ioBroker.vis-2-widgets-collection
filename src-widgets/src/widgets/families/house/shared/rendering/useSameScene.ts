import { useMemo } from 'react';

/**
 * A scene that is another one only where it shows something else: what is to be seen is made anew with everything that
 * changes in the house.
 *
 * @param scene - The scene as it is now; plain data.
 * @returns It, the same as before while it shows the same.
 */
export default function useSameScene<Scene>(scene: Scene | undefined): Scene | undefined {
    const text = JSON.stringify(scene) as string | undefined;
    return useMemo(() => (text ? (JSON.parse(text) as Scene) : undefined), [text]);
}
