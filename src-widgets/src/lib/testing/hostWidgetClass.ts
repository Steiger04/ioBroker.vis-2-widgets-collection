/**
 * The vis-2 host's base class as far as a widget class reaches it when it renders: import this module
 * before the widget's, then its class can be made and rendered from raw data.
 *
 * @module lib/testing/hostWidgetClass
 * @remarks
 * As the dom project's own stub (`lib/testing/visRxWidgetStub`), its `t` reads `this` like the host's
 * and returns the key; arguments follow it in brackets.
 */
/* eslint-disable class-methods-use-this -- stands in for the host's methods, nothing to use `this` for */
(window as unknown as { visRxWidget: unknown }).visRxWidget = class {
    static getI18nPrefix(): string {
        return '';
    }

    static t(key: string, ...args: string[]): string {
        void this.getI18nPrefix;
        return args.length ? `${key}(${args.join('|')})` : key;
    }

    props: unknown;

    state: unknown = {};

    constructor(props: unknown) {
        this.props = props;
    }

    renderWidgetBody(): null {
        return null;
    }

    isSignalVisible(): boolean {
        return false;
    }

    setState(): void {}
};

export {};
