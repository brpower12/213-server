/* Translate confirmed Season 7 landmarks into editable legacy map cells. */
(() => {
  'use strict';

  const facilities = {
    'ark-core': {poi: 'supreme', size: 2, level: 7},
    'camp-hq': {poi: 'home', size: 2, level: 7},
    'trade-post': {poi: 'market', size: 1, level: 1},
    'camp-outpost': {poi: 'outpost_faction', size: 1, level: 1},
    'crystal-extractor': {poi: 'season7_crystal', size: 1, level: 1},
  };
  const sizeByPoi = new Map(Object.values(facilities).map(({poi, size}) => [poi, size]));
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const keyAt = (x, y) => x + ',' + y;

  function footprint(x, y, size) {
    const keys = [];
    for (let row = y; row < y + size; row++) {
      for (let column = x; column < x + size; column++) keys.push(keyAt(column, row));
    }
    return keys;
  }

  function nearby(x, y) {
    const points = [];
    for (let row = y - 1; row <= y + 1; row++) {
      for (let column = x - 1; column <= x + 1; column++) points.push([column, row]);
    }
    return points;
  }

  function placeFacility(entry, grid, cells, covered) {
    const {x, y, size, cell} = entry;
    const max = grid - size;
    const anchorX = clamp(Math.round(x - size / 2), 0, max);
    const anchorY = clamp(Math.round(y - size / 2), 0, max);
    const distance = ([column, row]) => Math.hypot(x - column - size / 2, y - row - size / 2);
    const candidates = nearby(anchorX, anchorY)
      .filter(([column, row]) => column >= 0 && column <= max && row >= 0 && row <= max)
      .sort((a, b) => distance(a) - distance(b));
    for (const [column, row] of candidates) {
      const keys = footprint(column, row, size);
      if (keys.some(key => covered.has(key))) continue;
      cells[keyAt(column, row)] = cell;
      keys.forEach(key => covered.add(key));
      return;
    }
  }

  function placeGate(entry, grid, cells, covered, usedEdges) {
    const {x, y, cell} = entry;
    const candidates = [];
    for (const [column, row] of nearby(Math.floor(x), Math.floor(y))) {
      if (column < 0 || row < 0 || column > grid || row > grid) continue;
      if (column < grid) candidates.push({
        orientation: 'h', column, row,
        distance: Math.hypot(x - clamp(x, column, column + 1), y - row),
        midpoint: Math.hypot(x - column - .5, y - row),
        neighbors: [[column, row - 1], [column, row]],
      });
      if (row < grid) candidates.push({
        orientation: 'v', column, row,
        distance: Math.hypot(x - column, y - clamp(y, row, row + 1)),
        midpoint: Math.hypot(x - column, y - row - .5),
        neighbors: [[column - 1, row], [column, row]],
      });
    }
    candidates.sort((a, b) => a.distance - b.distance || a.midpoint - b.midpoint);
    for (const {orientation, column, row, neighbors} of candidates) {
      const edge = orientation + ',' + keyAt(column, row);
      if (usedEdges.has(edge)) continue;
      const anchor = neighbors.find(([column, row]) =>
        column >= 0 && column < grid && row >= 0 && row < grid && !covered.has(keyAt(column, row)));
      if (!anchor) continue;
      const key = keyAt(...anchor);
      cells[key] = {...cell, edge, orientation};
      covered.add(key);
      usedEdges.add(edge);
      return;
    }
  }

  function seedCells({extent, grid, landmarks, facilityCatalog} = {}) {
    const cells = {};
    const min = extent?.min;
    const max = extent?.max;
    if (!Number.isSafeInteger(grid) || grid < 2 || !Number.isFinite(min) || !Number.isFinite(max) || max <= min ||
        !Array.isArray(landmarks) || !Array.isArray(facilityCatalog)) return cells;
    const catalog = new Map(facilityCatalog.filter(Boolean).map(facility => [facility.id, facility]));
    const width = max - min + 1;
    const toGrid = value => (value - min + .5) / width * grid;
    const inside = value => Number.isFinite(value) && value >= min && value <= max;
    const seen = new Set();
    const entries = [];
    for (const landmark of landmarks) {
      if (!landmark || landmark.approximate || landmark.source === '게임 화면의 카메라 좌표') continue;
      const {facilityId, x, y, level} = landmark;
      if (!inside(x) || !inside(y)) continue;
      const dedupe = facilityId + ':' + keyAt(x, y);
      if (seen.has(dedupe)) continue;
      const facility = catalog.get(facilityId);
      const gate = facility?.kind === 'gate' && typeof facility.name === 'string' && facility.name;
      const type = gate ? {poi: 'gate', size: 1, level: 0} :
        Object.hasOwn(facilities, facilityId) ? facilities[facilityId] : null;
      if (!type) continue;
      seen.add(dedupe);
      entries.push({
        x: toGrid(x), y: grid - toGrid(y), size: type.size,
        cell: {
          poi: type.poi, ally: null, sub: gate ? facility.name : null, size: 1,
          lvl: Number.isSafeInteger(level) && level >= 0 ? level : type.level,
          coordX: x, coordY: y,
        },
      });
    }

    const covered = new Set();
    const usedEdges = new Set();
    entries.sort((a, b) => b.size - a.size);
    for (const entry of entries) {
      if (entry.cell.poi !== 'gate') placeFacility(entry, grid, cells, covered);
    }
    for (const entry of entries) {
      if (entry.cell.poi === 'gate') placeGate(entry, grid, cells, covered, usedEdges);
    }
    return cells;
  }

  function mergePreviousCells(seed, previous) {
    const cells = {...previous};
    for (const [key, cell] of Object.entries(seed)) {
      if (Object.hasOwn(previous, key)) continue;
      const [x, y] = key.split(',').map(Number);
      const covered = footprint(x, y, sizeByPoi.get(cell.poi) ?? 1);
      if (covered.some(tile => previous[tile]?.battleId)) continue;
      cells[key] = cell;
    }
    return cells;
  }

  window.Season7World = Object.freeze({seedCells, mergePreviousCells});
})();
