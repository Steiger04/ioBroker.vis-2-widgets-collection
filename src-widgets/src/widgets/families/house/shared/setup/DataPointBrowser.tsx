/**
 * The browser of ioBroker's data points, as „Haus einrichten“ opens it.
 *
 * @module widgets/families/house/shared/setup/DataPointBrowser
 */
import { SelectID, type Connection } from '@iobroker/gui-components';
import type { VisTheme } from '@iobroker/types-vis-2';
import type { ReactElement } from 'react';

/** Props of {@link DataPointBrowser}. */
export interface DataPointBrowserProps {
    readonly connection: Connection;
    /** The theme of the editor. */
    readonly theme: VisTheme;
    /** The data point chosen so far; empty without one. */
    readonly oid: string;
    /** What is chosen, as its title. */
    readonly title: string;
    readonly onClose: () => void;
    /** Takes another data point, with what its object says of it: `undefined` where it could not be read. */
    readonly onChoose: (oid: string, common: ioBroker.StateCommon | undefined) => void;
}

/**
 * The browser.
 *
 * @param props - Component props, see {@link DataPointBrowserProps}.
 * @param props.connection - The host's connection.
 * @param props.theme - The theme of the editor.
 * @param props.oid - The data point chosen so far.
 * @param props.title - Its title.
 * @param props.onClose - Closes it.
 * @param props.onChoose - Takes another data point.
 * @returns The browser.
 */
export default function DataPointBrowser({
    connection,
    theme,
    oid,
    title,
    onClose,
    onChoose,
}: DataPointBrowserProps): ReactElement {
    const choose = async (chosen: string): Promise<void> => {
        if (chosen && chosen !== oid) {
            const object = await connection.getObject(chosen).catch(() => null);
            onChoose(chosen, object?.common as ioBroker.StateCommon | undefined);
        }
    };
    return (
        <SelectID
            socket={connection}
            theme={theme}
            themeType={theme.palette.mode === 'dark' ? 'dark' : 'light'}
            selected={oid}
            title={title}
            onClose={onClose}
            onOk={selected => {
                onClose();
                void choose(typeof selected === 'string' ? selected : (selected?.[0] ?? ''));
            }}
        />
    );
}
