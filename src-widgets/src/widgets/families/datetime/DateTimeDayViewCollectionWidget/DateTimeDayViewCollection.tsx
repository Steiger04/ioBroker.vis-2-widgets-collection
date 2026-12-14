/**
 * Uhr und Tagesblick renderer.
 *
 * @module widgets/families/datetime/DateTimeDayViewCollectionWidget/DateTimeDayViewCollection
 * @remarks
 * The body inside the Collection frame: the frame draws the card and its general lines `header` and
 * `footer` without a main OID (`useData('')`), no corner icon; everything else is the content
 * (`DayViewContent`). Without anything bound there is a time to show, so it never needs a notice.
 */
import { useContext, type ReactElement } from 'react';

import CollectionBase from '@/core/widget/CollectionBase';
import { CollectionContext } from '@/core/state/CollectionContext';
import useData from '@/core/state/useData';
import { useSkySurface } from './useSkySurface';
import type { DateTimeDayViewCollectionContextProps } from '@/types';
import DayViewContent, { type DayViewHost } from './DayViewContent';

/**
 * The Tagesblick in its frame.
 *
 * @param host - See {@link DayViewHost}.
 * @returns The frame with the content.
 */
function DateTimeDayViewCollection(host: DayViewHost): ReactElement {
    const { data } = useData('');
    const { widget } = useContext(CollectionContext) as DateTimeDayViewCollectionContextProps;
    const { sky, reader } = useSkySurface(widget.data.sonnendarstellung === 'himmel', data.textColorCm);

    return (
        <>
            {reader}
            <CollectionBase
                data={data}
                cornerIcon={false}
                surface={sky}
            >
                <DayViewContent
                    {...host}
                    sky={sky}
                    textColor={data.textColorCm}
                />
            </CollectionBase>
        </>
    );
}

export default DateTimeDayViewCollection;
