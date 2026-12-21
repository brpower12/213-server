import { test, expect } from '../support/fixture.js';

const toolbar = ['#season7OverviewTab', '#season7EditorTab', '#season7PublicOpen',
  '#season7WorkspaceAlliance', '#season7SharedMenu > summary', '#season7PaintToggle',
  '#season7PaintMenu > summary', '#season7QuickArrow', '#season7FacilityMenu > summary',
  '#season7EraseMenu > summary', '#season7SavePng'];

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
    return issues;
  }, { toolbar, touch });
}

test('화면 너비 4종 / 한글 글꼴, 도구 겹침, 연맹 메뉴와 닫기', async ({ map, page }, info) => {
  const sizes = map.touch ? [[320,640],[375,812],[390,844],[430,932]] :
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
