// Chunked translation of scripts/i18n-sync.js against a fake Anthropic client: a chunk the API
// rejects as too large a structured-output schema is split in half, like one that hits max_tokens.
const assert = require('node:assert');

const { translateChunk } = require('../scripts/i18n-sync.js');

// fake client: rejects schemas with more than `limit` fields like the API does, else echoes
function fakeClient(limit) {
    const calls = [];
    return {
        calls,
        beta: {
            messages: {
                create: async params => {
                    const ids = params.output_config.format.schema.required;
                    calls.push(ids.length);
                    if (ids.length > limit) {
                        const error = new Error(
                            '400 {"type":"error","error":{"type":"invalid_request_error","message":"The compiled grammar is too large, which would cause performance issues. Simplify your tool schemas or reduce the number of strict tools."}}',
                        );
                        error.status = 400;
                        throw error;
                    }
                    const texts = JSON.parse(params.messages[0].content.split('Texts to translate:\n')[1]);
                    const answer = Object.fromEntries(ids.map(id => [id, `de:${texts[id].text}`]));
                    return {
                        stop_reason: 'end_turn',
                        usage: { input_tokens: 1, output_tokens: 1 },
                        content: [{ type: 'text', text: JSON.stringify(answer) }],
                    };
                },
            },
        },
    };
}

function chunkOf(size) {
    return Array.from({ length: size }, (_, index) => ({
        key: `test_key_${index}`,
        originalText: `Text ${index}`,
    }));
}

describe('i18n-sync translateChunk', () => {
    it('splits a chunk the API rejects as too large a schema and keeps the order', async () => {
        const client = fakeClient(30);
        const usage = { input: 0, output: 0, requests: 0 };
        const result = await translateChunk(client, 'de', chunkOf(80), 'claude-sonnet-5-5', {}, usage);
        assert.deepStrictEqual(
            result,
            chunkOf(80).map(entry => `de:${entry.originalText}`),
        );
        assert.deepStrictEqual(client.calls, [80, 40, 20, 20, 40, 20, 20]);
    });

    it('rethrows other request errors', async () => {
        const client = {
            beta: {
                messages: {
                    create: async () => {
                        const error = new Error('400 invalid model');
                        error.status = 400;
                        throw error;
                    },
                },
            },
        };
        await assert.rejects(
            translateChunk(client, 'de', chunkOf(4), 'claude-sonnet-5-5', {}, { input: 0, output: 0, requests: 0 }),
            /invalid model/,
        );
    });
});
