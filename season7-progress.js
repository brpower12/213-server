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

  function overlayState(state, date) {
    if (!parseDate(date)) return null;
    return {
      cells: {},
      season7ProgressDate: date,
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
    if (Array.isArray(overlay.allies)) result.allies = copy(overlay.allies);
    return result;
  }

  window.Season7Progress = Object.freeze({publicState, projectTitle, dateFromTitle, dateLabel, overlayState, compose});
})();
