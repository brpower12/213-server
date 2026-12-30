import {readFile} from 'node:fs/promises';
import {PNG} from 'pngjs';
import {test,expect} from '../support/fixture.js';

const url='https://season7.test/213-server/sheet.html';
const waitLayout=frame=>frame.evaluate(async()=>{
  await document.fonts.ready;
  for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
});
async function openBoard(page,touch){
  const click=loc=>touch?loc.tap():loc.click();
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await click(page.locator('nav button[data-view="tactical"]'));
  await click(page.locator('#capitalMapTab'));
  const frame=await (await page.locator('#capitalFrame').elementHandle()).contentFrame();
  await frame.waitForFunction(()=>!!window.CapitalBattleBoard);
  const el=id=>frame.locator('#'+id);
  const use=id=>click(el(id));
  const state=()=>frame.evaluate(()=>JSON.parse(window.CapitalBattleBoard.getState()));
  const slots=async()=>(await state()).objs.filter(o=>o.t==='shelter');
  const focus=async(zoom=2.25,x=40,y=30)=>{
    await waitLayout(frame);
    await el('wrap').scrollIntoViewIfNeeded();
    await frame.evaluate(([z,x,y])=>{
      setZoom(z);centerMapAt({x:x/120,y:y*1400/120/900});
    },[zoom,x,y]);
    await waitLayout(frame);
  };
  const point=async(x,y)=>{
    const box=await el('cv').boundingBox(),wrap=await el('wrap').boundingBox();
    const px=box.x+x*box.width/120,py=box.y+y*box.height/900*1400/120;
    expect(px).toBeGreaterThan(wrap.x);
    expect(py).toBeGreaterThan(wrap.y);
    expect(px).toBeLessThan(wrap.x+wrap.width);
    expect(py).toBeLessThan(wrap.y+wrap.height);
    return [px,py];
  };
  const tap=async(x,y)=>{
    const p=await point(x,y);
    if(touch)await page.touchscreen.tap(...p);else await page.mouse.click(...p);
    await waitLayout(frame);
  };
  const drag=async(a,b,action='end')=>{
    const from=await point(...a),to=await point(...b);
    const path=Array.from({length:9},(_,i)=>from.map((v,j)=>v+(to[j]-v)*(i+1)/9));
    if(!touch){
      await page.mouse.move(...from);await page.mouse.down();
      for(const xy of path)await page.mouse.move(...xy);
      await page.mouse.up();
    }else{
      const cdp=await page.context().newCDPSession(page);
      const send=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,
        touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
      await send('touchStart',from);
      if(action==='pinch')await send('touchStart',from,to);
      else for(const p of path)await send('touchMove',p);
      await send(action==='cancel'?'touchCancel':'touchEnd');
      await cdp.detach();
    }
    await waitLayout(frame);
  };
  await focus();
  return {page,frame,el,click,use,state,slots,focus,tap,drag};
}
// Use the actual canvas width and the configured 120 columns as the reference.
// Positions are zero-based top-left cell indices, never screen pixels.
function checkSlot(o,left,top,n=3){
  expect(o).toMatchObject({t:'shelter',footprint:n});
  expect(o.x*120/1400-n/2).toBeCloseTo(left,8);
  expect(o.y*120/1400-n/2).toBeCloseTo(top,8);
}
test('@coords 최고의 전장 3×3 연속 배치, 한 자리와 한 칸 이동, 겹침 방지',async({page,hasTouch})=>{
  test.slow();
  const b=await openBoard(page,hasTouch);
  await b.use('quickShelter');
  await expect(b.el('shelterStep')).toHaveValue('slot');
  for(const xy of [[36.55,27.7],[41.4,29.25],[42.4,27.4],[36.8,32.5]])await b.tap(...xy);
  const initial=await b.slots();
  expect(initial).toHaveLength(4);
  [[36,27],[39,27],[42,27],[36,30]].forEach(([x,y],i)=>checkSlot(initial[i],x,y));
  await b.use('quickSelect');
  await b.drag([40.1,28.15],[40.1,31.15]);
  checkSlot((await b.slots())[1],39,30);
  // Moving left by one whole shelter would cover the fourth slot.
  const nudge=async(dir,key)=>{
    if(hasTouch)await b.click(b.frame.locator('#shelterMoves button').nth(dir));
    else await page.keyboard.press(key);
  };
  await nudge(0,'ArrowLeft');
  checkSlot((await b.slots())[1],39,30);
  await nudge(2,'ArrowDown');
  checkSlot((await b.slots())[1],39,33);
  if(!hasTouch){
    await page.keyboard.press('Shift+ArrowDown');
    checkSlot((await b.slots())[1],39,34);
    await page.keyboard.press('Shift+ArrowUp');
    checkSlot((await b.slots())[1],39,33);
  }
  await b.el('shelterStep').selectOption('cell');
  await b.click(b.frame.locator(hasTouch?'#shelterMoves button:nth-of-type(3)':'.nudge .down'));
  checkSlot((await b.slots())[1],39,34);
  await b.use('quickUndo');checkSlot((await b.slots())[1],39,33);
  await b.use('quickRedo');checkSlot((await b.slots())[1],39,34);
  if(hasTouch)await b.focus();
  await b.drag([40.5,35.5],[37.5,31.5]);
  checkSlot((await b.slots())[1],39,34);
  const saved=await b.slots();
  const reloaded=await openBoard(page,hasTouch);
  await expect(reloaded.el('shelterStep')).toHaveValue('cell');
  expect(await reloaded.slots()).toEqual(saved);
});

test('쉘터 한 개 지우기, 취소와 복구, 선택 삭제와 마커별 지우기',async({page,hasTouch})=>{
  test.slow();
  const b=await openBoard(page,hasTouch);
  const original=(await b.state()).objs;
  await b.use('quickShelter');
  await b.tap(40.5,28.5);
  await b.tap(43.5,28.5);
  const pair=await b.slots();
  expect(pair).toHaveLength(2);
  await b.use('quickErase');
  await b.drag([40.5,28.5],[43.5,28.5]);
  if(hasTouch){
    await b.drag([40.5,28.5],[43.5,29.5],'pinch');
    await b.drag([40.5,28.5],[41,28.5],'cancel');
  }
  expect(await b.slots()).toEqual(pair);
  await b.tap(41.7,28.5);
  expect(await b.slots()).toEqual(pair.slice(1));
  await b.use('quickUndo');expect(await b.slots()).toEqual(pair);
  await b.use('quickRedo');expect(await b.slots()).toEqual(pair.slice(1));
  await b.use('quickShelter');
  await b.tap(40.5,28.5);
  expect((await b.slots()).map(o=>o.name)).toEqual(['슬롯 2','슬롯 1']);
  await b.use('quickSelect');
  await b.tap(43.5,28.5);
  await b.click(hasTouch?b.frame.locator('#quickInspector .dock-danger'):b.el('quickDelete'));
  expect(await b.slots()).toEqual(pair.slice(0,1));
  await b.focus();
  await b.tap(40.5,28.5);
  if(hasTouch){await b.use('quickErase');await b.tap(40.5,28.5);}
  else await page.keyboard.press('Delete');
  expect((await b.state()).objs).toEqual(original);
  for(const fn of ['addPerson','addAlliance','addText','addArrow','addLine','addZone']){
    await b.use('quickSelect');
    await b.frame.evaluate(name=>window[name](),fn);
    const added=(await b.state()).objs;
    expect(added).toHaveLength(original.length+1);
    const m=added.at(-1);
    const xy=[m.x??(m.x1+m.x2)/2,m.y??(m.y1+m.y2)/2].map(v=>v*120/1400);
    await b.focus(1.6,...xy);
    await b.use('quickErase');
    await b.tap(...xy);
    expect((await b.state()).objs,fn).toEqual(original);
  }
  const cap=original.find(o=>o.tag==='cap');
  const pos=[cap.x*120/1400,cap.y*120/1400];
  await b.focus(1.7,...pos);
  await b.tap(...pos);
  expect((await b.state()).objs).toEqual(original);
  if(hasTouch)await b.use('quickErase');else await page.keyboard.press('Escape');
  await expect(b.el('quickSelect')).toHaveAttribute('aria-pressed','true');
});

test('@coords 기존 배치 보존, 가장자리와 확대 배치, 수도전 분리와 고화질 PNG',async({page,hasTouch})=>{
  test.slow();
  const b=await openBoard(page,hasTouch);
  const legacy=await b.state();
  delete legacy.SHELTER_STEP;
  legacy.objs.push({t:'shelter',x:344.25,y:473.75,footprint:3,c:'#4a86f7',name:'기존 자리',scale:1});
  await b.frame.evaluate(data=>window.CapitalBattleBoard.loadState(data),legacy);
  await b.use('quickShelter');
  for(const [x,y,left,top,z] of [[.45,.45,0,0,1.67],[119.5,76.5,117,72,3],[40.25,31.8,39,30,1.25]]){
    await b.focus(z,x,y);await b.tap(x,y);
    checkSlot((await b.slots()).at(-1),left,top);
  }
  const supreme=await b.slots();
  expect(supreme).toHaveLength(4);
  expect(supreme[0]).toEqual(legacy.objs.at(-1));
  await b.el('quickBattleType').selectOption('capital');
  await b.focus(2.5);
  expect(await b.slots()).toHaveLength(0);
  await b.use('quickShelter');
  await b.el('quickShelterSize').selectOption('4');
  await b.tap(41.1,29.65);checkSlot((await b.slots())[0],40,28,4);
  await b.el('quickShelterSize').selectOption('2');
  await b.tap(39.65,28.4);checkSlot((await b.slots())[1],38,28,2);
  await b.el('quickBattleType').selectOption('supreme');
  expect(await b.slots()).toEqual(supreme);
  await b.focus(6,40.5,31.5);
  const box=await b.el('cv').boundingBox();
  expect(box.width*3/120).toBeGreaterThanOrEqual(44);
  await b.tap(40.5,31.5);
  await expect(b.el('capitalSelectedName')).toBeHidden();
  await b.use('quickShelter');
  const [file]=await Promise.all([
    page.waitForEvent('download'),
    b.frame.evaluate(()=>window.CapitalBattleBoard.exportPNG()),
  ]);
  const png=PNG.sync.read(await readFile(await file.path()));
  expect([png.width,png.height]).toEqual([2800,1800]);
  // The last 3x3 slot runs from column 39 to 42 and row 30 to 33.
  // Blue fill around its center must be inside the footprint in the export.
  const blue=(x,y)=>{
    const i=(Math.floor(y*2800/120)*2800+Math.floor(x*2800/120))*4;
    return png.data[i+2]-png.data[i];
  };
  expect(blue(40.5,31.05)).toBeGreaterThan(blue(38.5,31.05)+40);
  expect(await b.slots()).toEqual(supreme);
});

test('좁은 화면과 가로 화면에서도 지도 위 조작 버튼과 이동 간격이 보임',async({page,hasTouch})=>{
  const b=await openBoard(page,hasTouch);
  for(const [width,height] of hasTouch?[[390,844],[320,650],[844,390]]:[[1440,960],[1210,796],[1920,768]]){
    await page.setViewportSize({width,height});
    await waitLayout(b.frame);
    const controls=await b.frame.evaluate(()=>[...document.querySelectorAll('.command-modes button,.command-modes select')]
      .map(el=>{const {x,right,width,height,bottom}=el.getBoundingClientRect();
        return {id:el.id,width,height,inside:x>=0&&right<=innerWidth+1&&bottom<=document.getElementById('wrap').getBoundingClientRect().top+1,
          fits:el.scrollWidth<=el.clientWidth+1};}));
    const ids=['quickSelect','quickShelter','quickErase','quickUndo','quickRedo','quickShelterSize','shelterStep'];
    if(!hasTouch)ids.push('quickDelete');
    for(const id of ids){
      const c=controls.find(c=>c.id===id);
      expect(c,`${width}px ${id}`).toMatchObject({inside:true,fits:true});
      expect(Math.min(c.width,c.height),`${width}px ${id}`).toBeGreaterThanOrEqual(44);
    }
  }
});

test('@coords 120×77의 모든 칸과 3×3 경계 양쪽에서 같은 구획으로 맞춤',async({page,hasTouch})=>{
  const b=await openBoard(page,hasTouch);
  await b.use('quickShelter');
  const result=await b.frame.evaluate(()=>{
    const cell=1400/120,errors=[];
    let probes=0;
    function check(x,y,left,top){
      const o=shelterTarget(x*cell,y*cell);
      const dx=o.x/cell-1.5-left,dy=o.y/cell-1.5-top;
      if((Math.abs(dx)>1e-8||Math.abs(dy)>1e-8)&&errors.length<5)errors.push({x,y,left,top,dx,dy});
      probes++;
    }
    // 40 columns by 25 whole slots. The two remaining rows cannot fit a slot.
    for(let row=0;row<77;row++){
      for(let col=0;col<120;col++){
        check(col+.5,row+.5,col-col%3,Math.min(72,row-row%3));
      }
    }
    for(let y=0;y<=72;y+=3){
      for(let x=0;x<=117;x+=3){
        check(x,y,x,y);
        check(x+.00001,y+.00001,x,y);
        check(x+2.99999,y+2.99999,x,y);
      }
    }
    return {probes,errors};
  });
  expect(result).toEqual({probes:12240,errors:[]});
  expect(await b.slots()).toEqual([]);
});
