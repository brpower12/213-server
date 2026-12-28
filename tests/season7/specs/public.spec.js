import { test, expect, isolate } from '../support/fixture.js';
import { MapDriver } from '../support/map.js';

function workspaces() {
  if (window !== top || location.origin !== 'https://season7.test') return;
  const scope = { season_key:'season7', server_name:'213', role:'manage' };
  window.__testSeason7 = {
    workspaces: [{...scope, id:700, alliance_name:'NXT'}, {...scope, id:701, alliance_name:'AST'}],
    records: [], writes: [],
    bases: {
      700: {
        scenario:'NXT 전용', cells:{
          '7,7':{poi:'market', lvl:2, size:1, markerScale:0.8, note:'NXT 전용', battleId:'nxt-plan'},
          '5,5,v':{poi:'gate', sub:'진영 관문 III', edge:'h,5,5', anchor:'v', diagonal:{start:[5,6],end:[6,5]}},
        },
        walls:{'h,5,5':'mountain','v,5,5':'mountain'}, tacticalMaps:{'nxt-plan':{sourceKey:'7,7',name:'NXT 전용'}},
        worldLabels:[{text:'NXT 전용'}], territory:{'4,8':'private'}, arrows:[{color:'#123456'}],
      },
      701: { cells:{'3,3':{poi:'outpost',lvl:2,size:1}}, walls:{}, tacticalMaps:{} },
    },
  };
  if (sessionStorage.getItem('ast-only')) {
    for (const key of Object.keys(localStorage)) if (key.includes('season7')) localStorage.removeItem(key);
    const ast = window.__testSeason7.workspaces[1];
    ast.role='view';
    window.__testSeason7.workspaces=[ast];
  }
}

const button = (page, name) => page.locator('#season7' + name);
async function menu(map) {
  const panel = button(map.page,'SharedMenu');
  if (!await panel.evaluate(el => el.open)) await map.click(panel.locator('summary'));
  await expect(button(map.page,'SharedReload')).toBeEnabled();
}

async function board(map, isPublic) {
  const open = button(map.page,'PublicOpen');
  await expect(open).toHaveAttribute('aria-pressed', String(isPublic));
  await expect(open).toBeEnabled();
  map.frame = await (await button(map.page,'EditorFrame').elementHandle()).contentFrame();
  map.stage = map.frame.locator('#stage');
  await map.ready();
  expect(await map.frame.evaluate(() => window.__tacticalHost.policy.workspaceCanEdit)).toBe(!isPublic);
}

async function switchTo(map, name, isPublic) {
  await button(map.page,'WorkspaceAlliance').selectOption(name);
  await board(map, isPublic);
}

test.beforeEach(async ({page}) => { await page.addInitScript(workspaces); });

test('첫 방문에 AST만 배정된 열람자는 공용지도에서 시작', async ({map,page}) => {
  await page.evaluate(() => sessionStorage.setItem('ast-only','1'));
  await page.reload();
  await map.click(page.locator('nav button[data-view="tactical"]'));
  await board(map,true);
  await expect(button(page,'WorkspaceAlliance')).toHaveValue('AST');
  await menu(map);
  for (const id of ['ProgressCreate','PublicPublish','AstPublish']) await expect(button(page,id)).toBeHidden();
  expect((await map.state()).cells['3,3'].poi).toBe('outpost');
  expect(await page.evaluate(() => window.__testSeason7.writes)).toEqual([]);
});

test('AST 공용지도 우선 열기, 새로고침과 개인 작업본 복귀', async ({ map, page }) => {
  const key = 'ast-213-season7-editor-v1:' + encodeURIComponent('지도테스트');
  const personal = JSON.stringify({cells:{'4,4':{poi:'outpost_faction',size:1,lvl:1}}});
  await page.evaluate(([key,raw]) => localStorage.setItem(key,raw), [key,personal]);
  await switchTo(map,'AST',true);
  expect((await map.state()).cells['3,3'].poi).toBe('outpost');
  await expect(button(page,'EditorTab')).toBeDisabled();
  await page.reload();
  await map.click(page.locator('nav button[data-view="tactical"]'));
  await board(map,true);
  await expect(button(page,'WorkspaceAlliance')).toHaveValue('AST');
  expect(await page.evaluate(key => localStorage.getItem(key),key)).toBe(personal);
  await menu(map);
  await map.click(button(page,'SharedPersonal'));
  await board(map,false);
  expect((await map.state()).cells['4,4'].poi).toBe('outpost_faction');
  await expect(button(page,'EditorTab')).toBeEnabled();
  await switchTo(map,'NXT',true);
  expect(await page.evaluate(() => window.__testSeason7.writes)).toEqual([]);
});

test('NXT 시설과 수로만 AST에 게시, 취소와 연맹별 전투 계획 보호', async ({ map, page }) => {
  await page.evaluate(() => {
    const ast = window.__testSeason7.bases[701];
    ast.cells['7,7'] = {poi:'market',battleId:'ast-plan'};
    ast.tacticalMaps = {'ast-plan':{sourceKey:'7,7', name:'AST 전용'}};
  });
  await map.click(button(page,'PublicOpen'));
  await board(map,true);
  await menu(map);
  const copy = button(page,'AstPublish');
  await expect(copy).toBeVisible();
  page.once('dialog', dialog => dialog.dismiss());
  await map.click(copy);
  await expect(copy).toBeEnabled();
  expect(await page.evaluate(() => window.__testSeason7.writes)).toEqual([]);
  page.once('dialog', dialog => dialog.accept());
  await map.click(copy);
  await expect(button(page,'SharedStatus')).toContainText('AST에 게시했습니다');
  const {bases,writes} = await page.evaluate(() => window.__testSeason7);
  expect(writes).toEqual([701]);
  expect(bases[700].cells['7,7'].battleId).toBe('nxt-plan');
  expect(bases[701].cells['7,7']).toMatchObject({poi:'market',lvl:2,markerScale:0.8,battleId:'ast-plan'});
  expect(bases[701].cells['5,5,v']).toMatchObject(bases[700].cells['5,5,v']);
  expect(bases[701].walls).toEqual(bases[700].walls);
  expect(bases[701].tacticalMaps['ast-plan'].name).toBe('AST 전용');
  expect(JSON.stringify(bases[701])).not.toContain('NXT 전용');
  expect(bases[701]).toMatchObject({territory:{}, arrows:[],worldLabels:[]});
  await switchTo(map,'AST',true);
  expect((await map.state()).cells['7,7'].lvl).toBe(2);
});

test('AST 관리 권한 변경 시 게시 차단, 공용지도 조회 실패 시 내 작업본 유지', async ({ map, page }) => {
  await map.click(button(page,'PublicOpen'));
  await board(map,true);
  await menu(map);
  await page.evaluate(() => { window.__testSeason7.workspaces[1].role='view'; });
  await map.click(button(page,'AstPublish'));
  await expect(button(page,'SharedStatus')).toContainText('관리 권한');
  await map.click(button(page,'SharedReload'));
  await expect(button(page,'AstPublish')).toBeHidden();
  await page.evaluate(() => { window.__testSeason7.failRead=true; });
  await switchTo(map,'AST',false);
  await expect(page.getByText(/공용지도 조회 실패/)).toBeVisible();
  expect(await page.evaluate(() => window.__testSeason7.writes)).toEqual([]);
});

test('AST 공용지도 최초 게시와 날짜별 점령 기록 분리', async ({ map, page }) => {
  await page.evaluate(() => { window.__testSeason7.bases[701]=null; });
  await switchTo(map,'AST',false);
  await menu(map);
  await map.click(button(page,'PublicPublish'));
  await expect(button(page,'SharedStatus')).toContainText('공용지도를 게시했습니다');
  await switchTo(map,'NXT',true);
  await switchTo(map,'AST',true);
  const cells = (await map.state()).cells;
  for (const [date,x,label] of [['2026-12-30',4,'2026년 12월 30일'],['2027-01-02',6,'2027년 1월 2일']]) {
    await menu(map);
    await button(page,'ProgressDate').fill(date);
    await map.click(button(page,'ProgressCreate'));
    await board(map,false);
    expect((await map.state()).territory).toEqual({});
    await map.click(button(page,'PaintToggle'));
    await map.tap(x+.5,8.5);
    await menu(map);
    await map.click(button(page,'ProgressSave'));
    await expect(button(page,'SharedStatus')).toHaveText(label + ' 진행상황을 저장했습니다.');
  }
  const {records,writes} = await page.evaluate(() => window.__testSeason7);
  expect(writes).toEqual([701]);
  expect(records.map(item => [item.workspace_id,item.title])).toEqual([[701,'[S7] 2026-12-30'],[701,'[S7] 2027-01-02']]);
  for (const [index,key] of [[0,'4,8'],[1,'6,8']]) {
    await menu(map);
    await button(page,'ProgressList').selectOption(String(records[index].id));
    await map.click(button(page,'ProgressOpen'));
    await board(map,false);
    expect(Object.keys((await map.state()).territory)).toEqual([key]);
  }
  await map.click(button(page,'PublicOpen'));
  await board(map,true);
  expect((await map.state()).territory).toEqual({});
  expect((await map.state()).cells).toEqual(cells);
  await switchTo(map,'NXT',true);
  await menu(map);
  await expect(button(page,'ProgressList').locator('option')).toHaveCount(1);
});

test('@coords 크리스털 소유 / 날짜별 점령과 해제, 공용지도와 이전 기록 분리', async ({map,page})=>{
  const key='8,7,v';
  await page.evaluate(key=>{
    window.__testSeason7.bases[701].cells[key]={poi:'season7_crystal',anchor:'v',lvl:4,markerScale:160,ally:null,size:1};
  },key);
  await switchTo(map,'AST',true);
  const original=await map.state();
  const click = name=>map.click(button(page,name));
  const stored = ()=>page.evaluate(()=>window.__testSeason7.records);
  const open = async index=>{
    await menu(map);
    await button(page,'ProgressList').selectOption(String((await stored())[index].id));
    await click('ProgressOpen');
    await board(map,false);
  };
  const save = async ()=>{
    await menu(map);
    await expect(button(page,'ProgressSave')).toBeEnabled();
    await click('ProgressSave');
    await expect(button(page,'SharedStatus')).toContainText('진행상황을 저장했습니다.');
    await expect(button(page,'ProgressSave')).toBeDisabled();
  };
  const dates=['2026-12-30','2027-01-02'];
  for (const [i,date] of dates.entries()) {
    await menu(map);
    await button(page,'ProgressDate').fill(date);
    await click('ProgressCreate');
    await board(map,false);
    expect((await map.state()).cells).toEqual(original.cells);
    await map.click(button(page,'PaintMenu').locator('summary'));
    const owner=original.allies[i].id;
    await button(page,'PaintAlliance').selectOption(owner);
    await click('PaintToggle');
    await map.tap(8,7);
    expect((await map.state()).cells[key]).toEqual({...original.cells[key],ally:owner});
    if(!i){
      await map.click(button(page,'MarkMenu > summary'));
      await button(page,'PlanText').fill('내일 점령');
      await button(page,'PlanSize').fill('24');
      await click('PlanPlace');
      await map.tap(9.5,6.5);
    }
    await save();
    const record=(await stored())[i].state;
    expect(record).toMatchObject({season7ProgressDate:date,crystalOwners:{[key]:owner}});
    expect(record.season7Plans).toEqual(i?{}:{'9,6':{kind:'target',text:'내일 점령',size:24,ally:owner}});
    expect(record.cells).toEqual({});
    expect(record.territory).toEqual({});
  }
  await open(0);
  expect((await map.state()).cells[key].ally).toBe(original.allies[0].id);
  expect((await map.state()).season7Plans['9,6'].text).toBe('내일 점령');
  await map.click(button(page,'EraseMenu').locator('summary'));
  await click('PaintErase');
  await map.tap(8,7);
  await save();
  expect((await stored())[0].state.crystalOwners).toEqual({});
  await open(1);
  expect((await map.state()).cells[key].ally).toBe(original.allies[1].id);
  expect((await map.state()).season7Plans).toEqual({});
  await click('PublicOpen');
  await board(map,true);
  expect((await map.state()).cells).toEqual(original.cells);
  expect((await map.state()).season7Plans||{}).toEqual({});
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  // Re-reading an overlay is also used to verify a save after a timeout.
  const checks=await page.evaluate(key=>{
    const api=window.Season7Progress;
    const overlay=window.__testSeason7.records[1].state;
    const claimed=api.compose(window.__testSeason7.bases[701],overlay);
    const base=api.publicState(claimed,overlay.allies);
    const old=api.compose(base,{...overlay,crystalOwners:undefined});
    const changed=api.compose(base,{...overlay,crystalOwners:{[key]:'deleted','3,3':overlay.allies[0].id}});
    return [base.cells[key].ally,old.cells[key].ally,changed.cells[key].ally,changed.cells['3,3'].ally,
      api.overlayState(overlay,overlay.season7ProgressDate)];
  },key);
  expect(checks).toEqual([null,null,null,null,(await stored())[1].state]);
});

test('@coords 공용지도 게시 응답과 서버 대조, 파일 복구와 기존 작업본 보존', async({map,page})=>{
  const key='nxt-213-season7-editor-v1:'+encodeURIComponent('지도테스트');
  const click=name=>map.click(button(page,name));
  const personal=()=>page.evaluate(key=>localStorage.getItem(key),key);
  const status=button(page,'SharedStatus');
  await map.placement('market');
  await map.tap(8.5,7.5);
  await click('FacilityFinish');
  const saved=await personal();
  expect(JSON.parse(saved).cells['8,7'].poi).toBe('market');
  await page.evaluate(()=>{window.__testSeason7.failList=true;});
  await menu(map);
  await expect(status).toContainText('목록만');
  const [file]=await Promise.all([page.waitForEvent('download'),click('Backup')]);
  const backup=JSON.parse(await (await import('node:fs/promises')).readFile(await file.path(),'utf8'));
  expect(backup.cells).toEqual(JSON.parse(saved).cells);
  const copy={...backup,scenario:'복원 검증',territory:{'8,7':backup.allies[0].id}};
  copy.cells['8,7'].markerScale=127;
  await button(page,'BackupInput').setInputFiles({name:'복구.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
  await expect(button(page,'EditorStatus')).toContainText('복사본');
  await map.ready();
  await map.click(button(page,'PaintToggle'));
  await map.tap(4.5,3.5);
  expect(await personal()).toEqual(saved);
  await menu(map);
  await click('PublicPublish');
  await expect(status).toContainText('교체');
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  await click('CancelPublish');
  await expect(status).toContainText('취소');
  await page.evaluate(()=>{window.__testSeason7.ignorePublish=true;});
  await click('PublicPublish');await click('PublicPublish');
  await expect(status).toContainText('일치하지 않습니다');
  await page.evaluate(()=>{window.__testSeason7.ignorePublish=false;});
  await click('PublicPublish');await click('PublicPublish');
  await expect(status).toContainText('공용지도를 게시했습니다');
  const base=await page.evaluate(()=>window.__testSeason7.bases[700]);
  expect(base.cells['8,7'].markerScale).toBe(127);
  expect(base.territory).toEqual({});
  expect(await personal()).toEqual(saved);
  await click('SharedPersonal');await board(map,false);
  expect((await map.state()).cells).toEqual(JSON.parse(saved).cells);
  await click('PaintToggle');
  await map.tap(8.5,7.5);
  await menu(map);
  const previous=await page.evaluate(key=>localStorage.getItem(key+':previous'),key);
  expect(JSON.parse(previous).cells).toEqual(JSON.parse(saved).cells);
  const edited=await personal();
  expect(Object.keys(JSON.parse(edited).territory)).toContain('8,7');
  await menu(map);await click('Reopen');await board(map,false);
  expect((await map.state()).cells['8,7'].markerScale).toBe(127);
  expect(await personal()).toEqual(edited);
});

test('공용지도 응답 누락 시 게시 중지와 안내, 다른 탭의 저장본 보호',async({map,page})=>{
  await page.addInitScript(()=>window.addEventListener('message',e=>{
    if(e.data?.type==='nxt-tactical-map:state'&&e.data.reason==='season7-shared-snapshot')e.stopImmediatePropagation();
  },true));
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  await menu(map);
  await map.click(button(page,'PublicPublish'));
  await expect(button(page,'SharedStatus')).toContainText('응답하지 않아',{timeout:9000});
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  const key='nxt-213-season7-editor-v1:'+encodeURIComponent('지도테스트');
  const newer=JSON.stringify({cells:{'4,4':{poi:'outpost',size:1,lvl:2}}});
  await page.evaluate(([key,text])=>localStorage.setItem(key,text),[key,newer]);
  await map.click(button(page,'PaintToggle'));
  await map.tap(7.5,6.5);
  await expect(button(page,'EditorStatus')).toContainText('저장 실패');
  expect(await page.evaluate(key=>localStorage.getItem(key),key)).toEqual(newer);
});

test('게시된 NXT 공용지도 우선, 별도 개인 작업본과 AST 배치 보존',async({map,page})=>{
  const key='nxt-213-season7-editor-v1:'+encodeURIComponent('지도테스트');
  const personal=JSON.stringify({cells:{'4,4':{poi:'outpost_faction',lvl:1,size:1}}});
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,personal]);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open({personal:false});
  await board(map,true);
  await expect(button(page,'WorkspaceAlliance')).toHaveValue('NXT');
  await expect(button(page,'OverviewTab')).toHaveText('내 작업본');
  expect((await map.state()).cells['7,7'].poi).toBe('market');
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toEqual(personal);
  await map.click(button(page,'OverviewTab'));
  await board(map,false);
  expect((await map.state()).cells['4,4'].poi).toBe('outpost_faction');
  const {bases,writes}=await page.evaluate(()=>window.__testSeason7);
  expect(Object.keys(bases[701].cells)).toEqual(['3,3']);
  expect(writes).toEqual([]);
});

test('@coords NXT와 AST에 날짜별 진출 공유, AST 보기 계정으로 배치와 점령 확인',async({map,page,browser})=>{
  test.setTimeout(90000);
  const click=name=>map.click(button(page,name));
  await click('PaintMenu > summary');await click('FactionTwo');
  await expect(button(page,'PaintPeers').locator('button')).toHaveCount(4);
  await click('PaintMenu > summary');
  await map.placement('season7_crystal');await map.tap(8,7);await click('FacilityFinish');
  await click('PaintToggle');await map.tap(5.15,5.5);await map.tap(8,7);await click('PaintToggle');
  await click('MarkMenu > summary');await button(page,'PlanKind').selectOption('date');
  await button(page,'PlanDate').fill('2026-12-29');
  await click('PlanPlace');await map.tap(10.25,7.25);await click('PaintToggle');
  const original=await map.state();
  expect(original.cells['8,7,v'].ally).toBeTruthy();
  expect(original.territory['5,5,nw']).toBeTruthy();
  await menu(map);
  await button(page,'LocalDate').fill('2026-12-24');
  await click('AstTogether');
  await expect(button(page,'ShareDate')).toHaveText('NXT · AST 공유');
  await click('ShareDate');
  await expect(button(page,'SharedStatus')).toContainText('AST 공유 완료');
  await expect(button(page,'AstTogether')).not.toBeChecked();
  const both=await page.evaluate(()=>window.__testSeason7);
  expect(both.records.map(r=>r.workspace_id)).toEqual([700,701]);
  const [nxt,ast]=both.records;
  expect(ast.title).toBe('[NXT] 2026-12-24 진출');
  expect(nxt.state.season7Plans).toEqual(original.season7Plans);
  expect(ast.state.territory).toEqual(original.territory);
  expect(ast.state.cells['8,7,v'].ally).toBe(original.cells['8,7,v'].ally);
  expect(ast.state.season7Plans).toEqual({});
  expect(ast.state.arrows).toEqual([]);
  expect(ast.state.tacticalMaps).toEqual({});
  expect(both.writes).toEqual([]);
  expect(Object.keys(both.bases[701].cells)).toEqual(['3,3']);
  const errors=[],viewer=await browser.newContext({viewport:page.viewportSize(),isMobile:map.touch,
    hasTouch:map.touch,deviceScaleFactor:map.touch?3:1,locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'});
  try{
    await isolate(viewer,errors,false,'AST열람');
    const other=await viewer.newPage();
    await other.addInitScript(store=>{
      if(window===top&&location.origin==='https://season7.test')window.__testSeason7=store;
    },{workspaces:[{...both.workspaces[1],role:'view'}],bases:{701:both.bases[701]},records:[ast],writes:[]});
    await other.goto(page.url(),{waitUntil:'domcontentloaded'});
    const reader=new MapDriver(other,map.touch);
    await reader.open({personal:false});
    await board(reader,true);
    await expect(button(other,'WorkspaceAlliance')).toHaveValue('AST');
    await menu(reader);
    await expect(button(other,'AstTools')).toBeHidden();
    await expect(button(other,'ProgressList').locator('option:checked')).toHaveText(ast.title);
    await reader.click(button(other,'ProgressOpen'));
    await expect(button(other,'EditorStatus')).toContainText('보기 전용');
    await expect(button(other,'EditorTab')).toBeDisabled();
    await expect(button(other,'PaintToggle')).toBeHidden();
    await reader.ready();
    const received=await reader.state();
    expect(received.territory).toEqual(original.territory);
    expect(received.cells['8,7,v'].ally).toBe(original.cells['8,7,v'].ally);
    expect(received.walls).toEqual(original.walls);
    await reader.click(button(other,'PublicOpen'));await board(reader,true);
    expect((await reader.state()).cells['3,3'].poi).toBe('outpost');
    expect(await other.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
  }finally{await viewer.close();expect(errors).toEqual([]);}
});

test('@coords 이전 진행 기록을 AST에 공유, 같은 날짜를 재전송해도 보존하고 선택한 표시만 복사',async({map,page})=>{
  const click=name=>map.click(button(page,name));
  await page.evaluate(()=>{
    const store=window.__testSeason7;
    store.records.push({id:1,workspace_id:700,revision:1,title:'[S7] 2026-12-26',state:{
      cells:{},season7ProgressDate:'2026-12-26',territory:{'5,5,se':'team'},
      allies:[{id:'team',color:'#d49735',name:'NXT',season7Pattern:1,season7NameColor:'#ecfeff',season7NameBg:'#135060',secret:'NXT 전용'}],
      arrows:[{x1:30,y1:10,x2:420,y2:44,width:4,color:'#d49735',ally:'team',memo:'NXT 전용'}],
      season7Plans:{'5,6':{kind:'circle',size:18,diameter:3.4,ally:'team',text:'집결',color:'#d43214',
        textColor:'#ffff00',bgColor:'#124455',secret:'NXT 전용'}}}});
  });
  const share=async(accept=true)=>{
    page.once('dialog',dialog=>accept?dialog.accept():dialog.dismiss());
    await click('AstRecord');
    await expect(button(page,'SharedReload')).toBeEnabled();
  };
  await menu(map);
  await share(false);
  expect(await page.evaluate(()=>window.__testSeason7.records.length)).toBe(1);
  await share();
  await expect(button(page,'SharedStatus')).toContainText('AST 공유 완료');
  await share();
  await expect(button(page,'SharedStatus')).toContainText('이미 같은 기록');
  await click('AstMarks');await share();
  await expect(button(page,'SharedStatus')).toContainText('진출 #2');
  const {records,writes}=await page.evaluate(()=>window.__testSeason7);
  expect(records).toHaveLength(3);
  const [original,first,second]=records;
  for(const row of [first,second]){
    expect(row.workspace_id).toBe(701);
    expect(row.state.territory).toEqual(original.state.territory);
    expect(row.state.cells['7,7']).toMatchObject({poi:'market',markerScale:.8});
    expect(row.state.cells['5,5,v'].diagonal).toEqual({start:[5,6],end:[6,5]});
    expect(row.state.allies[0]).toMatchObject({color:'#d49735',season7NameColor:'#ecfeff',season7NameBg:'#135060'});
    expect(row.state.tacticalMaps).toEqual({});
    expect(JSON.stringify(row.state)).not.toContain('NXT 전용');
  }
  expect(first.state.arrows).toEqual([]);
  expect(first.state.season7Plans).toEqual({});
  expect(second.state.arrows[0].x2).toBe(420);
  expect(second.state.season7Plans['5,6'].diameter).toBe(3.4);
  expect(second.state.season7Plans['5,6']).toMatchObject({color:'#d43214',textColor:'#ffff00',bgColor:'#124455'});
  expect(writes).toEqual([]);
  await switchTo(map,'AST',true);
  await menu(map);
  await expect(button(page,'ProgressList').locator('option:checked')).toContainText('진출 #2');
  await click('ProgressOpen');await expect(button(page,'EditorStatus')).toContainText('보기 전용');
  await expect(button(page,'EditorTab')).toBeDisabled();
  await menu(map);await expect(button(page,'SharedSave')).toBeDisabled();
  expect((await map.state()).territory).toEqual({'5,5,se':'team'});
  expect((await map.state()).allies.find(team=>team.id==='team')).toMatchObject({season7NameColor:'#ecfeff',season7NameBg:'#135060'});
  expect((await map.state()).season7Plans['5,6']).toEqual(second.state.season7Plans['5,6']);
});

test('AST 권한 회수 시 NXT 날짜 저장을 유지하고 기존 기록에서 공유 재시도',async({map,page})=>{
  const click=name=>map.click(button(page,name));
  await menu(map);await click('AstTogether');
  await page.evaluate(()=>window.__testSeason7.workspaces[1].role='view');
  await click('ShareDate');
  await expect(button(page,'SharedStatus')).toContainText('NXT 저장 완료 / AST 관리 권한');
  const rows=()=>page.evaluate(()=>window.__testSeason7.records.map(row=>row.workspace_id));
  expect(await rows()).toEqual([700]);
  await page.evaluate(()=>window.__testSeason7.workspaces[1].role='manage');
  page.once('dialog',dialog=>dialog.accept());
  await click('AstRecord');
  await expect(button(page,'SharedStatus')).toContainText('AST 공유 완료');
  expect(await rows()).toEqual([700,701]);
  expect(await page.evaluate(()=>window.__testSeason7.writes)).toEqual([]);
});

test('@coords 공용지도에서 날짜별 진출 기록 저장, 다음 저장은 NXT만 변경하고 AST는 원본 유지',async({map,page})=>{
  const el=name=>button(page,name),click=name=>map.click(el(name));
  await click('PublicOpen');await board(map,true);
  await menu(map);
  await expect(el('ProgressDate')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  await el('ProgressDate').fill('2027-01-03');await click('ProgressCreate');await board(map,false);
  await click('PaintToggle');await map.tap(3.5,6.5);await click('PaintToggle');
  const first=(await map.state()).territory;
  expect(Object.keys(first)).toEqual(['3,6']);
  await menu(map);await click('AstTogether');await click('ProgressSave');
  await expect(el('SharedStatus')).toContainText('AST 공유 완료');
  await expect(el('AstTogether')).not.toBeChecked();
  await click('SharedMenu > summary');
  await click('PaintToggle');await map.tap(10.5,7.5);await click('PaintToggle');
  const next=(await map.state()).territory;
  expect(Object.keys(next)).toHaveLength(2);
  await menu(map);await click('ProgressSave');
  await expect(el('SharedStatus')).toContainText('진행상황을 저장했습니다');
  const records=await page.evaluate(()=>window.__testSeason7.records);
  expect(records).toHaveLength(2);
  expect(records[0].state.territory).toEqual(next);
  expect(records[1].state.territory).toEqual(first);
  await switchTo(map,'AST',true);
  await menu(map);await click('ProgressOpen');
  await expect(el('EditorStatus')).toContainText('[NXT] 2027-01-03 진출 / 보기 전용');
  await map.ready();expect((await map.state()).territory).toEqual(first);
  await expect(el('OverviewTab')).toHaveText('내 작업본');
  await click('OverviewTab');await board(map,false);
  await expect(el('EditorTab')).toBeEnabled();
});
