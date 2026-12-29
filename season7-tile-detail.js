/* Season 7 links the world selection to the existing detailed battle editor. */
(()=>{
  'use strict';
  function adapt(replace,origin){
    replace(/<\/head>/,`<style>
      .season7-local #tools #btnSeason7LinkedBattle{display:inline-flex!important;position:sticky;left:0;z-index:2;min-height:44px;white-space:nowrap;background:#202b38}
      .season7-local #tools #btnSeason7LinkedBattle:disabled{cursor:default;color:#a5afbb}
      .season7-local #tools #btnSeason7LinkedBattle[hidden],
      .season7-local.host-view-only :is(#iEmptyCapture,#btnTactical,#btnBattleNew,.battle-del){display:none!important}
      .season7-local .season7-marker-tools{display:flex;align-items:center;gap:4px;position:absolute;top:42px;right:12px;z-index:8;color:#f2eddc;font-size:12px}
      .season7-local .season7-marker-tools:has(details[open]){z-index:20}
      .season7-local .season7-marker-tools select{width:auto;min-height:44px;max-width:48vw;padding:0 6px;border:1px solid #ad9063;border-radius:7px;background:#393327;color:#f4dca8;font:inherit;font-size:16px;font-weight:650;cursor:pointer}
      .season7-local .season7-marker-tools select:focus-visible{outline:2px solid #d8bb82;outline-offset:2px}
      .season7-local .season7-marker-tools [hidden]{display:none!important}
      .season7-local #season7FocusCluster{min-height:44px;padding:0 10px;background:#92ddca;color:#102e28;border:1px solid #bbeade;border-radius:7px;font:inherit;font-weight:750;white-space:nowrap;cursor:pointer}
      .season7-local:not(.season7-overview) #season7FocusCluster,.season7-local[data-mapmode="tactical"] #season7FocusCluster{display:none}
      .season7-local #season7FocusCluster:focus-visible{outline:2px solid #ffe4ac;outline-offset:2px}
      @media(max-width:760px){
        .season7-local.season7-overview #toast{top:auto;bottom:8px;width:max-content;max-width:90%;padding:6px 10px;font-size:12px}
        .season7-local.season7-overview .season7-marker-tools:has(:is(#season7MarkerLevel,#season7MarkerGate,#season7FocusCluster):not([hidden])){top:5px;right:5px}
        .season7-local.season7-overview #stage:has(:is(#season7MarkerGate,#season7FocusCluster):not([hidden])) #coordread{display:none!important}
        .season7-local #season7FocusCluster{padding-inline:7px}
        .season7-local.season7-overview #stage:has(#season7MarkerLevel:not([hidden])) #coordread{
          top:6px!important;left:5px!important;right:auto!important;max-width:calc(100% - 216px);
          white-space:normal;overflow-wrap:anywhere;line-height:1.3;padding:5px;letter-spacing:0
        }
      }
      .season7-local #season7MarkerScale :is(summary,button){display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 9px;border:1px solid #536254;border-radius:7px;background:#2b382f;color:inherit;font:inherit;cursor:pointer}
      .season7-local #season7MarkerScale summary{list-style:none}
      .season7-local #season7MarkerScale summary::-webkit-details-marker{display:none}
      .season7-local #season7MarkerScale[open] summary{border-color:#d8bb82}
      .season7-local .season7-marker-scale-panel{position:absolute;top:calc(100% + 4px);right:0;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) 78px;align-items:center;gap:4px 8px;padding:7px;width:min(248px,calc(100vw - 26px));border:1px solid #536254;border-radius:8px;background:#222d28}
      .season7-local #season7MarkerScale:not([open]) .season7-marker-scale-panel{display:none}
      .season7-local #season7MarkerScaleName{grid-column:1/-1;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
      .season7-local #season7MarkerScaleRange{width:100%;min-width:0;min-height:44px;margin:0;accent-color:#d8bb82}
      .season7-local .season7-scale-value{display:flex;align-items:center;gap:3px;margin:0;color:#d8bb82;font-weight:700}
      .season7-local #season7MarkerScaleNumber{box-sizing:border-box;width:62px;height:44px;padding:0 3px;border-radius:6px;border:1px solid #86907e;background:#17221d;color:#fff1c8;font-size:16px;text-align:center;font-variant-numeric:tabular-nums}
      .season7-local #season7MarkerScaleNumber:invalid{border-color:#e99484}
      .season7-local #season7MarkerScale #season7MarkerScaleApply{border-color:#ad9063;background:#393327;color:#f4dca8}
      .season7-local #season7MarkerScale #season7MarkerScaleAll{grid-column:1/-1;border-color:#669b8e;background:#213f38;color:#c6f6e9}
      .season7-local #season7ScaleGroups{display:grid;grid-column:1/-1;grid-template-columns:1fr 1fr;gap:5px}
      .season7-local #season7ScaleGroups button{padding:0 4px;font-size:12px}
      .season7-local #season7ScaleGroups button[data-here]{border-color:#d8bb82;color:#ffdf99}
      .season7-local .season7-marker-scale-panel{max-height:calc(100vh - 92px);overflow-y:auto;overscroll-behavior:contain}
      .season7-local #season7MarkerScale :is(summary,input,button):focus-visible{outline:2px solid #d8bb82;outline-offset:2px}
      @media(max-width:760px){
        .season7-local .season7-marker-scale-panel{
          grid-template-columns:minmax(0,1fr) 76px auto auto;gap:5px;width:min(355px,calc(100vw - 36px));padding:4px
        }
        .season7-local #season7MarkerScaleName{display:none}
        .season7-local #season7MarkerScale button{min-width:44px;padding-inline:5px;white-space:nowrap}
        .season7-local #season7MarkerScaleNumber{width:58px}
      }
      @media(min-width:480px) and (max-width:760px) and (max-height:320px){
        .season7-local.season7-overview .season7-marker-tools:has(#season7MarkerScale[open]){top:1px}
        .season7-local .season7-marker-scale-panel{
          top:calc(100% + 1px);grid-auto-flow:column;width:min(550px,calc(100vw - 24px));padding:2px
        }
        .season7-local #season7MarkerScale #season7MarkerScaleAll{grid-column:auto}
        .season7-local #season7ScaleGroups{grid-column:1/-1;grid-row:2}
        .season7-local .season7-marker-scale-panel{max-height:calc(100vh - 50px)}
      }
    </style></head>`);
    replace(/(<div class="tools" id="tools">)/,
      '$1\n        <button class="tool-button world-only view-button" id="btnSeason7LinkedBattle" type="button" disabled>구역 선택</button>');
    replace(/(<div class="coordread" id="coordread">칸 —<\/div>)/,`$1
        <div class="season7-marker-tools">
          <button type="button" id="season7FocusCluster" title="모여 있는 시설 확대 / 맞춤으로 복귀" hidden>구간 확대</button>
          <select id="season7MarkerLevel" aria-label="선택한 시설 레벨" hidden></select>
          <select id="season7MarkerGate" aria-label="선택한 관문 종류" hidden></select>
          <details id="season7MarkerScale" hidden>
            <summary>표식 크기</summary>
            <div class="season7-marker-scale-panel">
              <label id="season7MarkerScaleName" for="season7MarkerScaleRange"></label>
              <input id="season7MarkerScaleRange" type="range" min="50" max="160" step="1" value="100" aria-label="표식 크기">
              <label class="season7-scale-value"><input id="season7MarkerScaleNumber" type="number" min="50" max="160" step="1" inputmode="numeric" enterkeyhint="done" required value="100" aria-label="표식 크기 백분율" title="50~160% 정수 입력">%</label>
              <output id="season7MarkerScaleOutput" for="season7MarkerScaleRange season7MarkerScaleNumber" hidden>100%</output>
              <button id="season7MarkerScaleReset" type="button">기본 크기</button>
              <button id="season7MarkerScaleApply" type="button">적용</button>
              <div id="season7ScaleGroups" hidden>
                <button type="button" id="season7ScaleCrowded"></button>
                <button type="button" id="season7ScaleNormal"></button>
              </div>
              <button id="season7MarkerScaleAll" type="button" hidden></button>
            </div>
          </details>
        </div>`);

    replace(/function createBattleMap\(sourceKey=null\)\{/,`let season7WorldViewport=null,season7ReturningToWorld=0;
const season7MarkerLevel=document.getElementById("season7MarkerLevel");
const season7MarkerGate=document.getElementById("season7MarkerGate");
const season7FocusCluster=document.getElementById("season7FocusCluster");
function season7ClusterCenter(markers){
  if(!selKey||selWorldLabelId||S.mapMode!=="world"||!document.body.classList.contains("season7-overview"))return null;
  const site=markers.find(m=>m.key===selKey);
  if(!site)return null;
  // The gate owns the physical crossing. Its storage key can be a corner in another tile.
  const gateKey=site.crossing||site.bank;
  const gate=gateKey?markers.find(m=>m.key===gateKey):
    site.rect.edgeDir&&markers.some(m=>m.bank===site.key)?site:null;
  if(gate)return toWorld(gate.cx,gate.cy);
  if(!site.sharesTile)return null;
  const slot=season7Slot(site,CELL*S.view.scale);
  return toWorld(slot.cx,slot.cy);
}
function season7ClusterScale(){
  return Math.min(5,Math.min(W,H)*.52/CELL);
}
function updateSeason7Focus(markers){
  const show=S.view.scale<season7ClusterScale()*.95&&!!season7ClusterCenter(markers);
  if(season7FocusCluster.hidden===show)season7FocusCluster.hidden=!show;
}
function focusSeason7Cluster(){
  if(season7FocusCluster.hidden||S.mapMode!=="world")return;
  const center=season7ClusterCenter(season7WorldMarkers(toScreen,CELL*S.view.scale));
  if(!center)return;
  const scale=season7ClusterScale();
  S.view.scale=scale;
  S.view.ox=W/2-center[0]*scale;
  S.view.oy=H/2-center[1]*scale;
  draw();season7QueueViewSave();
}
season7FocusCluster.addEventListener("click",focusSeason7Cluster);
const season7MarkerScaleNumber=document.getElementById("season7MarkerScaleNumber");
const season7MarkerScaleMenu=document.getElementById("season7MarkerScale");
const season7MarkerScaleName=document.getElementById("season7MarkerScaleName");
const season7MarkerScaleRange=document.getElementById("season7MarkerScaleRange");
const season7MarkerScaleAll=document.getElementById("season7MarkerScaleAll");
const season7ScaleGroups=document.getElementById("season7ScaleGroups");
const season7ScaleCrowded=document.getElementById("season7ScaleCrowded");
const season7ScaleNormal=document.getElementById("season7ScaleNormal");
const season7MarkerScaleOutput=document.getElementById("season7MarkerScaleOutput");
let season7MarkerScaleTarget=null;
function season7EditableMarker(){
  if(S.mapMode!=="world"||selWorldLabelId||!HOST_POLICY.configured||!HOST_POLICY.workspaceCanEdit||
      HOST_POLICY.season7FacilitiesEditable===false)return null;
  const cell=S.cells[selKey];
  return cell?.poi&&POI_BY[cell.poi]?cell:null;
}
function season7LevelOptions(poi,current,prefix=""){
  const levels=SEASON7_PLACEMENT_LEVELS[poi]||[];
  // Keep older drafts with out-of-range levels readable until an explicit edit.
  const legacy=Number.isInteger(current)&&!levels.includes(current);
  return (legacy?[current,...levels]:levels).map(value=>
    '<option value="'+value+'"'+(value===current?' selected':'')+(levels.includes(value)?'':' disabled')+'>'+
    prefix+'Lv.'+value+'</option>').join("");
}
function season7LevelField(id,poi,current){
  return '<div class="field"><label for="'+id+'">시설 레벨</label><select id="'+id+'">'+
    season7LevelOptions(poi,current)+'</select></div>';
}
function season7SetLevel(item,value){
  const poi=item.poi||item.kind,level=Number(value);
  if(!HOST_POLICY.configured||!HOST_POLICY.workspaceCanEdit||HOST_POLICY.season7FacilitiesEditable===false||
      !SEASON7_PLACEMENT_LEVELS[poi]?.includes(level)||item.lvl===level)return;
  if(S.mapMode==="world"){
    if(item!==season7EditableMarker())return;
    const map=S.tacticalMaps[item.battleId];
    const main=map?.sourceKey===selKey&&map.structures?.find(st=>st.main&&st.kind===poi);
    if(main)main.lvl=level;
  }else{
    const map=S.tacticalMaps[S.tacticalKey];
    if(!HOST_POLICY.canEdit||item.id!==selTacticalId||!map?.structures.includes(item))return;
    const source=battleParent(map);
    if(item.main&&source?.poi===poi)source.lvl=level;
  }
  item.lvl=level;
  // A quick correction must undo separately from the placement or next edit.
  historyLastRecordAt=0;
  commit();
  historyLastRecordAt=0;
  renderPoints();renderInspector();
  toast(POI_BY[poi].name+" Lv."+level+" 적용");
}
season7MarkerLevel.addEventListener("change",()=>{
  const cell=season7EditableMarker();
  if(season7MarkerLevel.hidden||!cell||season7MarkerScaleTarget?.cell!==cell||season7MarkerScaleTarget.key!==selKey)return;
  season7SetLevel(cell,season7MarkerLevel.value);
  updateSeason7MarkerScale();
});
season7MarkerGate.addEventListener("change",()=>{
  const cell=season7EditableMarker(),sub=season7MarkerGate.value;
  if(season7MarkerGate.hidden||cell?.poi!=="gate"||season7MarkerScaleTarget?.cell!==cell||
     season7MarkerScaleTarget.key!==selKey||!POI_BY.gate.sub.includes(sub)||cell.sub===sub)return;
  cell.sub=sub;
  historyLastRecordAt=0;commit();historyLastRecordAt=0;
  renderInspector();renderBattleList();renderPoints();
  toast(sub+" 적용");
});
function season7ShowMarkerScale(percent){
  season7MarkerScaleRange.value=String(percent);
  season7MarkerScaleNumber.value=String(percent);
  season7MarkerScaleOutput.value=percent+"%";
}
function clearSeason7MarkerScalePreview(){
  if(!season7FacilityScalePreview)return;
  season7FacilityScalePreview=null;
  draw();
}
function closeSeason7MarkerScale(){
  season7MarkerScaleMenu.open=false;
  clearSeason7MarkerScalePreview();
}
// Use the saved layout, not the current zoom, preview size or paint layer.
function season7CrowdedSites(){
  const tiles=new Map(),crowded=new Set(),corners=[];
  for(const [key,item] of Object.entries(S.cells)){
    if(!item.poi)continue;
    const [x,y,slot]=key.split(',');
    if(slot==='v'&&item.poi==='season7_crystal'){corners.push([Number(x),Number(y),item]);continue;}
    if(item.poi==='gate'||slot==='v')continue;
    const tile=x+','+y;
    if(!tiles.has(tile))tiles.set(tile,[]);
    tiles.get(tile).push(item);
  }
  for(const group of tiles.values())if(group.length>1)for(const site of group)crowded.add(site);
  for(const [x,y,crystal] of corners){
    for(const col of [x-1,x])for(const row of [y-1,y]){
      for(const site of tiles.get(col+','+row)||[]){
        if(!season7IsPointFacility(site))continue;
        crowded.add(crystal);crowded.add(site);
      }
    }
  }
  return crowded;
}
function season7ScaleGroup(cell,scope){
  const subtype=item=>item.sub||POI_BY.gate.sub[0];
  const crowded=typeof scope==='string'?season7CrowdedSites():null;
  return Object.values(S.cells).filter(other=>other.poi===cell.poi&&
    (!crowded||crowded.has(other)===(scope==='crowded'))&&
    (cell.poi!=="gate"||subtype(other)===subtype(cell)));
}
function updateSeason7MarkerScale(){
  const cell=season7EditableMarker(),overview=document.body.classList.contains("season7-overview");
  if(season7MarkerScaleTarget?.cell!==cell||season7MarkerScaleTarget?.key!==selKey||season7MarkerScaleTarget?.overview!==overview){
    if(season7MarkerScaleTarget)closeSeason7MarkerScale();
    season7MarkerScaleTarget=cell?{cell,key:selKey,overview}:null;
  }
  season7MarkerScaleMenu.hidden=!cell;
  season7MarkerLevel.hidden=!cell||!overview||!SEASON7_PLACEMENT_LEVELS[cell.poi]?.length;
  season7MarkerGate.hidden=!overview||cell?.poi!=="gate";
  if(!cell)return;
  if(!season7MarkerGate.hidden){
    if(!season7MarkerGate.options.length)season7MarkerGate.replaceChildren(...POI_BY.gate.sub.map(name=>new Option(name,name)));
    season7MarkerGate.value=cell.sub||POI_BY.gate.sub[0];
  }
  if(!season7MarkerLevel.hidden){
    const shortName=cell.poi==="season7_crystal"?"크리스털":POI_BY[cell.poi].short;
    if(season7MarkerLevel.dataset.poi!==cell.poi||Number(season7MarkerLevel.value)!==cell.lvl){
      season7MarkerLevel.dataset.poi=cell.poi;
      season7MarkerLevel.innerHTML=season7LevelOptions(cell.poi,cell.lvl,shortName+" ");
      season7MarkerLevel.setAttribute("aria-label","선택한 "+POI_BY[cell.poi].name+" 레벨");
    }
  }
  const name=(cell.poi==="gate"&&cell.sub)||POI_BY[cell.poi].name;
  if(season7MarkerScaleName.textContent!==name){
    season7MarkerScaleName.textContent=name;
    season7MarkerScaleRange.setAttribute("aria-label",name+" 표식 크기");
  }
  if(season7MarkerScaleMenu.open){
    const group=season7ScaleGroup(cell),count=group.length;
    const crowded=season7CrowdedSites(),n=group.filter(item=>crowded.has(item)).length;
    season7ScaleGroups.hidden=!n||n===count;
    if(!season7ScaleGroups.hidden){
      season7ScaleCrowded.textContent="겹침 "+n+"개 적용";
      season7ScaleNormal.textContent="일반 "+(count-n)+"개 적용";
      season7ScaleCrowded.toggleAttribute("data-here",crowded.has(cell));
      season7ScaleNormal.toggleAttribute("data-here",!crowded.has(cell));
    }
    season7MarkerScaleAll.hidden=count<2;
    const text=name+" "+count+"개 모두 적용";
    if(season7MarkerScaleAll.textContent!==text)season7MarkerScaleAll.textContent=text;
  }
  if(!season7FacilityScalePreview)season7ShowMarkerScale(season7FacilityScalePercent(cell));
}
function activeSeason7MarkerScale(){
  const cell=season7EditableMarker();
  return season7MarkerScaleMenu.open&&cell&&season7MarkerScaleTarget?.cell===cell&&season7MarkerScaleTarget.key===selKey?cell:null;
}
function saveSeason7MarkerScale(percent,all=false){
  const cell=activeSeason7MarkerScale();
  if(!cell||!Number.isInteger(percent)||percent<50||percent>season7MaxScale)return;
  const group=all?season7ScaleGroup(cell,all):[cell],hadPreview=!!season7FacilityScalePreview;
  season7FacilityScalePreview=null;
  season7ShowMarkerScale(percent);
  let changed=false;
  for(const item of group){
    const next=percent===season7DefaultScale(item)?undefined:percent;
    if(item.markerScale===next)continue;
    if(next===undefined)delete item.markerScale;
    else item.markerScale=next;
    changed=true;
  }
  if(!changed){if(hadPreview)draw();if(all)toast("이미 모두 "+percent+"%입니다.");return;}
  historyLastRecordAt=0;commit();historyLastRecordAt=0;
  const members=new Set(group);
  const limited=season7WorldMarkers(toScreen,CELL*S.view.scale).filter(m=>members.has(m.cell)&&m.scaleLimited).length;
  if(all)toast(group.length+"개에 "+percent+"% 적용"+(limited?" / "+limited+"개는 주변 공간에 맞춰 표시":""));
  else if(limited)toast("칸 경계와 주변 시설에 맞춰 표시 크기를 제한했습니다.");
}
function previewSeason7MarkerScale(percent){
  if(!activeSeason7MarkerScale())return;
  season7FacilityScalePreview={key:selKey,percent};
  season7ShowMarkerScale(percent);
  draw();
}
function applySeason7ScaleNumber(all=false){
  const cell=activeSeason7MarkerScale();
  if(!cell)return;
  if(!season7MarkerScaleNumber.validity.valid){
    clearSeason7MarkerScalePreview();
    season7ShowMarkerScale(season7FacilityScalePercent(cell));
    toast("50~"+season7MaxScale+" 사이의 정수를 입력해 주세요.");
    return;
  }
  saveSeason7MarkerScale(season7MarkerScaleNumber.valueAsNumber,all);
}
season7MarkerScaleNumber.addEventListener("focus",()=>season7MarkerScaleNumber.select());
season7MarkerScaleNumber.addEventListener("input",()=>{
  if(season7MarkerScaleNumber.validity.valid)previewSeason7MarkerScale(season7MarkerScaleNumber.valueAsNumber);
  else clearSeason7MarkerScalePreview();
});
season7MarkerScaleNumber.addEventListener("keydown",event=>{
  if(event.key==="Enter"){event.preventDefault();applySeason7ScaleNumber();season7MarkerScaleNumber.select();}
});
// Defer a mixed group's slider until the user picks the scope. Touch browsers
// can blur an input without focusing the button that was tapped.
for(const field of [season7MarkerScaleNumber,season7MarkerScaleRange]){
  field.addEventListener("blur",event=>{
    if(event.relatedTarget&& !season7MarkerScaleMenu.contains(event.relatedTarget)&&season7FacilityScalePreview)applySeason7ScaleNumber();
  });
}
document.getElementById("season7MarkerScaleApply").addEventListener("click",()=>applySeason7ScaleNumber());
season7MarkerScaleAll.addEventListener("click",()=>applySeason7ScaleNumber(true));
season7ScaleCrowded.addEventListener("click",()=>applySeason7ScaleNumber("crowded"));
season7ScaleNormal.addEventListener("click",()=>applySeason7ScaleNumber("normal"));
season7MarkerScaleRange.addEventListener("input",()=>previewSeason7MarkerScale(season7MarkerScaleRange.valueAsNumber));
season7MarkerScaleRange.addEventListener("change",()=>{
  if(season7ScaleGroups.hidden)saveSeason7MarkerScale(Number(season7MarkerScaleRange.value));
});
document.getElementById("season7MarkerScaleReset").addEventListener("click",()=>{
  const cell=activeSeason7MarkerScale();
  if(cell)saveSeason7MarkerScale(season7DefaultScale(cell));
});
for(const type of ["pointerdown","pointermove","pointerup","pointercancel","dblclick","wheel","keydown"]){
  season7FocusCluster.addEventListener(type,event=>event.stopPropagation());
  season7MarkerScaleMenu.addEventListener(type,event=>event.stopPropagation());
  season7MarkerLevel.addEventListener(type,event=>event.stopPropagation());
  season7MarkerGate.addEventListener(type,event=>event.stopPropagation());
}
season7MarkerScaleRange.addEventListener("pointercancel",()=>{
  clearSeason7MarkerScalePreview();updateSeason7MarkerScale();
});
season7MarkerScaleMenu.addEventListener("toggle",()=>{
  if(!season7MarkerScaleMenu.open)clearSeason7MarkerScalePreview();
  updateSeason7MarkerScale();
});
document.addEventListener("pointerdown",event=>{
  if(season7MarkerScaleMenu.open){
    const outside=!season7MarkerScaleMenu.contains(event.target);
    if((outside||event.target.closest("#season7MarkerScale > summary"))&&season7FacilityScalePreview)applySeason7ScaleNumber();
    if(outside)closeSeason7MarkerScale();
  }
},true);
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape"||!season7MarkerScaleMenu.open)return;
  event.preventDefault();event.stopPropagation();
  closeSeason7MarkerScale();season7MarkerScaleMenu.querySelector("summary").focus();
},true);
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
  updateSeason7GateReadout();
  updateSeason7MarkerScale();
  const button=document.getElementById("btnSeason7LinkedBattle");
  const key=selWorldLabelId?null:season7BattleSource(selKey);
  const linked=season7LinkedMapId(key);
  const overviewEditor=HOST_POLICY.configured&&HOST_POLICY.workspaceCanEdit&&HOST_POLICY.season7FacilitiesEditable!==false&&document.body.classList.contains("season7-overview");
  button.hidden=S.mapMode!=="world";
  button.disabled=!key||(!linked&&!HOST_POLICY.canEdit&&!overviewEditor);
  button.textContent=!key?"구역 선택":overviewEditor?"구역 열기":linked?"전투맵 열기":HOST_POLICY.canEdit?"전투맵 만들기":"연결 없음";
  button.onclick=()=>{
    if(button.disabled)return;
    if(overviewEditor)sendSeason7StrategyRequest(key);
    else openSiteBattle(key);
  };
}
let season7NewBattle=null;
function createBattleMap(sourceKey=null){
  if(!HOST_POLICY.canEdit||(sourceKey&&!season7BattleSource(sourceKey)))return;
  const detailSize=sourceKey?80:DEFAULT_BATTLE;
  const coordinates=sourceKey?.split(",").slice(0,2).map(value=>Number(value)+1);
  const zone=coordinates?"구역 "+coordinates.join(", ")+" 전투맵":null;`);
    replace(/const id="battle-"\+Date\.now\(\)\.toString\(36\),source=sourceKey\?S\.cells\[sourceKey\]:null,p=source\?\.poi\?POI_BY\[source\.poi\]:null;/,
      'const id="battle-"+(crypto.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,10)),source=sourceKey?S.cells[sourceKey]:null,p=source?.poi?POI_BY[source.poi]:null;');
    replace(/const map=\{id,name:p\?`\$\{p\.short\} 전투 준비`:`전투맵 \$\{Object\.keys\(S\.tacticalMaps\)\.length\+1\}`,cols:DEFAULT_BATTLE,rows:DEFAULT_BATTLE,sourceKey:sourceKey\|\|null,owner:source\?\.ally\|\|S\.curAlly,/,
      'const map={id,name:p?`${p.id==="gate"?(source.sub||p.short):p.short} 전투 준비`:(zone||`전투맵 ${Object.keys(S.tacticalMaps).length+1}`),cols:detailSize,rows:detailSize,sourceKey:sourceKey||null,owner:sourceKey?(source?.ally||S.territory[sourceKey]||null):S.curAlly,');
    // Frame a newly linked building once. A one-cell extractor needs more
    // zoom than a nine-cell core, but neither should change its footprint.
    replace(/S\.tacticalMaps\[id\]=map;if\(sourceKey\)/,`if(sourceKey){
    const size=p?.tacticalSize||7;
    const opening=season7FieldGate(map,source);
    const span=opening?Math.max(opening.width,opening.depth):Math.max(+source?.battleW||size,+source?.battleH||size);
    map.zoom=p?clamp((coarsePointer()?24:19)/span,1,12):(coarsePointer()?2.8:2);
    if(p)season7NewBattle=map;
  }
  $&`);
    replace(/  const centerX=W\/2\+map\.panX,centerY=\(H\+top\)\/2\+map\.panY,/,`  if(map===season7NewBattle){
    season7NewBattle=null;
    const main=map.structures.find(st=>st.main);
    if(main){
      map.panX=(cols/2-main.x-main.w/2)*tc;
      map.panY=(rows/2-main.y-main.h/2)*tc;
    }
  }
$&`);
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
  closeSeason7MarkerScale();
  season7WorldViewport=null;season7ReturningToWorld=0;`);
    replace(/function resetExternalState\(\)\{/,`function resetExternalState(){
  closeSeason7MarkerScale();
  season7WorldViewport=null;season7ReturningToWorld=0;`);

    // Apply only to this season's copy of the embedded editor. Keep the
    // left/top edges inclusive across overview, battle and border tools.
    replace(/const gx=Math\.floor\(wx\/CELL\),gy=Math\.floor\(wy\/CELL\);/,
      'const gx=season7GridFloor(wx/CELL),gy=season7GridFloor(wy/CELL);');
    replace(/const tx=Math\.floor\(\(sx-l\.x\)\/l\.cell\),ty=Math\.floor\(\(sy-l\.y\)\/l\.cell\);/,
      `const tx=season7GridFloor((sx-l.x)/l.cell),ty=season7GridFloor((sy-l.y)/l.cell);
  if(tx>=Math.round(l.w/l.cell)||ty>=Math.round(l.h/l.cell))return null;`);
    replace(/Math\.floor\((gx|gy)\)/g,'season7GridFloor($1)');
    replace(/function cellCoord\(gx,gy\)\{[^\n]+\}/,
      'function cellCoord(gx,gy){return season7GameCoordinates(gx+.5,gy+.5);}');
    replace(/function cellAt\(sx,sy\)\{/,`function season7GridFloor(value){
  // A grid line can become e.g. 264 / 8.8 = 29.999999999999996.
  // Only correct floating point noise, never round to a whole CSS pixel.
  const line=Math.round(value);
  return line>0&&Math.abs(value-line)<=16*Number.EPSILON*line ? line : Math.floor(value);
}
function season7GameCoordinates(gx,gy){
  const x=clamp(1+season7GridFloor(gx/GRID*COORD_MAX),1,COORD_MAX);
  const y=clamp(COORD_MAX-season7GridFloor(gy/GRID*COORD_MAX),1,COORD_MAX);
  return [x,y];
}
function season7WorldZoomMinimum(){
  const pad=Math.max(4,Math.min(10,Math.round(Math.min(W,H)*.012)));
  return clamp((Math.min(W,H)-pad*2)/worldW(),.01,.2);
}
function season7WorldReadout(cell,sx,sy){
  const readout=document.getElementById("coordread");
  if(updateSeason7GateReadout(readout))return;
  const [wx,wy]=toWorld(sx,sy);
  const [x,y]=season7GameCoordinates(wx/CELL,wy/CELL);
  readout.textContent=\`구역 \${cell.gx+1}, \${cell.gy+1} / X \${x}, Y \${y}\`;
}
function updateSeason7GateReadout(readout=document.getElementById("coordread")){
  const selected=S.mapMode==="world"&&!selWorldLabelId?S.cells[selKey]:null;
  if(selected?.poi==="gate"){
    const name=selected.sub||POI_BY.gate.name;
    if(readout.textContent!==name)readout.textContent=name;
    if(readout.dataset.season7Gate!==name)readout.dataset.season7Gate=name;
    return true;
  }
  if(readout.dataset.season7Gate){
    if(readout.textContent===readout.dataset.season7Gate)readout.textContent="칸 —";
    delete readout.dataset.season7Gate;
  }
  return false;
}
function cellAt(sx,sy){`);
    replace(/  if\(!S\.bigMap\)return;\s*const f=e\.deltaY/,'  const f=e.deltaY');
    replace(/clamp\((S\.view\.scale\*f|pinch\.scale\*\(nd\/pinch\.d\)),\.2,5\)/g,
      (match,scale)=>`clamp(${scale},season7WorldZoomMinimum(),5)`);
    replace(/if\(cell\)document\.getElementById\("coordread"\)\.textContent=`전체맵 \$\{cell\.gx\+1\}, \$\{cell\.gy\+1\}`;/,
      'if(cell)season7WorldReadout(cell,sx,sy);');

    replace(/  if\(p\.levelMode==="fixed"\)levelHtml=/,
      '  if(SEASON7_PLACEMENT_LEVELS[c.poi]?.length)levelHtml=season7LevelField("iLvl",c.poi,c.lvl);\n  else if(p.levelMode==="fixed")levelHtml=');
    replace(/const lvl=g\("iLvl"\);if\(lvl&&!lvl\.disabled\)lvl\.onchange=e=>\{/,
      '$&\n    if(SEASON7_PLACEMENT_LEVELS[c.poi]?.length){if(HOST_POLICY.canEdit)season7SetLevel(c,e.target.value);return;}');
    replace(/else if\(sp\?\.sub\)stLevelHtml=/,
      'else if(SEASON7_PLACEMENT_LEVELS[st.kind]?.length)stLevelHtml=season7LevelField("tLevel",st.kind,st.lvl);\n    $&');
    replace(/if\(level\)level\.onchange=e=>\{st\.lvl=/,
      'if(level)level.onchange=e=>{if(SEASON7_PLACEMENT_LEVELS[st.kind]?.length){season7SetLevel(st,e.target.value);return;}st.lvl=');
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
      'if(HOST_POLICY.canEdit&&hk&&S.cells[hk]?.poi&&!["supreme","gate"].includes(S.cells[hk].poi))');
    // Moving a marker must never detach a water crossing or an existing linked battle.
    replace(/if\(cell&&src&&cell\.key!==siteDrag\.key&&!\(S\.cells\[cell\.key\]&&S\.cells\[cell\.key\]\.poi\)\)\{/,
      'if(cell&&cell.key!==siteDrag.key&&S.cells[cell.key]?.battleId){toast("이미 전투맵이 연결된 구역입니다.");}\n      else $&');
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
        if(st.kind!=="marker"&&season7GateConflict(season7FieldGate(map),{...st,[axis]:coordinate})){
          toast("관문과 겹쳐 이동하지 않았습니다.");
        }else if(st.kind==="shelter"&&!tacticalPlacementIsFree(map,{...st,[axis]:coordinate},st.id)){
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
