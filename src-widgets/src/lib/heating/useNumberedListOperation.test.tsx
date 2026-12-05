/**
 * The list operation at its interface: lock, the patch per edit, the focus target after an edit and
 * the multi-pick guard — the same for every Nummernliste of the panel (ADR-0121 Nachtrag
 * 2026-11-29, K1).
 *
 * @module lib/heating/useNumberedListOperation.test
 * @remarks
 * A small list drawn with the operation's shared buttons: per shown entry a remove that takes the
 * focus, an add, a clone, a move. The host plays vis-2's custom-field branch (a patch goes into every
 * widget, `null` deletes the key). Observed: the patches written, the stored widgets, the disabled
 * buttons and `document.activeElement`. The expected patches are written out by hand.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
    (window as unknown as { visRxWidget: unknown }).visRxWidget = class {
        static t(key: string): string {
            return key;
        }
    };
});

import { act, useEffect, useRef, useState } from 'react';
import type React from 'react';

import type { WidgetData } from '@iobroker/types-vis-2';

import { renderComponent, type RenderComponentHandle } from '../testing/testHarness';
import { EditButton } from '../widgetFamily/panelParts';
import { useNumberedListOperation, type NumberedListOperation } from '../widgetFamily/useNumberedListOperation';

import type { NumberedList, NumberedListEdit } from '../widgetFamily/numberedList';

/** A list of up to four entries `a{n}`, counted by `n`; `z{n}` is no key of an entry. */
const LIST: NumberedList = { counter: 'n', max: 4, keysOf: n => [`a${n}`] };

/** Three entries x, y, z. */
const THREE: WidgetData = { n: 3, a1: 'x', a2: 'y', a3: 'z' };

type HostProps = {
    widgets: WidgetData[];
    locked?: boolean;
    /** Shows only the entries whose value is not `hidden`. */
    filtered?: boolean;
    addedEntry?: (entry: number) => WidgetData;
};

/** Every patch written. */
let patches: WidgetData[];
/** The stored widgets after the last patch. */
let stored: WidgetData[];
/** The operation of the last render. */
let operation: NumberedListOperation;

/** Applies a vis-2 patch: `null` deletes, every other value is set. */
const applied = (data: WidgetData, patch: WidgetData): WidgetData => {
    const next = { ...data };
    for (const [key, value] of Object.entries(patch)) {
        if (value === null) {
            delete next[key];
        } else {
            next[key] = value;
        }
    }
    return next;
};

function Host({ widgets: initial, locked, filtered, addedEntry }: HostProps): React.JSX.Element {
    const [widgets, setWidgets] = useState(initial);
    const first = widgets[0];
    const count = Number(first.n ?? 0);
    const shown = Array.from({ length: count }, (_, i) => i + 1).filter(
        entry => !filtered || first[`a${entry}`] !== 'hidden',
    );
    const listRef = useRef<HTMLDivElement>(null);
    const current = useNumberedListOperation({
        list: LIST,
        listRef,
        widgets,
        locked,
        shown,
        addedEntry,
        onDataChange: patch => {
            patches.push(patch);
            setWidgets(previous => previous.map(one => applied(one, patch)));
        },
    });
    useEffect(() => {
        stored = widgets;
        operation = current;
    });
    const edit = (label: string, one: NumberedListEdit, rowFocus?: boolean): React.JSX.Element => (
        <EditButton
            key={label}
            operation={current}
            edit={one}
            label={label}
            rowFocus={rowFocus}
        >
            {label}
        </EditButton>
    );
    return (
        <div
            data-list
            ref={listRef}
            tabIndex={-1}
        >
            {shown.map(entry => edit(`remove ${String(first[`a${entry}`])}`, { kind: 'remove', entry }, true))}
            {edit('add', { kind: 'add' })}
            {edit('clone 2', { kind: 'clone', entry: 2 })}
            {edit('down 1', { kind: 'move', entry: 1, to: 2 })}
        </div>
    );
}

let handle: RenderComponentHandle<HostProps> | undefined;

const mount = (props: HostProps): HTMLElement => {
    handle = renderComponent(Host, props);
    return handle.container;
};

const button = (container: HTMLElement, label: string): HTMLButtonElement => {
    const found = container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    if (!found) {
        throw new Error(`no button ${label}`);
    }
    return found;
};

const click = (element: HTMLElement): void => {
    act(() => element.click());
};

/** Where the focus is: the label of the focused button, `list`, or `elsewhere`. */
const focus = (container: HTMLElement): string => {
    const active = document.activeElement;
    if (active === container.querySelector('[data-list]')) {
        return 'list';
    }
    return active instanceof HTMLButtonElement ? (active.getAttribute('aria-label') ?? '') : 'elsewhere';
};

beforeEach(() => {
    patches = [];
});

afterEach(() => {
    handle?.unmount();
    handle = undefined;
});

/** One edit: the widget, the button, the patch it writes and where the focus goes. */
interface EditCase {
    readonly name: string;
    readonly data: WidgetData;
    readonly click: string;
    readonly patch: WidgetData;
    readonly focus: string;
    readonly filtered?: boolean;
}

const EDITS: readonly EditCase[] = [
    { name: 'add', data: THREE, click: 'add', patch: { n: 4, a4: null }, focus: 'list' },
    { name: 'clone', data: THREE, click: 'clone 2', patch: { n: 4, a3: 'y', a4: 'z' }, focus: 'list' },
    { name: 'move', data: THREE, click: 'down 1', patch: { n: 3, a1: 'y', a2: 'x' }, focus: 'list' },
    {
        name: 'remove the first: the following row',
        data: THREE,
        click: 'remove x',
        patch: { n: 2, a1: 'y', a2: 'z', a3: null },
        focus: 'remove y',
    },
    {
        name: 'remove the last: the previous row',
        data: THREE,
        click: 'remove z',
        patch: { n: 2, a3: null },
        focus: 'remove y',
    },
    {
        name: 'remove the only one: the list',
        data: { n: 1, a1: 'x' },
        click: 'remove x',
        patch: { n: 0, a1: null },
        focus: 'list',
    },
    {
        name: 'remove in a filtered list: the following shown row',
        data: { n: 4, a1: 'x', a2: 'hidden', a3: 'y', a4: 'z' },
        filtered: true,
        click: 'remove x',
        patch: { n: 3, a1: 'hidden', a2: 'y', a3: 'z', a4: null },
        focus: 'remove y',
    },
];

describe('list operation — the patch and the focus target of every edit', () => {
    it.each(EDITS)('$name', ({ data, click: label, patch, focus: target, filtered }) => {
        const container = mount({ widgets: [data], filtered });

        click(button(container, label));

        expect(patches).toEqual([patch]);
        expect(focus(container)).toBe(target);
    });

    it('gives an added entry what the list adds with it, in the same patch', () => {
        const container = mount({ widgets: [THREE], addedEntry: entry => ({ [`z${entry}`]: 7 }) });

        click(button(container, 'add'));

        expect(patches).toEqual([{ n: 4, a4: null, z4: 7 }]);
    });

    it('refuses an add at the limit', () => {
        const container = mount({ widgets: [{ ...THREE, n: 4, a4: 'w' }] });

        expect(button(container, 'add').disabled).toBe(true);
        expect(operation.patchOf({ kind: 'add' })).toBeNull();
    });
});

/** One lock: the selected widgets, an outside lock, and whether the list differs and locks. */
interface LockCase {
    readonly name: string;
    readonly widgets: WidgetData[];
    readonly locked?: boolean;
    readonly differs: boolean;
    readonly locks: boolean;
}

const LOCKS: readonly LockCase[] = [
    { name: 'one widget', widgets: [THREE], differs: false, locks: false },
    {
        name: 'widgets with the same list, other keys apart',
        widgets: [THREE, { ...THREE, z1: 5 }],
        differs: false,
        locks: false,
    },
    { name: 'widgets with different lists', widgets: [THREE, { ...THREE, a2: 'q' }], differs: true, locks: true },
    { name: 'an outside lock', widgets: [THREE], locked: true, differs: false, locks: true },
];

describe('list operation — the lock', () => {
    it.each(LOCKS)('$name', ({ widgets, locked, differs, locks }) => {
        const container = mount({ widgets, locked });

        expect(operation.differs).toBe(differs);
        for (const label of ['remove x', 'add', 'clone 2', 'down 1']) {
            expect(button(container, label).disabled, label).toBe(locks);
        }
    });

    it('writes nothing while locked', () => {
        mount({ widgets: [THREE, { ...THREE, a2: 'q' }] });

        act(() => {
            operation.run({ kind: 'remove', entry: 1 });
        });

        expect(patches).toEqual([]);
    });

    it('writes one patch into every widget while their lists agree', () => {
        const container = mount({ widgets: [THREE, { ...THREE, z1: 5 }] });

        click(button(container, 'remove x'));

        expect(stored).toEqual([
            { n: 2, a1: 'y', a2: 'z' },
            { n: 2, a1: 'y', a2: 'z', z1: 5 },
        ]);
    });
});

describe('list operation — the multi-pick guard', () => {
    it('takes no edit and no second pick while a pick is computed; the pick writes and hands the focus to the list', async () => {
        const container = mount({ widgets: [THREE] });
        let finish: (patch: WidgetData) => void = () => undefined;
        const second = vi.fn(() => Promise.resolve());

        let running: Promise<void> = Promise.resolve();
        act(() => {
            running = operation.pick(
                () =>
                    new Promise<void>(resolve => {
                        finish = patch => {
                            operation.write(patch);
                            resolve();
                        };
                    }),
            );
        });
        act(() => {
            operation.run({ kind: 'add' });
            void operation.pick(second);
        });

        expect(patches).toEqual([]);
        expect(second).not.toHaveBeenCalled();

        await act(async () => {
            finish({ n: 4, a4: 'w' });
            await running;
        });

        expect(patches).toEqual([{ n: 4, a4: 'w' }]);
        expect(focus(container)).toBe('list');

        click(button(container, 'add'));
        expect(patches).toHaveLength(1);
        expect(button(container, 'add').disabled).toBe(true);
    });

    it('writes a patch beside the edits only while no pick is computed, without moving the focus', async () => {
        const container = mount({ widgets: [THREE] });
        let finish: () => void = () => undefined;

        let running: Promise<void> = Promise.resolve();
        act(() => {
            running = operation.pick(() => new Promise<void>(resolve => (finish = resolve)));
        });
        act(() => operation.update({ z1: 5 }));

        expect(patches).toEqual([]);

        await act(async () => {
            finish();
            await running;
        });
        button(container, 'add').focus();
        act(() => operation.update({ z1: 5 }));

        expect(patches).toEqual([{ z1: 5 }]);
        expect(focus(container)).toBe('add');
    });
});
