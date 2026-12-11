/* Placement in the Season 7 overview uses the same cells and history as strategy editing. */
(() => {
  'use strict';

  function adapt(replace, tools) {
    const levels=Object.fromEntries(tools.map(({poi,levels})=>[poi,levels]));
    replace(/function applySeason7Tile\(e\)\{/,String.raw`const SEASON7_PLACEMENT_LEVELS=${JSON.stringify(levels)};
function season7PlacementCommand(data){
  if(!Object.hasOwn(SEASON7_PLACEMENT_LEVELS,data.poi)){
    setSeason7Brush('',null);return;
  }
  const levels=SEASON7_PLACEMENT_LEVELS[data.poi],level=Number(data.level);
  const placement={poi:data.poi,level:levels.includes(level)?level:null,sub:null};
  if(data.poi==='gate'){
    if(!POI_BY.gate.sub.includes(data.sub))return;
    placement.sub=data.sub;
  }
  setSeason7Brush('place',null,placement);
}
function season7PlacementFeedback(message){
  toast(message);
  sendSeason7PlacementStatus(message);
}
function season7WaterAt(sx,sy){
  const corner=season7WaterwayEdgeAt(sx,sy);
  if(corner)return corner;
  const wall=wallAt(sx,sy);
  if(!wall||!S.walls[wall.key])return null;
  const [a,b]=wallScreenSegment(wall),limit=Math.max(4,Math.min(14,CELL*S.view.scale*.27));
  return seg(sx,sy,a[0],a[1],b[0],b[1])<=limit?wall:null;
}
function season7GateSlot(wall, reserved){
  const {o,x,y}=wall,dx=o==='h'?1:0,dy=1-dx;
  return [x+','+y+',v',(x+dx)+','+(y+dy)+',v']
    .find(key=>!S.cells[key]&&!reserved?.has(key));
}
function season7FacilityBounds(key,facility){
  const [x,y]=key.split(',').map(Number);
  if(isVertexKey(key))return {x,y,w:0,h:0};
  return {x,y,...worldFootprint(facility)};
}
function season7FacilitiesOverlap(a,b){
  if(a.w===0&&b.w===0)return a.x===b.x&&a.y===b.y;
  return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
}
function season7OverviewPosition(poi,tile,sx,sy,entry){
  if(poi==='season7_crystal'){
    const vertex=vertexAt(sx,sy);
    if(vertex&&vertex.dist<=CELL*S.view.scale*.23)return vertex.key;
  }
  const {w,h}=worldFootprint(entry);
  if(w===1&&h===1)return tile.key;
  const [wx,wy]=toWorld(sx,sy);
  return clamp(Math.round(wx/CELL-w/2),0,GRID-w)+','+clamp(Math.round(wy/CELL-h/2),0,GRID-h);
}
function placeSeason7Overview(placement,tile,sx,sy){
  const {poi,sub}=placement;
  if(poi==='gate'||poi==='pass'){
    const wall=season7WaterAt(sx,sy);
    if(!wall)return season7PlacementFeedback('수로 위에 정확히 눌러 주세요.');
    if(Object.values(S.cells).some(item=>item?.poi==='gate'&&item.edge===wall.key)){
      return season7PlacementFeedback('이 위치에는 관문이 있습니다.');
    }
    if(poi==='pass'){
      if(S.walls[wall.key]==='pass')return season7PlacementFeedback('이미 샛길이 있는 위치입니다.');
      S.walls[wall.key]='pass';commit();
      return season7PlacementFeedback('샛길을 표시했습니다.');
    }
    const key=season7GateSlot(wall);
    if(!key)return season7PlacementFeedback('관문 표식을 둘 빈 경계가 없습니다.');
    const [x,y]=wall.o==='h'?[wall.x+.5,wall.y]:[wall.x,wall.y+.5];
    S.cells[key]={poi,sub,edge:wall.key,orientation:wall.o,anchor:'v',ally:null,lvl:0,size:1,
      coordX:clamp(Math.round(x/GRID*COORD_MAX),1,COORD_MAX),coordY:clamp(Math.round((1-y/GRID)*COORD_MAX),1,COORD_MAX)};
    delete S.walls[wall.key];
    selWorldLabelId=null;selKey=key;commit();renderInspector();
    return season7PlacementFeedback(sub+' 배치 완료');
  }

  const definition=POI_BY[poi];
  if(!definition)return;
  if(poi==='supreme'&&Object.values(S.cells).some(item=>item?.poi===poi)){
    return season7PlacementFeedback('지도에 방주 코어가 이미 있습니다.');
  }
  const entry={poi,sub:null,ally:null,lvl:placement.level??definition.lvlBase,size:1};
  const key=season7OverviewPosition(poi,tile,sx,sy,entry);
  const bounds=season7FacilityBounds(key,entry);
  const occupied=Object.entries(S.cells).some(([at,item])=>item?.poi!=='gate'&&
    (item?.poi||item?.battleId)&&(at===key||season7FacilitiesOverlap(bounds,season7FacilityBounds(at,item))));
  if(occupied)return season7PlacementFeedback('기존 시설이나 전투맵이 있습니다. 빈 위치를 눌러 주세요.');

  // Earlier drafts can store a gate inside the tile it borders. Its edge stays in place.
  const gate=S.cells[key];
  if(gate?.poi==='gate'){
    if(!gate.edge)return season7PlacementFeedback('이미 관문이 있는 위치입니다.');
    const [o,x,y]=gate.edge.split(',');
    const free=season7GateSlot({o,x:Number(x),y:Number(y)},new Set([key]));
    if(!free)return season7PlacementFeedback('기존 관문 주변에 빈 경계가 없습니다.');
    S.cells[free]={...gate,anchor:'v'};
    const detail=S.tacticalMaps[gate.battleId];
    if(detail?.sourceKey===key)detail.sourceKey=free;
  }
  if(isVertexKey(key))entry.anchor='v';
  const x=bounds.x+bounds.w/2,y=bounds.y+bounds.h/2;
  entry.coordX=clamp(Math.round(x/GRID*COORD_MAX),1,COORD_MAX);
  entry.coordY=clamp(Math.round((1-y/GRID)*COORD_MAX),1,COORD_MAX);
  normalizeFacilityLevel(entry);
  S.cells[key]=entry;selWorldLabelId=null;selKey=key;
  season7WorldReadout(tile,sx,sy);commit();renderInspector();renderBattleList();
  season7PlacementFeedback(definition.name+' 배치 완료');
}
function applySeason7Tile(e){`);
    replace(/function setSeason7Brush\(mode,ally\)\{\s*season7Brush=\{mode,ally\}/,
      'function setSeason7Brush(mode,ally,placement=null){\n  season7Brush={mode,ally,placement}');
    replace(/  panStart=null;\n  if\(season7Brush\.mode==='erase'\)\{/,
      "  panStart=null;\n  if(season7Brush.mode==='place'){placeSeason7Overview(season7Brush.placement,tile,sx,sy);return;}\n  if(season7Brush.mode==='erase'){");
    replace(/  if\(data\.action==='brush'\)\{/,
      "  if(data.action==='placement'){season7PlacementCommand(data);return;}\n  if(data.action==='brush'){");
  }

  window.Season7OverviewPlacement=Object.freeze({adapt});
})();
