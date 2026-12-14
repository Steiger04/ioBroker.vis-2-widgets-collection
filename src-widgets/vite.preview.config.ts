import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Standalone config for the preview-image generator (scripts/gen-previews.mjs).
//
// Intentionally a SEPARATE config, modelled on vitest.config.ts: NO Module
// Federation — that plugin is build-only and crashes a non-build
// (createServer / Node) context. Keeping this isolated means
// vite.config.ts stays byte-for-byte unchanged, so the production MF build is
// untouched. `?inline` (used by core/theme/fontCatalogue for bundled woff2)
// stays active because it is a Vite default.
export default defineConfig({
    plugins: [react()],
    // `@/…` names a module by its path under src/ (ADR-0146), as in tsconfig.json and vite.config.ts.
    resolve: {
        alias: [{ find: /^@\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) }],
    },
});
