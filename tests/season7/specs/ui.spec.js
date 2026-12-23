import { test, expect } from '../support/fixture.js';

const toolbar = ['#season7OverviewTab', '#season7EditorTab', '#season7PublicOpen',
  '#season7WorkspaceAlliance', '#season7SharedMenu > summary', '#season7PaintToggle',
  '#season7PaintMenu > summary', '#season7QuickArrow', '#season7FacilityMenu > summary',
  '#season7EraseMenu > summary', '#season7MarkMenu > summary', '#season7SavePng'];

async function toolbarIssues(page, touch) {
  return page.evaluate(({ toolbar, touch }) => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth) issues.push('page scrolls horizontally');
    const rects = [];
    for (const id of toolbar) {
      const el = document.querySelector(id);
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.left < 0 || r.right > innerWidth) issues.push(id + ' outside viewport');
      if (touch && Math.min(r.width,r.height) < 44) issues.push(id + ' touch size ' + r.width + '/' + r.height);
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) issues.push(id + ' overflow');
      const text = el.getAttribute('aria-label') || el.innerText;
      if (!text.trim() || text.includes('\uFFFD')) issues.push(id + ' missing label');
      if (!getComputedStyle(el).fontFamily.includes('Pretendard')) issues.push(id + ' font');
      for (const [key,other] of rects) {
        if (other.left < r.right && r.left < other.right && other.top < r.bottom && r.top < other.bottom)
          issues.push(id + ' intersects ' + key);
      }
      rects.push([id,r]);
    }
    if (touch) {
      for (const row of [rects.slice(0,5), rects.slice(5)]) {
        if (row.some(([,r]) => Math.abs(r.y-row[0][1].y) > 1)) issues.push('uneven toolbar row');
      }
      if (rects.slice(5).some(([,r]) => Math.abs(r.width-rects[5][1].width) > 1)) issues.push('uneven tool widths');
    }
    return issues;
  }, { toolbar, touch });
}

test('화면 너비별 한글 글꼴, 도구 겹침, 연맹 메뉴와 닫기', async ({ map, page }, info) => {
  const sizes = map.touch ? [[320,640],[360,800],[372,828],[375,812],[390,844],[410,860],[412,915],[420,880],[430,932],[480,875],[481,875],[521,1154]] :
    [[1024,768],[1280,720],[1440,960],[1920,1080]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await map.ready();
    for (const doc of [page, map.frame]) {
      const loaded = await doc.evaluate(async () =>
        (await document.fonts.load('700 14px "Pretendard Variable"', '진영 관문')).length);
      expect(loaded).toBeGreaterThan(0);
    }
    const issues = await toolbarIssues(page, map.touch);
    if (map.touch) {
      const row = await map.frame.evaluate(() => {
        const bottom = document.querySelector('#stage').getBoundingClientRect().bottom;
        const items = Array.from(document.querySelectorAll('#tools #btnSeason7LinkedBattle, #s7History button, #tools .zoomctl button'),
          el => el.getBoundingClientRect()).filter(r => r.width).sort((a,b) => a.x-b.x);
        return {count:items.length, aligned:items.every((r,i) =>
          Math.abs(r.y-items[0].y) <= 1 && r.top >= bottom && r.bottom <= innerHeight+1 &&
          r.width >= 44 && r.height >= 44 && r.right <= innerWidth+1 && r.left >= (i ? items[i-1].right : 0))};
      });
      expect.soft(row, width + 'px 하단 도구').toEqual({count:7,aligned:true});
    }
    expect.soft(issues, width + 'px').toEqual([]);
    const quick = page.locator('#season7QuickArrow');
    await map.click(quick);
    const panel = page.locator('#season7ArrowMenu .season7-arrow-panel');
    await expect(panel).toBeVisible();
    await expect(panel.locator('#season7ArrowChoices button')).toHaveCount(8);
    const rect = await panel.boundingBox();
    await info.attach(width + 'px', { body: JSON.stringify({ width, height, issues, rect,
      grid:await map.stage.boundingBox() }), contentType: 'application/json' });
    expect.soft(rect.x).toBeGreaterThanOrEqual(0);
    expect.soft(rect.x + rect.width).toBeLessThanOrEqual(width);
    expect.soft(rect.y + rect.height).toBeLessThanOrEqual(height + 0.5);
    if (map.touch) await map.click(panel.locator('#season7ArrowDone'));
    else await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(quick).toBeFocused();
  }
});

test('@coords 전략 편집 8개 연맹과 8방향, 선택 색상과 화살표 위치', async ({ map }) => {
  await map.battle();
  const { allies } = await map.state();
  expect(allies).toHaveLength(8);
  const teams = map.frame.locator('#season7BattleAlly');
  await teams.selectOption(allies[7].id);
  await map.tool('route');
  await expect(teams).toHaveValue(allies[7].id);
  const directions = ['UL','U','UR','L','R','DL','D','DR'];
  if (map.touch) {
    const picker = map.frame.locator('#season7RouteDirection');
    await expect(picker).toBeVisible();
    expect(await picker.locator('option').evaluateAll(list => list.map(el => el.value))).toEqual(directions);
    await picker.selectOption('U');
    const tray = await map.frame.locator('#tacticalContextDock').boundingBox();
    const stage = await map.stage.boundingBox();
    expect(stage.height).toBeGreaterThan(160);
    expect(tray.y + tray.height <= stage.y + 1 || tray.y >= stage.y + stage.height - 1).toBe(true);
  } else {
    const quick = map.frame.locator('#season7RouteTeams button');
    await expect(quick).toHaveCount(8);
    await expect(quick.nth(7)).toHaveAttribute('aria-pressed','true');
    const buttons = map.frame.locator('#routeDirGrid button');
    expect(await buttons.evaluateAll(list => list.map(el => el.dataset.dir))).toEqual(directions);
    await map.click(map.frame.locator('#routeDirGrid [data-dir="U"]'));
  }
  await map.tap(42.5,41.5);
  expect((await map.field()).routes).toMatchObject([{ dir:'U', color:allies[7].color, x:42.5, y:41.5 }]);
});

test('지도 메뉴 너비와 정렬 / 지우기 6종, 영역 초기화, 관문 7종과 방향 변경', async ({ map, page }) => {
  const sizes = map.touch ? [[320,640],[568,320],[390,844]] : [[1024,768],[1440,960]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await map.ready();
    for (const [id,selector] of [
      ['Erase','.season7-erase-panel'], ['Shared','.season7-shared-panel'], ['Mark','.season7-mark-panel'],
      ['Paint','.season7-paint-panel'], ['Arrow','.season7-arrow-panel'],
      ['Facility','#season7FacilityPanel'], ['Facility','#season7GatePanel']
    ]) {
      const trigger = page.locator('#season7' + id + 'Menu > summary');
      const gate = selector === '#season7GatePanel';
      await map.click(gate ? page.locator('#season7FacilityChoices [data-season7-poi="gate"]') : trigger);
      const panel = page.locator(selector);
      await expect(panel).toBeVisible();
      await map.ready();
      await expect(page.locator('.season7-mode-tabs details[open]')).toHaveCount(1);
      const rect = await panel.boundingBox(), anchor = await trigger.boundingBox();
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(width);
      expect(rect.y + rect.height).toBeLessThanOrEqual(height);
      expect(anchor.x + anchor.width / 2).toBeGreaterThan(rect.x);
      expect(anchor.x + anchor.width / 2).toBeLessThan(rect.x + rect.width);
      expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      if (id !== 'Erase' && !gate) continue;
      const buttons = panel.locator(gate ? '.season7-gate-grid button' : 'button:not(#season7TerritoryReset)');
      const boxes = await buttons.evaluateAll(items => items.map(el => {
        const {y,width,height} = el.getBoundingClientRect();
        return {y,width,height,overflow:el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight};
      }));
      expect(boxes).toHaveLength(gate ? 8 : 6);
      if(!gate){
        const reset=await panel.locator('#season7TerritoryReset').boundingBox();
        expect(reset.height).toBeGreaterThanOrEqual(44);
        expect(reset.y).toBeGreaterThan(boxes[0].y+boxes[0].height);
        expect(reset.width).toBeLessThanOrEqual(rect.width);
      }
      for (const box of boxes) {
        expect(box.overflow).toBe(false);
        expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44);
        expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(1);
        expect(box.height).toBe(boxes[0].height);
        if (!gate) {
          expect(box.y).toBe(boxes[0].y);
          expect(box.y).toBeGreaterThanOrEqual(rect.y);
          expect(box.y + box.height).toBeLessThanOrEqual(rect.y + rect.height);
        }
      }
      if (gate) {
        await page.keyboard.press('Escape');
        await expect(page.locator('#season7FacilityPanel')).toBeVisible();
      }
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(page.locator('.season7-mode-tabs details[open]')).toHaveCount(0);
    }
  }
});

test('시설 지우기 잠금 표시와 해제 후 도구 선택', async ({ map, page }) => {
  const lock = page.locator('#season7FacilityLock');
  const erase = page.locator('#season7FacilityErase');
  for (const locked of [true,false]) {
    await map.click(page.locator('#season7FacilityMenu > summary'));
    await map.click(lock);
    await expect(lock).toHaveAttribute('aria-pressed', String(locked));
    await map.click(page.locator('#season7EraseMenu > summary'));
    if (locked) await expect(erase).toBeDisabled();
    else await expect(erase).toBeEnabled();
    await expect(erase).toHaveAccessibleName(locked ? '시설 삭제 잠김' : '시설 지우기');
    await expect(erase.locator('svg:visible')).toHaveCount(1);
  }
  await map.click(erase);
  await expect(erase).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.season7-erase-panel')).toBeHidden();
  await map.click(page.locator('#season7PaintToggle'));
  await expect(erase).toHaveAttribute('aria-pressed','false');
});
