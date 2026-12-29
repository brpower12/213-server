import { expect } from '@playwright/test';

export class MapDriver {
  constructor(page, touch) {
    this.page = page;
    this.touch = !!touch;
  }

  click(locator) {
    return this.touch ? locator.tap() : locator.click();
  }

  async open({personal = true} = {}) {
    const nav = this.page.locator('nav button[data-view="tactical"]');
    await expect(nav).toBeVisible();
    await nav.evaluate(el => el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }));
    await this.click(nav);
    const host = this.page.locator('#season7EditorFrame');
    await expect(host.contentFrame().locator('#cv')).toBeVisible();
    this.frame = await (await host.elementHandle()).contentFrame();
    this.stage = this.frame.locator('#stage');
    const published = this.page.locator('#season7PublicOpen');
    await expect(published).toBeEnabled();
    if (personal && await published.getAttribute('aria-pressed') === 'true') {
      await this.click(this.page.locator('#season7OverviewTab'));
      await expect(published).toHaveAttribute('aria-pressed','false');
      await expect(published).toBeEnabled();
    }
    await this.frame.waitForFunction(editable => document.body.classList.contains('season7-overview') &&
      window.__app?.S.mapMode === 'world' && (!editable || window.__tacticalHost?.policy.workspaceCanEdit),personal);
    // The parent toolbar can wrap as its web font loads, resizing the
    // iframe even when the canvas font is already available.
    await Promise.all([this.page,this.frame].map(context=>context.evaluate(async()=>{
      await document.fonts.ready;
      await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    })));
    await this.ready();
  }

  async ready() {
    // Let the responsive toolbar finish moving before converting CSS pixels.
    await expect(this.stage).toBeVisible();
    // Resizing is debounced in the iframe. A visible stage can still have
    // a canvas (and hit testing) sized for the previous tool.
    await this.frame.waitForFunction(async () => {
      const stage = document.querySelector('#stage'), canvas = document.querySelector('#cv');
      const before = stage.getBoundingClientRect();
      const start = performance.now();
      do {
        await new Promise(done => requestAnimationFrame(done));
      } while (performance.now() - start < 105);
      const rect = stage.getBoundingClientRect();
      return before.width === rect.width && before.height === rect.height &&
        Math.abs(parseFloat(canvas.style.width) - rect.width) < 0.05 &&
        Math.abs(parseFloat(canvas.style.height) - rect.height) < 0.05;
    }, undefined, { timeout: 5000 });
  }

  state() {
    return this.frame.evaluate(() => window.__app.S);
  }

  field() {
    return this.frame.evaluate(() => {
      const s = window.__app.S;
      return s.tacticalMaps[s.tacticalKey];
    });
  }

  async tool(name) {
    await this.click(this.frame.locator(`#tools [data-ttool="${name}"]`));
    await this.ready();
  }

  async control(id) {
    await this.click(this.frame.locator('#' + id));
    await this.ready();
  }

  // CSS pixels in the parent page. The 44-unit world pitch and the 80-cell
  // local battle grid are different units. Do not share conversion factors.
  async layout() {
    await this.ready();
    const box = await this.stage.boundingBox();
    const s = await this.state();
    if (s.mapMode === 'world') {
      const { ox, oy, scale } = s.view;
      return { box, x: ox, y: oy, pitch: scale * 44, cols: 20, rows: 20 };
    }
    const { cols, rows, zoom, panX, panY } = s.tacticalMaps[s.tacticalKey];
    const { width, height } = box;
    const inset = Math.max(24, Math.min(48, width * 0.045));
    const available = axis => axis < 188 ? Math.max(1,axis-8) : Math.max(180,axis-2*inset);
    const pitch = Math.min(available(width) / cols,available(height) / rows) * zoom;
    return { box, cols, rows, pitch, x: (width - cols * pitch) / 2 + panX,
      y: (height - rows * pitch) / 2 + panY };
  }

  async point(col, row) {
    const { box, x, y, pitch } = await this.layout();
    const px = box.x + x + col * pitch, py = box.y + y + row * pitch;
    expect(px).toBeGreaterThan(box.x);
    expect(py).toBeGreaterThan(box.y);
    expect(px).toBeLessThan(box.x + box.width);
    expect(py).toBeLessThan(box.y + box.height);
    return [px, py];
  }

  async tap(col, row) {
    const pos = await this.point(col, row);
    if (this.touch) await this.page.touchscreen.tap(...pos);
    else await this.page.mouse.click(...pos);
    await this.ready();
  }

  async drag(from, to, cancel = false) {
    const a = await this.point(...from), b = await this.point(...to);
    if (this.touch) {
      const cdp = await this.page.context().newCDPSession(this.page);
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      const coords = t => [{ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, id: 1 }];
      try {
        await send('touchStart', coords(0));
        for (let n = 1; n <= 8; n++) await send('touchMove', coords(n / 8));
        await send(cancel ? 'touchCancel' : 'touchEnd', []);
      } finally {
        await cdp.detach();
      }
    } else {
      await this.page.mouse.move(...a);
      await this.page.mouse.down();
      await this.page.mouse.move(...b, { steps: 10 });
      await this.page.mouse.up();
    }
    await this.ready();
  }

  async battle(col = 4.5, row = 8.5) {
    await this.tap(col, row);
    await this.control('btnSeason7LinkedBattle');
    await this.frame.waitForFunction(() =>
      window.__app.S.mapMode === 'tactical' && window.__tacticalHost.policy.canEdit);
    await this.ready();
    return this.field();
  }

  async placement(poi) {
    await this.click(this.page.locator('#season7FacilityMenu > summary'));
    await this.click(this.page.locator(`#season7FacilityChoices [data-season7-poi="${poi}"]`));
    if (poi !== 'gate') await expect(this.page.locator('#season7FacilityFinish')).toBeVisible();
    await this.ready();
  }

  async site(poi) {
    await this.tool('site');
    const asset = this.frame.locator(`#assets [data-poi="${poi}"]`);
    await asset.scrollIntoViewIfNeeded();
    await this.click(asset);
    await this.ready();
    expect((await this.state()).tacticalPoi).toBe(poi);
  }
}
