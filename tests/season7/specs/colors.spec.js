import { test, expect } from '../support/fixture.js';

function controls(map){
  const el=id=>map.page.locator('#season7'+id);
  const click=id=>map.click(el(id));
  return {el,click,menu:()=>click('MarkMenu > summary')};
}

test('@coords 점령지 글자 직접 선택 중에도 원래 칸의 글자와 배경색을 즉시 변경',async({map})=>{
  const {el,click,menu}=controls(map);
  await click('PaintMenu > summary');await click('FactionTwo');await click('PaintMenu > summary');
  await click('PaintToggle');await map.tap(10.5,8.5);await click('PaintToggle');
  await map.control('zin');await map.control('zin');
  const before=await map.state();
  const pixels=hex=>map.frame.evaluate(hex=>{
    const cv=document.querySelector('#cv'),{scale,ox,oy}=window.__app.S.view;
    const ratio=cv.width/parseFloat(cv.style.width),pitch=44*scale;
    const {data}=cv.getContext('2d').getImageData((ox+10*pitch)*ratio,(oy+8*pitch)*ratio,pitch*ratio,pitch*ratio);
    const rgb=parseInt(hex,16);
    let hits=0;
    for(let i=0;i<data.length;i+=4)if(((data[i]<<16)|(data[i+1]<<8)|data[i+2])===rgb)hits++;
    return hits;
  },hex);
  await menu();await click('NameColors > summary');
  await expect(el('NameTeam option:checked')).toHaveText('NXT');
  await click('NamePalette [data-hex-color="#ffde59"]');
  await expect(el('NameColor')).toHaveValue('#ffde59');
  await expect.poll(()=>pixels('ffde59')).toBeGreaterThan(0);
  await el('NamePicker').evaluate(input=>{
    input.value='#33f1f2';
    input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  await expect.poll(()=>pixels('33f1f2')).toBeGreaterThan(0);
  await expect.poll(()=>pixels('ffde59')).toBe(0);
  await click('NameColors [data-ink=NameBg]');
  await click('NamePalette [data-hex-color="#000000"]');
  await expect.poll(()=>pixels('000000')).toBeGreaterThan(3);
  await el('NameColor').fill('FF6868');
  await el('NameColor').press('Enter');
  await expect.poll(()=>pixels('ff6868')).toBeGreaterThan(0);
  await menu();await menu();await click('NameColors > summary');
  await expect(el('NameColor')).toHaveValue('#ff6868');
  await expect(el('NameBg')).toHaveValue('#000000');
  await expect(el('NamePalette [aria-pressed=true]')).toHaveAttribute('data-hex-color','#ff6868');
  expect((await map.state()).territory).toEqual(before.territory);
});

test('@coords 같은 진영의 연맹명 색상 분리, 전체 적용과 실행 취소, 기본색과 재접속',async({map,page})=>{
  const {el,click,menu}=controls(map);
  await click('PaintMenu > summary');await click('FactionTwo');
  await expect(el('PaintPeers button')).toHaveCount(4);
  await click('PaintMenu > summary');
  await click('PaintToggle');await map.tap(7.5,8.5);await map.tap(5.15,5.5);await click('PaintToggle');
  const before=await map.state();
  const nxt=before.allies.find(team=>team.name==='NXT'),ast=before.allies.find(team=>team.name==='AST');
  const team=async id=>(await map.state()).allies.find(a=>a.id===id);
  expect(before.territory).toEqual({'7,8':nxt.id,'5,5,nw':nxt.id});
  await menu();await click('NameColors > summary');
  await el('NameBg').fill('#ffe685');
  await expect(el('NameColor')).toHaveValue('#000000');
  await el('NameColor').fill('#fffffe');
  await expect(el('NameWarning')).toBeVisible();
  await click('NameAuto');
  await expect(el('NameWarning')).toBeHidden();
  await expect.poll(()=>team(nxt.id)).not.toHaveProperty('season7NameColor');
  await el('NameColor').fill('#25294b');
  await expect.poll(()=>team(nxt.id)).toMatchObject({season7NameBg:'#ffe685',season7NameColor:'#25294b'});
  expect(await team(ast.id)).toEqual(ast);
  await el('NameTeam').selectOption(ast.id);
  await el('NameBg').fill('#16452b');
  await expect.poll(()=>team(ast.id)).toEqual({...ast,season7NameBg:'#16452b'});
  await expect(el('PaintAlliance')).toHaveValue(nxt.id);
  const separate=await map.state();
  page.once('dialog',d=>d.dismiss());
  await click('NameAll');
  expect((await map.state()).allies).toEqual(separate.allies);
  page.once('dialog',d=>d.accept());
  await click('NameAll');
  await expect.poll(async()=>(await map.state()).allies).toEqual(before.allies.map(a=>({...a,season7NameBg:'#16452b'})));
  await menu();await map.control('s7Undo');
  expect((await map.state()).allies).toEqual(separate.allies);
  await page.reload({waitUntil:'domcontentloaded'});await map.open();
  const restored=await map.state();
  expect(restored.allies).toEqual(separate.allies);
  for(const key of ['territory','walls','cells','arrows'])expect(restored[key]).toEqual(before[key]);
  await menu();await click('NameColors > summary');
  await el('NameTeam').selectOption(nxt.id);
  await click('NameReset');
  await expect.poll(()=>team(nxt.id)).toEqual(nxt);
  expect(await team(ast.id)).toEqual({...ast,season7NameBg:'#16452b'});
});

test('@coords 마커별 색상 변경과 취소, 연맹색 복귀, 이동 전후의 글자색과 배경 저장',async({map,page})=>{
  const {el,click,menu}=controls(map);
  const plans=async()=>(await map.state()).season7Plans;
  await menu();await el('PlanKind').selectOption('date');await el('PlanDate').fill('2027-01-03');
  await click('PlanColors > summary');
  await el('PlanColor').fill('#ef596c');await el('PlanBg').fill('#f6af42');
  await expect(el('PlanTextColor')).toHaveValue('#000000');
  await el('PlanTextColor').fill('#532301');
  await click('PlanPlace');await map.tap(7.5,7.5);await map.tap(12.5,7.5);await click('PaintToggle');
  const placed=await plans(),first=placed['7,7'];
  expect(first).toMatchObject({kind:'date',color:'#ef596c',textColor:'#532301',bgColor:'#f6af42',date:'2027-01-03'});
  const edit=async()=>{
    await map.tap(7.5,7.5);
    await expect(el('PlanPlace')).toHaveText('변경 적용');
    await click('PlanColors > summary');
  };
  await edit();await click('PlanReset');await click('PlanCancel');
  expect(await plans()).toEqual(placed);
  await edit();await expect(el('PlanColor')).toHaveValue('#ef596c');
  await click('PlanFollow');await el('PlanTextColor').fill('#fafafa');
  await el('PlanBg').fill('#003449');await click('PlanPlace');
  const expected={...first,bgColor:'#003449',textColor:'#fafafa'};
  delete expected.color;
  await expect.poll(plans).toEqual({...placed,'7,7':expected});
  await map.drag([7.5,7.5],[8.5,9.5]);
  const moved=await plans();
  expect(moved).not.toHaveProperty('7,7');
  expect(moved['8,9']).toMatchObject({textColor:'#fafafa',bgColor:'#003449',text:'01/03',size:first.size});
  expect(moved['8,9']).not.toHaveProperty('color');
  expect(moved['12,7']).toEqual(placed['12,7']);
  await page.reload({waitUntil:'domcontentloaded'});await map.open();
  expect(await plans()).toEqual(moved);
  const shared=await page.evaluate(state=>{
    const api=window.Season7Progress;
    const stored=api.overlayState(state,'2027-01-03');
    return api.compose({cells:{}},stored).season7Plans;
  },await map.state());
  expect(shared).toEqual(moved);
});
