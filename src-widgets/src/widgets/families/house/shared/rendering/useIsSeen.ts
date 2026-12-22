/**
 * Whether an element can be seen: it is not scrolled away, its view is the one that is open, and so is the page.
 *
 * @module widgets/families/house/shared/rendering/useIsSeen
 */
import { useEffect, useState, useSyncExternalStore } from 'react';

const watchPage = (listener: () => void): (() => void) => {
    document.addEventListener('visibilitychange', listener);
    return () => document.removeEventListener('visibilitychange', listener);
};

const isPageSeen = (): boolean => !document.hidden;

/**
 * Watches it.
 *
 * @param element - The element.
 * @returns Whether it can be seen; not before that is known.
 */
export default function useIsSeen(element: HTMLElement | null): boolean {
    const [isInView, setIsInView] = useState(false);
    useEffect(() => {
        if (!element) {
            return undefined;
        }
        const observer = new IntersectionObserver(entries => {
            const last = entries[entries.length - 1] as IntersectionObserverEntry | undefined;
            setIsInView(!!last?.isIntersecting);
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);
    return useSyncExternalStore(watchPage, isPageSeen) && isInView;
}
