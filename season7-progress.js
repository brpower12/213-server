/* Shared base geometry and dated Season 7 progress are stored independently. */
(() => {
  'use strict';

  const prefix = '[S7] ';
  const record = value => !!value && typeof value === 'object' && !Array.isArray(value);

  function copy(value) {
    if (Array.isArray(value)) return value.map(copy);
    if (!record(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, copy(value[key])]));
  }

  function parseDate(value) {
    if (typeof value !== 'string' || value.length !== 10) return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const [, year, mm, dd] = match;
    const y = Number(year), month = Number(mm), day = Number(dd);
    if (y < 1 || month < 1 || month > 12 || day < 1) return null;
    const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day <= days[month - 1] ? {year, month, day} : null;
  }

  function projectTitle(date) {
    return parseDate(date) ? prefix + date : '';
  }

  function dateFromTitle(title) {
    if (typeof title !== 'string' || !title.startsWith(prefix)) return '';
    const date = title.slice(prefix.length);
    return parseDate(date) ? date : '';
  }

  function dateLabel(date) {
    const parts = parseDate(date);
    return parts ? `${parts.year}년 ${parts.month}월 ${parts.day}일 진행상황` : '';
  }

  function advanceDate(title) {
    const date = /^\[NXT\] (\d{4}-\d{2}-\d{2}) 진출(?: #\d+)?$/.exec(title)?.[1];
    return parseDate(date) ? date : '';
  }

  // Only explicit overrides travel with an alliance or a strategic marker.
  // An absent marker color follows its alliance, including later changes.
  function season7Colors(item, marker=false) {
    const keys=marker?['color','textColor','bgColor']:['season7NameColor','season7NameBg'];
    const result={};
    for(const key of keys){
      const value=item?.[key];
      if(typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value))result[key]=value.toLowerCase();
    }
    return result;
  }

  // A cross-alliance report carries its own geometry. Neither later changes
  // to the public layout nor an AST operator's edits can alter that record.
  function advanceState(source, date, includeMarks) {
    if (!record(source?.cells) || !parseDate(date)) return null;
    const pick = (object, keys) => Object.fromEntries(keys.filter(key =>
      ['string','number','boolean'].includes(typeof object?.[key])).map(key => [key,object[key]]));
    const layer = overlayState(source, date);
    layer.allies = layer.allies.filter(record).map(team => ({
      ...pick(team,['id','name','color','season7Pattern']), ...season7Colors(team)
    }));
    layer.arrows = includeMarks ? layer.arrows.filter(record).map(arrow =>
      pick(arrow,['x1','y1','x2','y2','ally','color','width'])) : [];
    layer.season7Plans = includeMarks ? Object.fromEntries(Object.entries(layer.season7Plans)
      .filter(([key,note]) => /^\d+,\d+(?:,\d+)?$/.test(key) && record(note)).map(([key,note]) => {
        const mark = pick(note,['ally','kind','text','size','width','date','diameter']);
        if (Array.isArray(note.offset) && note.offset.length === 2 && note.offset.every(Number.isFinite)) {
          mark.offset = [...note.offset];
        }
        return [key,{...mark,...season7Colors(note,true)}];
      })) : {};
    const allowed = new Set(layer.allies.map(team => team.id).filter(id => typeof id === 'string'));
    layer.territory = Object.fromEntries(Object.entries(layer.territory).filter(([key,owner]) =>
      /^\d+,\d+(?:,(?:nw|ne|sw|se))?$/.test(key) && allowed.has(owner)));
    const result = compose(copyLayout(source,null,[]), layer);
    for (const [key,site] of Object.entries(result.cells)) {
      const owner = source.cells[key]?.ally;
      if (allowed.has(owner)) site.ally = owner;
    }
    return result;
  }

  function publicState(state, defaultAllies) {
    const source = record(state) ? state : {};
    const tacticalMaps = record(source.tacticalMaps) ? copy(source.tacticalMaps) : {};
    const sourceCells = record(source.cells) ? source.cells : {};
    const cells = Object.fromEntries(Object.keys(sourceCells).sort().flatMap(key => {
      const cell = sourceCells[key];
      if (!record(cell)) return [];
      if (typeof cell.poi === 'string' && cell.poi) return [[key, copy({...cell, ally: null})]];
      // Keep an otherwise empty region when it is the anchor for a linked detail map.
      if (typeof cell.battleId === 'string' && Object.hasOwn(tacticalMaps, cell.battleId) && record(tacticalMaps[cell.battleId])) {
        return [[key, {battleId: cell.battleId}]];
      }
      return [];
    }));
    const worldLabels = (Array.isArray(source.worldLabels) ? source.worldLabels : [])
      .filter(label => record(label) && (!label.ally || label.id === 'season7-ark-label'))
      .map(label => copy({...label, ally: null}));
    return {
      scenario: typeof source.scenario === 'string' ? source.scenario : '',
      cells,
      territory: {},
      worldLabels,
      allies: Array.isArray(defaultAllies) ? copy(defaultAllies) : [],
      points: record(source.points) ? copy(source.points) : {},
      levelPoints: record(source.levelPoints) ? copy(source.levelPoints) : {},
      walls: record(source.walls) ? copy(source.walls) : {},
      wallStyle: typeof source.wallStyle === 'string' ? source.wallStyle : 'line',
      arrows: [],
      tacticalMaps,
      facilityDeletionLocked: true,
      mapMode: 'world',
      tacticalKey: null
    };
  }

  // Only transfer map geometry. Names, notes, plans and battle IDs belong to
  // their original workspace even when both maps have the same coordinates.
  function copyLayout(source, destination, defaultAllies) {
    const result = publicState(destination, defaultAllies);
    const fields = ['poi','sub','size','lvl','coordX','coordY','markerScale','orientation','anchor',
      'edge','waterBefore','gateHeading','battleW','battleH'];
    const pair = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
    const sites = new Map(Object.entries(source.cells).flatMap(([key, cell]) => {
      if (typeof cell?.poi !== 'string' || !cell.poi) return [];
      const site = {ally: null};
      for (const field of fields) {
        if (['string','number','boolean'].includes(typeof cell[field])) site[field] = cell[field];
      }
      if (pair(cell.offset)) site.offset = [...cell.offset];
      if (pair(cell.diagonal?.start) && pair(cell.diagonal.end)) {
        site.diagonal = {start: [...cell.diagonal.start], end: [...cell.diagonal.end]};
      }
      return [[key, site]];
    }));
    for (const [key, old] of Object.entries(result.cells)) {
      if (!old.battleId || !Object.hasOwn(result.tacticalMaps, old.battleId)) continue;
      const detail = result.tacticalMaps[old.battleId];
      const site = sites.get(key);
      if (!old.poi || (site?.poi === old.poi && site.edge === old.edge)) {
        sites.set(key, {...site, battleId: old.battleId});
      } else if (detail?.sourceKey === key) {
        // Keep the detail map as a standalone plan if its facility disappeared.
        detail.sourceKey = null;
      }
    }
    result.cells = Object.fromEntries(sites);
    result.walls = Object.fromEntries(Object.entries(source.walls || {}).filter(([,type]) => typeof type === 'string'));
    result.wallStyle = typeof source.wallStyle === 'string' ? source.wallStyle : 'line';
    return result;
  }

  function overlayState(state, date) {
    if (!parseDate(date)) return null;
    // A saved overlay can also be passed back here to verify a timed-out write.
    const sites = Object.entries(state?.cells || {});
    const owners = !sites.length && state?.season7ProgressDate === date && record(state.crystalOwners)
      ? state.crystalOwners
      : Object.fromEntries(sites.filter(([,site]) => site?.poi === 'season7_crystal' && site.ally)
        .map(([key,site]) => [key,site.ally]));
    return {
      cells: {},
      season7ProgressDate: date,
      crystalOwners: copy(owners),
      season7Plans: record(state?.season7Plans) ? copy(state.season7Plans) : {},
      season7TerritoryStyle: state?.season7TerritoryStyle === 'sites' ? 'sites' : 'names',
      season7NameSize: state?.season7NameSize || 100,
      territory: record(state?.territory) ? copy(state.territory) : {},
      arrows: Array.isArray(state?.arrows) ? copy(state.arrows) : [],
      allies: Array.isArray(state?.allies) ? copy(state.allies) : []
    };
  }

  function compose(base, overlay) {
    if (!record(base)) return null;
    const result = copy(base);
    if (!record(overlay) || !parseDate(overlay.season7ProgressDate)) return result;
    result.territory = record(overlay.territory) ? copy(overlay.territory) : {};
    result.arrows = Array.isArray(overlay.arrows) ? copy(overlay.arrows) : [];
    result.season7Plans = record(overlay.season7Plans) ? copy(overlay.season7Plans) : {};
    result.season7TerritoryStyle = overlay.season7TerritoryStyle === 'sites' ? 'sites' : 'names';
    result.season7NameSize = overlay.season7NameSize || 100;
    if (Array.isArray(overlay.allies)) result.allies = copy(overlay.allies);
    const owners = record(overlay.crystalOwners) ? overlay.crystalOwners : {};
    const allies = new Set(Array.isArray(result.allies) ? result.allies.map(team => team?.id) : []);
    for (const [key,site] of Object.entries(result.cells || {})) {
      if (site?.poi !== 'season7_crystal') continue;
      const owner = owners[key];
      site.ally = typeof owner === 'string' && allies.has(owner) ? owner : null;
    }
    return result;
  }

  window.Season7Progress = Object.freeze({publicState, copyLayout, projectTitle, dateFromTitle, dateLabel, overlayState, compose, advanceDate, advanceState, season7Colors});
})();
