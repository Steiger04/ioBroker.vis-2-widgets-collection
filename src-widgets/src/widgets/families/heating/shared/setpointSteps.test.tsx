/**
 * The ± pair of a Heizzone with the write of its set-point, for the entry number its
 * Heizzonen-Lesung is bound to (ADR-0120: one Sollwert-Geber; ADR-0121). The steps themselves
 * (limits, scale, lock) are pinned at the Raumthermostat's actions and widget seam.
 *
 * @module widgets/families/heating/shared/setpointSteps.test
 * @remarks
 * A probe draws the pair inside the real CollectionProvider over a scene; the write chain's
 * debounce passes on real timers.
 */
import { act, useContext, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { CollectionContext } from '@/components/CollectionProvider';
import { collectionScene, testScopedMount } from '@/testing/collectionScene';
import { setpointSteps, stepSetpoint, useSetpointWrite } from './setpointSteps';
import { SetpointStepButton } from './SetpointStepButton';
import { readZone, type StateValues } from './zoneReading';

import type { WidgetData } from '@iobroker/types-vis-2';

const mountBody = testScopedMount();

/** The set-point object as a pick stores it. */
const object = (id: string): Record<string, unknown> => ({
    _id: id,
    type: 'number',
    unit: '°C',
    write: true,
    minValue: 5,
    maxValue: 30,
});

/** The unnumbered set-point and the one of entry 2. */
const DATA = {
    soll: 'dev.0.room.setpoint',
    sollObject: object('dev.0.room.setpoint'),
    soll2: 'dev.0.e2.setpoint',
    soll2Object: object('dev.0.e2.setpoint'),
};

/** Lets the write chain's debounce (300 ms) pass. */
const debounced = (): Promise<void> => act(() => new Promise<void>(resolve => setTimeout(resolve, 350)));

/** A probe drawing the ± pair of one entry, as a house type draws it. */
const pairOf = (entry?: number) =>
    function Pair(): ReactElement | null {
        const { widget, values } = useContext(CollectionContext) as unknown as {
            widget: { data: WidgetData };
            values: StateValues;
        };
        const zone = readZone(widget.data, values, entry);
        const write = useSetpointWrite(zone);
        const steps = setpointSteps(zone);
        if (!steps) {
            return null;
        }
        return (
            <>
                {(['down', 'up'] as const).map(direction => (
                    <SetpointStepButton
                        key={direction}
                        direction={direction}
                        size={40}
                        iconSize={20}
                        disabled={steps[direction].locked}
                        onClick={() => stepSetpoint(steps, write, direction)}
                    />
                ))}
            </>
        );
    };

/** The ± button of a direction. */
const stepButton = (container: HTMLElement, direction: 'down' | 'up'): HTMLButtonElement =>
    container.querySelector<HTMLButtonElement>(`[data-heating-step="${direction}"]`)!;

describe('the entry number', () => {
    it('steps the set-point of entry 2 and writes `soll2`, never the unnumbered one', async () => {
        const scene = collectionScene('setpoint-steps', DATA, 19, 'dev.0.e2.setpoint');
        const { container, setValue } = mountBody(pairOf(2), scene);

        act(() => stepButton(container, 'up').click());
        await debounced();
        expect(setValue.mock.calls).toEqual([['dev.0.e2.setpoint', 19.5]]);
    });

    it('locks ± while the set-point of entry 2 has not reported', () => {
        const scene = collectionScene('setpoint-steps', DATA, 19, 'dev.0.room.setpoint');
        const { container } = mountBody(pairOf(2), scene);

        expect(stepButton(container, 'down').disabled).toBe(true);
        expect(stepButton(container, 'up').disabled).toBe(true);
    });

    it('writes the unnumbered set-point without a number, as before', async () => {
        const scene = collectionScene('setpoint-steps', DATA, 19, 'dev.0.room.setpoint');
        const { container, setValue } = mountBody(pairOf(), scene);

        act(() => stepButton(container, 'down').click());
        await debounced();
        expect(setValue.mock.calls).toEqual([['dev.0.room.setpoint', 18.5]]);
    });
});
