import { test, expect } from '../support/fixture.js';

const gateNames = ['진영 관문 I', '분쟁 관문', '진영 관문 II', '격전 관문',
  '진영 관문 III', '원정 관문', '금지구역 관문'];

test('@coords 신전, 가로 관문, 세로 관문, 쉘터 배치와 점유 칸', async ({ map }) => {
  await map.battle();
  // The legacy temple is labeled "참고 시설" in Season 7.
  await map.site('temple');
  await map.click(map.frame.locator('#tPlacePresets [data-size="3"]'));
  await map.tap(40.5, 40.5);
  expect((await map.field()).structures).toMatchObject([
    { kind: 'temple', x: 39, y: 39, w: 3, h: 3 },
  ]);
  await map.site('gate');
  await map.click(map.frame.locator('#tGateOrientation [data-gate-dir="h"]'));
  await map.tap(40.5, 35.5);
  await map.site('gate');
  await map.click(map.frame.locator('#tGateOrientation [data-gate-dir="v"]'));
  await map.tap(34.5, 41.5);
  await map.tool('shelter');
  map.page.once('dialog', dialog => dialog.accept('검증조'));
  await map.tap(44.5, 41.5);
  const field = await map.field();
  expect(field.structures).toMatchObject([
    { kind: 'temple', x: 39, y: 39, w: 3, h: 3 },
    { kind: 'gate', x: 36, y: 35, w: 9, h: 1, gateDir: 'h' },
    { kind: 'gate', x: 34, y: 37, w: 1, h: 9, gateDir: 'v' },
    { kind: 'shelter', x: 43, y: 40, w: 3, h: 3, name: '검증조' },
  ]);
  const occupied = new Set();
  for (const {x,y,w,h} of field.structures) {
    for (let i=x; i<x+w; i++) for (let j=y; j<y+h; j++) occupied.add([i,j].join(','));
  }
  expect(occupied.size).toBe(36);
});

test('@coords 방주 코어 연결, 원래 구역으로 복귀, 전투맵 재사용', async ({ map }) => {
  const world = await map.state();
  const linked = await map.battle(10, 10);
  expect(linked.sourceKey).toBe('9,9');
  expect(linked.structures).toMatchObject([
    { kind: 'supreme', main: true, x: 35, y: 35, w: 9, h: 9, lvl: 7 },
  ]);
  await map.control('zin');
  const zoom = (await map.field()).zoom;
  await map.click(map.page.locator('#season7OverviewTab'));
  await map.frame.waitForFunction(() => window.__app.S.mapMode === 'world');
  await map.ready();
  const next = await map.state();
  expect(next.cells['9,9']).toEqual({ ...world.cells['9,9'], battleId: linked.id });
  expect(next.view.scale).toBeCloseTo(world.view.scale, 6);
  const reopened = await map.battle(10, 10);
  expect(reopened.id).toBe(linked.id);
  expect(reopened.zoom).toBe(zoom);
  expect(reopened.structures).toEqual(linked.structures);
});

test('@coords 수로 위 대각선 관문과 인접 칸 보존', async ({ map }) => {
  const before = await map.state();
  await map.placement('gate');
  const choices = map.page.locator('#season7FacilityGate button');
  await map.click(choices.nth(4));
  await map.tap(5.7, 5.3);
  await map.click(map.page.locator('#season7FacilityFinish'));
  const after = await map.state();
  const gates = Object.entries(after.cells).filter(([key]) => !before.cells[key]);
  expect(gates).toHaveLength(1);
  const [key, gate] = gates[0];
  expect(gate).toMatchObject({ poi: 'gate', sub: gateNames[4], edge: 'h,5,5',
    diagonal: { start: [6,5], end: [5,6] } });
  expect(after.walls).toEqual(before.walls);
  for (const k of Object.keys(before.cells)) expect(after.cells[k]).toEqual(before.cells[k]);
  const field = await map.battle(5.5, 5.5);
  expect(field.sourceKey).toBe(key);
  expect(field.name).toContain(gateNames[4]);
});

test('@coords 일곱 종류의 관문을 실제 수로에 배치하고 경계 확인', async ({ map }) => {
  const segments = ['h,1,6', 'h,3,6', 'v,5,9', 'v,5,11', 'v,15,7', 'h,18,6', 'v,15,10'];
  const start = await map.state();
  const expectedWalls = { ...start.walls };
  for (const [index, edge] of segments.entries()) {
    const [orientation, x, y] = edge.split(',');
    expect(start.walls[edge], edge).toBeDefined();
    await map.placement('gate');
    const choices = map.page.locator('#season7FacilityGate button');
    await expect(choices).toHaveText(gateNames);
    await map.click(choices.nth(index));
    await map.tap(+x + (orientation === 'h' ? 0.5 : 0), +y + (orientation === 'v' ? 0.5 : 0));
    await map.click(map.page.locator('#season7FacilityFinish'));
    const current = await map.state();
    const gate = Object.values(current.cells).filter(site => site.edge === edge);
    expect(gate, gateNames[index]).toMatchObject([{ poi:'gate', sub:gateNames[index],
      orientation, waterBefore:start.walls[edge] }]);
    delete expectedWalls[edge];
    expect(current.walls).toEqual(expectedWalls);
  }
  const after = await map.state();
  expect(Object.keys(after.cells)).toHaveLength(Object.keys(start.cells).length + gateNames.length);
  for (const key of Object.keys(start.cells)) expect(after.cells[key]).toEqual(start.cells[key]);
});

test('@coords 대각선 한 칸의 양쪽 초소, 교차점 크리스털과 실행 취소, 다시 실행', async ({ map }) => {
  const before = await map.state();
  const place = async (kind, x, y) => {
    await map.placement(kind);
    await map.tap(x, y);
    await map.click(map.page.locator('#season7FacilityFinish'));
    await map.ready();
  };
  await place('outpost',5.25,5.25);
  await place('outpost_faction',5.75,5.75);
  const both = await map.state();
  expect(both.cells['5,5'].poi).toBe('outpost');
  expect(both.cells['5,5,p1'].poi).toBe('outpost_faction');
  for (const [key, offset] of [['5,5',0.25],['5,5,p1',0.75]]) {
    const coords = both.cells[key].offset;
    expect(coords).toHaveLength(2);
    const { pitch } = await map.layout();
    for (const value of coords) expect(Math.abs(value - offset)*pitch).toBeLessThan(1);
  }
  await place('season7_crystal',6,6);
  const full = await map.state();
  expect(full.cells['6,6,v']).toMatchObject({poi:'season7_crystal', anchor:'v'});
  expect(full.walls).toEqual(before.walls);
  await map.control('zin');
  const view = (await map.state()).view;
  await map.control('s7Undo');
  expect((await map.state()).cells).toEqual(both.cells);
  await map.control('s7Redo');
  const restored = await map.state();
  expect(restored.cells).toEqual(full.cells);
  expect(restored.walls).toEqual(before.walls);
  expect(restored.view).toEqual(view);
});

async function placeCrossing(map, sites) {
  for (const [kind,x,y,index] of sites) {
    await map.placement(kind);
    if (kind === 'gate') await map.click(map.page.locator('#season7FacilityGate button').nth(index));
    await map.tap(x,y);
    await map.click(map.page.locator('#season7FacilityFinish'));
  }
  await map.control('zfit');
}

test('@coords 두 초소와 상회 그림 크기, 기본과 확대에서 칸 중심 고정', async ({ map }) => {
  await placeCrossing(map, [['outpost',8.5,7.5],['outpost_faction',9.5,7.5],['market',10.5,7.5]]);
  const {cells} = await map.state();
  for (const large of [false,true]) {
    if (large) await map.control('season7FacilitySize');
    const {x,y,pitch} = await map.layout();
    // Measure the actual rendered sprites without changing selections or view.
    const icons = await map.frame.evaluate(() => {
      const ctx = document.querySelector('#cv').getContext('2d');
      const original = ctx.drawImage, icons = [];
      ctx.drawImage = function(...args) {
        const [image,x,y,w,h] = args;
        if (args.length === 5 && image.width === 144 && image.height === 144) icons.push([x+w/2,y+h/2,w*128/144]);
        return original.apply(this,args);
      };
      try { window.__app.draw(); } finally { ctx.drawImage = original; }
      return icons;
    });
    const symbol = pitch*(large ? .79 : .69);
    const post = Math.max(Math.min(16,pitch),symbol*23/18.6);
    for (const [col,size] of [[8.5,post],[9.5,post],[10.5,symbol*.92]]) {
      const sprite = icons.find(([cx,cy]) => Math.abs(cx-x-col*pitch)<.1 && Math.abs(cy-y-7.5*pitch)<.1);
      expect(sprite, '시설 중심 ' + col).toBeDefined();
      expect(sprite[2]).toBeCloseTo(size*.9, 3);
    }
    expect((await map.state()).cells).toEqual(cells);
  }
});

test('@coords 밀집 구간 확대 / 관문과 두 초소의 선택, 개별 삭제 및 좌표 복귀', async ({ map, page }) => {
  const focus = map.frame.locator('#season7FocusCluster');
  await expect(focus).toBeHidden();
  await placeCrossing(map, [
    ['gate',5.7,5.3,4], ['outpost',5.22,5.22],
    ['outpost_faction',5.78,5.78], ['season7_crystal',6,6]
  ]);
  const fitted = await map.state();
  expect(fitted.cells['6,6,v']).toMatchObject({poi:'season7_crystal',coordX:480,coordY:1120});
  const gate = map.frame.locator('#season7MarkerGate');
  const scale = map.frame.locator('#season7MarkerScaleName');
  for (const [x,y,name] of [[5.5,5.5,gateNames[4]], [5.154,5.5,'초소'], [5.846,5.5,'진영 초소']]) {
    await map.tap(x,y);
    await expect(focus).toBeVisible();
    if (name === gateNames[4]) await expect(gate).toHaveValue(name);
    else await expect(scale).toHaveText(name);
    await map.control('season7FocusCluster');
    await expect(focus).toBeHidden();
    const layout = await map.layout();
    expect(layout.pitch).toBeGreaterThan(150);
    for (const [offset,length] of [[layout.x,layout.box.width], [layout.y,layout.box.height]]) {
      expect(Math.abs(offset + 5.5 * layout.pitch - length / 2)).toBeLessThan(1);
    }
    await map.control('zfit');
    const restored = await map.state();
    for (const key of ['view','cells','walls','territory','arrows','tacticalMaps']) {
      expect(restored[key]).toEqual(fitted[key]);
    }
  }
  await map.control('season7FocusCluster');
  await map.click(page.locator('#season7EraseMenu > summary'));
  await map.click(page.locator('#season7FacilityErase'));
  await map.tap(5.846,5.5);
  const remaining = { ...fitted.cells };
  expect(remaining['5,5,p1'].poi).toBe('outpost_faction');
  delete remaining['5,5,p1'];
  expect((await map.state()).cells).toEqual(remaining);
  await map.control('s7Undo');
  expect((await map.state()).cells).toEqual(fitted.cells);
});

test('@coords 관문을 회전해도 수로 양쪽 초소와 추출지의 위치 유지', async ({ map, page }) => {
  await placeCrossing(map, [
    ['gate',14.4,5.4,1], ['outpost',14.25,5.75],
    ['outpost_faction',14.75,5.25], ['season7_crystal',14,6]
  ]);
  const before = await map.state();
  expect(before.cells['14,6,v'].poi).toBe('season7_crystal');
  const [key,gate] = Object.entries(before.cells).find(([,c]) => c.poi === 'gate' && c.sub === gateNames[1]);
  await map.tap(14.5,5.5);
  await map.control('season7FocusCluster');
  const scale = map.frame.locator('#season7MarkerScaleName');
  for (const dir of ['horizontal','vertical','rising','falling','auto']) {
    await map.placement('gate');
    await page.locator('#season7GateDirection').selectOption(dir);
    await map.click(page.locator('#season7GateRotate'));
    await map.tap(14.5,5.5);
    await expect(page.locator('#season7FacilityFinish')).toBeHidden();
    const after = await map.state();
    expect(after.cells).toEqual({ ...before.cells, [key]:dir === 'auto' ? gate : { ...gate, gateHeading:dir } });
    expect(after.walls).toEqual(before.walls);
    // Saved coordinates alone would miss markers that visually change banks.
    for (const [x,y,name] of [[14.154,5.5,'초소'],[14.846,5.5,'진영 초소'],[14,6,'이중 크리스털 추출지']]) {
      await map.tap(x,y);
      await expect(map.frame.locator('#season7MarkerScale')).toBeVisible();
      await expect(scale,dir).toHaveText(name);
    }
  }
});
