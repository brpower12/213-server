/* Season 7 links the world selection to the existing detailed battle editor. */
(()=>{
  'use strict';
  function adapt(replace,origin){
    replace(/<\/head>/,`<style>
      .season7-local #tools #btnSeason7LinkedBattle{display:inline-flex!important;position:sticky;left:0;z-index:2;min-height:44px;white-space:nowrap;background:#202b38}
      .season7-local #tools #btnSeason7LinkedBattle:disabled{cursor:default;color:#a5afbb}
      .season7-local #tools #btnSeason7LinkedBattle[hidden],
      .season7-local.host-view-only :is(#iEmptyCapture,#btnTactical,#btnBattleNew,.battle-del){display:none!important}
    </style></head>`);
    replace(/(<div class="tools" id="tools">)/,
      '$1\n        <button class="tool-button world-only view-button" id="btnSeason7LinkedBattle" type="button" disabled>구역 또는 관문 선택</button>');

    replace(/function createBattleMap\(sourceKey=null\)\{/,`let season7WorldViewport=null,season7ReturningToWorld=0;
function season7BattleSource(key){
  if(typeof key!=="string")return null;
  const match=/^(\\d+),(\\d+)(,(?:v|p[1-8]))?$/.exec(key);
  if(!match)return null;
  const [,x,y,slot]=match;
  if(slot===",v")return +x<=GRID&&+y<=GRID&&S.cells[key]?.poi?key:null;
  if(slot&&!S.cells[key]?.poi)return null;
  return +x<GRID&&+y<GRID?key:null;
}
function season7LinkedMapId(key){
  const id=key&&S.cells[key]?.battleId;
  return typeof id==="string"&&Object.prototype.hasOwnProperty.call(S.tacticalMaps,id)?id:null;
}
function updateSeason7LinkedBattle(){
  const button=document.getElementById("btnSeason7LinkedBattle");
  const key=selWorldLabelId?null:season7BattleSource(selKey);
  const linked=season7LinkedMapId(key);
  const overviewEditor=HOST_POLICY.configured&&HOST_POLICY.workspaceCanEdit&&HOST_POLICY.season7FacilitiesEditable!==false&&document.body.classList.contains("season7-overview");
  button.hidden=S.mapMode!=="world";
  button.disabled=!key||(!linked&&!HOST_POLICY.canEdit&&!overviewEditor);
  button.textContent=!key?"구역 또는 관문 선택":overviewEditor?"이 구역 전략 편집":linked?"전투맵 열기":HOST_POLICY.canEdit?"전투맵 만들기":"연결된 전투맵 없음";
  button.onclick=()=>{
    if(button.disabled)return;
    if(overviewEditor)sendSeason7StrategyRequest(key);
    else openSiteBattle(key);
  };
}
function createBattleMap(sourceKey=null){
  if(!HOST_POLICY.canEdit||(sourceKey&&!season7BattleSource(sourceKey)))return;
  const detailSize=sourceKey?80:DEFAULT_BATTLE;
  const coordinates=sourceKey?.split(",").slice(0,2).map(value=>Number(value)+1);
  const zone=coordinates?"구역 "+coordinates.join(", ")+" 전투맵":null;`);
    replace(/const id="battle-"\+Date\.now\(\)\.toString\(36\),source=sourceKey\?S\.cells\[sourceKey\]:null,p=source\?\.poi\?POI_BY\[source\.poi\]:null;/,
      'const id="battle-"+(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10)),source=sourceKey?S.cells[sourceKey]:null,p=source?.poi?POI_BY[source.poi]:null;');
    replace(/const map=\{id,name:p\?`\$\{p\.short\} 전투 준비`:`전투맵 \$\{Object\.keys\(S\.tacticalMaps\)\.length\+1\}`,cols:DEFAULT_BATTLE,rows:DEFAULT_BATTLE,sourceKey:sourceKey\|\|null,owner:source\?\.ally\|\|S\.curAlly,/,
      'const map={id,name:p?`${p.id==="gate"?(source.sub||p.short):p.short} 전투 준비`:(zone||`전투맵 ${Object.keys(S.tacticalMaps).length+1}`),cols:detailSize,rows:detailSize,sourceKey:sourceKey||null,owner:sourceKey?(source?.ally||S.territory[sourceKey]||null):S.curAlly,');
    replace(/S\.tacticalMaps\[id\]=map;if\(sourceKey\)/,
      'if(sourceKey)map.zoom=coarsePointer()?2.8:2;\n  S.tacticalMaps[id]=map;if(sourceKey)');
    replace(/function openSiteBattle\(sourceKey\)\{\s*const c=S\.cells\[sourceKey\]\|\|\{\},id=c\.battleId;\s*if\(id&&S\.tacticalMaps\[id\]\)enterTactical\(id\);else createBattleMap\(sourceKey\);\s*\}/,`function openSiteBattle(sourceKey){
  const key=season7BattleSource(sourceKey);
  if(!key||S.mapMode!=="world")return;
  const id=season7LinkedMapId(key);
  if(!id&&!HOST_POLICY.canEdit)return;
  selKey=key;selWorldLabelId=null;
  if(id)enterTactical(id);else createBattleMap(key);
}`);
    replace(/function deleteBattleMap\(id\)\{/,`function deleteBattleMap(id){
  if(!HOST_POLICY.canEdit)return;`);
    replace(/if\(event\.data\.type==="nxt-tactical-map:configure"\)\{/,
      `if(event.data.type==="nxt-tactical-map:open-selection"){
      if(event.origin===${JSON.stringify(origin)}&&HOST_POLICY.canEdit&&S.mapMode==="world"&&
          !document.body.classList.contains("season7-overview")&&!selWorldLabelId&&event.data.key===selKey)openSiteBattle(selKey);
      return;
    }
    $&`);

    replace(/function enterTactical\(id\)\{\s*if\(!id\|\|!S\.tacticalMaps\[id\]\)return;/,`function enterTactical(id){
  if(!id||!S.tacticalMaps[id])return;
  if(S.mapMode==="world")season7WorldViewport={view:{...S.view},width:W,height:H};`);
    replace(/function exitTactical\(\)\{[^\n]+\}/,`function exitTactical(){
  const sourceKey=season7BattleSource(S.tacticalMaps[S.tacticalKey]?.sourceKey);
  if(sourceKey){selKey=sourceKey;selWorldLabelId=null;S.tool="select";}
  hideTacticalClipMenu();S.mapMode="world";
  const readout=document.getElementById("coordread");
  readout.textContent="칸 —";readout.classList.remove("cursor-active");selTacticalRouteId=null;
  renderTools();renderAssets();renderBattleList();renderInspector();draw();resize();
  const viewport=season7WorldViewport;season7WorldViewport=null;
  if(viewport){
    S.view={...viewport.view,ox:viewport.view.ox+(W-viewport.width)/2,oy:viewport.view.oy+(H-viewport.height)/2};
    season7ReturningToWorld=performance.now()+200;draw();
  }else fit();
  save();
}`);
    replace(/function fit\(\)\{if\(S\.mapMode==="tactical"\)/,
      'function fit(force=false){if(!force&&S.mapMode==="world"&&performance.now()<season7ReturningToWorld){draw();return;}if(S.mapMode==="tactical")');
    replace(/document\.getElementById\("zfit"\)\.onclick=e=>\{e\.preventDefault\(\);e\.stopPropagation\(\);fit\(\);\};/,
      'document.getElementById("zfit").onclick=e=>{e.preventDefault();e.stopPropagation();fit(true);};');
    replace(/function loadExternalState\(data,options\)\{/,`function loadExternalState(data,options){
  season7WorldViewport=null;season7ReturningToWorld=0;`);
    replace(/function resetExternalState\(\)\{/,`function resetExternalState(){
  season7WorldViewport=null;season7ReturningToWorld=0;`);

    replace(/function cellAt\(sx,sy\)\{/,`function season7WorldZoomMinimum(){
  const pad=Math.max(4,Math.min(10,Math.round(Math.min(W,H)*.012)));
  return clamp((Math.min(W,H)-pad*2)/worldW(),.01,.2);
}
function season7WorldReadout(cell,sx,sy){
  const [wx,wy]=toWorld(sx,sy),size=worldW();
  const x=clamp(1+Math.floor(wx/size*COORD_MAX),1,COORD_MAX);
  const y=clamp(COORD_MAX-Math.floor(wy/size*COORD_MAX),1,COORD_MAX);
  document.getElementById("coordread").textContent=\`구역 \${cell.gx+1}, \${cell.gy+1} / X \${x}, Y \${y}\`;
}
function cellAt(sx,sy){`);
    replace(/  if\(!S\.bigMap\)return;\s*const f=e\.deltaY/,'  const f=e.deltaY');
    replace(/clamp\((S\.view\.scale\*f|pinch\.scale\*\(nd\/pinch\.d\)),\.2,5\)/g,
      (match,scale)=>`clamp(${scale},season7WorldZoomMinimum(),5)`);
    replace(/if\(cell\)document\.getElementById\("coordread"\)\.textContent=`전체맵 \$\{cell\.gx\+1\}, \$\{cell\.gy\+1\}`;/,
      'if(cell)season7WorldReadout(cell,sx,sy);');

    replace(/function renderInspector\(\)\{/,`function renderInspector(){
  updateSeason7LinkedBattle();`);
    replace(/window\.dispatchEvent\(new CustomEvent\("nxt-map:host-policy"\)\);/,
      'updateSeason7LinkedBattle();\n      window.dispatchEvent(new CustomEvent("nxt-map:host-policy"));');
    replace(/document\.getElementById\("iEmptyCapture"\)\.onclick=\(\)=>\{if\(!requireAlliance\(\)\)return;/,
      'document.getElementById("iEmptyCapture").onclick=()=>{if(!HOST_POLICY.canEdit||!requireAlliance())return;');
    replace(/document\.getElementById\("iEmptyTactical"\)\.onclick=\(\)=>openSiteBattle\(selKey\);/,
      'const emptyBattle=document.getElementById("iEmptyTactical");emptyBattle.disabled=!linked&&!HOST_POLICY.canEdit;emptyBattle.onclick=()=>openSiteBattle(selKey);');
    replace(/const tacticalBtn=g\("iTactical"\);if\(tacticalBtn\)tacticalBtn\.onclick=\(\)=>openSiteBattle\(selKey\);/,
      'const tacticalBtn=g("iTactical");if(tacticalBtn){tacticalBtn.disabled=!S.tacticalMaps[c.battleId]&&!HOST_POLICY.canEdit;tacticalBtn.onclick=()=>openSiteBattle(selKey);}');
    replace(/const tool=S\.tool;\n  if\(freePan\)/,
      'const tool=HOST_POLICY.canEdit?S.tool:"select";\n  if(freePan)');
    replace(/if\(tool==="select"\)\{selKey=key;renderInspector\(\);draw\(\);\}/,
      'if(tool==="select"){selKey=key;season7WorldReadout(cell,sx,sy);renderInspector();draw();}');
    replace(/selWorldLabelId=worldLabel\.id;selKey=null;worldLabelDrag=\{id:worldLabel\.id,sx,sy,x:worldLabel\.x,y:worldLabel\.y,moved:false\};/,
      'selWorldLabelId=worldLabel.id;selKey=null;if(HOST_POLICY.canEdit)worldLabelDrag={id:worldLabel.id,sx,sy,x:worldLabel.x,y:worldLabel.y,moved:false};');
    replace(/if\(hk&&S\.cells\[hk\]\?\.poi&&S\.cells\[hk\]\.poi!=="supreme"\)/,
      'if(HOST_POLICY.canEdit&&hk&&S.cells[hk]?.poi&&S.cells[hk].poi!=="supreme")');
    replace(/const moved=\{\.\.\.src\};delete moved\.edge;delete moved\.orientation;/,
      'const moved={...src};delete moved.edge;if(src.poi!=="gate")delete moved.orientation;');
    replace(/delete S\.cells\[siteDrag\.key\];S\.cells\[cell\.key\]=moved;selKey=cell\.key;/,
      `const detail=S.tacticalMaps[moved.battleId];if(detail?.sourceKey===siteDrag.key)detail.sourceKey=cell.key;
        delete S.cells[siteDrag.key];S.cells[cell.key]=moved;selKey=cell.key;`);
    replace(/kind==="shelter"\?\(shelterName\?\.trim\(\)\|\|"쉘터"\):""/,
      'kind==="shelter"?(shelterName?.trim().slice(0,30)||"쉘터"):""');
    replace(/function applyTacticalStructureFootprint\(map,st,nextW,nextH,parent=null\)\{/,
      '$&\n  if(st.kind==="shelter")return st;');
    replace(/if\(wi\)wi\.onchange=apply;if\(hi\)hi\.onchange=apply;/,`for(const input of [wi,hi]){
      if(!input)continue;
      if(st.kind==="shelter")input.readOnly=true;
      else input.onchange=apply;
    }`);
    replace(/document\.getElementById\("tX"\)\.onchange=e=>\{st\.x=clamp\(\(\+e\.target\.value\|\|1\)-1,0,map\.cols-st\.w\);commit\(\);renderInspector\(\);\};document\.getElementById\("tY"\)\.onchange=e=>\{st\.y=clamp\(\(\+e\.target\.value\|\|1\)-1,0,map\.rows-st\.h\);commit\(\);renderInspector\(\);\};const del=/,
      `const move=(axis,limit,value)=>{
        const coordinate=clamp(Math.round(+value||1)-1,0,limit);
        if(st.kind==="shelter"&&!tacticalPlacementIsFree(map,{...st,[axis]:coordinate},st.id)){
          toast("다른 시설과 겹칩니다. 비어 있는 3×3 위치를 선택하세요.");
        }else{st[axis]=coordinate;commit();}
        renderInspector();
      };
      document.getElementById("tX").onchange=e=>move("x",map.cols-st.w,e.target.value);
      document.getElementById("tY").onchange=e=>move("y",map.rows-st.h,e.target.value);
      const del=`);
  }
  window.Season7TileDetail={adapt};
})();
