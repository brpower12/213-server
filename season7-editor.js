/* Season 7 adapter for the existing strategy drawing engine. */
(()=>{
  'use strict';
  const overviewTab=document.getElementById('season7OverviewTab');
  const editorTab=document.getElementById('season7EditorTab');
  const editorPane=document.getElementById('season7EditorPane');
  const alliancePicker=document.getElementById('season7WorkspaceAlliance');
  const status=document.getElementById('season7EditorStatus');
  const legend=document.getElementById('season7TerritoryLegend');
  const previousPlanButton=document.getElementById('season7PreviousPlanExport');
  const arrowDraw=document.getElementById('season7ArrowDraw');
  const quickArrow=document.getElementById('season7QuickArrow');
  const arrowMenu=document.getElementById('season7ArrowMenu');
  const arrowChoices=document.getElementById('season7ArrowChoices');
  const arrowTitle=document.getElementById('season7ArrowTitle');
  const arrowDone=document.getElementById('season7ArrowDone');
  let editingArrow=null;
  const arrowErase=document.getElementById('season7ArrowErase');
  const eraseMenu=document.getElementById('season7EraseMenu');
  const markErase=document.getElementById('season7MarkErase');
  const resetLand=document.getElementById('season7TerritoryReset');
  const facilityErase=document.getElementById('season7FacilityErase');
  const facilityLock=document.getElementById('season7FacilityLock');
  const gatePanel=document.getElementById('season7GatePanel');
  const gateBack=document.getElementById('season7GateBack');
  const gateDirection=document.getElementById('season7GateDirection');
  const gateRotate=document.getElementById('season7GateRotate');
  const paint=Object.fromEntries(['Controls','Menu','Toggle','ToggleText','Current','Alliance','Swatches','Color','Name','Rename','Erase','Status'].map(key=>[
    key.toLowerCase(),document.getElementById('season7Paint'+key)
  ]));
  const place=Object.fromEntries(['Controls','Menu','Panel','Choices','Gate','LevelLabel','Level','Finish','Status'].map(key=>[
    key.toLowerCase(),document.getElementById('season7Facility'+key)
  ]));
  const placementSummary=place.menu.querySelector('summary');
  const waterTools=new Map(Array.from(document.querySelectorAll('.season7-water-tools button,.season7-erase-panel [data-season7-poi]'),
    button=>[button.dataset.season7Poi,button]));
  const sharedUI=Object.fromEntries(['Menu','Status','Projects','Open','Reload','Personal','Save','Name','Create','CreateRow'].map(key=>[
    key.toLowerCase(),document.getElementById('season7Shared'+key)
  ]));
  const publicOpen=document.getElementById('season7PublicOpen');
  const savePng=document.getElementById('season7SavePng');
  const publicPublish=document.getElementById('season7PublicPublish');
  const files=Object.fromEntries(['CancelPublish','Backup','Import','Previous','Reopen','BackupInput','DraftInfo','RemoteList',
    'LocalRecords','LocalSave','LocalDate','LocalFiles','LocalList','LocalOpen','LocalDelete','DailyView','ShareDate','ShareHint',
    'Today','BaseOptions','PublishHint','AstHint','AstRecordOptions','AstRecordMarks'].map(id=>[
    id,document.getElementById('season7'+id)
  ]));
  const astPublish=document.getElementById('season7AstPublish');
  const astTools=document.getElementById('season7AstTools');
  const astRecord=document.getElementById('season7AstRecord');
  const astTogether=document.getElementById('season7AstTogether');
  const astMarks=document.getElementById('season7AstMarks');
  const progressUI=Object.fromEntries(['List','Open','Date','CreateRow','Create','Save'].map(key=>[
    key.toLowerCase(),document.getElementById('season7Progress'+key)
  ]));
  const progress=window.Season7Progress;
  const diameter=document.getElementById('season7PlanDiameter');
  let editingPlan=null;
  let newMarkColors={},editMarkColors=null;
  const inks=Object.fromEntries(['NameColors','NameTeam','NameColor','NameBg','NameReset','NameAuto','NameAll','NamePreview','NameWarning',
    'PlanColors','PlanColor','PlanTextColor','PlanBg','PlanFollow','PlanReset','PlanAuto','PlanPreview','PlanWarning'].map(id=>[
    id,document.getElementById('season7'+id)
  ]));
  const plan=Object.fromEntries(['PlanTools','PlanTeam','PlanText','PlanKind','PlanSize','PlanPlace','PlanErase','PlanWidth','PlanDateRow','PlanDate','PlanEdit','PlanDelete','PlanCancel','PlanTip','TerritoryStyle','NameSize'].map(id=>[
    id,document.getElementById('season7'+id)
  ]));
  let frame=document.getElementById('season7EditorFrame');
  if(!frame)return;

  const origin=location.origin;
  const grid=20;
  const cell=44;
  const maxDraftLength=2*1024*1024;
  const alliances=['NXT','AST'];
  const storageKey=(owner,alliance)=>`${alliance.toLowerCase()}-213-season7-editor-v1:${encodeURIComponent(owner)}`;
  const preferenceKey=owner=>`213-season7-alliance:${encodeURIComponent(owner)}`;
  const authorized=()=>deviceStatus==='approved'&&!!getEditor()&&canView('tactical');
  const active=()=>window.activeStrategyTool==='season'&&document.getElementById('view-tactical').classList.contains('active');
  const sessionCurrent=()=>session&&authorized()&&session.owner===getEditor()&&session.alliance===selectedAlliance;
  const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
  const validState=state=>record(state)&&record(state.cells);
  const color=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value);
  const sharedApi=window.Season7SharedApi?.create({
    identity:()=>authorized()&&sb?{name:getEditor(),device:getDeviceId()}:null,
    rpc:(method,args)=>tacticalRpcWithTimeout(method,args,10000),
  });
  const sharedReason='season7-shared-snapshot';
  const addAllianceOption=':add-alliance';
  const oldColorLabels=new Map([
    ['1번 빨강','빨강'],['1번 산호색','빨강'],['2번 노란색','노랑'],['3번 보라색','보라'],['4번 녹색','녹색'],
  ]);
  const paintTeamName=team=>/^season7-faction-[1-4]$/.test(team.id)?oldColorLabels.get(team.name)||team.name:team.name;
  const {season7Grouped,season7TeamStyle,season7Swatch,season7PatternNames,season7PatternSwatch,season7Luminance,season7AutoInk}=window.Season7Display;
  const paintPeers=document.getElementById('season7PaintPeers');
  const patterns=document.getElementById('season7PaintPatterns');
  const patternField=document.getElementById('season7PatternField');
  const patternLabel=document.getElementById('season7PatternLabel');
  const patternState=document.getElementById('season7PatternState');
  const patternNotice=document.getElementById('season7PatternNotice');
  const addTeam=document.getElementById('season7PaintAdd');
  const secondFaction=document.getElementById('season7FactionTwo');
  const addRow=document.getElementById('season7PaintAddRow');
  const newTeam=document.getElementById('season7PaintNewName');
  const newLabel=document.getElementById('season7PaintNewLabel');
  const createTeam=document.getElementById('season7PaintCreate');
  const mark=window.Season7Display.watermarkControl({current:()=>sessionCurrent()&&active()?session:null,send});
  const fieldGate=window.Season7FieldGate.controls(send);
  let session=null, geography=null, snapshotSeq=0, strategyEditing=false;
  let selectedAlliance='NXT', selectionOwner='';
  let paintMode='',paintAlliance='',paintRoster=[],placementKind='',placementGate='',placementRequest=0;
  const placementLevels=new Map();

  async function loadGeography(){
    if(geography)return geography;
    const {extent,provinceBands,outerDivisions,landmarks,factions,facilityCatalog,gateOrder,factionGuide}=await import('./season7-map/geography.js?v=20261214-3');
    if(extent.max!==1599)throw new Error('Season 7 extent changed');
    const walls={};
    const width=extent.max-extent.min+1;
    const lattice=point=>[
      Math.round((point.x-extent.min+.5)/width*grid),
      grid-Math.round((point.y-extent.min+.5)/width*grid)
    ];
    const waterwayPaths=[...provinceBands.map(({points})=>[...points,points[0]]),...outerDivisions].map(points=>points.map(lattice));
    for(const points of waterwayPaths){
      let [x,y]=points[0];
      for(const [endX,endY] of points.slice(1)){
        while(x!==endX){
          const next=x+Math.sign(endX-x);
          walls[`h,${Math.min(x,next)},${y}`]='mountain';x=next;
        }
        while(y!==endY){
          const next=y+Math.sign(endY-y);
          walls[`v,${x},${Math.min(y,next)}`]='mountain';y=next;
        }
      }
    }
    const palette=[
      {no:1,name:'빨강',color:factions.coral.fill},
      {no:2,name:'노랑',color:factions.yellow.fill},
      {no:3,name:'보라',color:factions.violet.fill},
      {no:4,name:'녹색',color:factions.green.fill},
      {no:5,name:'파랑',color:'#4f90d2'},
      {no:6,name:'주황',color:'#e19436'},
      {no:7,name:'민트',color:'#30c9c3'},
      {no:8,name:'분홍',color:'#ee76a2'},
    ];
    const allies=palette.map(({no,name,color})=>({id:`season7-faction-${no}`,name,color}));
    const core=landmarks.find(landmark=>landmark.id==='ark');
    const cells=window.Season7World.seedCells({extent,grid,landmarks,facilityCatalog});
    for(const item of Object.values(cells))if(item.edge)delete walls[item.edge];
    const worldLabels=core&&!Object.values(cells).some(item=>item.poi==='supreme')?[{
      id:'season7-ark-label',text:core.name,x:(core.x-extent.min+.5)/width*grid*cell,
      y:(1-(core.y-extent.min+.5)/width)*grid*cell,size:16,color:'#ffdf97',ally:null
    }]:[];
    const catalog=new Map(facilityCatalog.map(item=>[item.id,item]));
    const names=new Map(facilityCatalog.map(({id,name})=>[id,name]));
    const facilityNames={home:names.get('camp-hq'),supreme:names.get('ark-core'),fort:names.get('turret'),
      market:names.get('trade-post'),outpost_faction:names.get('camp-outpost')};
    const gateStyles={
      'camp-pass-i':['#315f55','#77cbb6','I'],'camp-pass-ii':['#416050','#96c797','II'],
      'camp-pass-iii':['#6b5934','#e5c36a','III'],'dispute-pass':['#6e3a43','#e58a94','분'],
      'battle-pass':['#6c4a3c','#ed9a70','격'],'expedition-pass':['#36546c','#7fb2d6','원'],
      'forbidden-pass':['#57416f','#b49add','금'],
    };
    const gates=Object.fromEntries(gateOrder.map(id=>{
      const [fill,edge,code]=gateStyles[id];
      return [names.get(id),{fill,edge,code,symbol:''}];
    }));
    const placementTools=[
      ['outpost_faction','camp-outpost',[]],['outpost',null,[2,3,4,5,6]],
      ['gate',gateOrder[0],[]],['season7_crystal','crystal-extractor',[1,2,3,4,5,6]],
      ['home','camp-hq',[]],['market','trade-post',[1,2,3]],['supreme','ark-core',[]],
      ['fort','turret',[3,4,5]],['pass',null,[]],
    ].map(([poi,id,levels])=>({poi,levels,
      name:poi==='gate'?'관문':catalog.get(id)?.name||({outpost:'초소',pass:'샛길'})[poi],
      description:catalog.get(id)?.description||({outpost:'초소를 한 곳 점령한 뒤 소속 진영의 영지와 인접한 초소를 공격해 영지를 넓힐 수 있습니다.',pass:'수로 가운데에 짧은 통행로를 표시합니다.'})[poi],
    }));
    geography={walls,waterwayPaths,palette,allies,cells,worldLabels,facilityNames,gates,placementTools,crystalName:names.get('crystal-extractor')};
    place.gate.replaceChildren(...Object.entries(gates).map(([name,variant])=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=name;button.dataset.season7Gate=name;
      button.style.setProperty('--gate-accent',variant.edge);
      return button;
    }));
    gateDirection.replaceChildren(...[['auto','수로에 자동 정렬'],['horizontal','가로 ↔'],['vertical','세로 ↕'],['rising','대각선 ↗'],['falling','대각선 ↘']]
      .map(([value,label])=>new Option(label,value)));
    renderPlacementLevel();
    place.levellabel.hidden=false;
    renderPlacementChoices();
    const guide=document.getElementById('season7FactionGuide');
    guide.replaceChildren(...factionGuide.map(({id,number,direction,animal})=>{
      const item=document.createElement('li'),swatch=document.createElement('i');
      swatch.style.backgroundColor=factions[id].fill;swatch.setAttribute('aria-hidden','true');
      item.append(swatch,document.createTextNode(`${number}번 ${palette.find(item=>item.no===number).name} / ${direction} / ${animal}`));
      return item;
    }));
    document.getElementById('season7FacilityGuide').replaceChildren(...placementTools
      .filter(({poi})=>poi!=='pass').flatMap(({name,description})=>{
        const label=document.createElement('dt'),role=document.createElement('dd');
        label.textContent=name;role.textContent=description;
        return [label,role];
      }));
    paint.color.replaceChildren(new Option('기존 색상',''),...palette.map(({name,color:swatch})=>new Option(name,swatch)));
    paint.color.options[0].disabled=true;
    paint.swatches.replaceChildren(...palette.map(({name,color:swatch})=>{
      const button=document.createElement('button'),label=document.createElement('span'),assigned=document.createElement('small');
      button.type='button';button.dataset.season7Color=swatch;
      label.textContent=name;button.append(label,assigned);
      button.style.setProperty('--season7-swatch',swatch);
      return button;
    }));
    return geography;
  }

  function instanceHtml(source,seed,nonce,alliance){
    // All substitutions are made on the Season 7 copy, before any scripts run.
    const replace=(pattern,replacement)=>{
      if(!source.match(pattern))throw new Error('Season 7 editor source changed');
      source=source.replace(pattern,replacement);
    };
    const css=`
      .season7-local #workspaceBlock,body.season7-local .app .topbar-actions :is(#btnPublishTop,#btnLoadSlot),
      .season7-local #btnSaveBase,.season7-local #btnLoadBase,
      .season7-local #btnVersions,.season7-local #btnTacticalWatermark,
      .season7-local .tactical-mode-banner,.season7-local #workspaceQuickStatus{display:none!important}
      body.season7-local .topbar{position:relative!important;z-index:90!important;overflow:visible}
      body.season7-local .app .topbar-actions .season7-files{position:relative;min-width:44px}
      body.season7-local .season7-files summary{display:grid;place-items:center;min-height:44px;padding:0 5px;cursor:pointer;list-style:none;border:1px solid #465469;border-radius:8px;background:#202a39;color:#f2f5fa}
      body.season7-local .season7-files summary::-webkit-details-marker{display:none}
      body.season7-local .season7-files-menu{position:absolute;z-index:3;inset:calc(100% + 4px) 0 auto auto;display:grid;gap:4px;width:132px;padding:5px;border:1px solid #465469;border-radius:8px;background:#141e2b}
      body.season7-local .season7-files:not([open]) .season7-files-menu{display:none}
      body.season7-local .app .topbar-actions .season7-files-menu :is(#btnJson,#btnJsonImport){display:inline-flex!important;grid-area:auto!important;justify-content:center!important;min-width:0!important;width:100%!important;font-size:13px!important}
      body.season7-local .app .topbar-actions .season7-files-menu #btnPng{display:none!important}
      body.season7-local .app .topbar-actions button{min-height:44px}
      .season7-local #factionPresetGrid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .season7-local #factionPresetGrid .faction-preset{min-height:44px;white-space:normal;word-break:keep-all}
      .season7-local #allyBlock :is(#season7OtherColors,#season7EditorReset){width:100%;min-height:44px;padding:6px 8px;font:inherit;border-radius:7px}
      .season7-local #season7EditorReset{color:#ffdaa5;border:1px solid #805c39;background:#392e22}
      .season7-local[data-mapmode="tactical"] #season7EditorReset{display:none!important}
      .season7-local #allyList .s7-faction-heading{font-weight:700;font-size:12px;line-height:1.4;margin:5px 0 0;padding:3px 7px;border-left:3px solid var(--team);color:#d5dfeb}
      @media(max-width:720px){
        body.season7-local.embedded .app .topbar{gap:4px!important}
        body.season7-local.embedded .app .topbar-actions{display:grid!important;grid-template-columns:repeat(4,minmax(44px,1fr));gap:4px!important;flex:1 1 auto;min-width:0;overflow:visible!important}
        body.season7-local .app .topbar #btnLeft{width:44px!important;min-width:44px!important;min-height:44px!important}
        body.season7-local .app .topbar #btnRight{width:66px!important;min-width:66px!important;white-space:normal!important;padding:2px!important}
        body.season7-local .app .topbar-actions :is(#btnUndo,#btnRedo,#btnSaveSlot){min-width:0!important;width:100%!important;grid-area:auto;white-space:normal!important;padding:2px!important;line-height:1.15;font-size:13px!important}
      }`;
    const policy=`script-src 'nonce-${nonce}'; connect-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'`;
    replace(/<head>/,`<head><meta http-equiv="Content-Security-Policy" content="${policy}">`);
    replace(/<\/head>/,`<style>${css}</style><link rel="stylesheet" href="./season7-board.css?v=20261229-3"></head>`);
    replace(/<body>/,'<body class="season7-local season7-overview">');
    replace(/<title>[^<]+<\/title>/,`<title>213 ${alliance} 시즌 7</title>`);
    replace(/COORD_MAX=1000/,'COORD_MAX=1599');
    replace(/const FACTION_COLORS=\[[\s\S]*?\n\];/,`const FACTION_COLORS=${JSON.stringify(seed.palette)};`);
    replace(/const DEFAULT_ALLIES=\[\];/,`const DEFAULT_ALLIES=${JSON.stringify(seed.allies)};`);
    replace(/const DEFAULT_POINTS=\{[^}]+\};/,'const DEFAULT_POINTS={};');
    replace(/cells:\{\}, territory:\{\}, worldLabels:\[\], allies:JSON\.parse/,
      `cells:${JSON.stringify(seed.cells)}, territory:{}, worldLabels:${JSON.stringify(seed.worldLabels)}, allies:JSON.parse`);
    for(const [id,name] of Object.entries(seed.facilityNames)){
      const nameFields=JSON.stringify(name);
      replace(new RegExp(`\\{id:"${id}",name:"[^"]+",short:"[^"]+"`),`{id:"${id}",name:${nameFields},short:${nameFields}`);
    }
    replace(/(id:"home",name:"[^"]+",short:"[^"]+",)lvlBase:0,sizeBase:1,tacticalSize:0,levelMode:"fixed"/,
      '$1lvlBase:7,sizeBase:1,tacticalSize:0,worldW:2,worldH:2,levelMode:"fixed"');
    replace(/id:"gate",name:"관문",short:"관문",lvlBase:0,sizeBase:1,tacticalSize:0,sub:\[[^\]]+\]/,
      `id:"gate",name:"관문",short:"관문",lvlBase:0,sizeBase:1,tacticalSize:0,sub:${JSON.stringify(Object.keys(seed.gates))}`);
    replace(/const GATE_VARIANTS=\{[\s\S]*?\n\};/,`const GATE_VARIANTS=${JSON.stringify(seed.gates)};`);
    const crystal=JSON.stringify({id:'season7_crystal',name:seed.crystalName,short:'크리스털 추출지',lvlBase:1,sizeBase:1,tacticalSize:1,levelMode:'range',levelMax:6,scoreable:false});
    replace(/const POI=\[/,`const POI=[\n  ${crystal},`);
    replace(/const SPRITE_POS=\{/,`const SPRITE_POS={\n  season7_crystal:[0,1],`);
    replace(/if\(\["outpost_faction","outpost","fort","market","supreme"\]\.includes\(p\.id\)\)/,
      'if(["outpost_faction","outpost","fort","market","supreme","season7_crystal"].includes(p.id))');
    replace(/function referenceWalls\(\)\{[\s\S]*?\n\}/,`function referenceWalls(){return ${JSON.stringify(seed.walls)};}`);
    replace(/function drawFactionBands\(bx,by,bw\)\{[\s\S]*?\n\}/,'function drawFactionBands(){}');
    replace(/라그나로크 전체 전략맵/,'시즌 7 전략지도');
    replace(/<b>8진영 공용 색상표<\/b> \/ 시즌 지도 기준 색상입니다\. 연맹을 선택한 뒤 진영 번호를 눌러 적용하세요\./,
      '<b>시즌 7 진영 색상</b> / 연맹을 선택한 뒤 색상을 적용하세요.');
    adaptStrategyRoster(replace);
    replace(/(<div class="sub world-building-copy">)[^<]+/, '$1계획용으로 건물과 거점을 배치합니다.');
    replace(/고대 신전/g,'참고 시설');
    replace(/고대신전/g,'참고시설');
    replace(/최고 신전/g,'방주 코어');
    replace(/심판의 제단/g,'참고 거점');
    replace(/진영집/g,'진영 본부');
    replace(/#decba7/g,'#68834f');
    replace(/#cdb58d/g,'#4d6842');
    replace(/rr\(bx,by,bw,bw,10\*sc\);ctx\.fillStyle=g;ctx\.fill\(\);/,
      'ctx.beginPath();ctx.rect(bx,by,bw,bw);ctx.fillStyle=g;ctx.fill();');
    replace(/#dce4e8/g,'#bac6a9');
    replace(/"rgba\(78,66,52,\.16\)"/, 'cs>=36?"rgba(203,220,178,.44)":"rgba(35,55,38,.25)"');
    replace(/"#7a6449"/g,'"#43848b"');
    replace(/rgba\(238,214,168,\.55\)/g,'rgba(173,212,195,.58)');
    replace(/"#a26bd0"/g,'"#83957c"');
    replace(/TERRITORY_FILL_ALPHA=\.46/,'TERRITORY_FILL_ALPHA=.76');
    replace(/let lastWindowWidth=window.innerWidth,windowResizeTimer=null;/,'let windowResizeTimer=null;');
    replace(/const widthChanged=Math.abs\(window.innerWidth-lastWindowWidth\)>2;lastWindowWidth=window.innerWidth;\s*resize\(\);if\(S.mapMode!=="tactical"&&widthChanged\)fit\(\);/,
      `const width=W,height=H;
    resize();
    if(S.mapMode==='world'&&W>0&&H>0&&(Math.abs(W-width)>2||Math.abs(H-height)>4)){
      if(width>0&&height>0&&S.view.scale>season7FitScale(width,height)*1.01){
        const anchor=toWorld(width/2,height/2);
        S.view.scale=Math.max(season7FitScale(W,H),S.view.scale);
        S.view.ox=W/2-anchor[0]*S.view.scale;S.view.oy=H/2-anchor[1]*S.view.scale;draw();
      }else fit();
    }`);
    replace(/💾 내 작업 저장/g,'저장');
    replace(/⬇ JSON 저장/,'JSON 저장');
    replace(/⬆ JSON 불러오기/,'JSON 열기');
    replace(/🖼 이미지 저장/,'PNG 저장');
    replace(/<button class="tb" id="btnJson"[^\n]+\n[^\n]*id="btnJsonImport"[^\n]+\n[^\n]*id="btnPng"[^\n]+/,
      buttons=>`<details class="season7-files"><summary>백업</summary><div class="season7-files-menu">${buttons}</div></details>`);
    replace(/data-terrain="mountain"><span>⛰️<\/span>산맥/,'data-terrain="mountain"><span aria-hidden="true">≈</span>수로');
    replace(/(<span id="legendTerrain"><i class="terrain"><\/i>)산맥 \/ 통로/,'$1수로 / 통로');
    replace(/산맥만 비우기/,'수로만 비우기');
    replace(/참고 산맥 불러오기/,'시즌 7 참고 수로 불러오기');
    replace(/참고 지형 틀로 교체할까요/, '시즌 7 참고 경계로 교체할까요');
    replace(/213s6_/g,`213s7_${alliance}_`);
    replace(/    localStorage.setItem\("dws213s6m",normalized\);/,
      '    sendSeason7Draft(normalized);');
    replace(/dws213(?:s6m|_basemap_v1|slot_|_sections_v1)/g,match=>`${alliance.toLowerCase()}-season7-${match}`);
    replace(/if\(EMBEDDED&&!HOST_CHANGE_SUPPRESS\)window.parent.postMessage\(\{type:"nxt-tactical-map:changed",summary:integrationSummary\(\)\},PARENT_ORIGIN\);/,
      'if(EMBEDDED&&!HOST_CHANGE_SUPPRESS)sendSeason7Draft(serialized);');
    window.Season7TileDetail.adapt(replace,origin);
    window.Season7FacilityView.adapt(replace);
    window.Season7Waterways.adapt(replace,seed);
    adaptTerritory(replace);
    window.Season7OverviewPlacement.adapt(replace,seed.placementTools);
    window.Season7OverviewArrows.adapt(replace,origin,nonce);
    adaptStrategy(replace);
    window.Season7FieldGate.adapt(replace,origin,nonce);
    window.Season7Export.adapt(replace,origin);
    window.Season7Display.adapt(replace,origin);
    adaptBoardControls(replace);
    window.Season7BattleTools.adapt(replace);
    window.Season7Rivers.adapt(replace);
    replace(/(<div class="coordread" id="coordread">)칸 —/,'$1');
    replace(/readout\.textContent="칸 —"/g,'readout.textContent=""');
    replace(/const toWorld=\(sx,sy\)=>[^\n]+/,match=>match+`
function season7FitScale(width,height){
  const size=Math.min(width,height),pad=Math.max(4,Math.min(10,Math.round(size*.012)));
  return Math.max(.01,(size-pad*2)/worldW());
}
function setSeason7Mode(overview,returnWorld){
  setSeason7Brush('',null);
  if(overview){closeMobilePanel('panelLeft');closeMobilePanel('panelRight');}
  if(overview&&returnWorld&&S.mapMode==='tactical')exitTactical();
  if(!HOST_POLICY.canEdit&&S.mapMode==='world')S.tool='select';
  const zoomControls=document.querySelector('.zoomctl'),zoomHost=overview?document.getElementById('tools'):stage;
  const moved=zoomControls.parentElement!==zoomHost;
  if(document.body.classList.contains('season7-overview')===overview&&!moved){renderTools();return;}
  const anchor=toWorld(W/2,H/2),scale=S.view.scale,wasFitted=scale<=season7FitScale(W,H)*1.01;
  document.body.classList.toggle('season7-overview',overview);
  if(moved)zoomHost.append(zoomControls);
  S.bigMap=false;
  if(!wasFitted&&S.mapMode==='world')season7ReturningToWorld=performance.now()+200;
  renderTools();resize();
  if(S.mapMode==='world'){
    if(wasFitted){fit(true);return;}
    S.view.scale=Math.max(season7FitScale(W,H),scale);
    S.view.ox=W/2-anchor[0]*S.view.scale;
    S.view.oy=H/2-anchor[1]*S.view.scale;
  }
  draw();
}`);
    replace(/HOST_POLICY\.configured=true;/,
      'HOST_POLICY.configured=true; HOST_POLICY.season7FacilitiesEditable=event.data.season7FacilitiesEditable!==false; if(typeof event.data.season7Overview==="boolean")setSeason7Mode(event.data.season7Overview,event.data.returnWorld);');
    replace(/let season7Frame=0;/,`$&
      // Korean canvas text needs a fresh measurement after the web font arrives.
      document.fonts?.addEventListener('loadingdone',()=>{
        season7Layout=null;season7QueueDraw();
      });
      document.fonts?.load('800 14px "Pretendard Variable"','진영 관문 분쟁 격전 금지구역 원정 초소 크리스털 상회').catch(()=>{});
      window.addEventListener('keydown',event=>{
        if(event.key!=='Escape'||event.defaultPrevented||!season7CanMark()||
           !season7Brush.mode||season7Brush.mode==='place')return;
        event.preventDefault();setSeason7Brush('',null);
        parent.postMessage({type:'season7-editor:finish-brush',channel:${JSON.stringify(nonce)}},${JSON.stringify(origin)});
      });
    `);
    const bootstrap=`
      const sendSeason7PlanRequest=(request,note)=>parent.postMessage({type:'season7-editor:edit-plan',channel:${JSON.stringify(nonce)},request,note},${JSON.stringify(origin)});
      const sendSeason7Draft=value=>parent.postMessage({type:'season7-editor:draft',channel:${JSON.stringify(nonce)},value},${JSON.stringify(origin)});
      const sendSeason7PlacementStatus=(message,requestId,completed)=>parent.postMessage({type:'season7-editor:placement-status',channel:${JSON.stringify(nonce)},message,requestId,completed},${JSON.stringify(origin)});
      const sendSeason7StrategyRequest=key=>parent.postMessage({type:'season7-editor:strategy-request',channel:${JSON.stringify(nonce)},key},${JSON.stringify(origin)});
      addEventListener('message',event=>{
        if(event.source!==parent||event.origin!==${JSON.stringify(origin)}||event.data?.type!=='season7-editor:saved')return;
        const state=document.getElementById('saveState');
        state.textContent=event.data.message||(event.data.ok?'이 브라우저에 저장됨':'이 브라우저 저장 실패');
        state.classList.toggle('ok',event.data.ok);state.classList.toggle('error',!event.data.ok);
      });
      const files=document.querySelector('.season7-files');
      const narrow=matchMedia('(max-width: 1000px)');
      const landscapeTools=matchMedia('(min-width: 640px) and (max-height: 460px)');
      const toolbar=document.querySelector('.topbar'),info=document.querySelector('.statusline');
      const scenario=toolbar.querySelector('.scenario'),left=document.getElementById('panelLeft');
      scenario.querySelector('input').setAttribute('aria-label','작전명');
      function arrangeEditorBar(){
        if(narrow.matches){
          if(landscapeTools.matches)toolbar.append(info);
          else toolbar.after(info);
          left.prepend(scenario);
        }else{
          toolbar.prepend(info);
          toolbar.querySelector('.topbar-actions').before(scenario);
        }
      }
      narrow.addEventListener('change',arrangeEditorBar);
      landscapeTools.addEventListener('change',arrangeEditorBar);
      arrangeEditorBar();
      document.addEventListener('click',event=>{if(!files.contains(event.target)||event.target.closest('.season7-files-menu button'))files.open=false;});
      files.addEventListener('keydown',event=>{if(event.key==='Escape'&&files.open){files.open=false;files.querySelector('summary').focus();}});`;
    replace(/<script>/,`<script nonce="${nonce}">${bootstrap}\n`);
    replace(/<script src="\.\/tactical-ui\.js\?v=[^"]+">/,`<script nonce="${nonce}" src="./tactical-ui.js?v=20261210-1">`);
    return source;
  }

  // Installed only in the Season 7 copy of the board.
  function adaptBoardControls(replace){
    const icons={
      pan:'M3 12h18M12 3v18M6 9l-3 3 3 3M18 9l3 3-3 3M9 6l3-3 3 3M9 18l3 3 3-3',
      select:'M5 3l15 10-7 1-4 6zM13 14l5 7',
      site:'M4 21V5h4v4h3V5h3v4h3V5h3v16zM10 21v-5a2 2 0 0 1 4 0v5',
      claim:'M5 21V3m0 1c4-4 10 4 15 0v10c-5 4-11-4-15 0',
      mountain:'M3 17q3-4 6 0t6 0 6 0M3 11q3-4 6 0t6 0 6 0M3 5q3-4 6 0t6 0 6 0',
      pass:'M2 7h7v10H2M22 7h-7v10h7M12 3v3m0 4v4m0 4v3',
      paint:'M9 2l9 9L9 20 1 12l9-9M4 10h12M20 15s-2 3-2 4a2 2 0 0 0 4 0c0-1-2-4-2-4',
      label:'M4 8V5h16v3M12 5v14m-4 0h8',
      arrow:'M3 18l8-8 4 4 6-9m-7 0h7v7',
      back:'M10 5l-7 7 7 7M3 12h12q6 0 6 7',
      shelter:'M3 10l9-7 9 7v10H3zM9 20v-7h6v7',
      marker:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12zM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
      border:'M4 5h5v5H4zM15 14h5v5h-5zM9 7h8v7',
      text:'M13 5H4v16h16v-9M8 14l10-11 3 3-10 11-4 1z',
      erase:'M3 14l11-11 7 7-11 11H9zM8 9l7 7M9 21h12',
      undo:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
      redo:'M15 5l6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
      map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16'
    };
    const svg=key=>'<svg class="s7-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
    replace(/const TACTICAL_CONTEXT_META=\{[\s\S]*?\n\};/,block=>
      block.replace(/title:"[^가-힣"]+(?=[가-힣])/g,'title:"'));
    replace(/<button class="tool-button [^>]*><span[^>]*>.*?<\/span>/g,tag=>{
      const tool=tag.match(/data-(?:ttool|tool)="([^"]+)"/)?.[1];
      let key=tool;
      if(tool==='terrain')key=tag.match(/data-terrain="([^"]+)"/)?.[1];
      if(tool==='route')key='arrow';
      if(tool==='place')key='site';
      if(tag.includes('btnBackWorld'))key='back';
      if(tag.includes('btnTactical"')||tag.includes('btnResumeTactical'))key='map';
      return icons[key]?tag.slice(0,tag.indexOf('<span'))+svg(key):tag;
    });
    replace(/(<button [^>]+id="btn(Undo|Redo)"[^>]*>).*?<\/button>/g,(_,start,id)=>start+svg(id.toLowerCase())+'</button>');
    replace(/(<button [^>]*id="btnSeason7LinkedBattle"[^>]*>[^<]+<\/button>)/,`$1
      <div id="s7History" hidden>
        <button id="s7Undo" aria-label="실행 취소" title="실행 취소 (Ctrl+Z)" type="button">${svg('undo')}</button>
        <button id="s7Redo" aria-label="다시 실행" title="다시 실행 (Ctrl+Shift+Z)" type="button">${svg('redo')}</button>
      </div>`);
    replace(/if\(redo\)redo\.disabled=!redoStack\.length;/,`$&
  document.getElementById("s7Undo").disabled=!undoStack.length;
  document.getElementById("s7Redo").disabled=!redoStack.length;`);
    replace(/document\.getElementById\("btnRedo"\)\.onclick=redo;/,`$&
document.getElementById('s7Undo').onclick=undo;
document.getElementById('s7Redo').onclick=redo;
document.querySelectorAll('#s7History button').forEach(${bindSeason7Tap.toString()});
window.addEventListener('nxt-map:host-policy',()=>{
  document.getElementById('s7History').hidden=!HOST_POLICY.workspaceCanEdit;
});`);
    // Ignore camera-only changes, keep the current viewport, and let fast
    // consecutive placements be undone one at a time.
    replace(/function recordHistory\(next\)\{/,`let season7LastEdit='';
function season7Content(){
  const maps=Object.entries(S.tacticalMaps||{}).map(([key,{panX,panY,zoom,...map}])=>[key,map]);
  return JSON.stringify([S.cells,S.walls,S.arrows,S.territory,S.worldLabels,S.allies,S.scenario,S.levelPoints,S.wallStyle,maps,S.season7Plans,S.season7TerritoryStyle,S.season7NameSize]);
}
function recordHistory(next){
  const content=season7Content();
  if(content===season7LastEdit){historyCurrent=next;return;}
  season7LastEdit=content;`);
    replace(/function resetHistory\(\)\{/,'$&season7LastEdit=season7Content();');
    replace(/function commit\(\)\{save\(\);/,'function commit(){historyLastRecordAt=0;save();');
    replace(/    const facilityLock=S\.facilityDeletionLocked;/,`$&
    const {view,mapMode,tacticalKey,tacticalTool}=S,field=S.tacticalMaps?.[tacticalKey];`);
    replace(/    const normalized=stateSnapshot\(\);historyCurrent=normalized;/,`    S.view=view;
    if(mapMode==="world")S.mapMode="world";
    else if(field&&S.tacticalMaps?.[tacticalKey]){
      S.mapMode=mapMode;S.tacticalKey=tacticalKey;S.tacticalTool=tacticalTool;
      Object.assign(S.tacticalMaps[tacticalKey],{panX:field.panX,panY:field.panY,zoom:field.zoom});
    }
    season7LastEdit=season7Content();
$&`);
    replace(/renderAll\(\);resize\(\);if\(S.mapMode==="world"\)fit\(\);else draw\(\);/,'renderAll();resize();');
    replace(/stage\.addEventListener\("pointermove",e=>\{[\s\S]*?(?=\nfunction endp\(e\))/,block=>{
      const changed=block.replace('nextHover=siteAtScreen(sx,sy)','nextHover=active?null:siteAtScreen(sx,sy)')
        .replaceAll('draw();','season7QueueDraw();');
      return `let season7Frame=0;
function season7QueueDraw(){
  if(!season7Frame)season7Frame=requestAnimationFrame(()=>{season7Frame=0;draw();});
}
`+changed;
    });
    replace(/function draw\(\)\{document\.body\.dataset\.mapmode=S\.mapMode\|\|"world";document\.body\.dataset\.bigmap=S\.bigMap\?"1":"0";/,`function draw(){
  if(season7Frame){cancelAnimationFrame(season7Frame);season7Frame=0;}
  syncSeason7Opening();
  const flags=document.body.dataset;
  if(flags.mapmode!==S.mapMode)flags.mapmode=S.mapMode||"world";
  if(flags.bigmap!==(S.bigMap?"1":"0"))flags.bigmap=S.bigMap?"1":"0";`);
    replace(/document\.getElementById\("nodeCount"\)\.textContent=Object.values\(S.cells\).*?;const hc=.*?\.length;/,`const counts=document.getElementById("nodeCount"),hc=document.getElementById("homeCount");
  const allSites=season7Layout?.markers||siteMarkers;
  const homes=allSites.filter(m=>m.cell.poi==="home").length;
  if(counts.textContent!==String(allSites.length-homes))counts.textContent=allSites.length-homes;
  if(hc&&hc.textContent!==String(homes))hc.textContent=homes;`);
    replace(/document\.getElementById\("nodeCount"\)\.textContent=map.structures.length;/,`const count=document.getElementById("nodeCount");
  if(count.textContent!==String(map.structures.length))count.textContent=map.structures.length;`);
    // Scale the offset from the pointer directly. A centred view then stays
    // exactly centred even when a cell has a fractional size in CSS pixels.
    replace(/function zoomBattleAt\(f,mx=W\/2,my=H\/2\)\{[\s\S]*?\n\}/,`function zoomBattleAt(f,mx=W/2,my=H/2){
  if(!S.tacticalKey)return;
  const map=tacticalMap(S.tacticalKey),next=clamp(map.zoom*f,1,12);
  if(Math.abs(next-map.zoom)<.001)return;
  const ratio=next/map.zoom;
  map.panX=map.panX*ratio+(mx-W/2)*(1-ratio);
  map.panY=map.panY*ratio+(my-H/2)*(1-ratio);
  map.zoom=next;
  draw();season7QueueViewSave();
}`);
    replace(/stage\.addEventListener\("wheel",e=>\{[\s\S]*?\},\{passive:false\}\);/,block=>`let season7SaveTimer;
function season7QueueViewSave(){
  clearTimeout(season7SaveTimer);
  const current=S;
  season7SaveTimer=setTimeout(()=>{if(S===current)save();},125);
}
`+block.replace('draw();save();','season7QueueDraw();season7QueueViewSave();'));
    replace(/function save\(\)\{\n  try\{/,'function save(){\n  clearTimeout(season7SaveTimer);\n  try{');
    replace(/stage\.addEventListener\("pointerdown",e=>\{/,`$&
  if(!ptrs.size)historyLastRecordAt=0;`);
  }


  function adaptStrategy(replace){
    const directions=[['UL','↖'],['U','↑'],['UR','↗'],['L','←'],['R','→'],['DL','↙'],['D','↓'],['DR','↘']];
    const labels=['좌상단','위','우상단','왼쪽','오른쪽','좌하단','아래','우하단'];
    replace(/(<div class="route-dir-grid" id="routeDirGrid">)[\s\S]*?<\/div>/,
      '$1'+directions.map(([dir,icon],i)=>`<button type="button" aria-label="${labels[i]}" data-dir="${dir}">${icon}</button>`).join('')+
      '</div><select id="season7RouteDirection" aria-label="화살표 방향">'+
      directions.map(([dir,icon],i)=>`<option value="${dir}">${icon} ${labels[i]}</option>`).join('')+'</select>');
    replace(/\["L","R","UL","UR","DL","DR"\]/g,JSON.stringify(directions.map(([key])=>key)));
    replace(/const dirs=\[\["L","←"\].*?\];const edit=/,`const dirs=${JSON.stringify(directions)};const edit=`);
    replace(/const d=\{L:\[-1,0\],R:\[1,0\],UL:/,'const d={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1],UL:');
    // Keep the direction legible when a shared PNG is reduced to phone width.
    replace(/const headHalf=Math\.max\(shaftHalf\*1\.65,Math\.min\(8\.8,headLen\*\.24\)\);/,
      'const headHalf=Math.max(shaftHalf*2.1,headLen*.39);');
    replace(/6방향 \/ 색상 \/ 화살표 크기/,'8방향 / 색상 / 크기');
    replace(/<input id="tRouteColor" type="color"/,'$& aria-label="화살표 색상 직접 선택" title="화살표 색상 직접 선택"');
    replace(/<span id="modeStatus">/,`<label class="s7-team-picker" hidden title="새 경로, 작전 표식, 쉘터와 메모에 적용">
      <i aria-hidden="true"></i><select id="season7BattleAlly" aria-label="작전 연맹"></select>
    </label>$&`);
    replace(/function syncTacticalQuickControls\(\)\{/,`
${renderArrowTeams.toString()}
let season7NextRouteTeam=null;
function season7SelectedTeam(){
  return S.allies.find(a=>a.id===S.curAlly&&a.id===S.season7BattleAlly);
}
function setSeason7Team(team){
  S.season7BattleAlly=S.curAlly=team.id;
  S.tacticalRouteColor=S.tacticalMarkerColor=team.color;
}
function chooseSeason7Team(team){
  if(!HOST_POLICY.canEdit||S.mapMode!=='tactical'||!team)return;
  setSeason7Team(team);
  save();syncTacticalQuickControls();renderAllies();
}
function syncSeason7Team(){
  const picker=document.getElementById('season7BattleAlly');
  picker.parentElement.hidden=S.mapMode!=='tactical'||!HOST_POLICY.canEdit;
  if(picker.parentElement.hidden)return;
  if(season7NextRouteTeam){
    const team=S.allies.find(a=>a.id===season7NextRouteTeam);
    if(team)setSeason7Team(team);
    season7NextRouteTeam=null;
  }
  const current=season7SelectedTeam();
  const teams=season7Roster(false);
  const roster=JSON.stringify(teams.map(a=>[a.id,a.name,a.color]));
  if(picker.dataset.roster!==roster){
    picker.dataset.roster=roster;
    picker.replaceChildren(new Option('연맹 선택',''),...teams.map(a=>new Option(a.name,a.id)));
    if(S.allies.length<50)picker.add(new Option('연맹 추가…',':new'));
    picker.options[0].disabled=true;
  }
  picker.value=current?.id||'';
  if(current)season7Swatch(picker.previousElementSibling,S.allies,current);
  else picker.previousElementSibling.style.background='#a4b4b4';
  if(S.tacticalTool==='route'){
    const choices=document.getElementById('season7RouteTeams');
    renderArrowTeams(choices,teams,current?.color===S.tacticalRouteColor?current.id:null);
    choices.onclick=event=>{
      const id=event.target.closest('button')?.dataset.arrowAlly;
      chooseSeason7Team(S.allies.find(a=>a.id===id));
    };
  }
  picker.onchange=()=>{
    if(!HOST_POLICY.canEdit||S.mapMode!=='tactical')return;
    if(picker.value===':new'){
      const name=prompt('추가할 연맹 이름을 입력하세요. 최대 12자');
      const previous=S.allies.length;
      if(name?.trim())addAlly(null,name,undefined,current?.color);
      if(previous===S.allies.length){syncSeason7Team();return;}
      chooseSeason7Team(S.allies.at(-1));
    }else chooseSeason7Team(S.allies.find(a=>a.id===picker.value));
  };
}
$&
  syncSeason7Team();
  const direction=document.getElementById('season7RouteDirection');
  direction.value=S.tacticalRouteDir;
  direction.onchange=()=>document.querySelector('#routeDirGrid [data-dir="'+direction.value+'"]')?.click();`);
    replace(/<div class="field"><label>등록 연맹 색상<\/label><div class="alliance-color-palette" id="tRouteAllyColors"><\/div><\/div>/,
      '<div id="season7RouteTeams" role="group" aria-label="진출 연맹 선택"></div>');
    replace(/renderAllianceColorPalette\(document.getElementById\("tRouteAllyColors"\).*?syncTacticalQuickControls\(\);\}\);/,'');
    replace(/kind,w,h,ally:null,name:kind==="shelter"/,
      'kind,w,h,ally:kind==="shelter"?season7SelectedTeam()?.id||null:null,name:kind==="shelter"');
    replace(/color:kind==="shelter"\?"#f4bd55":null/,'color:kind==="shelter"?season7SelectedTeam()?.color||"#f4bd55":null');
    replace(/hexA\(templeZone\?templeZoneFill:theme.fill,/,'hexA(templeZone?templeZoneFill:(st.color||theme.fill),');
    replace(/  const source=parent&&map\.sourceKey&&parent\.poi!=="temple"[\s\S]*?(?=  if\(map\.watermark!==false\)drawCreatorWatermark\(ctx)/,'');
    replace(/rr\(x,y,bw,bh,Math\.min\(12,tc\*2\)\)/,'ctx.beginPath();ctx.rect(x,y,bw,bh)');
    replace(/(<button [^>]*id="btnBackWorld"><span>)[^<]+<\/span>전체맵/,'$1↩</span>지도 편집');
    // Scroll the toolbar only. scrollIntoView also pans narrow embedded pages.
    replace(/      if\(window.innerWidth<=1000\)\{try\{b.scrollIntoView[^\n]+/,'');
    replace(/  if\(window.innerWidth<=1000&&activeTool\?\.scrollIntoView\)[^\n]+/,
      `  if(window.innerWidth<=1000&&activeTool)requestAnimationFrame(()=>{
    const bar=document.getElementById('tools'),pos=activeTool.getBoundingClientRect(),bounds=bar.getBoundingClientRect();
    if(pos.width&&(pos.left<bounds.left||pos.right>bounds.right))bar.scrollLeft+=pos.left-bounds.left+(pos.width-bounds.width)/2;
  });`);
  }

  function season7SecondFaction(teams){
    return ['NXT','AST','Jam','JamF'].map(name=>{
      const server=name.startsWith('J')?'225':'213';
      const matches=[name,'['+name+']','#'+server+'['+name+']'];
      const team=teams.find(a=>matches.some(tag=>tag.toLowerCase()===a.name.trim().toLowerCase()));
      return {name,team};
    });
  }

  // Derive tags from the entire roster, so painting a second territory
  // never renumbers an existing tag. No new fields in saved maps.
  function season7TerritoryCodes(teams){
    const codes=new Map(),used=new Set();
    const preferred={NXT:'N',AST:'A',Jam:'J',JamF:'J2'};
    for(const {name,team} of season7SecondFaction(teams)){
      if(!team)continue;
      codes.set(team.id,preferred[name]);
      used.add(preferred[name]);
    }
    const prefixes=new Map(),initials=new Map();
    for(const team of teams){
      if(codes.has(team.id))continue;
      const tag=team.name.match(/\[([^\]]+)\]/)?.[1]||team.name;
      const [first='?',second='']=tag.toUpperCase().match(/[\p{L}\p{N}]/gu)||[];
      prefixes.set(team.id,[first,second]);
      initials.set(first,(initials.get(first)||0)+1);
    }
    for(const [id,[first,second]] of prefixes){
      let code=initials.get(first)>1||used.has(first)?first+second:first;
      // Even identical prefixes must stay distinct within a two-character badge.
      if(used.has(code)){
        const suffix=Array.from('2345678901ABCDEFGHIJKLMNOPQRSTUVWXYZ').find(s=>!used.has(first+s));
        code=suffix?first+suffix:codes.size.toString(36).toUpperCase();
        for(let i=36;used.has(code);i++)code=i.toString(36).toUpperCase();
      }
      codes.set(id,code);
      used.add(code);
    }
    return codes;
  }

  function adaptStrategyRoster(replace){
    replace(/<div><h2>연맹 및 점령 색상<\/h2><div class="sub">[^<]+<\/div><\/div>/,
      '<details id="season7RosterMenu"><summary>연맹 및 점령 색상</summary><div class="s7-roster-body">');
    replace(/<div class="faction-preset-grid" id="factionPresetGrid"><\/div>\s*<\/div>/,'$&</div></details>');
    replace(/<div id="allyList"><\/div>/,`
      <button type="button" class="tb" id="season7EditorReset">영역 초기화</button>
      $&
      <button type="button" class="tb" id="season7OtherColors" aria-expanded="false">추가 색상 보기</button>`);
    // The palette is a view. Keep all eight original ids, plus named and
    // referenced teams, so loading an old map never reassigns an owner.
    replace(/function renderAllies\(\)\{/,`
let season7ExtraColors=false;
const season7ExtraButton=document.getElementById('season7OtherColors');
season7ExtraButton.onclick=()=>{
  season7ExtraColors=!season7ExtraColors;
  season7ExtraButton.setAttribute('aria-expanded',String(season7ExtraColors));
  season7ExtraButton.textContent=season7ExtraColors?'추가 색상 접기':'추가 색상 보기';
  renderAllies();renderFactionPresetGrid();renderRanking();syncTacticalQuickControls();
};
document.getElementById('season7EditorReset').onclick=season7ClearTerritory;
function season7Roster(compact=true){
  const ordered=season7Grouped(S.allies);
  const unchanged=team=>DEFAULT_ALLIES.some(slot=>slot.id===team.id&&slot.name===team.name&&slot.color===team.color)
    &&!season7ValidPattern(team.season7Pattern);
  const named=ordered.filter(team=>!unchanged(team));
  if(season7ExtraColors||(!compact&&!named.length))return ordered;
  const used=new Set([S.curAlly,S.season7BattleAlly,...Object.values(S.territory||{})]);
  const include=items=>{for(const item of items)if(item?.ally)used.add(item.ally);};
  include(Object.values(S.cells));include(S.arrows);include(S.worldLabels||[]);include(Object.values(S.season7Plans||{}));
  for(const field of Object.values(S.tacticalMaps||{})){
    used.add(field.owner);include(field.structures||[]);include(field.routes||[]);
    for(const id of Object.values(field.tiles||{}))used.add(id);
  }
  return ordered.filter(team=>used.has(team.id)||!unchanged(team)||
    (FACTION_COLORS.slice(0,4).some(f=>f.color===team.color)&&!named.some(t=>t.color===team.color)));
}
$&`);
    replace(/S\.allies\.forEach\(a=>\{\n    const row=document\.createElement\("div"\);row\.className="ally"/,`
  const teams=season7Roster();
  let lastColor;
  teams.forEach(a=>{
    if(a.color!==lastColor&&teams.some(t=>t!==a&&t.color===a.color)){
      const label=document.createElement('div'),f=FACTION_COLORS.find(f=>f.color===a.color);
      label.className='s7-faction-heading';
      label.textContent=(f&&f.no<=4?f.no+'진영 / '+f.name:'같은 색상')+' / '+teams.filter(t=>t.color===a.color).length+'개 연맹';
      label.style.setProperty('--team',a.color);el.appendChild(label);
    }
    lastColor=a.color;
    const row=document.createElement("div");row.className="ally"`);
    replace(/const rows=scores\(\);/,`const ids=new Set(season7Roster().map(a=>a.id));
  const rows=scores().filter(row=>ids.has(row.ally.id));`);
    replace(/if\(r\.tactical\)facilities\.push\(/,'if(r.territory)facilities.unshift("영역 "+r.territory+"칸");\n    $&');
    replace(/el\.innerHTML=FACTION_COLORS\.map\(f=>/,'el.innerHTML=FACTION_COLORS.slice(0,season7ExtraColors?8:4).map(f=>');
    replace(/if\(!f\)return;ally\.color=f\.color;commit\(\);/,'if(!f)return;season7TeamColor(ally,f.color);commit();');
  }

  function adaptTerritory(replace){
    // Full cells retain their old keys. A diagonal uses its two compass
    // corners, so a legacy full claim can be split without losing its owner.
    replace(/if\(!\/\^\\d\+,\\d\+\$\/\.test\(key\)\)\{delete S\.territory\[key\];continue;\}/,
      'if(!/^\\d+,\\d+(?:,(?:nw|ne|sw|se))?$/.test(key)){delete S.territory[key];continue;}');
    replace(/if\(m\[id\]\)m\[id\]\.territory\+\+;/,'if(m[id])m[id].territory+=k.split(",").length===3 ? .5 : 1;');
    replace(/function cellAt\(sx,sy\)\{/,String.raw`let season7Brush={mode:'',ally:null},season7PaintTap=null;
${season7SecondFaction.toString()}
${season7TerritoryCodes.toString()}
function season7TeamColor(team,color){
  if(team===season7SelectedTeam()){
    if(S.tacticalRouteColor===team.color)S.tacticalRouteColor=color;
    if(S.tacticalMarkerColor===team.color)S.tacticalMarkerColor=color;
  }
  team.color=color;
  for(const arrow of S.arrows)if(arrow.ally===team.id)arrow.color=color;
}
function applySeason7SecondFaction(){
  const color=FACTION_COLORS.find(f=>f.no===2).color;
  const members=season7SecondFaction(S.allies);
  const missing=members.filter(m=>!m.team);
  // Only reuse an untouched yellow slot with no links to either map.
  const slot=S.allies.find(t=>t.id==='season7-faction-2'&&['노랑','2번 노란색'].includes(t.name)&&
    t.color===color&&!season7ValidPattern(t.season7Pattern));
  const reuse=slot&&missing.length&&!JSON.stringify([S.territory,S.arrows,S.cells,S.tacticalMaps,S.worldLabels]).includes('"'+slot.id+'"');
  if(S.allies.length+missing.length-(reuse?1:0)>50){toast('연맹은 최대 50개까지 등록할 수 있습니다.');return;}
  if(reuse){slot.name=missing[0].name;missing[0].team=slot;}
  for(const {name,team} of members){
    if(team)season7TeamColor(team,color);
    else S.allies.push({id:'a'+crypto.randomUUID(),name,color});
  }
  historyLastRecordAt=0;
  commit();historyLastRecordAt=0;
  renderAllies();renderArrowChips();syncTacticalQuickControls();renderInspector();
}
function setSeason7Brush(mode,ally){
  season7Brush={mode,ally};season7PaintTap=null;
  season7PlanInput.cancel(!!mode&&mode!=='plan');
  // The floating size and level controls can otherwise cover the next
  // paint target on a phone and turn a series of taps into a bulk resize.
  if(mode&&mode!=='place'&&selKey){
    selKey=null;selWorldLabelId=null;renderInspector();draw();
  }
}
function season7CanMark(){
  return HOST_POLICY.workspaceCanEdit&&S.mapMode==='world'&&document.body.classList.contains('season7-overview');
}
function season7PlacingOnWater(){
  return season7Brush.mode==='place'&&['gate','pass','water','erase-water','erase-pass'].includes(season7Brush.placement?.poi);
}
function season7BrushCrystal(sx,sy){
  if(season7Brush.mode!=='paint'&&season7Brush.mode!=='erase')return null;
  const key=siteAtScreen(sx,sy,true);
  return S.cells[key]?.poi==='season7_crystal'?key:null;
}
function season7PaintBank(tile,sx,sy){
  if(!tile||!['paint','erase'].includes(HOST_POLICY.canEdit?S.tool:season7Brush.mode))return '';
  const [wx,wy]=toWorld(sx,sy);
  const u=wx/CELL-tile.gx,v=wy/CELL-tile.gy;
  const mid=toScreen((tile.gx+.5)*CELL,(tile.gy+.5)*CELL);
  const diagonal=season7WaterwayEdgeAt(...mid)?.diagonal;
  const owned=side=>S.territory[tile.key+','+side];
  const falling=owned('sw')||owned('ne');
  const rising=owned('nw')||owned('se');
  if(!diagonal&&!rising&&!falling)return '';
  const up=rising||(!falling&&(diagonal.end[0]-diagonal.start[0])*(diagonal.end[1]-diagonal.start[1])<0);
  const distance=up?u+v-1:u-v;
  if(Math.abs(distance)<.085||S.cells[siteAtScreen(sx,sy,true)]?.poi==='gate')return 'water';
  return up?(distance<0?'nw':'se'):(distance<0?'sw':'ne');
}
function season7Claim(tile,side,owner){
  const base=tile.key,key=side?base+','+side:base,land=S.territory;
  const prior=land[key]||land[base]||null;
  if(prior===owner)return false;
  if(side&&land[base]){
    const opposite={nw:'se',se:'nw',sw:'ne',ne:'sw'};
    land[base+','+opposite[side]]=land[base];
    delete land[base];
  }
  if(owner)land[key]=owner;
  else delete land[key];
  return true;
}
function season7ClearTerritory(){
  if(S.mapMode!=='world'||!(season7CanMark()||HOST_POLICY.canEdit))return;
  const entries=Object.keys(S.territory||{});
  if(!entries.length){toast('색칠한 영역이 없습니다.');return;}
  const total=entries.reduce((n,key)=>n+(key.split(',').length===3 ? .5 : 1),0);
  if(!confirm('현재 지도의 '+total+'칸에서 영역 색칠과 연맹명을 지울까요?\n가려진 건물이 다시 보입니다. 크리스털 소유, 시설, 수로, 화살표와 전략 표시는 유지합니다.'))return;
  S.territory={};selKey=null;selWorldLabelId=null;
  commit();renderInspector();toast('영역 초기화 완료 / 실행 취소로 복원할 수 있습니다.');
}
function applySeason7Tile(e){
  if(season7PaintTap?.pointer!==e.pointerId)return;
  const tap=season7PaintTap;season7PaintTap=null;
  if(!season7CanMark()||e.type!=='pointerup'||panning||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)return;
  const bounds=stage.getBoundingClientRect();
  const sx=e.clientX-bounds.left,sy=e.clientY-bounds.top,tile=cellAt(sx,sy);
  // A vertex belongs to the crystal even if the tap crosses a grid line.
  // A tap that leaves the icon must never paint the adjacent square.
  const crystal=season7BrushCrystal(sx,sy);
  if(tap.crystal||crystal){
    panStart=null;
    if(!crystal||crystal!==tap.crystal)return;
    const cell=S.cells[crystal];
    const owner=season7Brush.mode==='paint'?S.allies.find(team=>team.id===season7Brush.ally):null;
    if(!owner&&season7Brush.mode==='paint')return;
    const id=owner?.id||null;
    if((cell.ally||null)===id)return;
    cell.ally=id;
    selWorldLabelId=null;selKey=null;
    if(tile)season7WorldReadout(tile,sx,sy);
    historyLastRecordAt=0;commit();historyLastRecordAt=0;
    renderInspector();return;
  }
  if(!season7PlacingOnWater()&&tile?.key!==tap.key)return;
  panStart=null;
  if(season7Brush.mode==='erase'){
    if(!tile)return;
  }else if(!tile||!S.allies.some(team=>team.id===season7Brush.ally))return;
  if(tap.bank==='water'||tap.bank!==season7PaintBank(tile,sx,sy))return;
  if(!season7Claim(tile,tap.bank,season7Brush.mode==='erase'?null:season7Brush.ally))return;
  selWorldLabelId=null;selKey=null;season7WorldReadout(tile,sx,sy);commit();renderInspector();
}
function season7TerritoryCommand(data){
  if(!season7CanMark())return;
  if(data.action==='clear-land'){season7ClearTerritory();return;}
  if(HOST_POLICY.season7FacilitiesEditable===false&&
      (data.action==='placement'||data.action==='facility-lock'||data.mode==='erase-facility'))return;
  const ally=S.allies.find(team=>team.id===data.ally);
  if(data.action==='name-colors'&&ally){
    const keys=['season7NameColor','season7NameBg'];
    const next=season7Colors(ally);
    if(data.field==='reset'){
      for(const key of keys)delete next[key];
    }else if(keys.includes(data.field)){
      if(data.value===null)delete next[data.field];
      else{
        const value=season7Colors({[data.field]:data.value})[data.field];
        if(!value)return;
        next[data.field]=value;
      }
    }else if(data.field!=='all')return;
    let changed=false;
    for(const team of data.field==='all'?S.allies:[ally]){
      for(const key of keys){
        if(team[key]===next[key])continue;
        changed=true;
        if(next[key])team[key]=next[key];
        else delete team[key];
      }
    }
    if(changed){
      if(data.continuous){save();draw();}
      else commit();
    }
    return;
  }
  if(data.action==='territory-style'){
    if(!['sites','names'].includes(data.style)||!Number.isInteger(data.size)||data.size<60||data.size>150)return;
    S.season7TerritoryStyle=data.style;S.season7NameSize=data.size;
    selKey=null;commit();renderInspector();return;
  }
  if(data.action==='plan'){
    if(data.mode==='erase-plan'){setSeason7Brush('erase-plan',null);toast('지울 전략 표시를 누르세요.');return;}
    if(data.mode==='delete-plan'){season7PlanInput.edit(data.request,null);return;}
    if(!ally||!['text','date','target','shield','flag','star','circle'].includes(data.kind)||typeof data.text!=='string'||
      !Number.isInteger(data.size)||data.size<6||data.size>44)return;
    const note={kind:data.kind,text:data.text.trim().slice(0,28),size:data.size,...season7Colors(data,true)};
    if(data.kind==='circle'&&Number.isFinite(data.diameter)&&data.diameter>=.2&&data.diameter<=20)note.diameter=data.diameter;
    if(Number.isInteger(data.width)&&data.width>=50&&data.width<=250&&data.width!==100)note.width=data.width;
    if(data.kind==='date'&&typeof data.date==='string'&&data.date.length===10)note.date=data.date;
    if(data.mode==='edit-plan'){season7PlanInput.edit(data.request,{...note,ally:ally.id});return;}
    setSeason7Brush('plan',ally.id);
    season7Brush.note=note;
    toast(ally.name+' / 원하는 위치에 누르거나 끌어 놓으세요.');return;
  }
  if(data.action==='brush'){
    const mode=data.mode==='erase'||(data.mode==='paint'&&ally)?data.mode:'';
    setSeason7Brush(mode,ally?.id||null);
  }else if(data.action==='rename'&&ally&&typeof data.name==='string'){
    const name=data.name.trim().slice(0,12);
    if(!name||name===ally.name||S.allies.some(team=>team!==ally&&team.name.toLocaleLowerCase('ko-KR')===name.toLocaleLowerCase('ko-KR')))return;
    ally.name=name;commit();renderAllies();renderInspector();
  }else if(data.action==='pattern'&&ally&&(data.pattern===null||season7ValidPattern(data.pattern))){
    if((ally.season7Pattern??null)===data.pattern)return;
    if(data.pattern===null)delete ally.season7Pattern;
    else ally.season7Pattern=data.pattern;
    historyLastRecordAt=0;
    commit();renderAllies();syncTacticalQuickControls();
  }else if(data.action==='second-faction'){
    applySeason7SecondFaction();
  }else if(data.action==='color'&&ally&&FACTION_COLORS.some(faction=>faction.color===data.color)&&ally.color!==data.color){
    season7TeamColor(ally,data.color);commit();renderAllies();renderArrowChips();syncTacticalQuickControls();renderInspector();
  }else if(data.action==='add'&&typeof data.name==='string'&&/^a[0-9a-f-]{36}$/i.test(data.ally)&&!ally){
    addAlly(null,data.name,data.ally,data.color);
  }
}
function cellAt(sx,sy){`);
    replace(/if\(ptrs\.size===2\)\{const p=\[\.\.\.ptrs\.values\(\)\];pinch=/,
      'if(ptrs.size===2){season7PaintTap=null;season7PlanInput.cancel();const p=[...ptrs.values()];pinch=');
    replace(/  const worldLabel=worldLabelAtScreen\(sx,sy\);\n  if\(tool===/,`  if(season7PlanInput.start(e,sx,sy))return;
  if(tool==='erase'&&HOST_POLICY.canEdit&&season7PlanInput.eraseAt(sx,sy))return;
  if(season7CanMark()&&season7Brush.mode&&e.button===0&&ptrs.size===1){
    const tile=cellAt(sx,sy);
    const crystal=season7BrushCrystal(sx,sy);
    if(tile||crystal||season7PlacingOnWater())season7PaintTap={pointer:e.pointerId,key:tile?.key,crystal,bank:crystal?'':season7PaintBank(tile,sx,sy),x:e.clientX,y:e.clientY};
    panStart={sx,sy,ox:S.view.ox,oy:S.view.oy,candidate:true};
    return;
  }
  const worldLabel=worldLabelAtScreen(sx,sy);
  if(tool===`);
    replace(/S\.territory\[cell\.key\]=S\.curAlly;selKey=cell\.key;commit\(\);renderInspector\(\);/,`
    const bank=season7PaintBank(cell,sx,sy);
    if(bank!=='water'&&season7Claim(cell,bank,S.curAlly)){selKey=cell.key;commit();renderInspector();}`);
    replace(/else if\(tool==="erase"\)\{\n    if\(eraseArrow\(sx,sy\)\)return;/,`$&
    const bank=season7PaintBank(cell,sx,sy);
    if(bank!=='water'&&season7Claim(cell,bank,null)){selKey=cell.key;commit();renderInspector();return;}`);
    replace(/  if\(active&&worldLabelDrag\)/,'  if(active&&season7PlanInput.move(e,sx,sy))return;\n$&');
    replace(/function endp\(e\)\{/, '$&\n  season7PlanInput.end(e);\n  applySeason7Tile(e);');
    replace(/if\(S\.mapMode==="world"\)season7WorldViewport=/,
      'setSeason7Brush(\'\',null);\n  $&');
    replace(/function addAlly\(\)\{\n  const inp=document\.getElementById\("allyName"\),nm=inp\.value\.trim\(\)\.slice\(0,12\);/,
      'function addAlly(event,name,id,preferredColor){\n  const inp=document.getElementById("allyName"),nm=(name??inp.value).trim().slice(0,12);');
    replace(/const added=\{id:"a"\+Date\.now\(\)\.toString\(36\),name:nm/,
      'const added={id:id||"a"+Date.now().toString(36),name:nm');
    replace(/name:nm,color:col\};S\.allies\.push\(added\);/,
      'name:nm,color:pal.includes(preferredColor)||used.includes(preferredColor)?preferredColor:col};S.allies.push(added);');
    replace(/if\(event\.data\.type==="nxt-tactical-map:configure"\)\{/,
      `if(event.data.type==="nxt-tactical-map:territory"&&event.origin===${JSON.stringify(origin)}){season7TerritoryCommand(event.data);return;}\n    $&`);
    replace(/reply\(\{type:"nxt-tactical-map:loaded",summary,source:/g,
      'reply({type:"nxt-tactical-map:loaded",summary,allies:S.allies,source:');
  }

  function send(type,details={}){
    frame.contentWindow.postMessage({type:`nxt-tactical-map:${type}`,...details},origin);
  }
  function draftKey(target){
    return storageKey(target.owner,target.alliance)+(target.fileCopy?':copy':'');
  }

  function siteCount(state){
    return Object.values(state?.cells||{}).filter(c=>c?.poi).length;
  }

  function readDraft(target){
    const raw=localStorage.getItem(draftKey(target));
    target.saved=raw;
    target.preserved=!raw;
    target.protectDraft=false;
    target.unsaved=false;
    if(!raw)return null;
    if(raw.length>maxDraftLength)throw new Error('Draft is too large');
    const snapshot=JSON.parse(raw);
    if(!validState(snapshot))throw new Error('Invalid draft');
    return snapshot;
  }

  // Never write an imported file into the user's hand-built personal map.
  // Keep the version that was on disk before this editing session, and
  // reject stale tabs instead of letting a pagehide event replace a newer map.
  function saveDraft(target,raw,state){
    if(target.protectDraft)throw new Error('Protected draft');
    const key=draftKey(target),current=localStorage.getItem(key);
    if(current!==target.saved&&current!==raw)throw new Error('Newer draft');
    if(current!==raw){
      if(current&&!target.preserved&&snapshotContent(JSON.parse(current))!==snapshotContent(state)){
        localStorage.setItem(key+':previous',current);
        target.preserved=true;
      }
      localStorage.setItem(key,raw);
    }
    target.saved=raw;
    target.unsaved=false;
  }

  function backupState(state,kind){
    if(!validState(state))throw new Error('Invalid draft');
    const blob=new Blob([JSON.stringify(state)],{type:'application/json'});
    const url=URL.createObjectURL(blob),link=document.createElement('a');
    link.href=url;
    link.download=`213s7_${session.alliance}_${kind}_${siteCount(state)}개_${Date.now()}.json`;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  // Keep dated copies separate from both autosaves and server projects. A
  // transaction must commit before we report success, including quota checks.
  function localRecordOperation(mode,run){
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open('213-season7-snapshots',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('maps');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        try{
          const tx=db.transaction('maps',mode);
          tx.onabort=()=>reject(tx.error);
          const request=run(tx.objectStore('maps'));
          tx.oncomplete=()=>resolve(request.result);
        }catch(error){reject(error);}
        finally{db.close();}
      };
    });
  }
  const localPrefix=target=>storageKey(target.owner,target.alliance)+'/';
  const localTime=ms=>new Date(ms+9*3600000).toISOString();
  let localListRequest=0;
  async function listLocal(target,preferred=''){
    if(!target||!sessionCurrent()||target!==session)return;
    const ticket=++localListRequest,prefix=localPrefix(target);
    const current=()=>ticket===localListRequest&&target===session&&sessionCurrent();
    try{
      const keys=await localRecordOperation('readonly',store=>store.getAllKeys(IDBKeyRange.bound(prefix,prefix+'\uffff')));
      if(!current())return;
      files.LocalList.replaceChildren(...keys.reverse().map(key=>{
        const [date,ms]=key.slice(prefix.length).split('/');
        const time=localTime(+ms).slice(5,19).replace('T',' ');
        return new Option(date+' / 저장 '+time,key);
      }));
      if(preferred&&keys.includes(preferred))files.LocalList.value=preferred;
      files.LocalFiles.hidden=!keys.length;
    }catch(_){
      if(current())files.LocalFiles.hidden=true;
    }
  }
  function canSaveCopy(target){
    if(!target)return false;
    if(target.mapView)return canEditProgress(target);
    return !target.project||canEditProject(target);
  }

  function updateSaveHint(target=session){
    const day=files.LocalDate.value;
    const source=target?.localSourceDate||target?.progressDate||fullMapDate(target?.project?.title||'');
    const short=date=>date.slice(5).replace('-','/');
    const existing=target?.projects.some(row=>fullMapDate(row.title)===day||progress.dateFromTitle(row.title)===day);
    files.ShareHint.textContent=!progress.projectTitle(day)?'저장할 날짜를 선택하세요.':
      files.ShareDate.hidden?'이 브라우저에 날짜별로 보관합니다.':
      source&&source!==day?`${short(source)} 원본은 그대로 두고 ${short(day)} 기록을 추가합니다.`:
      existing?'같은 날짜의 기존 기록을 유지하고 새 버전을 추가합니다.':
      `${target.alliance} 운영진에게 현재 지도와 전략 표시를 공유합니다.`;
    files.AstHint.hidden=astTools.hidden||!astTogether.checked;
    astMarks.parentElement.hidden=files.AstHint.hidden;
    files.AstHint.textContent=astMarks.checked?'AST에 시설, 점령지, 화살표와 전략 표시를 공유합니다.':'AST에 시설과 점령지만 공유합니다.';
  }

  function refreshFiles(){
    const target=session;
    const ready=!!(sessionCurrent()&&target.loaded&&!target.loading&&!target.busy);
    files.LocalRecords.hidden=!canSaveCopy(target);
    files.Today.disabled=files.LocalSave.disabled=files.LocalDate.disabled=!ready||files.LocalRecords.hidden;
    files.LocalDelete.disabled=files.LocalList.disabled=!ready;
    files.LocalOpen.disabled=!ready||!!target.unsaved;
    files.RemoteList.hidden=!target?.workspace||sharedUI.projects.options.length<2;
    sharedUI.save.hidden=!canEditProject(target);
    files.DailyView.hidden=!target?.workspace;
    files.ShareDate.hidden=files.LocalRecords.hidden||!target?.workspace?.canEdit;
    files.ShareDate.disabled=!ready||files.ShareDate.hidden||target.createUnknown;
    updateSaveHint(target);
    files.Backup.disabled=!ready;
    files.Import.disabled=!ready||!!(target.mapView||target.project||target.unsaved);
    files.Previous.hidden=files.Reopen.hidden=true;
    if(!ready)return;
    const mode=target.mapView==='public'?'공용지도':target.mapView?'진행 기록':target.project?'공유 작업본':target.fileCopy?'별도 복사본':'내 작업본';
    files.DraftInfo.textContent=`${target.alliance} / ${mode} / 시설 ${siteCount(target.snapshot||geography)}개`+
      (target.unsaved?' / 기기 저장 실패, JSON 백업 필요':'');
    try{
      files.Previous.hidden=!!(target.project||target.mapView)||!localStorage.getItem(draftKey(target)+':previous');
      files.Reopen.hidden=files.Import.disabled||target.fileCopy||!localStorage.getItem(draftKey(target)+':copy');
    }catch(_){/* JSON export remains available even without browser storage. */}
  }

  function openFileCopy(target,raw,localDate=''){
    if(!sessionCurrent()||session!==target||target.unsaved)return;
    if(!localDate&&(target.busy||target.project||target.mapView))return;
    try{
      if(!raw||raw.length>maxDraftLength)throw new Error('File size');
      const state=JSON.parse(raw,(key,value)=>{
        if(['__proto__','prototype','constructor'].includes(key))throw new Error('Invalid key');
        return value;
      });
      if(!validState(state)||!siteCount(state)||!Object.values(state.cells).every(record)||
         !Object.keys(state.cells).every(key=>/^\d{1,2},\d{1,2}(,(?:v|p[1-8]))?$/.test(key)))throw new Error('Invalid map');
      if(!allowDraftSwitch(target)){sharedMessage('현재 편집을 유지했습니다.');return;}
      const key=storageKey(target.owner,target.alliance)+':copy';
      const old=localStorage.getItem(key);
      if(old&&old!==raw){
        if(!confirm('최근 복사본을 별도 보관하고 이 파일을 열까요? 내 작업본은 그대로 유지됩니다.'))return;
        localStorage.setItem(key+':previous',old);
      }
      localStorage.setItem(key,raw);
      switchDraft(target,null,true,localDate);
      if(old!==raw)target.preserved=true;
      sharedUI.menu.open=false;
    }catch(_){sharedMessage('복사본을 열지 못했습니다. 시즌 7 JSON 파일과 기기 저장 공간을 확인하세요. 내 작업본은 그대로입니다.');}
  }

  function addAtlasToPreviousDraft(state){
    if(!state||!geography||Object.values(state.cells).some(item=>item?.poi))return state;
    const labels=Array.isArray(state.worldLabels)?state.worldLabels:[];
    if(!labels.some(label=>label?.id==='season7-ark-label'))return state;
    const cells=window.Season7World.mergePreviousCells(geography.cells,state.cells);
    const hasCore=Object.values(cells).some(item=>item?.poi==='supreme');
    return {...state,cells,worldLabels:hasCore?labels.filter(label=>label?.id!=='season7-ark-label'):labels};
  }

  function readPreviousPlan(){
    if(!authorized()||!selectionOwner)return null;
    const key=`${selectedAlliance.toLowerCase()}-213-season7-plan-v1:${encodeURIComponent(selectionOwner)}`;
    try{
      const raw=localStorage.getItem(key),data=raw&&JSON.parse(raw);
      return data?.version===1&&Array.isArray(data.items)&&data.items.length?raw:null;
    }catch(_){return null;}
  }

  function renderTerritory(state){
    plan.TerritoryStyle.value=state?.season7TerritoryStyle==='sites'?'sites':'names';
    plan.NameSize.disabled=plan.TerritoryStyle.value==='sites';
    if(document.activeElement!==plan.NameSize)plan.NameSize.value=String(state?.season7NameSize||100);
    const counts=new Map(),crystals=new Map();
    for(const [key,owner] of Object.entries(state?.territory||{})){
      counts.set(owner,(counts.get(owner)||0)+(key.split(',').length===3 ? .5 : 1));
    }
    for(const cell of Object.values(state?.cells||{})){
      if(cell?.poi==='season7_crystal'&&cell.ally)crystals.set(cell.ally,(crystals.get(cell.ally)||0)+1);
    }
    const roster=(Array.isArray(state?.allies)?state.allies:[]).filter(team=>team?.name&&color(team.color));
    const teams=season7Grouped(roster.filter(team=>counts.has(team.id)||crystals.has(team.id)));
    const codes=season7TerritoryCodes(roster);
    const summary=teams.map(team=>[paintTeamName(team),team.color,counts.get(team.id),season7TeamStyle(roster,team).pattern,codes.get(team.id),crystals.get(team.id),team.season7NameColor,team.season7NameBg]);
    const signature=JSON.stringify(summary);
    if(legend.dataset.summary===signature)return;
    legend.dataset.summary=signature;
    legend.hidden=!summary.length;
    legend.replaceChildren(...summary.map(([name,,count,,code,sites],i)=>{
      const item=document.createElement('li'),key=document.createElement('i');
      season7Swatch(key,roster,teams[i]);
      key.setAttribute('aria-hidden','true');
      const badge=document.createElement('b');
      badge.textContent=code;
      const {season7NameColor:ink,season7NameBg:bg}=progress.season7Colors(teams[i]);
      if(bg)badge.style.backgroundColor=bg;
      if(ink||bg)badge.style.color=ink||season7AutoInk(bg);
      const totals=[count&&`${count}칸`,sites&&`크리스털 ${sites}개`].filter(Boolean).join(' / ');
      item.append(key,badge,document.createTextNode(` ${name} ${totals}`));
      return item;
    }));
  }

  function snapshotContent(state){
    const fields=['cells','territory','worldLabels','allies','points','levelPoints','walls','arrows','scenario','wallStyle','facilityDeletionLocked','season7Plans','season7TerritoryStyle','season7NameSize'];
    const maps=Object.fromEntries(Object.entries(state.tacticalMaps||{}).map(([key,map])=>{
      if(!record(map))return [key,map];
      const {zoom,panX,panY,...content}=map;
      return [key,content];
    }));
    return tacticalCanonical([...fields.map(key=>state[key]??null),maps]);
  }

  function canEditProject(target=session){
    return !!(target?.project&&!progress.advanceDate(target.project.title)&&
      target.workspace?.id===target.projectWorkspace&&target.workspace.canEdit);
  }

  function canEditProgress(target=session){
    return !!(target?.mapView==='progress'&&target.workspace?.canEdit&&target.base);
  }

  function facilityDeletionLocked(target=session){
    const setting=target?.snapshot?.facilityDeletionLocked;
    return typeof setting==='boolean'?setting:!!target?.project;
  }

  function canChangeFacilityLock(target=session){
    return !!target&&!target.mapView&&(!target.project||(canEditProject(target)&&target.workspace.role==='manage'));
  }

  function canMarkTerritory(){
    return !!(sessionCurrent()&&active()&&session.loaded&&!session.loading&&session.inWorld&&!strategyEditing&&
      (session.mapView?canEditProgress():!session.project||canEditProject()));
  }

  function renderPlacementChoices(){
    place.choices.replaceChildren(...geography.placementTools.map(({poi,name,description})=>{
      const button=document.createElement('button'),label=document.createElement('span');
      button.type='button';button.dataset.season7Poi=poi;
      button.setAttribute('aria-pressed',String(poi===placementKind));
      label.textContent=name;
      button.title=poi==='gate'?'관문 종류와 방향 선택':description;
      if(poi==='gate')button.setAttribute('aria-controls',gatePanel.id);
      button.append(window.Season7FacilityView.icon(poi),label);
      return button;
    }));
  }

  function showGateChoices(open,returnFocus=false){
    const trigger=place.choices.querySelector('[data-season7-poi="gate"]');
    trigger?.setAttribute('aria-expanded',String(open));
    place.panel.hidden=open;
    gatePanel.hidden=!open;
    if(open){
      gatePanel.scrollTop=0;
      const selected=place.gate.querySelector('[aria-pressed="true"]')||place.gate.firstElementChild;
      selected?.focus({preventScroll:true});
      selected?.scrollIntoView({block:'nearest'});
    }else if(returnFocus){
      trigger?.focus({preventScroll:true});
      trigger?.scrollIntoView({block:'nearest'});
    }
  }

  function renderPlacementLevel(){
    if(!geography||place.level.dataset.poi===placementKind)return;
    const choice=geography.placementTools.find(item=>item.poi===placementKind);
    const levels=choice?.levels||[];
    // Keep level-first placement available, but never carry a level across different tools.
    const preset=!place.level.dataset.poi?Number(place.level.value):0;
    place.level.dataset.poi=placementKind;
    place.level.disabled=!!placementKind&&!levels.length;
    const option=level=>new Option(`Lv.${level}`,String(level));
    if(!placementKind){
      const all=[...new Set(geography.placementTools.flatMap(item=>item.levels))].sort((a,b)=>a-b);
      place.level.replaceChildren(new Option('시설 기본값',''),...all.map(option));
    }else if(levels.length){
      const level=levels.includes(preset)?preset:placementLevels.get(placementKind)??levels[0];
      place.level.replaceChildren(...levels.map(option));
      place.level.value=String(level);
      placementLevels.set(placementKind,level);
    }else{
      const fixed={outpost_faction:1,home:7,supreme:7}[placementKind];
      place.level.replaceChildren(new Option(fixed?`Lv.${fixed} 고정`:'레벨 없음',''));
    }
  }

  function renderPlacementControls(){
    place.controls.hidden=!canMarkTerritory()||!!session?.mapView;
    renderPlacementLevel();
    place.menu.dataset.armed=String(!!placementKind);
    place.finish.hidden=!placementKind;
    if(placementKind!=='gate')placementGate='';
    const choice=geography?.placementTools.find(item=>item.poi===placementKind);
    const water=waterTools.get(placementKind);
    const name=placementKind==='rotate-gate'?'관문 방향':placementGate||water?.getAttribute('aria-label')||water?.textContent||choice?.name;
    const level=choice?.levels.length?` Lv.${place.level.value}`:'';
    placementSummary.querySelector("span").textContent=(placementKind==='season7_crystal'?'크리스털':name||'시설 배치')+level;
    placementSummary.title=water?.title||(name?`${name}${level} 배치 중`:'시설 배치');
    for(const button of place.choices.children)button.setAttribute('aria-pressed',String(button.dataset.season7Poi===placementKind));
    for(const button of place.gate.children)button.setAttribute('aria-pressed',String(button.dataset.season7Gate===placementGate));
    for(const [poi,button] of waterTools){
      button.hidden=!!session?.mapView;
      button.setAttribute('aria-pressed',String(poi===placementKind));
    }
    const locked=facilityDeletionLocked();
    facilityLock.setAttribute('aria-pressed',String(locked));
    facilityLock.textContent=locked?'시설 삭제 잠금 해제':'시설 삭제 잠금';
    facilityLock.disabled=!canChangeFacilityLock();
    facilityErase.hidden=!!session?.mapView;
    facilityErase.disabled=locked;
    facilityErase.title=locked?'시설 삭제 잠김':'시설 지우기';
    facilityErase.setAttribute('aria-label',facilityErase.title);
    gateRotate.setAttribute('aria-pressed',String(placementKind==='rotate-gate'));
    eraseMenu.dataset.armed=String(paintMode.startsWith('erase')||placementKind.startsWith('erase-'));
    paint.erase.setAttribute('aria-pressed',String(paintMode==='erase'));
    markErase.setAttribute('aria-pressed',String(paintMode==='erase-plan'));
    arrowErase.setAttribute('aria-pressed',String(paintMode==='erase-arrow'));
    facilityErase.setAttribute('aria-pressed',String(paintMode==='erase-facility'));
    const current=paintRoster.find(team=>team.id===paintAlliance);
    const activeLabel=document.getElementById('season7ActiveTool');
    activeLabel.textContent=paintMode==='plan'?'전략 표시':paintMode==='erase-plan'?'표시 지우기':placementKind?placementSummary.querySelector('span').textContent:
      paintMode.startsWith('erase')?'지우기':needsPaintAlliance(paintMode)&&current?paintTeamName(current)+' / '+(paintMode==='arrow'?'화살표':'색칠'):'';
  }

  function sendPlacement(){
    send('territory',{action:'placement',poi:placementKind,sub:placementGate,level:place.level.value,heading:gateDirection.value,requestId:++placementRequest});
  }

  function setPlacement(poi,gate=''){
    if(!canMarkTerritory()||session.mapView)return;
    const choice=poi==='rotate-gate'?{name:'관문 방향'}:geography.placementTools.find(item=>item.poi===poi);
    const water=waterTools.get(poi);
    if(poi&&!choice&&!water)return;
    if(poi==='gate'&&!Object.hasOwn(geography.gates,gate))return;
    placementKind=poi;
    placementGate=gate;
    renderPlacementLevel();
    if(paintMode)setPaintMode('');
    place.menu.open=eraseMenu.open=false;
    sendPlacement();
    const name=poi==='gate'?placementGate:choice?.levels?.length?`${choice.name} Lv.${place.level.value}`:choice?.name;
    place.status.textContent=water?water.title:poi==='rotate-gate'?'방향을 바꿀 관문 표식을 누르세요.':
      name?`${name} 선택 / ${poi==='pass'||poi==='gate'?'수로':'지도에서 배치할 위치'}를 누르세요.`:'맵 이동으로 전환했습니다.';
    renderPlacementControls();
  }

  function renderPaintOptions(allies){
    const list=(Array.isArray(allies)?allies:[]).filter(ally=>ally?.id&&ally?.name);
    const identity=JSON.stringify(list.map(({id,name,color})=>[id,name,color]));
    if(paint.alliance.dataset.roster!==identity){
      paint.alliance.dataset.roster=identity;
      const previous=inks.NameTeam.value;
      inks.NameTeam.replaceChildren(...season7Grouped(list).map(team=>new Option(paintTeamName(team),team.id)));
      if(list.some(team=>team.id===previous))inks.NameTeam.value=previous;
      paint.alliance.replaceChildren(new Option('연맹 선택',''),...season7Grouped(list).map(team=>new Option(paintTeamName(team),team.id)));
      if(list.length<50)paint.alliance.add(new Option('연맹 추가…',addAllianceOption));
    }
    paintRoster=list;
    const faction=season7SecondFaction(list);
    const ready=faction.every(({team})=>team&&team.color===geography.palette[1].color);
    secondFaction.querySelector('b').textContent=ready?'선택':'적용';
    secondFaction.dataset.ready=String(ready);
    if(session?.selectSecondFaction&&ready){
      session.selectSecondFaction=false;
      selectPaintTeam(faction.find(m=>m.name===session.alliance).team.id);
      return;
    }
    if(!paintRoster.some(ally=>ally.id===paintAlliance))paintAlliance=paintRoster[0]?.id||'';
    paint.alliance.value=paintAlliance;
    renderPaintControls();
  }

  // The strategy iframe and the main map share this picker. Select by id,
  // even when two alliances have the same color.
  function renderArrowTeams(root,teams,selected,teamName=team=>team.name){
    const roster=JSON.stringify(teams.map(({id,name,color,season7Pattern})=>[id,name,color,season7Pattern]));
    if(root.dataset.roster!==roster){
      root.dataset.roster=roster;
      const ordered=season7Grouped(teams);
      root.replaceChildren(...ordered.map((team,index)=>{
        const button=document.createElement('button'),swatch=document.createElement('i');
        button.type='button';button.dataset.arrowAlly=team.id;
        swatch.setAttribute('aria-hidden','true');
        season7Swatch(swatch,teams,team);
        const style=season7TeamStyle(teams,team);
        if(index&&ordered[index-1].color!==team.color&&(style.shared||season7TeamStyle(teams,ordered[index-1]).shared)){
          button.dataset.groupStart='';
        }
        if(style.shared||style.manual){
          button.title=teamName(team)+' / '+style.name;
          button.setAttribute('aria-label',button.title);
        }
        button.append(swatch,document.createTextNode(teamName(team)));
        return button;
      }));
    }
    for(const button of root.children){
      button.setAttribute('aria-pressed',String(button.dataset.arrowAlly===selected));
    }
  }

  function renderArrowChoices(){
    arrowTitle.textContent=editingArrow?'이 화살표의 연맹 변경':'진출 연맹 선택';
    arrowDone.textContent=editingArrow?'취소':paintMode==='arrow'?'그리기 완료':'닫기';
    const selected=editingArrow?editingArrow.ally:paintAlliance;
    renderArrowTeams(arrowChoices,paintRoster,selected,paintTeamName);
  }

  function positionOverviewMenu(menu){
    if(!menu.open)return;
    const rect=menu.querySelector('summary').getBoundingClientRect();
    const bar=menu.closest('.season7-mode-tabs').getBoundingClientRect();
    const below=window.innerHeight-bar.bottom-12,above=bar.top-12;
    const openAbove=below<160&&above>below;
    menu.toggleAttribute('data-above',openAbove);
    menu.style.setProperty('--panel-center',rect.left-bar.left+rect.width/2+'px');
    menu.style.setProperty('--panel-room',Math.max(0,openAbove?above:below)+'px');
    if(openAbove)menu.style.setProperty('--panel-bottom',window.innerHeight-bar.top+4+'px');
  }

  function renderPatterns(current,peers){
    patternField.hidden=!current;
    if(!current)return;
    const signature=JSON.stringify([current.id,peers]);
    if(patterns.dataset.group===signature)return;
    patterns.dataset.group=signature;
    const {name,pattern,manual}=season7TeamStyle(peers,current);
    patternLabel.textContent=paintTeamName(current)+' 무늬';
    patternState.textContent=(manual?'직접 선택 / ':'자동 / ')+name;
    const others=peers.filter(team=>team.id!==current.id&&team.season7Pattern===pattern);
    patternNotice.hidden=!manual||!others.length;
    patternNotice.textContent=patternNotice.hidden?'':others.map(paintTeamName).join(', ')+' 연맹도 이 무늬를 사용합니다.';
    if(!patterns.querySelector('button')){
      patterns.append(...['자동',...season7PatternNames].map((label,i)=>{
        const button=document.createElement('button'),chip=document.createElement('i');
        button.type='button';button.dataset.pattern=i===0?'auto':String(i-1);
        chip.setAttribute('aria-hidden','true');
        button.append(chip,document.createTextNode(label));
        return button;
      }));
    }
    const automatic=manual?season7TeamStyle(peers.map(t=>t===current?{...t,season7Pattern:undefined}:t),
      {...current,season7Pattern:undefined}).pattern:pattern;
    for(const button of patterns.querySelectorAll('button')){
      const value=button.dataset.pattern;
      const preview=value==='auto'?automatic:Number(value);
      season7PatternSwatch(button.firstElementChild,current.color,preview);
      button.setAttribute('aria-pressed',String(value===(manual?String(pattern):'auto')));
      button.title=value==='auto'?'자동 배정 / '+season7PatternNames[preview]:season7PatternNames[preview];
    }
  }

  function renderPaintControls(){
    renderPlacementControls();
    paint.controls.hidden=eraseMenu.hidden=!canMarkTerritory();
    const current=paintRoster.find(ally=>ally.id===paintAlliance);
    plan.PlanTools.hidden=!canMarkTerritory();
    mark.setMode(plan.PlanTools.hidden);
    if(inks.NameTeam.dataset.selected!==paintAlliance){
      inks.NameTeam.dataset.selected=paintAlliance;
      inks.NameTeam.value=paintAlliance;
    }
    renderNameColors();
    renderMarkColors();
    plan.PlanTeam.textContent=' / '+(current?paintTeamName(current):'연맹 선택');
    plan.PlanPlace.setAttribute('aria-pressed',String(paintMode==='plan'));
    plan.PlanErase.setAttribute('aria-pressed',String(paintMode==='erase-plan'));
    const swatch=color(current?.color)?current.color.toLowerCase():'';
    if(current)season7Swatch(paint.current,paintRoster,current);
    else paint.current.removeAttribute('style');
    const peers=paintRoster.filter(t=>String(t.color).toLowerCase()===swatch);
    paintPeers.hidden=peers.length<2;
    const signature=JSON.stringify(peers);
    if(paintPeers.dataset.group!==signature){
      paintPeers.dataset.group=signature;
      paintPeers.replaceChildren(...peers.map(team=>{
        const button=document.createElement('button'),chip=document.createElement('i'),caption=document.createElement('span'),note=document.createElement('small');
        button.type='button';button.dataset.ally=team.id;
        note.textContent=season7TeamStyle(paintRoster,team).name;
        season7Swatch(chip,paintRoster,team);
        caption.append(document.createTextNode(paintTeamName(team)),note);
        button.append(chip,caption);
        return button;
      }));
    }
    for(const button of paintPeers.children)button.setAttribute('aria-pressed',String(button.dataset.ally===paintAlliance));
    renderPatterns(current,peers);
    addTeam.disabled=paintRoster.length>=50;
    const faction=geography?.palette.find(item=>item.color===swatch)?.name;
    newLabel.textContent=faction?faction+' 진영 / 새 연맹 이름':'새 연맹 이름';
    addTeam.title=addTeam.disabled?'한 지도에 최대 50개 연맹까지 등록할 수 있습니다.':newLabel.textContent;
    const name=current?paintTeamName(current):'';
    const editedTeam=`${paintAlliance}:${name}`;
    if(paint.name.dataset.team!==editedTeam){
      paint.name.dataset.team=editedTeam;
      paint.name.value=geography?.palette.some(item=>item.name===name)?'':name;
      paint.name.setCustomValidity('');
    }
    paint.color.value=geography?.palette.some(item=>item.color===swatch)?swatch:'';
    paint.color.disabled=paint.name.disabled=!current;
    arrowDraw.disabled=!current;
    if(paint.controls.hidden)arrowMenu.open=false;
    const drawing=paintMode==='arrow';
    quickArrow.style.setProperty('--arrow-ink',swatch||'#e0eee8');
    quickArrow.querySelector('span').textContent=drawing?name:'화살표';
    quickArrow.setAttribute('aria-pressed',String(paintMode==='arrow'));
    quickArrow.title='진출 화살표 / '+(drawing?name+' / 연맹 변경':'연맹 선택');
    quickArrow.setAttribute('aria-label',quickArrow.title);
    if(arrowMenu.open)renderArrowChoices();
    paint.rename.disabled=!current||!paint.name.value.trim()||paint.name.value.trim()===current.name;
    paint.toggle.setAttribute('aria-pressed',String(!!paintMode));
    paint.toggletext.textContent=paintMode.startsWith('erase')?'지우기 완료':paintMode==='plan'?'표시 완료':paintMode==='arrow'?'화살표 완료':paintMode?'색칠 완료':'영역 색칠';
    paint.toggle.title=name?`${paint.toggletext.textContent} / ${name}`:paint.toggletext.textContent;
    paint.toggle.setAttribute('aria-label',paint.toggle.title);
    paint.toggle.dataset.mobile=paintMode?'완료':'색칠';
    for(const button of paint.swatches.children){
      const fixed=geography.palette.find(item=>item.color===button.dataset.season7Color);
      const team=teamForPaintColor(fixed);
      const group=paintRoster.filter(t=>String(t.color).toLowerCase()===fixed.color);
      const alias=group.length>1?group.length+'개 연맹':team&&paintTeamName(team)!==fixed.name?paintTeamName(team):'';
      button.querySelector('small').textContent=alias;
      button.setAttribute('aria-label',alias?`${fixed.name}, ${alias}`:fixed.name);
      button.disabled=!team&&paintRoster.length>=50;
      button.setAttribute('aria-pressed',String(fixed.color===swatch));
    }
  }

  function setPaintMode(mode){
    if(!canMarkTerritory())return;
    if(mode==='erase-facility'&&(session.mapView||facilityDeletionLocked()))return;
    if(needsPaintAlliance(mode)&&!paintAlliance){paint.menu.open=true;paint.alliance.focus();return;}
    if(mode){placementKind='';place.menu.open=false;}
    paintMode=mode;
    arrowMenu.open=paint.menu.open=eraseMenu.open=false;
    mark.menu.open=false;
    sendBrush();
    const team=paintRoster.find(ally=>ally.id===paintAlliance);
    const name=team?paintTeamName(team):'선택한 연맹';
    const modeHelp={
      paint:`${name} 점령 / 땅이나 크리스털을 누르세요.`,
      erase:'점령 표시를 지울 땅이나 크리스털을 누르세요.',
      arrow:`${name} 진출 화살표 / 출발점에서 목표 방향으로 끌어 주세요.`,
      'erase-arrow':'지울 화살표의 선을 누르세요.',
      'erase-facility':'지울 시설 표식을 누르세요.',
    };
    paint.status.textContent=modeHelp[mode]||'전체 맵 편집을 마쳤습니다.';
    renderPaintControls();
  }

  function teamForPaintColor(fixed){
    const matches=paintRoster.filter(team=>String(team.color).toLowerCase()===fixed.color);
    return matches.find(team=>team.id===paintAlliance)||matches.find(team=>paintTeamName(team)!==fixed.name)||matches[0];
  }

  function needsPaintAlliance(mode){return mode==='paint'||mode==='arrow'||mode==='plan';}

  function sendBrush(){
    const note=paintMode==='plan'||paintMode==='erase-plan';
    send('territory',note?planMessage(paintMode):{action:'brush',mode:paintMode,ally:paintAlliance});
  }

  function planMessage(mode){
    return {action:'plan',mode,ally:paintAlliance,request:editingPlan,kind:plan.PlanKind.value,
      text:plan.PlanText.value,size:plan.PlanSize.valueAsNumber,width:plan.PlanWidth.valueAsNumber,date:plan.PlanDate.value,
      diameter:diameter.valueAsNumber,...(editMarkColors||newMarkColors)};
  }

  function colorSample(input,hex){
    input.dataset.hex=hex;
    if(document.activeElement!==input){
      if(input.value!==hex)input.value=hex;
      input.removeAttribute('aria-invalid');
    }
    input.parentElement.style.setProperty('--sample',hex);
  }

  function colorPreview(prefix,label,ink,bg){
    const sample=inks[prefix+'Preview'];
    sample.textContent=label;
    sample.style.backgroundColor=bg;
    sample.style.color=ink;
    const fgLight=season7Luminance(ink),bgLight=season7Luminance(bg);
    inks[prefix+'Warning'].hidden=(Math.max(fgLight,bgLight)+.05)/(Math.min(fgLight,bgLight)+.05)>=4.5;
  }

  function renderNameColors(preview){
    const team=paintRoster.find(t=>t.id===inks.NameTeam.value);
    const colors=preview||progress.season7Colors(team);
    const bg=colors.season7NameBg||'#0a1d18';
    const ink=colors.season7NameColor||(colors.season7NameBg?season7AutoInk(bg):'#fffdf4');
    colorSample(inks.NameColor,ink);
    colorSample(inks.NameBg,bg);
    syncInkPalette('Name');
    colorPreview('Name',team?paintTeamName(team):'연맹 선택',ink,bg);
    inks.NameAuto.disabled=!colors.season7NameColor;
    inks.NameReset.disabled=!colors.season7NameColor&&!colors.season7NameBg;
    inks.NameAll.disabled=!team;
  }

  function renderMarkColors(){
    const colors=editMarkColors||newMarkColors;
    const ally=paintRoster.find(t=>t.id===paintAlliance);
    const accent=colors.color||(color(ally?.color)?ally.color.toLowerCase():'#ffcd73');
    const bg=colors.bgColor||'#0d201c';
    const ink=colors.textColor||(colors.bgColor?season7AutoInk(bg):'#fffcf4');
    colorSample(inks.PlanColor,accent);
    colorSample(inks.PlanTextColor,ink);
    colorSample(inks.PlanBg,bg);
    syncInkPalette('Plan');
    colorPreview('Plan',colors.color?'직접 지정':'연맹색',ink,bg);
    inks.PlanPreview.style.setProperty('--marker',accent);
    inks.PlanPreview.style.borderColor=accent;
    inks.PlanAuto.disabled=!colors.textColor;
    inks.PlanFollow.disabled=!colors.color;
    inks.PlanReset.disabled=!Object.keys(colors).length;
  }

  function updatePlanPanel(){
    const date=plan.PlanKind.value==='date';
    const circle=plan.PlanKind.value==='circle';
    document.getElementById('season7CircleRow').hidden=!circle;
    plan.PlanSize.closest('label').firstChild.textContent=circle?'글자 / 선 굵기':'글자 / 마커';
    plan.PlanDateRow.hidden=!date;
    plan.PlanEdit.hidden=!editingPlan;
    plan.PlanPlace.textContent=editingPlan?'변경 적용':'표시 찍기';
    plan.PlanErase.textContent=editingPlan?'새로 찍기':'표시 지우기';
    plan.PlanTip.textContent=circle?'원 지름은 0.2~20칸입니다. 테두리를 끌면 이동하고 금색 점을 끌면 커지거나 작아집니다.':
      editingPlan?'문구, 색상, 크기를 바꾼 뒤 변경 적용을 누르세요.':
      '땅이나 건물 위에 찍고 끌어 옮기세요. 금색 점을 끌면 상자 크기가 바뀝니다. 완료 후 표시를 누르면 수정할 수 있습니다.';
    plan.PlanText.placeholder=date?'날짜 선택 또는 직접 입력':'예) 12/30 AST 점령';
    plan.PlanText.setCustomValidity('');
  }

  function selectPaintTeam(id){
    paintAlliance=id;
    paint.alliance.value=id;
    if(needsPaintAlliance(paintMode)){
      if(!id)paintMode='';
      sendBrush();
    }
    renderPaintControls();
  }

  function addPaintTeam(name,swatch){
    if(paintRoster.length>=50)return;
    paintAlliance=`a${crypto.randomUUID()}`;
    send('territory',{action:'add',ally:paintAlliance,name,color:swatch});
    if(needsPaintAlliance(paintMode))sendBrush();
  }

  function choosePaintColor(value){
    if(!canMarkTerritory())return;
    const fixed=geography.palette.find(item=>item.color===value);
    if(!fixed)return;
    const team=teamForPaintColor(fixed);
    if(team){selectPaintTeam(team.id);return;}
    const name=paintRoster.some(item=>item.name===fixed.name)?`${fixed.name} 영역`:fixed.name;
    addPaintTeam(name,fixed.color);
  }

  function choosePaintAlliance(){
    if(!canMarkTerritory())return;
    const value=paint.alliance.value;
    if(value!==addAllianceOption){selectPaintTeam(value);return;}
    paint.alliance.value=paintAlliance;
    toggleTeamEntry(true);
  }

  function toggleTeamEntry(open){
    addRow.hidden=!open;
    addTeam.setAttribute('aria-expanded',String(open));
    newTeam.value='';
    newTeam.setCustomValidity('');
    createTeam.disabled=true;
    if(open)newTeam.focus();
  }

  function createPaintTeam(){
    const name=newTeam.value.trim().slice(0,12);
    if(!canMarkTerritory()||!name||addRow.hidden||paintRoster.length>=50)return;
    const existing=paintRoster.find(ally=>ally.name.toLocaleLowerCase('ko-KR')===name.toLocaleLowerCase('ko-KR'));
    if(existing){
      newTeam.setCustomValidity('이미 사용 중인 연맹명입니다. 선택한 연맹 목록에서 골라 주세요.');
      newTeam.reportValidity();return;
    }
    const swatch=paintRoster.find(t=>t.id===paintAlliance)?.color||geography.palette[0].color;
    toggleTeamEntry(false);
    addPaintTeam(name,swatch);
    addTeam.focus({preventScroll:true});
  }

  function renamePaintAlliance(){
    if(!canMarkTerritory()||paint.rename.disabled)return;
    const name=paint.name.value.trim().slice(0,12);
    if(paintRoster.some(team=>team.id!==paintAlliance&&team.name.toLocaleLowerCase('ko-KR')===name.toLocaleLowerCase('ko-KR'))){
      paint.name.setCustomValidity('이미 사용 중인 연맹 이름입니다. 선택한 연맹 목록에서 골라 주세요.');
      paint.name.reportValidity();
      return;
    }
    send('territory',{action:'rename',ally:paintAlliance,name});
  }

  function configureMode(target,returnWorld=false){
    paintMode='';placementKind='';editingArrow=null;arrowMenu.open=paint.menu.open=place.menu.open=eraseMenu.open=false;
    const canWrite=target.mapView?canEditProgress(target):!target.project||canEditProject(target);
    const editing=!target.mapView&&strategyEditing&&canWrite;
    const role=canWrite?'edit':'view';
    const id=target.mapView?target.workspace?.id:target.project?target.projectWorkspace:'season7-local';
    const viewMode=target.mapView?'shared':target.project?(editing?'project-edit':'project'):'personal';
    send('configure',{
      canEdit:editing,workspaceCanEdit:canWrite,watermarkLevel:2,workspaceId:id,workspaceRole:role,viewMode,
      season7CreatorMark:mark.settings(),
      season7Overview:!editing,returnWorld,facilityLockByDefault:!!(target.project||target.mapView),
      season7FacilitiesEditable:!target.mapView,
      canChangeFacilityLock:canChangeFacilityLock(target),
    });
    send('workspace-context',{
      workspaces:[{id,server_name:'213',alliance_name:target.alliance,role}],workspaceId:id,role,viewMode,canEdit:editing,canManage:false,
      currentProjectId:target.project?.id||null,currentProjectTitle:target.project?.title||'',
    });
    renderPaintControls();
  }

  function sharedMessage(message){
    sharedUI.status.textContent=message;
  }

  function sharedStatus(target=session){
    if(target?.unsaved)return '기기 저장 실패 / 저장 및 열기에서 JSON 백업을 받으세요.';
    if(target?.fileCopy)return (target.localSourceDate||'별도')+' 복사본 / 내 작업본 유지';
    if(target?.mapView==='public')return '공용지도 / 보기 전용';
    if(target?.mapView==='progress'){
      const label=progress.dateLabel(target.progressDate);
      return `${label} / ${!canEditProgress(target)?'보기 전용':target.dirty?'저장할 변경사항 있음':target.progressProject?'저장됨':'작성 중'}`;
    }
    if(!target?.project)return target?.protectDraft?'저장본을 읽지 못했습니다. JSON 백업을 사용하세요.':'이 기기에 저장';
    const label=target.project.title;
    if(!canEditProject(target))return `${label} / 보기 전용`;
    return `${label} / ${target.dirty?'저장할 변경사항 있음':'공유 작업본'}`;
  }

  function canPublishAst(target){
    return !!(target?.alliance==='NXT'&&target.workspace?.role==='manage'&&target.workspace.canPublishAst);
  }
  function viewingCopy(target=session){
    return target?.mapView==='public'||!!(target?.project&&!canEditProject(target));
  }

  function updateSharedControls(){
    const ready=!!(sessionCurrent()&&session.loaded&&!session.loading),idle=ready&&!session.busy;
    savePng.disabled=!idle;
    const canCreate=!!(session?.workspace?.canEdit&&!session.project&&!session.mapView);
    const canCreateProgress=!!(session?.workspace?.canEdit&&session.base);
    const canPublish=!!(session?.workspace?.role==='manage'&&session.baseChecked&&!session.mapView);
    sharedUI.projects.disabled=!idle||sharedUI.projects.options.length<2;
    sharedUI.open.disabled=!idle||!session.workspace||!sharedUI.projects.value;
    sharedUI.reload.disabled=!idle;
    sharedUI.personal.hidden=!(session?.project||session?.mapView||session?.fileCopy);
    sharedUI.personal.disabled=!idle||sharedUI.personal.hidden;
    sharedUI.save.disabled=!idle||!canEditProject()||!session.dirty;
    sharedUI.createrow.hidden=!canCreate;
    sharedUI.name.disabled=!idle||!canCreate;
    sharedUI.create.disabled=!idle||!canCreate||session.createUnknown||!sharedUI.name.value.trim();
    publicOpen.disabled=!idle;
    publicOpen.setAttribute('aria-pressed',String(session?.mapView==='public'));
    publicPublish.hidden=!canPublish;
    publicPublish.disabled=!idle||!canPublish;
    astTools.hidden=!canPublishAst(session)||!canSaveCopy(session);
    astPublish.hidden=!canPublishAst(session)||!session?.baseChecked||!session?.base;
    astPublish.disabled=!idle||astPublish.hidden;
    files.PublishHint.hidden=publicPublish.hidden&&astPublish.hidden;
    files.BaseOptions.hidden=files.PublishHint.hidden&&!canCreateProgress;
    progressUI.list.disabled=!idle||progressUI.list.options.length<2;
    progressUI.open.disabled=!idle||!progressUI.list.value||!!progressUI.list.selectedOptions[0]?.disabled;
    files.AstRecordOptions.hidden=!canPublishAst(session)||!progressUI.list.value;
    astRecord.disabled=files.AstRecordMarks.disabled=files.AstRecordOptions.hidden||progressUI.open.disabled;
    const datedProject=canEditProject()&&fullMapDate(session.project.title);
    astTogether.disabled=astMarks.disabled=!idle||astTools.hidden;
    const together=!astTools.hidden&&astTogether.checked;
    files.ShareDate.textContent=together?'NXT와 AST에 저장':`${session?.alliance||''} 새 기록 저장`;
    progressUI.save.textContent=`${session?.progressDate||''} 진행 기록 ${session?.progressProject?'덮어쓰기':'저장'}${together?' 및 AST 공유':''}`;
    sharedUI.save.textContent=datedProject?`${session.project.title} 덮어쓰기${together?' 및 AST 공유':''}`:'열린 공유본에 저장';
    progressUI.createrow.hidden=!canCreateProgress;
    progressUI.date.disabled=!idle||!canCreateProgress;
    progressUI.create.disabled=!idle||!canCreateProgress||!progress.projectTitle(progressUI.date.value);
    progressUI.save.hidden=!canEditProgress();
    progressUI.save.disabled=!idle||!canEditProgress()||session.progressCreateUnknown||(!session.dirty&&!!session.progressProject);
    refreshFiles();
    renderPaintControls();
  }

  // Daily snapshots include the full map. Older [S7] progress records are
  // overlays on a published base and still use their original loader.
  function fullMapDate(title){
    const advance=progress.advanceDate(title);
    if(advance)return advance;
    const match=/^(\d{4}-\d{2}-\d{2})(?: 지도(?: #\d+)?)?$/.exec(title);
    return match&&progress.projectTitle(match[1])?match[1]:'';
  }
  function showSharedProjects(target, preferred){
    const dateOf=project=>progress.dateFromTitle(project.title)||fullMapDate(project.title);
    const keep=String(preferred||sharedUI.projects.value||target.project?.id||'');
    const options=target.projects.filter(project=>!dateOf(project)).map(({id,title})=>new Option(title,String(id)));
    sharedUI.projects.replaceChildren(new Option('작업본 선택',''),...options);
    if(options.some(option=>option.value===keep))sharedUI.projects.value=keep;
    const previous=String(progressUI.list.value||target.progressProject?.id||'');
    const records=target.projects.filter(dateOf).sort((a,b)=>dateOf(b).localeCompare(dateOf(a))||b.id-a.id);
    const dateCounts=new Map();
    for(const row of records){const date=dateOf(row);dateCounts.set(date,(dateCounts.get(date)||0)+1);}
    progressUI.list.replaceChildren(new Option(records.length?'공유 날짜 선택':'등록된 공유 기록 없음',''),...records.map(row=>{
      const date=dateOf(row),full=fullMapDate(row.title);
      const label=full?row.title:progress.dateLabel(date)+(dateCounts.get(date)>1?' #'+row.id:'');
      const option=new Option(label+(row.created_by?' / '+row.created_by:''),String(row.id));
      option.disabled=!full&&!target.base;
      return option;
    }));
    const choice=preferred||previous;
    if(records.some(row=>String(row.id)===String(choice)))progressUI.list.value=String(choice);
    else if(records.length)progressUI.list.selectedIndex=Math.max(0,Array.from(progressUI.list.options).findIndex((opt,i)=>i>0&&!opt.disabled));
    updateSharedControls();
  }

  function sharedErrorText(error){
    if(error?.code==='snapshot')return '지도가 응답하지 않아 저장을 중단했습니다. 현재 화면을 유지한 채 JSON 백업을 받고 다시 시도하세요.';
    if(error?.code==='verify')return '게시된 배치가 현재 지도와 일치하지 않습니다. 개인 작업본은 유지됩니다. 새로고침으로 게시 상태를 확인하세요.';
    if(error?.code==='malformed')return '공유 작업공간 응답을 확인하지 못했습니다. 배치와 권한을 확인한 뒤 다시 시도하세요.';
    if(error?.code==='conflict')return '다른 운영진이 먼저 저장했습니다. 현재 편집본을 유지했습니다. 파일로 백업한 뒤 최신본을 열 수 있습니다.';
    if(error?.outcomeUnknown)return '서버의 저장 여부를 확인하지 못했습니다. 작업본 목록을 새로고침해 확인하세요.';
    if(error?.code==='timeout')return '공유 작업본 조회가 지연되고 있습니다. 다시 불러올 수 있습니다.';
    if(error?.code==='auth'||error?.code==='stale')return '공유 작업본 권한을 다시 확인해 주세요.';
    if(error?.code==='invalid')return '작업본 이름 또는 지도 데이터 크기를 확인해 주세요.';
    if(error?.code==='not_found')return '선택한 공유 작업본을 찾지 못했습니다.';
    return '시즌 7 공유 작업본을 불러오거나 저장하지 못했습니다.';
  }

  function currentOperation(target, operation){
    return sessionCurrent()&&session===target&&target.busy===operation;
  }

  async function withShared(task,writing=false,local=false){
    if(!sessionCurrent()||!session.loaded||session.loading||session.busy)return;
    if(!local&&!sharedApi){sharedMessage('공유 기능을 불러오지 못했습니다. 현재 지도는 JSON 백업으로 받을 수 있습니다.');return;}
    const target=session,operation={writing};
    target.busy=operation;
    updateSharedControls();
    const stillCurrent=()=>currentOperation(target,operation);
    try{await task(target,stillCurrent);}
    catch(error){
      if(stillCurrent()){
        const message=sharedErrorText(error);
        sharedMessage(message);
        if(!sharedUI.menu.open)status.textContent=message;
      }
    }
    finally{if(stillCurrent()){target.busy=null;updateSharedControls();}}
  }

  async function loadSharedWorkspace(target,stillCurrent){
    sharedMessage(`213 ${target.alliance} 작업공간을 확인하는 중입니다.`);
    target.workspace=null;
    if(target.project||target.mapView)configureMode(target);
    const workspace=await sharedApi.discover(target.alliance);
    if(!stillCurrent())return false;
    if(!workspace){
      target.projects=[];target.base=null;target.baseChecked=false;
      if((target.project||target.mapView)&&!target.dirty)switchDraft(target,null);
      showSharedProjects(target);
      if(target.dirty){
        sharedMessage('공유 미연결 / 편집 중인 지도를 유지했습니다. JSON 백업을 받거나 다시 연결하세요.');
        return false;
      }
      sharedMessage(`213 ${target.alliance} 공유 미연결 / 이 기기에 저장할 수 있습니다. 관리 → 전략맵 권한 → 시즌 7에서 작업공간과 계정 배정을 확인하세요.`);
      return false;
    }
    const [list,baseResult]=await Promise.all([
      sharedApi.list(workspace).then(projects=>({projects}),error=>({error})),sharedApi.readBase(workspace).then(base=>({base}),error=>({error})),
    ]);
    if(!stillCurrent())return false;
    target.workspace=workspace;target.projects=list.projects||[];target.needsList=!!list.error;
    target.base=baseResult.base??null;target.baseChecked=!baseResult.error;
    if(!list.error){target.createUnknown=false;target.progressCreateUnknown=false;}
    if(target.project||target.mapView)configureMode(target);
    status.textContent=sharedStatus(target);
    showSharedProjects(target);
    return true;
  }

  async function reloadShared(){
    await withShared(async(target,stillCurrent)=>{
      if(!await loadSharedWorkspace(target,stillCurrent))return;
      sharedMessage(!target.baseChecked?'공용지도를 확인하지 못했습니다. 다시 열어 주세요.':
        target.needsList?'작업본 목록만 불러오지 못했습니다. 공용지도는 확인했습니다.':
        target.projects.some(p=>fullMapDate(p.title)||progress.dateFromTitle(p.title))?sharedStatus(target):
        target.workspace.role!=='manage'?'공용지도 게시에는 이 작업공간의 관리 권한이 필요합니다.':
        target.base?'공용지도와 진행 기록을 확인했습니다.':'게시된 공용지도가 없습니다.');
    });
  }

  function openSharedMenu(){
    if(session?.publicNotice){session.publicNotice=false;return;}
    if(!session?.workspace||!session.baseChecked||session.createUnknown||session.progressCreateUnknown){
      void reloadShared();
    }else{
      // The opening bundle already authenticated this workspace and supplied the base.
      void withShared(async(target,stillCurrent)=>{
        const projects=await sharedApi.list(target.workspace).catch(()=>null);
        if(!stillCurrent())return;
        if(!projects){sharedMessage('작업본 목록만 불러오지 못했습니다. 공용지도는 확인했습니다.');return;}
        target.projects=projects;target.needsList=false;
        showSharedProjects(target);
        sharedMessage(target.alliance+' / '+sharedStatus(target));
      });
    }
  }

  function switchDraft(target,project,fileCopy=false,localDate=''){
    resetPublish();
    defaultMapDate(true);
    target.localSourceDate=localDate;
    strategyEditing=false;
    target.fileCopy=fileCopy;
    let personal=null;
    if(!project)try{personal=readDraft(target);}catch(_){target.protectDraft=true;}
    const snapshot=addAtlasToPreviousDraft(project?project.state:personal);
    const baseline=project?snapshotContent(snapshot):null;
    if(!project&&target.mapView==='public')target.baseChecked=false;
    target.project=project;
    target.projectWorkspace=project?target.workspace.id:null;
    target.mapView='';target.progressDate='';target.progressProject=null;
    target.snapshot=snapshot;
    target.baseline=baseline;
    target.dirty=false;
    target.loading=true;
    status.textContent='작업본을 여는 중입니다.';
    renderMode();
    configureMode(target,true);
    displaySnapshot(target.snapshot,project?'season7-shared':'season7-local');
    updateSharedControls();
  }

  function displaySnapshot(state,source){
    renderTerritory(state);
    if(state)send('load-state',{state:{...state,mapMode:'world'},source});
    else send('reset-state');
  }

  function allowDraftSwitch(target){
    if(target.unsaved){sharedMessage('기기에 저장되지 않았습니다. 먼저 JSON 백업을 받으세요.');return false;}
    return !target.dirty||!(target.project||target.mapView==='progress')||confirm('저장하지 않은 변경사항이 있습니다. 현재 편집을 닫을까요?');
  }

  function openMapView(target,mapView,date='',project=null){
    resetPublish();
    defaultMapDate(true);
    if(date&&!project)files.LocalDate.value=date;
    target.localSourceDate='';
    target.fileCopy=false;
    const base=progress.publicState(target.base.state,geography.allies);
    const snapshot=project?progress.compose(base,project.state):base;
    target.project=null;target.projectWorkspace=null;
    target.mapView=mapView;target.progressDate=date;target.progressProject=project;
    target.snapshot=snapshot;
    target.baseline=date?JSON.stringify(progress.overlayState(snapshot,date)):null;
    target.dirty=false;target.loading=true;
    strategyEditing=false;renderMode();
    configureMode(target,true);
    displaySnapshot(snapshot,mapView==='public'?'season7-public':'season7-progress');
    sharedMessage(mapView==='public'?`${target.alliance} 공용지도 / 보기 전용`:progress.dateLabel(date));
    updateSharedControls();
    sharedUI.menu.open=false;
  }

  async function openPublic(){
    if(!sessionCurrent()||session.busy||session.loading)return;
    const source=session;
    if(strategyEditing||!source.inWorld)select(false);
    status.textContent='공용지도를 확인하고 있습니다.';
    let opened=false,cancelled=false;
    await withShared(async(target,stillCurrent)=>{
      const needsWorkspace=!target.workspace||!target.baseChecked;
      if(needsWorkspace&&!await loadSharedWorkspace(target,stillCurrent)){
        if(stillCurrent())status.textContent=sharedUI.status.textContent;
        return;
      }
      const base=needsWorkspace&&target.baseChecked?target.base:await sharedApi.readBase(target.workspace);
      if(!stillCurrent())return;
      target.baseChecked=true;target.base=base;
      if(!base){
        const message='게시된 공용지도가 없습니다.';
        sharedMessage(message);status.textContent=message;return;
      }
      if(!allowDraftSwitch(target)){cancelled=true;status.textContent=sharedStatus(target);return;}
      openMapView(target,'public');
      opened=true;
    });
    if(!opened&&!cancelled&&session===source&&sessionCurrent()){
      status.textContent=sharedUI.status.textContent;
      if(!sharedUI.menu.open){
        source.publicNotice=true;
        sharedUI.menu.open=true;
      }
    }
  }

  function resetPublish(){
    publicPublish.textContent='공용지도 게시';
    publicPublish.removeAttribute('data-confirm');
    files.CancelPublish.hidden=true;
    if(session)session.publishCheck=null;
  }

  async function publishPublic(){
    await withShared(async(target,stillCurrent)=>{
      if(target.workspace?.role!=='manage'||!target.baseChecked||target.mapView)return;
      sharedMessage('게시할 지도의 시설과 수로를 확인하고 있습니다.');
      const draft=await requestSnapshot(target);
      if(!stillCurrent())return;
      const state=progress.publicState(draft,geography.allies);
      const count=siteCount(state),before=siteCount(target.base?.state);
      if(!count){sharedMessage('시설이 없는 지도는 게시하지 않았습니다. 내 작업본을 확인하세요.');return;}
      const check=tacticalCanonical([target.base?.state,state]);
      if(target.base&&target.publishCheck!==check){
        target.publishCheck=check;
        publicPublish.textContent=target.alliance+' 공용지도 교체 확정';
        publicPublish.dataset.confirm='true';
        files.CancelPublish.hidden=false;
        sharedMessage(`${target.alliance} 기존 시설 ${before}개 → ${count}개 / 땅과 전략 표시는 제외됩니다. 교체하려면 확정을 누르세요.`);
        return;
      }
      resetPublish();
      sharedMessage(`${target.alliance} 시설 ${count}개 게시 중 / 서버에서 다시 확인합니다.`);
      await sharedApi.publishBase(target.workspace,state,target.base);
      if(!stillCurrent())return;
      const base=await sharedApi.readBase(target.workspace);
      if(!stillCurrent())return;
      if(!base||tacticalCanonical(base.state)!==tacticalCanonical(state))throw Object.assign(new Error(),{code:'verify'});
      target.base=base;
      status.textContent=`${target.alliance} 공용지도 게시 확인 / 시설 ${count}개`;
      sharedMessage(target.workspace.canPublishAst?'NXT 공용지도를 게시했습니다. 같은 배치를 공유하려면 AST에 공용지도 게시를 누르세요.':
        '공용지도를 게시했습니다. 위의 공용지도 버튼으로 열 수 있습니다.');
    },true);
  }

  async function publishAstLayout(){
    await withShared(async(target,stillCurrent)=>{
      if(!canPublishAst(target)||!target.baseChecked||!target.base)return;
      const [source,destination]=await Promise.all([sharedApi.readBase(target.workspace),sharedApi.openWorkspace('AST')]);
      if(!stillCurrent())return;
      if(destination?.workspace.role!=='manage'){
        sharedMessage('AST 공용지도를 게시하려면 AST 관리 권한이 필요합니다.');return;
      }
      if(!source||tacticalCanonical(source.state)!==tacticalCanonical(target.base.state)){
        sharedMessage('NXT 공용지도가 변경되었습니다. 공용지도를 다시 열어 주세요.');return;
      }
      const state=progress.copyLayout(source.state,destination.base?.state,geography.allies);
      if(!siteCount(state)){sharedMessage('게시된 NXT 공용지도에 시설이 없습니다.');return;}
      if(destination.base&&tacticalCanonical(state)===tacticalCanonical(destination.base.state)){
        sharedMessage('AST에 이미 같은 공용지도가 게시되어 있습니다.');return;
      }
      const action=destination.base?'기존 AST 공용지도의 배치를 교체합니다.':'AST 공용지도를 새로 만듭니다.';
      if(!confirm('게시된 NXT 공용지도에서 시설 '+siteCount(state)+'개와 수로를 AST에도 게시할까요?\n'+action+
        '\n개인 작업본, 점령 기록, 상세 전투 계획은 복사하지 않습니다.'))return;
      sharedMessage('AST 공용지도를 게시하는 중입니다.');
      await sharedApi.publishBase(destination.workspace,state,destination.base);
      if(!stillCurrent())return;
      const base=await sharedApi.readBase(destination.workspace);
      if(!stillCurrent())return;
      if(!base||tacticalCanonical(base.state)!==tacticalCanonical(state))throw Object.assign(new Error(),{code:'verify'});
      status.textContent=`AST 공용지도 게시 확인 / 시설 ${siteCount(state)}개`;
      sharedMessage('AST에 게시했습니다. AST 작업공간을 열면 공용지도가 먼저 표시됩니다.');
    },true);
  }

  // Send a saved date, never the current editor buffer. AST reads its own
  // verified copy through the normal workspace API, without NXT credentials.
  async function shareAdvance(target,stillCurrent,row,afterSave=false){
    const date=progress.dateFromTitle(row?.title)||fullMapDate(row?.title);
    if(!date||!canPublishAst(target)||progress.advanceDate(row.title))return;
    const includeMarks=afterSave?astMarks.checked:files.AstRecordMarks.checked;
    const scope=includeMarks?'시설, 점령 현황, 화살표와 전략 표시를':'시설과 점령 현황을';
    if(!afterSave&&!confirm(row.title+' 기록의 '+scope+' AST에도 공유할까요?\nAST의 기존 공용지도와 날짜 기록은 유지됩니다.'))return;
    const prefix=afterSave?'NXT 저장 완료 / ':'';
    if(afterSave)astTogether.checked=astMarks.checked=false;
    else files.AstRecordMarks.checked=false;
    sharedMessage(prefix+date+' AST 진출 기록을 확인하고 있습니다.');
    try{
      const [base,destination,saved]=await Promise.all([
        sharedApi.readBase(target.workspace),sharedApi.openWorkspace('AST'),sharedApi.open(target.workspace,row.id),
      ]);
      if(!stillCurrent())return;
      if(destination?.workspace.role!=='manage'){
        sharedMessage(prefix+'AST 관리 권한을 확인하세요. AST에 공유하지 않았습니다.');return;
      }
      if(saved.title!==row.title||(row.revision&&saved.revision!==row.revision)){
        sharedMessage(prefix+'선택한 기록이 변경되었습니다. 새로고침 후 다시 선택하세요.');return;
      }
      const overlay=!!progress.dateFromTitle(saved.title);
      if(overlay&&(!base||saved.state.season7ProgressDate!==date)){
        sharedMessage(prefix+'진행 기록의 날짜와 공용지도를 확인해 주세요.');return;
      }
      const source=overlay?progress.compose(base.state,saved.state):saved.state;
      const state=progress.advanceState(source,date,includeMarks);
      if(!state||!siteCount(state)){
        sharedMessage(prefix+'시설 배치가 없는 기록입니다. AST에 공유하지 않았습니다.');return;
      }
      const ast=destination.workspace;
      const records=(await sharedApi.list(ast)).filter(p=>progress.advanceDate(p.title)===date).sort((a,b)=>b.id-a.id);
      if(!stillCurrent())return;
      const expected=tacticalCanonical(state);
      if(records.length){
        const last=await sharedApi.open(ast,records[0].id);
        if(!stillCurrent())return;
        if(tacticalCanonical(last.state)===expected){
          sharedMessage(prefix+last.title+' / 이미 같은 기록을 AST에 공유했습니다.');return;
        }
      }
      const titleBase='[NXT] '+date+' 진출';
      let title=titleBase;
      for(let n=2;records.some(r=>r.title===title);n++)title=titleBase+' #'+n;
      const created=await sharedApi.createProject(ast,title,state);
      if(!stillCurrent())return;
      const [verified,listed]=await Promise.all([sharedApi.open(ast,created.id),sharedApi.list(ast)]);
      if(!stillCurrent())return;
      if(verified.title!==title||tacticalCanonical(verified.state)!==expected||
          !listed.some(r=>r.id===created.id&&r.title===title)){
        sharedMessage(prefix+'AST 저장 결과를 확인하지 못했습니다. AST의 운영진 공유 기록을 확인하세요.');return;
      }
      sharedMessage(prefix+title+' / AST 공유 완료. AST의 운영진 공유 기록에서 열 수 있습니다.');
    }catch(error){
      if(!stillCurrent())return;
      const reason=error?.code==='auth'||error?.code==='stale'?'두 작업공간의 관리 권한을 확인하세요.':
        'AST의 운영진 기록을 확인한 뒤 필요하면 작업본 및 파일 관리에서 다시 공유하세요.';
      sharedMessage(prefix+'AST 공유 결과를 확인하지 못했습니다. '+reason);
    }
  }

  async function openProgress(create){
    if(!create&&fullMapDate(session?.projects.find(row=>row.id===Number(progressUI.list.value))?.title)){
      return openShared(Number(progressUI.list.value));
    }
    await withShared(async(target,stillCurrent)=>{
      if(!target.base||!target.workspace||(create&&!target.workspace.canEdit))return;
      const id=Number(progressUI.list.value);
      const title=create?progress.projectTitle(progressUI.date.value):target.projects.find(row=>row.id===id)?.title;
      const date=progress.dateFromTitle(title);
      if(!date)return;
      const matches=target.projects.filter(row=>row.title===title);
      if(create&&matches.length>1){sharedMessage('같은 날짜에 기록이 여러 개 있습니다. 목록에서 열 기록을 선택해 주세요.');return;}
      const row=create?matches[0]:matches.find(item=>item.id===id);
      const [base,project]=await Promise.all([
        sharedApi.readBase(target.workspace),row?sharedApi.open(target.workspace,row.id):null,
      ]);
      if(!stillCurrent())return;
      if(!base){sharedMessage('게시된 공용지도가 없습니다.');return;}
      if(project&&(project.title!==title||project.state.season7ProgressDate!==date)){
        sharedMessage('이 진행 기록의 날짜나 지도 데이터를 확인할 수 없습니다.');return;
      }
      if(!allowDraftSwitch(target))return;
      target.base=base;
      if(row)progressUI.list.value=String(row.id);
      openMapView(target,'progress',date,project);
    });
  }

  async function saveProgress(){
    await withShared(async(target,stillCurrent)=>{
      if(!canEditProgress(target)||target.progressCreateUnknown)return;
      const draft=await requestSnapshot(target);
      if(!stillCurrent()||!validState(draft))return;
      const date=target.progressDate,title=progress.projectTitle(date),project=target.progressProject;
      const overlay=progress.overlayState(draft,date);
      if(!title||!overlay)return;
      const baseline=JSON.stringify(overlay);
      if(project&&baseline===target.baseline){sharedMessage('저장할 변경사항이 없습니다.');return;}
      if(project&&!confirm(date+' 진행 기록을 덮어쓸까요? 기존 기록을 유지하려면 취소 후 새 기록으로 저장하세요.'))return;
      sharedMessage('진행 기록을 저장하는 중입니다.');
      let saved;
      if(project){
        try{saved=await sharedApi.saveProject(target.workspace,project,overlay);}
        catch(error){
          if(error?.outcomeUnknown&&stillCurrent()){
            try{
              const verified=await sharedApi.open(target.workspace,project.id);
              if(verified.revision>project.revision&&JSON.stringify(progress.overlayState(verified.state,date))===baseline)saved=verified;
            }catch(_){/* Keep the draft available for another save. */}
          }
          if(!saved)throw error;
        }
      }else{
        const latest=await sharedApi.list(target.workspace);
        if(!stillCurrent())return;
        if(latest.some(row=>row.title===title)){
          target.projects=latest;showSharedProjects(target);
          sharedMessage('같은 날짜의 기록이 먼저 저장되었습니다. 현재 색칠과 경로를 유지했습니다.');return;
        }
        try{
          const created=await sharedApi.createProject(target.workspace,title,overlay);
          if(!stillCurrent())return;
          target.projects=[created,...latest];target.progressCreateUnknown=true;
          saved=await sharedApi.open(target.workspace,created.id);
        }catch(error){
          if(stillCurrent()&&error?.outcomeUnknown)target.progressCreateUnknown=true;
          throw error;
        }
      }
      if(!stillCurrent())return;
      target.progressProject=saved;target.progressCreateUnknown=false;target.baseline=baseline;
      target.dirty=JSON.stringify(progress.overlayState(target.snapshot,date))!==baseline;
      showSharedProjects(target,saved.id);
      status.textContent=sharedStatus(target);
      sharedMessage(`${progress.dateLabel(date)}을 저장했습니다.`);
      if(astTogether.checked)await shareAdvance(target,stillCurrent,saved,true);
    },true);
  }

  async function openShared(id=Number(sharedUI.projects.value)){
    await withShared(async(target,stillCurrent)=>{
      if(!target.workspace||!target.projects.some(project=>project.id===id))return;
      sharedMessage('공유 작업본을 불러오는 중입니다.');
      const project=await sharedApi.open(target.workspace,id);
      if(!stillCurrent())return;
      if(!allowDraftSwitch(target)){sharedMessage('현재 편집을 유지했습니다.');return;}
      switchDraft(target,project);
      sharedUI.menu.open=false;
      sharedMessage(`${project.title} 작업본을 열었습니다.`);
    });
  }

  function requestSnapshot(target){
    const id=`s7-${++snapshotSeq}`;
    return new Promise((resolve,reject)=>{
      const settle=(state)=>{
        clearTimeout(timer);
        if(target.waiter?.id===id)target.waiter=null;
        if(validState(state))resolve(state);
        else reject(Object.assign(new Error(),{code:'snapshot'}));
      };
      const timer=setTimeout(()=>settle(null),5000);
      target.waiter={id,settle};
      send('get-state',{reason:sharedReason,requestId:id});
    });
  }

  async function createShared(byDate=false){
    await withShared(async(target,stillCurrent)=>{
      let title=sharedUI.name.value.trim();
      const day=files.LocalDate.value;
      const continuing=!!(target.project||target.mapView);
      if(!target.workspace?.canEdit||!canSaveCopy(target)||target.createUnknown)return;
      if(!byDate&&(continuing||!title))return;
      if(byDate&&!progress.projectTitle(day)){sharedMessage('공유할 날짜를 선택하세요.');return;}
      if(!byDate&&(progress.dateFromTitle(title)||progress.advanceDate(title))){sharedMessage('날짜별 기록은 현재 지도 저장 날짜를 선택해 저장하세요.');return;}
      resetPublish();
      sharedMessage(byDate?day+' 새 기록을 저장하고 있습니다.':'작업본을 공유하고 있습니다.');
      const initialDraft=target.snapshot;
      const snapshot=await requestSnapshot(target);
      if(!stillCurrent())return;
      if(byDate){
        const existing=await sharedApi.list(target.workspace);
        if(!stillCurrent())return;
        target.projects=existing;
        const prefix=day+' 지도';
        title=prefix;
        for(let n=2;existing.some(row=>row.title===title);n++)title=prefix+' #'+n;
      }
      let created;
      const state={...snapshot,facilityDeletionLocked:!target.project||snapshot.facilityDeletionLocked!==false};
      try{created=await sharedApi.createProject(target.workspace,title,state);}
      catch(error){if(stillCurrent()&&error?.outcomeUnknown)target.createUnknown=true;throw error;}
      if(!stillCurrent())return;
      target.projects=[created,...target.projects.filter(project=>project.id!==created.id)];
      if(byDate){
        target.createUnknown=true;
        try{
          const [saved,latest]=await Promise.all([sharedApi.open(target.workspace,created.id),sharedApi.list(target.workspace)]);
          if(!stillCurrent())return;
          if(saved.title!==title||!latest.some(row=>row.id===created.id&&row.title===title)||snapshotContent(saved.state)!==snapshotContent(state)){
            throw new Error('Unverified daily map');
          }
          created=saved;
          target.projects=latest;target.createUnknown=false;
        }catch(_){
          if(stillCurrent())sharedMessage('공유 결과를 확인하지 못했습니다. 새로고침 후 운영진 공유 기록을 확인하세요. 현재 지도는 유지됩니다.');
          return;
        }
        if(continuing){
          // Change the save destination without reloading the canvas or losing edits made in flight.
          if(target.snapshot===initialDraft)target.snapshot=state;
          target.project=created;target.projectWorkspace=target.workspace.id;
          target.mapView='';target.progressDate='';target.progressProject=null;
          target.baseline=snapshotContent(created.state);
          target.dirty=snapshotContent(target.snapshot)!==target.baseline;
          status.textContent=sharedStatus(target);
          renderMode();configureMode(target);
        }
      }else sharedUI.name.value='';
      showSharedProjects(target,created.id);
      sharedMessage(byDate?`${target.alliance} / ${title} 공유 완료. `+(continuing?'원본은 유지하고 새 기록을 열었습니다.':'운영진 기록에서 불러올 수 있습니다.'):
        `${created.title} 작업본을 공유했습니다. 목록에서 열 수 있습니다.`);
      if(byDate&&astTogether.checked)await shareAdvance(target,stillCurrent,created,true);
    },true);
  }

  async function saveShared(snapshot){
    await withShared(async(target,stillCurrent)=>{
      if(!canEditProject(target))return;
      const draft=snapshot||await requestSnapshot(target);
      if(!stillCurrent()||!validState(draft))return;
      const baseline=snapshotContent(draft),project=target.project;
      if(baseline===target.baseline){sharedMessage('저장할 변경사항이 없습니다.');return;}
      if(fullMapDate(project.title)&&!confirm(project.title+' 기록을 덮어쓸까요? 원본을 유지하려면 취소 후 새 기록으로 저장하세요.'))return;
      sharedMessage('공유 작업본을 저장하는 중입니다.');
      let saved;
      try{saved=await sharedApi.saveProject(target.workspace,project,draft);}
      catch(error){
        if(error?.outcomeUnknown&&stillCurrent()){
          try{
            const verified=await sharedApi.open(target.workspace,project.id);
            if(verified.revision>project.revision&&snapshotContent(verified.state)===baseline)saved=verified;
          }catch(_){/* The current draft remains available for export. */}
        }
        if(!saved){if(stillCurrent())status.textContent=error?.code==='conflict'?'공유 저장 충돌 / 현재 편집본 유지':sharedStatus(target);throw error;}
      }
      if(!stillCurrent())return;
      target.project=saved;
      target.baseline=baseline;
      target.dirty=!!target.snapshot&&snapshotContent(target.snapshot)!==baseline;
      status.textContent=sharedStatus(target);
      sharedMessage(`${target.project.title} 작업본을 저장했습니다.`);
      frame.contentWindow.postMessage({type:'season7-editor:saved',ok:true,message:'공유 작업본에 저장됨'},origin);
      if(astTogether.checked&&fullMapDate(saved.title))await shareAdvance(target,stillCurrent,saved,true);
    },true);
  }

  function persist(raw){
    let saved=false;
    try{
      if(typeof raw!=='string'||raw.length>maxDraftLength)throw new Error('Invalid draft size');
      const snapshot=JSON.parse(raw);
      if(!validState(snapshot))throw new Error('Invalid draft');
      session.inWorld=snapshot.mapMode!=='tactical';
      if(!session.inWorld&&snapshot.season7BattleAlly)paintAlliance=snapshot.season7BattleAlly;
      if(!session.inWorld){paintMode='';placementKind='';editingArrow=null;arrowMenu.open=paint.menu.open=place.menu.open=eraseMenu.open=false;}
      if(session.mapView==='public')return;
      if(session.project||session.mapView==='progress'){
        if(session.project?!canEditProject():!canEditProgress())return;
        session.snapshot=snapshot;
        renderTerritory(snapshot);
        renderPaintOptions(snapshot.allies);
        const content=session.project?snapshotContent(snapshot):JSON.stringify(progress.overlayState(snapshot,session.progressDate));
        const dirty=content!==session.baseline;
        if(dirty!==session.dirty){
          session.dirty=dirty;
          status.textContent=sharedStatus();
          updateSharedControls();
        }
        return;
      }
      session.snapshot=snapshot;
      renderTerritory(snapshot);
      renderPaintOptions(snapshot.allies);
      saveDraft(session,raw,snapshot);
      saved=true;
    }catch(_){if(!session.project&&!session.mapView)session.unsaved=true;}
    status.textContent=saved?(session.fileCopy?'복사본에 저장됨':'기기에 저장됨'):'브라우저 저장 실패 / JSON 백업을 사용하세요.';
    if(sharedUI.menu.open)refreshFiles();
    frame.contentWindow.postMessage({type:'season7-editor:saved',ok:saved},origin);
  }

  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||event.origin!==origin||!sessionCurrent())return;
    const data=event.data;
    if(data?.type==='nxt-tactical-map:ready'&&!session.ready){
      session.ready=true;
      // The compact mobile header has settled by the time the board is ready.
      window.syncTacticalViewport?.();
      configureMode(session);
      displaySnapshot(session.snapshot,session.mapView==='public'?'season7-public':'season7-local');
    }
    if(data?.type==='nxt-tactical-map:loaded'&&session.ready){
      const firstLoad=!session.loaded;
      session.loaded=true;session.loading=false;session.inWorld=true;clearTimeout(session.timeout);
      status.textContent=firstLoad&&session.startupNotice?session.startupNotice:sharedStatus();
      renderPaintOptions(data.allies);
      updateSharedControls();
      if(firstLoad&&sharedUI.menu.open)openSharedMenu();
    }
    if(data?.type==='nxt-tactical-map:error'){
      status.textContent='지도 편집을 불러오지 못했습니다.';
      if(session.loading){session.loading=false;session.loaded=false;updateSharedControls();}
    }
    if(data?.type==='season7-editor:opening'&&data.channel===session.nonce){
      fieldGate.sync(strategyEditing?data.field:null,data.error);return;
    }
    if(!session.loaded||session.loading)return;
    if(data?.type==='season7-editor:edit-plan'&&data.channel===session.nonce&&canMarkTerritory()){
      const note=data.note;
      if(!note||!paintRoster.some(a=>a.id===note.ally))return;
      editingPlan=data.request;
      editMarkColors=progress.season7Colors(note,true);
      selectPaintTeam(note.ally);
      plan.PlanKind.value=note.kind;
      plan.PlanText.value=note.text||'';
      plan.PlanDate.value=note.date||'';
      plan.PlanSize.value=String(note.size);
      if(note.kind==='circle'){
        const oldRadius=Math.min(note.text?.trim() ? .31 : .46,note.size/44*.76);
        diameter.value=String(note.diameter??Math.max(.2,Math.round(oldRadius*16)/10));
      }
      plan.PlanWidth.value=String(note.width||100);
      updatePlanPanel();
      mark.menu.open=true;
      positionOverviewMenu(mark.menu);
      scrollMarkMenu();
      return;
    }
    if(data?.type==='season7-editor:arrow-team'&&data.channel===session.nonce&&canMarkTerritory()){
      editingArrow={request:data.request,ally:data.ally};
      arrowMenu.open=true;
      renderArrowChoices();positionOverviewMenu(arrowMenu);
      quickArrow.focus({preventScroll:true});
      return;
    }
    if(data?.type==='season7-editor:strategy-request'&&data.channel===session.nonce&&canMarkTerritory()&&!session.mapView&&
        typeof data.key==='string'&&/^\d{1,2},\d{1,2}(,(?:v|p[1-8]))?$/.test(data.key)){
      select(true);
      send('open-selection',{key:data.key});
      return;
    }
    if(data?.type==='season7-editor:finish-brush'&&data.channel===session.nonce&&paintMode)setPaintMode('');
    if(data?.type==='season7-editor:placement-status'&&data.channel===session.nonce&&placementKind&&
        data.requestId===placementRequest&&typeof data.message==='string'){
      place.status.textContent=data.message;
      if(data.completed===true){placementKind='';renderPlacementControls();}
    }
    if(data?.type==='season7-editor:draft'&&data.channel===session.nonce)persist(data.value);
    if(data?.type!=='nxt-tactical-map:state')return;
    if(data.reason===sharedReason&&session.waiter?.id===data.requestId){
      session.waiter.settle(data.state);return;
    }
    if(data.reason==='manual-save'&&validState(data.state)){
      persist(JSON.stringify(data.state));
      if(canEditProject())void saveShared(data.state);
    }
  });

  async function loadEditor(autoChoose=false){
    if(!authorized()||!active()||session)return;
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
    const request={
      owner:getEditor(),alliance:selectedAlliance,nonce,ready:false,loaded:false,loading:false,inWorld:false,snapshot:null,saved:null,protectDraft:false,
      workspace:null,projects:[],needsList:false,project:null,projectWorkspace:null,baseline:null,dirty:false,
      base:null,baseChecked:false,mapView:'',progressDate:'',progressProject:null,progressCreateUnknown:false,
      busy:null,waiter:null,createUnknown:false,
    };
    session=request;
    mark.start(request.owner);
    updateSharedControls();
    status.textContent='지도 편집을 불러오는 중입니다.';
    try{
      const seed=await loadGeography();
      if(session!==request||!sessionCurrent())return;
      // Both workspaces start from their published map. Never write a public
      // snapshot to the operator's personal storage on entry or on fallback.
      if(sharedApi){
        let remote;
        try{
          remote=await sharedApi.openWorkspace(request.alliance);
          if(!remote&&autoChoose&&session===request&&sessionCurrent()){
            remote=await sharedApi.openWorkspace('AST',true);
          }
        }catch(_){request.startupNotice='공용지도 조회 실패 / 내 작업본을 열었습니다.';}
        if(session!==request||!sessionCurrent())return;
        if(remote&&remote.workspace.alliance_name!==request.alliance){
          request.alliance=selectedAlliance=alliancePicker.value=remote.workspace.alliance_name;
          resetSharedPanel();
        }
        if(remote?.base){
          request.workspace=remote.workspace;request.base=remote.base;request.baseChecked=true;
          request.needsList=true;request.mapView='public';
          request.snapshot=progress.publicState(remote.base.state,geography.allies);
          strategyEditing=false;
        }
      }
      if(!request.mapView){
        try{request.snapshot=addAtlasToPreviousDraft(readDraft(request));}
        catch(_){request.protectDraft=true;}
      }
      renderMode();
      frame.srcdoc=instanceHtml(getEmbeddedTacticalMapHtml(),seed,nonce,request.alliance);
      request.timeout=setTimeout(()=>{
        if(session!==request||request.loaded)return;
        status.textContent='지도 편집을 불러오지 못했습니다. 다시 시도하세요.';
        discardEditor();
      },12000);
    }catch(error){
      if(session!==request)return;
      console.error('시즌 7 지도 편집 초기화 실패',error);
      status.textContent='지도 편집을 불러오지 못했습니다. 다시 시도하세요.';
      discardEditor();
    }
  }
  function renderMode(focus=false){
    if(!strategyEditing)fieldGate.sync(null);
    overviewTab.textContent=viewingCopy()?'내 작업본':'전체 맵';
    editorTab.disabled=!!session?.mapView||!!session?.project&&!canEditProject();
    for(const [tab,selected] of [[overviewTab,!strategyEditing],[editorTab,strategyEditing]]){
      tab.setAttribute('aria-selected',String(selected&&!viewingCopy()));tab.tabIndex=selected?0:-1;
      if(selected&&focus)tab.focus();
    }
    editorPane.setAttribute('aria-labelledby',strategyEditing?editorTab.id:overviewTab.id);
    editorPane.classList.toggle('season7-edit-active',strategyEditing);
  }

  const shortScreen=matchMedia('(max-height: 760px) and (max-width: 1000px)');
  function showEditorOnPhone(){
    if(!strategyEditing||!shortScreen.matches||!active())return;
    requestAnimationFrame(()=>editorPane.scrollIntoView({block:'end',inline:'nearest'}));
  }
  matchMedia('(orientation: landscape)').addEventListener('change',showEditorOnPhone);
  shortScreen.addEventListener('change',showEditorOnPhone);

  function select(editor,focus=false){
    if(!authorized()||!active()||(editor&&editorTab.disabled))return;
    if(!editor&&viewingCopy()&&!session.busy&&!session.loading){
      if(!allowDraftSwitch(session))return;
      switchDraft(session,null);
      sharedUI.menu.open=false;
      return;
    }
    strategyEditing=editor;
    renderMode(focus);
    if(editor)showEditorOnPhone();
    if(sessionCurrent()&&session.ready)configureMode(session,!editor);
    else void loadEditor();
  }

  function discardEditor(){
    mark.restore();
    if(session){clearTimeout(session.timeout);session.waiter?.settle(null);}
    session=null;
    // A new browsing context cannot deliver stale messages from the previous account.
    if(frame.hasAttribute('srcdoc')){
      const replacement=frame.cloneNode(false);replacement.removeAttribute('srcdoc');
      frame.replaceWith(replacement);frame=replacement;
    }
  }
  function defaultMapDate(force=false){
    const today=localTime(Date.now()).slice(0,10);
    for(const field of [files.LocalDate,progressUI.date]){
      if(force||!field.value||field.value===field.dataset.autoDate)field.value=field.dataset.autoDate=today;
    }
  }
  function resetSharedPanel(){
    fieldGate.sync(null);
    ++localListRequest;
    files.LocalList.replaceChildren();
    files.LocalFiles.hidden=true;
    defaultMapDate(true);
    status.textContent='이 기기에 저장';
    resetPublish();
    plan.PlanText.value='';
    plan.PlanText.setCustomValidity('');
    plan.PlanKind.value='target';
    plan.PlanSize.value='18';
    diameter.value='1';
    plan.PlanWidth.value='100';
    plan.PlanDate.value='';
    editingPlan=null;newMarkColors={};editMarkColors=null;updatePlanPanel();
    inks.NameColors.open=inks.PlanColors.open=false;
    mark.menu.open=false;
    sharedUI.menu.open=false;
    sharedUI.name.value='';
    astTogether.checked=astMarks.checked=files.AstRecordMarks.checked=false;
    progressUI.list.value='';
    showSharedProjects({projects:[]});
    sharedMessage(`시즌 7 / 213 ${selectedAlliance} 공유 작업본`);
    renderTerritory(null);
    paintMode='';paintAlliance='';placementKind='';editingArrow=null;arrowMenu.open=paint.menu.open=place.menu.open=eraseMenu.open=false;
    renderPaintOptions([]);
    previousPlanButton.hidden=!readPreviousPlan();
  }

  function reset(){
    discardEditor();
    selectionOwner='';
    selectedAlliance='NXT';
    alliancePicker.value=selectedAlliance;
    resetSharedPanel();
    strategyEditing=false;
    renderMode();
  }

  function refresh(){
    if(!authorized()||!active())return;
    const owner=getEditor();
    let autoChoose=false;
    if(selectionOwner!==owner){
      reset();
      selectionOwner=owner;
      let saved='';
      try{saved=localStorage.getItem(preferenceKey(owner));}catch(_){}
      if(alliances.includes(saved))selectedAlliance=saved;
      else autoChoose=true;
      alliancePicker.value=selectedAlliance;
      resetSharedPanel();
    }
    void loadEditor(autoChoose);
  }

  alliancePicker.addEventListener('change',()=>{
    const next=alliancePicker.value;
    if(next===selectedAlliance)return;
    if(!authorized()||!active()||!alliances.includes(next)||session?.busy?.writing||
        (sessionCurrent()&&!allowDraftSwitch(session))){
      alliancePicker.value=selectedAlliance;
      if(session?.busy?.writing)status.textContent='공유 저장이 끝나면 작업공간을 바꿀 수 있습니다.';
      return;
    }
    discardEditor();
    selectedAlliance=next;
    strategyEditing=false;
    try{localStorage.setItem(preferenceKey(getEditor()),next);}catch(_){}
    resetSharedPanel();
    void loadEditor();
  });

  function invalidateSharedAccess(){
    if(!sessionCurrent())return;
    session.waiter?.settle(null);
    session.busy=null;
    session.workspace=null;
    session.projects=[];
    session.base=null;session.baseChecked=false;
    if(session.loaded&&session.mapView&&!session.dirty)switchDraft(session,null);
    else if(session.loaded)configureMode(session);
    showSharedProjects(session);
    sharedMessage('작업공간 권한이 변경되었습니다. 새로고침해 주세요.');
    status.textContent=sharedStatus();
  }
  const overviewMenus=[sharedUI.menu,paint.menu,arrowMenu,place.menu,eraseMenu,fieldGate.menu,mark.menu];
  function scrollMarkMenu(){
    const panel=mark.menu.querySelector('.season7-mark-panel');
    panel.scrollTop=0;
    if(editingPlan)panel.scrollTop=plan.PlanTeam.closest('strong').getBoundingClientRect().top-panel.getBoundingClientRect().top-10;
  }
  for(const group of [inks.NameColors,inks.PlanColors])group.addEventListener('toggle',()=>{
    if(!group.open||!mark.menu.open)return;
    const panel=mark.menu.querySelector('.season7-mark-panel'),bounds=panel.getBoundingClientRect();
    const bottom=(group===inks.NameColors?group:plan.PlanPlace).getBoundingClientRect().bottom;
    panel.scrollTop+=Math.min(group.getBoundingClientRect().top-bounds.top-8,Math.max(0,bottom-bounds.bottom+8));
  });
  window.addEventListener('beforeunload',event=>{
    if(sessionCurrent()&&(session.unsaved||session.dirty||session.busy?.writing)){
      event.preventDefault();event.returnValue=true;
    }
  });
  savePng.addEventListener('click',()=>{
    if(!active()||!sessionCurrent()||!session.loaded||session.loading||session.busy)return;
    for(const menu of overviewMenus)menu.open=false;
    send('export-png',{date:session.mapView==='progress'?session.progressDate:''});
  });
  placementSummary.addEventListener('click',()=>{
    if(!place.menu.open)showGateChoices(false);
  });
  for(const menu of overviewMenus)menu.addEventListener('toggle',()=>{
    if(menu===mark.menu&&!menu.open){
      editingPlan=null;editMarkColors=null;updatePlanPanel();renderMarkColors();
      inks.NameColors.open=inks.PlanColors.open=false;
    }
    if(menu===sharedUI.menu){
      if(!menu.open){
        for(const extra of menu.querySelectorAll('.season7-file-extra'))extra.open=false;
        if(!session?.busy?.writing)astTogether.checked=astMarks.checked=files.AstRecordMarks.checked=false;
        if(session?.publishCheck)sharedMessage('교체 확인이 취소되었습니다. 기존 공용지도는 그대로입니다.');
        resetPublish();
      }else{
        menu.querySelector('.season7-shared-panel').scrollTop=0;
        defaultMapDate();
        refreshFiles();
        void listLocal(session);
      }
    }
    if(menu===paint.menu&&!menu.open)toggleTeamEntry(false);
    if(!menu.open)return;
    for(const other of overviewMenus)if(other!==menu)other.open=false;
    positionOverviewMenu(menu);
    if(menu===mark.menu)scrollMarkMenu();
    if(menu===place.menu)place.panel.scrollTop=0;
    if(menu===sharedUI.menu)openSharedMenu();
  });
  place.choices.addEventListener('click',event=>{
    const poi=event.target.closest('[data-season7-poi]')?.dataset.season7Poi;
    if(poi==='gate')showGateChoices(true);
    else if(poi)setPlacement(poi);
  });
  for(const [poi,button] of waterTools)button.addEventListener('click',()=>setPlacement(poi));
  place.level.addEventListener('change',()=>{
    if(!placementKind||!canMarkTerritory()||session.mapView)return;
    const choice=geography.placementTools.find(item=>item.poi===placementKind);
    const level=Number(place.level.value);
    if(!choice?.levels.includes(level))return;
    placementLevels.set(placementKind,level);
    setPlacement(placementKind);
    placementSummary.focus({preventScroll:true});
  });
  gateBack.addEventListener('click',()=>showGateChoices(false,true));
  place.gate.addEventListener('click',event=>{
    const gate=event.target.closest('[data-season7-gate]')?.dataset.season7Gate;
    if(!gate)return;
    setPlacement('gate',gate);
    placementSummary.focus({preventScroll:true});
  });
  gateDirection.addEventListener('change',()=>{
    if(['gate','rotate-gate'].includes(placementKind)&&canMarkTerritory()&&!session.mapView)sendPlacement();
  });
  place.finish.addEventListener('click',()=>setPlacement(''));
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||!active()||document.getElementById('season7PinDialog').open)return;
    if(paint.menu.open&&!addRow.hidden){
      event.preventDefault();toggleTeamEntry(false);addTeam.focus({preventScroll:true});return;
    }
    if(place.menu.open&&!gatePanel.hidden){
      event.preventDefault();showGateChoices(false,true);return;
    }
    const menu=overviewMenus.find(item=>item.open);
    if(menu){
      event.preventDefault();menu.open=false;menu.querySelector('summary').focus({preventScroll:true});return;
    }
    if(!canMarkTerritory())return;
    if(placementKind){event.preventDefault();setPlacement('');}
    else if(paintMode){event.preventDefault();setPaintMode('');}
  });
  facilityLock.addEventListener('click',()=>{
    if(!canMarkTerritory()||!canChangeFacilityLock())return;
    const locked=!facilityDeletionLocked();
    if(locked&&paintMode==='erase-facility')setPaintMode('');
    send('territory',{action:'facility-lock',locked});
  });
  gateRotate.addEventListener('click',()=>setPlacement('rotate-gate'));
  paint.alliance.addEventListener('change',choosePaintAlliance);
  secondFaction.addEventListener('click',()=>{
    if(!canMarkTerritory())return;
    toggleTeamEntry(false);
    if(secondFaction.dataset.ready==='true'){
      selectPaintTeam(season7SecondFaction(paintRoster).find(m=>m.name===session.alliance).team.id);
    }else{
      session.selectSecondFaction=true;
      send('territory',{action:'second-faction'});
    }
  });
  addTeam.addEventListener('click',()=>{if(canMarkTerritory())toggleTeamEntry(addRow.hidden);});
  createTeam.addEventListener('click',createPaintTeam);
  document.getElementById('season7PaintCancel').addEventListener('click',()=>{
    toggleTeamEntry(false);addTeam.focus({preventScroll:true});
  });
  newTeam.addEventListener('input',()=>{newTeam.setCustomValidity('');createTeam.disabled=!newTeam.value.trim();});
  newTeam.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing){event.preventDefault();createPaintTeam();}
  });
  patterns.addEventListener('click',event=>{
    const value=event.target.closest('button')?.dataset.pattern;
    if(!canMarkTerritory()||!paintAlliance||!value)return;
    send('territory',{action:'pattern',ally:paintAlliance,pattern:value==='auto'?null:Number(value)});
  });
  paintPeers.addEventListener('click',event=>{
    const id=event.target.closest('button')?.dataset.ally;
    if(canMarkTerritory()&&id)selectPaintTeam(id);
  });
  paint.swatches.addEventListener('click',event=>{
    const value=event.target.closest('[data-season7-color]')?.dataset.season7Color;
    if(value)choosePaintColor(value);
  });
  paint.name.addEventListener('input',()=>{paint.name.setCustomValidity('');renderPaintControls();});
  paint.name.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.isComposing){event.preventDefault();renamePaintAlliance();}});
  paint.rename.addEventListener('click',renamePaintAlliance);
  paint.color.addEventListener('change',()=>{
    if(canMarkTerritory()&&paintAlliance&&paint.color.value)send('territory',{action:'color',ally:paintAlliance,color:paint.color.value});
  });
  paint.toggle.addEventListener('click',()=>setPaintMode(paintMode?'':'paint'));
  function setNameColor(field,value=null,continuous=false){
    if(canMarkTerritory()&&inks.NameTeam.value)send('territory',{action:'name-colors',ally:inks.NameTeam.value,field,value,continuous});
  }
  inks.NameTeam.addEventListener('change',()=>renderNameColors());
  inks.NameAuto.addEventListener('click',()=>setNameColor('season7NameColor'));
  inks.NameReset.addEventListener('click',()=>setNameColor('reset'));
  inks.NameAll.addEventListener('click',()=>{
    const name=inks.NameTeam.selectedOptions[0]?.text;
    if(name&&confirm(name+'의 글자색과 배경색을 현재 지도의 모든 연맹명에 적용할까요?\n점령지 색과 무늬는 유지됩니다.'))setNameColor('all');
  });
  function setMarkColor(key,value){
    const colors=editMarkColors||newMarkColors;
    if(!key){for(const field of Object.keys(colors))delete colors[field];}
    else if(value)colors[key]=value;
    else delete colors[key];
    renderMarkColors();
  }
  function syncInkPalette(prefix){
    const group=inks[prefix+'Colors'];
    const selected=group.querySelector('[data-ink][aria-pressed="true"]');
    const hex=inks[selected?.dataset.ink]?.dataset.hex;
    if(!hex)return;
    for(const swatch of group.querySelectorAll('[data-hex-color]')){
      swatch.setAttribute('aria-pressed',String(swatch.dataset.hexColor===hex));
    }
    const picker=group.querySelector('input[type=color]');
    if(picker.value!==hex)picker.value=hex;
    picker.setAttribute('aria-label',selected.textContent+' 색상 직접 선택');
  }
  function buildInkPalette(prefix,fields){
    const group=inks[prefix+'Colors'],buttons=[...group.querySelectorAll('[data-ink]')];
    const picker=group.querySelector('input[type=color]'),palette=picker.closest('.s7-palette');
    let active;
    function select(button){
      active=button.dataset.ink;
      for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
      syncInkPalette(prefix);
    }
    function apply(hex,continuous=false){
      const key=fields[active];
      if(prefix==='Plan')return setMarkColor(key,hex);
      // Native pickers can emit input without change. Update the actual
      // territory layer and the menu on the same event.
      const team=paintRoster.find(t=>t.id===inks.NameTeam.value);
      if(!team)return;
      renderNameColors({...progress.season7Colors(team),[key]:hex});
      setNameColor(key,hex,continuous);
    }
    for(const button of buttons){
      const input=inks[button.dataset.ink];
      button.addEventListener('click',()=>select(button));
      input.addEventListener('focus',()=>{select(button);input.select();});
      input.addEventListener('input',()=>{
        const hex='#'+input.value.trim().replace(/^#/,'').toLowerCase();
        input.setAttribute('aria-invalid',String(!color(hex)));
        if(color(hex)){select(button);apply(hex);}
      });
      input.addEventListener('blur',()=>{input.value=input.dataset.hex;input.removeAttribute('aria-invalid');});
      input.addEventListener('keydown',event=>{if(event.key==='Enter')input.blur();});
    }
    for(const [label,hex] of [['흰색','#ffffff'],['검정','#000000'],['노랑','#ffde59'],['하늘색','#66ddff'],['빨강','#ff6868']]){
      const button=document.createElement('button');
      button.type='button';button.dataset.hexColor=hex;
      button.title=label+' '+hex.toUpperCase();
      button.setAttribute('aria-label',button.title);
      button.style.setProperty('--sample',hex);
      button.style.setProperty('--check',season7AutoInk(hex));
      button.addEventListener('click',()=>apply(hex));
      palette.insertBefore(button,picker.parentElement);
    }
    picker.addEventListener('input',()=>apply(picker.value,true));
    picker.addEventListener('change',()=>apply(picker.value,true));
    group.addEventListener('toggle',()=>{if(group.open)select(buttons[0]);});
    select(buttons[0]);
  }
  buildInkPalette('Name',{NameColor:'season7NameColor',NameBg:'season7NameBg'});
  buildInkPalette('Plan',{PlanColor:'color',PlanTextColor:'textColor',PlanBg:'bgColor'});
  inks.PlanFollow.addEventListener('click',()=>setMarkColor('color'));
  inks.PlanAuto.addEventListener('click',()=>setMarkColor('textColor'));
  inks.PlanReset.addEventListener('click',()=>setMarkColor());
  for(const field of [plan.TerritoryStyle,plan.NameSize])field.addEventListener('change',()=>{
    if(!canMarkTerritory())return;
    if(!plan.NameSize.value||!plan.NameSize.reportValidity()){plan.NameSize.value=String(session.snapshot?.season7NameSize||100);return;}
    send('territory',{action:'territory-style',style:plan.TerritoryStyle.value,size:plan.NameSize.valueAsNumber});
  });
  function placePlan(edit){
    if(plan.PlanKind.value==='circle'&&!diameter.reportValidity()){diameter.focus();return;}
    if(!plan.PlanSize.value||!plan.PlanSize.reportValidity()){plan.PlanSize.focus();return;}
    if(!plan.PlanWidth.reportValidity()){plan.PlanWidth.focus();return;}
    if(['text','date'].includes(plan.PlanKind.value)&&!plan.PlanText.value.trim()){
      plan.PlanText.setCustomValidity('표시할 문구를 입력하세요.');plan.PlanText.reportValidity();return;
    }
    if(edit){
      send('territory',planMessage('edit-plan'));
      mark.menu.open=false;return;
    }
    if(editMarkColors)newMarkColors={...editMarkColors};
    setPaintMode('plan');
  }
  plan.PlanPlace.addEventListener('click',()=>placePlan(!!editingPlan));
  plan.PlanCancel.addEventListener('click',()=>{mark.menu.open=false;});
  plan.PlanDelete.addEventListener('click',()=>{
    if(editingPlan)send('territory',planMessage('delete-plan'));
    mark.menu.open=false;
  });
  plan.PlanDate.addEventListener('change',()=>{
    const date=plan.PlanDate.value;
    if(!date)return;
    plan.PlanText.value=date.slice(5).replace('-','/');
    plan.PlanText.setCustomValidity('');
  });
  plan.PlanText.addEventListener('input',()=>{
    plan.PlanText.setCustomValidity('');
    if(!plan.PlanText.value.includes(plan.PlanDate.value.slice(5).replace('-','/')))plan.PlanDate.value='';
  });
  plan.PlanKind.addEventListener('change',()=>{
    const date=plan.PlanDate.value.slice(5).replace('-','/');
    if(date&&plan.PlanText.value===date&&plan.PlanKind.value!=='date')plan.PlanText.value='';
    if(date&&!plan.PlanText.value&&plan.PlanKind.value==='date')plan.PlanText.value=date;
    updatePlanPanel();
  });
  markErase.addEventListener('click',()=>setPaintMode('erase-plan'));
  resetLand.addEventListener('click',()=>{
    if(!canMarkTerritory())return;
    setPaintMode('');
    send('territory',{action:'clear-land'});
  });
  plan.PlanErase.addEventListener('click',()=>editingPlan?placePlan(false):setPaintMode('erase-plan'));
  paint.erase.addEventListener('click',()=>setPaintMode('erase'));
  facilityErase.addEventListener('click',()=>setPaintMode('erase-facility'));
  arrowDraw.addEventListener('click',()=>setPaintMode('arrow'));
  quickArrow.addEventListener('click',()=>{editingArrow=null;});
  // Browsers may suppress a click immediately after dragging in the map
  // iframe. Activate a stationary tap once, keeping native keyboard clicks.
  function bindSeason7Tap(trigger){
    let tapStart=null;
    trigger.addEventListener('touchstart',event=>{
      tapStart=event.touches.length===1?event.touches[0]:null;
    },{passive:true});
    trigger.addEventListener('touchcancel',()=>{tapStart=null;},{passive:true});
    trigger.addEventListener('touchend',event=>{
      const from=tapStart,to=event.changedTouches[0];
      tapStart=null;
      if(!from||!to||!event.cancelable||event.touches.length||from.identifier!==to.identifier||
          Math.hypot(to.clientX-from.clientX,to.clientY-from.clientY)>8)return;
      event.preventDefault();
      trigger.focus({preventScroll:true});
      trigger.click();
    },{passive:false});
  }
  const menuToggles=overviewMenus.map(menu=>menu.querySelector('summary'));
  [overviewTab,editorTab,publicOpen,paint.toggle,...menuToggles].forEach(bindSeason7Tap);
  arrowMenu.addEventListener('toggle',()=>{
    if(!arrowMenu.open){editingArrow=null;return;}
    if(!canMarkTerritory()){arrowMenu.open=false;return;}
    renderArrowChoices();
    const panel=arrowChoices.parentElement;
    const selected=arrowChoices.querySelector('[aria-pressed="true"]');
    panel.scrollTop=selected?Math.max(0,selected.offsetTop+selected.offsetHeight+8-panel.clientHeight):0;
  });
  const repositionMenus=()=>overviewMenus.forEach(positionOverviewMenu);
  window.addEventListener('resize',repositionMenus);
  window.addEventListener('scroll',repositionMenus,{passive:true});
  document.addEventListener('pointerdown',event=>{
    for(const menu of overviewMenus)if(menu.open&&!menu.contains(event.target))menu.open=false;
  });
  window.addEventListener('blur',()=>requestAnimationFrame(()=>{
    if(document.activeElement===frame)for(const menu of overviewMenus)menu.open=false;
  }));
  arrowChoices.addEventListener('click',event=>{
    const ally=event.target.closest('button')?.dataset.arrowAlly;
    if(!canMarkTerritory()||!paintRoster.some(team=>team.id===ally))return;
    if(editingArrow){
      send('territory',{action:'arrow-team',request:editingArrow.request,ally});
      arrowMenu.open=false;
    }else{
      paintAlliance=paint.alliance.value=ally;
      setPaintMode('arrow');
    }
    quickArrow.focus({preventScroll:true});
  });
  arrowDone.addEventListener('click',()=>{
    if(!editingArrow&&paintMode==='arrow')setPaintMode('');
    arrowMenu.open=false;quickArrow.focus({preventScroll:true});
  });
  document.getElementById('season7ArrowSettings').addEventListener('click',()=>{
    arrowMenu.open=false;paint.menu.open=true;paint.alliance.focus({preventScroll:true});
  });
  arrowErase.addEventListener('click',()=>setPaintMode('erase-arrow'));
  sharedUI.projects.addEventListener('change',updateSharedControls);
  sharedUI.name.addEventListener('input',updateSharedControls);
  sharedUI.reload.addEventListener('click',()=>void reloadShared());
  sharedUI.open.addEventListener('click',()=>void openShared());
  sharedUI.create.addEventListener('click',()=>void createShared());
  files.LocalDate.addEventListener('input',()=>updateSaveHint());
  files.Today.addEventListener('click',()=>{
    files.LocalDate.value=files.LocalDate.dataset.autoDate=localTime(Date.now()).slice(0,10);
    updateSaveHint();
  });
  files.ShareDate.addEventListener('click',()=>void createShared(true));
  sharedUI.save.addEventListener('click',()=>void saveShared());
  publicOpen.addEventListener('click',()=>void openPublic());
  publicPublish.addEventListener('click',()=>void publishPublic());
  files.CancelPublish.addEventListener('click',()=>{resetPublish();sharedMessage('게시를 취소했습니다. 기존 공용지도를 유지합니다.');});
  files.LocalSave.addEventListener('click',()=>void withShared(async(target,stillCurrent)=>{
    if(!canSaveCopy(target))return;
    const date=files.LocalDate.value;
    if(!progress.projectTitle(date)){sharedMessage('보관할 날짜를 선택하세요.');return;}
    sharedMessage('현재 지도와 전략 표시를 이 기기에 저장하고 있습니다.');
    const state=await requestSnapshot(target);
    if(!stillCurrent())return;
    const raw=JSON.stringify(state),key=localPrefix(target)+date+'/'+Date.now();
    if(!siteCount(state)||raw.length>maxDraftLength){sharedMessage('이 지도는 기록 복사본으로 열 수 없습니다. JSON 백업을 받아 주세요.');return;}
    try{await localRecordOperation('readwrite',store=>store.add(raw,key));}
    catch(_){if(stillCurrent())sharedMessage('기기 저장 실패 / 현재 탭에서 JSON 백업을 먼저 받고 브라우저 저장 공간을 확인하세요.');return;}
    if(!stillCurrent())return;
    sharedMessage(`${date} 지도 저장 완료 / 이 기기에 시설 ${siteCount(state)}개와 전략 표시를 보관했습니다.`);
    await listLocal(target,key);
  },true,true));
  files.LocalOpen.addEventListener('click',()=>void withShared(async(target,stillCurrent)=>{
    const key=files.LocalList.value;
    if(!key.startsWith(localPrefix(target)))return;
    const day=key.slice(localPrefix(target).length).split('/')[0];
    if(!progress.projectTitle(day))return;
    try{
      const raw=await localRecordOperation('readonly',store=>store.get(key));
      if(stillCurrent())openFileCopy(target,raw,day);
    }catch(_){if(stillCurrent())sharedMessage('기록을 읽을 수 없습니다. 현재 지도는 그대로입니다.');}
  },false,true));
  files.LocalDelete.addEventListener('click',()=>void withShared(async(target,stillCurrent)=>{
    const key=files.LocalList.value;
    if(!key.startsWith(localPrefix(target))||!confirm(files.LocalList.selectedOptions[0].text+' 기록만 삭제할까요? 현재 지도는 그대로 유지합니다.'))return;
    try{await localRecordOperation('readwrite',store=>store.delete(key));}
    catch(_){if(stillCurrent())sharedMessage('기기 기록을 삭제하지 못했습니다.');return;}
    if(!stillCurrent())return;
    sharedMessage('선택한 기기 기록만 삭제했습니다.');
    await listLocal(target);
  },true,true));
  files.Backup.addEventListener('click',()=>void withShared(async(target,stillCurrent)=>{
    sharedMessage('현재 지도를 파일로 준비하고 있습니다.');
    const draft=await requestSnapshot(target).catch(()=>null);
    if(!stillCurrent())return;
    try{
      const state=draft||target.snapshot;
      backupState(state,'지도');
      sharedMessage(`${draft?'현재 지도':'마지막으로 수신한 지도'}의 JSON 백업을 요청했습니다. 시설 ${siteCount(state)}개입니다.`);
    }catch(_){sharedMessage('백업 파일을 만들 수 없습니다. 현재 탭을 유지하고 다시 시도하세요.');}
  },false,true));
  files.Previous.addEventListener('click',()=>{
    if(!sessionCurrent()||session.project||session.mapView)return;
    try{backupState(JSON.parse(localStorage.getItem(draftKey(session)+':previous')),'이전');}
    catch(_){sharedMessage('이전 저장본을 읽지 못했습니다. 현재 작업본은 그대로입니다.');}
  });
  files.Import.addEventListener('click',()=>files.BackupInput.click());
  files.BackupInput.addEventListener('change',async()=>{
    const file=files.BackupInput.files[0],target=session;
    files.BackupInput.value='';
    if(!file||!sessionCurrent())return;
    try{openFileCopy(target,file.size<=maxDraftLength?await file.text():null);}
    catch(_){sharedMessage('JSON 파일을 읽지 못했습니다. 내 작업본은 그대로입니다.');}
  });
  files.Reopen.addEventListener('click',()=>{
    if(!sessionCurrent())return;
    try{openFileCopy(session,localStorage.getItem(storageKey(session.owner,session.alliance)+':copy'));}
    catch(_){sharedMessage('최근 복사본을 읽지 못했습니다.');}
  });
  astPublish.addEventListener('click',()=>void publishAstLayout());
  astTogether.addEventListener('change',()=>{
    if(!astTogether.checked)astMarks.checked=false;
    updateSharedControls();
  });
  astMarks.addEventListener('change',()=>updateSaveHint());
  astRecord.addEventListener('click',()=>void withShared((target,stillCurrent)=>{
    const row=target.projects.find(p=>p.id===Number(progressUI.list.value));
    if(row)return shareAdvance(target,stillCurrent,row);
  },true));
  progressUI.list.addEventListener('change',updateSharedControls);
  progressUI.date.addEventListener('input',updateSharedControls);
  progressUI.open.addEventListener('click',()=>void openProgress(false));
  progressUI.create.addEventListener('click',()=>void openProgress(true));
  progressUI.save.addEventListener('click',()=>void saveProgress());
  sharedUI.personal.addEventListener('click',()=>{
    if(!sessionCurrent()||!(session.project||session.mapView||session.fileCopy)||session.busy||!allowDraftSwitch(session))return;
    switchDraft(session,null);
    sharedUI.menu.open=false;
  });
  previousPlanButton.addEventListener('click',()=>{
    const raw=readPreviousPlan();
    if(!raw)return;
    const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;
    link.download=`${selectedAlliance.toLowerCase()}-season7-previous-marks.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  overviewTab.addEventListener('click',()=>select(false));
  editorTab.addEventListener('click',()=>select(true));
  for(const tab of [overviewTab,editorTab])tab.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();select(event.key==='End'||(event.key!=='Home'&&tab===overviewTab),true);
  });
  window.Season7DetailedEditor={reset,refresh,invalidateSharedAccess};
})();
