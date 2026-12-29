import { test,expect,isolate } from '../support/fixture.js';
import { MapDriver } from '../support/map.js';

const workspace={id:710,season_key:'season7',server_name:'213',alliance_name:'NXT',role:'manage'};
const panel=(map)=>{
  const el=id=>map.page.locator('#season7'+id);
  const click=id=>map.click(el(id));
  const menu=async()=>{
    if(!await el('SharedMenu').evaluate(e=>e.open))await click('SharedMenu > summary');
    await expect(el('SharedReload')).toBeEnabled();
  };
  return {el,click,menu};
};

test('@coords 전략 편집과 전장 → 공용지도 → 전체 맵 복귀 시 개인 배치 보존',async({map})=>{
  const {el,click}=panel(map);
  await click('EditorTab');
  await expect(el('EditorTab')).toHaveAttribute('aria-selected','true');
  const initial=await map.state();
  await click('PublicOpen');
  await expect(el('PublicOpen')).toHaveAttribute('aria-pressed','true');
  await expect(el('EditorStatus')).toContainText('보기 전용');
  expect((await map.state()).cells['9,9'].poi).toBe('supreme');
  await click('OverviewTab');
  await expect(el('EditorTab')).toBeEnabled();
  await map.ready();
  expect((await map.state()).cells).toEqual(initial.cells);
  await map.battle();
  const edited=await map.state();
  await click('PublicOpen');
  await expect(el('EditorStatus')).toContainText('보기 전용');
  await expect(el('OverviewTab')).toHaveAttribute('aria-selected','false');
  expect((await map.state()).mapMode).toBe('world');
  await click('OverviewTab');
  await expect(el('PublicOpen')).toHaveAttribute('aria-pressed','false');
  await map.ready();
  const back=await map.state();
  expect(back.cells).toEqual(edited.cells);
  expect(Object.keys(back.tacticalMaps)).toEqual(Object.keys(edited.tacticalMaps));
});

test('공용지도 미연결과 미게시 각각 전장에서 복귀하고 자료 보존과 안내 확인',async({map,page})=>{
  const {el,click}=panel(map);
  await page.evaluate(()=>window.__testSeason7={workspaces:[],records:[],writes:[],bases:{710:null}});
  for(const reason of ['공유 미연결','게시된 공용지도가 없습니다']){
    await map.battle();
    const before=await map.state();
    await click('PublicOpen');
    await expect(el('SharedStatus')).toContainText(reason);
    await expect(el('SharedStatus')).toBeInViewport();
    await expect(el('LocalSave')).toBeEnabled();
    await expect(el('OverviewTab')).toHaveAttribute('aria-selected','true');
    await expect(el('PublicOpen')).toHaveAttribute('aria-pressed','false');
    await map.ready();
    expect((await map.state()).mapMode).toBe('world');
    expect((await map.state()).cells).toEqual(before.cells);
    await click('SharedMenu > summary');
    await page.evaluate(ws=>window.__testSeason7.workspaces=[ws],workspace);
  }
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
});

test('@coords 오늘 지도 운영진 공유 / 별도 열람 계정, 공용지도 미게시, 같은 날 두 기록과 새로고침',async({map,page,browser})=>{
  test.setTimeout(90000);
  const {el,click,menu}=panel(map);
  await page.evaluate(ws=>window.__testSeason7={workspaces:[ws],records:[],bases:{710:null},writes:[]},workspace);
  await click('PaintToggle');await map.tap(5.15,5.5);await click('PaintToggle');
  await click('MarkMenu > summary');await el('PlanKind').selectOption('date');
  await el('PlanDate').fill('2027-01-02');await click('PlanPlace');await map.tap(8.42,8.43);await click('PaintToggle');
  const first=await map.state();
  expect(first.territory['5,5,nw']).toBeTruthy();
  expect(first.season7Plans['8,8'].text).toBe('01/02');
  await menu();
  await el('LocalDate').fill('2026-12-23');await click('LocalSave');
  await expect(el('SharedStatus')).toContainText('지도 저장 완료');
  const server=()=>page.evaluate(()=>window.__testSeason7);
  expect((await server()).records).toHaveLength(0);
  await click('ShareDate');
  await expect(el('SharedStatus')).toContainText('2026-12-23 지도 공유 완료');
  expect((await server()).writes).toEqual([]);
  const viewer=await browser.newContext({viewport:page.viewportSize(),isMobile:map.touch,hasTouch:map.touch,
    deviceScaleFactor:map.touch?3:1,locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'});
  const errors=[];
  await isolate(viewer,errors,false,'열람테스트');
  const viewerPage=await viewer.newPage();
  try{
    await viewerPage.addInitScript(data=>{
      if(window===top&&location.origin==='https://season7.test'){
        window.__testSeason7=data;
        window.__testSeason7.workspaces[0].role='view';
      }
    },await server());
    await viewerPage.goto(page.url(),{waitUntil:'domcontentloaded'});
    const reader=new MapDriver(viewerPage,map.touch);
    await reader.open();
    const other=panel(reader);
    await other.menu();
    await expect(other.el('ShareDate')).toBeHidden();
    await expect(other.el('ProgressList option:checked')).toContainText('2026-12-23 지도');
    await other.click('ProgressOpen');
    await expect(other.el('EditorStatus')).toContainText('보기 전용');
    await expect(other.el('PaintToggle')).toBeHidden();
    await expect(other.el('EditorTab')).toBeDisabled();
    await reader.ready();
    const opened=await reader.state();
    expect(opened.cells).toEqual(first.cells);
    expect(opened.territory).toEqual(first.territory);
    expect(opened.season7Plans).toEqual(first.season7Plans);
    await click('SharedMenu > summary');
    await click('PaintToggle');await map.tap(12.5,8.5);await click('PaintToggle');
    const second=await map.state();
    await menu();await click('ShareDate');
    await expect(el('SharedStatus')).toContainText('2026-12-23 지도 #2 공유 완료');
    const {records}=await server();
    expect(records).toHaveLength(2);
    expect(records[0].state.territory).toEqual(first.territory);
    expect(records[1].state.territory).toEqual(second.territory);
    await viewerPage.evaluate(rows=>window.__testSeason7.records=rows,records);
    await other.menu();await expect(other.el('ProgressList option')).toHaveCount(3);
    await other.el('ProgressList').selectOption(String(records[1].id));
    await other.click('ProgressOpen');
    await expect(other.el('EditorStatus')).toContainText('지도 #2');
    expect((await reader.state()).territory).toEqual(second.territory);
    expect(await viewerPage.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  }finally{await viewer.close();expect(errors).toEqual([]);}
});

test('@coords 영역 초기화 취소, 실행, 복원 / 반 칸과 전체 색칠만 지우고 시설, 표시 보존',async({map,page})=>{
  const {el,click}=panel(map);
  await map.placement('market');await map.tap(9.5,8.5);await click('FacilityFinish');
  await map.placement('season7_crystal');await map.tap(8,7);await click('FacilityFinish');
  const count=map.frame.locator('#nodeCount'),ranking=map.frame.locator('#rankingList');
  const initialCount=await count.textContent();
  await click('PaintToggle');
  await map.tap(8,7);await map.tap(5.15,5.5);await map.tap(9.5,8.5);await click('PaintToggle');
  await click('MarkMenu > summary');await el('PlanKind').selectOption('star');
  await click('PlanPlace');await map.tap(10.5,8.5);await click('PaintToggle');
  const before=await map.state();
  expect(Object.keys(before.territory).sort()).toEqual(['5,5,nw','9,8']);
  expect(before.cells['8,7,v'].ally).toBeTruthy();
  await expect(count).toHaveText(initialCount);
  await expect(ranking).toContainText('영역 1.5칸');
  for(const confirm of [false,true]){
    await click('EraseMenu > summary');
    page.once('dialog',dialog=>confirm?dialog.accept():dialog.dismiss());
    await click('TerritoryReset');await map.ready();
    const after=await map.state();
    expect(after.territory).toEqual(confirm?{}:before.territory);
    await expect(count).toHaveText(initialCount);
    if(confirm)await expect(ranking).not.toContainText('영역 1.5칸');
    for(const key of ['cells','walls','arrows','season7Plans','tacticalMaps'])expect(after[key]).toEqual(before[key]);
  }
  await map.control('s7Undo');expect((await map.state()).territory).toEqual(before.territory);
  await map.control('s7Redo');expect((await map.state()).territory).toEqual({});
  await page.reload({waitUntil:'domcontentloaded'});await map.open();
  expect((await map.state()).territory).toEqual({});
  expect((await map.state()).cells).toEqual(before.cells);
});

test('@coords 전략 원 지름 입력과 손잡이, 테두리만 선택해 지우기, 지도와 PNG에 같은 지름',async({map,page})=>{
  const {el,click}=panel(map);
  await click('MarkMenu > summary');await el('PlanKind').selectOption('circle');
  await el('PlanDiameter').fill('4');await click('PlanPlace');await map.tap(10.5,10.5);
  const circle=async()=> (await map.state()).season7Plans['10,10'];
  expect((await circle()).diameter).toBe(4);
  await map.drag([12.5,10.5],[13.5,10.5]);
  expect((await circle()).diameter).toBeCloseTo(6,0);
  await map.drag([13.5,10.5],[11.5,10.5]);
  expect((await circle()).diameter).toBeCloseTo(2,0);
  await click('PaintToggle');await map.tap(9.5,10.5);
  await expect(el('PlanPlace')).toHaveText('변경 적용');
  await el('PlanDiameter').fill('5.5');await click('PlanPlace');
  await expect.poll(async()=>(await circle()).diameter).toBe(5.5);
  const {pitch}=await map.layout();
  await map.frame.evaluate(()=>{
    const proto=CanvasRenderingContext2D.prototype,arc=proto.arc;
    window.testCircles=[];
    proto.arc=function(x,y,r,...args){
      if(x===0&&y===0)window.testCircles.push([this.canvas.id==='cv',r]);
      return arc.call(this,x,y,r,...args);
    };
    window.__app.draw();
  });
  const [out]=await Promise.all([page.waitForEvent('download',{timeout:20000}),click('SavePng')]);
  expect(await out.failure()).toBeNull();
  const radii=await map.frame.evaluate(()=>window.testCircles);
  for(const [screen,size] of [[true,pitch],[false,264]]){
    expect(radii.some(([s,r])=>s===screen&&Math.abs(r-size*2.75)<.01)).toBeTruthy();
  }
  const before=await map.state();
  await click('EraseMenu > summary');await click('MarkErase');await map.tap(7.75,10.5);
  expect(await circle()).toBeUndefined();
  expect((await map.state()).cells).toEqual(before.cells);
  await map.control('s7Undo');expect((await circle()).diameter).toBe(5.5);
});

test('전략 편집의 네 진영과 추가 색상, 같은 색 연맹명과 저장된 원본 유지',async({map})=>{
  const {click}=panel(map);
  await click('PaintMenu > summary');await click('FactionTwo');
  await expect(map.page.locator('#season7PaintPeers button')).toHaveCount(4);
  await click('PaintMenu > summary');
  const before=await map.state();
  await click('EditorTab');await map.ready();
  if(map.touch)await map.click(map.frame.locator('#btnLeft'));
  const list=map.frame.locator('#allyList');
  const toggle=map.frame.locator('#season7RosterMenu > summary');
  await expect(toggle).toBeVisible();
  await expect(list).toBeHidden();
  await expect(map.frame.locator('#season7EditorReset')).toBeHidden();
  await map.click(toggle);
  await expect(list).toBeVisible();
  await expect(list.locator('.ally')).toHaveCount(7);
  await expect(list.locator('.s7-faction-heading')).toContainText('2진영 / 노랑 / 4개');
  await expect(list.locator('.ally-name')).toContainText(['NXT','AST','Jam','JamF']);
  await expect(map.frame.locator('#factionPresetGrid button')).toHaveCount(4);
  const more=map.frame.locator('#season7OtherColors');
  await map.click(more);
  await expect(list.locator('.ally')).toHaveCount(before.allies.length);
  await expect(map.frame.locator('#factionPresetGrid button')).toHaveCount(8);
  await map.click(more);
  await map.click(toggle);
  await expect(list).toBeHidden();
  expect((await map.state()).allies).toEqual(before.allies);
});
