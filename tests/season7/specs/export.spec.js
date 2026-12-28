import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { test, expect } from '../support/fixture.js';
import { bounds, putMarker } from '../support/marker.js';

async function download(map, action, label, width, height, info) {
  const [file] = await Promise.all([
    map.page.waitForEvent('download', { timeout: 20_000 }),
    action(),
  ]);
  expect(await file.failure()).toBeNull();
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([width, height]);
  expect(file.suggestedFilename()).toContain(`_${label}_HQ_${width}x${height}.png`);
  await info.attach(label, { body: JSON.stringify({ file: file.suggestedFilename(),
    bytes: bytes.length, width, height }), contentType: 'application/json' });
  return bytes;
}

const save = map => map.click(map.page.locator('#season7SavePng'));
const limit = map => map.touch ? 3960 : 5376;

test('@coords 연맹명과 마커 색상 / 고화질 PNG의 원래 칸에서 글자, 배경, 별, 테두리 확인', async ({map,page},info)=>{
  test.setTimeout(90000);
  const el=id=>page.locator('#season7'+id),click=id=>map.click(el(id));
  await click('PaintMenu > summary');await click('FactionTwo');
  await expect(el('PaintPeers button')).toHaveCount(4);
  await click('PaintMenu > summary');await click('PaintToggle');
  await map.tap(7.5,7.5);await click('PaintToggle');
  await click('MarkMenu > summary');await click('NameColors > summary');
  await expect(el('NameTeam option:checked')).toHaveText('NXT');
  await el('NameBg').fill('#135381');
  await el('NameColor').fill('#aaffcf');
  await el('PlanKind').selectOption('star');await el('PlanText').fill('12/31');
  await click('PlanColors > summary');
  await el('PlanColor').fill('#ff825a');
  await el('PlanTextColor').fill('#ffe9b3');await el('PlanBg').fill('#3b1a46');
  await click('PlanPlace');await map.tap(12.5,9.5);await click('PaintToggle');
  await map.control('zfit');
  const before=await map.state();
  expect(before.allies.find(t=>t.name==='NXT')).toMatchObject({color:'#b7a816',season7NameBg:'#135381',season7NameColor:'#aaffcf'});
  expect(before.season7Plans['12,9']).toMatchObject({kind:'star',color:'#ff825a',textColor:'#ffe9b3',bgColor:'#3b1a46'});
  const bytes=await download(map,()=>save(map),'전체지도',limit(map),limit(map),info);
  const {data,width}=PNG.sync.read(bytes,{checkCRC:true});
  const px=cell=>Math.round(width*(18+cell*264)/5316);
  const count=(x,y,half,hex)=>{
    const rgb=parseInt(hex,16);
    let hits=0;
    for(let j=px(y-half);j<px(y+half);j++)for(let i=px(x-half);i<px(x+half);i++){
      if(data.readUIntBE((j*width+i)*4,3)===rgb)hits++;
    }
    return hits;
  };
  expect(count(7.5,7.5,.49,'135381')).toBeGreaterThan(100);
  expect(count(7.5,7.5,.49,'aaffcf')).toBeGreaterThan(100);
  expect(count(12.5,9.5,.25,'ff825a')).toBeGreaterThan(100);
  for(const hex of ['ff825a','ffe9b3','3b1a46'])expect(count(12.5,10.12,.33,hex),hex).toBeGreaterThan(30);
  expect((await map.state()).territory).toEqual(before.territory);
  expect((await map.state()).season7Plans).toEqual(before.season7Plans);
});

function checkWorld(bytes) {
  const { width, height, data } = PNG.sync.read(bytes, { checkCRC: true });
  expect(width).toBe(height);
  expect([...data.subarray(0,4)]).toEqual([38,56,41,255]);
  // Empty areas across all four corners must be green, not the frame color.
  const side = width * 5280 / 5316;
  const xy = cell => Math.round((width - side) / 2 + side * cell / 20);
  for (const col of [0.15,19.85]) for (const row of [0.15,19.85]) {
    const p = (xy(row) * width + xy(col)) * 4;
    expect(data[p+1]).toBeGreaterThan(85);
    expect(data[p+1]).toBeGreaterThan(data[p]);
  }
  let gold = 0;
  for (let y = xy(9); y < xy(11); y++) for (let x = xy(9); x < xy(11); x++) {
    const p = (y * width + x) * 4;
    if (data[p] > 225 && data[p+1] > 110 && data[p+2] < 100) gold++;
  }
  expect(gold, '방주 코어의 중앙 발광부').toBeGreaterThan(100);
}

test('@coords 공용지도 전체 PNG / 확대 전후 모든 픽셀과 원본 데이터 유지', async ({ map, page }, info) => {
  const button = page.locator('#season7PublicOpen');
  await map.click(button);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#season7PaintControls')).toBeHidden();
  await map.ready();
  const snapshot = await map.state();
  const world = () => download(map, () => save(map), '전체지도', limit(map), limit(map), info);
  const first = await world();
  checkWorld(first);
  await map.control('zin');
  await map.control('zin');
  const zoomed = await map.state();
  expect(zoomed.view.scale).toBeGreaterThan(snapshot.view.scale);
  const next = await world();
  expect(next.equals(first), '맞춤과 확대 상태의 전체 지도 PNG가 다릅니다').toBe(true);
  const after = await map.state();
  for (const prop of ['cells','walls','territory','arrows','tacticalMaps']) {
    expect(after[prop]).toEqual(snapshot[prop]);
  }
  expect(after.view).toEqual(zoomed.view);
});

async function battleExport(map, info, { id, label, col, row, cols, rows, selection }) {
  const before = await map.field();
  const scale = limit(map) / (Math.max(cols, rows) * 32 + 20);
  const pixels = count => Math.round((count * 32 + 20) * scale);
  await save(map);
  await expect(map.frame.locator('#s7FullGrid')).toHaveText('80 × 80칸 전체 저장');
  const action = async () => {
    await map.control(id);
    if (selection) {
      await expect(map.frame.locator('#pngSelectionHud')).toHaveClass(/show/);
      await map.drag(...selection);
    }
  };
  const bytes = await download(map, action, label, pixels(cols), pixels(rows), info);
  const found = bounds(PNG.sync.read(bytes, { checkCRC: true }));
  await info.attach(label + '-marker', { body: JSON.stringify({ found, col, row, cols, rows }),
    contentType: 'application/json' });
  // Locate the actual 4×2 marker border. Allow pixel rounding only, never
  // a change of cell. An asymmetric crop detects incorrect offsets.
  for (const [axis, origin] of [['x', col], ['y', row]]) {
    const expected = (10 + 32 * (40 - origin)) * scale;
    expect(Math.abs(found[axis] - expected), axis).toBeLessThanOrEqual(1);
    expect(Math.round((found[axis] / scale - 10) / 32) + origin).toBe(40);
  }
  for (const [key, size] of [['w',4],['h',2]]) {
    expect(Math.round((found[key] / scale - 5) / 32)).toBe(size);
  }
  await expect(map.frame.locator('#pngSelectionHud')).not.toHaveClass(/show/);
  expect(await map.field()).toEqual(before);
  return bytes;
}

test('@coords 전장 전체 80×80과 작전 구간 맞춤 8×6 PNG', async ({ map }, info) => {
  await map.battle();
  await putMarker(map);
  await map.control('zfit');
  await battleExport(map, info, { id:'btnPngFull', label:'전장전체', col:0, row:0, cols:80, rows:80 });
  await battleExport(map, info, { id:'btnPngWork', label:'작전구간', col:36, row:37, cols:8, rows:6 });
});

test('@coords 두 방향 드래그로 선택한 11×8 PNG / 양 끝 칸 포함', async ({ map }, info) => {
  await map.battle();
  await putMarker(map);
  const rectangle = { id:'btnPngSelect', label:'선택구간', col:34, row:36, cols:11, rows:8 };
  const a = [34.5,36.5], b = [44.5,43.5];
  const fromBottom = await battleExport(map, info, { ...rectangle, selection:[b,a] });
  const fromTop = await battleExport(map, info, { ...rectangle, selection:[a,b] });
  expect(fromTop.equals(fromBottom), '동일한 선택 영역의 PNG가 다릅니다').toBe(true);
});

test('범위 지정 중 취소하면 파일 생성과 지도 변경 없음', async ({ map, page }) => {
  await map.battle();
  const snapshot = await map.field();
  const downloads = [];
  page.on('download', file => downloads.push(file.suggestedFilename()));
  await save(map);
  await map.control('btnPngSelect');
  const hud = map.frame.locator('#pngSelectionHud');
  await expect(hud).toHaveClass(/show/);
  if (map.touch) await map.drag([42.5,42.5],[38.5,35.5],true);
  else await page.keyboard.press('Escape');
  await expect(hud).not.toHaveClass(/show/);
  await map.ready();
  expect(await map.field()).toEqual(snapshot);
  expect(downloads).toEqual([]);
});
