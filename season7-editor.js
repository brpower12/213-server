/* Season 7 adapter for the existing strategy drawing engine. */
(()=>{
  'use strict';
  const overviewTab=document.getElementById('season7OverviewTab');
  const editorTab=document.getElementById('season7EditorTab');
  const overviewPane=document.getElementById('season7OverviewPane');
  const editorPane=document.getElementById('season7EditorPane');
  let overviewFrame=document.getElementById('season7Frame');
  const alliancePicker=document.getElementById('season7WorkspaceAlliance');
  const status=document.getElementById('season7EditorStatus');
  const sharedUI=Object.fromEntries(['Menu','Status','Projects','Open','Reload','Personal','Save','Name','Create','CreateRow'].map(key=>[
    key.toLowerCase(),document.getElementById('season7Shared'+key)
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
  let session=null, geography=null, overviewRequest=0, snapshotSeq=0;
  let selectedAlliance='NXT', selectionOwner='';

  async function loadGeography(){
    if(geography)return geography;
    const {extent,provinceBands,outerDivisions,landmarks,factions,facilityCatalog}=await import('./season7-map/geography.js');
    if(extent.max!==1599)throw new Error('Season 7 extent changed');
    const walls={};
    const width=extent.max-extent.min+1;
    const lattice=point=>[
      Math.round((point.x-extent.min+.5)/width*grid),
      grid-Math.round((point.y-extent.min+.5)/width*grid)
    ];
    function trace(points){
      let [x,y]=lattice(points[0]);
      for(const point of points.slice(1)){
        const [endX,endY]=lattice(point);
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
    for(const band of provinceBands)trace([...band.points,band.points[0]]);
    for(const division of outerDivisions)trace(division);
    const palette=[
      {no:1,name:'산호색',color:factions.coral.fill},
      {no:2,name:'노란색',color:factions.yellow.fill},
      {no:3,name:'보라색',color:factions.violet.fill},
      {no:'',name:'연두색',color:factions.lime.fill}
    ];
    const allies=palette.filter(entry=>entry.no).map(({no,name,color})=>({id:`season7-faction-${no}`,name:`${no}번 ${name}`,color}));
    const core=landmarks.find(landmark=>landmark.id==='ark');
    const worldLabels=core?[{
      id:'season7-ark-label',text:core.name,x:(core.x-extent.min+.5)/width*grid*cell,
      y:(1-(core.y-extent.min+.5)/width)*grid*cell,size:16,color:'#ffdf97',ally:null
    }]:[];
    const names=new Map(facilityCatalog.map(({id,name})=>[id,name]));
    const facilityNames={home:names.get('camp-hq'),supreme:names.get('ark-core'),fort:names.get('turret'),
      market:names.get('trade-post'),outpost_faction:names.get('camp-outpost')};
    const gateIds=['camp-pass-i','camp-pass-ii','camp-pass-iii','dispute-pass','battle-pass','expedition-pass','forbidden-pass'];
    const gateStyles=[['#315f55','#77cbb6','I'],['#416050','#96c797','II'],['#6b5934','#e5c36a','III'],
      ['#6e3a43','#e58a94','분'],['#6c4a3c','#ed9a70','격'],['#36546c','#7fb2d6','원'],['#57416f','#b49add','금']];
    const gates=Object.fromEntries(gateIds.map((id,index)=>{
      const [fill,edge,code]=gateStyles[index];
      return [names.get(id),{fill,edge,code,symbol:''}];
    }));
    geography={walls,palette,allies,worldLabels,facilityNames,gates,crystalName:names.get('crystal-extractor')};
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
      body.season7-local .app .topbar-actions .season7-files-menu :is(#btnJson,#btnJsonImport,#btnPng){display:inline-flex!important;grid-area:auto!important;justify-content:center!important;min-width:0!important;width:100%!important;font-size:13px!important}
      body.season7-local .app .topbar-actions #btnPng::before{content:none!important}
      body.season7-local .app .topbar-actions button{min-height:44px}
      .season7-local #factionPresetGrid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .season7-local #factionPresetGrid .faction-preset{min-height:44px;white-space:normal;word-break:keep-all}
      @media(max-width:720px){
        body.season7-local.embedded .app .topbar{gap:4px!important}
        body.season7-local.embedded .app .topbar-actions{display:grid!important;grid-template-columns:repeat(4,minmax(44px,1fr));gap:4px!important;flex:1 1 auto;min-width:0;overflow:visible!important}
        body.season7-local .app .topbar #btnLeft{width:44px!important;min-width:44px!important;min-height:44px!important}
        body.season7-local .app .topbar #btnRight{width:66px!important;min-width:66px!important;white-space:normal!important;padding:2px!important}
        body.season7-local .app .topbar-actions :is(#btnUndo,#btnRedo,#btnSaveSlot){min-width:0!important;width:100%!important;grid-area:auto;white-space:normal!important;padding:2px!important;line-height:1.15;font-size:13px!important}
      }`;
    const policy=`script-src 'nonce-${nonce}'; connect-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'`;
    replace(/<head>/,`<head><meta http-equiv="Content-Security-Policy" content="${policy}">`);
    replace(/<\/head>/,`<style>${css}</style></head>`);
    replace(/<body>/,'<body class="season7-local">');
    replace(/<title>[^<]+<\/title>/,`<title>213 ${alliance} 시즌 7 전략지도 편집</title>`);
    replace(/COORD_MAX=1000/,'COORD_MAX=1599');
    replace(/const FACTION_COLORS=\[[\s\S]*?\n\];/,`const FACTION_COLORS=${JSON.stringify(seed.palette)};`);
    replace(/const DEFAULT_ALLIES=\[\];/,`const DEFAULT_ALLIES=${JSON.stringify(seed.allies)};`);
    replace(/const DEFAULT_POINTS=\{[^}]+\};/,'const DEFAULT_POINTS={};');
    replace(/worldLabels:\[\], allies:JSON\.parse/,`worldLabels:${JSON.stringify(seed.worldLabels)}, allies:JSON.parse`);
    for(const [id,name] of Object.entries(seed.facilityNames)){
      const nameFields=JSON.stringify(name);
      replace(new RegExp(`\\{id:"${id}",name:"[^"]+",short:"[^"]+"`),`{id:"${id}",name:${nameFields},short:${nameFields}`);
    }
    replace(/id:"gate",name:"관문",short:"관문",lvlBase:0,sizeBase:1,tacticalSize:0,sub:\[[^\]]+\]/,
      `id:"gate",name:"관문",short:"관문",lvlBase:0,sizeBase:1,tacticalSize:0,sub:${JSON.stringify(Object.keys(seed.gates))}`);
    replace(/const GATE_VARIANTS=\{[\s\S]*?\n\};/,`const GATE_VARIANTS=${JSON.stringify(seed.gates)};`);
    const crystal=JSON.stringify({id:'season7_crystal',name:seed.crystalName,short:'크리스털 추출지',lvlBase:1,sizeBase:1,tacticalSize:1,levelMode:'fixed',scoreable:false});
    replace(/const POI=\[/,`const POI=[\n  ${crystal},`);
    replace(/const SPRITE_POS=\{/,`const SPRITE_POS={\n  season7_crystal:[0,1],`);
    replace(/function referenceWalls\(\)\{[\s\S]*?\n\}/,`function referenceWalls(){return ${JSON.stringify(seed.walls)};}`);
    replace(/function drawFactionBands\(bx,by,bw\)\{[\s\S]*?\n\}/,'function drawFactionBands(){}');
    replace(/라그나로크 전체 전략맵/,'시즌 7 전략지도');
    replace(/<b>8진영 공용 색상표<\/b> \/ 시즌 지도 기준 색상입니다\. 연맹을 선택한 뒤 진영 번호를 눌러 적용하세요\./,
      '<b>시즌 7 진영 색상</b> / 연맹을 선택한 뒤 색상을 적용하세요.');
    replace(/(<div class="sub world-building-copy">)[^<]+/, '$1계획용으로 건물과 거점을 배치합니다.');
    replace(/고대 신전/g,'참고 시설');
    replace(/고대신전/g,'참고시설');
    replace(/최고 신전/g,'방주 코어');
    replace(/심판의 제단/g,'참고 거점');
    replace(/진영집/g,'진영 본부');
    replace(/#decba7/g,'#68834f');
    replace(/#cdb58d/g,'#4d6842');
    replace(/rgba\(78,66,52,\.16\)/,'rgba(34,57,39,.62)');
    replace(/const widthChanged=Math.abs\(window.innerWidth-lastWindowWidth\)>2;lastWindowWidth=window.innerWidth;\s*resize\(\);if\(S.mapMode!=="tactical"&&widthChanged\)fit\(\);/,
      'const oldStageHeight=H;const widthChanged=Math.abs(window.innerWidth-lastWindowWidth)>2;lastWindowWidth=window.innerWidth;\n'+
      '    resize();if(S.mapMode!=="tactical"&&H>0&&(widthChanged||Math.abs(H-oldStageHeight)>4))fit();');
    replace(/💾 내 작업 저장/g,'저장');
    replace(/⬇ JSON 저장/,'JSON 저장');
    replace(/⬆ JSON 불러오기/,'JSON 열기');
    replace(/🖼 이미지 저장/,'PNG 저장');
    replace(/<button class="tb" id="btnJson"[^\n]+\n[^\n]*id="btnJsonImport"[^\n]+\n[^\n]*id="btnPng"[^\n]+/,
      buttons=>`<details class="season7-files"><summary>파일</summary><div class="season7-files-menu">${buttons}</div></details>`);
    replace(/참고 산맥 불러오기/,'시즌 7 참고 경계 불러오기');
    replace(/참고 지형 틀로 교체할까요/, '시즌 7 참고 경계로 교체할까요');
    replace(/213s6_/g,`213s7_${alliance}_`);
    replace(/    localStorage.setItem\("dws213s6m",normalized\);/,
      '    sendSeason7Draft(normalized);');
    replace(/dws213(?:s6m|_basemap_v1|slot_|_sections_v1)/g,match=>`${alliance.toLowerCase()}-season7-${match}`);
    replace(/if\(EMBEDDED&&!HOST_CHANGE_SUPPRESS\)window.parent.postMessage\(\{type:"nxt-tactical-map:changed",summary:integrationSummary\(\)\},PARENT_ORIGIN\);/,
      'if(EMBEDDED&&!HOST_CHANGE_SUPPRESS)sendSeason7Draft(serialized);');
    const bootstrap=`
      const sendSeason7Draft=value=>parent.postMessage({type:'season7-editor:draft',channel:${JSON.stringify(nonce)},value},${JSON.stringify(origin)});
      addEventListener('message',event=>{
        if(event.source!==parent||event.origin!==${JSON.stringify(origin)}||event.data?.type!=='season7-editor:saved')return;
        const state=document.getElementById('saveState');
        state.textContent=event.data.message||(event.data.ok?'이 브라우저에 저장됨':'이 브라우저 저장 실패');
        state.classList.toggle('ok',event.data.ok);state.classList.toggle('error',!event.data.ok);
      });
      const files=document.querySelector('.season7-files');
      document.addEventListener('click',event=>{if(!files.contains(event.target)||event.target.closest('.season7-files-menu button'))files.open=false;});
      files.addEventListener('keydown',event=>{if(event.key==='Escape'&&files.open){files.open=false;files.querySelector('summary').focus();}});`;
    replace(/<script>/,`<script nonce="${nonce}">${bootstrap}\n`);
    replace(/<script src="\.\/tactical-ui\.js\?v=[^"]+">/,value=>value.replace('<script ',`<script nonce="${nonce}" `));
    return source;
  }

  function send(type,details={}){
    frame.contentWindow.postMessage({type:`nxt-tactical-map:${type}`,...details},origin);
  }
  function readDraft(owner,alliance){
    const raw=localStorage.getItem(storageKey(owner,alliance));
    if(!raw)return null;
    if(raw.length>maxDraftLength)throw new Error('Draft is too large');
    const snapshot=JSON.parse(raw);
    if(!validState(snapshot))throw new Error('Invalid draft');
    return snapshot;
  }

  function snapshotContent(state){
    const fields=['cells','territory','worldLabels','allies','points','levelPoints','walls','arrows','scenario','wallStyle'];
    const maps=Object.fromEntries(Object.entries(state.tacticalMaps||{}).map(([key,map])=>{
      if(!record(map))return [key,map];
      const {zoom,panX,panY,...content}=map;
      return [key,content];
    }));
    return tacticalCanonical([...fields.map(key=>state[key]??null),maps]);
  }

  function canEditProject(target=session){
    return !!(target?.project&&target.workspace?.id===target.projectWorkspace&&target.workspace.canEdit);
  }

  function configureMode(target){
    const editing=!target.project||canEditProject(target);
    const role=target.project?(editing?'edit':'view'):'edit';
    const id=target.project?target.projectWorkspace:'season7-local';
    const viewMode=target.project?(editing?'project-edit':'project'):'personal';
    send('configure',{canEdit:editing,workspaceCanEdit:editing,watermarkLevel:2,workspaceId:id,workspaceRole:role,viewMode});
    send('workspace-context',{
      workspaces:[{id,server_name:'213',alliance_name:target.alliance,role}],workspaceId:id,role,viewMode,canEdit:editing,canManage:false,
      currentProjectId:target.project?.id||null,currentProjectTitle:target.project?.title||'',
    });
  }

  function sharedMessage(message){
    sharedUI.status.textContent=message;
  }

  function sharedStatus(target=session){
    if(!target?.project)return target?.protectDraft?'저장본을 읽지 못했습니다. JSON 백업을 사용하세요.':'이 브라우저에 저장';
    const label=target.project.title;
    if(!canEditProject(target))return `${label} · 보기 전용`;
    return `${label} · ${target.dirty?'저장할 변경사항 있음':'공유 작업본'}`;
  }

  function updateSharedControls(){
    const ready=!!(sessionCurrent()&&session.loaded&&!session.loading),idle=ready&&!session.busy;
    const canCreate=!!(session?.workspace?.canEdit&&!session.project);
    sharedUI.projects.disabled=!idle||!session.projects.length;
    sharedUI.open.disabled=!idle||!session.workspace||!sharedUI.projects.value;
    sharedUI.reload.disabled=!idle;
    sharedUI.personal.disabled=!idle||!session.project;
    sharedUI.save.disabled=!idle||!canEditProject()||!session.dirty;
    sharedUI.createrow.hidden=!canCreate;
    sharedUI.name.disabled=!idle||!canCreate;
    sharedUI.create.disabled=!idle||!canCreate||session.createUnknown||!sharedUI.name.value.trim();
  }

  function showSharedProjects(target, preferred){
    const keep=String(preferred||sharedUI.projects.value||target.project?.id||'');
    const options=target.projects.map(({id,title})=>new Option(title,String(id)));
    sharedUI.projects.replaceChildren(new Option('작업본 선택',''),...options);
    if(options.some(option=>option.value===keep))sharedUI.projects.value=keep;
    updateSharedControls();
  }

  function sharedErrorText(error){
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

  async function withShared(task,writing=false){
    if(!sessionCurrent()||!session.loaded||session.loading||session.busy||!sharedApi)return;
    const target=session,operation={writing};
    target.busy=operation;
    updateSharedControls();
    const stillCurrent=()=>currentOperation(target,operation);
    try{await task(target,stillCurrent);}
    catch(error){if(stillCurrent())sharedMessage(sharedErrorText(error));}
    finally{if(stillCurrent()){target.busy=null;updateSharedControls();}}
  }

  async function reloadShared(){
    await withShared(async(target,stillCurrent)=>{
      sharedMessage(`213 ${target.alliance} 작업공간을 확인하는 중입니다.`);
      target.workspace=null;
      if(target.project)configureMode(target);
      const workspace=await sharedApi.discover(target.alliance);
      if(!stillCurrent())return;
      if(!workspace){
        target.projects=[];
        showSharedProjects(target);
        if(target.project)switchDraft(target,null);
        else status.textContent=sharedStatus(target);
        sharedMessage(`시즌 7 / 213 ${target.alliance} 작업공간이 비어 있거나 이 계정에 배정되지 않았습니다.`);
        return;
      }
      const projects=await sharedApi.list(workspace);
      if(!stillCurrent())return;
      target.workspace=workspace;
      target.projects=projects;
      target.createUnknown=false;
      if(target.project)configureMode(target);
      status.textContent=sharedStatus(target);
      showSharedProjects(target);
      const count=projects.length?`공유 작업본 ${projects.length}개`:'공유 작업본이 없습니다.';
      sharedMessage(`213 ${target.alliance} · ${count}`);
    });
  }

  function switchDraft(target,project){
    let personal=null;
    if(!project)try{personal=readDraft(target.owner,target.alliance);}catch(_){target.protectDraft=true;}
    const baseline=project?snapshotContent(project.state):null;
    target.project=project;
    target.projectWorkspace=project?target.workspace.id:null;
    target.snapshot=project?project.state:personal;
    target.baseline=baseline;
    target.dirty=false;
    target.loading=true;
    status.textContent='작업본을 여는 중입니다.';
    configureMode(target);
    if(target.snapshot)send('load-state',{state:target.snapshot,source:project?'season7-shared':'season7-local'});
    else send('reset-state');
    updateSharedControls();
    void publishOverview();
  }

  function allowDraftSwitch(target){
    return !target.project||!target.dirty||confirm('저장하지 않은 공유 작업본 변경사항이 있습니다. 현재 편집을 닫을까요?');
  }

  async function openShared(){
    await withShared(async(target,stillCurrent)=>{
      const id=Number(sharedUI.projects.value);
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
    return new Promise((resolve)=>{
      const settle=(state)=>{
        clearTimeout(timer);
        if(target.waiter?.id===id)target.waiter=null;
        resolve(state);
      };
      const timer=setTimeout(()=>settle(null),1800);
      target.waiter={id,settle};
      send('get-state',{reason:sharedReason,requestId:id});
    });
  }

  async function createShared(){
    await withShared(async(target,stillCurrent)=>{
      const title=sharedUI.name.value.trim();
      if(!target.workspace?.canEdit||target.project||target.createUnknown||!title)return;
      const snapshot=await requestSnapshot(target);
      if(!stillCurrent())return;
      if(!validState(snapshot)){sharedMessage('먼저 편집 화면을 다시 열어 주세요.');return;}
      sharedMessage(`내 작업본을 213 ${target.alliance}에 공유하는 중입니다.`);
      let created;
      try{created=await sharedApi.createProject(target.workspace,title,snapshot);}
      catch(error){if(stillCurrent()&&error?.outcomeUnknown)target.createUnknown=true;throw error;}
      if(!stillCurrent())return;
      target.projects=[created,...target.projects.filter(project=>project.id!==created.id)];
      sharedUI.name.value='';
      showSharedProjects(target,created.id);
      sharedMessage(`${created.title} 작업본을 공유했습니다. 목록에서 열 수 있습니다.`);
    },true);
  }

  async function saveShared(snapshot){
    await withShared(async(target,stillCurrent)=>{
      if(!canEditProject(target))return;
      const draft=snapshot||await requestSnapshot(target);
      if(!stillCurrent()||!validState(draft))return;
      const baseline=snapshotContent(draft),project=target.project;
      if(baseline===target.baseline){sharedMessage('저장할 변경사항이 없습니다.');return;}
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
        if(!saved){if(stillCurrent())status.textContent=error?.code==='conflict'?'공유 저장 충돌 · 현재 편집본 유지':sharedStatus(target);throw error;}
      }
      if(!stillCurrent())return;
      target.project=saved;
      target.baseline=baseline;
      target.dirty=!!target.snapshot&&snapshotContent(target.snapshot)!==baseline;
      status.textContent=sharedStatus(target);
      sharedMessage(`${target.project.title} 작업본을 저장했습니다.`);
      frame.contentWindow.postMessage({type:'season7-editor:saved',ok:true,message:'공유 작업본에 저장됨'},origin);
    },true);
  }

  function prepareOverview(state,seed){
    const borders=[],territory=[],arrows=[];
    for(const [key,kind] of Object.entries(state?.walls||{})){
      if(kind===seed.walls[key]||!['mountain','pass','walk'].includes(kind))continue;
      const match=/^([hv]),(\d+),(\d+)$/.exec(key);
      if(!match)continue;
      const [,orientation,column,row]=match,x=+column,y=+row;
      if(x<=(orientation==='h'?grid-1:grid)&&y<=(orientation==='v'?grid-1:grid))borders.push({orientation,x,y,kind});
    }
    const alliances=new Map((Array.isArray(state?.allies)?state.allies:[]).filter(ally=>color(ally?.color)).map(ally=>[String(ally.id),ally.color]));
    for(const [key,id] of Object.entries(state?.territory||{})){
      const match=/^(\d+),(\d+)$/.exec(key),fill=alliances.get(String(id));
      if(!match||!fill)continue;
      const x=+match[1],y=+match[2];
      if(x<grid&&y<grid)territory.push({x,y,color:fill});
    }
    if(Array.isArray(state?.arrows))for(const arrow of state.arrows.slice(0,300)){
      if(!color(arrow?.color))continue;
      const values=[arrow.x1,arrow.y1,arrow.x2,arrow.y2];
      if(values.some(value=>!Number.isFinite(value)||value<0||value>grid*cell))continue;
      const [x1,y1,x2,y2]=values.map(value=>value/cell);
      arrows.push({x1,y1,x2,y2,color:arrow.color});
    }
    return {grid,borders,territory,arrows};
  }
  async function publishOverview(){
    if(!authorized()||!active()||!overviewFrame.hasAttribute('src'))return;
    const owner=getEditor(),alliance=selectedAlliance,request=++overviewRequest,frame=overviewFrame;
    try{
      const seed=await loadGeography();
      if(request!==overviewRequest||!authorized()||owner!==getEditor()||alliance!==selectedAlliance||frame!==overviewFrame)return;
      let snapshot=sessionCurrent()?session.snapshot:null;
      if(!snapshot)try{snapshot=readDraft(owner,alliance);}catch(_){}
      frame.contentWindow.postMessage({type:'season7-editor:overview',alliance,detail:prepareOverview(snapshot,seed)},origin);
    }catch(_){}
  }
  function persist(raw){
    let saved=false;
    try{
      if(typeof raw!=='string'||raw.length>maxDraftLength)throw new Error('Invalid draft size');
      const snapshot=JSON.parse(raw);
      if(!validState(snapshot))throw new Error('Invalid draft');
      if(session.project){
        if(!canEditProject())return;
        session.snapshot=snapshot;
        const dirty=snapshotContent(snapshot)!==session.baseline;
        if(dirty!==session.dirty){
          session.dirty=dirty;
          status.textContent=sharedStatus();
          updateSharedControls();
        }
        void publishOverview();
        return;
      }
      session.snapshot=snapshot;
      if(session.protectDraft)throw new Error('Stored draft could not be read');
      if(raw!==session.saved) localStorage.setItem(storageKey(session.owner,session.alliance),raw);
      session.saved=raw;saved=true;
    }catch(_){}
    status.textContent=saved?'이 브라우저에 저장됨':'브라우저 저장 실패 / JSON 백업을 사용하세요.';
    frame.contentWindow.postMessage({type:'season7-editor:saved',ok:saved},origin);
    void publishOverview();
  }

  window.addEventListener('message',event=>{
    if(event.source!==frame.contentWindow||event.origin!==origin||!sessionCurrent())return;
    const data=event.data;
    if(data?.type==='nxt-tactical-map:ready'&&!session.ready){
      session.ready=true;
      configureMode(session);
      if(session.snapshot)send('load-state',{state:session.snapshot,source:'season7-local'});
      else send('reset-state');
    }
    if(data?.type==='nxt-tactical-map:loaded'&&session.ready){
      const firstLoad=!session.loaded;
      session.loaded=true;session.loading=false;clearTimeout(session.timeout);
      status.textContent=sharedStatus();
      updateSharedControls();
      if(firstLoad&&sharedUI.menu.open)void reloadShared();
    }
    if(data?.type==='nxt-tactical-map:error'){
      status.textContent='지도 편집을 불러오지 못했습니다.';
      if(session.loading){session.loading=false;session.loaded=false;updateSharedControls();}
    }
    if(!session.loaded||session.loading)return;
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

  async function loadEditor(){
    if(!authorized()||!active()||session)return;
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
    const request={
      owner:getEditor(),alliance:selectedAlliance,nonce,ready:false,loaded:false,loading:false,snapshot:null,saved:null,protectDraft:false,
      workspace:null,projects:[],project:null,projectWorkspace:null,baseline:null,dirty:false,
      busy:null,waiter:null,createUnknown:false,
    };
    session=request;
    updateSharedControls();
    status.textContent='지도 편집을 불러오는 중입니다.';
    try{
      const seed=await loadGeography();
      if(session!==request||!sessionCurrent())return;
      try{request.snapshot=readDraft(request.owner,request.alliance);}catch(_){request.protectDraft=true;}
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
  function select(editor,focus=false){
    if(editor&&(!authorized()||!active()))return;
    for(const [tab,selected] of [[overviewTab,!editor],[editorTab,editor]]){
      tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;
      if(selected&&focus)tab.focus();
    }
    overviewPane.hidden=editor;editorPane.hidden=!editor;
    if(editor)void loadEditor();
    else void publishOverview();
  }
  function replaceOverview(){
    overviewRequest++;
    if(!overviewFrame.hasAttribute('src'))return;
    const replacement=overviewFrame.cloneNode(false);
    replacement.removeAttribute('src');
    overviewFrame.replaceWith(replacement);
    overviewFrame=replacement;
    overviewFrame.addEventListener('load',()=>void publishOverview());
  }

  function loadOverview(){
    if(!authorized()||!active())return;
    const params=new URLSearchParams({embedded:'1',v:'20261209-2'});
    if(selectedAlliance==='AST')params.set('alliance',selectedAlliance);
    const source='./season7-map/?'+params;
    if(overviewFrame.getAttribute('src')===source)return;
    replaceOverview();
    overviewFrame.title=`213 ${selectedAlliance} 시즌 7 전략지도`;
    overviewFrame.src=source;
  }

  function discardEditor(){
    if(session){clearTimeout(session.timeout);session.waiter?.settle(null);}
    session=null;
    // A new browsing context cannot deliver stale messages from the previous account.
    if(frame.hasAttribute('srcdoc')){
      const replacement=frame.cloneNode(false);replacement.removeAttribute('srcdoc');
      frame.replaceWith(replacement);frame=replacement;
    }
  }
  function resetSharedPanel(){
    status.textContent='이 브라우저에 저장';
    sharedUI.menu.open=false;
    sharedUI.name.value='';
    showSharedProjects({projects:[]});
    sharedMessage(`시즌 7 / 213 ${selectedAlliance} 공유 작업본`);
  }

  function reset(){
    replaceOverview();
    discardEditor();
    selectionOwner='';
    selectedAlliance='NXT';
    alliancePicker.value=selectedAlliance;
    resetSharedPanel();
    select(false);
  }

  function refresh(){
    if(!authorized()||!active())return;
    const owner=getEditor();
    if(selectionOwner!==owner){
      reset();
      selectionOwner=owner;
      let saved='';
      try{saved=localStorage.getItem(preferenceKey(owner));}catch(_){}
      if(alliances.includes(saved))selectedAlliance=saved;
      alliancePicker.value=selectedAlliance;
      resetSharedPanel();
    }
    loadOverview();
    select(!editorPane.hidden);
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
    const wasEditing=!editorPane.hidden;
    discardEditor();
    replaceOverview();
    selectedAlliance=next;
    try{localStorage.setItem(preferenceKey(getEditor()),next);}catch(_){}
    resetSharedPanel();
    loadOverview();
    select(wasEditing);
  });

  function invalidateSharedAccess(){
    if(!sessionCurrent())return;
    session.waiter?.settle(null);
    session.busy=null;
    session.workspace=null;
    session.projects=[];
    if(session.loaded)configureMode(session);
    showSharedProjects(session);
    sharedMessage('작업공간 권한이 변경되었습니다. 새로고침해 주세요.');
    status.textContent=sharedStatus();
  }
  sharedUI.menu.addEventListener('toggle',()=>{
    if(sharedUI.menu.open&&(!session?.workspace||session.createUnknown))void reloadShared();
  });
  sharedUI.projects.addEventListener('change',updateSharedControls);
  sharedUI.name.addEventListener('input',updateSharedControls);
  sharedUI.reload.addEventListener('click',()=>void reloadShared());
  sharedUI.open.addEventListener('click',()=>void openShared());
  sharedUI.create.addEventListener('click',()=>void createShared());
  sharedUI.save.addEventListener('click',()=>void saveShared());
  sharedUI.personal.addEventListener('click',()=>{
    if(!sessionCurrent()||!session.project||session.busy||!allowDraftSwitch(session))return;
    switchDraft(session,null);
    sharedUI.menu.open=false;
  });
  window.addEventListener('beforeunload',event=>{
    if(!sessionCurrent()||!session.project||!session.dirty)return;
    event.preventDefault();event.returnValue=true;
  });
  overviewFrame.addEventListener('load',()=>void publishOverview());
  overviewTab.addEventListener('click',()=>select(false));
  editorTab.addEventListener('click',()=>select(true));
  for(const tab of [overviewTab,editorTab])tab.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();select(event.key==='End'||(event.key!=='Home'&&tab===overviewTab),true);
  });
  window.Season7DetailedEditor={reset,refresh,invalidateSharedAccess};
})();
