import { resolve } from 'node:path';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { slowRoute } from './test/slow-route.mts';

export default defineConfig({
    // Serves the slow files the streaming tests use
    plugins: [slowRoute()],
    test: {
        // Jest-style globals (describe, it, expect, vi), so test files need no imports
        globals: true,
        include: ['test/**/*.test.ts'],
        // Serve on 127.0.0.1, not `localhost`, which Node can resolve to ::1 only.
        // The streaming tests then reach a second origin at `localhost`.
        api: { host: '127.0.0.1' },
        browser: {
            // Tests need a real AudioContext and HTMLAudioElement, so they run in a real browser
            enabled: true,
            headless: true,
            screenshotFailures: false,
            instances: [
                {
                    browser: 'chromium',
                    provider: playwright({
                        // Let audio start without a click
                        launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] },
                    }),
                },
                {
                    browser: 'firefox',
                    provider: playwright({
                        // Let audio start without a click
                        launchOptions: { firefoxUserPrefs: { 'media.autoplay.default': 0 } },
                    }),
                },
                {
                    browser: 'webkit',
                    provider: playwright(),
                    retry: 2,
                    // WebKit has no such setting, so click before each test
                    setupFiles: [resolve(import.meta.dirname, 'test/webkit-click.ts')],
                },
            ],
        },
    },
});
