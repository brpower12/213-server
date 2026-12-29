import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { test, expect } from '../support/fixture.js';

const menu = '#season7FieldGate';
const ui = (map, key) => map.page.locator('#season7' + key);
const click = (map, key) => map.click(ui(map, key));
const settings = map => click(map, 'FieldGate > summary');

async function enter(map, x = 3.5, y = 6) {
  await map.placement('gate');
  await map.click(ui(map, 'FacilityGate button').nth(1));
  await map.tap(x, y);
  await click(map, 'FacilityFinish');
  const field = await map.battle(x, y);
  await expect(ui(map, 'FieldGate > summary')).toBeVisible();
  await expect(ui(map, 'FieldGate > summary')).toHaveAccessibleName(/입구 5칸, 깊이 2칸/);
  expect([field.cols, field.rows]).toEqual([80,80]);
  expect(field.season7Gate).toBeUndefined();
  return field;
}

async function apply(map, width, depth) {
  await click(map, 'FieldApply');
  await expect(map.page.locator(menu)).toHaveJSProperty('open',false);
  expect((await map.field()).season7Gate).toEqual({ width, depth });
}

async function workPng(map) {
  await click(map,'SavePng');
  const [file] = await Promise.all([map.page.waitForEvent('download'),map.control('btnPngWork')]);
  expect(await file.failure()).toBeNull();
  return file;
}

test('@coords 관문 입구의 양끝, 크기 적용과 실행 취소, 전체 맵 복귀와 다시 열기', async ({map, page}) => {
  const base = await enter(map);
  const world = await map.state();
  await settings(map);
  const hint = ui(map,'FieldHint');
  await expect(hint).toHaveText('가로 · X 38–42 / Y 40–41');
  const box = await page.locator('.season7-field-panel').boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
  for (const width of ['0','3.5','81','']) {
    await ui(map,'FieldWidth').fill(width);
    await expect(ui(map,'FieldApply')).toBeDisabled();
  }
  await click(map,'FieldReset');
  for (let i=0; i<2; i++) await click(map,'FieldGate [data-axis="width"][data-step="1"]');
  await expect(hint).toHaveText('가로 · X 37–43 / Y 40–41');
  expect(await map.field()).toEqual(base);
  await apply(map,7,2);
  await map.control('btnUndo');
  expect((await map.field()).season7Gate).toBeUndefined();
  await map.control('btnRedo');
  expect((await map.field()).season7Gate).toEqual({width:7,depth:2});
  const after = await map.state();
  for (const prop of ['walls','cells','territory']) expect(after[prop]).toEqual(world[prop]);
  await click(map,'OverviewTab');
  await expect(page.locator(menu)).toBeHidden();
  await map.frame.waitForFunction(() => window.__app.S.mapMode === 'world');
  await map.ready();
  const reopened = await map.battle(3.5,6);
  expect(reopened.id).toBe(base.id);
  expect(reopened.season7Gate).toEqual({width:7,depth:2});
  await settings(map);
  await click(map,'FieldReset');
  expect((await map.field()).season7Gate).toEqual({width:7,depth:2});
  await apply(map,5,2);
});

test('@coords 관문 바로 옆 3×3 쉘터 허용, 겹치는 배치와 확장 차단', async ({map,page}) => {
  await enter(map);
  await map.tool('shelter');
  await map.tap(39.5,39.5);
  expect((await map.field()).structures).toEqual([]);
  page.once('dialog', dialog => dialog.accept('NXT'));
  await map.tap(43.5,40.5);
  const field = await map.field();
  expect(field.structures).toMatchObject([{kind:'shelter',x:42,y:39,w:3,h:3}]);
  await settings(map);
  await ui(map,'FieldWidth').fill('7');
  await click(map,'FieldApply');
  await expect(ui(map,'FieldHint')).toHaveText(/X 43 · Y 40.*쉘터.*겹쳐/);
  expect(await map.field()).toEqual(field);
  await ui(map,'FieldWidth').fill('3');
  await apply(map,3,2);
  expect((await map.field()).structures).toEqual(field.structures);
  await map.tool('select');
  await map.drag([43.5,40.5],[39.5,40.5]);
  expect((await map.field()).structures).toEqual(field.structures);
});

test('@coords 세로 관문은 입구 폭이 Y축, 깊이가 X축', async ({map}) => {
  await enter(map,5,9.5);
  await settings(map);
  await expect(ui(map,'FieldHint')).toHaveText('세로 · X 40–41 / Y 38–42');
  await ui(map,'FieldWidth').fill('6');
  await ui(map,'FieldDepth').fill('1');
  await expect(ui(map,'FieldHint')).toHaveText('세로 · X 40 / Y 38–43');
  await apply(map,6,1);
  await map.control('zin');
  await map.control('zfit');
  expect((await map.field()).season7Gate).toEqual({width:6,depth:1});
});

test('@coords 대각선 관문의 방향과 경계, 회전된 모서리 옆 쉘터 배치', async ({map,page}) => {
  await enter(map,5.5,5.5);
  await settings(map);
  await expect(ui(map,'FieldHint')).toHaveText(/대각선 ↗/);
  await ui(map,'FieldWidth').fill('80');
  await ui(map,'FieldDepth').fill('34');
  await expect(ui(map,'FieldApply')).toBeDisabled();
  await ui(map,'FieldWidth').fill('11');
  await ui(map,'FieldDepth').fill('2');
  await apply(map,11,2);
  await map.tool('shelter');
  page.once('dialog',dialog=>dialog.accept('AST'));
  // Inside the bounding square but clear of the diagonal bridge.
  await map.tap(37.5,37.5);
  expect((await map.field()).structures).toMatchObject([{kind:'shelter',x:36,y:36,w:3,h:3}]);
});

test('@coords 관문 확대 후 작업영역 PNG는 좌우 여백 2칸과 입구 11칸을 모두 보존', async ({map}) => {
  await enter(map);
  await settings(map);
  await ui(map,'FieldWidth').fill('11');
  await ui(map,'FieldDepth').fill('4');
  await apply(map,11,4);
  await map.control('zfit');
  const before = await map.field();
  const file = await workPng(map);
  const {width,height,data} = PNG.sync.read(await readFile(await file.path()));
  expect(width).toBe(map.touch?3960:5376);
  // 11×4 cells plus two cells of margin on every side and a 10px frame.
  const ratio=width/(15*32+20);
  expect(height).toBe(Math.round((8*32+20)*ratio));
  for(const row of [2*32+.8,6*32-.8]){
    const y=Math.floor((10+row)*ratio);
    const entry=[];
    for(let col=0;col<15;col++){
      const x=Math.floor((10+(col+.5)*32)*ratio);
      const offset=(y*width+x)*4;
      if(data.toString('hex',offset,offset+3)==='f6d178')entry.push(col);
    }
    expect(entry).toEqual([2,3,4,5,6,7,8,9,10,11,12]);
  }
  expect(await map.field()).toEqual(before);
});

test('@creator 관문 전장 워터마크 빠른 조절, PIN 숨김, PNG와 즉시 복원', async ({map,page}) => {
  const field = await enter(map);
  const mark = () => click(map,'MarkMenu > summary');
  await expect(ui(map,'MarkMenu > summary')).toHaveAccessibleName(/워터마크/);
  await map.frame.evaluate(()=>{
    const fill=CanvasRenderingContext2D.prototype.fillText;
    window.credits=[];
    CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
      if(text==='213 NXT / 부앙(Bu-ang)'){
        const point=new DOMPoint(x,y).matrixTransform(this.getTransform());
        window.credits.push({screen:this.canvas.id==='cv',alpha:Math.round(this.globalAlpha*100),
          visible:point.x>0&&point.x<this.canvas.width&&point.y>0&&point.y<this.canvas.height});
      }
      return fill.call(this,text,x,y,...rest);
    };
  });
  const credits=()=>map.frame.evaluate(()=>window.credits.splice(0));
  const set=async level=>{
    const button=ui(map,`MarkMenu [data-strength="${level}"]`);
    await map.click(button);
    await expect(button).toHaveAttribute('aria-pressed','true');
    await expect(ui(map,'MarkValue')).toHaveText(level+'%');
    await expect.poll(credits).toContainEqual({screen:true,alpha:level,visible:true});
  };
  await mark();
  await set(5);
  await workPng(map);
  expect(await credits()).toContainEqual({screen:false,alpha:5,visible:true});
  await mark();
  await click(map,'MarkOff');
  await ui(map,'MarkPin').fill('offline-only');
  await map.click(page.locator('#season7PinDialog [type=submit]'));
  await expect(ui(map,'MarkValue')).toHaveText('숨김');
  await credits();
  await workPng(map);
  expect(await credits()).toEqual([]);
  await mark();
  await set(65);
  await set(36);
  await expect(ui(map,'MarkStrength')).toBeEnabled();
  expect(await map.field()).toEqual(field);
});

test('@coords 직접 놓는 관문도 3칸 설정 가능, 다른 전장에는 입구 설정을 숨김', async ({map,page}) => {
  await map.battle();
  await expect(page.locator(menu)).toBeHidden();
  await map.site('gate');
  const width=map.frame.locator('#tGateLength');
  await expect(width).toHaveValue('9');
  await width.fill('3');
  await width.blur();
  await expect(width).toHaveValue('3');
  await map.tap(40.5,40.5);
  expect((await map.field()).structures).toMatchObject([{kind:'gate',x:39,y:40,w:3,h:1,gateDir:'h'}]);
  const edit=map.frame.locator('#tGateEditLength');
  if(!await edit.isVisible())await map.control('btnRight');
  await edit.fill('1');
  await edit.blur();
  expect((await map.field()).structures).toMatchObject([{kind:'gate',x:40,y:40,w:1,h:1}]);
  await edit.fill('3');
  await edit.blur();
  await map.click(map.frame.locator('[data-selected-gate-dir="v"]'));
  expect((await map.field()).structures).toMatchObject([{kind:'gate',x:40,y:39,w:1,h:3,gateDir:'v'}]);
});

test('@coords 전장별 입구 크기와 인접 쉘터를 다른 관문과 분리해 새로고침 후 복원', async ({map,page}) => {
  const first=await enter(map);
  await settings(map);
  await ui(map,'FieldWidth').fill('9');
  await ui(map,'FieldDepth').fill('4');
  await apply(map,9,4);
  await map.tool('shelter');
  page.once('dialog',dialog=>dialog.accept('NXT'));
  await map.tap(39.5,36.5);
  const deployed=(await map.field()).structures;
  expect(deployed).toMatchObject([{kind:'shelter',x:38,y:35,w:3,h:3}]);
  await settings(map);
  await ui(map,'FieldDepth').fill('5');
  await click(map,'FieldApply');
  await expect(ui(map,'FieldHint')).toHaveText(/X 39 · Y 36.*쉘터.*겹쳐/);
  await settings(map);
  await click(map,'OverviewTab');
  await map.frame.waitForFunction(() => window.__app.S.mapMode==='world');
  await map.ready();
  const second=await enter(map,5,9.5);
  expect(second.id).not.toEqual(first.id);
  await settings(map);
  await ui(map,'FieldWidth').fill('4');
  await apply(map,4,2);
  await expect.poll(()=>page.evaluate(id=>Object.entries(localStorage).some(([key,value])=>
    key.includes('season7-editor')&&JSON.parse(value).tacticalMaps?.[id]?.season7Gate?.width===4
  ),second.id)).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  const {tacticalMaps}=await map.state();
  expect(tacticalMaps[first.id]).toMatchObject({season7Gate:{width:9,depth:4},structures:deployed});
  expect(tacticalMaps[second.id]).toMatchObject({season7Gate:{width:4,depth:2},structures:[]});
  await map.battle(3.5,6);
  await settings(map);
  await expect(ui(map,'FieldHint')).toHaveText('가로 · X 36–44 / Y 39–42');
});

test('@coords 관문 앞 쉘터를 덮는 전체 배치 이동과 전장 축소, 전체 맵 방향 변경 차단', async ({map,page})=>{
  const linked=await enter(map);
  await map.tool('shelter');
  page.once('dialog',dialog=>dialog.accept('AST'));
  await map.tap(39.5,37.5);
  const before=await map.field();
  expect(before.structures).toMatchObject([{kind:'shelter',x:38,y:36,w:3,h:3}]);
  const panel=map.frame.locator('.tactical-map-settings > summary');
  if(!await panel.isVisible())await map.control('btnRight');
  await map.click(panel);
  const nudge=map.frame.locator('[data-layout-shift="0,1"]');
  await map.click(nudge);
  expect((await map.field()).structures).toEqual(before.structures);
  await map.frame.locator('#tRows').fill('78');
  await map.control('tResize');
  expect(await map.field()).toEqual(before);
  await click(map,'OverviewTab');
  await map.frame.waitForFunction(() => window.__app.S.mapMode==='world');
  await map.ready();
  const world=await map.state();
  await map.placement('gate');
  await ui(map,'GateDirection').selectOption('vertical');
  await click(map,'GateRotate');
  await map.tap(3.5,6);
  const after=await map.state();
  expect(after.cells[linked.sourceKey]).toEqual(world.cells[linked.sourceKey]);
  expect(after.tacticalMaps[linked.id]).toEqual(before);
});

test('@creator 세로와 가로 전환 중 관문과 워터마크 설정은 모든 버튼을 화면 안에 표시', async ({map,page})=>{
  await enter(map);
  const sizes=map.touch?[[320,568],[360,800],[844,390]]:[[1024,768],[768,1024]];
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await map.ready();
    for(const [trigger,panel] of [['FieldGate','.season7-field-panel'],['MarkMenu','.season7-mark-panel']]){
      const toggle=()=>click(map,trigger+' > summary');
      await toggle();
      const control=page.locator(panel);
      await expect(control).toBeInViewport({ratio:.99});
      await expect.poll(()=>control.evaluate(el=>el.scrollWidth-el.clientWidth+el.scrollHeight-el.clientHeight)).toBe(0);
      await expect(control.locator('button:visible').last()).toBeInViewport({ratio:.99});
      await toggle();
    }
  }
});
