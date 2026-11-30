/**
 * The style rules a DOM test finds for an element in the document's stylesheets — also those under
 * an at-rule (`@supports`, `@media`), which `getComputedStyle` applies only as the test
 * environment answers the condition.
 *
 * @module lib/testing/cssRules
 */

/** A grouping rule with its condition: `@supports` (conditionText) or `@media` (media). */
type ConditionRule = CSSRule & { conditionText?: string; media?: { mediaText: string }; cssRules: CSSRuleList };

/** The condition text of a grouping rule. */
const conditionOf = (rule: ConditionRule): string => rule.conditionText ?? rule.media?.mediaText ?? '';

/** Whether the element matches a selector; an unparsable selector matches nothing. */
const matches = (element: Element, selector: string): boolean => {
    try {
        return element.matches(selector);
    } catch {
        return false;
    }
};

/**
 * The value the stylesheets give a property of the element — the last matching rule's.
 *
 * @param element - The element.
 * @param property - The CSS property, kebab-case (`background`, `backdrop-filter`).
 * @param condition - A part of the at-rule condition the rule sits under; absent: plain rules only.
 * @returns The value, or `undefined` when no rule sets it.
 */
export function ruleValue(element: Element, property: string, condition?: string): string | undefined {
    let value: string | undefined;
    const visit = (rules: CSSRuleList, under: string | undefined): void => {
        for (const rule of Array.from(rules)) {
            const grouping = rule as ConditionRule;
            if (grouping.cssRules && !(rule instanceof CSSStyleRule)) {
                visit(grouping.cssRules, conditionOf(grouping));
            } else if (rule instanceof CSSStyleRule && matches(element, rule.selectorText)) {
                const own = rule.style.getPropertyValue(property);
                const wanted = condition === undefined ? under === undefined : under?.includes(condition);
                if (own && wanted) {
                    value = own;
                }
            }
        }
    };
    for (const sheet of Array.from(document.styleSheets)) {
        visit(sheet.cssRules, undefined);
    }
    return value;
}

/**
 * The shadows the stylesheets give the element, one by one (the plain rules' `box-shadow`).
 *
 * @param element - The element.
 * @returns The shadows in order; empty without a box-shadow rule.
 */
export function shadowsOf(element: Element): string[] {
    const value = ruleValue(element, 'box-shadow');
    if (!value) {
        return [];
    }
    const shadows: string[] = [];
    let depth = 0;
    let current = '';
    for (const char of value) {
        depth += char === '(' ? 1 : char === ')' ? -1 : 0;
        if (char === ',' && depth === 0) {
            shadows.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    return [...shadows, current.trim()];
}
