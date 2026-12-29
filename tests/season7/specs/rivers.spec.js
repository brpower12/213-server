import {readFile} from 'node:fs/promises';
import {PNG} from 'pngjs';
import {test,expect} from '../support/fixture.js';

const host=(map,key)=>map.page.locator('#season7Field'+key);
const field=(map,id)=>map.frame.locator('#'+id);
async function number(map,id,value){
  const input=field(map,id);
  await input.fill(String(value));
  await input.blur();
}
async function standalone(map,restore=false){
  await map.click(map.page.locator('#season7EditorTab'));
  await map.ready();
  if(map.touch)await map.control('btnLeft');
  if(restore)await map.click(map.frame.locator('#battleList .battle-row'));
  else await map.control('btnBattleNew');
  if(map.touch&&await map.frame.locator('#panelLeft.open').count())await map.control('btnLeft');
  await map.ready();
  const battle=await map.field();
  expect(battle).toMatchObject({name:'전투맵 1',sourceKey:null,cols:100,rows:100});
  return battle;
}
async function manual(map){
  await standalone(map);
  await map.site('gate');
  await number(map,'tGateLength',19);
  await number(map,'tGateThickness',5);
  await map.tap(52.5,53.5);
  const {structures}=await map.field();
  expect(structures).toMatchObject([{kind:'gate',x:43,y:51,w:19,h:5,gateDir:'h'}]);
  return structures[0];
}
async function topWidth(map,value){
  await map.click(host(map,'Gate > summary'));
  await expect(host(map,'Depth')).toBeHidden();
  await host(map,'Width').fill(String(value));
  await map.click(host(map,'Apply'));
  await expect(host(map,'Gate > summary')).toHaveAccessibleName(new RegExp('관문 입구 '+value+'칸'));
}
async function restore(map,id){
  await expect.poll(()=>map.page.evaluate(id=>Object.entries(localStorage).some(([key,value])=>
    key.includes('season7-editor')&&JSON.parse(value).tacticalMaps?.[id]?.season7Rivers?.length
  ),id)).toBe(true);
  await map.page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  const loaded=await standalone(map,true);
  expect(loaded.id).toBe(id);
  return loaded;
}

test('@coords 독립 전장 X 44 Y 52의 19×5 관문에서 입구만 변경, 관문 수로와 복원',async({map})=>{
  test.slow();
  const gate=await manual(map);
  await expect(host(map,'Gate > summary')).toHaveAccessibleName(/관문 입구 5칸/);
  await topWidth(map,7);
  expect((await map.field()).structures).toEqual([{...gate,season7Entrance:7}]);
  await map.tool('select');
  await map.tap(52.5,53.5);
  await expect(field(map,'s7EntryWidth')).toHaveValue('7');
  await map.click(map.frame.getByRole('button',{name:'입구 한 칸 줄이기'}));
  await expect(field(map,'s7EntryWidth')).toHaveValue('6');
  await expect(host(map,'Gate > summary')).toHaveAccessibleName(/관문 입구 6칸/);
  await number(map,'s7EntryWidth',20);
  expect((await map.field()).structures).toEqual([{...gate,season7Entrance:6}]);
  await number(map,'s7EntryWidth',7);
  if(map.touch)await map.control('tacticalInspectorClose');
  await map.tool('river');
  await map.control('s7RiverGate');
  await number(map,'s7RiverWidth',5);
  const saved=await map.field();
  expect(saved.season7Rivers).toEqual([{x1:0,y1:53,x2:99,y2:53,width:5}]);
  expect(saved.structures).toEqual([{...gate,season7Entrance:7}]);
  const after=await restore(map,saved.id);
  expect(after.structures).toEqual(saved.structures);
  expect(after.season7Rivers).toEqual(saved.season7Rivers);
  await expect(host(map,'Gate > summary')).toHaveAccessibleName(/관문 입구 7칸/);
  await map.tool('river');
  await map.tap(52.5,53.5);
  await expect(field(map,'s7RiverWidth')).toHaveValue('5');
  await map.control('s7RiverRemove');
  expect((await map.field()).season7Rivers).toBeUndefined();
  expect((await map.field()).structures).toEqual(saved.structures);
});

test('@coords 수로의 가로, 세로, 대각선 드래그와 취소, 개별 폭, 삭제와 실행 취소',async({map})=>{
  test.slow();
  const blank=await map.battle();
  await map.tool('river');
  await expect(field(map,'s7RiverGate')).toBeDisabled();
  await expect(field(map,'s7RiverWidth')).toHaveValue('3');
  await map.drag([32.5,37.5],[48.5,37.5]);
  const h={x1:32,y1:37,x2:48,y2:37,width:3};
  expect((await map.field()).season7Rivers).toEqual([h]);
  await map.control('s7RiverNew');
  await map.control('s7RiverMore');
  await map.drag([43.5,45.5],[43.5,34.5]);
  const v={x1:43,y1:45,x2:43,y2:34,width:4};
  expect((await map.field()).season7Rivers).toEqual([h,v]);
  await map.drag([36.5,40.5],[42.5,46.5],map.touch);
  if(map.touch){
    expect((await map.field()).season7Rivers).toEqual([h,v]);
    await map.drag([36.5,40.5],[42.5,46.5]);
  }
  const d={x1:36,y1:40,x2:42,y2:46,width:4};
  expect((await map.field()).season7Rivers).toEqual([h,v,d]);
  await map.tap(34.5,37.5);
  await map.control('s7RiverLess');
  expect((await map.field()).season7Rivers).toEqual([{...h,width:2},v,d]);
  await map.control('btnUndo');
  expect((await map.field()).season7Rivers).toEqual([h,v,d]);
  await map.control('btnRedo');
  await map.control('zin');
  await map.tap(38.5,42.5);
  await map.control('s7RiverRemove');
  expect((await map.field()).season7Rivers).toEqual([{...h,width:2},v]);
  await map.tool('erase');
  await map.tap(43.5,42.5);
  expect((await map.field()).season7Rivers).toEqual([{...h,width:2}]);
  await map.control('btnUndo');
  expect((await map.field()).season7Rivers).toEqual([{...h,width:2},v]);
  expect((await map.field()).terrain).toEqual(blank.terrain);
});

test('@coords 세로로 돌린 관문의 입구와 강, 중복 추가 방지 및 전장 축소 보호',async({map})=>{
  test.slow();
  await manual(map);
  await map.tool('select');
  await map.tap(52.5,53.5);
  await number(map,'s7EntryWidth',8);
  await map.click(map.frame.locator('[data-selected-gate-dir="v"]'));
  await expect(map.frame.locator('.s7-manual-opening small')).toHaveText('금색 입구 / Y 50–57');
  expect((await map.field()).structures).toMatchObject([{x:50,y:44,w:5,h:19,gateDir:'v',season7Entrance:8}]);
  if(map.touch)await map.control('tacticalInspectorClose');
  await map.tool('river');
  await map.control('s7RiverGate');
  await map.control('s7RiverGate');
  await number(map,'s7RiverWidth',0);
  await expect(field(map,'s7RiverWidth')).toHaveValue('3');
  const before=await map.field();
  expect(before.season7Rivers).toEqual([{x1:52,y1:0,x2:52,y2:99,width:3}]);
  await map.frame.evaluate(()=>window.__resizeBattle(100,99));
  const after=await map.field();
  expect(after.rows).toBe(100);
  expect(after.season7Rivers).toEqual(before.season7Rivers);
  expect(after.structures).toEqual(before.structures);
});

test('@coords 전체 맵과 연결된 관문에서 기본 수로만 조절하고 초기화',async({map,page})=>{
  test.slow();
  await map.placement('gate');
  await map.click(page.locator('#season7FacilityGate button').nth(1));
  await map.tap(3.5,6);
  await map.click(page.locator('#season7FacilityFinish'));
  const before=await map.battle(3.5,6);
  const world=await map.state();
  await map.tool('river');
  await expect(field(map,'s7RiverGate')).toHaveText('기본 수로');
  await map.control('s7RiverGate');
  await expect(field(map,'s7RiverWidth')).toHaveValue('1');
  await number(map,'s7RiverWidth',6);
  const updated=await map.field();
  expect(updated.season7RiverWidth).toBe(6);
  expect(updated.season7Rivers).toBeUndefined();
  expect(updated.season7Gate).toEqual(before.season7Gate);
  await expect(host(map,'Gate > summary')).toHaveAccessibleName(/입구 5칸, 깊이 2칸/);
  await map.control('s7RiverRemove');
  const reset=await map.field();
  expect(reset.season7RiverWidth).toBeUndefined();
  expect(reset.structures).toEqual(before.structures);
  const after=await map.state();
  for(const prop of ['walls','cells','territory'])expect(after[prop]).toEqual(world[prop]);
});

test('@coords 작업영역 PNG에서 관문 양쪽의 입구 7칸과 수로 5칸을 직접 판독',async({map,page})=>{
  test.slow();
  await manual(map);
  await topWidth(map,7);
  await map.tool('river');
  await number(map,'s7RiverWidth',5);
  await map.control('s7RiverGate');
  const before=await map.field();
  await map.click(page.locator('#season7SavePng'));
  const [file]=await Promise.all([page.waitForEvent('download',{timeout:30000}),map.control('btnPngWork')]);
  expect(await file.failure()).toBeNull();
  const {width,height,data}=PNG.sync.read(await readFile(await file.path()));
  expect(width).toBe(map.touch?3960:5376);
  const scale=width/(100*32+20);
  expect(height).toBe(Math.round((9*32+20)*scale));
  const pixel=(col,row)=>{
    const x=Math.floor((10+col*32)*scale);
    const y=Math.floor((10+(row-49)*32)*scale);
    return data.readUIntBE((y*width+x)*4,3);
  };
  const cols=Array.from({length:19},(_,i)=>43+i);
  for(const y of [51.06,55.94]){
    expect(cols.filter(x=>pixel(x+.5,y)===0xf6d178)).toEqual([49,50,51,52,53,54,55]);
  }
  const rows=Array.from({length:9},(_,i)=>49+i);
  const water=rows.filter(y=>{
    const rgb=pixel(40.5,y+.5);
    return (rgb&255)>(rgb>>16);
  });
  expect(water).toEqual([51,52,53,54,55]);
  const after=await map.field();
  expect(after.structures).toEqual(before.structures);
  expect(after.season7Rivers).toEqual(before.season7Rivers);
});
