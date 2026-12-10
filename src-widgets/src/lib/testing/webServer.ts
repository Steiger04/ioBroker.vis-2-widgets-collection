/**
 * The web server vis-2 comes from, in a test: it answers with its own time, through a browser that keeps
 * answers unless it is told not to.
 *
 * @module lib/testing/webServer
 * @remarks
 * Set the clock of the device first (`lib/testing/deviceClock`); an answer arrives as the test lets time pass.
 */
import { afterEach, vi } from 'vitest';

/** A web server; a test may change it while the page is open. */
export interface WebServer {
    /** How far its clock is ahead of the device's, in ms. */
    ahead: number;
    /** Whether it can be reached. */
    reachable: boolean;
    /** How long an answer takes, in ms; the server writes the time into it at half of that. */
    takes: number;
    /** More headers of its answers. */
    headers: Record<string, string>;
    /** How often it was asked. */
    asked: number;
}

/**
 * Sets up the web server for the rest of the test.
 *
 * @param settings - What differs from one that goes right and answers quickly.
 * @returns The server.
 */
export function setWebServer(settings: Partial<WebServer> = {}): WebServer {
    const server: WebServer = { ahead: 0, reachable: true, takes: 20, headers: {}, asked: 0, ...settings };
    const wait = (ms: number): Promise<void> => new Promise(resolve => void setTimeout(resolve, ms));
    let kept: Response | undefined;

    vi.stubGlobal('fetch', async (_url: string, { cache }: RequestInit = {}) => {
        if (kept && cache !== 'no-store') {
            return kept;
        }
        server.asked++;
        const { takes } = server;
        await wait(takes / 2);
        if (!server.reachable) {
            throw new TypeError('Failed to fetch');
        }
        const date = new Date(Date.now() + server.ahead).toUTCString();
        kept = new Response(null, { headers: { date, ...server.headers } });
        await wait(takes / 2);
        return kept;
    });
    return server;
}

afterEach(() => void vi.unstubAllGlobals());
