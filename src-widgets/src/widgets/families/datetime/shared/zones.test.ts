/**
 * The time zones the browser knows: whether it knows one, and what that costs.
 *
 * @module widgets/families/datetime/shared/zones.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => void vi.unstubAllGlobals());

/** The module afresh, with a browser that counts the formatters it makes. */
async function countingFormatters(): Promise<{ isZone: (name: unknown) => boolean; made: () => number }> {
    let made = 0;
    const DateTimeFormat = new Proxy(Intl.DateTimeFormat, {
        construct(target, args: ConstructorParameters<typeof Intl.DateTimeFormat>) {
            made += 1;
            return new target(...args);
        },
    });
    vi.stubGlobal('Intl', Object.create(Intl, { DateTimeFormat: { value: DateTimeFormat } }));
    // The module cache is shared: a check another test made before would already be known.
    vi.resetModules();
    const { isZone } = await import('./zones');
    return { isZone, made: () => made };
}

describe('whether the browser knows a zone', () => {
    it.each([
        ['Europe/Berlin', true],
        ['America/Argentina/Buenos_Aires', true],
        ['Europe/Berlinx', false],
        ['', false],
    ])('checks %s twice with one formatter', async (name, isKnown) => {
        const { isZone, made } = await countingFormatters();

        expect([isZone(name), isZone(name)]).toEqual([isKnown, isKnown]);
        expect(made()).toBe(1);
    });
});
