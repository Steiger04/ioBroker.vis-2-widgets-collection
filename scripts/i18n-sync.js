#!/usr/bin/env node

// Load environment variables from .env file without emitting startup output.
require('dotenv').config({ quiet: true });

/**
 * i18n Sync Tool for ioBroker vis-2-widgets-collection
 *
 * Synchronizes and translates i18n keys across all language files.
 * - Detects missing keys in non-reference languages
 * - Adds missing keys with placeholder values
 * - Auto-translates via the Anthropic API (Claude, per language in chunks)
 * - Reports sync status and statistics
 *
 * Usage:
 *   node scripts/i18n-sync.js [options]
 *
 * Options:
 *   --todos              Add missing keys with [TODO] placeholder prefix
 *   --fix                Auto-translate ALL [TODO] entries via Claude (per language)
 *   --model <model>      Claude model for translation (default: claude-sonnet-5-5)
 *   --sync               Reconcile keys, then translate all TODO entries
 *   --dry-run            Show what would happen without making changes
 *   --verbose            Show detailed logs during execution
 *   --report             Show detailed report of all keys
 *   --help               Show this help message
 *
 * Environment Variables:
 *   ANTHROPIC_API_KEY    Anthropic API key for translation (required for --fix/--sync)
 *
 * @module scripts/i18n-sync
 */

const fs = require('fs');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk').default;

// Configuration
const I18N_DIR = path.join(__dirname, '..', 'src-widgets', 'src', 'i18n');
const REFERENCE_LANG = 'en';
const PLACEHOLDER_PREFIX = '[TODO] ';

// ============================================
// Anthropic API Configuration
// ============================================

/**
 * Translation models with their prices in USD per million tokens (for the cost
 * estimate after a run). Haiku 5.5 is listed at its price for prompts up to 100K tokens.
 */
const MODEL_PRICES = {
    'claude-sonnet-5-5': { input: 2, output: 10 },
    'claude-opus-5-5': { input: 4, output: 20 },
    'claude-haiku-5-5': { input: 0.1, output: 0.5 },
};
const VALID_MODELS = Object.keys(MODEL_PRICES);
const DEFAULT_MODEL = 'claude-sonnet-5-5';
// Translation needs no deep reasoning; low effort keeps thinking tokens small
const EFFORT = 'low';
// Models that support the server-side fallback when a request is declined (Haiku 5.5 has none)
const FALLBACK_MODELS = ['claude-sonnet-5-5', 'claude-opus-5-5'];
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

const CHUNK_SIZE = 80; // texts per request
const GLOSSARY_SIZE = 60; // existing translations sent along as terminology reference
// Longer texts (guides, help paragraphs) share many words by chance and cost many tokens
const GLOSSARY_MAX_TEXT_LENGTH = 200;
const MAX_TOKENS = 16000;
const API_TIMEOUT_MS = 300_000;
const API_MAX_RETRIES = 3; // the SDK retries 408/409/429/5xx and connection errors
// ============================================

// All supported languages
const LANGUAGES = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pl', 'pt', 'ru', 'uk', 'zh-cn'];

// Language names for display and translation
const LANG_NAMES = {
    de: 'German',
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    it: 'Italian',
    nl: 'Dutch',
    pl: 'Polish',
    pt: 'Portuguese',
    ru: 'Russian',
    uk: 'Ukrainian',
    'zh-cn': 'Chinese (Simplified)',
};

// Global verbose flag
let verboseMode = false;

// ============================================
// Type Definitions (JSDoc)
// ============================================

/**
 * @typedef {Object} SyncResult
 * @property {string[]} missing - Keys missing in this language
 * @property {string[]} extra - Extra keys not in reference
 * @property {number} totalKeys - Total keys in this language
 * @property {number} refKeys - Total keys in reference language
 * @property {boolean} isSynced - Whether language is in sync
 */

/**
 * @typedef {Object} LanguageData
 * @property {Object} data - The JSON data object
 * @property {string[]} keys - Array of keys in the language file
 * @property {string} filePath - Path to the language file
 */

/**
 * @typedef {Object} TodoEntry
 * @property {string} key - The translation key
 * @property {string} originalText - The text to translate (without [TODO] prefix)
 */

/**
 * @typedef {Object} CliArgs
 * @property {boolean} todos - Add missing keys with [TODO] placeholder
 * @property {boolean} fix - Auto-translate [TODO] entries
 * @property {boolean} dedupe - Remove duplicate keys from all language files
 * @property {boolean} sync - Reconcile keys, then translate all TODO entries
 * @property {string} model - LLM model for translation
 * @property {boolean} dryRun - Preview changes without making them
 * @property {boolean} verbose - Show detailed logs
 * @property {boolean} report - Show detailed report
 * @property {boolean} help - Show help message
 */

/**
 * @typedef {Object} TranslationResult
 * @property {number} translatedCount - Number of successfully translated entries
 * @property {number} errorCount - Number of failed translations
 * @property {number} [plannedCount] - Number of entries planned for translation in dry-run mode
 * @property {boolean} [dryRun] - Whether this was a dry run
 */

/**
 * Check Node.js version for fetch support
 */
function checkNodeVersion() {
    const nodeVersion = process.versions.node;
    const majorVersion = parseInt(nodeVersion.split('.')[0], 10);

    if (majorVersion < 18) {
        console.error(`❌ Node.js 18+ required for native fetch support.`);
        console.error(`   Current version: ${nodeVersion}`);
        console.error(`   Please upgrade Node.js to use this tool.`);
        process.exit(1);
    }
}

/**
 * Parse command line arguments
 * @returns {CliArgs}
 */
function parseArgs() {
    const args = process.argv.slice(2);

    // Extract --model parameter
    let model = DEFAULT_MODEL;
    const modelIndex = args.indexOf('--model');
    if (modelIndex !== -1 && args[modelIndex + 1]) {
        model = args[modelIndex + 1];
    }

    return {
        todos: args.includes('--todos'),
        fix: args.includes('--fix'),
        dedupe: args.includes('--dedupe'),
        sync: args.includes('--sync'),
        model: model,
        dryRun: args.includes('--dry-run'),
        verbose: args.includes('--verbose'),
        report: args.includes('--report'),
        help: args.includes('--help'),
    };
}

/**
 * Validate model parameter
 * @param {string} model
 * @returns {boolean}
 */
function validateModel(model) {
    if (!VALID_MODELS.includes(model)) {
        console.error(`❌ Invalid model: ${model}`);
        console.error(`   Valid models: ${VALID_MODELS.join(', ')}`);
        return false;
    }
    return true;
}

/**
 * Show help message
 */
function showHelp() {
    console.log(`
╔════════════════════════════════════════════════════════════════════╗
║                i18n Sync Tool - Translation Manager                 ║
╠════════════════════════════════════════════════════════════════════╣
║   Synchronizes and translates i18n keys across all languages       ║
╚════════════════════════════════════════════════════════════════════╝

Usage:
  node scripts/i18n-sync.js [options]

Options:
  --todos              Add missing keys with [TODO] placeholder prefix
  --fix                Auto-translate ALL [TODO] entries via Claude (per language)
  --dedupe             Remove duplicate keys from all language files
  --model <model>      Claude model for translation (default: ${DEFAULT_MODEL})
  --sync               Reconcile language keys, then translate all TODO entries
  --dry-run            Show what would happen without making changes
  --verbose            Show detailed logs during execution
  --report             Show detailed report of all keys
  --help               Show this help message

Available Models (USD per million input/output tokens):
  claude-sonnet-5-5    Default - very good quality ($2/$10)
  claude-opus-5-5      Highest quality ($4/$20)
  claude-haiku-5-5     Cheapest ($0.10/$0.50)

Environment Variables:
  ANTHROPIC_API_KEY    Your Anthropic API key (required for --fix and --sync)

Examples:
  node scripts/i18n-sync.js                                # Check for sync issues
  node scripts/i18n-sync.js --todos                        # Mark missing keys
  node scripts/i18n-sync.js --todos --dry-run              # Preview TODO additions
  node scripts/i18n-sync.js --fix                          # Auto-translate (${DEFAULT_MODEL})
  node scripts/i18n-sync.js --fix --model claude-opus-5-5  # Translate with Opus
  node scripts/i18n-sync.js --fix --dry-run                # Preview translations
  node scripts/i18n-sync.js --fix --verbose                # Translate with details
  node scripts/i18n-sync.js --sync                         # Fully synchronize and translate
  node scripts/i18n-sync.js --sync --dry-run               # Preview a full synchronization
  node scripts/i18n-sync.js --report                       # Show detailed report
  node scripts/i18n-sync.js --dedupe                       # Remove duplicate keys
  node scripts/i18n-sync.js --dedupe --dry-run             # Preview duplicate removal
  node scripts/i18n-sync.js --dedupe --verbose             # Show all duplicates

Configuration:
  Put the key into the .env file in the repository root (loaded via dotenv):
    ANTHROPIC_API_KEY=your-api-key-here

  or export it in the shell:
    export ANTHROPIC_API_KEY="your-api-key-here"

Translation Mode:
  --fix translates each language in chunks of ${CHUNK_SIZE} texts. Every request
  carries up to ${GLOSSARY_SIZE} existing short translations that share terms or the
  widget family with the chunk, as terminology reference, and returns
  schema-checked JSON (one field per text). Translations
  that drop or add a placeholder (%s, %d, {name}) are rejected and stay [TODO].
  After the run the token usage and an approximate cost are printed.

Dry-Run Mode:
  Combine --dry-run with --todos, --fix or --dedupe to preview changes
  without modifying files or making API calls.

Dedupe Mode:
  --dedupe removes duplicate keys from all language files.
  When duplicates exist, the LAST value is kept (JSON.parse behavior).
  Exit code 1 is returned if any duplicates were found and removed.
`);
}

/**
 * Verbose logging helper
 * @param {...*} args
 */
function verboseLog(...args) {
    if (verboseMode) {
        console.log('  🔍', ...args);
    }
}

/**
 * Show ASCII progress bar
 * @param {number} current
 * @param {number} total
 * @param {string} label
 */
function showProgressBar(current, total, label = '') {
    if (total === 0) return; // Guard against division by zero
    const percent = Math.round((current / total) * 100);
    const barLength = 30;
    const filled = Math.round((percent / 100) * barLength);
    const empty = barLength - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);

    process.stdout.write(`\r  [${bar}] ${percent}% (${current}/${total}) ${label}`);

    if (current === total) {
        process.stdout.write('\n');
    }
}

/**
 * Read and parse a JSON file
 * @param {string} filePath
 * @returns {Object}
 * @throws {Error} If file cannot be read or parsed
 */
function readJsonFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    try {
        return JSON.parse(content);
    } catch (error) {
        throw new Error(`Failed to parse JSON in ${filePath}: ${error.message}`);
    }
}

/**
 * Write JSON file with proper formatting.
 * Keeps the existing key order (new keys are appended) — the language files are
 * hand-ordered, so sorting here would rewrite every file on each run.
 * @param {string} filePath
 * @param {Object} data
 */
function writeJsonFile(filePath, data) {
    const content = JSON.stringify(data, null, 4) + '\n';
    fs.writeFileSync(filePath, content, 'utf-8');
}

/**
 * Load all language files
 * @returns {{languages: Object<string, LanguageData>, referenceData: Object}}
 */
function loadAllLanguages() {
    const languages = {};
    let referenceData = null;

    for (const lang of LANGUAGES) {
        const filePath = path.join(I18N_DIR, `${lang}.json`);

        let data;
        try {
            data = readJsonFile(filePath);
        } catch (error) {
            console.error(`Error loading ${lang}.json: ${error.message}`);
            continue;
        }

        languages[lang] = {
            data,
            keys: Object.keys(data),
            filePath,
        };

        if (lang === REFERENCE_LANG) {
            referenceData = data;
        }
    }

    return { languages, referenceData };
}

/**
 * Find missing keys in a language compared to reference
 * @param {LanguageData} langData
 * @param {string[]} referenceKeys
 * @returns {string[]}
 */
function findMissingKeys(langData, referenceKeys) {
    const langKeys = new Set(langData.keys);
    return referenceKeys.filter(key => !langKeys.has(key));
}

/**
 * Find extra keys in a language that don't exist in reference
 * @param {LanguageData} langData
 * @param {string[]} referenceKeys
 * @returns {string[]}
 */
function findExtraKeys(langData, referenceKeys) {
    const refKeySet = new Set(referenceKeys);
    return langData.keys.filter(key => !refKeySet.has(key));
}

/**
 * Check all languages for sync issues
 * @param {Object<string, LanguageData>} languages
 * @param {string[]} referenceKeys
 * @returns {Object<string, SyncResult>}
 */
function checkSync(languages, referenceKeys) {
    const results = {};

    for (const [lang, langData] of Object.entries(languages)) {
        if (lang === REFERENCE_LANG) continue;

        const missing = findMissingKeys(langData, referenceKeys);
        const extra = findExtraKeys(langData, referenceKeys);

        results[lang] = {
            missing,
            extra,
            totalKeys: langData.keys.length,
            refKeys: referenceKeys.length,
            isSynced: missing.length === 0 && extra.length === 0,
        };
    }

    return results;
}

/**
 * Find all TODO entries, grouped by language
 * @param {Object<string, LanguageData>} languages
 * @returns {{todoByLang: Object<string, TodoEntry[]>, totalCount: number}}
 */
function findAllTodoEntries(languages) {
    const todoByLang = {};
    let totalCount = 0;

    for (const [lang, langData] of Object.entries(languages)) {
        if (lang === REFERENCE_LANG) continue;

        const entries = [];
        for (const [key, value] of Object.entries(langData.data)) {
            if (typeof value === 'string' && value.startsWith(PLACEHOLDER_PREFIX)) {
                entries.push({
                    key,
                    originalText: value.slice(PLACEHOLDER_PREFIX.length),
                });
            }
        }

        if (entries.length > 0) {
            todoByLang[lang] = entries;
            totalCount += entries.length;
        }
    }

    return { todoByLang, totalCount };
}

/**
 * @typedef {Object} DuplicateInfo
 * @property {string} key - The duplicate key
 * @property {number[]} lines - Line numbers where the key appears
 * @property {number} count - Number of occurrences
 */

/**
 * @typedef {Object} DedupeResult
 * @property {number} removed - Number of duplicate keys removed
 * @property {DuplicateInfo[]} duplicates - Array of duplicate information
 * @property {boolean} [dryRun] - Whether this was a dry run
 */

/**
 * Find duplicate keys in a JSON file by analyzing raw content
 * @param {string} filePath - Path to the JSON file
 * @returns {{duplicates: DuplicateInfo[], rawContent: string}}
 */
function findDuplicateKeys(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    const keyOccurrences = new Map();
    const regex = /^\s*"([^"]+)":\s*"/;

    lines.forEach((line, index) => {
        const match = line.match(regex);
        if (match) {
            const key = match[1];
            if (!keyOccurrences.has(key)) {
                keyOccurrences.set(key, []);
            }
            keyOccurrences.get(key).push(index + 1);
        }
    });

    const duplicates = [];
    keyOccurrences.forEach((occurrenceLines, key) => {
        if (occurrenceLines.length > 1) {
            duplicates.push({ key, lines: occurrenceLines, count: occurrenceLines.length });
        }
    });

    return { duplicates, rawContent: content };
}

/**
 * Remove duplicate keys from a single language file
 * @param {string} filePath - Path to the JSON file
 * @param {boolean} dryRun - Only simulate, don't write
 * @param {boolean} verbose - Show detailed logs
 * @returns {DedupeResult}
 */
function dedupeLanguageFile(filePath, dryRun = false, verbose = false) {
    const { duplicates } = findDuplicateKeys(filePath);

    if (duplicates.length === 0) {
        return { removed: 0, duplicates: [] };
    }

    if (dryRun) {
        return { removed: duplicates.length, duplicates, dryRun: true };
    }

    // Read and rewrite the file - JSON.parse keeps the LAST value for duplicate keys
    const data = readJsonFile(filePath);
    writeJsonFile(filePath, data);

    return { removed: duplicates.length, duplicates };
}

/**
 * Dedupe all language files
 * @param {Object<string, LanguageData>} languages - Language data object
 * @param {boolean} dryRun - Only simulate
 * @param {boolean} verbose - Show detailed logs
 * @returns {Object<string, DedupeResult>} - Results per language
 */
function dedupeAllLanguages(languages, dryRun = false, verbose = false) {
    const results = {};

    for (const lang of Object.keys(languages)) {
        const langData = languages[lang];
        const result = dedupeLanguageFile(langData.filePath, dryRun, verbose);
        results[lang] = result;

        if (verbose && result.duplicates.length > 0) {
            console.log(`\n  ${lang}.json: Found ${result.duplicates.length} duplicate keys`);
            for (const dup of result.duplicates) {
                console.log(`    - "${dup.key}" appears ${dup.count} times (lines: ${dup.lines.join(', ')})`);
            }
        }
    }

    return results;
}

/**
 * Print dedupe report
 * @param {Object<string, DedupeResult>} results - Dedupe results per language
 * @param {boolean} dryRun - Whether this was a dry run
 */
function printDedupeReport(results, dryRun = false) {
    console.log('\n=== i18n Dedupe Report ===\n');

    let totalDuplicates = 0;
    const languagesWithDuplicates = [];

    for (const [lang, result] of Object.entries(results)) {
        if (result.removed > 0) {
            totalDuplicates += result.removed;
            languagesWithDuplicates.push(lang);

            const langName = LANG_NAMES[lang] || lang;
            console.log(`  ${lang} (${langName}): ${result.removed} duplicate keys`);

            for (const dup of result.duplicates) {
                console.log(`    - "${dup.key}" (${dup.count} occurrences)`);
            }
        }
    }

    console.log('-'.repeat(60));

    if (totalDuplicates === 0) {
        console.log('\n✓ No duplicate keys found in any language file!\n');
    } else {
        console.log(`\n📊 Summary:`);
        console.log(`   Languages affected: ${languagesWithDuplicates.length}`);
        console.log(`   Total duplicate keys: ${totalDuplicates}`);

        if (dryRun) {
            console.log(`\n🔍 DRY-RUN MODE - No files were modified`);
            console.log(`   Run without --dry-run to remove duplicates\n`);
        } else {
            console.log(`   ✓ All duplicate keys removed (last value kept)\n`);
        }
    }

    return totalDuplicates;
}

const SYSTEM_PROMPT = `You translate the user interface of the ioBroker vis-2 widget collection: widgets for a smart-home visualization editor (charts, gauges, sliders, switches, heating controls, dialogs, a theme editor).

Rules:
- Translate naturally and concisely for a software UI. Keep the form of the English text: labels stay short labels, sentences stay sentences.
- Keep placeholders exactly as they are: %s, %d, {name}, {{name}}.
- Keep markup, line breaks, punctuation and leading/trailing spaces.
- Leave product names, technical identifiers and code untranslated (ioBroker, vis-2, ECharts, MUI, OID, JSON, CSS, HTML, units such as px or °C).
- Reuse the terminology of the existing translations you are given, so the same English term is always translated the same way.
- Follow the target language's conventions for capitalization and quotation marks.`;

/**
 * Placeholder signature of a text, matching the parity check in
 * src-widgets/src/i18n/placeholders.test.ts.
 * @param {string} text
 * @returns {string}
 */
function placeholderSignature(text) {
    return (text.match(/%[sd]|\{[a-zA-Z]+\}/g) ?? []).sort().join(' ');
}

/**
 * Number of leading `_`-separated segments two keys share (echarts_axis_min / echarts_axis_max → 2)
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function sharedKeySegments(a, b) {
    const left = a.split('_');
    const right = b.split('_');
    let count = 0;
    while (count < left.length && count < right.length && left[count] === right[count]) {
        count++;
    }
    return count;
}

/**
 * Distinctive words of an English text (lowercase, at least 5 letters; hyphenated terms stay whole)
 * @param {string} text
 * @returns {Set<string>}
 */
function termsOf(text) {
    return new Set((text.toLowerCase().match(/[a-z][a-z-]{3,}[a-z]/g) ?? []).filter(word => word.length >= 5));
}

/**
 * Existing translations closest to a chunk, sent along so the model reuses the
 * established terminology. Ranked by shared English terms (a term counts double),
 * then by shared key segments (same widget family).
 * @param {string} lang
 * @param {TodoEntry[]} chunk
 * @param {Object<string, LanguageData>} languages
 * @returns {Array<{en: string, translation: string}>}
 */
function buildGlossary(lang, chunk, languages) {
    const target = languages[lang]?.data ?? {};
    const reference = languages[REFERENCE_LANG]?.data ?? {};
    const chunkKeys = new Set(chunk.map(entry => entry.key));
    const chunkTerms = new Set(chunk.flatMap(entry => [...termsOf(entry.originalText)]));
    const candidates = [];

    for (const [key, translation] of Object.entries(target)) {
        if (chunkKeys.has(key) || typeof translation !== 'string' || translation.startsWith(PLACEHOLDER_PREFIX)) {
            continue;
        }
        const english = reference[key];
        if (typeof english !== 'string' || !english || english.length > GLOSSARY_MAX_TEXT_LENGTH) {
            continue;
        }
        let keySegments = 0;
        for (const entry of chunk) {
            keySegments = Math.max(keySegments, sharedKeySegments(key, entry.key));
        }
        const sharedTerms = [...termsOf(english)].filter(term => chunkTerms.has(term)).length;
        const score = sharedTerms * 2 + keySegments;
        if (score > 0) {
            candidates.push({ key, score, en: english, translation });
        }
    }

    candidates.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
    return candidates.slice(0, GLOSSARY_SIZE).map(({ en, translation }) => ({ en, translation }));
}

/**
 * Create the Anthropic client; fails early with a clear message when no key is configured.
 * @returns {Anthropic}
 */
function createClient() {
    if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
        throw new Error(
            'Anthropic API key not configured. Set ANTHROPIC_API_KEY in the .env file (repository root) or the environment.',
        );
    }
    return new Anthropic({ timeout: API_TIMEOUT_MS, maxRetries: API_MAX_RETRIES });
}

/**
 * Human-readable description of an API or network error
 * @param {unknown} error
 * @returns {string}
 */
function describeError(error) {
    if (error instanceof Anthropic.AuthenticationError) {
        return 'authentication failed - check ANTHROPIC_API_KEY';
    }
    if (error instanceof Anthropic.PermissionDeniedError) {
        return 'permission denied - the API key has no access to this model';
    }
    if (error instanceof Anthropic.RateLimitError) {
        return 'rate limit reached (after SDK retries) - try again later';
    }
    if (error instanceof Anthropic.APIError) {
        return `API error ${error.status ?? ''}: ${error.message}`.trim();
    }
    return error instanceof Error ? error.message : String(error);
}

/**
 * Translate one chunk of texts with a single request. The response is constrained to a
 * JSON object with one string field per text; a chunk that hits max_tokens is split in half.
 * @param {Anthropic} client
 * @param {string} lang
 * @param {TodoEntry[]} chunk
 * @param {string} model
 * @param {Object<string, LanguageData>} languages
 * @param {{input: number, output: number, requests: number}} usage - accumulated in place
 * @returns {Promise<Array<string|undefined>>} - translations in chunk order
 */
async function translateChunk(client, lang, chunk, model, languages, usage) {
    const langName = LANG_NAMES[lang] || lang;
    const ids = chunk.map((_, index) => String(index));
    const texts = Object.fromEntries(
        chunk.map((entry, index) => [ids[index], { key: entry.key, text: entry.originalText }]),
    );
    const glossary = buildGlossary(lang, chunk, languages);

    const glossarySection = glossary.length
        ? `Existing ${langName} translations from the same widget family - reuse their terminology:\n${JSON.stringify(glossary)}\n\n`
        : '';
    const prompt = `Translate the English UI texts below into ${langName} (${lang}).
Each entry has an id, its i18n key (context only, do not translate it) and the English text. Return one translation per id.

${glossarySection}Texts to translate:
${JSON.stringify(texts)}`;

    const params = {
        model,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: prompt }],
        output_config: {
            effort: EFFORT,
            format: {
                type: 'json_schema',
                schema: {
                    type: 'object',
                    properties: Object.fromEntries(ids.map(id => [id, { type: 'string' }])),
                    required: ids,
                    additionalProperties: false,
                },
            },
        },
    };
    if (FALLBACK_MODELS.includes(model)) {
        // A declined request is re-run server-side on a fallback model chosen by refusal category
        params.betas = [FALLBACK_BETA];
        params.fallbacks = 'default';
    }

    let response;
    try {
        response = await client.beta.messages.create(params);
    } catch (error) {
        // One required string field per text: a big chunk compiles to a structured-output grammar
        // the API rejects as too large. Split it in half like a chunk that hits max_tokens.
        if (chunk.length > 1 && error?.status === 400 && /compiled grammar is too large/i.test(error.message)) {
            return splitChunk(client, lang, chunk, model, languages, usage);
        }
        throw error;
    }
    usage.requests++;
    usage.input += response.usage?.input_tokens ?? 0;
    usage.output += response.usage?.output_tokens ?? 0;

    if (response.stop_reason === 'max_tokens') {
        if (chunk.length === 1) {
            throw new Error(`text of ${chunk[0].key} exceeds ${MAX_TOKENS} output tokens`);
        }
        return splitChunk(client, lang, chunk, model, languages, usage);
    }
    if (response.stop_reason === 'refusal') {
        throw new Error(`request declined (${response.stop_details?.category ?? 'no category'})`);
    }

    const content = response.content
        .filter(block => block.type === 'text')
        .map(block => block.text)
        .join('');
    const parsed = JSON.parse(content);
    return ids.map(id => parsed[id]);
}

/**
 * Translate a chunk as its two halves, one request each (split further where needed)
 * @param {Anthropic} client
 * @param {string} lang
 * @param {TodoEntry[]} chunk
 * @param {string} model
 * @param {Object<string, LanguageData>} languages
 * @param {{input: number, output: number, requests: number}} usage - accumulated in place
 * @returns {Promise<Array<string|undefined>>} - translations in chunk order
 */
async function splitChunk(client, lang, chunk, model, languages, usage) {
    const middle = Math.ceil(chunk.length / 2);
    const first = await translateChunk(client, lang, chunk.slice(0, middle), model, languages, usage);
    const second = await translateChunk(client, lang, chunk.slice(middle), model, languages, usage);
    return [...first, ...second];
}

/**
 * Translate all TODO entries per language, in chunks of CHUNK_SIZE texts
 * @param {Object<string, TodoEntry[]>} todoByLang
 * @param {string} model
 * @param {Object<string, LanguageData>} languages - source of the terminology reference
 * @param {boolean} verbose
 * @returns {Promise<Object<string, Array<string|undefined>>>} - per language, translations in entry order (undefined = failed)
 */
async function perLanguageTranslate(todoByLang, model, languages, verbose = verboseMode) {
    if (Object.keys(todoByLang).length === 0) {
        return {};
    }

    const client = createClient();
    const langCodes = Object.keys(todoByLang);
    const totalTexts = Object.values(todoByLang).flat().length;
    const usage = { input: 0, output: 0, requests: 0 };

    console.log(`\n🚀 Starting translation with Claude...`);
    console.log(`   Model: ${model} (effort: ${EFFORT})`);
    console.log(`   Languages: ${langCodes.length}`);
    console.log(`   Total texts: ${totalTexts}`);
    console.log(`   Chunk size: ${CHUNK_SIZE}\n`);

    const translations = {};
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < langCodes.length; i++) {
        const lang = langCodes[i];
        const langName = LANG_NAMES[lang] || lang;
        const entries = todoByLang[lang];
        const result = new Array(entries.length);

        console.log(`  [${i + 1}/${langCodes.length}] Translating ${lang} (${langName}): ${entries.length} texts...`);

        for (let offset = 0; offset < entries.length; offset += CHUNK_SIZE) {
            const chunk = entries.slice(offset, offset + CHUNK_SIZE);
            const label = `${offset + 1}-${offset + chunk.length}`;
            if (verbose) {
                console.log(`    📤 Requesting texts ${label}...`);
            }

            let translated;
            try {
                translated = await translateChunk(client, lang, chunk, model, languages, usage);
            } catch (error) {
                if (error instanceof Anthropic.AuthenticationError) {
                    // No later request can succeed either
                    throw new Error(describeError(error));
                }
                console.error(`    ✗ ${lang} texts ${label} failed: ${describeError(error)}`);
                continue;
            }

            chunk.forEach((entry, index) => {
                const text = translated[index];
                if (typeof text !== 'string' || !text.trim()) {
                    console.error(`    ✗ ${lang}.${entry.key}: empty translation`);
                } else if (placeholderSignature(text) !== placeholderSignature(entry.originalText)) {
                    console.error(`    ✗ ${lang}.${entry.key}: placeholders changed ("${text}") - kept as TODO`);
                } else {
                    result[offset + index] = text;
                }
            });
        }

        const translatedInLang = result.filter(text => text !== undefined).length;
        successCount += translatedInLang;
        errorCount += entries.length - translatedInLang;
        translations[lang] = result;
        console.log(`    ✓ ${lang}: ${translatedInLang}/${entries.length} translated`);
    }

    console.log(`\n  📊 Translation Progress: ${successCount}/${totalTexts} texts`);
    if (errorCount > 0) {
        console.log(`  ⚠️  ${errorCount} texts failed to translate (they stay [TODO])`);
    }

    const price = MODEL_PRICES[model];
    const cost = (usage.input * price.input + usage.output * price.output) / 1_000_000;
    console.log(
        `  💰 Usage: ${usage.requests} requests, ${usage.input} input / ${usage.output} output tokens ≈ $${cost.toFixed(3)} (estimate at ${model} prices)`,
    );

    return translations;
}

/**
 * Fix missing keys by adding placeholders
 * @param {Object<string, LanguageData>} languages
 * @param {Object} referenceData
 * @param {Object<string, SyncResult>} results
 * @param {boolean} dryRun
 * @param {boolean} verbose
 * @returns {number}
 */
function fixMissingKeys(languages, referenceData, results, dryRun = false, verbose = false) {
    let fixedCount = 0;

    for (const [lang, result] of Object.entries(results)) {
        if (result.missing.length === 0) continue;

        const langData = languages[lang];

        if (dryRun) {
            console.log(`\n  📋 Would add ${result.missing.length} keys to ${lang}.json:`);
            for (const key of result.missing) {
                const refValue = referenceData[key];
                console.log(`     + ${key}: "${PLACEHOLDER_PREFIX}${refValue}"`);
                fixedCount++;
            }
        } else {
            for (const key of result.missing) {
                const refValue = referenceData[key];
                langData.data[key] = `${PLACEHOLDER_PREFIX}${refValue}`;
                fixedCount++;

                if (verbose) {
                    console.log(`  + [${lang}] ${key}: "${PLACEHOLDER_PREFIX}${refValue}"`);
                }
            }

            writeJsonFile(langData.filePath, langData.data);
            console.log(`  ✓ Fixed ${result.missing.length} missing keys in ${lang}.json`);
        }
    }

    return fixedCount;
}

/**
 * Reconcile every language with the reference keys in memory.
 *
 * The resulting language data can be passed to the translation step. In dry-run
 * mode this makes the complete planned translation set visible without writing.
 *
 * @param {Object<string, LanguageData>} languages
 * @param {Object} referenceData
 * @param {Object<string, SyncResult>} results
 * @param {boolean} dryRun
 * @param {boolean} verbose
 * @returns {{added: number, removed: number}}
 */
function reconcileLanguageKeys(languages, referenceData, results, dryRun = false, verbose = false) {
    let added = 0;
    let removed = 0;

    for (const [lang, result] of Object.entries(results)) {
        const langData = languages[lang];
        let changed = false;

        for (const key of result.missing) {
            langData.data[key] = `${PLACEHOLDER_PREFIX}${referenceData[key]}`;
            added++;
            changed = true;

            if (verbose) {
                console.log(`  + [${lang}] ${key}: "${PLACEHOLDER_PREFIX}${referenceData[key]}"`);
            }
        }

        for (const key of result.extra) {
            delete langData.data[key];
            removed++;
            changed = true;

            if (verbose) {
                console.log(`  - [${lang}] ${key}`);
            }
        }

        if (changed && !dryRun) {
            writeJsonFile(langData.filePath, langData.data);
        }
    }

    return { added, removed };
}

/**
 * Main function for --fix with Ultra-Batch + Progress-Bar
 * @param {Object<string, LanguageData>} languages
 * @param {string} model
 * @param {boolean} dryRun
 * @param {boolean} verbose
 * @returns {Promise<TranslationResult>}
 */
async function fixWithTranslation(languages, model, dryRun = false, verbose = false) {
    // Step 1: Alle TODO-Einträge finden
    const { todoByLang, totalCount } = findAllTodoEntries(languages);

    if (totalCount === 0) {
        console.log('✓ No TODO entries found - all translations are complete!');
        return { translatedCount: 0, errorCount: 0 };
    }

    const langCount = Object.keys(todoByLang).length;
    console.log(`\n📋 Found ${totalCount} TODO entries in ${langCount} languages`);

    // Dry-Run: Nur anzeigen, was übersetzt würde
    if (dryRun) {
        console.log('\n🔍 DRY-RUN MODE - No changes will be made\n');
        console.log('Would translate the following:\n');

        for (const [lang, entries] of Object.entries(todoByLang)) {
            const langName = LANG_NAMES[lang] || lang;
            console.log(`  ${lang} (${langName}): ${entries.length} entries`);

            if (verbose) {
                for (const entry of entries) {
                    console.log(`    - ${entry.key}: "${entry.originalText}"`);
                }
            }
        }

        console.log(`\n  📊 Summary:`);
        console.log(`     Total languages: ${langCount}`);
        console.log(`     Total entries: ${totalCount}`);
        console.log(`     Model: ${model}`);
        const requestCount = Object.values(todoByLang).reduce(
            (sum, entries) => sum + Math.ceil(entries.length / CHUNK_SIZE),
            0,
        );
        console.log(`     API requests: ${requestCount} (chunks of up to ${CHUNK_SIZE} texts per language)`);

        return { translatedCount: 0, errorCount: 0, plannedCount: totalCount, dryRun: true };
    }

    // Step 2: translate per language in chunks
    let translations = {};
    try {
        translations = await perLanguageTranslate(todoByLang, model, languages, verbose);
        console.log('✓ All translations received!\n');
    } catch (error) {
        console.error(`\n✗ Translation failed: ${error.message}`);
        return { translatedCount: 0, errorCount: totalCount };
    }

    // Step 3: Übersetzungen anwenden mit Progress-Bar
    console.log('📝 Applying translations...\n');

    let translatedCount = 0;
    let errorCount = 0;
    let processed = 0;

    for (const [lang, entries] of Object.entries(todoByLang)) {
        const langTranslations = translations[lang];

        if (!Array.isArray(langTranslations)) {
            console.error(`  ✗ ${lang}: Invalid translation format (expected array)`);
            errorCount += entries.length;
            processed += entries.length;
            showProgressBar(processed, totalCount, `${lang} (failed)`);
            continue;
        }

        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const translatedText = langTranslations[i];

            if (translatedText && typeof translatedText === 'string') {
                languages[lang].data[entry.key] = translatedText;
                translatedCount++;

                if (verbose) {
                    console.log(`    ✓ [${lang}] ${entry.key}: "${translatedText}"`);
                }
            } else {
                console.error(`    ✗ ${lang}.${entry.key}: Missing translation`);
                errorCount++;
            }

            processed++;
            if (!verbose) {
                showProgressBar(processed, totalCount, lang);
            }
        }

        // Datei schreiben nach jeder Sprache
        writeJsonFile(languages[lang].filePath, languages[lang].data);

        if (!verbose) {
            console.log(`  ✓ Written ${lang}.json`);
        }
    }

    console.log('\n✓ All language files updated!\n');

    return { translatedCount, errorCount };
}

/**
 * Print sync status report
 * @param {Object<string, LanguageData>} languages
 * @param {Object<string, SyncResult>} results
 * @param {string[]} referenceKeys
 * @returns {boolean}
 */
function printReport(languages, results, referenceKeys) {
    console.log('\n=== i18n Sync Report ===\n');
    console.log(`Reference language: ${REFERENCE_LANG} (${LANG_NAMES[REFERENCE_LANG]})`);
    console.log(`Total keys in reference: ${referenceKeys.length}\n`);

    console.log('Language Status:');
    console.log('-'.repeat(60));

    let allSynced = true;

    for (const [lang, result] of Object.entries(results)) {
        const status = result.isSynced ? '✓ Synced' : '✗ Out of sync';
        const langName = LANG_NAMES[lang] || lang;
        console.log(`  ${lang.padEnd(6)} (${langName.padEnd(20)}): ${result.totalKeys} keys - ${status}`);

        if (!result.isSynced) {
            allSynced = false;
            if (result.missing.length > 0) {
                console.log(`         Missing: ${result.missing.length} keys`);
                if (result.missing.length <= 10) {
                    result.missing.forEach(k => console.log(`           - ${k}`));
                } else {
                    result.missing.slice(0, 5).forEach(k => console.log(`           - ${k}`));
                    console.log(`           ... and ${result.missing.length - 5} more`);
                }
            }
            if (result.extra.length > 0) {
                console.log(`         Extra: ${result.extra.length} keys`);
            }
        }
    }

    console.log('-'.repeat(60));

    if (allSynced) {
        console.log('\n✓ All language files are in sync!\n');
    } else {
        console.log('\n✗ Some language files need synchronization.');
        console.log('  Run with --todos to mark missing keys, or --fix to auto-translate.');
        console.log('  Add --dry-run to preview changes, or --verbose for detailed logs.\n');
    }

    return allSynced;
}

/**
 * Print detailed key report
 * @param {Object<string, LanguageData>} languages
 * @param {string[]} referenceKeys
 */
function printDetailedReport(languages, referenceKeys) {
    console.log('\n=== Detailed Key Report ===\n');

    for (const key of referenceKeys.sort()) {
        console.log(`\nKey: ${key}`);
        for (const lang of LANGUAGES) {
            if (!languages[lang]) continue;
            const value = languages[lang].data[key];
            const status = value ? '' : ' (MISSING)';
            const isPlaceholder = value && value.startsWith(PLACEHOLDER_PREFIX);
            const displayValue = isPlaceholder
                ? `[NEEDS TRANSLATION] ${value.slice(PLACEHOLDER_PREFIX.length)}`
                : value;
            console.log(`  ${lang}: ${displayValue}${status}${isPlaceholder ? ' [PLACEHOLDER]' : ''}`);
        }
    }
}

/**
 * Main function
 */
async function main() {
    // Check Node.js version first
    checkNodeVersion();

    const args = parseArgs();

    // Set global verbose flag
    verboseMode = args.verbose;

    if (args.help) {
        showHelp();
        process.exit(0);
    }

    // Validate the model only when a translation request can be made.
    if ((args.fix || args.sync) && !validateModel(args.model)) {
        process.exit(1);
    }

    console.log('i18n Sync Tool for ioBroker vis-2-widgets-collection\n');

    const { languages, referenceData } = loadAllLanguages();

    if (!referenceData) {
        console.error(`Failed to load reference language (${REFERENCE_LANG})`);
        process.exit(1);
    }

    const referenceKeys = Object.keys(referenceData);
    const results = checkSync(languages, referenceKeys);

    // Todos mode (ehemals --fix)
    if (args.todos) {
        if (args.dryRun) {
            console.log('🔍 DRY-RUN MODE - No changes will be made\n');
        }
        console.log(`${args.dryRun ? 'Would add' : 'Adding'} TODO placeholders for missing keys...\n`);

        const fixedCount = fixMissingKeys(languages, referenceData, results, args.dryRun, args.verbose);

        console.log(`\n${args.dryRun ? 'Would mark' : '✓ Marked'} ${fixedCount} keys with [TODO]`);

        if (!args.dryRun && fixedCount > 0) {
            console.log('  Run with --fix to translate them automatically.');
            const { languages: updatedLanguages } = loadAllLanguages();
            const updatedResults = checkSync(updatedLanguages, referenceKeys);
            printReport(updatedLanguages, updatedResults, referenceKeys);
        }
        process.exit(0);
    }

    // Dedupe mode - remove duplicate keys
    if (args.dedupe) {
        if (args.dryRun) {
            console.log('🔍 DRY-RUN MODE - No changes will be made\n');
        }
        console.log('🧹 Checking for duplicate keys in all language files...\n');

        const dedupeResults = dedupeAllLanguages(languages, args.dryRun, args.verbose);
        const totalDuplicates = printDedupeReport(dedupeResults, args.dryRun);

        // Exit with code 1 if duplicates were found (for CI/CD)
        process.exit(totalDuplicates > 0 ? 1 : 0);
    }

    // Full synchronization mode: reconcile the language key sets before translation.
    if (args.sync) {
        if (args.dryRun) {
            console.log('🔍 DRY-RUN MODE - No changes will be made\n');
        }
        console.log('🔄 Reconciling language keys...\n');

        const reconciliation = reconcileLanguageKeys(languages, referenceData, results, args.dryRun, args.verbose);
        console.log(`  ${args.dryRun ? 'Would add' : 'Added'} ${reconciliation.added} missing keys`);
        console.log(`  ${args.dryRun ? 'Would remove' : 'Removed'} ${reconciliation.removed} extra keys\n`);

        console.log('🔄 Auto-translating [TODO] entries via Claude...\n');
        console.log(`   Model: ${args.model}`);

        const result = await fixWithTranslation(languages, args.model, args.dryRun, args.verbose);

        console.log('═══════════════════════════════════════');
        console.log('       📊 Synchronization Summary');
        console.log('═══════════════════════════════════════');
        console.log(`  ${args.dryRun ? 'Would add' : 'Added'} missing keys: ${reconciliation.added}`);
        console.log(`  ${args.dryRun ? 'Would remove' : 'Removed'} extra keys: ${reconciliation.removed}`);
        const translationCount = result.dryRun ? result.plannedCount : result.translatedCount;
        console.log(`  ${args.dryRun ? 'Would translate' : 'Successfully translated'}: ${translationCount}`);
        if (result.errorCount > 0) {
            console.log(`  ✗ Failed: ${result.errorCount}`);
        }
        console.log('═══════════════════════════════════════\n');

        if (!args.dryRun) {
            const { languages: updatedLanguages, referenceData: updatedReferenceData } = loadAllLanguages();
            const updatedResults = checkSync(updatedLanguages, Object.keys(updatedReferenceData));
            printReport(updatedLanguages, updatedResults, Object.keys(updatedReferenceData));
        }

        process.exit(result.errorCount > 0 ? 1 : 0);
    }

    // Fix mode with per-language translation
    if (args.fix) {
        if (args.dryRun) {
            console.log('🔍 DRY-RUN MODE - No changes will be made\n');
        }
        console.log('🔄 Auto-translating [TODO] entries via Claude...\n');
        console.log(`   Model: ${args.model}`);

        const result = await fixWithTranslation(languages, args.model, args.dryRun, args.verbose);

        console.log('═══════════════════════════════════════');
        console.log('       📊 Translation Summary');
        console.log('═══════════════════════════════════════');

        if (result.dryRun) {
            console.log('  Mode: DRY-RUN (no changes made)');
        } else {
            console.log(`  ✓ Successfully translated: ${result.translatedCount}`);
            if (result.errorCount > 0) {
                console.log(`  ✗ Failed: ${result.errorCount}`);
            }
        }
        console.log('═══════════════════════════════════════\n');

        if (!args.dryRun && result.translatedCount > 0) {
            const { languages: updatedLanguages } = loadAllLanguages();
            const updatedResults = checkSync(updatedLanguages, referenceKeys);
            printReport(updatedLanguages, updatedResults, referenceKeys);
        }

        process.exit(result.errorCount > 0 ? 1 : 0);
    }

    // Report mode
    if (args.report) {
        printDetailedReport(languages, referenceKeys);
        process.exit(0);
    }

    // Check mode (default)
    const allSynced = printReport(languages, results, referenceKeys);

    if (!allSynced) {
        process.exit(1); // Exit with error code for CI
    }

    process.exit(0);
}

if (require.main === module) {
    main().catch(error => {
        console.error('\n❌ Fatal error:', error.message);
        if (verboseMode) {
            console.error(error.stack);
        }
        process.exit(1);
    });
}

// The chunked request, for test/i18nSync.test.js against a fake client
module.exports = { translateChunk };
