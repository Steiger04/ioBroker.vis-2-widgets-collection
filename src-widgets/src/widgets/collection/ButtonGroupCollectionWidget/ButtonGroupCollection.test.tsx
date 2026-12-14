/**
 * ButtonGroupCollection — the wiring, rendered.
 *
 * @module widgets/ButtonGroupCollection.test
 * @remarks
 * DOM contract of the renderer on the preview context (the Checkbox pattern):
 * one toggle button per resolved state, the state matching the OID value
 * selected (and given the active treatment — also across a blank state row,
 * CONTEXT "Feldnummer"), a click writing the optimistic patch through setState,
 * and the read-only guard disabling the group. The presentation chrome itself is
 * pinned in chrome.test.ts as pure data — these tests only cover the wiring.
 */
import { describe, expect, it } from 'vitest';

import { act } from 'react';

import { collectionScene, mountCollectionBody, type MountedCollectionBody } from '@/testing/collectionScene';
import { VALUE_NOT_CHANGED_TIMESTAMP } from '@/core/util/constants';
import buttonGroupFields from './buttonGroupFields';
import { readWidgetData } from '@/testing/widgetReading';
import ButtonGroupCollection from './ButtonGroupCollection';
import type { PreviewScene } from '@/preview/types';

const OID = 'demo.0.mode';

const scene = (data: Record<string, unknown> = {}, status: unknown = 1): PreviewScene =>
    collectionScene(
        'button-group-test',
        {
            oid: OID,
            oidObject: { _id: OID, type: 'number' },
            values_count: 2,
            value1: '0',
            alias1: 'OFF',
            value2: '1',
            alias2: 'ON',
            ...data,
        },
        status,
    );

const mountGroup = (currentScene: PreviewScene): MountedCollectionBody =>
    mountCollectionBody(ButtonGroupCollection, currentScene);

describe('ButtonGroupCollection wiring', () => {
    it('renders one toggle button per state, labelled by the alias', () => {
        const { container } = mountGroup(scene());

        const buttons = container.querySelectorAll('.MuiToggleButton-root');
        expect(buttons.length).toBe(2);
        expect(container.textContent).toContain('OFF');
        expect(container.textContent).toContain('ON');
    });

    it('labels a button by the value with its unit when the alias holds only spaces', () => {
        const { container } = mountGroup(scene({ oidObject: { _id: OID, type: 'number', unit: '%' }, alias2: '  ' }));

        const labels = Array.from(container.querySelectorAll('.MuiToggleButton-root')).map(
            button => button.textContent,
        );
        expect(labels).toEqual(['OFF', '1%']);
    });

    it('selects the state matching the OID value', () => {
        const { container } = mountGroup(scene());

        const selected = container.querySelector('.MuiToggleButton-root.Mui-selected');
        expect(selected?.textContent).toContain('ON');
    });

    it('gives the active treatment to the button of the matching state across a blank state row', () => {
        // value2 blank: the buttons are OFF (field 1) and BOOST (field 3) — BOOST sits at
        // list position 1. Value 2 matches BOOST.
        const gradient = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
        const { container } = mountGroup(
            scene(
                {
                    values_count: 3,
                    value2: '',
                    value3: '2',
                    alias3: 'BOOST',
                    background1: gradient,
                    background3: gradient,
                },
                2,
            ),
        );

        // A gradient button's active treatment is the opacity dim (Button-Group-Chrome).
        const dimmed = Array.from(container.querySelectorAll<HTMLElement>('.MuiToggleButton-root'))
            .filter(button => getComputedStyle(button).filter === 'opacity(80%)')
            .map(button => button.textContent);
        expect(dimmed).toEqual(['BOOST']);
    });

    it('gives the active treatment to every duplicate of the matching state (Aktiver Zustand)', () => {
        // value1 and value3 share the value 1: both are active, as both are selected.
        const gradient = 'linear-gradient(90deg, #ff0000 0%, #0000ff 100%)';
        const { container } = mountGroup(
            scene(
                {
                    values_count: 3,
                    value1: '1',
                    alias1: 'ON-A',
                    value2: '0',
                    alias2: 'OFF',
                    value3: '1',
                    alias3: 'ON-B',
                    background1: gradient,
                    background2: gradient,
                    background3: gradient,
                },
                1,
            ),
        );

        const buttons = Array.from(container.querySelectorAll<HTMLElement>('.MuiToggleButton-root'));
        const dimmed = buttons
            .filter(button => getComputedStyle(button).filter === 'opacity(80%)')
            .map(button => button.textContent);
        const selected = buttons
            .filter(button => button.classList.contains('Mui-selected'))
            .map(button => button.textContent);
        expect({ dimmed, selected }).toEqual({ dimmed: ['ON-A', 'ON-B'], selected: ['ON-A', 'ON-B'] });
    });

    it('writes the clicked state value as the optimistic patch (val + lc sentinel)', () => {
        const { container, setState } = mountGroup(scene());

        const [offButton] = container.querySelectorAll('.MuiToggleButton-root');
        act(() => {
            offButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        });

        expect(setState).toHaveBeenCalledTimes(1);
        const updater = setState.mock.calls[0][0] as (prev: { values: Record<string, unknown> }) => {
            values: Record<string, unknown>;
        };
        const next = updater({ values: {} });
        expect(next.values[`${OID}.val`]).toBe(0);
        expect(next.values[`${OID}.lc`]).toBe(VALUE_NOT_CHANGED_TIMESTAMP);
    });

    it.each([
        ['onlyDisplay', { onlyDisplay: true }],
        // The lock follows the bound object — no root `write` copy here.
        ['a non-writable bound object (write === false)', { oidObject: { _id: OID, type: 'number', write: false } }],
    ])('disables the buttons for %s (Sperre)', (_case, data) => {
        const { container } = mountGroup(scene(data));

        // MUI disables the toggle buttons via context; the group root div carries no class.
        expect(container.querySelector('.MuiToggleButton-root.Mui-disabled')).not.toBeNull();
    });
});

describe('ButtonGroupCollection orientation', () => {
    // The vis-2 select offers only horizontal and vertical: null and '' come from raw data (the
    // assistant) or a binding. The widget reads both like the unset field, its default horizontal
    // (widgets/collection/ButtonGroupCollectionWidget/buttonGroupFields: emptiedReadsUnset); the body is mounted over the data as read.
    it.each([
        ['stored as null', null, undefined],
        ['stored empty', '', undefined],
        ['bound to an empty text', '', '{0_userdata.0.orientation}'],
    ])('reads an orientation %s like the unset field', (_case, value, binding) => {
        const read = (buttonGroupOrientation: unknown, stored?: unknown): Record<string, unknown> =>
            readWidgetData(
                buttonGroupFields(),
                { buttonGroupOrientation },
                stored === undefined ? undefined : { buttonGroupOrientation: stored },
            );
        const unset = mountGroup(scene(read(undefined))).container.innerHTML;

        expect(mountGroup(scene(read(value, binding))).container.innerHTML).toBe(unset);
    });
});
