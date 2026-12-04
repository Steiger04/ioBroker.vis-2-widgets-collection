const helper = require('@iobroker/vis-2-widgets-testing');
const { visWidgets } = require('../io-package.json').common;

// Every widget family lives in a palette set of its own: the visWidgets entries beside the collection's,
// keyed by the set id (ADR-0118). Their components are the modules; a type's id is `tpl<Module>`.
const familySets = Object.keys(visWidgets).filter(key => key !== 'vis2CollectionWidget');

// A group unfolds animated and moves the groups below it: a click on one of them waits until it stands.
const UNFOLDED = 1000;

describe('vis-2-widgets-collection: the widget families', () => {
    before(async function () {
        this.timeout(180000);
        await helper.startIoBroker();
        await helper.startBrowser(process.env.CI === 'true');
        await helper.createProject();

        for (const set of familySets) {
            await helper.palette.openWidgetSet(null, set);
            await new Promise(resolve => setTimeout(resolve, UNFOLDED));
        }
        await helper.screenshot(null, '02_family_widgets_opened');
    });

    for (const set of familySets) {
        it(`lists every type of "${set}" in its palette group and inserts each`, async function () {
            this.timeout(60000);
            const types = visWidgets[set].components.map(name => `tpl${name}`);
            const widgets = await helper.palette.getListOfWidgets(null, set);
            // an empty or partial group means the set's visWidgets entry did not load
            const missing = types.filter(type => !widgets.includes(type));
            if (missing.length) {
                throw new Error(`Not in the palette group "${set}": ${missing.join(', ')}`);
            }
            for (let w = 0; w < widgets.length; w++) {
                const wid = await helper.palette.addWidget(null, widgets[w]);
                await helper.screenshot(null, `20_${widgets[w]}`);
                await helper.view.deleteWidget(null, wid);
            }
        });
    }

    after(async function () {
        this.timeout(5000);
        await helper.stopBrowser();
        return helper.stopIoBroker();
    });
});
