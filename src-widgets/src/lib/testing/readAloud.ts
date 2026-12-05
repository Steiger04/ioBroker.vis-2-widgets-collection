/**
 * What a screen reader finds in a piece of the page.
 *
 * @module lib/testing/readAloud
 */

/** What is kept from a screen reader. */
const isSilent = (element: Element): boolean =>
    element.getAttribute('aria-hidden') === 'true' ||
    (element as HTMLElement).hidden === true ||
    (element as HTMLElement).style.visibility === 'hidden';

/**
 * Everything it reads, text by text as the elements divide it.
 *
 * @param root - The piece of the page.
 * @returns The texts, with the spaces one can break at.
 */
export const readAloud = (root: Element): string[] =>
    isSilent(root)
        ? []
        : [...root.childNodes].flatMap(node =>
              node instanceof Element
                  ? readAloud(node)
                  : [node.textContent?.replace(/\s+/g, ' ').trim() ?? ''].filter(Boolean),
          );
