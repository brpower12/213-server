import { test as base, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MapDriver } from './map.js';

const here = fileURLToPath(new URL('../', import.meta.url));
const root = resolve(here, '../..');
const origin = 'https://season7.test';
const prefix = '/213-server/';
const font = resolve(here, 'node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2');
const localFile = /^(?:sheet\.html|(?:sheet-ui|season7-board|power-screenshot-import)\.css|(?:season7-[a-z-]+|sheet-ui|tactical-ui|migration-config|migration-round-manager|power-screenshot-(?:import|ocr)|capital-host|poll-time)\.js|season7-map\/(?:geography\.js|ark-core\.webp))$/;

export async function isolate(context, errors, creator, name='지도테스트') {
  context.on('console', msg => {
    if (msg.type() === 'error') errors.push('console.error / ' + msg.text());
  });
  context.on('weberror', e => errors.push('runtime / ' + (e.error()?.stack || e.error())));
  context.on('response', res => {
    if (res.status() >= 400) errors.push('HTTP ' + res.status() + ' / ' + new URL(res.url()).pathname);
  });
  await context.routeWebSocket('**/*', socket => {
    errors.push('WebSocket / ' + new URL(socket.url()).hostname);
    return socket.close();
  });
  // Local files or deterministic stubs only. Even a mistyped URL cannot reach
  // the real site, external CDNs, Supabase or an Apps Script endpoint.
  await context.route('**/*', async route => {
    const req = route.request();
    const { origin: host, pathname } = new URL(req.url());
    if (req.method() === 'GET') {
      if (host === origin && pathname.startsWith(prefix)) {
        const name = pathname.slice(prefix.length);
        if (name === 'capital.html' || localFile.test(name)) return route.fulfill({ path: resolve(root, name) });
        if (name === 'test-font.woff2') return route.fulfill({ path: font });
      }
      if (host === 'https://cdn.jsdelivr.net') {
        if (pathname === '/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js') {
          return route.fulfill({ path: resolve(here, 'support/backend.js') });
        }
        if (pathname.endsWith('/pretendardvariable-dynamic-subset.min.css')) {
          return route.fulfill({ contentType: 'text/css', body:
            `@font-face{font-family:"Pretendard Variable";font-weight:45 920;src:url("${origin}${prefix}test-font.woff2") format("woff2")}` });
        }
      }
    }
    errors.push(`Blocked ${req.method()} ${host}${pathname}`);
    return route.abort('blockedbyclient');
  });
  await context.addInitScript(({testOrigin,editor}) => {
    if (window === top && location.origin === testOrigin) localStorage.setItem('editorName', editor);
    addEventListener('unhandledrejection', e => console.error('unhandledrejection', String(e.reason)));
  }, {testOrigin:origin, editor:creator ? '부앙' : name});
}

export const test = base.extend({
  guard: [async ({ context }, use, testInfo) => {
    const errors = [];
    await isolate(context, errors, testInfo.tags.includes('@creator'));
    try {
      await use();
    } finally {
      if (errors.length) await testInfo.attach('browser-errors', { body: errors.join('\n'), contentType: 'text/plain' });
      expect(errors, 'Console, runtime, network').toEqual([]);
    }
  }, { auto: true }],

  map: async ({ page, hasTouch }, use) => {
    await page.goto(origin + prefix + 'sheet.html', { waitUntil: 'domcontentloaded' });
    const driver = new MapDriver(page, hasTouch);
    await driver.open();
    await use(driver);
  },
});
export { expect };
