/**
 * Weltzeit renderer.
 *
 * @module widgets/families/datetime/DateTimeWorldClockCollectionWidget/DateTimeWorldClockCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and `footer`
 * without a main OID (`useData('')`), no corner icon; everything else is the content (`WorldClockContent`).
 */
import type { ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import useData from '@/core/state/useData';
import WorldClockContent, { type WorldClockHost } from './WorldClockContent';

/**
 * The Weltzeit in its frame.
 *
 * @param host - See {@link WorldClockHost}.
 * @returns The frame with the content.
 */
function DateTimeWorldClockCollection(host: WorldClockHost): ReactElement {
    const { data } = useData('');

    return (
        <CollectionBase
            data={data}
            cornerIcon={false}
        >
            <WorldClockContent {...host} />
        </CollectionBase>
    );
}

export default DateTimeWorldClockCollection;
