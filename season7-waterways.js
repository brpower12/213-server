/* Draw atlas chamfers without changing the editable waterway edges. */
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
        corners.push({start, end, edges, bendNeighbors, spareNeighbors});
      }
    }
    return corners;
  }

  function season7GateCorner(cell) {
    if (cell?.poi !== 'gate' || !cell.diagonal) return null;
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
      const match = /^([hv]),(\d+),(\d+)$/.exec(cell.edge);
      if (!match || +match[2] >= GRID + (match[1] === 'v' ? 1 : 0) ||
          +match[3] >= GRID + (match[1] === 'h' ? 1 : 0)) continue;
      const corner = season7GateCorner(cell);
      if (corner) {
        diagonalGates?.add(corner);
        corner.edges.forEach(key => edges.add(key));
      } else {
        straightGates?.add(cell.edge);
        edges.add(cell.edge);
      }
    }
    return edges;
  }

  function season7ActiveWaterwayCorners(walls, gates, diagonalGates) {
    return SEASON7_WATERWAY_CORNERS.filter(corner => {
      if (diagonalGates.has(corner)) return true;
      const {edges, bendNeighbors, spareNeighbors} = corner;
      return edges.every(key => (walls[key] === 'mountain' || walls[key] === 'pass') && !gates.has(key)) &&
        // A new connection needs its original lattice intersection to remain visible.
        !bendNeighbors.some(key => gates.has(key)) && !spareNeighbors.some(key => walls[key]);
    });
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
        if (walls[key] === 'pass' && !diagonalGates.has(corner)) gaps.push([(index + .36) / 2, (index + .64) / 2]);
      });
      if (gaps.length) banks.push(...season7WaterwayBanks(corner.start, corner.end, gaps));
      else diagonals.push(corner);
    }
    for (const [key, type] of Object.entries(walls)) {
      if (type !== 'pass' || omit.has(key) || gates.has(key)) continue;
      const [axis, column, row] = key.split(',');
      const x = Number(column), y = Number(row);
      const dx = axis === 'h' ? 1 : 0, dy = 1 - dx;
      banks.push(...season7WaterwayBanks([x, y], [x + dx, y + dy], [[.36, .64]]));
    }
    return {omit, diagonals, banks, straightGates};
  }

  function season7WaterwayEdgeAt(sx, sy) {
    if ((S.wallStyle || 'line') !== 'line' || !Number.isFinite(sx) || !Number.isFinite(sy)) return null;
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
      const key = edges[position < .5 ? 0 : 1];
      const [axis, column, row] = key.split(',');
      return {key, o: axis, x: Number(column), y: Number(row), diagonal: {start: [...start], end: [...end]}};
    }
    return null;
  }

  function adapt(replace, seed) {
    const corners = referenceCorners(seed.waterwayPaths, seed.walls);
    replace(/function mergedWallRuns\(\)\{/, `const SEASON7_WATERWAY_CORNERS=${JSON.stringify(corners)};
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
    if(omitted?.has(key)||(S.walls[key]==="pass"&&!straightGates.has(key)))continue;
`);
    replace(/const runs=mergedWallRuns\(\);\n  if\(!runs\.length\)return;/, `const {omit,diagonals,banks,straightGates}=style==="line"?season7WaterwayShapes(S):{omit:null,diagonals:[],banks:[]};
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
    replace(/(function drawGateMountainConnectors\(target,T,scale\)\{\n)  const gates=Object\.values\(S\.cells\|\|\{\}\)\.filter\(c=>c\?\.poi==="gate"&&c\.edge\);/,
      `$1  if((S.wallStyle||"line")==="line")return;
  const gates=Object.values(S.cells||{}).filter(c=>c?.poi==="gate"&&c.edge&&!season7GateSegment(c));`);
    replace(/if\(S\.walls\[key\]==="pass"\)delete S\.walls\[key\];else S\.walls\[key\]="mountain";/,
      'if(S.walls[key]!=="pass")S.walls[key]="mountain";');
    replace(/(function (?:applyTerrain|eraseWall)\(sx,sy\)\{\n  const wall=)wallAt\(sx,sy\)/g,
      '$1season7WaterwayEdgeAt(sx,sy)||wallAt(sx,sy)');
    replace(/(if\(!wall\|\|!S\.walls\[wall\.key\]\)return false;\n)(  delete S\.walls\[wall\.key\];draw\(\);save\(\);return true;)/,
      '$1  if(season7WaterwayGates(S.cells).has(wall.key))return true;\n$2');
    replace(/if\(S\.curTerrain==="pass"\)delete S\.walls\[wall\.key\];\n  else if\(!Object\.values\(S\.cells\)\.some\(c=>c\.poi==="gate"&&c\.edge===wall\.key\)\)S\.walls\[wall\.key\]=S\.curTerrain;/,
      `if(!season7WaterwayGates(S.cells).has(wall.key)){
    if(S.curTerrain!=="pass"||S.walls[wall.key]==="mountain")S.walls[wall.key]=S.curTerrain;
  }`);
  }

  window.Season7Waterways = Object.freeze({adapt});
})();
