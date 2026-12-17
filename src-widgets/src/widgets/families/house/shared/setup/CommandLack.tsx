/**
 * Why the widgets do not give a command of a garden device, in „Haus einrichten“.
 *
 * @module widgets/families/house/shared/setup/CommandLack
 * @remarks
 * It comes from where the widgets take their commands (the Lage of the garden), so the window never promises what they do
 * not do.
 */
import type { Connection } from '@iobroker/gui-components';
import { useMemo, type ReactElement } from 'react';

import { InfoBox } from '@/core/ui/controls';
import { translate } from '@/core/util/translate';
import { HouseOfList, useHouse } from '../House';
import type { ListedDevice } from '../deviceList';
import type { Commanding, Lack } from '../gardenCommands';
import type { GardenDevice } from '../gardenDevices';
import type { GardenSituation } from '../gardenSituation';
import { EMPTY_HOUSE } from './houseDraft';

/** Props of {@link CommandLack}. */
export interface CommandLackProps {
    readonly device: GardenDevice;
    /** The devices of the list: one of them may be a lock on the same data point. */
    readonly devices: readonly ListedDevice[];
    readonly connection: Connection;
    /** The command, in a garden with nothing but the device. */
    readonly commandOf: (garden: GardenSituation) => Commanding | undefined;
    /** What is said of each reason; nothing where a field says it already. */
    readonly says: Readonly<Partial<Record<Lack, string>>>;
}

/** The reason in the house around it. */
function LackText({ commandOf, says }: Pick<CommandLackProps, 'commandOf' | 'says'>): ReactElement | null {
    const house = useHouse();
    const commanding = house.kind === 'list' ? commandOf(house.situation.garden) : undefined;
    const text = commanding && 'lacks' in commanding ? says[commanding.lacks] : undefined;
    return text ? (
        <InfoBox
            tone="warning"
            text={translate(text)}
        />
    ) : null;
}

/**
 * The reason.
 *
 * @param props - Component props, see {@link CommandLackProps}.
 * @param props.device - The device.
 * @param props.devices - The devices of the list.
 * @param props.connection - The host's connection.
 * @param props.commandOf - Takes the command from the garden.
 * @param props.says - What is said of each reason.
 * @returns The reason as a warning; nothing while the widgets give the command.
 */
export default function CommandLack({ device, devices, connection, commandOf, says }: CommandLackProps): ReactElement {
    const house = useMemo(
        () => ({
            kind: 'list' as const,
            list: { ...EMPTY_HOUSE, devices: [device, ...devices.filter(({ kind }) => kind === 'lock')] },
            newer: false,
            dropped: 0,
        }),
        [device, devices],
    );
    return (
        <HouseOfList
            connection={connection}
            list={house}
        >
            <LackText
                commandOf={commandOf}
                says={says}
            />
        </HouseOfList>
    );
}
