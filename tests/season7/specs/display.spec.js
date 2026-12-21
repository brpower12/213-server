import { test, expect } from '../support/fixture.js';

const mark = '#season7MarkMenu > summary';
const credit = '213 NXT / 부앙(Bu-ang)';

// Observe both the on-screen and off-screen contexts while leaving rendering
// and the app state intact. Some canvases store alpha at float32 precision.
async function watchText(map) {
  await map.frame.evaluate(() => {
    const fill = CanvasRenderingContext2D.prototype.fillText;
    window.drawnText = [];
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (['213 NXT / 부앙(Bu-ang)', 'NXT', 'AST'].includes(text)) {
        window.drawnText.push({ text, screen: this.canvas.id === 'cv', level: Math.round(this.globalAlpha * 100) });
      }
      return fill.call(this, text, ...args);
    };
  });
}
const drawn = map => map.frame.evaluate(() => window.drawnText.splice(0));

async function save(map) {
  const [file] = await Promise.all([
    map.page.waitForEvent('download', {timeout:20000}), map.click(map.page.locator('#season7SavePng'))
  ]);
  expect(await file.failure()).toBeNull();
  return (await drawn(map)).filter(item => !item.screen);
}

test('제작자 이외의 관리자 / 진하기 조절과 기기별 복원, 전략맵 숨김 우회 방지', async ({ map, page }) => {
  const slider = page.locator('#season7MarkStrength');
  const state = await map.state();
  await watchText(map);
  await map.click(page.locator(mark));
  await expect(page.locator('#season7MarkOff')).toBeHidden();
  for (const level of [15,85,64]) {
    await slider.fill(String(level));
    await expect(page.locator('#season7MarkValue')).toHaveText(level + '%');
    await expect.poll(() => drawn(map)).toContainEqual({text:credit,screen:true,level});
  }
  expect(await save(map)).toContainEqual({text:credit,screen:false,level:64});
  const now = await map.state();
  for (const key of ['view','cells','walls','territory','arrows','tacticalMaps']) expect(now[key]).toEqual(state[key]);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  await map.click(page.locator(mark));
  await expect(slider).toHaveValue('64');
  await map.click(page.locator('#season7MarkReset'));
  await expect(slider).toHaveValue('36');
  await map.click(page.locator(mark));
  await watchText(map);
  await map.battle();
  await expect(map.frame.locator('#tWatermarkToggle, #btnTacticalWatermark:visible')).toHaveCount(0);
  await map.click(page.locator(mark));
  await expect(page.locator('#season7MarkOff')).toBeHidden();
  await slider.fill('72');
  await expect.poll(() => drawn(map)).toContainEqual({text:credit,screen:true,level:72});
});

test('@creator 제작자 PIN 거부, 취소, 승인, PNG 숨김 및 자동 복원', async ({ map, page }) => {
  await page.clock.install();
  await watchText(map);
  const off = page.locator('#season7MarkOff');
  const pin = page.locator('#season7MarkPin');
  const confirm = page.locator('#season7PinDialog [type=submit]');
  await map.click(page.locator(mark));
  await map.click(off);
  await pin.fill('wrong');
  await map.click(confirm);
  await expect(page.locator('#season7PinError')).toBeVisible();
  await expect(pin).toHaveValue('');
  await map.click(page.locator('#season7PinCancel'));
  await map.click(page.locator(mark));
  await expect(off).toHaveText('숨기기');
  expect(await save(map)).toContainEqual({text:credit,screen:false,level:36});
  const hide = async () => {
    await map.click(page.locator(mark));
    await map.click(off);
    await pin.fill('offline-only');
    await map.click(confirm);
    await expect(off).toHaveText('다시 표시');
    await expect(page.locator('#season7MarkStrength')).toBeDisabled();
  };
  await hide();
  await drawn(map);
  expect(await save(map)).toEqual([]);
  await page.clock.fastForward(601000);
  await expect.poll(() => drawn(map)).toContainEqual({text:credit,screen:true,level:36});
  await hide();
  expect(JSON.stringify(await map.state())).not.toMatch(/offline-only|hiddenUntil/);
  expect(await page.evaluate(() => JSON.stringify([localStorage,sessionStorage]))).not.toMatch(/offline-only|hiddenUntil/);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  await map.click(page.locator(mark));
  await expect(off).toHaveText('숨기기');
  await expect(page.locator('#season7MarkStrength')).toBeEnabled();
});

test('@coords 같은 진영 색상의 NXT, AST / 무늬, 구역명, PNG, 두 지도 화살표와 복원', async ({ map, page }) => {
  const [a,b] = (await map.state()).allies;
  const paintMenu = page.locator('#season7PaintMenu > summary');
  const team = page.locator('#season7PaintAlliance');
  const peers = page.locator('#season7PaintPeers button');
  await map.click(paintMenu);
  for (const [id,name] of [[a.id,'NXT'],[b.id,'AST']]) {
    await team.selectOption(id);
    await page.locator('#season7PaintName').fill(name);
    await map.click(page.locator('#season7PaintRename'));
    await expect.poll(async () => (await map.state()).allies.find(t => t.id === id).name).toBe(name);
  }
  await page.locator('#season7PaintColor').selectOption(a.color);
  await expect(peers).toHaveCount(2);
  await expect(peers.nth(0)).toContainText('단색');
  await expect(peers.nth(1)).toContainText('사선');
  await map.click(peers.first());
  await expect(team).toHaveValue(a.id);
  await watchText(map);
  await map.click(page.locator('#season7PaintToggle'));
  for (const x of [2,3,4]) await map.tap(x + .5, 8.5);
  await map.click(paintMenu);
  await map.click(peers.nth(1));
  await expect(team).toHaveValue(b.id);
  await map.click(paintMenu);
  for (const x of [2,3,4]) await map.tap(x + .5, 9.5);
  await map.click(page.locator('#season7PaintToggle'));
  const legend = page.locator('#season7TerritoryLegend li');
  await expect(legend).toHaveText(['NXT 3칸','AST 3칸']);
  const [first,second] = await legend.locator('i').evaluateAll(nodes =>
    nodes.map(el => [getComputedStyle(el).backgroundColor,getComputedStyle(el).backgroundImage]));
  expect(first[0]).toBe(second[0]);
  expect(first[1]).toBe('none');
  expect(second[1]).toContain('gradient');
  const draw = await drawn(map);
  expect(draw.map(d=>d.text)).toEqual(expect.arrayContaining(['NXT','AST']));
  for (const [i,y] of [11.5,13.5].entries()) {
    await map.click(page.locator('#season7QuickArrow'));
    await map.click(page.locator('#season7ArrowChoices button').nth(i));
    await map.drag([2.5,y],[6.5,y]);
  }
  await map.click(page.locator('#season7PaintToggle'));
  await expect(page.locator('#season7PaintToggle')).toHaveAttribute('aria-pressed','false');
  const before = await map.state();
  expect(before.territory).toEqual({
    '2,8':a.id, '3,8':a.id, '4,8':a.id, '2,9':b.id, '3,9':b.id, '4,9':b.id,
  });
  expect(before.arrows).toMatchObject([{ally:a.id,color:a.color},{ally:b.id,color:a.color}]);
  const exportText = (await save(map)).map(item => item.text);
  for (const name of ['NXT','AST']) expect(exportText.filter(text=>text===name)).toHaveLength(2);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  const after = await map.state();
  for (const key of ['cells','walls','allies','arrows','territory']) expect(after[key]).toEqual(before[key]);
  await map.battle();
  await map.frame.locator('#season7BattleAlly').selectOption(b.id);
  await map.tool('route');
  await map.tap(42.5,41.5);
  expect((await map.field()).routes).toMatchObject([{ally:b.id,color:a.color,x:42.5,y:41.5}]);
});
