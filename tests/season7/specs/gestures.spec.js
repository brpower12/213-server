import { test, expect } from '../support/fixture.js';
import { putMarker, assertMarkerPixels } from '../support/marker.js';

test('@coords 마커의 저장 위치와 실제 캔버스 중심, 확대와 축소, 전장 이동', async ({ map }) => {
  await map.battle();
  const marker = await putMarker(map, 42, 38);
  await assertMarkerPixels(map, marker);
  for (const id of ['zin','zin','zout','zout']) {
    await map.control(id);
    expect((await map.field()).structures).toEqual([marker]);
    await assertMarkerPixels(map, marker);
  }
  const before = await map.layout();
  await map.drag([36.5,40.5], [38.5,43.5]);
  const after = await map.layout();
  expect((await map.field()).structures).toEqual([marker]);
  expect(Math.abs((after.x - before.x) / before.pitch - 2)).toBeLessThan(0.15);
  expect(Math.abs((after.y - before.y) / before.pitch - 3)).toBeLessThan(0.15);
  await assertMarkerPixels(map, marker);
});

test('@coords 선택 도구 드래그 / PC는 오브젝트 이동, 터치는 화면 이동', async ({ map }) => {
  await map.battle();
  const marker = await putMarker(map);
  await map.tool('select');
  const before = await map.field();
  await map.drag([40.5, 40.5], [44.5, 37.5]);
  const after = await map.field();
  const expected = map.touch ? marker : { ...marker, x: 42, y: 36 };
  expect(after.structures).toEqual([expected]);
  if (map.touch) expect(after.panX).toBeGreaterThan(before.panX);
  else expect([after.panX,after.panY]).toEqual([before.panX,before.panY]);
  await assertMarkerPixels(map, expected);
});

test('@coords 전체 맵 영역 색칠과 지우기, 두 연맹 화살표 좌표와 재진입', async ({ map, page }) => {
  const initial = await map.state();
  const toggle = page.locator('#season7PaintToggle');
  await map.click(toggle);
  await map.tap(4.5, 8.5);
  await map.tap(5.5, 8.5);
  expect((await map.state()).territory).toEqual({ '4,8': initial.allies[0].id, '5,8': initial.allies[0].id });
  await map.click(page.locator('#season7EraseMenu > summary'));
  await map.click(page.locator('#season7PaintErase'));
  await map.tap(4.5, 8.5);
  expect((await map.state()).territory).toEqual({ '5,8': initial.allies[0].id });
  await map.click(toggle);
  const { pitch } = await map.layout();
  for (const [i, y] of [8.5, 11.5].entries()) {
    await map.click(page.locator('#season7QuickArrow'));
    const teams = page.locator('#season7ArrowChoices button');
    await expect(teams).toHaveCount(8);
    await map.click(teams.nth(i));
    await map.drag([2.5, y], [5.5, y]);
    const arrow = (await map.state()).arrows[i];
    expect(arrow).toMatchObject({ ally: initial.allies[i].id, color: initial.allies[i].color });
    for (const [key, value] of Object.entries({x1:2.5,y1:y,x2:5.5,y2:y})) {
      expect(Math.floor(arrow[key] / 44)).toBe(Math.floor(value));
      expect(Math.abs(arrow[key] / 44 - value) * pitch).toBeLessThan(1);
    }
  }
  await map.tap(4, 8.5);
  await map.click(page.locator('#season7ArrowChoices button').nth(6));
  await expect.poll(async () => (await map.state()).arrows[0].ally).toBe(initial.allies[6].id);
  const saved = await map.state();
  expect(saved.arrows.map(a => a.ally)).toEqual([initial.allies[6].id, initial.allies[1].id]);
  expect(saved.cells).toEqual(initial.cells);
  expect(saved.walls).toEqual(initial.walls);
  await expect.poll(() => page.evaluate(() => Object.entries(localStorage).some(([k,v]) =>
    k.includes('season7-editor') && JSON.parse(v).arrows?.[0]?.ally === 'season7-faction-7'))).toBe(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await map.open();
  const reloaded = await map.state();
  expect(reloaded.arrows).toEqual(saved.arrows);
  expect(reloaded.territory).toEqual(saved.territory);
});

async function zoomAt(map, x, y, zoomIn) {
  if (!map.touch) {
    await map.page.mouse.move(x,y);
    await map.page.mouse.wheel(0, zoomIn ? -120 : 120);
  } else {
    const cdp = await map.page.context().newCDPSession(map.page);
    const send = (type, r) => cdp.send('Input.dispatchTouchEvent', {type,
      touchPoints: r ? [{x:x-r,y,id:1}, {x:x+r,y,id:2}] : [] });
    try {
      await send('touchStart', zoomIn ? 50 : 80);
      for (let i = 1; i <= 10; i++) await send('touchMove', zoomIn ? 50 + i*3 : 80 - i*3);
      await send('touchEnd', 0);
    } finally {
      await cdp.detach();
    }
  }
  await map.ready();
}

test('@coords 화면 중심 밖에서 휠과 두 손가락으로 확대, 축소한 기준 칸 유지', async ({ map }) => {
  const initial = await map.state();
  for (const [col,row] of [[7,8],[37,43]]) {
    const battle = col === 37;
    if (battle) {
      await map.battle();
      await map.tool('pan');
    }
    const [x,y] = (await map.point(col + 0.5, row + 0.5)).map(Math.round);
    const original = await map.layout();
    let pitch = original.pitch;
    for (const zoomIn of [true,false]) {
      await zoomAt(map,x,y,zoomIn);
      const g = await map.layout();
      if (zoomIn) expect(g.pitch).toBeGreaterThan(pitch);
      else expect(g.pitch).toBeLessThan(pitch);
      pitch = g.pitch;
      const underPointer = [Math.floor((x-g.box.x-g.x)/pitch), Math.floor((y-g.box.y-g.y)/pitch)];
      expect(underPointer).toEqual([col,row]);
    }
    expect(pitch).toBeCloseTo(original.pitch, 4);
    if (!battle) expect((await map.state()).cells).toEqual(initial.cells);
    else expect((await map.field()).structures).toEqual([]);
  }
});

test('@coords 샛길, 수로, 화살표를 각각 지우고 다른 표시 보존', async ({ map, page }) => {
  const before = await map.state();
  const erase = async (tool, x, y) => {
    await map.click(page.locator('#season7EraseMenu > summary'));
    const button = page.locator('#season7' + tool + 'Erase');
    await map.click(button);
    await expect(button).toHaveAttribute('aria-pressed','true');
    await map.tap(x,y);
  };
  await map.click(page.locator('#season7QuickArrow'));
  await map.click(page.locator('#season7ArrowChoices button').first());
  await map.drag([2.5,8.5],[5.5,8.5]);
  const route = (await map.state()).arrows;
  expect(route.length).toBe(before.arrows.length + 1);
  await map.click(page.locator('#season7FacilityMenu > summary'));
  await map.click(page.locator('[data-season7-poi="water-falling"]'));
  await map.tap(3.5,10.5);
  const edge = 'f,3,10';
  const channel = { ...before.walls, [edge]:'mountain' };
  expect((await map.state()).walls).toEqual(channel);
  await map.placement('pass');
  await map.tap(3.5,10.5);
  const crossing = { ...channel, [edge]:'pass' };
  expect((await map.state()).walls).toEqual(crossing);
  // Removing a waterway must not silently remove a marked passage.
  await erase('Water',3.5,10.5);
  expect((await map.state()).walls).toEqual(crossing);
  await erase('Pass',3.5,10.5);
  expect((await map.state()).walls).toEqual(channel);
  await erase('Water',3.5,10.5);
  expect((await map.state()).walls).toEqual(before.walls);
  expect((await map.state()).arrows).toEqual(route);
  await erase('Arrow',4,8.5);
  const after = await map.state();
  for (const key of ['arrows','walls','cells','territory']) expect(after[key]).toEqual(before[key]);
});
