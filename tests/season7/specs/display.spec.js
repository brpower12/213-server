import { test, expect } from '../support/fixture.js';

const mark = '#season7MarkMenu > summary';
const credit = '213 NXT / 부앙(Bu-ang)';

// Observe both the on-screen and off-screen contexts while leaving rendering
// and the app state intact. Some canvases store alpha at float32 precision.
async function watchText(map, trackSizes = []) {
  await map.frame.evaluate(trackSizes => {
    const fill = CanvasRenderingContext2D.prototype.fillText;
    window.drawnText = [];
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (trackSizes.includes(text)) {
        const font = Number(this.font.match(/([\d.]+)px/)[1]);
        window.drawnText.push({ text, font, screen: this.canvas.id === 'cv', x:args[0], y:args[1], width:args[2] });
      } else if (['213 NXT / 부앙(Bu-ang)', 'NXT', 'AST'].includes(text)) {
        window.drawnText.push({ text, screen: this.canvas.id === 'cv', level: Math.round(this.globalAlpha * 100) });
      }
      return fill.call(this, text, ...args);
    };
  }, trackSizes);
}
const drawn = map => map.frame.evaluate(() => window.drawnText.splice(0));

async function save(map) {
  const battle = (await map.state()).mapMode === 'tactical';
  const saveButton = map.page.locator('#season7SavePng');
  if (battle) await map.click(saveButton);
  const [file] = await Promise.all([
    map.page.waitForEvent('download', {timeout:20000}), battle ? map.control('btnPngFull') : map.click(saveButton)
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
  await expect(slider).toHaveAttribute('min','1');
  for (const level of [1,15,85,1]) {
    await slider.fill(String(level));
    await expect(page.locator('#season7MarkValue')).toHaveText(level + '%');
    await expect.poll(() => drawn(map)).toContainEqual({text:credit,screen:true,level});
  }
  expect(await save(map)).toContainEqual({text:credit,screen:false,level:1});
  const now = await map.state();
  for (const key of ['view','cells','walls','territory','arrows','tacticalMaps']) expect(now[key]).toEqual(state[key]);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  await map.click(page.locator(mark));
  await expect(slider).toHaveValue('1');
  await map.click(page.locator('#season7MarkReset'));
  await expect(slider).toHaveValue('36');
  await map.click(page.locator(mark));
  await watchText(map);
  await map.battle();
  await expect(map.frame.locator('#tWatermarkToggle, #btnTacticalWatermark:visible')).toHaveCount(0);
  await map.click(page.locator(mark));
  await expect(page.locator('#season7MarkOff')).toBeHidden();
  await slider.fill('1');
  await expect.poll(() => drawn(map)).toContainEqual({text:credit,screen:true,level:1});
  expect(await save(map)).toContainEqual({text:credit,screen:false,level:1});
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
  await watchText(map,['N','A']);
  await map.click(page.locator('#season7PaintToggle'));
  for (const x of [2,3,4]) await map.tap(x + .5, 8.5);
  await map.click(paintMenu);
  await map.click(peers.nth(1));
  await expect(team).toHaveValue(b.id);
  await map.click(paintMenu);
  for (const x of [2,3,4]) await map.tap(x + .5, 9.5);
  await map.click(page.locator('#season7PaintToggle'));
  const legend = page.locator('#season7TerritoryLegend li');
  await expect(legend).toHaveText(['N NXT 3칸','A AST 3칸']);
  const [first,second] = await legend.locator('i').evaluateAll(nodes =>
    nodes.map(el => [getComputedStyle(el).backgroundColor,getComputedStyle(el).backgroundImage]));
  expect(first[0]).toBe(second[0]);
  expect(first[1]).toBe('none');
  expect(second[1]).toContain('gradient');
  const draw = await drawn(map);
  expect(draw.map(d=>d.text)).toEqual(expect.arrayContaining(['N','A']));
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

test('6개, 4개 연맹의 무늬 선택, 자동 배정, 실행 취소와 날짜별 복원', async ({ map, page }) => {
  const get = id => page.locator('#season7' + id);
  const click = id => map.click(get(id));
  const menu = () => click('PaintMenu > summary');
  const pattern = n => click('PaintPatterns [data-pattern="' + n + '"]');
  const initial = await map.state();
  const red = initial.allies[0], blue = initial.allies[4];
  const peers = get('PaintPeers button');
  const groups = [];
  await menu();
  for (const [team, first, names] of [[red,'NXT',['AST','ZEN','ACE','RAY','FOX']], [blue,'ONE',['TWO','SKY','ICE']]]) {
    await get('PaintAlliance').selectOption(team.id);
    await get('PaintName').fill(first);
    await click('PaintRename');
    await expect(get('PatternLabel')).toHaveText(first + ' 무늬');
    await pattern(1);
    await expect(get('PatternState')).toHaveText('직접 선택 / 사선');
    for (const name of names) {
      await click('PaintAdd');
      await get('PaintNewName').fill(name);
      await click('PaintCreate');
      await expect(get('PatternLabel')).toHaveText(name + ' 무늬');
      await expect(get('PaintColor')).toHaveValue(team.color);
    }
    await expect(peers.locator('small')).toHaveText(['사선','단색','점','역사선','가로','세로'].slice(0,names.length+1));
    groups.push(await peers.evaluateAll(list => list.map(item => item.dataset.ally)));
  }
  const ast = groups[0][1];
  await get('PaintAlliance').selectOption(ast);
  await pattern(1);
  await expect(get('PatternNotice')).toContainText('NXT');
  await pattern('auto');
  await expect(get('PatternState')).toHaveText('자동 / 단색');
  await expect(get('PatternNotice')).toBeHidden();
  await pattern(0);
  await expect(get('PatternState')).toHaveText('직접 선택 / 단색');
  await menu();
  const lookup = async () => (await map.state()).allies.find(item => item.id === ast);
  await map.control('s7Undo');
  expect(await lookup()).not.toHaveProperty('season7Pattern');
  await map.control('s7Redo');
  expect(await lookup()).toMatchObject({name:'AST',season7Pattern:0});
  await click('QuickArrow');
  const buttons = get('ArrowChoices button');
  await expect(buttons).toHaveCount(16);
  const order = await buttons.evaluateAll(items => items.map(item => item.dataset.arrowAlly));
  expect(order.slice(0,10)).toEqual(groups.flat());
  await expect(buttons.first()).toHaveAttribute('title','NXT / 사선');
  await expect(buttons.nth(1)).toHaveAttribute('title','AST / 단색');
  await expect(buttons.first().locator('i')).toHaveCSS('background-image', /135deg/);
  await click('ArrowDone');
  const before = await map.state();
  for (const key of ['cells','walls','territory','arrows']) expect(before[key]).toEqual(initial[key]);
  const restored = await page.evaluate(({ base, state }) => {
    const progress = window.Season7Progress;
    return progress.compose(base, progress.overlayState(state, '2026-12-30')).allies;
  }, {base:initial, state:before});
  expect(restored).toEqual(before.allies);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  expect((await map.state()).allies).toEqual(before.allies);
  await map.battle();
  const teamSelect = map.frame.locator('#season7BattleAlly');
  expect(await teamSelect.locator('option').evaluateAll(list => list.slice(1,11).map(o => o.value))).toEqual(groups.flat());
  await teamSelect.selectOption(red.id);
  await map.tool('route');
  await map.tap(42.5,41.5);
  expect((await map.field()).routes).toMatchObject([{ally:red.id, color:red.color, x:42.5, y:41.5}]);
});

test('2진영 노랑 / 등록된 연맹과 기존 점령 칸을 유지하고 한 번에 되돌리기', async ({ map,page }) => {
  const menu = () => map.click(page.locator('#season7PaintMenu > summary'));
  const apply = page.locator('#season7FactionTwo');
  await menu();
  await page.locator('#season7PaintName').fill('NXT');
  await map.click(page.locator('#season7PaintRename'));
  await expect(page.locator('#season7PaintAlliance option:checked')).toHaveText('NXT');
  await map.click(page.locator('#season7PaintToggle'));
  await map.tap(4.5,8.5);
  await map.click(page.locator('#season7PaintToggle'));
  const before = await map.state();
  const nxt = before.territory['4,8'];
  await menu();
  await map.click(apply);
  await expect(apply.locator('b')).toHaveText('선택');
  await map.click(apply);
  await menu();
  const after = await map.state();
  expect(after.territory).toEqual(before.territory);
  expect(after.allies.filter(a=>a.name==='NXT')).toEqual([expect.objectContaining({id:nxt,color:'#b7a816'})]);
  expect(after.allies.filter(a=>a.color==='#b7a816').map(a=>a.name).sort()).toEqual(['AST','Jam','JamF','NXT']);
  await map.control('s7Undo');
  expect((await map.state()).allies).toEqual(before.allies);
  await map.control('s7Redo');
  expect((await map.state()).allies).toEqual(after.allies);
  expect((await map.state()).territory).toEqual(before.territory);
});

const tags = {N:'NXT',A:'AST',J:'Jam',J2:'JamF','보':'보라'};
const namesAndTags = [...Object.keys(tags),...Object.values(tags)];
async function territoryText(map) {
  await map.frame.evaluate(()=>{ window.drawnText.length=0; window.__app.draw(); });
  return (await drawn(map)).filter(item=>namesAndTags.includes(item.text));
}

// Test every cell touched by the dark backing, including the notch of an
// L-shaped holding. A correct text anchor alone would miss a hanging edge.
function checkLabel(item,areas,{x,y,pitch}) {
  const {font,text,width} = item, compact = Object.hasOwn(tags,text);
  const w = width + font*(compact ? .25 : .73);
  const narrow = compact && font<=11 && pitch<18.5 && /^[A-Z0-9]+$/.test(text);
  const h = font*(compact ? (narrow ? .86 : font<=11 ? 1 : 1.12) : 1.32);
  const left = item.x - (compact ? 0 : font*.1) - w/2;
  const top = item.y - font*(compact ? .04 : .045) - h/2;
  const cells = areas[tags[text]||text];
  for (let i=Math.floor((left-x)/pitch); i<=Math.floor((left+w-x)/pitch); i++) {
    for (let j=Math.floor((top-y)/pitch); j<=Math.floor((top+h-y)/pitch); j++) {
      expect(cells,text+' 영역 밖 '+i+','+j).toContainEqual([i,j]);
    }
  }
  return {left,top,w,h};
}

test('@coords 관문 위 점령 칸, 2진영 네 연맹과 다른 진영의 이름 / 맞춤, 축소, 확대, PNG', async ({map,page}) => {
  const menu = () => map.click(page.locator('#season7PaintMenu > summary'));
  const original = await map.state();
  await menu();
  await map.click(page.locator('#season7FactionTwo'));
  await expect(page.locator('#season7PaintPeers small')).toHaveText(['단색','사선','점','역사선']);
  const roster = (await map.state()).allies;
  const areas = {
    AST:[[15,12],[16,12],[17,12],[15,13],[16,13]], NXT:[[17,13]],
    Jam:[[8,8],[8,9]], JamF:[[1,7],[2,7],[3,7]], '보라':[[17,11],[18,11],[19,11]]
  };
  const names = Object.keys(areas).sort();
  for (const [name,tiles] of Object.entries(areas)) {
    const team = roster.find(t=>t.name===name);
    await page.locator('#season7PaintAlliance').selectOption(team.id);
    await map.click(page.locator('#season7PaintToggle'));
    for (const [x,y] of tiles) await map.tap(x+.5,y+.5);
    await map.click(page.locator('#season7PaintToggle'));
    await menu();
  }
  await menu();
  await watchText(map,namesAndTags);
  for (const control of ['zfit','zout']) {
    await map.control(control);
    const labels = await territoryText(map);
    expect(labels.map(item=>item.text).sort()).toEqual(Object.keys(tags).sort());
    const {x,y,pitch} = await map.layout();
    for (const item of labels) {
      expect(item.font).toBeGreaterThanOrEqual(map.touch ? 10 : 12);
      checkLabel(item,areas,{x,y,pitch});
    }
    const ast = labels.find(item=>item.text==='A');
    expect((ast.x-x)/pitch).toBeGreaterThan(15);
    expect((ast.x-x)/pitch).toBeLessThan(18);
    expect((ast.y-y)/pitch).toBeGreaterThan(12);
    expect((ast.y-y)/pitch).toBeLessThan(14);
  }
  await map.control('zfit');
  for (let step=0; step<6; step++) await map.control('zin');
  const zoomed = await territoryText(map);
  const layout = await map.layout();
  for (const item of zoomed) checkLabel(item,areas,layout);
  expect(zoomed.find(item=>item.text==='Jam').font).toBeGreaterThan(15);
  const output = (await save(map)).filter(item=>namesAndTags.includes(item.text));
  expect(output.map(item=>tags[item.text]||item.text).sort()).toEqual(names);
  for (const item of output) {
    expect(item.font).toBeGreaterThanOrEqual(44*6*(tags[item.text] ? .36 : .48));
    checkLabel(item,areas,{x:18,y:18,pitch:264});
  }
  expect((await map.state()).cells).toEqual(original.cells);
});

test('@coords 초소가 가득 찬 점령지 안쪽 약자와 고화질 저장, 다른 칸으로 밀리지 않음', async ({map,page})=>{
  await map.click(page.locator('#season7PaintMenu > summary'));
  await map.click(page.locator('#season7FactionTwo'));
  await map.click(page.locator('#season7PaintMenu > summary'));
  const areas = {JamF:[[14,0],[14,1],[14,2]], Jam:[[15,0],[15,1],[15,2]],
    NXT:[[18,0],[18,1],[18,2]], AST:[[19,0],[19,1],[19,2]]};
  await map.frame.evaluate(areas=>{
    const {S,draw}=window.__app;
    for (const [name,tiles] of Object.entries(areas)) {
      const team=S.allies.find(a=>a.name===name);
      for (const [x,y] of tiles) {
        S.territory[[x,y]]=team.id;
        S.cells[[x,y]]={poi:'outpost_faction',lvl:1,size:1,ally:null,markerScale:y<2?95:70};
      }
    }
    for (const x of [15,19]) S.cells[[x,1,'v']]={poi:'season7_crystal',anchor:'v',lvl:1,size:1,ally:null};
    // An isolated, entirely blocked square must not get an external label.
    S.cells['3,9']={poi:'outpost',lvl:2,size:1,markerScale:145};
    S.territory['3,9']=S.territory['18,0'];
    draw();
  },areas);
  await map.placement('gate');
  await map.click(page.locator('#season7FacilityGate button').first());
  await map.tap(18.5,6);
  await map.click(page.locator('#season7FacilityFinish'));
  await map.control('zfit');
  await expect(page.locator('#season7TerritoryLegend li')).toHaveText(['N NXT 4칸','A AST 3칸','J Jam 3칸','J2 JamF 3칸']);
  const original=await map.state();
  await watchText(map,namesAndTags);
  const results=[[await territoryText(map),await map.layout()]];
  if (map.touch) {
    await page.setViewportSize({width:360,height:800});
    await map.ready();
    await map.control('zfit');
    results.push([await territoryText(map),await map.layout()]);
  }
  const exported=(await save(map)).filter(item=>namesAndTags.includes(item.text));
  for (const [list,grid] of [...results,[exported,{x:18,y:18,pitch:264}]]) {
    expect(list.map(item=>item.text).sort()).toEqual(['A','J','J2','N']);
    for (const item of list) {
      const box=checkLabel(item,areas,grid);
      expect(item.font).toBeGreaterThanOrEqual(item.screen ? (map.touch ? 10 : 12) : .36*264);
      const left=(box.left-grid.x)/grid.pitch,top=(box.top-grid.y)/grid.pitch;
      const right=left+box.w/grid.pitch,bottom=top+box.h/grid.pitch;
      for (const [x,y] of areas[tags[item.text]]) {
        // Test against an inscribed 42% square in each post silhouette.
        expect(left>=x+.71||right<=x+.29||top>=y+.71||bottom<=y+.29).toBeTruthy();
      }
      for (const x of [15,19]) {
        expect(left>=x+.35||right<=x-.35||top>=1.35||bottom<=.65).toBeTruthy();
      }
    }
  }
  const after=await map.state();
  for (const field of ['allies','cells','walls','territory','arrows']) expect(after[field]).toEqual(original[field]);
  if (map.touch) {
    for (const [width,height] of [[320,640],[568,320]]) {
      await page.setViewportSize({width,height});
      await map.ready();
      const legend=page.locator('#season7TerritoryLegend');
      expect(await legend.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
      await map.click(map.frame.locator('#season7MarkerScale summary'));
      const button=map.frame.locator('#season7MarkerScaleAll');
      await expect(button).toBeVisible();
      const rect=await button.boundingBox(),stage=await map.stage.boundingBox();
      expect(rect.y+rect.height).toBeLessThanOrEqual(stage.y+stage.height);
      await map.click(map.frame.locator('#season7MarkerScale summary'));
    }
  }
});
