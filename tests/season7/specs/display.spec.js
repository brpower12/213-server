import { test, expect } from '../support/fixture.js';

const mark = '#season7MarkMenu > summary';
const credit = '213 NXT / 부앙(Bu-ang)';

async function showBuildingTags(map){
  const style=map.page.locator('#season7TerritoryStyle');
  await map.click(map.page.locator(mark));
  await style.selectOption('sites');
  await expect.poll(async()=>(await map.state()).season7TerritoryStyle).toBe('sites');
  await map.click(map.page.locator(mark));
}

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
  await showBuildingTags(map);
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
  // Three tile tags per alliance. Arrow captions keep their full names.
  for (const name of ['NXT','AST']) {
    expect(exportText.filter(text=>text===name)).toHaveLength(1);
    expect(exportText.filter(text=>text===name[0])).toHaveLength(3);
  }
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

// Compare the owner and extent of each individual corner tag, even when
// adjacent cells have the same owner. All coordinates are in grid units.
function checkTags(items,areas,{x,y,pitch,box},blockedCorners=[]) {
  const expected=[];
  for (const [name,tiles] of Object.entries(areas)) {
    for (const [col,row] of tiles) {
      const px=x+col*pitch, py=y+row*pitch;
      if (box && (px+pitch<=0 || py+pitch<=0 || px>=box.width || py>=box.height)) continue;
      expected.push([col,row,name]);
    }
  }
  const actual=[];
  const bounds=items.map(item=>{
    const {font,text,width}=item;
    const h=font/pitch, w=(width+font*.22)/pitch;
    const left=(item.x-x)/pitch-w/2, top=(item.y-y)/pitch-h*.54;
    const col=Math.floor(left),row=Math.floor(top),dx=left-col,dy=top-row;
    actual.push([col,row,tags[text]]);
    expect(font).toBeLessThanOrEqual(item.screen ? 17.001 : pitch*.25);
    expect(h).toBeLessThanOrEqual(.25);
    expect(w).toBeLessThan(.46);
    expect(dx+w).toBeLessThan(1);
    expect(dy+h).toBeLessThan(1);
    expect(Math.min(dx,dy)).toBeLessThan(.04);
    const blocked=blockedCorners.includes(col+','+row);
    expect(Math.max(dx,dy)).toBeLessThan(blocked ? .5 : .04);
    return {left,top,right:left+w,bottom:top+h};
  });
  expect(actual.sort()).toEqual(expected.sort());
  return bounds;
}

test('@coords 관문 위 점령 칸, 2진영 네 연맹과 다른 진영의 이름 / 맞춤, 축소, 확대, PNG', async ({map,page}) => {
  await showBuildingTags(map);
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
    const {x,y,pitch} = await map.layout();
    checkTags(labels,areas,{x,y,pitch});
    for (const item of labels) expect(item.font/pitch).toBeGreaterThan(.2);
  }
  await map.control('zfit');
  for (let step=0; step<6; step++) await map.control('zin');
  const zoomed = await territoryText(map);
  const layout = await map.layout();
  checkTags(zoomed,areas,layout);
  expect(zoomed.filter(item=>item.text==='J')).toHaveLength(2);
  const output = (await save(map)).filter(item=>namesAndTags.includes(item.text));
  checkTags(output,areas,{x:18,y:18,pitch:264});
  for (const item of output) expect(item.font).toBeGreaterThan(264*.2);
  expect((await map.state()).cells).toEqual(original.cells);
});

test('@coords 초소가 가득 찬 점령지 안쪽 약자와 고화질 저장, 다른 칸으로 밀리지 않음', async ({map,page})=>{
  await showBuildingTags(map);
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
    // Even a large outpost has a little clearance next to its roof.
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
  areas.NXT.push([3,9]);
  for (const [list,grid] of [...results,[exported,{x:18,y:18,pitch:264}]]) {
    const bounds=checkTags(list,areas,grid,['15,1','19,1']);
    for (const {left,top,right,bottom} of bounds) {
      for (const [x,y] of Object.values(areas).flat()) {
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

test('@coords 400칸에 진영 초소와 연맹 약자를 하나씩 배치, 맞춤과 저장 좌표 일치', async ({map,page})=>{
  await showBuildingTags(map);
  await map.click(page.locator('#season7PaintMenu > summary'));
  await map.click(page.locator('#season7FactionTwo'));
  await map.click(page.locator('#season7PaintMenu > summary'));
  const areas={NXT:[],AST:[],Jam:[],JamF:[]};
  const names=Object.keys(areas);
  for (let y=0;y<20;y++) for (let x=0;x<20;x++) {
    areas[names[(x>=10?1:0)+(y>=10?2:0)]].push([x,y]);
  }
  await map.frame.evaluate(areas=>{
    const {S,draw}=window.__app;
    S.cells={};
    S.territory={};
    for (const [name,tiles] of Object.entries(areas)) {
      const team=S.allies.find(t=>t.name===name);
      team.name=(name.startsWith('J')?'#225':'#213')+'['+name+']';
      for (const [x,y] of tiles) {
        S.cells[[x,y]]={poi:'outpost_faction',lvl:1,size:1,ally:null,markerScale:70};
        S.territory[[x,y]]=team.id;
      }
    }
    draw();
  },areas);
  await map.control('zfit');
  const before=await map.state();
  await watchText(map,namesAndTags);
  const labels=await territoryText(map);
  const layout=await map.layout();
  const exported=(await save(map)).filter(item=>namesAndTags.includes(item.text));
  for (const [list,{x,y,pitch}] of [[labels,layout],[exported,{x:18,y:18,pitch:264}]]) {
    const cells=list.map(item=>{
      const dx=(item.x-x)/pitch,dy=(item.y-y)/pitch;
      const col=Math.floor(dx),row=Math.floor(dy);
      // Include the last row and column as well as the inner boundaries.
      if (dx-col>.22||dy-row>.18||item.font>pitch*.25) throw Error('약자 위치 또는 크기 오류 '+col+','+row);
      return [col,row,tags[item.text]];
    });
    const expected=Object.entries(areas).flatMap(([name,tiles])=>tiles.map(([i,j])=>[i,j,name]));
    expect(cells.sort()).toEqual(expected.sort());
  }
  expect((await map.state()).cells).toEqual(before.cells);
  expect((await map.state()).territory).toEqual(before.territory);
});

test('@coords 크리스털 소유 / 네 칸 교차점과 칸 중앙, 같은 진영 재점령, PNG, 복원과 해제', async ({map,page})=>{
  const click = id=>map.click(page.locator('#season7'+id));
  const menu = ()=>click('PaintMenu > summary');
  const legend = page.locator('#season7TerritoryLegend');
  await map.placement('season7_crystal');
  await map.tap(8,7);
  await map.tap(12.5,7.5);
  await click('FacilityFinish');
  await map.control('zfit');
  await menu();
  await click('FactionTwo');
  await expect(page.locator('#season7PaintPeers button')).toHaveCount(4);
  const {allies,cells} = await map.state();
  const id = name=>allies.find(team=>team.name===name).id;
  const select = name=>page.locator('#season7PaintAlliance').selectOption(id(name));
  await select('NXT');
  await click('PaintToggle');
  const territory = {};
  for (const col of [7,8]) for (const row of [6,7]) {
    await map.tap(col+.5,row+.5);
    territory[[col,row]]=id('NXT');
    expect((await map.state()).cells).toEqual(cells);
  }
  await map.tap(7.95,6.95);
  await map.tap(12.5,7.5);
  const claimed = structuredClone(cells);
  for (const key of ['8,7,v','12,7']) claimed[key].ally=id('NXT');
  expect((await map.state()).cells).toEqual(claimed);
  expect((await map.state()).territory).toEqual(territory);
  await expect(legend).toHaveText('N NXT 4칸 / 크리스털 2개');
  await menu();
  await select('AST');
  await menu();
  // Release across both grid lines, within the same visible crystal.
  await map.drag([7.98,6.98],[8.02,7.02]);
  const retaken = structuredClone(claimed);
  retaken['8,7,v'].ally=id('AST');
  expect((await map.state()).cells).toEqual(retaken);
  await expect(legend).toContainText('A AST 크리스털 1개');
  await click('PaintToggle');
  await map.control('s7Undo');
  expect((await map.state()).cells).toEqual(claimed);
  await map.control('s7Redo');
  expect((await map.state()).cells).toEqual(retaken);
  await watchText(map,['A','N','1','L1']);
  function checkCrystal(items,{x,y,pitch},col,row,code) {
    const badge=items.filter(t=>Math.abs(t.x-x-col*pitch)<pitch*.42&&Math.abs(t.y-y-row*pitch)<pitch*.45);
    expect(badge.map(t=>t.text)).toEqual([code,expect.stringMatching(/^L?1$/)]);
    expect(badge[0].x+badge[0].width/2).toBeLessThan(badge[1].x-badge[1].width/2);
  }
  for (const zoom of ['zfit','zin']) {
    await map.control(zoom);
    const layout=await map.layout();
    await map.frame.evaluate(()=>{window.drawnText.length=0;window.__app.draw();});
    const screen=(await drawn(map)).filter(t=>t.screen);
    checkCrystal(screen,layout,8,7,'A');
    checkCrystal(screen,layout,12.5,7.5,'N');
  }
  const png=await save(map);
  checkCrystal(png,{x:18,y:18,pitch:264},8,7,'A');
  checkCrystal(png,{x:18,y:18,pitch:264},12.5,7.5,'N');
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  await map.control('zfit');
  await map.tap(8,7);
  expect((await map.state()).cells).toEqual(retaken);
  await click('EraseMenu > summary');
  await click('PaintErase');
  await map.tap(7.95,6.95);
  await map.tap(7.95,6.95);
  retaken['8,7,v'].ally=null;
  expect((await map.state()).cells).toEqual(retaken);
  expect((await map.state()).territory).toEqual(territory);
  await expect(legend).toHaveText('N NXT 4칸 / 크리스털 1개');
});

test('@coords 크리스털 소유 / 약자 충돌, 밀집 구간, 끌기와 취소', async ({map,page})=>{
  await map.frame.evaluate(()=>{
    const {S,draw}=window.__app;
    for(const [id,name] of [['north','#251[Nova]'],['river','Nile']]){
      S.allies.push({id,name,color:S.allies[0].color});
    }
    for (const x of [7,8,11,12]) for (const y of [6,7]) {
      S.cells[[x,y]]={poi:'outpost_faction',lvl:1,size:1,ally:null,markerScale:95};
    }
    for(const [key,ally] of [['8,7,v','north'],['12,7,v','river']]){
      S.cells[key]={poi:'season7_crystal',anchor:'v',markerScale:160,ally, size:1,lvl:3};
    }
    draw();
  });
  await watchText(map,['NO','NI','3','L3']);
  await map.control('zfit');
  const {x,y,pitch}=await map.layout();
  await map.frame.evaluate(()=>{window.drawnText.length=0;window.__app.draw();});
  const labels=(await drawn(map)).filter(t=>t.screen&&t.font);
  for(const [col,code] of [[8,'NO'],[12,'NI']]){
    const badge=labels.filter(t=>Math.abs(t.x-x-col*pitch)<pitch*.42&&Math.abs(t.y-y-7*pitch)<pitch*.45);
    expect(badge.map(t=>t.text)).toEqual([code,expect.stringMatching(/^L?3$/)]);
  }
  const initial=await map.state();
  await map.click(page.locator('#season7PaintToggle'));
  await map.drag([8,7],[9,7.5]);
  await map.control('zfit');
  if(map.touch)await map.drag([12,7],[12.05,7.05],true);
  const after=await map.state();
  expect(after.cells).toEqual(initial.cells);
  expect(after.territory).toEqual(initial.territory);
  await map.control('zfit');
  await map.tap(8,7);
  const expected=structuredClone(initial.cells);
  expected['8,7,v'].ally=initial.allies[0].id;
  expect((await map.state()).cells).toEqual(expected);
  expect((await map.state()).territory).toEqual(initial.territory);
});

test('@coords 건물 가리기와 연맹명 가운데 표시, 작전 마커와 글자 크기, PNG와 복원', async ({map,page})=>{
  const el=id=>page.locator('#season7'+id);
  const click=id=>map.click(el(id));
  const tools=()=>click('MarkMenu > summary');
  await map.placement('market');
  await map.tap(8.5,7.5);
  await click('FacilityFinish');
  await click('PaintMenu > summary');
  await click('FactionTwo');
  await expect(el('PaintPeers button')).toHaveCount(4);
  const {allies,cells}=await map.state(),team=allies.find(t=>t.name==='AST');
  await el('PaintAlliance').selectOption(team.id);
  await click('PaintToggle');
  await map.tap(8.5,7.5);
  await expect(map.frame.locator('#season7MarkerScale')).toBeHidden();
  await expect(map.frame.locator('#season7MarkerLevel')).toBeHidden();
  await click('PaintToggle');
  await map.control('zfit');
  await watchText(map,['AST','내일 21시 점령','NXT']);
  const measure=async()=>map.frame.evaluate(()=>{
    const ctx=document.querySelector('#cv').getContext('2d');
    const draw=ctx.drawImage, icons=[];
    ctx.drawImage=function(img,x,y,w,h){
      if(img.width===144&&img.height===144)icons.push([x+w/2,y+h/2]);
      return draw.apply(this,arguments);
    };
    window.drawnText=[];
    try{window.__app.draw();}finally{ctx.drawImage=draw;}
    return {icons,text:window.drawnText.filter(t=>t.screen&&t.text==='AST')};
  });
  const {x,y,pitch}=await map.layout();
  const near=([a,b])=>Math.abs(a-x-8.5*pitch)<.2&&Math.abs(b-y-7.5*pitch)<.2;
  const before=await measure();
  expect(before.icons.some(near)).toBe(false);
  expect(before.text).toHaveLength(1);
  expect(before.text[0].x).toBeCloseTo(x+8.5*pitch,2);
  expect(before.text[0].y).toBeCloseTo(y+7.5*pitch+before.text[0].font*.045,2);
  expect(before.text[0].width).toBeLessThan(pitch);
  expect((await map.state()).cells).toEqual(cells);
  await tools();
  await el('NameSize').fill('130');
  await el('NameSize').blur();
  await el('PlanText').fill('내일 21시 점령');
  await el('PlanSize').fill('23');
  await click('PlanPlace');
  await map.tap(10.5,6.5);
  await map.tap(12.5,8.5);
  await click('PaintToggle');
  const placed=await map.state();
  expect(placed.season7NameSize).toBe(130);
  expect((await measure()).text[0].font).toBeGreaterThan(before.text[0].font);
  for(const key of ['10,6','12,8'])expect(placed.season7Plans[key]).toEqual({ally:team.id,kind:'target',text:'내일 21시 점령',size:23});
  const png=await save(map);
  expect(png.filter(t=>t.text==='내일 21시 점령')).toHaveLength(2);
  expect(png.find(t=>t.text==='AST').x).toBeCloseTo(18+8.5*264,2);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  await map.control('zfit');
  expect((await map.state()).season7Plans).toEqual(placed.season7Plans);
  await tools();
  await el('PlanKind').selectOption('text');
  await el('PlanText').fill('방어');
  await el('PlanSize').fill('25');
  await click('PlanPlace');
  await map.tap(10.5,6.5);
  expect((await map.state()).season7Plans['10,6']).toMatchObject({kind:'text',size:25,text:'방어'});
  await tools();await click('PlanErase');
  await map.tap(10.5,6.5);
  expect(Object.keys((await map.state()).season7Plans)).toEqual(['12,8']);
  await click('EraseMenu > summary');await click('PaintErase');
  await map.tap(8.5,7.5);
  expect((await map.state()).territory).toEqual({});
  expect((await map.state()).cells).toEqual(cells);
  const restored=await map.layout();
  expect((await measure()).icons.some(([a,b])=>Math.abs(a-restored.x-8.5*restored.pitch)<.2&&
    Math.abs(b-restored.y-7.5*restored.pitch)<.2)).toBe(true);
});

test('@coords 건물과 빈 땅에 점령 날짜 배치, 크기 손잡이와 이동, 원과 별, PNG',async({map,page})=>{
  test.setTimeout(90000);
  const el=id=>page.locator('#season7'+id),click=id=>map.click(el(id));
  const plans=async()=> (await map.state()).season7Plans;
  await map.placement('market');await map.tap(9.5,8.5);await click('FacilityFinish');
  await map.ready();
  const original=await map.state();
  await map.frame.evaluate(()=>{
    const {S,draw}=window.__app;
    const {width,height}=document.querySelector('#stage').getBoundingClientRect();
    Object.assign(S.view,{scale:76/44,ox:width/2-10*76,oy:height/2-9*76});
    draw();
  });
  await click('MarkMenu > summary');
  await el('PlanKind').selectOption('date');
  await el('PlanDate').fill('2026-12-30');
  await expect(el('PlanText')).toHaveValue('12/30');
  await el('PlanSize').fill('12');await el('PlanWidth').fill('110');
  await click('PlanPlace');
  await map.tap(9.5,8.5);
  const placed=(await plans())['9,8'];
  expect(placed).toMatchObject({kind:'date',date:'2026-12-30',text:'12/30',size:12,width:110});
  const grip=await map.frame.evaluate(()=>{
    const {S,draw}=window.__app,ctx=document.querySelector('#cv').getContext('2d');
    const original=ctx.arc;
    let pos;
    ctx.arc=function(x,y,r,...args){
      if(r===5||r===6)pos=[(x-S.view.ox)/76,(y-S.view.oy)/76];
      return original.call(this,x,y,r,...args);
    };
    try{draw();}finally{ctx.arc=original;}
    return pos;
  });
  expect(grip).toBeDefined();
  await map.drag(grip,[grip[0]+.43,grip[1]+.07]);
  const resized=(await plans())['9,8'];
  expect(resized.size).toBeGreaterThan(12);
  expect(resized.width).toBeGreaterThan(110);
  await click('PaintToggle');
  if(map.touch){
    await map.drag([9.5,8.5],[11.25,9.33],true);
    expect((await plans())['9,8']).toEqual(resized);
  }
  await map.drag([9.5,8.5],[11.25,9.33]);
  const moved=await plans();
  expect(Object.keys(moved)).toEqual(['11,9']);
  const [u,v]=moved['11,9'].offset;
  expect(Math.abs(u-.25)*76).toBeLessThan(1.5);
  expect(Math.abs(v-.33)*76).toBeLessThan(1.5);
  await map.control('s7Undo');
  expect(await plans()).toEqual({'9,8':resized});
  await map.control('s7Redo');
  expect(await plans()).toEqual(moved);
  await map.tap(11.25,9.33);
  await expect(el('PlanPlace')).toHaveText('변경 적용');
  await el('PlanDate').fill('2026-12-31');
  await el('PlanWidth').fill('95');
  await el('PlanSize').fill('11');
  await click('PlanPlace');
  await expect.poll(plans).toEqual({'11,9':{...moved['11,9'],width:95,size:11,date:'2026-12-31',text:'12/31'}});
  for(const [kind,x] of [['circle',9],['star',10]]){
    await click('MarkMenu > summary');
    await el('PlanKind').selectOption(kind);
    await el('PlanText').fill('');
    await click('PlanPlace');
    await map.drag([x+.5,9.8],[x+.24,9.44]);
    expect((await plans())[x+',9'].kind).toBe(kind);
    await click('PaintToggle');
  }
  await map.drag([10.24,9.44],[9.8,9.8]);
  expect((await plans())['9,9'].kind).toBe('circle');
  expect((await plans())['9,9,1'].kind).toBe('star');
  // A new ring directly over a deadline must not delete or obscure it.
  await click('MarkMenu > summary');
  await el('PlanKind').selectOption('circle');
  await el('PlanSize').fill('24');
  await click('PlanPlace');await map.tap(11.25,9.33);await click('PaintToggle');
  expect((await plans())['11,9'].text).toBe('12/31');
  expect((await plans())['11,9,1'].kind).toBe('circle');
  await map.tap(11.25,9.33);
  await expect(el('PlanKind')).toHaveValue('date');
  await click('PlanCancel');
  expect((await map.state()).cells).toEqual(original.cells);
  await watchText(map,['12/31']);
  const png=(await save(map)).filter(t=>t.text==='12/31');
  expect(png).toHaveLength(1);
  expect(png[0].x).toBeCloseTo(18+(11+u)*264,2);
  const saved=await plans();
  await page.reload({waitUntil:'domcontentloaded'});await map.open();
  expect(await plans()).toEqual(saved);
});

test('공유 미연결 / 날짜별 기기 저장, 같은 날 두 기록 보존, 복사본과 원본 분리',async({map,page})=>{
  const el=id=>page.locator('#season7'+id),click=id=>map.click(el(id));
  const offline=async()=>page.evaluate(()=>{window.__testSeason7={workspaces:[],records:[],bases:{},writes:[]};});
  const menu=async()=>{
    await click('SharedMenu > summary');
    await expect(el('SharedStatus')).toContainText('공유 미연결');
    await expect(el('LocalSave')).toBeEnabled();
  };
  await offline();
  await click('PaintToggle');await map.tap(8.5,7.5);await click('PaintToggle');
  await click('MarkMenu > summary');
  await el('PlanKind').selectOption('date');await el('PlanDate').fill('2027-01-03');
  await click('PlanPlace');await map.tap(12.41,8.27);await click('PaintToggle');
  const first=await map.state();
  expect(first.season7Plans['12,8'].text).toBe('01/03');
  expect(first.territory['8,7']).toBeTruthy();
  await menu();
  await el('LocalDate').fill('2027-01-02');await click('LocalSave');
  await expect(el('SharedStatus')).toContainText('2027-01-02 지도 저장 완료');
  await expect(el('LocalList option')).toHaveCount(1);
  await click('SharedMenu > summary');
  await map.placement('market');await map.tap(9.5,7.5);await click('FacilityFinish');
  const second=await map.state();
  expect(second.cells).not.toEqual(first.cells);
  await menu();await click('LocalSave');
  await expect(el('LocalList option')).toHaveCount(2);
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  await page.reload({waitUntil:'domcontentloaded'});await map.open();
  await offline();await menu();
  await expect(el('LocalList option')).toHaveCount(2);
  await el('LocalList').selectOption({index:1});
  await click('LocalOpen');
  await expect(el('EditorStatus')).toContainText('복사본');
  await map.ready();
  const copy=await map.state();
  expect(copy.cells).toEqual(first.cells);
  expect(copy.territory).toEqual(first.territory);
  expect(copy.season7Plans).toEqual(first.season7Plans);
  await menu();await click('SharedPersonal');
  await expect(el('EditorStatus')).toContainText('이 기기에 저장');
  await map.ready();
  expect((await map.state()).cells).toEqual(second.cells);
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  await menu();
  page.once('dialog',d=>d.dismiss());
  await click('LocalDelete');
  await expect(el('LocalList option')).toHaveCount(2);
  page.once('dialog',d=>d.accept());
  await click('LocalDelete');
  await expect(el('LocalList option')).toHaveCount(1);
  expect((await map.state()).cells).toEqual(second.cells);
  await page.evaluate(()=>{indexedDB.open=()=>{throw new DOMException('Storage denied','SecurityError');};});
  await click('LocalSave');
  await expect(el('SharedStatus')).toContainText('기기 저장 실패');
  await expect(el('Backup')).toBeEnabled();
  expect((await map.state()).cells).toEqual(second.cells);
});
