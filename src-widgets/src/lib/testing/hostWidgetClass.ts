/**
 * The vis-2 host's base class as far as a widget class reaches it when it renders: import this module
 * before the widget's, then its class can be made and rendered from raw data.
 *
 * @module lib/testing/hostWidgetClass
 * @remarks
 * The dom project's own stub (`lib/testing/visRxWidgetStub`), which can be made; arguments follow the key of a
 * text in brackets.
 */
/* eslint-disable class-methods-use-this -- stands in for the host's methods, nothing to use `this` for */
const host = window as unknown as { visRxWidget: { new (props?: unknown): object; t: (key: string) => string } };

host.visRxWidget = class extends host.visRxWidget {
    static t(key: string, ...args: string[]): string {
        const text = super.t(key);
        return args.length ? `${text}(${args.join('|')})` : text;
    }

    props: unknown;

    state: unknown = {};

    constructor(props: unknown) {
        super();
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
