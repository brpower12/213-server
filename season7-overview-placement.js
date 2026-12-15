/* Placement in the Season 7 overview uses the same cells and history as strategy editing. */
(() => {
  'use strict';

  function adapt(replace, tools) {
    const levels=Object.fromEntries(tools.map(({poi,levels})=>[poi,levels]));
    replace(/<\/head>/,'<style>.season7-local #stage.season7-placing{cursor:crosshair!important}</style></head>');
    replace(/function applySeason7Tile\(e\)\{/,String.raw`const SEASON7_PLACEMENT_LEVELS=${JSON.stringify(levels)};
const SEASON7_GATE_HEADINGS={horizontal:0,vertical:Math.PI/2,rising:-Math.PI/4,falling:Math.PI/4};
function season7FacilityDeletionLocked(){
  return typeof S.facilityDeletionLocked==='boolean'?S.facilityDeletionLocked:HOST_POLICY.facilityLockByDefault===true;
}
function season7ChangeFacilityLock(locked){
  if(HOST_POLICY.canChangeFacilityLock&&typeof locked==='boolean'){
    S.facilityDeletionLocked=locked;commit();renderInspector();
    toast(locked?'시설 삭제를 잠갔습니다.':'시설 삭제 잠금을 해제했습니다.');
  }
}
function season7CanRestoreHistory(raw){
  if(!HOST_POLICY.configured||!HOST_POLICY.workspaceCanEdit)return false;
  if(!season7FacilityDeletionLocked())return true;
  const cells=JSON.parse(raw).cells||{};
  if(Object.entries(S.cells).some(([key,cell])=>cell?.poi&&cells[key]?.poi!==cell.poi)){
    toast('시설 삭제가 잠겨 있습니다.');return false;
  }
  return true;
}
function season7GateHeading(heading){
  return Object.hasOwn(SEASON7_GATE_HEADINGS,heading)?heading:null;
}
function season7GateAngle(cell,fallback){
  return SEASON7_GATE_HEADINGS[season7GateHeading(cell.gateHeading)]??fallback;
}
const SEASON7_WATER_TOOLS=new Set(['water','water-rising','water-falling','erase-water','erase-pass']);
function season7PlacementCommand(data){
  if(data.poi!=='rotate-gate'&&!SEASON7_WATER_TOOLS.has(data.poi)&&!Object.hasOwn(SEASON7_PLACEMENT_LEVELS,data.poi)){
    setSeason7Brush('',null);return;
  }
  const levels=SEASON7_PLACEMENT_LEVELS[data.poi]||[],level=Number(data.level);
  const placement={poi:data.poi,level:levels.includes(level)?level:levels[0]??null,sub:null,heading:season7GateHeading(data.heading),requestId:data.requestId};
  if(data.poi==='gate'){
    if(!POI_BY.gate.sub.includes(data.sub))return;
    placement.sub=data.sub;
  }
  setSeason7Brush('place',null,placement);
}
function season7PlacementFeedback(message,completed=false){
  const active=season7Brush.mode==='place'?season7Brush.placement:null;
  if(completed&&active)setSeason7Brush('',null);
  toast(message);
  sendSeason7PlacementStatus(message,active?.requestId,completed);
}
addEventListener('keydown',event=>{
  if(event.key!=='Escape'||event.defaultPrevented||season7Brush.mode!=='place'||!season7CanMark())return;
  event.preventDefault();season7PlacementFeedback('맵 이동으로 전환했습니다.',true);
});
function season7WaterAt(sx,sy,limit=Infinity){
  const diagonalGates=new Set(),gates=season7WaterwayGates(S.cells,diagonalGates);
  const corners=season7ActiveWaterwayCorners(S.walls,gates,diagonalGates);
  const diagonalEdges=new Set(corners.flatMap(corner=>corner.edges));
  const cellPixels=CELL*S.view.scale;
  let best=null,nearest=Math.min(limit,14,cellPixels*.47,Math.max(6,cellPixels*.32));
  const consider=(wall,[a,b])=>{
    const distance=seg(sx,sy,a[0],a[1],b[0],b[1]);
    if(distance>nearest||(distance===nearest&&best&&!gates.has(wall.key)))return;
    best=wall;nearest=distance;
  };
  for(const {start,end,edges} of corners){
    const a=toScreen(start[0]*CELL,start[1]*CELL),b=toScreen(end[0]*CELL,end[1]*CELL);
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const firstHalf=(sx-a[0])*dx+(sy-a[1])*dy<(dx*dx+dy*dy)/2;
    consider({...season7WaterKey(edges[firstHalf?0:edges.length-1]),diagonal:{start:[...start],end:[...end]},edges},[a,b]);
  }
  for(const key of new Set([...Object.keys(S.walls),...gates])){
    if(diagonalEdges.has(key))continue;
    const wall=season7WaterKey(key);
    if(wall)consider(wall,wallScreenSegment(wall));
  }
  return best;
}
function season7WaterTarget(tool,tile,sx,sy){
  const px=CELL*S.view.scale,limit=Math.min(px*.27,14,Math.max(6,px*.16));
  if(tool==='water'){
    const wall=wallAt(sx,sy);
    if(!wall)return null;
    const [a,b]=wallScreenSegment(wall);
    return seg(sx,sy,...a,...b)<=limit?wall:null;
  }
  if(tool==='water-falling'||tool==='water-rising'){
    if(!tile)return null;
    const key=(tool==='water-rising'?'r,':'f,')+tile.key;
    return {...season7WaterKey(key),diagonal:season7ManualCorner(key)};
  }
  return season7WaterAt(sx,sy,limit);
}
function season7EditWater(tool,tile,sx,sy){
  if(!season7CanMark()||HOST_POLICY.season7FacilitiesEditable===false)return;
  const wall=season7WaterTarget(tool,tile,sx,sy);
  if(!wall)return season7PlacementFeedback(tool==='water'?'칸 사이의 격자선을 눌러 주세요.':'수로 위를 눌러 주세요.');
  const {key,edges=[key]}=wall,gates=season7WaterwayGates(S.cells);
  if(edges.some(edge=>gates.has(edge)))return season7PlacementFeedback('관문이 있는 수로입니다. 관문을 먼저 옮기거나 지워 주세요.');
  let message;
  if(tool==='erase-pass'){
    if(!season7IsPass(S.walls[key]))return season7PlacementFeedback('샛길이 있는 부분을 눌러 주세요.');
    S.walls[key]=season7WaterType(S.walls[key],false);message='샛길을 지우고 수로를 연결했습니다.';
  }else if(tool==='erase-water'){
    if(edges.some(edge=>season7IsPass(S.walls[edge])))return season7PlacementFeedback('샛길을 먼저 지워 주세요.');
    for(const edge of edges)delete S.walls[edge];
    message='수로 한 구간을 지웠습니다.';
  }else{
    if(S.walls[key]){
      // A legacy diagonal may still occupy two invisible grid edges. Preserve the
      // diagonal as one independent segment before adding either straight edge.
      const corner=SEASON7_WATERWAY_CORNERS.find(item=>item.edges.includes(key));
      if(!corner)return season7PlacementFeedback('이미 수로가 있는 구간입니다.');
      const [x,y]=corner.tile.split(',').map(Number);
      const existing=season7WaterwayEdgeAt(...toScreen((x+.5)*CELL,(y+.5)*CELL));
      if(!existing?.edges.includes(key))return season7PlacementFeedback('이미 수로가 있는 구간입니다.');
      if(corner.edges.some(edge=>season7IsPass(S.walls[edge])))return season7PlacementFeedback('샛길을 먼저 지워 주세요.');
      const rise=(corner.end[0]-corner.start[0])*(corner.end[1]-corner.start[1])<0;
      S.walls[(rise?'r,':'f,')+corner.tile]='mountain';
      for(const edge of corner.edges)delete S.walls[edge];
    }
    if(wall.diagonal){
      const center=toScreen((tile.gx+.5)*CELL,(tile.gy+.5)*CELL);
      if(season7WaterwayEdgeAt(...center))return season7PlacementFeedback('이 칸에 이미 대각선 수로가 있습니다.');
      season7KeepStraightEdges(tile.key);
    }
    S.walls[key]=season7NewWater(key);message='수로를 추가했습니다.';
  }
  // Each tap is a distinct undo step, even when tracing several edges quickly.
  historyLastRecordAt=0;commit();historyLastRecordAt=0;
  season7PlacementFeedback(message);
}
function season7GateSlot(wall, reserved){
  const {o,x,y}=wall,dx=o==='h'?1:0,dy=1-dx;
  const edge=[[x,y],[x+dx,y+dy]];
  const vertices=wall.diagonal?[wall.diagonal.start,wall.diagonal.end,...edge]:edge;
  return vertices.map(point=>point.join(',')+',v')
    .find(key=>!S.cells[key]&&!reserved?.has(key));
}
function season7GateOverviewGeometry(cell,cellSize,T){
  const diagonal=season7GateSegment(cell);
  if(!diagonal)return null;
  const {start,end}=diagonal,dx=end[0]-start[0],dy=end[1]-start[1];
  const center=T((start[0]+dx/2)*CELL,(start[1]+dy/2)*CELL),size=cellSize*.46;
  const angle=Math.atan2(dy*Math.sign(dx),Math.abs(dx));
  return {x:center[0]-size/2,y:center[1]-size/2,w:size,h:size,sz:size,rotation:season7GateAngle(cell,angle),gate:true};
}
function removeSeason7Facility(key){
  const entry=S.cells[key];
  if(!entry?.poi)return;
  if(season7FacilityDeletionLocked()){toast('시설 삭제가 잠겨 있습니다.');return;}
  if(entry.poi==='gate'&&season7WaterKey(entry.edge)&&!S.walls[entry.edge]){
    S.walls[entry.edge]=season7WaterType(entry.waterBefore,season7IsPass(entry.waterBefore));
  }
  const detail=S.tacticalMaps[entry.battleId];
  if(detail?.sourceKey===key)detail.sourceKey=null;
  delete S.cells[key];selKey=null;selWorldLabelId=null;
  commit();renderBattleList();renderInspector();
  return entry;
}
function eraseSeason7Facility(sx,sy){
  if(season7FacilityDeletionLocked())return season7PlacementFeedback('시설 삭제가 잠겨 있습니다.');
  const entry=removeSeason7Facility(siteAtScreen(sx,sy,true));
  if(!entry)return season7PlacementFeedback('지울 시설 표식을 눌러 주세요.');
  season7PlacementFeedback((entry.sub||POI_BY[entry.poi]?.name||'시설')+' 표식을 지웠습니다.');
}
function rotateSeason7Gate(heading,sx,sy){
  const key=siteAtScreen(sx,sy,true),gate=S.cells[key];
  if(gate?.poi!=='gate')return season7PlacementFeedback('방향을 바꿀 관문 표식을 눌러 주세요.');
  if(heading)gate.gateHeading=heading;
  else delete gate.gateHeading;
  selKey=key;selWorldLabelId=null;commit();renderInspector();
  season7PlacementFeedback(heading?'관문 표식 방향을 적용했습니다.':'관문 방향을 수로에 맞췄습니다.',true);
}
function season7IsPointFacility(entry){
  if(!entry?.poi||entry.poi==='gate')return false;
  const {w,h}=worldFootprint(entry);
  return w===1&&h===1;
}
function season7SiteOffset(entry){
  const offset=entry?.offset;
  return Array.isArray(offset)&&offset.length===2&&offset.every(value=>Number.isFinite(value)&&value>=.1&&value<=.9)?offset:null;
}
function season7FacilityBounds(key,facility){
  const [x,y]=key.split(',').map(Number);
  if(isVertexKey(key))return {x,y,w:0,h:0};
  if(season7IsPointFacility(facility)){
    const [fx,fy]=season7SiteOffset(facility)||[.5,.5];
    return {x:x+fx,y:y+fy,w:0,h:0};
  }
  return {x,y,...worldFootprint(facility)};
}
function season7FacilitiesOverlap(a,b){
  if(a.w===0&&b.w===0)return Math.hypot(a.x-b.x,a.y-b.y)<.29;
  return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
}
function season7OverviewPosition(poi,tile,sx,sy,entry){
  if(poi==='season7_crystal'){
    const vertex=vertexAt(sx,sy);
    if(vertex&&vertex.dist<=CELL*S.view.scale*.23)return vertex.key;
  }
  const [wx,wy]=toWorld(sx,sy);
  const {w,h}=worldFootprint(entry);
  if(w===1&&h===1){
    const occupied=season7IsPointFacility(S.cells[tile.key])||Object.keys(S.cells).some(key=>key.startsWith(tile.key+',p'));
    const mid=toScreen((tile.gx+.5)*CELL,(tile.gy+.5)*CELL);
    const diagonal=season7WaterwayEdgeAt(...mid)?.diagonal;
    if(occupied||diagonal){
      const offset=[clamp(wx/CELL-tile.gx,.12,.88),clamp(wy/CELL-tile.gy,.12,.88)];
      if(diagonal){
        const slope=Math.sign((diagonal.end[0]-diagonal.start[0])*(diagonal.end[1]-diagonal.start[1]));
        const across=offset[1]-.5-slope*(offset[0]-.5);
        if(Math.abs(across)<.25){
          const side=across<0?-1:1;
          offset[0]=.5-slope*side*.24;offset[1]=.5+side*.24;
        }
      }
      entry.offset=offset;
    }
    if(!S.cells[tile.key]?.poi||S.cells[tile.key].poi==='gate')return tile.key;
    for(let index=1;index<=8;index++){
      const key=tile.key+',p'+index;
      if(!S.cells[key])return key;
    }
    return null;
  }
  return clamp(Math.round(wx/CELL-w/2),0,GRID-w)+','+clamp(Math.round(wy/CELL-h/2),0,GRID-h);
}
function placeSeason7Overview(placement,tile,sx,sy){
  const {poi,sub}=placement;
  if(SEASON7_WATER_TOOLS.has(poi))return season7EditWater(poi,tile,sx,sy);
  if(poi==='rotate-gate')return rotateSeason7Gate(placement.heading,sx,sy);
  if(poi==='gate'||poi==='pass'){
    const wall=season7WaterAt(sx,sy);
    if(!wall)return season7PlacementFeedback('수로 위에 정확히 눌러 주세요.');
    if(season7WaterwayGates(S.cells).has(wall.key)){
      return season7PlacementFeedback('이 위치에는 관문이 있습니다.');
    }
    if(poi==='pass'){
      if(season7IsPass(S.walls[wall.key]))return season7PlacementFeedback('이미 샛길이 있는 위치입니다.');
      S.walls[wall.key]=season7WaterType(S.walls[wall.key],true);commit();
      return season7PlacementFeedback('샛길을 표시했습니다.');
    }
    const key=season7GateSlot(wall);
    if(!key)return season7PlacementFeedback('관문 표식을 둘 빈 경계가 없습니다.');
    const diagonal=wall.diagonal;
    const [x,y]=diagonal?diagonal.start.map((value,index)=>(value+diagonal.end[index])/2):
      wall.o==='h'?[wall.x+.5,wall.y]:[wall.x,wall.y+.5];
    const entry={poi,sub,edge:wall.key,orientation:wall.o==='v'?'v':'h',anchor:'v',ally:null,lvl:0,size:1,
      coordX:clamp(Math.round(x/GRID*COORD_MAX),1,COORD_MAX),coordY:clamp(Math.round((1-y/GRID)*COORD_MAX),1,COORD_MAX)};
    if(diagonal)entry.diagonal=diagonal;
    else{entry.waterBefore=S.walls[wall.key];delete S.walls[wall.key];}
    if(placement.heading)entry.gateHeading=placement.heading;
    S.cells[key]=entry;
    selWorldLabelId=null;selKey=key;commit();renderInspector();
    return season7PlacementFeedback(sub+' 배치 완료');
  }

  const definition=POI_BY[poi];
  if(!definition)return;
  if(poi==='supreme'&&Object.values(S.cells).some(item=>item?.poi===poi)){
    return season7PlacementFeedback('지도에 방주 코어가 이미 있습니다.');
  }
  const canLevel=SEASON7_PLACEMENT_LEVELS[poi]?.length>0;
  if(canLevel){
    const hit=siteAtScreen(sx,sy,true);
    if(S.cells[hit]?.poi===poi){
      selKey=hit;selWorldLabelId=null;
      season7WorldReadout(tile,sx,sy);renderInspector();draw();
      return season7PlacementFeedback(definition.name+' 선택 / 오른쪽 위에서 레벨을 바꿀 수 있습니다.');
    }
  }
  const entry={poi,sub:null,ally:null,lvl:placement.level??definition.lvlBase,size:1};
  const key=season7OverviewPosition(poi,tile,sx,sy,entry);
  if(!key)return season7PlacementFeedback('이 칸에 시설을 더 놓을 공간이 없습니다.');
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
  season7PlacementFeedback(definition.name+(canLevel?' Lv.'+entry.lvl:'')+' 배치 완료',poi==='supreme');
}
function applySeason7Tile(e){`);
    replace(/function setSeason7Brush\(mode,ally\)\{\s*season7Brush=\{mode,ally\}/,
      'function setSeason7Brush(mode,ally,placement=null){\n  stage.classList.toggle("season7-placing",mode==="place");\n  season7Brush={mode,ally,placement}');
    replace(/  panStart=null;\n  if\(season7Brush\.mode==='erase'\)\{/,
      "  panStart=null;\n  if(season7Brush.mode==='place'){placeSeason7Overview(season7Brush.placement,tile,sx,sy);return;}\n  if(season7Brush.mode==='erase-facility'){eraseSeason7Facility(sx,sy);return;}\n  if(season7Brush.mode==='erase'){");
    replace(/  if\(data\.action==='brush'\)\{/,
      "  if(data.action==='placement'){season7PlacementCommand(data);return;}\n  if(data.action==='facility-lock'){season7ChangeFacilityLock(data.locked);return;}\n  if(data.action==='brush'){");
    replace(/HOST_POLICY\.configured=true;/,
      'HOST_POLICY.facilityLockByDefault=event.data.facilityLockByDefault===true;\n      HOST_POLICY.canChangeFacilityLock=event.data.canChangeFacilityLock===true;\n      $&');
    replace(/function nodeRect\(c,gx,gy,cs,T=toScreen\)\{\n  if\(c\.poi==="gate"&&c\.edge\)\{/,
      '$&\n    const diagonal=season7GateOverviewGeometry(c,cs,T);if(diagonal)return diagonal;');
    replace(/rotation:\(c\.orientation\|\|o\)==="v"\?Math\.PI\/2:0,gate:true,edgeDir:o/,
      'rotation:season7GateAngle(c,(c.orientation||o)==="v"?Math.PI/2:0),gate:true,edgeDir:o');
    replace(/const a=T\(gx\*CELL,gy\*CELL\),b=T\(\(gx\+fp\.w\)\*CELL,\(gy\+fp\.h\)\*CELL\);/,
      `const point=season7IsPointFacility(c)?season7SiteOffset(c):null;
  const dx=point?point[0]-.5:0,dy=point?point[1]-.5:0;
  const a=T((gx+dx)*CELL,(gy+dy)*CELL),b=T((gx+fp.w+dx)*CELL,(gy+fp.h+dy)*CELL);`);
    replace(/const match=key\.match\(\/\^\(\\d\+\),\(\\d\+\)\(,v\)\?\$\/\);if\(!match\|\|\(\+match\[1\]>=\(match\[3\]\?GRID\+1:GRID\)\)\|\|\(\+match\[2\]>=\(match\[3\]\?GRID\+1:GRID\)\)\)\{delete S\.cells\[key\];continue;\}/,
      String.raw`const match=key.match(/^(\d+),(\d+)(,(?:v|p[1-8]))?$/);
    const bound=match?.[3]===",v"?GRID+1:GRID;
    if(!match||+match[1]>=bound||+match[2]>=bound){delete S.cells[key];continue;}`);
    replace(/if\(match\[3\]\)cell\.anchor="v";else if\(cell\.anchor==="v"\)delete cell\.anchor;/,
      'if(match[3]===",v")cell.anchor="v";else if(cell.anchor==="v")delete cell.anchor;\n    if(!season7SiteOffset(cell))delete cell.offset;');
    replace(/c\.orientation==="v"\?"세로 \/ 산맥에 자동 정렬":"가로 \/ 산맥에 자동 정렬"/,
      'c.gateHeading?"수동 방향":season7GateSegment(c)?"대각선 / 수로 정렬":c.orientation==="v"?"세로 / 수로 정렬":"가로 / 수로 정렬"');
    replace(/if\(hitKey\)\{const c=S\.cells\[hitKey\];if\(c\?\.battleId[^\n]+return;\}/,
      'if(hitKey){removeSeason7Facility(hitKey);return;}');
    replace(/const c=S\.cells\[cell\.key\];if\(c\?\.battleId[^\n]+delete S\.cells\[cell\.key\];/,
      'if(S.cells[cell.key]?.poi){removeSeason7Facility(cell.key);return;}\n      delete S.cells[cell.key];');
    replace(/g\("iDel"\)\.onclick=\(\)=>\{if\(c\.battleId[^\n]+\};/,
      'g("iDel").disabled=g("iPoi").disabled=season7FacilityDeletionLocked();\n  g("iDel").onclick=()=>removeSeason7Facility(selKey);');
    replace(/const old=S\.cells\[key\]\|\|\{\},oldKind=old\.poi;/,
      `$&
  if(season7FacilityDeletionLocked()&&(oldKind||(wall&&season7WaterwayGates(S.cells).has(wall.key)))){
    toast("시설 삭제가 잠겨 있습니다.");return;
  }`);
    replace(/if\(poi==="supreme"\)\{\n    key=/,
      'if(poi==="supreme"){\n    if(season7FacilityDeletionLocked()&&Object.values(S.cells).some(cell=>cell?.poi==="supreme")){toast("시설 삭제가 잠겨 있습니다.");return;}\n    key=');
    // Each successful load begins an independent history, including blank personal drafts.
    replace(/(function (?:loadExternalState|resetExternalState)\([^)]*\)\{[\s\S]*?)return integrationSummary\(\);/g,
      '$1resetHistory();return integrationSummary();');
    const lockedGuard='if(season7FacilityDeletionLocked()){toast("시설 삭제가 잠겨 있습니다.");return;}';
    replace(/if\(!undoStack\.length\)return;\n  const current=/,
      'if(!undoStack.length||!season7CanRestoreHistory(undoStack.at(-1)))return;\n  const current=');
    replace(/if\(!redoStack\.length\)return;\n  const current=/,
      'if(!redoStack.length||!season7CanRestoreHistory(redoStack.at(-1)))return;\n  const current=');
    replace(/S=Object\.assign\(fresh\(\),JSON\.parse\(raw\)\);normalizeLoadedState\(\);/,
      `const facilityLock=S.facilityDeletionLocked;
    S=Object.assign(fresh(),JSON.parse(raw));
    if(typeof facilityLock==='boolean')S.facilityDeletionLocked=facilityLock;
    else delete S.facilityDeletionLocked;
    normalizeLoadedState();`);
    replace(/document\.getElementById\("btnClear"\)\.onclick=\(\)=>\{/,'$&'+lockedGuard);
    replace(/document\.getElementById\("btnJsonImport"\)\.onclick=\(\)=>\{/,'$&'+lockedGuard);
    replace(/const rd=new FileReader\(\);rd\.onload=\(\)=>\{try\{const d=JSON\.parse\(rd\.result\);/,
      'const rd=new FileReader();rd.onload=()=>{'+lockedGuard+'try{const d=JSON.parse(rd.result);');
    replace(/if\(tool==="place"&&S\.curPoi==="gate"\)\{[\s\S]*?\n  \}(?=\n  if\(tool==="place"&&S\.curPoi==="altar"\))/,
      `if(tool==="place"&&S.curPoi==="gate"){
    const sub=POI_BY.gate.sub.includes(S.curSub?.gate)?S.curSub.gate:POI_BY.gate.sub[0];
    placeSeason7Overview({poi:"gate",sub},null,sx,sy);return;
  }`);
  }

  window.Season7OverviewPlacement=Object.freeze({adapt});
})();
