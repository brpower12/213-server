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

async function measureSprites(map) {
  // Measure the actual rendered sprites without changing selections or view.
  return map.frame.evaluate(() => {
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
}

test('@coords 두 초소와 상회 그림 크기, 기본과 확대에서 칸 중심 고정', async ({ map }) => {
  await placeCrossing(map, [['outpost',8.5,7.5],['outpost_faction',9.5,7.5],['market',10.5,7.5]]);
  const {cells} = await map.state();
  for (const large of [false,true]) {
    if (large) await map.control('season7FacilitySize');
    const {x,y,pitch} = await map.layout();
    const icons = await measureSprites(map);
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

async function selectSize(map,col,row) {
  await map.tap(col,row);
  const panel = map.frame.locator('#season7MarkerScale');
  await map.click(panel.locator('summary'));
  const number = panel.locator('input[type=number]');
  await expect(number).toBeVisible();
  return {panel,number,all:panel.locator('#season7MarkerScaleAll')};
}

test('@coords 크리스털 150%와 160%, 개별 조정, 같은 종류 일괄 적용과 한 번에 복구', async ({map,page}) => {
  await placeCrossing(map,[['season7_crystal',8,7],['season7_crystal',12,7]]);
  // Simulate an existing hand-adjusted plan, including two different levels.
  await map.frame.evaluate(()=>{
    const {S,draw} = window.__app;
    for (const col of [7,8,9,10,11,12]) for (const row of [6,7]) {
      S.cells[[col,row]]={poi:'outpost_faction',size:1,lvl:1,ally:null,markerScale:[9,10].includes(col)?70:95};
    }
    S.cells['12,7,v'].lvl=3;
    draw();
  });
  // A real placement records the fixture in undo history.
  await placeCrossing(map,[['market',10.5,5.5]]);
  const original = await map.state();
  const {x,y,pitch} = await map.layout();
  const measure = async () => {
    const sprites=await measureSprites(map);
    return [[8,7],[12,7],[8.5,6.5],[9.5,6.5],[10.5,5.5]].map(([col,row])=>{
      const sprite = sprites.find(([cx,cy])=>Math.abs(cx-x-col*pitch)<.01 && Math.abs(cy-y-row*pitch)<.01);
      expect(sprite,'시설 중심 '+col+','+row).toBeDefined();
      return sprite[2];
    });
  };
  const post = Math.max(Math.min(16,pitch),pitch*.69*23/18.6);
  const ratio = (pitch-2*Math.min(1.5,pitch*.035))/(post*18/23+pitch*.69);
  const base = pitch*.69/.86*ratio;
  const before = await measure();
  expect(before[0]).toBeCloseTo(base*1.5,3);
  expect(before[1]).toBeCloseTo(before[0],3);
  expect(before[2]).toBeCloseTo(post*ratio*.95*.9,3);
  expect(before[3]).toBeCloseTo(post*.70*.9,3);
  const {number,panel,all}=await selectSize(map,8,7);
  await expect(number).toHaveValue('150');
  await expect(all).toContainText('3개 모두 적용');
  await expect(all).toBeInViewport({ratio:.99});
  await expect(panel.locator('input[type=range]')).toHaveAttribute('max','160');
  await number.fill('161');
  await map.click(all);
  expect((await map.state()).cells).toEqual(original.cells);
  await number.fill('100');
  await map.click(panel.locator('#season7MarkerScaleApply'));
  const one = await map.state();
  expect(one.cells).toEqual({...original.cells,'8,7,v':{...original.cells['8,7,v'],markerScale:100}});
  const single = await measure();
  expect(single[0]).toBeCloseTo(base,3);
  expect(single.slice(1)).toEqual(before.slice(1));
  await number.fill('160');
  await map.click(all);
  const after = await map.state();
  const expected = structuredClone(original.cells);
  for (const site of Object.values(expected)) if (site.poi==='season7_crystal') site.markerScale=160;
  expect(after.cells).toEqual(expected);
  const both = await measure();
  expect(both[0]).toBeCloseTo(base*1.6,3);
  expect(both[1]).toBeCloseTo(both[0],3);
  expect(both.slice(2)).toEqual(before.slice(2));
  for (const key of ['territory','walls','arrows','tacticalMaps']) expect(after[key]).toEqual(original[key]);
  await map.click(panel.locator('summary'));
  await map.control('s7Undo');
  expect((await map.state()).cells).toEqual(one.cells);
  await map.control('s7Redo');
  expect((await map.state()).cells).toEqual(expected);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  expect((await map.state()).cells).toEqual(expected);
  const reopened=await selectSize(map,12,7);
  await expect(reopened.number).toHaveValue('160');
  await map.click(reopened.panel.locator('#season7MarkerScaleReset'));
  await expect(reopened.number).toHaveValue('150');
  expect((await map.state()).cells['12,7,v']).toEqual(original.cells['12,7,v']);
});

test('@coords 직선 관문 옆 초소 중심, 크기 일괄 변경 시 초소와 관문 종류 분리', async ({map})=>{
  await placeCrossing(map,[
    ['gate',18.5,6,0],['gate',5,9.5,0],['gate',5,11.5,1],
    ['outpost_faction',18.5,5.5],['outpost_faction',17.5,5.5],
    ['outpost',4.5,9.5],['outpost',3.5,9.5]
  ]);
  const initial = await map.state();
  const expected = structuredClone(initial.cells);
  for (const [x,y,name,percent,count] of [[18.5,5.5,'진영 초소',70,7],[4.5,9.5,'초소',70,2],[18.5,6,'진영 관문 I',80,3]]) {
    const {number,panel,all}=await selectSize(map,x,y);
    await expect(all).toHaveText(name+' '+count+'개 모두 적용');
    await number.fill(String(percent));
    await map.click(all);
    await map.click(panel.locator('summary'));
    for (const cell of Object.values(expected)) {
      if (cell.poi==='outpost_faction'&&name==='진영 초소'||cell.poi==='outpost'&&name==='초소'||
        cell.poi==='gate'&&cell.sub===name) cell.markerScale=percent;
    }
    expect((await map.state()).cells).toEqual(expected);
    if (name==='진영 관문 I') continue;
    const {x:ox,y:oy,pitch}=await map.layout(),sprites=await measureSprites(map);
    const widths = [x,x-1].map(col=>{
      const sprite=sprites.find(([cx,cy])=>Math.abs(cx-ox-col*pitch)<.01 && Math.abs(cy-oy-y*pitch)<.01);
      expect(sprite,'관문 옆 칸 중심 '+col+','+y).toBeDefined();
      return sprite[2];
    });
    expect(widths[0]).toBeCloseTo(widths[1],4);
  }
  expect((await map.state()).walls).toEqual(initial.walls);
});

test('@coords 상회 표식과 겹침, 일반 크기 분리 적용 및 원래 위치 유지', async ({map,page})=>{
  await placeCrossing(map,[['market',7.5,7.5],['market',11.5,7.5],['season7_crystal',12,7]]);
  const before=await map.state();
  const panel=await selectSize(map,7.5,7.5);
  const match=async col=>{
    const {x,y,pitch}=await map.layout();
    return (await measureSprites(map)).find(([a,b])=>Math.abs(a-x-col*pitch)<.2&&Math.abs(b-y-7.5*pitch)<.2)[2];
  };
  const normal=await match(7.5),crowded=await match(11.5);
  await expect(map.frame.locator('#season7ScaleCrowded')).toHaveText('겹침 1개 적용');
  await expect(map.frame.locator('#season7ScaleNormal')).toHaveText('일반 3개 적용');
  await panel.panel.locator('input[type=range]').fill('125');
  await expect(panel.number).toHaveValue('125');
  expect((await map.state()).cells).toEqual(before.cells);
  await map.click(map.frame.locator('#season7ScaleCrowded'));
  const after=await map.state();
  const expected=structuredClone(before.cells);
  expected['11,7'].markerScale=125;
  expect(after.cells).toEqual(expected);
  expect(await match(7.5)).toBeCloseTo(normal,3);
  expect(await match(11.5)).toBeGreaterThan(crowded*1.15);
  await panel.number.fill('65');
  await map.click(map.frame.locator('#season7ScaleNormal'));
  for(const key of ['7,7','13,13','2,12'])expected[key].markerScale=65;
  expect((await map.state()).cells).toEqual(expected);
  expect(await match(7.5)).toBeLessThan(normal*.8);
  await map.click(panel.panel.locator('summary'));
  await map.control('s7Undo');
  expect((await map.state()).cells).toEqual(after.cells);
  await map.control('s7Redo');
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  expect((await map.state()).cells).toEqual(expected);
});

async function focusCrossing(map,col,row,pitch=88) {
  await map.frame.evaluate(({col,row,pitch})=>{
    const {S,draw}=window.__app;
    const {width,height}=document.querySelector('#stage').getBoundingClientRect();
    Object.assign(S.view,{scale:pitch/44,ox:width/2-col*pitch,oy:height/2-row*pitch});
    draw();
  },{col,row,pitch});
}

test('@coords 대각선 관문 교차점의 상회와 크리스털은 100~160%에서 실제로 커지고 중심은 고정',async({map})=>{
  await placeCrossing(map,[['gate',5.5,5.5,0],['outpost_faction',5.25,5.25],['outpost',5.75,5.75],
    ['season7_crystal',6,6],['market',6.5,6.5],['outpost',6.5,5.5],['outpost',5.5,6.5]]);
  await focusCrossing(map,6,6);
  const initial=await map.state();
  for(const [key,c] of [['6,6,v',6],['6,6',6.5]]){
    const {number,panel}=await selectSize(map,c,c);
    let last=0;
    for(const pct of [100,125,140,150,160]){
      await number.fill(String(pct));
      await map.click(panel.locator('#season7MarkerScaleApply'));
      const {x,y,pitch}=await map.layout();
      const sprite=(await measureSprites(map)).find(([a,b])=>Math.abs(a-x-c*pitch)<.2&&Math.abs(b-y-c*pitch)<.2);
      expect(sprite,key+' 중심').toBeDefined();
      expect(sprite[2],key+' '+pct+'%').toBeGreaterThan(last);
      last=sprite[2];
    }
    await map.click(panel.locator('summary'));
    expect((await map.state()).cells[key].markerScale).toBe(160);
  }
  expect((await map.state()).cells).toEqual({...initial.cells,
    '6,6':{...initial.cells['6,6'],markerScale:160},'6,6,v':{...initial.cells['6,6,v'],markerScale:160}});
});

test('@coords 수로 양안 점령과 해제, 양쪽 대각선의 실제 남은 초소와 반 칸 집계',async({map,page})=>{
  const click=id=>map.click(page.locator('#season7'+id));
  await placeCrossing(map,[['gate',5.5,5.5,0],['outpost_faction',5.25,5.25],['outpost',5.75,5.75],
    ['gate',14.5,5.5,0],['outpost_faction',14.25,5.75],['outpost',14.75,5.25]]);
  const {cells}=await map.state();
  await click('PaintMenu > summary');
  await click('FactionTwo');
  await expect(page.locator('#season7PaintPeers button')).toHaveCount(4);
  const teams=(await map.state()).allies;
  const nxt=teams.find(t=>t.name==='NXT').id,ast=teams.find(t=>t.name==='AST').id;
  await page.locator('#season7PaintAlliance').selectOption(nxt);
  await click('PaintToggle');
  const count=async col=>{
    const {x,y,pitch}=await map.layout();
    return (await measureSprites(map)).filter(([a,b])=>Math.abs(a-x-(col+.5)*pitch)<pitch/2&&Math.abs(b-y-5.5*pitch)<pitch/2);
  };
  const land=async()=> (await map.state()).territory;
  await focusCrossing(map,5.5,5.5);
  expect(await count(5)).toHaveLength(2);
  await map.tap(5.15,5.5);
  expect(await land()).toEqual({'5,5,nw':nxt});
  await expect(page.locator('#season7TerritoryLegend')).toContainText('0.5칸');
  const [post]=await count(5);
  expect(await count(5)).toHaveLength(1);
  const {x,pitch}=await map.layout();
  expect(post[0]).toBeGreaterThan(x+5.5*pitch);
  await map.tap(5.5,5.5);
  expect(await land()).toEqual({'5,5,nw':nxt});
  await focusCrossing(map,14.5,5.5);
  await map.tap(14.15,5.5);
  expect(await land()).toEqual({'5,5,nw':nxt,'14,5,sw':nxt});
  expect(await count(14)).toHaveLength(1);
  await click('PaintMenu > summary');
  await page.locator('#season7PaintAlliance').selectOption(ast);
  await click('PaintMenu > summary');
  await map.tap(14.85,5.5);
  const both={'5,5,nw':nxt,'14,5,sw':nxt,'14,5,ne':ast};
  expect(await land()).toEqual(both);
  expect(await count(14)).toHaveLength(0);
  await click('EraseMenu > summary');await click('PaintErase');
  await map.tap(14.15,5.5);
  const erased={'5,5,nw':nxt,'14,5,ne':ast};
  expect(await land()).toEqual(erased);
  expect(await count(14)).toHaveLength(1);
  await map.control('s7Undo');
  expect(await land()).toEqual(both);
  await map.control('s7Redo');
  expect(await land()).toEqual(erased);
  await page.reload({waitUntil:'domcontentloaded'});await map.open();
  expect(await land()).toEqual(erased);
  expect((await map.state()).cells).toEqual(cells);
});
