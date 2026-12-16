/**
 * The preview of „Haus einrichten“ with widgets that operate: it switches between them, and nothing they do
 * reaches a device (guard rail of the family: the window writes the device list alone).
 */
import { useContext, act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('./housePreviews', () => ({
    HOUSE_PREVIEWS: ['first', 'second'].map(id => ({
        id,
        label: `house_setup_${id === 'first' ? 'light' : 'window'}`,
        size: { width: 320, height: 240 },
        Content: () => <Operating name={id} />,
    })),
}));

import { CollectionContext } from '@/core/state/CollectionContext';
import { DEMO_HOUSE, HouseServer, settled } from '@/testing/houseScene';
import { speak } from '@/testing/hostLanguage';
import { createTestRoot } from '@/testing/testRoots';
import { Theme, type Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import HousePreview from './HousePreview';

/** What a widget that switches a lamp does, on every way there is. */
function Operating({ name }: { name: string }): React.JSX.Element {
    const { socket, setValue } = useContext(CollectionContext);
    return (
        <button
            data-operating={name}
            onClick={() => {
                void Promise.resolve(socket.setState('demo.0.lantern', false)).catch(() => undefined);
                void setValue('demo.0.lantern', false);
            }}
        />
    );
}

beforeEach(() => speak('en'));

it('switches between the widgets, and none of them writes', async () => {
    const server = new HouseServer();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createTestRoot(container);
    act(() =>
        root.render(
            <HousePreview
                connection={server.connection as unknown as Connection}
                theme={Theme('dark') as unknown as VisTheme}
                house={{ kind: 'list', list: DEMO_HOUSE, newer: false, dropped: 0 }}
            />,
        ),
    );
    await settled();
    const operating = (): HTMLElement => container.querySelector('[data-operating]')!;
    const [first, second] = container.querySelectorAll<HTMLElement>('[role="group"] button');

    expect(operating().dataset.operating).toBe('first');
    act(() => operating().click());
    act(() => second.click());
    expect(operating().dataset.operating).toBe('second');
    expect([first, second].map(one => one.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    act(() => operating().click());
    await settled();

    expect(server.writes).toEqual([]);
});
