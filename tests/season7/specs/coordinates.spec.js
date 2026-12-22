import { test, expect } from '../support/fixture.js';

// Feed real production pointer handlers. Do not import the editor's hit-testing
// formulas. In a small viewport a single CSS pixel covers several game units,
// so synthetic subpixel hover sweeps complement the real tap/drag tests.
async function probe(map, cases, info, label) {
  const geometry = await map.layout();
  const report = await map.frame.evaluate(({ geometry: g, cases }) => {
    const stage = document.querySelector('#stage');
    const rect = stage.getBoundingClientRect(), text = document.querySelector('#coordread');
    const result = { checked: 0, mismatches: 0, first: [] };
    for (const [col, row, expected] of cases) {
      // Multiply by the whole board width before dividing by the count.
      // On a fractional pitch, integral grid lines must remain exact.
      const x = g.x + g.pitch * g.cols * col / g.cols;
      const y = g.y + g.pitch * g.rows * row / g.rows;
      // Only visible points can actually be checked in a zoomed view.
      if (x < 0 || x >= rect.width || y < 0 || y >= rect.height) continue;
      const event = new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse',
        pointerId: 91, clientX: rect.x + x, clientY: rect.y + y });
      stage.dispatchEvent(event);
      const actual = text.textContent;
      result.checked++;
      if (actual !== expected) {
        result.mismatches++;
        if (result.first.length < 10) result.first.push({ col, row, expected, actual,
          localX: event.clientX - rect.x, localY: event.clientY - rect.y });
      }
    }
    return result;
  }, { geometry, cases });
  await info.attach(label, { body: JSON.stringify({ geometry, ...report }), contentType: 'application/json' });
  expect.soft(report.first, label + ' / mismatches ' + report.mismatches).toEqual([]);
  return report.checked;
}

function worldPoint(x, y) {
  // Game units 1..1599, north at the top. Grid keys start at zero.
  const u = 1 + Math.floor(x * 1599 / 20), v = 1599 - Math.floor(y * 1599 / 20);
  return [x, y, `구역 ${Math.floor(x) + 1}, ${Math.floor(y) + 1} / X ${u}, Y ${v}`];
}

function localPoint(x, y) {
  return [x, y, `X ${Math.floor(x) + 1} / Y ${Math.floor(y) + 1}`];
}

function centers(cols, rows, point) {
  return Array.from({ length: cols * rows }, (_, i) => point(i % cols + 0.5, Math.floor(i / cols) + 0.5));
}

function seams(cols, rows, point) {
  const samples = [];
  for (const offset of [-0.01, 0.01]) {
    for (let x = 1; x < cols; x++) samples.push(point(x + offset, rows / 2 + 0.25));
    for (let y = 1; y < rows; y++) samples.push(point(cols / 2 + 0.25, y + offset));
  }
  return samples;
}

test('@coords 전체 맵 400칸, 내부 경계 양쪽과 게임 좌표 두 축 전수 검사', async ({ map }, info) => {
  await map.control('zfit');
  const g = await map.layout();
  expect(g.pitch * 20 + 2 * g.x).toBeCloseTo(g.box.width, 6);
  expect(g.pitch * 20 + 2 * g.y).toBeCloseTo(g.box.height, 6);
  const points = centers(20, 20, worldPoint).concat(seams(20, 20, worldPoint));
  for (let i = 0; i < 1599; i++) {
    const axis = (i + 0.5) * 20 / 1599;
    points.push(worldPoint(axis, 3.25), worldPoint(14.75, axis));
  }
  expect(await probe(map, points, info, 'world')).toBe(400 + 76 + 3198);
});

test('@coords 전략맵 80×80 전 칸, 모든 행과 열의 경계 양쪽 검사', async ({ map }, info) => {
  const battle = await map.battle();
  expect([battle.cols, battle.rows, battle.sourceKey]).toEqual([80, 80, '4,8']);
  for (let i = 0; i < 8 && (await map.field()).zoom > 1; i++) await map.control('zout');
  expect((await map.field()).zoom).toBe(1);
  const points = centers(80, 80, localPoint).concat(seams(80, 80, localPoint));
  expect(await probe(map, points, info, 'battle')).toBe(6400 + 316);
  await map.control('zin');
  const count = await probe(map, points, info, 'battle-zoom');
  expect(count).toBeGreaterThan(4000);
});

test('@coords 전체 맵 확대와 축소 후 같은 구역과 원본 시설 유지', async ({ map }, info) => {
  await map.control('zfit');
  const initial = await map.state();
  const p = centers(20, 20, worldPoint).concat(seams(20, 20, worldPoint));
  for (const [index, id] of ['zin','zin','zin','zout','zout','zout'].entries()) {
    await map.control(id);
    const g = await map.layout();
    expect(g.x + g.pitch * 10).toBeCloseTo(g.box.width / 2, 6);
    expect(g.y + g.pitch * 10).toBeCloseTo(g.box.height / 2, 6);
    expect(await probe(map, p, info, 'world-zoom-' + index)).toBeGreaterThan(100);
    const s = await map.state();
    expect(s.cells).toEqual(initial.cells);
    expect(s.walls).toEqual(initial.walls);
  }
  const { view } = await map.state();
  for (const k of ['ox', 'oy', 'scale']) expect(view[k]).toBeCloseTo(initial.view[k], 6);
});

test('@coords 새 초소의 중심에 표시되는 게임 좌표와 저장 좌표 일치', async ({ map }, info) => {
  // A placed outpost snaps to the center. Hover the snapped point precisely,
  // not the original physical click (especially important on touch screens).
  const cells = [[4,4], [15,4], [4,15], [15,15]];
  await map.placement('outpost');
  for (const [col,row] of cells) await map.tap(col + 0.5, row + 0.5);
  await map.click(map.page.locator('#season7FacilityFinish'));
  const s = await map.state();
  await expect.poll(() => map.page.evaluate(() => {
    // The previous session and an imported copy can also exist on this device.
    const draft = localStorage.getItem('nxt-213-season7-editor-v1:' + encodeURIComponent('지도테스트'));
    return draft && JSON.parse(draft).cells;
  })).toEqual(s.cells);
  const points = cells.map(([col,row]) => {
    const site = s.cells[[col,row].join(',')];
    expect(site?.poi).toBe('outpost');
    expect(site.offset).toBeUndefined();
    const [,, expected] = worldPoint(col + 0.5, row + 0.5);
    expect.soft(expected).toContain(' / X ' + site.coordX + ', Y ' + site.coordY);
    return [col + 0.5, row + 0.5, `구역 ${col+1}, ${row+1} / X ${site.coordX}, Y ${site.coordY}`];
  });
  expect(await probe(map, points, info, 'saved-vs-visible')).toBe(4);
});

test('@coords 맞춤 화면의 정확한 내부 격자선은 오른쪽과 아래쪽 칸에 포함', async ({ map }, info) => {
  // Integral CSS pitch isolates exact-line decisions from fractional
  // input rounding. The same point is checked with real mouse/touch input.
  const points = [];
  for (let n = 1; n < 20; n++) points.push(worldPoint(n, 8.25), worldPoint(8.25, n));
  await map.page.setViewportSize(map.touch ? {width: 400, height: 844} : {width: 1440, height: 992});
  await map.ready();
  await map.control('zfit');
  expect((await map.layout()).pitch).toBe(map.touch ? 19 : 37);
  expect(await probe(map, points, info, 'world-control-seams')).toBe(38);
  await map.page.setViewportSize(map.touch ? {width: 378, height: 844} : {width: 1440, height: 972});
  await map.ready();
  await map.control('zfit');
  const g = await map.layout();
  expect(g.pitch).toBe(map.touch ? 18 : 36);
  await map.click(map.page.locator('#season7PaintToggle'));
  const painted = await map.layout();
  expect(painted.pitch).toBe(g.pitch);
  expect(Number.isInteger(painted.box.x + painted.x + painted.pitch * 11)).toBe(true);
  const n = await probe(map, points, info, 'world-exact-seams');
  expect(n).toBe(38);
  const nearby = [-1e-6,1e-6].flatMap(d => [worldPoint(11+d,8.25),worldPoint(8.25,11+d)]);
  expect(await probe(map, nearby, info, 'world-near-seams')).toBe(4);
  await map.tap(11, 8.25);
  const keys = Object.keys((await map.state()).territory);
  await info.attach('paint-on-line', { body: JSON.stringify({painted, keys}), contentType: 'application/json' });
  expect.soft(keys).toEqual(['11,8']);
});

test('@coords 직사각형과 최소, 최대 전장 / 행과 열, 모든 칸 중심', async ({ map }, info) => {
  await map.battle();
  for (const [cols,rows] of [[37,23],[10,10],[200,200]]) {
    // Call the same size-setting action as the toolbar on the disposable
    // blank battle only. Do not set the model or replace the renderer.
    await map.frame.evaluate(([w,h]) => window.__resizeBattle(w,h), [cols,rows]);
    await map.ready();
    expect(await map.field()).toMatchObject({ cols,rows,zoom:1,panX:0,panY:0 });
    const samples = centers(cols,rows,localPoint).concat(seams(cols,rows,localPoint));
    const n = await probe(map, samples, info, `battle-${cols}x${rows}`);
    expect(n).toBe(cols*rows + 2*(cols + rows - 2));
  }
});

test('@coords 기존 지도 시설 17곳의 구역 키, 게임 좌표와 유형', async ({ map }) => {
  // Confirmed locations in geography.js. Exclude approximate camera points.
  // Gate keys are storage slots, not the physical center of the crossing.
  const expected = [
    ['9,9','supreme',804,804], ['2,16','home',242,242], ['16,16','home',1362,242],
    ['2,2','home',242,1362], ['16,2','home',1362,1362],
    ['17,14','outpost_faction',1399,435], ['19,17','outpost_faction',1561,201],
    ['18,15','season7_crystal',1519,399], ['13,13','market',1081,521], ['2,12','market',201,601],
    ['0,0','outpost_faction',40,1562], ['19,0','outpost_faction',1562,1562], ['0,19','outpost_faction',40,40],
    ['17,13','gate',1399,480], ['6,8','gate',522,882], ['8,13','gate',722,522], ['12,7','gate',1041,1001],
  ];
  const { cells } = await map.state();
  expect(Object.keys(cells).sort()).toEqual(expected.map(([key]) => key).sort());
  for (const [key,poi,coordX,coordY] of expected) {
    expect.soft(cells[key], key).toMatchObject({poi,coordX,coordY});
  }
});

test('@coords 전략맵의 정수 픽셀 경계선과 실제 화살표 배치', async ({ map, page }, info) => {
  await map.battle();
  await map.tool('route');
  for (let i = 0; i < 10 && (await map.field()).zoom > 1; i++) await map.control('zout');
  expect((await map.field()).zoom).toBe(1);
  // Choose an exact 352/704 px board for which every fifth boundary
  // lands on an integral pixel. Leave the actual editor and its CSS intact.
  const side = map.touch ? 352 : 704;
  const viewport = map.touch ? {width:410,height:960} : {width:2048,height:1080};
  await page.setViewportSize(viewport);
  const {box} = await map.layout();
  if (map.touch) viewport.width += 400 - box.width;
  else viewport.height += 800 - box.height;
  await page.setViewportSize(viewport);
  const g = await map.layout();
  expect(g.pitch * 80, JSON.stringify(g)).toBe(side);
  expect(Number.isInteger(g.box.x + g.x + 30 * side / 80), JSON.stringify(g)).toBe(true);
  const points = [];
  for (let n = 5; n < 80; n += 5) points.push(localPoint(n,40.5), localPoint(40.5,n));
  expect(await probe(map, points, info, 'battle-exact-seams')).toBe(30);
  const nearby = [-1e-6,1e-6].flatMap(d => [localPoint(30+d,40.5),localPoint(40.5,30+d)]);
  expect(await probe(map, nearby, info, 'battle-near-seams')).toBe(4);
  await map.tap(30,40.5);
  const {routes} = await map.field();
  await info.attach('route-on-line', { body: JSON.stringify({ viewport, g, routes }), contentType:'application/json' });
  expect(routes).toMatchObject([{x:30.5,y:40.5}]);
});
