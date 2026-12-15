/* Keep atlas chamfers compatible with older drafts. New diagonals occupy one tile. */
(() => {
  'use strict';

  function referenceCorners(paths, walls) {
    const corners = [];
    for (const path of paths) {
      for (let index = 1; index < path.length; index++) {
        const start = path[index - 1], end = path[index];
        const [x0, y0] = start, [x1, y1] = end;
        if (Math.abs(x1 - x0) !== 1 || Math.abs(y1 - y0) !== 1) continue;

        // The legacy trace takes the horizontal step before the vertical step.
        const edges = [`h,${Math.min(x0, x1)},${y0}`, `v,${x1},${Math.min(y0, y1)}`];
        if (!edges.every(key => walls[key] === 'mountain')) continue;
        const bendNeighbors = [`h,${x1 - 1},${y0}`, `h,${x1},${y0}`, `v,${x1},${y0 - 1}`, `v,${x1},${y0}`]
          .filter(key => !edges.includes(key));
        const spareNeighbors = bendNeighbors.filter(key => walls[key] !== 'mountain');
        const tile = [Math.min(x0, x1), Math.min(y0, y1)].join(',');
        corners.push({start, end, edges, bendNeighbors, spareNeighbors, tile});
      }
    }
    return corners;
  }

  function season7WaterKey(key) {
    const match = /^([hvrf]),(\d+),(\d+)$/.exec(key);
    if (!match) return null;
    const o = match[1], x = +match[2], y = +match[3];
    if (x >= GRID + (o === 'v' ? 1 : 0) || y >= GRID + (o === 'h' ? 1 : 0)) return null;
    return {key, o, x, y};
  }

  function season7ManualCorner(key) {
    if (!/^[rf],/.test(key)) return null;
    const wall = season7WaterKey(key);
    if (!wall) return null;
    const {x, y, o} = wall, rise = o === 'r' ? 1 : 0;
    return {start: [x, y + rise], end: [x + 1, y + 1 - rise], edges: [key]};
  }

  // Eight old atlas edges also describe the bends of the central ring. Mark a
  // newly drawn straight side there explicitly so two clicks never turn into a bevel.
  function season7NewWater(key) {
    return SEASON7_WATERWAY_CORNERS.some(corner => corner.edges.includes(key)) ? 'straight' : 'mountain';
  }

  function season7KeepStraightEdges(tile) {
    const corner = SEASON7_WATERWAY_CORNERS.find(item => item.tile === tile);
    if (!corner) return;
    for (const key of corner.edges) {
      if (S.walls[key]) S.walls[key] = season7WaterType('straight', season7IsPass(S.walls[key]));
    }
  }

  function season7IsPass(type) {
    return type === 'pass' || type === 'straight-pass';
  }

  function season7WaterType(type, pass) {
    if (type === 'straight' || type === 'straight-pass') return pass ? 'straight-pass' : 'straight';
    return pass ? 'pass' : 'mountain';
  }

  function season7GateCorner(cell) {
    if (cell?.poi !== 'gate') return null;
    const custom = season7ManualCorner(cell.edge);
    if (custom || !cell.diagonal) return custom;
    const {start, end} = cell.diagonal;
    if (!Array.isArray(start) || start.length !== 2 || !Array.isArray(end) || end.length !== 2) return null;
    return SEASON7_WATERWAY_CORNERS.find(corner => corner.edges.includes(cell.edge) &&
      start[0] === corner.start[0] && start[1] === corner.start[1] &&
      end[0] === corner.end[0] && end[1] === corner.end[1]) || null;
  }

  function season7GateSegment(cell) {
    const corner = season7GateCorner(cell);
    return corner && {start: corner.start, end: corner.end};
  }

  function season7WaterwayGates(cells, diagonalGates, straightGates) {
    const edges = new Set();
    for (const cell of Object.values(cells)) {
      if (cell?.poi !== 'gate' || typeof cell.edge !== 'string') continue;
      if (!season7WaterKey(cell.edge)) continue;
      const corner = season7GateCorner(cell);
      if (corner) {
        diagonalGates?.add(corner.edges[0]);
        corner.edges.forEach(key => edges.add(key));
      } else {
        straightGates?.add(cell.edge);
        edges.add(cell.edge);
      }
    }
    return edges;
  }

  function season7ActiveWaterwayCorners(walls, gates, diagonalGates) {
    const active = SEASON7_WATERWAY_CORNERS.filter(corner => {
      if (diagonalGates.has(corner.edges[0])) return true;
      const {edges, bendNeighbors, spareNeighbors, tile} = corner;
      if (walls['r,' + tile] || walls['f,' + tile] || gates.has('r,' + tile) || gates.has('f,' + tile)) return false;
      return edges.every(key => (walls[key] === 'mountain' || walls[key] === 'pass') && !gates.has(key)) &&
        // A new connection needs its original lattice intersection to remain visible.
        !bendNeighbors.some(key => gates.has(key)) && !spareNeighbors.some(key => walls[key]);
    });
    for (const key of new Set([...Object.keys(walls), ...diagonalGates])) {
      const corner = season7ManualCorner(key);
      if (corner) active.push(corner);
    }
    return active;
  }

  function season7WaterwayBanks(start, end, dryRanges) {
    const [x, y] = start, dx = end[0] - x, dy = end[1] - y;
    const segment = (from, to) => [x + from * dx, y + from * dy, x + to * dx, y + to * dy];
    let last = 0;
    const banks = [];
    for (const [dryStart, dryEnd] of dryRanges) {
      banks.push(segment(last, dryStart));
      last = dryEnd;
    }
    banks.push(segment(last, 1));
    return banks;
  }

  function season7WaterwayShapes(state) {
    const {walls = {}, cells = {}} = state;
    const diagonalGates = new Set(), straightGates = new Set();
    const gates = season7WaterwayGates(cells, diagonalGates, straightGates);
    const omit = new Set(), diagonals = [], banks = [];
    for (const corner of season7ActiveWaterwayCorners(walls, gates, diagonalGates)) {
      corner.edges.forEach(key => omit.add(key));
      const gaps = [];
      corner.edges.forEach((key, index) => {
        if (walls[key] === 'pass' && !diagonalGates.has(corner.edges[0])) {
          gaps.push([(index + .36) / corner.edges.length, (index + .64) / corner.edges.length]);
        }
      });
      if (gaps.length) banks.push(...season7WaterwayBanks(corner.start, corner.end, gaps));
      else diagonals.push(corner);
    }
    for (const [key, type] of Object.entries(walls)) {
      if (!season7IsPass(type) || omit.has(key) || gates.has(key)) continue;
      const [axis, column, row] = key.split(',');
      const x = Number(column), y = Number(row);
      const dx = axis === 'h' ? 1 : 0, dy = 1 - dx;
      banks.push(...season7WaterwayBanks([x, y], [x + dx, y + dy], [[.36, .64]]));
    }
    return {omit, diagonals, banks, straightGates};
  }

  function season7WaterwayEdgeAt(sx, sy) {
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) return null;
    const [wx, wy] = toWorld(sx, sy);
    const limit = Math.min(.22, Math.max(.12, 4 / (CELL * S.view.scale)));
    const diagonalGates = new Set();
    const gates = season7WaterwayGates(S.cells, diagonalGates);
    for (const {start, end, edges} of season7ActiveWaterwayCorners(S.walls, gates, diagonalGates)) {
      const x = wx / CELL - start[0], y = wy / CELL - start[1];
      const dx = end[0] - start[0], dy = end[1] - start[1];
      const position = (x * dx + y * dy) / 2;
      // Keep lattice hit-testing near a junction. Each diagonal half represents one saved edge.
      if (position <= .12 || position >= .88 || Math.abs(x * dy - y * dx) / Math.SQRT2 > limit) continue;
      const key = edges[Math.floor(position * edges.length)];
      return {...season7WaterKey(key), diagonal: {start: [...start], end: [...end]}, edges};
    }
    return null;
  }

  function adapt(replace, seed) {
    const corners = referenceCorners(seed.waterwayPaths, seed.walls);
    replace(/function mergedWallRuns\(\)\{/, `const SEASON7_WATERWAY_CORNERS=${JSON.stringify(corners)};
${season7WaterKey.toString()}
${season7ManualCorner.toString()}
${season7NewWater.toString()}
${season7KeepStraightEdges.toString()}
${season7IsPass.toString()}
${season7WaterType.toString()}
${season7GateCorner.toString()}
${season7GateSegment.toString()}
${season7WaterwayGates.toString()}
${season7ActiveWaterwayCorners.toString()}
${season7WaterwayBanks.toString()}
${season7WaterwayShapes.toString()}
${season7WaterwayEdgeAt.toString()}
function mergedWallRuns(omitted,straightGates=new Set()){`);
    replace(/for\(const key of Object\.keys\(S\.walls\|\|\{\}\)\)\{\n(?=\s*const\[o,xs,ys\]=key\.split)/,
      `for(const key of new Set([...Object.keys(S.walls||{}),...straightGates])){
    if(omitted?.has(key)||(season7IsPass(S.walls[key])&&!straightGates.has(key)))continue;
`);
    replace(/const runs=mergedWallRuns\(\);\n  if\(!runs\.length\)return;/, `const {omit,diagonals,banks,straightGates}=season7WaterwayShapes(S);
  const runs=mergedWallRuns(omit,straightGates);
  if(!runs.length&&!diagonals.length&&!banks.length)return;`);
    replace(/(const trace=\(\)=>\{\n\s*target\.beginPath\(\);)(?=\n\s*for\(const r of runs\))/, `$1
    for(const {start,end} of diagonals){
      const a=T(start[0]*CELL,start[1]*CELL),b=T(end[0]*CELL,end[1]*CELL);
      target.moveTo(a[0],a[1]);target.lineTo(b[0],b[1]);
    }`);
    replace(/function drawWalls\(target,T,scale\)\{[\s\S]*?\n\}/, render => render
      .replaceAll('trace();target.stroke();', 'strokeWaterwayPaths();')
      .replace('  target.save();', `  const strokeWaterwayPaths=()=>{
    trace();target.stroke();
    if(!banks.length)return;
    target.save();target.lineCap="butt";target.beginPath();
    for(const [x0,y0,x1,y1] of banks){
      const a=T(x0*CELL,y0*CELL),b=T(x1*CELL,y1*CELL);
      target.moveTo(a[0],a[1]);target.lineTo(b[0],b[1]);
    }
    target.stroke();target.restore();
  };
  target.save();`));
    // All styles now include straight and diagonal gate crossings in the main stroke.
    replace(/function drawGateMountainConnectors\(target,T,scale\)\{[\s\S]*?\n\}/,
      'function drawGateMountainConnectors(){}');
    replace(/  for\(const key of Object\.keys\(S\.walls\)\)\{\n[\s\S]*?(?=    if\(S\.walls\[key\]==="pass"\))/,
      '  for(const key of Object.keys(S.walls)){\n    if(!season7WaterKey(key)){delete S.walls[key];continue;}\n');
    replace(/if\(S\.walls\[key\]==="pass"\)delete S\.walls\[key\];else S\.walls\[key\]="mountain";/,
      'S.walls[key]=season7WaterType(S.walls[key],season7IsPass(S.walls[key]));');
    replace(/(function (?:applyTerrain|eraseWall)\(sx,sy\)\{\n  const wall=)wallAt\(sx,sy\)/g,
      '$1season7WaterwayEdgeAt(sx,sy)||wallAt(sx,sy)');
    replace(/(if\(!wall\|\|!S\.walls\[wall\.key\]\)return false;\n)(  delete S\.walls\[wall\.key\];draw\(\);save\(\);return true;)/,
      `$1  const edges=wall.edges||[wall.key],gates=season7WaterwayGates(S.cells);
  if(edges.some(key=>gates.has(key)))return true;
  if(season7IsPass(S.walls[wall.key]))S.walls[wall.key]=season7WaterType(S.walls[wall.key],false);
  else if(!edges.some(key=>season7IsPass(S.walls[key])))for(const key of edges)delete S.walls[key];
  draw();save();return true;`);
    replace(/if\(S\.curTerrain==="pass"\)delete S\.walls\[wall\.key\];\n  else if\(!Object\.values\(S\.cells\)\.some\(c=>c\.poi==="gate"&&c\.edge===wall\.key\)\)S\.walls\[wall\.key\]=S\.curTerrain;/,
      `if(!season7WaterwayGates(S.cells).has(wall.key)){
    const type=S.walls[wall.key];
    if(!type&&S.curTerrain!=="pass")S.walls[wall.key]=season7NewWater(wall.key);
    if(type&&S.curTerrain==="pass")S.walls[wall.key]=season7WaterType(type,true);
  }`);
  }

  window.Season7Waterways = Object.freeze({adapt});
})();
