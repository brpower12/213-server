import { fileURLToPath } from 'node:url';

// Keep Playwright's pinned browser in this test project, including on CI.
process.env.PLAYWRIGHT_BROWSERS_PATH ??= fileURLToPath(new URL('../.browsers/', import.meta.url));
await import('@playwright/test/cli');
