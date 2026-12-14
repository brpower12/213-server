import { center, compoundAreas, extent, facilityCatalog, factions, landmarks, outerDivisions, provinceBands, territoryCount } from './geography.js?v=20261214-1';

const $ = (id) => document.getElementById(id);
const canvas = $('map');
const ctx = canvas.getContext('2d');
const coordX = $('coord-x');
const coordY = $('coord-y');
const status = $('map-status');
const viewButtons = { top: $('top-view'), game: $('game-view') };
const toolButtons = { pan: $('pan-tool'), zone: $('paint-tool') };
const markerForm = $('marker-form');
const factionField = $('zone-faction-field');
const factionSelect = $('zone-faction');
const params = new URLSearchParams(location.search);
const embedded = params.get('embedded') === '1';
const requestedAlliance = params.get('alliance')?.toUpperCase();
const alliance = requestedAlliance === 'AST' ? 'AST' : 'NXT';
document.documentElement.classList.toggle('embedded', embedded);
if (embedded || requestedAlliance === 'AST' || requestedAlliance === 'NXT') {
  $('server-scope').textContent = `213 서버 / ${alliance}`;
}
let operator = '';
try {
  if (embedded && parent !== window) operator = parent.getEditor?.() || '';
} catch {
  // A standalone preview can also be embedded on a separate origin.
}
const storageKey = `${alliance.toLowerCase()}-213-season7-plan-v1` + (operator ? ':' + encodeURIComponent(operator) : '');
const markerTypes = {
  target: { label: '목표', color: '#ffd687' },
  rally: { label: '집결', color: '#76e1bf' },
  guard: { label: '방어', color: '#9bbaff' },
  note: { label: '메모', color: '#e6aff4' },
};
const facilityColors = { core: '#ffda82', gate: '#b9e2e7', facility: '#e0eab6', resource: '#ffb3a2' };
const facilityFills = { core: '#60482a', gate: '#31585d', facility: '#394c30', resource: '#743d37' };
const facilityKinds = { core: '코어', gate: '관문', facility: '진영/전투 시설', resource: '자원 시설' };
const sectorColors = { outer: '#1d372425', middle: '#82914d26', inner: '#a3a36322' };
const mapSpan = extent.max - extent.min + 1;
const terrain = createTerrain();
const factionPatterns = new Map();
const planLimit = 500;
const minZoom = 0.7;
const maxZoom = 180;
let plan = [];
let editing = null;
let marking = false;
let showNames = true;
let showFactionColors = true;
let visibleLandmarks = landmarks;
let editorOverview = null;
let selection = null;
let chosenLandmark = null;
let view = 'top';
let tool = 'pan';
let camera = { ...center };
let zoom = 1;
let width = 0;
let height = 0;
let pixelRatio = 1;
let frame = null;
let drawing = null;
let gesture = null;
const pointers = new Map();

function notify(message) {
  status.textContent = message;
}

function inMap(point) {
  return point && Number.isInteger(point.x) && Number.isInteger(point.y) &&
    point.x >= extent.min && point.x <= extent.max && point.y >= extent.min && point.y <= extent.max;
}

function clampPoint(point) {
  return {
    x: Math.min(extent.max, Math.max(extent.min, point.x)),
    y: Math.min(extent.max, Math.max(extent.min, point.y)),
  };
}

function toTile(point) {
  return { x: Math.round(point.x), y: Math.round(point.y) };
}

function formatPoint({ x, y }) {
  return `X ${x} / Y ${y}`;
}

function facilityName(item, includeLevel = true) {
  const level = includeLevel && item.level ? `Lv.${item.level} ` : '';
  const location = item.approximate ? ' 부근' : item.location ? `, ${item.location}` : '';
  return level + item.name + location;
}

function project({ x, y }) {
  return view === 'top' ? { x, y: -y } : { x: (x - y) * .76, y: -(x + y) * .43 };
}

function unproject({ x, y }) {
  if (view === 'top') return { x, y: -y };
  const difference = x / .76;
  const sum = -y / .43;
  return { x: (sum + difference) / 2, y: (sum - difference) / 2 };
}

function scale() {
  const projectedWidth = view === 'top' ? mapSpan : mapSpan * 1.52;
  const projectedHeight = view === 'top' ? mapSpan : mapSpan * .86;
  const padding = width < 500 ? 26 : 42;
  return Math.max(.005, Math.min((width - padding) / projectedWidth, (height - padding) / projectedHeight)) * zoom;
}

function toScreen(world) {
  const projected = project(world);
  const origin = project(camera);
  const ratio = scale();
  return { x: width / 2 + (projected.x - origin.x) * ratio, y: height / 2 + (projected.y - origin.y) * ratio };
}

function toWorld({ x, y }) {
  const origin = project(camera);
  const ratio = scale();
  return unproject({ x: origin.x + (x - width / 2) / ratio, y: origin.y + (y - height / 2) / ratio });
}

function setZoom(value, anchor = { x: width / 2, y: height / 2 }, world = toWorld(anchor)) {
  zoom = Math.max(minZoom, Math.min(maxZoom, value));
  const target = toWorld(anchor);
  camera = clampPoint({ x: camera.x + world.x - target.x, y: camera.y + world.y - target.y });
  drawSoon();
}

function pan(dx, dy) {
  camera = clampPoint(toWorld({ x: width / 2 - dx, y: height / 2 - dy }));
  drawSoon();
}

function fit() {
  const midpoint = (extent.min + extent.max) / 2;
  camera = { x: midpoint, y: midpoint };
  zoom = 1;
  drawSoon();
}

function drawSoon() {
  if (frame === null) frame = requestAnimationFrame(render);
}

function tracePath(points, closed = true) {
  ctx.beginPath();
  for (const [index, point] of points.entries()) {
    const position = toScreen(point);
    if (index === 0) ctx.moveTo(position.x, position.y);
    else ctx.lineTo(position.x, position.y);
  }
  if (closed) ctx.closePath();
}

function line(start, end) {
  const a = toScreen(start);
  const b = toScreen(end);
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
}

function corners(a, b) {
  return [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
}

function createTerrain() {
  const texture = document.createElement('canvas');
  const size = 256;
  texture.width = texture.height = size;
  const brush = texture.getContext('2d');
  const pixels = brush.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hill = Math.cos((x + y * .63) * .044) * 6 + Math.sin((y - x * .48) * .068) * 4;
      const fleck = Math.cos(x * .37 + Math.sin(y * .22)) * Math.sin(y * .29 - x * .13) * 2;
      const value = hill + fleck;
      const offset = (y * size + x) * 4;
      pixels.data[offset] = 92 + value;
      pixels.data[offset + 1] = 120 + value;
      pixels.data[offset + 2] = 71 + value * .55;
      pixels.data[offset + 3] = 255;
    }
  }
  brush.putImageData(pixels, 0, 0);
  return texture;
}

function paintTerrain(min, max) {
  const northWest = toScreen({ x: min, y: max });
  const northEast = toScreen({ x: max, y: max });
  const southWest = toScreen({ x: min, y: min });
  const size = terrain.width;
  ctx.save();
  ctx.transform(
    (northEast.x - northWest.x) / size, (northEast.y - northWest.y) / size,
    (southWest.x - northWest.x) / size, (southWest.y - northWest.y) / size,
    northWest.x, northWest.y,
  );
  ctx.drawImage(terrain, 0, 0);
  ctx.restore();
}

function strokeWaterway(points, closed) {
  const channel = Math.max(2.2, Math.min(24, 13 * scale()));
  tracePath(points, closed);
  ctx.lineJoin = 'bevel';
  ctx.strokeStyle = '#364b3c';
  ctx.lineWidth = channel + 4;
  ctx.stroke();
  ctx.strokeStyle = '#a0a28c';
  ctx.lineWidth = channel + Math.min(3, channel * .45);
  ctx.stroke();
  ctx.strokeStyle = '#377980';
  ctx.lineWidth = channel;
  ctx.stroke();
  ctx.strokeStyle = '#79ada8a8';
  ctx.lineWidth = Math.max(.6, channel * .17);
  if (channel >= 7) ctx.setLineDash([channel * .7, channel * .65]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function territoryCellStart(cell) {
  return extent.min + Math.ceil(cell * mapSpan / territoryCount);
}

function territoryEdge(cell) {
  const whole = Math.floor(cell);
  const start = territoryCellStart(whole);
  return start - .5 + (cell - whole) * (territoryCellStart(whole + 1) - start);
}

function renderDivisions(minEdge, maxEdge) {
  if (zoom <= 1) return null;
  // In game view, the perpendicular spacing between diagonal lines is smaller.
  const tileSpacing = scale() * (view === 'top' ? 1 : .75);
  if (Math.floor(mapSpan / territoryCount) * tileSpacing < 32) return null;

  const screenCorners = corners({ x: 0, y: 0 }, { x: width, y: height }).map(toWorld);
  const visible = (axis) => [
    Math.max(minEdge, Math.min(...screenCorners.map((point) => point[axis]))),
    Math.min(maxEdge, Math.max(...screenCorners.map((point) => point[axis]))),
  ];
  const [west, east] = visible('x');
  const [south, north] = visible('y');
  const step = [1, 5, 10, 20].find((value) => value * tileSpacing >= 14);
  if (step) {
    ctx.beginPath();
    for (let x = minEdge + Math.ceil((west - minEdge) / step) * step; x <= east; x += step) {
      line({ x, y: minEdge }, { x, y: maxEdge });
    }
    for (let y = minEdge + Math.ceil((south - minEdge) / step) * step; y <= north; y += step) {
      line({ x: minEdge, y }, { x: maxEdge, y });
    }
    ctx.strokeStyle = '#d1ddaa30';
    ctx.lineWidth = .75;
    ctx.stroke();
  }

  ctx.beginPath();
  for (let index = 1; index < territoryCount; index++) {
    const axis = territoryEdge(index);
    if (axis >= west && axis <= east) line({ x: axis, y: minEdge }, { x: axis, y: maxEdge });
    if (axis >= south && axis <= north) line({ x: minEdge, y: axis }, { x: maxEdge, y: axis });
  }
  ctx.strokeStyle = '#bac8ae95';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  if (!step || view !== 'top') return null;
  const tick = [1, 5, 10, 20, 40, 80, 160].find((value) => value * tileSpacing >= 72);
  return { west, east, south, north, tick };
}

function renderGrid() {
  const { min, max } = extent;
  const minEdge = min - .5;
  const maxEdge = max + .5;
  const bounds = corners({ x: minEdge, y: minEdge }, { x: maxEdge, y: maxEdge });

  paintTerrain(minEdge, maxEdge);
  for (const sector of provinceBands) {
    tracePath(sector.points);
    ctx.fillStyle = sectorColors[sector.type];
    ctx.fill();
  }

  ctx.save();
  tracePath(bounds);
  ctx.clip();
  const labels = renderDivisions(minEdge, maxEdge);

  for (const area of compoundAreas) {
    tracePath(area);
    ctx.fillStyle = '#5c6941';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#bac79b';
    ctx.stroke();
  }

  for (const sector of provinceBands) strokeWaterway(sector.points, true);
  for (const points of outerDivisions) strokeWaterway(points, false);
  ctx.restore();

  tracePath(bounds);
  ctx.strokeStyle = '#bdc6a7';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  if (!labels) return;
  const { west, east, south, north, tick } = labels;
  const bottom = toScreen({ x: min, y: min }).y;
  const left = toScreen({ x: min, y: min }).x;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#bccaae';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let x = Math.ceil(west / tick) * tick; x <= east; x += tick) {
    const position = toScreen({ x, y: min });
    if (position.x > 32 && position.x < width - 15) ctx.fillText(String(x), position.x, Math.min(height - 15, bottom + 4));
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let y = Math.ceil(south / tick) * tick; y <= north; y += tick) {
    const position = toScreen({ x: min, y });
    if (position.y > 12 && position.y < height - 25) ctx.fillText(String(y), Math.max(5, left - 29), position.y);
  }
}

function drawZone(item, active) {
  const faction = showFactionColors ? factions[item.faction] : null;
  const color = markerTypes[item.kind].color;
  const edges = corners(
    { x: Math.min(item.x, item.endX) - .5, y: Math.min(item.y, item.endY) - .5 },
    { x: Math.max(item.x, item.endX) + .5, y: Math.max(item.y, item.endY) + .5 },
  );
  ctx.save();
  tracePath(edges);
  if (faction) {
    ctx.fillStyle = factionPattern(item.faction);
    ctx.globalAlpha = .82;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#725638';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = faction.edge;
    ctx.lineWidth = active ? 2.2 : 1.3;
    ctx.stroke();
  } else {
    ctx.fillStyle = color + (active ? '45' : '27');
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 2 : 1.25;
    if (active) ctx.setLineDash([5, 4]);
    ctx.stroke();
  }
  ctx.restore();
}

function factionPattern(key) {
  if (!factionPatterns.has(key)) {
    const texture = document.createElement('canvas');
    const size = 16;
    texture.width = texture.height = size;
    const brush = texture.getContext('2d');
    const faction = factions[key];
    brush.fillStyle = faction.fill;
    brush.fillRect(0, 0, size, size);
    brush.beginPath();
    for (const offset of [-size, 0, size]) {
      brush.moveTo(offset, 0);
      brush.lineTo(offset + size, size);
    }
    brush.strokeStyle = faction.stripe;
    brush.lineWidth = 5.5;
    brush.stroke();
    factionPatterns.set(key, ctx.createPattern(texture, 'repeat'));
  }
  return factionPatterns.get(key);
}

function snapFactionZone(item) {
  const cellAt = (value) => Math.floor((value - extent.min) * territoryCount / mapSpan);
  return {
    ...item,
    x: territoryCellStart(cellAt(Math.min(item.x, item.endX))),
    y: territoryCellStart(cellAt(Math.min(item.y, item.endY))),
    endX: territoryCellStart(cellAt(Math.max(item.x, item.endX)) + 1) - 1,
    endY: territoryCellStart(cellAt(Math.max(item.y, item.endY)) + 1) - 1,
  };
}

function editorPoint(x, y) {
  return { x: territoryEdge(x), y: territoryEdge(territoryCount - y) };
}

function drawEditorOverview() {
  if (!editorOverview) return;
  const { territory, borders, arrows } = editorOverview;
  if (showFactionColors) {
    for (const cell of territory) {
      const key = Object.keys(factions).find((id) => factions[id].fill === cell.color);
      tracePath(corners(editorPoint(cell.x, cell.y), editorPoint(cell.x + 1, cell.y + 1)));
      ctx.fillStyle = key ? factionPattern(key) : cell.color;
      ctx.globalAlpha = .75;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = key ? factions[key].edge : cell.color;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  for (const edge of borders) {
    const end = edge.orientation === 'h' ? editorPoint(edge.x + 1, edge.y) : editorPoint(edge.x, edge.y + 1);
    tracePath([editorPoint(edge.x, edge.y), end], false);
    ctx.strokeStyle = edge.kind === 'mountain' ? '#c1b18a' : '#a9d2c3';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  for (const arrow of arrows) {
    const a = toScreen(editorPoint(arrow.x1, arrow.y1));
    const b = toScreen(editorPoint(arrow.x2, arrow.y2));
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    for (const side of [-1, 1]) {
      const wing = angle + side * Math.PI / 6;
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - 8 * Math.cos(wing), b.y - 8 * Math.sin(wing));
    }
    ctx.strokeStyle = arrow.color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

function acceptEditorOverview(event) {
  if (event.source !== parent || event.origin !== location.origin || event.data?.type !== 'season7-editor:overview') return;
  if ((event.data.alliance ?? 'NXT') !== alliance) return;
  const { detail } = event.data;
  if (!detail || detail.grid !== territoryCount) return;
  const inGrid = (value, max = territoryCount) => Number.isFinite(value) && value >= 0 && value <= max;
  const isColor = (color) => typeof color === 'string' && /^#[a-f0-9]{6}$/i.test(color);
  const entries = (list, max) => Array.isArray(list) ? list.slice(0, max) : [];
  editorOverview = {
    territory: entries(detail.territory, 400).filter((cell) => cell &&
      inGrid(cell.x, territoryCount - 1) && inGrid(cell.y, territoryCount - 1) && isColor(cell.color)),
    borders: entries(detail.borders, 840).filter((edge) => edge &&
      ((edge.orientation === 'h' && inGrid(edge.x, territoryCount - 1) && inGrid(edge.y)) ||
        (edge.orientation === 'v' && inGrid(edge.x) && inGrid(edge.y, territoryCount - 1))) &&
      ['mountain', 'pass', 'walk'].includes(edge.kind)),
    arrows: entries(detail.arrows, 400).filter((arrow) => arrow &&
      [arrow.x1, arrow.y1, arrow.x2, arrow.y2].every((value) => inGrid(value)) && isColor(arrow.color)),
  };
  drawSoon();
}

function zoneCenter(item) {
  return item.shape === 'zone' ? { x: (item.x + item.endX) / 2, y: (item.y + item.endY) / 2 } : item;
}

function drawPin(point, color, kind, ring, approximate = false) {
  const { x, y } = point;
  ctx.save();
  ctx.translate(x, y);
  if (ring) {
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.strokeStyle = '#f9ecce';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.beginPath();
  if (kind === 'core' || kind === 'gate') {
    const radius = kind === 'core' ? 7 : 5.5;
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius, 0);
    ctx.closePath();
  } else if (kind === 'zone') {
    ctx.rect(-4.5, -4.5, 9, 9);
  } else {
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  }
  ctx.fillStyle = approximate ? '#173136' : color;
  ctx.strokeStyle = approximate ? color : '#122029';
  ctx.lineWidth = approximate ? 1.75 : 1.1;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function facilityRadius({ kind, active }) {
  const size = kind === 'core' || active ? 11 : width < 500 ? 6.5 : 8;
  return size * Math.min(1.65, 1 + (Math.max(1, zoom) - 1) * .13);
}

function drawFacilitySymbol(kind, facilityId, color) {
  if (kind === 'gate') {
    ctx.fillStyle = '#243331';
    ctx.fillRect(-4, -1, 8, 4);
    ctx.fillStyle = '#b6c0a6';
    ctx.fillRect(-4, -2, 8, 1);
    ctx.fillStyle = '#e4d8b3';
    ctx.fillRect(-5, -2.7, 2, 5.4);
    ctx.fillRect(3, -2.7, 2, 5.4);
    return;
  }
  if (facilityId === 'camp-outpost' || facilityId === 'camp-hq') {
    ctx.fillStyle = '#ded6b6';
    ctx.fillRect(-3.3, -2.1, 6.6, 5.8);
    ctx.fillStyle = '#7fa483';
    ctx.fillRect(-4.4, -3.1, 8.8, 2);
    ctx.fillStyle = '#455746';
    ctx.fillRect(-1, 1, 2, 2.7);
    return;
  }
  if (facilityId === 'crystal-extractor') {
    ctx.beginPath();
    ctx.moveTo(-4, 3);
    ctx.lineTo(-3, -.5);
    ctx.lineTo(-1, .4);
    ctx.lineTo(1, -3.8);
    ctx.lineTo(3.6, 0);
    ctx.lineTo(4.3, 3);
    ctx.closePath();
    ctx.fillStyle = '#ff9d89';
    ctx.fill();
    return;
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${kind === 'core' ? 10 : 8}px system-ui, sans-serif`;
  ctx.fillText(kind === 'core' ? '✦' : '◆', 0, 0);
}

function drawFacilityBadge(pin) {
  const { point, kind, facilityId, color, level, active } = pin;
  const half = facilityRadius(pin);
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.shadowColor = '#152619af';
  ctx.shadowOffsetY = 1;
  ctx.shadowBlur = 3;
  ctx.beginPath();
  ctx.roundRect(-half, -half, half * 2, half * 2, 3);
  ctx.fillStyle = facilityFills[kind];
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = active ? '#fff2c5' : color;
  ctx.lineWidth = active ? 2 : 1;
  ctx.stroke();
  ctx.save();
  ctx.translate(0, level ? -half * .38 : 0);
  ctx.scale(half / 8, half / 8);
  drawFacilitySymbol(kind, facilityId, color);
  ctx.restore();
  if (level) {
    ctx.fillStyle = '#fff1cb';
    ctx.font = `700 ${Math.max(7, Math.round(half * .8))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`L${level}`, 0, half * .44);
  }
  ctx.restore();
}

function labelPin(position, name, color, placed, clearance) {
  ctx.font = '600 12px "Noto Sans KR", system-ui, sans-serif';
  const boxWidth = Math.min(183, ctx.measureText(name).width + 14);
  const starts = [position.x + clearance, position.x - boxWidth - clearance];
  for (const left of starts) {
    const top = position.y - 10;
    const box = { left, top, right: left + boxWidth, bottom: top + 20 };
    if (left < 4 || top < 2 || box.right > width - 4 || box.bottom > height - 3) continue;
    if (placed.some((other) => box.left < other.right + 4 && box.right > other.left - 4 &&
        box.top < other.bottom + 3 && box.bottom > other.top - 3)) continue;
    placed.push(box);
    ctx.beginPath();
    ctx.roundRect(left, top, boxWidth, 20, 3);
    ctx.fillStyle = '#19271dec';
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(name, left + 7, position.y + .3, boxWidth - 14);
    return;
  }
}

function render() {
  frame = null;
  if (!width || !height) return;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.fillStyle = '#1a2a24';
  ctx.fillRect(0, 0, width, height);
  renderGrid();
  drawEditorOverview();

  for (const item of plan) {
    if (item.shape === 'zone') drawZone(item, editing?.id === item.id);
  }
  if (drawing) drawZone(drawing, true);
  if (editing?.shape === 'zone' && !editing.id) drawZone(editing, true);

  if (selection) {
    const { x, y } = toScreen(selection);
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x + 13, y);
    ctx.moveTo(x, y - 13);
    ctx.lineTo(x, y + 13);
    ctx.strokeStyle = '#f6e3af9e';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const labels = [];
  const pins = [
    ...visibleLandmarks.map((item) => ({
      point: toScreen(item), name: facilityName(item, zoom >= 2.3), color: facilityColors[item.kind], kind: item.kind,
      approximate: item.approximate, active: chosenLandmark === item.id, label: item.major || zoom >= 2.3,
      facility: true, facilityId: item.facilityId, level: item.level,
    })),
    ...plan.map((item) => ({
      point: toScreen(zoneCenter(item)), name: item.name, color: markerTypes[item.kind].color,
      kind: item.shape, active: editing?.id === item.id, label: true,
    })),
  ].filter(({ point }) => point.x >= -8 && point.x <= width + 8 && point.y >= -8 && point.y <= height + 8);
  for (const pin of pins) {
    if (pin.facility && !pin.approximate) drawFacilityBadge(pin);
    else drawPin(pin.point, pin.color, pin.kind, pin.active, pin.approximate);
  }
  for (const pin of pins.sort((a, b) => Number(b.active) - Number(a.active))) {
    if ((!pin.facility || showNames) && (pin.active || pin.label)) {
      const clearance = pin.facility && !pin.approximate ? facilityRadius(pin) + 4 : 12;
      labelPin(pin.point, pin.name, pin.color, labels, clearance);
    }
  }
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  width = rect.width;
  height = rect.height;
  pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  drawSoon();
}

function setView(next) {
  view = next;
  for (const [name, button] of Object.entries(viewButtons)) button.setAttribute('aria-pressed', String(name === next));
  notify(next === 'top' ? '2D 지도' : '게임 시점 / 등각 보기');
  drawSoon();
}

function setTool(next) {
  tool = next;
  drawing = null;
  if (next === 'zone') setMarking(false);
  for (const [name, button] of Object.entries(toolButtons)) button.setAttribute('aria-pressed', String(name === next));
  canvas.dataset.tool = next;
  notify(next === 'zone' ? '구역을 누르거나 범위를 드래그하세요.' : '지도를 드래그해서 이동하세요.');
  drawSoon();
}

function setMarking(value) {
  marking = value;
  $('new-marker').setAttribute('aria-pressed', String(value));
  canvas.dataset.marking = String(value);
}

function select(point, { focus = false } = {}) {
  selection = toTile(point);
  coordX.value = selection.x;
  coordY.value = selection.y;
  $('cursor-position').textContent = formatPoint(selection);
  if (focus) {
    camera = { ...point };
    zoom = Math.max(zoom, 3.5);
  }
  drawSoon();
}

function revealOnMobile(element) {
  if (matchMedia('(max-width: 840px)').matches) element.scrollIntoView({ block: 'nearest' });
}

function focusLandmark(item) {
  chosenLandmark = item.id;
  setMarking(false);
  select(item, { focus: true });
  revealOnMobile($('map-frame'));
  renderLandmarkDetail(item);
  notify(`${facilityName(item)} / ${item.source}`);
}

function closeEditor() {
  editing = null;
  markerForm.hidden = true;
  $('marker-empty').hidden = false;
  drawSoon();
}

function openEditor(item) {
  editing = item;
  markerForm.hidden = false;
  $('marker-empty').hidden = true;
  $('marker-coordinate').textContent = item.shape === 'zone'
    ? `${formatPoint(item)} – ${formatPoint({ x: item.endX, y: item.endY })}`
    : formatPoint(item);
  $('marker-name').value = item.name;
  $('marker-kind').value = item.kind;
  $('marker-note').value = item.note;
  factionField.hidden = item.shape !== 'zone';
  factionSelect.value = item.faction || '';
  $('delete-marker').hidden = !item.id;
  drawSoon();
}

function startEditor(position, end = null) {
  const shape = end ? 'zone' : 'pin';
  const item = { ...position, shape, kind: end ? 'guard' : 'rally', name: '', note: '' };
  if (end) {
    item.endX = end.x;
    item.endY = end.y;
  }
  setMarking(false);
  chosenLandmark = null;
  select(position);
  openEditor(item);
  revealOnMobile(markerForm);
  notify(end ? '구역 이름을 입력하고 저장하세요.' : '마커 이름을 입력하고 저장하세요.');
}

function showPlan(item) {
  chosenLandmark = null;
  setMarking(false);
  select(zoneCenter(item), { focus: true });
  openEditor(item);
  notify(item.name);
}

function renderList() {
  const list = $('markers');
  const rows = plan.map((item) => {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const category = item.shape === 'zone' ? factions[item.faction]?.label || '구역' : markerTypes[item.kind].label;
    button.textContent = `${item.name} / ${category}`;
    button.addEventListener('click', () => showPlan(item));
    row.append(button);
    return row;
  });
  list.replaceChildren(...rows);
  $('export-plan').disabled = plan.length === 0;
}

function renderLandmarks() {
  const query = $('landmark-search').value.trim().toLocaleLowerCase('ko-KR');
  const kind = $('landmark-filter').value;
  const matchesKind = (item) => kind === 'all' || item.kind === kind;
  const matchesQuery = (text) => text.toLocaleLowerCase('ko-KR').includes(query);
  visibleLandmarks = landmarks.filter((item) => matchesKind(item) && matchesQuery(facilityName(item)));
  if (!visibleLandmarks.some((item) => item.id === chosenLandmark)) {
    chosenLandmark = null;
    $('landmark-detail').hidden = true;
  }
  const rows = visibleLandmarks.map((item) => {
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    const dot = document.createElement('span');
    dot.className = item.approximate ? 'landmark-symbol approximate' : 'landmark-symbol';
    dot.dataset.kind = item.kind;
    dot.setAttribute('aria-hidden', 'true');
    dot.textContent = item.approximate ? '◇' : '◆';
    const name = document.createElement('span');
    name.textContent = facilityName(item);
    const coords = document.createElement('small');
    coords.textContent = `${item.x}, ${item.y}`;
    button.append(dot, name, coords);
    button.title = item.source;
    button.addEventListener('click', () => focusLandmark(item));
    row.append(button);
    return row;
  });
  $('landmark-list').replaceChildren(...rows);
  $('landmark-empty').hidden = visibleLandmarks.length > 0;

  const types = facilityCatalog.filter((item) => matchesKind(item) && matchesQuery(item.name));
  const catalog = $('catalog-section');
  catalog.hidden = types.length === 0;
  if (query && visibleLandmarks.length === 0 && types.length > 0) catalog.open = true;
  $('catalog-list').replaceChildren(...types.map((item) => {
    const row = document.createElement('li');
    const name = document.createElement('strong');
    const caption = document.createElement('small');
    name.textContent = item.name;
    const count = landmarks.filter((pin) => pin.facilityId === item.id && !pin.approximate).length;
    caption.textContent = item.category || (count ? `${facilityKinds[item.kind]} / 좌표 ${count}곳` : `${facilityKinds[item.kind]} / 좌표 확인 중`);
    row.append(name, caption);
    return row;
  }));
  drawSoon();
}

function renderLandmarkDetail(item) {
  const detail = $('landmark-detail');
  const title = document.createElement('h3');
  const meta = document.createElement('p');
  const text = document.createElement('p');
  title.textContent = facilityName(item);
  meta.className = 'landmark-detail-meta';
  meta.textContent = `${formatPoint(item)} / ${item.source}`;
  text.textContent = item.approximate ? '관문 주변을 찍은 화면의 위치입니다.' : item.description;
  detail.replaceChildren(title, meta, text);
  detail.hidden = false;
}

function persist() {
  renderList();
  drawSoon();
  try {
    localStorage.setItem(storageKey, JSON.stringify({ version: 1, items: plan }));
    return true;
  } catch {
    notify('브라우저에 저장할 수 없어요. 계획 파일로 내려받을 수 있습니다.');
    return false;
  }
}

function readPlan(raw) {
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Array.isArray(data.items) || data.items.length > planLimit) throw new Error('format');
  const result = new Map();
  for (const item of data.items) {
    if (!inMap(item) || typeof item.id !== 'string' || !/^[a-z0-9-]{1,70}$/i.test(item.id) ||
        !Object.hasOwn(markerTypes, item.kind) || typeof item.name !== 'string' || !item.name.trim() ||
        item.name.length > 60 || typeof item.note !== 'string' || item.note.length > 600) throw new Error('item');
    const { x, y, id, name, kind, note, shape, endX, endY, faction } = item;
    const parsed = { id, x, y, name, kind, note, shape };
    if (shape === 'zone' && inMap({ x: endX, y: endY })) Object.assign(parsed, { endX, endY });
    else if (shape !== 'pin') throw new Error('shape');
    if (shape === 'zone' && Object.hasOwn(factions, faction)) parsed.faction = faction;
    result.set(id, parsed);
  }
  return [...result.values()];
}

function newId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function downloadPlan() {
  const blob = new Blob([JSON.stringify({ version: 1, items: plan }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const download = document.createElement('a');
  download.href = url;
  download.download = `${alliance.toLowerCase()}-season7-plan.json`;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify('작전 계획 파일을 내보냈습니다.');
}

async function importPlan(file) {
  if (!file) return;
  try {
    if (file.size > 1_000_000) throw new Error('size');
    const imported = readPlan(await file.text());
    const merged = new Map(plan.map((item) => [item.id, item]));
    for (const item of imported) {
      if (!merged.has(item.id)) merged.set(item.id, item);
    }
    if (merged.size > planLimit) throw new Error('limit');
    const count = merged.size - plan.length;
    plan = [...merged.values()];
    if (persist()) notify(`작전 표시 ${count}개를 추가했습니다.`);
  } catch {
    notify('작전 계획 파일을 읽을 수 없어요. 이 지도에서 내보낸 JSON 파일을 선택하세요.');
  }
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function hitPin(items, position) {
  return items.reduce((hit, item) => {
    const gap = distance(position, toScreen(zoneCenter(item)));
    return gap <= 13 && (!hit || gap < hit.gap) ? { item, gap } : hit;
  }, null)?.item;
}

function tapMap(position) {
  const tile = toTile(toWorld(position));
  if (!inMap(tile)) return;
  if (tool === 'zone') {
    setTool('pan');
    startEditor(tile, tile);
    return;
  }
  if (marking) {
    startEditor(tile);
    return;
  }
  const item = hitPin(plan, position);
  if (item) {
    showPlan(item);
    return;
  }
  const landmark = hitPin(visibleLandmarks, position);
  if (landmark) {
    focusLandmark(landmark);
    return;
  }
  chosenLandmark = null;
  select(tile);
  notify('좌표를 선택했습니다.');
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || pointers.size >= 2) return;
  const position = pointerPosition(event);
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, position);
  if (pointers.size === 2) {
    const [first, second] = pointers.values();
    const focal = midpoint(first, second);
    gesture = { type: 'pinch', world: toWorld(focal), distance: Math.max(1, distance(first, second)), zoom };
    drawing = null;
    drawSoon();
    return;
  }
  const tile = toTile(toWorld(position));
  gesture = { type: tool, start: position, startTile: inMap(tile) ? tile : null, moved: false };
});

canvas.addEventListener('pointermove', (event) => {
  const position = pointerPosition(event);
  const tile = toTile(toWorld(position));
  $('cursor-position').textContent = inMap(tile) ? formatPoint(tile) : selection ? formatPoint(selection) : 'X – / Y –';
  const previous = pointers.get(event.pointerId);
  if (!previous || !gesture) return;
  pointers.set(event.pointerId, position);
  if (gesture.type === 'pinch') {
    if (pointers.size !== 2) return;
    const [first, second] = pointers.values();
    setZoom(gesture.zoom * distance(first, second) / gesture.distance, midpoint(first, second), gesture.world);
    return;
  }
  if (!gesture.moved && distance(gesture.start, position) < 5) return;
  gesture.moved = true;
  if (gesture.type === 'pan') pan(position.x - previous.x, position.y - previous.y);
  if (gesture.type === 'zone' && gesture.startTile) {
    const end = toTile(clampPoint(toWorld(position)));
    drawing = { ...gesture.startTile, endX: end.x, endY: end.y, kind: 'guard' };
    drawSoon();
  }
});

function endPointer(event) {
  if (!pointers.delete(event.pointerId)) return;
  if (pointers.size) return;
  const completed = event.type === 'pointerup';
  if (completed && gesture?.type === 'zone' && drawing) {
    const end = { x: drawing.endX, y: drawing.endY };
    setTool('pan');
    startEditor(gesture.startTile, end);
  } else if (completed && gesture && gesture.type !== 'pinch' && !gesture.moved) {
    tapMap(pointerPosition(event));
  }
  gesture = null;
  drawing = null;
  drawSoon();
}

canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', endPointer);
canvas.addEventListener('pointerleave', () => {
  $('cursor-position').textContent = selection ? formatPoint(selection) : 'X – / Y –';
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
  setZoom(zoom * Math.exp(-Math.max(-200, Math.min(200, delta)) * .0025), pointerPosition(event));
}, { passive: false });
canvas.addEventListener('keydown', (event) => {
  const deltas = { ArrowUp: [0, 35], ArrowDown: [0, -35], ArrowLeft: [35, 0], ArrowRight: [-35, 0] };
  if (deltas[event.key]) pan(...deltas[event.key]);
  else if (event.key === '+' || event.key === '=') setZoom(zoom * 1.5);
  else if (event.key === '-') setZoom(zoom / 1.5);
  else if (event.key === 'Enter') tapMap({ x: width / 2, y: height / 2 });
  else return;
  event.preventDefault();
});

for (const [name, button] of Object.entries(viewButtons)) button.addEventListener('click', () => setView(name));
for (const [name, button] of Object.entries(toolButtons)) button.addEventListener('click', () => setTool(name));
$('zoom-in').addEventListener('click', () => setZoom(zoom * 1.5));
$('zoom-out').addEventListener('click', () => setZoom(zoom / 1.5));
$('fit-map').addEventListener('click', fit);
$('show-landmark-names').addEventListener('click', (event) => {
  showNames = !showNames;
  event.currentTarget.setAttribute('aria-pressed', String(showNames));
  drawSoon();
});
$('show-faction-colors').addEventListener('click', (event) => {
  showFactionColors = !showFactionColors;
  event.currentTarget.setAttribute('aria-pressed', String(showFactionColors));
  drawSoon();
});
$('landmark-search').addEventListener('input', renderLandmarks);
$('landmark-filter').addEventListener('change', renderLandmarks);
$('coord-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const point = { x: coordX.valueAsNumber, y: coordY.valueAsNumber };
  if (!inMap(point)) return;
  if (marking) startEditor(point);
  else {
    chosenLandmark = null;
    select(point, { focus: true });
    revealOnMobile($('map-frame'));
    notify(`${formatPoint(point)} 좌표로 이동했습니다.`);
  }
});

$('share-coordinate').addEventListener('click', async () => {
  if (!selection) {
    notify('링크를 복사할 좌표를 먼저 선택하세요.');
    return;
  }
  const link = new URL(location.href);
  link.searchParams.delete('embedded');
  link.hash = new URLSearchParams({ ...selection, view }).toString();
  try {
    await navigator.clipboard.writeText(link.href);
    notify('좌표 링크를 복사했습니다.');
  } catch {
    history.replaceState(null, '', link);
    notify('주소창에 좌표를 넣었습니다. 주소를 복사해 주세요.');
  }
});

$('new-marker').addEventListener('click', () => {
  setTool('pan');
  setMarking(!marking);
  if (marking) {
    closeEditor();
    notify('마커를 놓을 지점을 선택하거나 좌표를 입력하세요.');
  }
});

markerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!editing) return;
  const name = $('marker-name').value.trim();
  if (!name) {
    $('marker-name').focus();
    notify('이름을 입력하세요.');
    return;
  }
  if (!editing.id && plan.length >= planLimit) {
    notify('저장할 수 있는 작전 표시는 최대 500개입니다.');
    return;
  }
  let item = {
    ...editing, id: editing.id || newId(), name, kind: $('marker-kind').value, note: $('marker-note').value.trim(),
  };
  if (item.shape === 'zone') {
    delete item.faction;
    if (Object.hasOwn(factions, factionSelect.value)) item = snapFactionZone({ ...item, faction: factionSelect.value });
  }
  plan = editing.id ? plan.map((entry) => entry.id === item.id ? item : entry) : [...plan, item];
  openEditor(item);
  if (persist()) notify('작전 표시를 저장했습니다.');
});

$('cancel-marker').addEventListener('click', () => {
  setMarking(false);
  closeEditor();
  notify('편집을 닫았습니다.');
});
$('delete-marker').addEventListener('click', () => {
  if (!editing?.id) return;
  plan = plan.filter((entry) => entry.id !== editing.id);
  closeEditor();
  if (persist()) notify('작전 표시를 삭제했습니다.');
});
$('export-plan').addEventListener('click', downloadPlan);
$('import-plan').addEventListener('click', () => $('import-file').click());
$('import-file').addEventListener('change', (event) => {
  const file = event.currentTarget.files[0];
  event.currentTarget.value = '';
  void importPlan(file);
});

for (const input of [coordX, coordY]) {
  input.min = extent.min;
  input.max = extent.max;
}
for (const [color, faction] of Object.entries(factions)) factionSelect.add(new Option(faction.label, color));
$('marker-name').maxLength = 60;
$('marker-note').maxLength = 600;
$('extent-label').textContent = `임시 좌표 ${extent.min}–${extent.max}`;
$('map-notice').textContent = '20×20 구역과 수로를 개략으로 표시합니다. 게임 좌표는 두 축 모두 1–1599 임시 범위입니다.';

let initialMessage = '좌표나 시설을 선택해 지도를 탐색하세요.';
try {
  const stored = localStorage.getItem(storageKey);
  if (stored) plan = readPlan(stored);
} catch {
  initialMessage = '브라우저에서 기존 작전 표시를 불러오지 못했습니다.';
}
renderList();
renderLandmarks();
resize();
fit();
new ResizeObserver(resize).observe(canvas);

function readCoordinateLink() {
  const args = new URLSearchParams(location.hash.slice(1));
  const point = { x: Number(args.get('x')), y: Number(args.get('y')) };
  if (!inMap(point)) return;
  if (args.get('view') === 'game') setView('game');
  select(point, { focus: true });
  notify(`${formatPoint(point)} 좌표 링크를 열었습니다.`);
}

notify(initialMessage);
readCoordinateLink();
window.addEventListener('hashchange', readCoordinateLink);
if (embedded && parent !== window) window.addEventListener('message', acceptEditorOverview);
