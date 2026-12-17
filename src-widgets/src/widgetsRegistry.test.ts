import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { RxWidgetInfo } from '@iobroker/types-vis-2';

import { loadWidgetClass } from '@/testing/loadWidgetClass';
import { DATETIME_SET } from '@/widgets/families/datetime/shared/datetimeSet';
import { HEATING_SET } from '@/widgets/families/heating/shared/heatingSet';
import { HOUSE_STATE_ID } from '@/widgets/families/house/shared/deviceList';
import { HOUSE_SET } from '@/widgets/families/house/shared/houseSet';
import {
    buildExposes,
    collectionWidgets,
    datetimeWidgets,
    familyWidgets,
    heatingWidgets,
    helpers,
    houseWidgets,
    widgets,
} from './widgetsRegistry';

// vitest is launched with cwd = src-widgets (npm scripts and CI all cd here
// first), so repo root is one level up and widget sources live under ./src.
const repoRoot = resolve(process.cwd(), '..');

// Where each set keeps its module folders below src/ (ADR-0146), written out by hand.
const SET_FOLDERS: [readonly string[], string][] = [
    [collectionWidgets, 'widgets/collection'],
    [heatingWidgets, 'widgets/families/heating'],
    [datetimeWidgets, 'widgets/families/datetime'],
    [houseWidgets, 'widgets/families/house'],
];
const setFolderOf = (name: string): string | undefined => SET_FOLDERS.find(([roster]) => roster.includes(name))?.[1];
const widgetSrc = (name: string): string => resolve(process.cwd(), 'src', setFolderOf(name) ?? '', name, `${name}.tsx`);

/** One entry of `common.visWidgets`: a collection of components out of one remote bundle. */
interface VisWidgetsEntry {
    i18n?: unknown;
    name: string;
    url: string;
    bundlerType?: string;
    components: string[];
}

/** One object the adapter declares. */
interface DeclaredObject {
    _id: string;
    type: string;
    common: Record<string, unknown>;
}

// io-package.json cannot import TypeScript, so it stays hand-written — this test
// is the gate that keeps its `components` arrays in sync with the canonical roster.
const ioPackage = JSON.parse(readFileSync(resolve(repoRoot, 'io-package.json'), 'utf8')) as {
    common: { visWidgets: Record<string, VisWidgetsEntry> };
    objects: DeclaredObject[];
    instanceObjects: DeclaredObject[];
};
const { visWidgets } = ioPackage.common;
const collectionEntry = visWidgets.vis2CollectionWidget;
const components = collectionEntry.components;

// The host loads every module by its MF expose key, and saved projects name the widgets by it:
// the keys are a published contract. Written out by hand (not derived from the roster), so a key
// that goes missing, comes in or changes fails here, whatever happens to folders and paths.
const PUBLISHED_EXPOSE_KEYS = [
    './StateCollectionWidget',
    './SliderCollectionWidget',
    './InputCollectionWidget',
    './ButtonGroupCollectionWidget',
    './SwitchCollectionWidget',
    './CheckboxCollectionWidget',
    './DialogCollectionWidget',
    './SelectCollectionWidget',
    './RadioGroupCollectionWidget',
    './GaugeCollectionWidget',
    './Light2CollectionWidget',
    './JsonTableCollectionWidget',
    './EchartsCollectionWidget',
    './ThemeConfigWizard',
    './HeatingThermostatCollectionWidget',
    './HeatingRoomOverviewCollectionWidget',
    './HeatingFloorCollectionWidget',
    './HeatingBoostHolidayCollectionWidget',
    './HeatingHistoryCollectionWidget',
    './HeatingDeviceStatusCollectionWidget',
    './HeatingServiceMessagesCollectionWidget',
    './DateTimeDayViewCollectionWidget',
    './DateTimeDayRingCollectionWidget',
    './DateTimePointsCollectionWidget',
    './DateTimeWorldClockCollectionWidget',
    './DateTimeCalendarCollectionWidget',
    './DateTimeAlarmCollectionWidget',
    './DateTimePeriodCollectionWidget',
    './DateTimeSunMoonCollectionWidget',
    './HouseOverviewCollectionWidget',
    './HouseOpenItemsCollectionWidget',
    './HouseLightTraceCollectionWidget',
    './HouseRoomCollectionWidget',
    './HouseFrontDoorCollectionWidget',
    './HouseGoodNightCollectionWidget',
    './HouseGardenCollectionWidget',
    './translations',
];

describe('widgetsRegistry', () => {
    it('exposes exactly the published keys, none missing, added or renamed', () => {
        expect(Object.keys(buildExposes()).sort()).toEqual([...PUBLISHED_EXPOSE_KEYS].sort());
    });

    it('buildExposes follows the structural contract (keys + paths)', () => {
        const exposes = buildExposes();

        // Every widget maps to ./${name} → ./src/<set folder>/${name}/${name}
        for (const name of widgets) {
            expect(exposes[`./${name}`]).toBe(`./src/${setFolderOf(name)}/${name}/${name}`);
        }
        // Every helper maps to ./${name} → its explicit path
        for (const helper of helpers) {
            expect(exposes[`./${helper.name}`]).toBe(helper.path);
        }
        // No stray or duplicate entries
        expect(Object.keys(exposes)).toHaveLength(widgets.length + helpers.length);
    });

    it('the module roster is the collection widgets, then the families', () => {
        expect(widgets).toEqual([...collectionWidgets, ...familyWidgets]);
    });

    // The tests that hold for every family read its types from the registry.
    it('the palette sets beside the collection list exactly the types of the registry families', () => {
        const { vis2CollectionWidget: _collection, ...familySets } = visWidgets;

        expect(new Set(Object.values(familySets).flatMap(entry => entry.components))).toEqual(new Set(familyWidgets));
    });

    it('io-package components equal the registry collection widgets (order-independent)', () => {
        expect(new Set(components)).toEqual(new Set(collectionWidgets));
    });

    it('every widget source file exists at the conventional path', () => {
        for (const name of widgets) {
            expect(existsSync(widgetSrc(name)), `missing src/${setFolderOf(name)}/${name}/${name}.tsx`).toBe(true);
        }
    });

    it('helpers are not registered as io-package components', () => {
        for (const helper of helpers) {
            expect(Object.values(visWidgets).flatMap(entry => entry.components)).not.toContain(helper.name);
        }
    });
});

/** The palette set of each family: what its types take from one source, and the types themselves. */
const FAMILY_SETS = [
    {
        set: HEATING_SET,
        roster: heatingWidgets,
        stored: {
            visSet: 'vis-2-widgets-collection-heating',
            visSetLabel: 'widgets_collection_heating',
            visSetColor: '#0C0A43',
        },
    },
    {
        set: DATETIME_SET,
        roster: datetimeWidgets,
        stored: {
            visSet: 'vis-2-widgets-collection-datetime',
            visSetLabel: 'widgets_collection_datetime',
            visSetColor: '#0C0A43',
        },
    },
    {
        set: HOUSE_SET,
        roster: houseWidgets,
        stored: {
            visSet: 'vis-2-widgets-collection-house',
            visSetLabel: 'widgets_collection_house',
            visSetColor: '#0C0A43',
        },
    },
];

it('keys one visWidgets entry after the collection by each family set id', () => {
    expect(Object.keys(visWidgets)).toEqual(['vis2CollectionWidget', ...FAMILY_SETS.map(({ set }) => set.visSet)]);
});

// Set-Kopplung (ADR-0118 addendum): the runtime loads a set by adapter name, entry key or entry
// `name` (vis-2 ≥ 2.20.5), so a family type's `visSet` without an entry keyed by it would show as
// unknown in a project with only that family's widgets.
describe.each(FAMILY_SETS)(
    'the set $set.visSet: one source, coupled to io-package.json and to every type of its family',
    ({ set, roster, stored }) => {
        const entry = visWidgets[set.visSet];

        it('has its entry out of the same remote as the collection', () => {
            expect(entry).toEqual({
                // Translations come out of the remote too: a project with only this family's widgets loads this entry alone.
                i18n: collectionEntry.i18n,
                name: collectionEntry.name,
                url: collectionEntry.url,
                bundlerType: collectionEntry.bundlerType,
                components: entry.components,
            });
        });

        it('lists exactly the types of its family in its entry', () => {
            expect(new Set(entry.components)).toEqual(new Set(roster));
            expect(entry.components.filter(name => components.includes(name))).toEqual([]);
        });

        it('names the set id, label key and colour once', () => {
            expect(set).toEqual(stored);
        });

        it.each([...roster])('%s takes set id, label key and colour from it, and no set icon', async name => {
            const widget = await loadWidgetClass<{ getWidgetInfo: () => RxWidgetInfo }>(name);
            const info = widget.getWidgetInfo();

            // The type id is stored with every placed widget.
            expect(info.id).toBe(`tpl${name}`);
            expect(info).toMatchObject(set);
            expect(info.visSetIcon).toBeUndefined();
        });
    },
);

it('requires the vis-2 version that loads a set by its entry key', () => {
    const dependencies = (
        JSON.parse(readFileSync(resolve(repoRoot, 'io-package.json'), 'utf8')) as {
            common: { dependencies: Record<string, string>[] };
        }
    ).common.dependencies;

    expect(dependencies).toContainEqual({ 'vis-2': '>=2.20.5' });
});

// ADR-0147: the controller creates `instanceObjects` only with a new instance and brings `objects` in
// with every update, so an installation from before the house widgets gets its data point by the latter.
describe('the data point of the device list', () => {
    const ofNewInstance = ioPackage.instanceObjects.find(({ _id }) => _id === 'house');
    const ofUpdate = ioPackage.objects.find(({ _id }) => _id === HOUSE_STATE_ID);

    it('is declared for a new instance and for an update alike', () => {
        expect(ofNewInstance).toBeDefined();
        expect(ofUpdate).toEqual({ ...ofNewInstance, _id: 'vis-2-widgets-collection.0.house' });
    });

    it('is a text that can be read and written', () => {
        expect(ofUpdate).toMatchObject({
            type: 'state',
            common: { type: 'string', role: 'json', read: true, write: true },
        });
    });

    it('brings no start value along: a missing value means not set up', () => {
        expect(ofUpdate?.common).not.toHaveProperty('def');
        expect(ofNewInstance?.common).not.toHaveProperty('def');
    });
});
