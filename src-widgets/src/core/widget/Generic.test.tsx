/**
 * The instance `getWidgetInfo` every widget class inherits from `Generic`.
 *
 * @module core/widget/Generic.test
 * @remarks
 * The seam is what vis-2 does with it: `VisRxWidget`'s constructor calls `this.getWidgetInfo()`
 * and its own method throws (Vis/visRxWidget.tsx:175, :1316). The hoisted host keeps those two
 * traits, so a class that is reached too late or not at all fails here with the host's error.
 */

import { describe, expect, it, vi } from 'vitest';

const host = vi.hoisted(() => {
    const infoReadInConstructor: { id: string }[] = [];

    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static getI18nPrefix(): string {
            return '';
        }

        static t(key: string): string {
            return key;
        }

        constructor() {
            infoReadInConstructor.push(this.getWidgetInfo());
        }

        // eslint-disable-next-line class-methods-use-this
        getWidgetInfo(): { id: string } {
            throw new Error('not implemented');
        }
    };

    return { infoReadInConstructor };
});

import type { RxWidgetInfo } from '@iobroker/types-vis-2';
import CheckboxCollectionWidget from '@/widgets/collection/CheckboxCollectionWidget/CheckboxCollectionWidget';
import Generic from './Generic';

class FirstWidget extends Generic<Record<string, unknown>> {
    static getWidgetInfo(): RxWidgetInfo {
        return { id: 'tplFirst' } as RxWidgetInfo;
    }
}

class SecondWidget extends Generic<Record<string, unknown>> {
    static getWidgetInfo(): RxWidgetInfo {
        return { id: 'tplSecond' } as RxWidgetInfo;
    }
}

describe('Generic: getWidgetInfo of an instance', () => {
    it('returns the static of the class of the instance', () => {
        expect(new FirstWidget({} as never).getWidgetInfo().id).toBe('tplFirst');
        expect(new SecondWidget({} as never).getWidgetInfo().id).toBe('tplSecond');
    });

    it("already answers the host's constructor", () => {
        host.infoReadInConstructor.length = 0;

        new FirstWidget({} as never);
        new SecondWidget({} as never);

        expect(host.infoReadInConstructor.map(info => info.id)).toEqual(['tplFirst', 'tplSecond']);
    });

    it('serves a real widget class that declares only the static', () => {
        expect(new CheckboxCollectionWidget({} as never).getWidgetInfo().id).toBe('tplCheckboxCollectionWidget');
    });
});

describe('Generic: setValue hands back the socket answer (ADR-0144 Nr. 5)', () => {
    const withSocket = (setState: (...args: unknown[]) => Promise<void>): FirstWidget => {
        const widget = new FirstWidget({} as never);
        (widget as unknown as { props: unknown }).props = { context: { socket: { setState } } };
        return widget;
    };

    it('returns the answer of an accepted write, sent with ack false', async () => {
        const setState = vi.fn(() => Promise.resolve());
        const answer = withSocket(setState).setValue('adapter.0.a', 5);

        await expect(answer).resolves.toBeUndefined();
        expect(setState).toHaveBeenCalledWith('adapter.0.a', 5, false);
    });

    it('rejects with the socket and still logs the rejection', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const answer = withSocket(() => Promise.reject(new Error('permissionError'))).setValue('adapter.0.a', 5);

        await expect(answer).rejects.toThrow('permissionError');
        expect(error).toHaveBeenCalledWith('Cannot set state adapter.0.a: Error: permissionError');
        error.mockRestore();
    });

    it('sends nothing and returns nothing without an id', () => {
        const setState = vi.fn(() => Promise.resolve());
        const widget = withSocket(setState);

        expect(widget.setValue('', 5)).toBeUndefined();
        expect(widget.setValue('nothing_selected', 5)).toBeUndefined();
        expect(setState).not.toHaveBeenCalled();
    });
});
