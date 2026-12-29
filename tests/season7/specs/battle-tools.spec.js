import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { test, expect } from '../support/fixture.js';
import { assertMarkerPixels } from '../support/marker.js';

const picker = map => map.frame.locator('#tacticalMarkerCard');
const lines = map => map.frame.locator('#s7BorderCard');
const shape = (card, value) => card.locator('button[data-shape="' + value + '"]');

async function chooseColor(input, color) {
  await input.evaluate((el,value) => {
    el.value = value;
    for (const type of ['input','change']) el.dispatchEvent(new Event(type,{bubbles:true}));
  }, color);
  await expect(input).toHaveValue(color);
}

async function add(map, value, col, row, color) {
  await map.tool('marker');
  const card = picker(map);
  await map.click(shape(card,value));
  await expect(shape(card,value)).toHaveAttribute('aria-pressed','true');
  if (color) await chooseColor(card.locator('#tMarkerColor'),color);
  await map.tap(col+.5, row+.5);
}

test('@coords 전장 마커 선택, 칸 단위 확대와 축소, 재편집, 이동과 삭제', async ({map}) => {
  const {frame} = map;
  await map.battle();
  await expect(frame.locator('#tools [data-ttool=mountain]')).toHaveCount(0);
  await expect(frame.locator('#panelRight')).not.toContainText('산맥');
  await map.tool('marker');
  const card = picker(map);
  await expect(card.locator('.s7-shapes button')).toHaveText(['글자','원','별','세모']);
  await expect(card.locator('#tMarkerText')).toBeVisible();
  await map.click(shape(card,'circle'));
  await expect(card.locator('#tMarkerText')).toBeHidden();
  await expect(card.locator('.s7-symbol-size input')).toHaveValue('3');
  await map.click(card.locator('[data-delta="1"]'));
  await chooseColor(card.locator('#tMarkerColor'),'#ff00ff');
  await map.tap(40.5,40.5);
  const [first] = (await map.field()).structures;
  expect(first).toMatchObject({kind:'marker',shape:'circle',x:38,y:38,w:4,h:4,color:'#ff00ff'});
  await map.tool('pan');
  await assertMarkerPixels(map,first);
  await map.control('zin');
  await assertMarkerPixels(map,first);
  await map.control('zfit');
  await assertMarkerPixels(map,first);
  await map.tool('select');
  await map.tap(40.5,40.5);
  const edit = frame.locator('#s7EditSymbol');
  await expect(edit).toBeVisible();
  await expect(frame.getByLabel('마커 색상',{exact:true}).filter({visible:true})).toHaveValue('#ff00ff');
  if(map.touch){
    await frame.locator('.tactical-inspector-backdrop').tap({position:{x:12,y:24}});
    await expect(edit).toBeHidden();
    await map.tap(40.5,40.5);
    await expect(edit).toBeVisible();
  }
  await map.click(shape(edit,'triangle'));
  await map.click(edit.locator('[data-delta="-1"]'));
  await chooseColor(frame.locator('#tColor'),'#aa42ed');
  expect((await map.field()).structures).toMatchObject([
    {id:first.id, shape:'triangle',x:39,y:39,w:3,h:3,color:'#aa42ed'}
  ]);
  const x = frame.locator('#tX');
  await x.fill('42.2');
  await x.blur();
  expect((await map.field()).structures[0]).toMatchObject({x:41,y:39,w:3,h:3});
  await map.click(frame.locator('#tDelete'));
  expect((await map.field()).structures).toEqual([]);
});

test('@coords 전장 도형은 쉘터의 자리를 차지하지 않고 지울 때도 쉘터를 유지', async ({map,page}) => {
  await map.battle();
  await add(map,'star',40,40);
  await map.tool('shelter');
  page.once('dialog',dialog=>dialog.accept('NXT'));
  await map.tap(40.5,40.5);
  const {structures} = await map.field();
  expect(structures).toMatchObject([
    {kind:'marker',shape:'star',x:39,y:39,w:3,h:3},
    {kind:'shelter',x:39,y:39,w:3,h:3}
  ]);
  await map.tool('erase');
  await map.tap(40.5,40.5);
  expect((await map.field()).structures).toEqual([structures[1]]);
  await map.control('btnUndo');
  expect((await map.field()).structures).toEqual(structures);
});

test('@coords 가로와 세로 구분선의 색, 빠른 드래그, 덧칠과 실행 취소 후 다시 열기', async ({page,map}) => {
  const field = await map.battle();
  await map.tool('border');
  const card = lines(map);
  const presets = card.locator('.s7-line-swatches button');
  await expect(presets).toHaveCount(6);
  await map.click(presets.nth(1));
  await expect(card.locator('output')).toHaveText('#FFFFFF');
  await map.drag([34.5,38],[46.5,38]);
  await chooseColor(card.locator('#s7BorderColor'),'#e61591');
  await expect(card.locator('output')).toHaveText('#E61591');
  await map.drag([47,46.5],[47,34.5]);
  const expected = {};
  for (let i=34;i<=46;i++) {
    expected['h,'+i+',38']='#ffffff';
    expected['v,47,'+i]='#e61591';
  }
  expect((await map.field()).borders).toEqual(expected);
  await map.tap(38.5,38);
  const updated = {...expected,'h,38,38':'#e61591'};
  expect((await map.field()).borders).toEqual(updated);
  await map.control('btnUndo');
  expect((await map.field()).borders).toEqual(expected);
  await map.control('btnRedo');
  expect((await map.field()).borders).toEqual(updated);
  await map.tool('erase');
  await map.tap(38.5,38);
  delete updated['h,38,38'];
  expect((await map.field()).borders).toEqual(updated);
  await add(map,'triangle',40,40,'#fc2266');
  const saved = (await map.field()).structures;
  await expect.poll(()=>page.evaluate(id=>Object.entries(localStorage).some(([key,value])=>
    key.includes('season7-editor') && JSON.parse(value).tacticalMaps?.[id]?.structures?.[0]?.shape==='triangle'
  ),field.id)).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  const restored=await map.battle();
  expect(restored.id).toBe(field.id);
  expect(restored.borders).toEqual(updated);
  expect(restored.structures).toEqual(saved);
  await map.tool('border');
  await expect(lines(map).locator('#s7BorderColor')).toHaveValue('#e61591');
});

test('@coords 원, 별, 세모와 두 줄의 구분선을 고화질 PNG의 지정한 칸에서 확인', async ({map,page}) => {
  test.slow();
  await map.battle();
  await add(map,'circle',36,40,'#ff00ff');
  await add(map,'star',40,40);
  await add(map,'triangle',44,40);
  await map.tool('border');
  const card = lines(map);
  await map.click(card.locator('[data-color="#ffffff"]'));
  await map.drag([34.5,38],[46.5,38]);
  await chooseColor(card.locator('#s7BorderColor'),'#f061ac');
  await map.drag([46.5,43],[34.5,43]);
  const before=await map.field();
  expect(before.structures).toMatchObject([
    {shape:'circle',x:35,y:39,w:3,h:3},
    {shape:'star',x:39,y:39,w:3,h:3},
    {shape:'triangle',x:43,y:39,w:3,h:3}
  ]);
  await map.click(page.locator('#season7SavePng'));
  const [file] = await Promise.all([page.waitForEvent('download'),map.control('btnPngWork')]);
  expect(await file.failure()).toBeNull();
  const {width,height,data} = PNG.sync.read(await readFile(await file.path()));
  expect(width).toBe(map.touch?3960:5376);
  // Rows 35..45 and columns 32..48 include the two-cell margin on each side.
  const ratio=width/(17*32+20);
  expect(height).toBe(Math.round((11*32+20)*ratio));
  const x=col=>Math.floor((10+(col-32)*32)*ratio);
  const y=row=>Math.floor((10+(row-35)*32)*ratio);
  const rgb=(px,py)=>data.readUIntBE(4*(py*width+px),3);
  for (let col=34;col<=46;col++) {
    expect(rgb(x(col+.5),y(38))).toBe(0xffffff);
    expect(rgb(x(col+.5),y(43))).toBe(0xf061ac);
  }
  // Each distinct outline crosses the expected center row on both sides.
  for (const col of [36,40,44]) {
    const stroke=[];
    for(let px=x(col-1);px<x(col+2);px++) if(rgb(px,y(40.5))===0xff00ff)stroke.push(px);
    expect(stroke.length).toBeGreaterThan(10);
    expect(Math.abs((stroke[0]+stroke.at(-1))/2-x(col+.5))).toBeLessThan(2);
    const radius=(stroke.at(-1)-stroke[0])/(64*ratio);
    if (col===36) expect(radius).toBeGreaterThan(1.35);
    else expect(radius).toBeLessThan(1.25);
  }
  expect(await map.field()).toEqual(before);
});

test('@coords 기존 단색 구분선과 지형, 글자 마커 유지와 새 색상 추가', async ({map,page}) => {
  const {id}=await map.battle();
  const legacy={
    terrain:{'37,40':'mountain'},
    borders:{'h,37,38':1,'v,42,38':1},
    structures:[{id:'legacy',kind:'marker',x:39,y:39,w:4,h:2,ally:null,name:'기존 집결지',fontSize:18,color:'#ff00ff'}]
  };
  // Write a pre-color draft through the same save event as the editor.
  await map.frame.evaluate(old=>{
    const app=window.__app;
    Object.assign(app.S.tacticalMaps[app.S.tacticalKey],old);
    app.S.tacticalTool='mountain';
    app.save();
  },legacy);
  await expect.poll(()=>page.evaluate(key=>Object.entries(localStorage).some(([name,data])=>
    name.includes('season7-editor') && JSON.parse(data).tacticalMaps?.[key]?.borders?.['h,37,38']===1
  ),id)).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  expect((await map.state()).tacticalTool).not.toBe('mountain');
  expect(await map.battle()).toMatchObject(legacy);
  await assertMarkerPixels(map,legacy.structures[0]);
  await map.tool('border');
  await map.click(lines(map).locator('[data-color="#ffffff"]'));
  await map.tap(38.5,38);
  expect(await map.field()).toMatchObject({...legacy,borders:{...legacy.borders,'h,38,38':'#ffffff'}});
  await map.control('btnCloseTacticalContext');
  expect((await map.state()).tacticalTool).toBe('pan');
  await map.control('btnUndo');
  const restored=await map.field();
  expect(restored.borders).toEqual(legacy.borders);
  expect(restored.terrain).toEqual(legacy.terrain);
  expect(restored.structures).toEqual(legacy.structures);
});

test('@coords 작은 화면 회전 후 마커, 구분선, 수로와 맞춤 상태의 첫 칸부터 마지막 칸까지', async ({map,page})=>{
  test.slow();
  await map.battle();
  const sizes=map.touch?[[320,568],[844,390],[390,844]]:[[1024,768],[1440,960]];
  for(const tool of ['marker','border','river']){
    await map.tool(tool);
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await map.ready();
      const dock=map.frame.locator('#tacticalContextBody');
      if(map.touch)await expect.poll(()=>dock.evaluate(el=>el.scrollHeight-el.clientHeight)).toBe(0);
      await expect.poll(()=>dock.evaluate(el=>el.scrollWidth-el.clientWidth)).toBe(0);
      await map.control('zfit');
      await expect(map.stage).toBeInViewport({ratio:.98});
      const field=await map.field();
      expect([field.cols,field.rows]).toEqual([80,80]);
      // Observe the canvas grid, independently of MapDriver's input calculation.
      const grid=await map.frame.locator('#cv').evaluate(canvas=>{
        const ctx=canvas.getContext('2d'), move=ctx.moveTo, line=ctx.lineTo;
        const lines=[];
        let last;
        ctx.moveTo=function(x,y){last={x,y};return move.call(this,x,y);};
        ctx.lineTo=function(x,y){
          if(last&&(x===last.x||y===last.y))lines.push([last.x,last.y,x,y]);
          last=null;
          return line.call(this,x,y);
        };
        try{window.__app.draw();}finally{ctx.moveTo=move;ctx.lineTo=line;}
        const left=lines.findIndex(([x,y,u,v])=>x===u&&v>y);
        return {edges:lines.slice(left,left+162),w:parseFloat(canvas.style.width),h:parseFloat(canvas.style.height)};
      });
      expect(grid.edges).toHaveLength(162);
      const [x,y,,bottom]=grid.edges[0], right=grid.edges[80][0];
      expect([x>=0,y>=0,right<=grid.w,bottom<=grid.h,right>x,bottom>y]).toEqual(Array(6).fill(true));
      const pitch=(right-x)/80;
      const misses=grid.edges.filter(([a,b,c,d],i)=>{
        const axis=i%81;
        const ref=i<=80?[x+axis*pitch,y,x+axis*pitch,bottom]:[x,y+axis*pitch,right,y+axis*pitch];
        return [a,b,c,d].some((value,j)=>Math.abs(value-ref[j])>1e-6);
      });
      expect(misses,tool+' '+width+'×'+height).toEqual([]);
    }
  }
});
