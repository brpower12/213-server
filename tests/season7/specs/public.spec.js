import { test, expect } from '../support/fixture.js';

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
  await switchTo(map,'NXT',false);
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
  await switchTo(map,'NXT',false);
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
  await switchTo(map,'NXT',false);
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
    await save();
    const record=(await stored())[i].state;
    expect(record).toMatchObject({season7ProgressDate:date,crystalOwners:{[key]:owner}});
    expect(record.cells).toEqual({});
    expect(record.territory).toEqual({});
  }
  await open(0);
  expect((await map.state()).cells[key].ally).toBe(original.allies[0].id);
  await map.click(button(page,'EraseMenu').locator('summary'));
  await click('PaintErase');
  await map.tap(8,7);
  await save();
  expect((await stored())[0].state.crystalOwners).toEqual({});
  await open(1);
  expect((await map.state()).cells[key].ally).toBe(original.allies[1].id);
  await click('PublicOpen');
  await board(map,true);
  expect((await map.state()).cells).toEqual(original.cells);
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
