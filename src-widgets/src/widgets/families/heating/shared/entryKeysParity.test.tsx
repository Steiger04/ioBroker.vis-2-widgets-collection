/**
 * The keys of a house type's list entry against what is written for it (ADR-0121 Nachtrag
 * 2026-11-29): the keys a renumbering moves (`entryKeysOf`, through the type's list declaration)
 * are exactly the keys the binding fields of entry n and the pick of its main Bedeutung write — a
 * new key that a renumbering would leave behind shows here.
 *
 * @module widgets/families/heating/shared/entryKeysParity.test
 * @remarks
 * Pure functions at their interface: the binding block of entry n (`heatingBindingFields`), the
 * pick mirrors the Lese-Naht reads (`oidPickFieldsOf`: the object, the derivation's keys) and the
 * patch of real main picks over the heating test devices (`mainPickPatchAsync`). In the dom
 * project: the type's field module pulls the panel components.
 */
import { describe, expect, it } from 'vitest';

import type { Connection } from '@iobroker/gui-components';

import { oidPickFieldsOf } from '@/core/fields/pickedWidgetData';
import {
    ANLAGE_WTH2,
    HEATING_TEST_PREFIX,
    heatingTestDevices,
    NEUTRAL_DEVICE,
    NEUTRAL_MAINTENANCE_DEVICE,
} from '@/testing/heatingTestDevices';
import { heatingBindingFields } from './bindingFields';
import { FLOOR_HEATING_ENTRIES } from '@/widgets/families/heating/HeatingFloorCollectionWidget/floorHeatingFields';
import { mainPickPatchAsync } from './mainPickPrefill';
import { ROOM_OVERVIEW_ENTRIES } from '@/widgets/families/heating/HeatingRoomOverviewCollectionWidget/roomOverviewFields';
import { SERVICE_MESSAGES_ENTRIES } from './serviceMessagesFields';

import type { EntryListDeclaration } from './entryListShape';

describe('entry keys — parity with what the binding fields and the pick write for entry n', () => {
    /** A fake object database over the heating test devices. */
    const socket = ((objects: Record<string, ioBroker.Object>) =>
        ({
            getObject: (id: string): Promise<unknown> => Promise.resolve(objects[id]),
            getObjectView: (start: string, end: string, type: string): Promise<unknown> =>
                Promise.resolve(
                    Object.fromEntries(
                        Object.entries(objects).filter(
                            ([id, object]) => object.type === type && id >= start && id <= end,
                        ),
                    ),
                ),
        }) as unknown as Connection)(heatingTestDevices().objects);

    /** Main picks that prefill the most Bedeutungen: the neutral device and the installation's WTH-2. */
    const MAIN_PICKS = [
        `${HEATING_TEST_PREFIX}${NEUTRAL_DEVICE.binding.soll}`,
        `${HEATING_TEST_PREFIX}${ANLAGE_WTH2.id}.1.SET_POINT_TEMPERATURE`,
    ];

    /**
     * Every key written for entry n: the data fields of its binding block, what each id field's
     * pick stores (its object, its derivation's keys) and the patches of real main picks.
     */
    const writtenKeysOf = async (
        declaration: EntryListDeclaration<unknown>,
        n: number,
        mainPicks: readonly string[] = MAIN_PICKS,
    ): Promise<string[]> => {
        const fields = heatingBindingFields(declaration.subset, n);
        const keys = new Set<string>();
        for (const field of fields) {
            if ((field as { type?: string }).type !== 'custom' && field.name) {
                keys.add(field.name);
            }
        }
        for (const pick of oidPickFieldsOf([{ name: 'binding', fields }])) {
            keys.add(`${pick.name}Object`);
            pick.pickDerivation?.keys.forEach(key => keys.add(key));
        }
        for (const id of mainPicks) {
            const { patch } = await mainPickPatchAsync(socket, declaration.subset, {}, id, n);
            Object.keys(patch).forEach(key => keys.add(key));
        }
        return [...keys];
    };

    /** The keys written but not moved with the entry, and those moved but never written. */
    const parityGap = (
        entryKeys: readonly string[],
        written: readonly string[],
    ): { readonly missing: string[]; readonly extra: string[] } => ({
        missing: written.filter(key => !entryKeys.includes(key)).sort(),
        extra: entryKeys.filter(key => !written.includes(key)).sort(),
    });

    it.each<[string, EntryListDeclaration]>([
        ['Raumübersicht', ROOM_OVERVIEW_ENTRIES],
        ['Fußbodenheizung', FLOOR_HEATING_ENTRIES],
    ])('the %s moves exactly the keys its entry 3 is written with', async (_type, declaration) => {
        const written = await writtenKeysOf(declaration, 3);

        expect(parityGap(declaration.list.keysOf(3), written)).toEqual({ missing: [], extra: [] });
        // The pick reached the entry: its numbered object and a prefilled Bedeutung are among them.
        expect(written).toEqual(expect.arrayContaining(['soll3Object', 'ist3', 'betriebsart3Zuordnung']));
    });

    it('the Servicemeldungen move exactly the keys their device 3 is written with', async () => {
        // Main picks of the device: the maintenance device's and the installation WTH-2's reachability.
        const written = await writtenKeysOf(SERVICE_MESSAGES_ENTRIES, 3, [
            `${HEATING_TEST_PREFIX}${NEUTRAL_MAINTENANCE_DEVICE.binding.erreichbarkeit}`,
            `${HEATING_TEST_PREFIX}${ANLAGE_WTH2.id}.0.UNREACH`,
        ]);

        expect(parityGap(SERVICE_MESSAGES_ENTRIES.list.keysOf(3), written)).toEqual({ missing: [], extra: [] });
        expect(written).toEqual(
            expect.arrayContaining(['erreichbarkeit3Object', 'erreichbarkeit3Zuordnung', 'batterieSchwach3']),
        );
    });

    it('finds a binding key the entry keys leave out (it would stay behind on a renumbering)', async () => {
        const written = await writtenKeysOf(ROOM_OVERVIEW_ENTRIES, 3);
        const lacking = ROOM_OVERVIEW_ENTRIES.list.keysOf(3).filter(key => key !== 'unterzeile3');

        expect(parityGap(lacking, written)).toEqual({ missing: ['unterzeile3'], extra: [] });
    });
});
