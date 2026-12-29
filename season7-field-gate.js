// The linked crossing belongs to the battle plan. Overview cells and manually
// placed gate structures keep their own positions and sizes.
(()=>{
  'use strict';

  // Both the size editor and canvas work in whole battle cells, never pixels.
  function season7Opening(cols,rows,angle,width,depth){
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const a=Math.abs(cos),b=Math.abs(sin),diagonal=a>.01&&b>.01,vertical=b>.99;
    const maxWidth=diagonal?Math.min(cols,rows):vertical?rows:cols;
    const maxDepth=diagonal?Math.min(cols,rows):vertical?cols:rows;
    const diagonalLimit=Math.floor(Math.min(cols,rows)*Math.SQRT2);
    const w=Number.isInteger(width)?Math.min(maxWidth,Math.max(1,width)):5;
    const h=Math.min(Number.isInteger(depth)?Math.min(maxDepth,Math.max(1,depth)):2,diagonal?diagonalLimit-w:maxDepth);
    // On even boards the lower index wins the half-cell tie. Keep an exact
    // grid edge at either end of every horizontal or vertical opening.
    const spanX=diagonal?(w+h)*Math.SQRT1_2:vertical?h:w;
    const spanY=diagonal?spanX:vertical?w:h;
    const left=diagonal?(cols-spanX)/2:Math.floor((cols-spanX)/2);
    const top=diagonal?(rows-spanY)/2:Math.floor((rows-spanY)/2);
    return {width:w,depth:h,maxWidth,maxDepth,diagonalLimit,diagonal,vertical,angle,cos,sin,
      cx:left+spanX/2,cy:top+spanY/2,left,top,right:left+spanX,bottom:top+spanY};
  }

  // The functions below run in the Season 7 board iframe.
  function season7FieldGate(map,parent=battleParent(map),size=map.season7Gate){
    if(parent?.poi!=='gate')return null;
    const vertical=typeof parent.edge==='string'?parent.edge.startsWith('v,'):parent.orientation==='v';
    const waterAngle=season7GateOverviewGeometry({...parent,gateHeading:null},1,(x,y)=>[x,y])?.rotation??
      (vertical?Math.PI/2:0);
    const angle=season7GateAngle(parent,waterAngle);
    return {...season7Opening(map.cols,map.rows,angle,size?.width,size?.depth),waterAngle};
  }

  function season7GateConflict(gate,st){
    if(!gate||!st||st.kind==='marker')return false;
    const {left,right,top,bottom,cx,cy,cos,sin,width,depth}=gate;
    if(st.x>=right||st.x+st.w<=left||st.y>=bottom||st.y+st.h<=top)return false;
    if(!gate.diagonal)return true;
    // Also check the bridge axes so that free corners beside a diagonal
    // crossing remain usable. Merely touching a border is allowed.
    const dx=2*(st.x-cx)+st.w,dy=2*(st.y-cy)+st.h;
    return Math.abs(dx*cos+dy*sin)<width+Math.abs(cos)*st.w+Math.abs(sin)*st.h-1e-9&&
      Math.abs(dy*cos-dx*sin)<depth+Math.abs(sin)*st.w+Math.abs(cos)*st.h-1e-9;
  }

  function season7CrossingError(map,parent=battleParent(map),size=map.season7Gate){
    const gate=season7FieldGate(map,parent,size);
    if(!gate)return '';
    if(size&&(gate.width!==size.width||gate.depth!==size.depth)){
      return '관문이 전장을 벗어납니다. 먼저 입구 폭이나 깊이를 줄이세요.';
    }
    const conflict=map.structures.find(st=>season7GateConflict(gate,st));
    if(!conflict)return '';
    const name=conflict.kind==='shelter'?'쉘터':'건물';
    return 'X '+(conflict.x+1)+', Y '+(conflict.y+1)+'의 '+name+'과 겹쳐 변경하지 않았습니다.';
  }

  function season7ManualGate(map){
    // A selection takes precedence over a linked crossing. A single gate
    // on a standalone field stays accessible even when the inspector closes.
    let single=null;
    for(const st of map.structures||[]){
      if(st.kind!=='gate')continue;
      if(st.id===selTacticalId)return st;
      single=single===null?st:false;
    }
    return single&&battleParent(map)?.poi!=='gate'?single:null;
  }

  function season7ManualOpening(st){
    const vertical=st.gateDir?st.gateDir==='v':st.h>st.w;
    const length=vertical?st.h:st.w,depth=vertical?st.w:st.h;
    const width=Number.isInteger(st.season7Entrance)?st.season7Entrance:5;
    return season7Opening(st.w,st.h,vertical?Math.PI/2:0,Math.min(length,width),depth);
  }

  function drawSeason7Entrance(target,st,x,y,cell){
    const gate=season7ManualOpening(st);
    const span=gate.width*cell,depth=gate.depth*cell;
    const band=Math.min(depth*.15,cell*.7),gap=Math.min(cell*.12,Math.max(.5,cell*.055));
    target.save();
    target.translate(x+gate.cx*cell,y+gate.cy*cell);
    target.rotate(gate.angle);
    for(const edge of [-1,1]){
      target.save();
      target.scale(1,edge);
      target.translate(-span/2,-depth/2);
      target.fillStyle='#192d2b';target.fillRect(0,0,span,band);
      for(let i=0;i<gate.width;i++){
        const px=i*cell+gap/2;
        target.fillStyle=i%2?'#788783':'#a1aaa3';target.fillRect(px,0,cell-gap,band*.88);
        target.fillStyle='#f6d178';target.fillRect(px,0,cell-gap,Math.min(band*.88,Math.max(1.8,band*.34)));
      }
      target.restore();
    }
    target.restore();
  }

  function syncSeason7Opening(error=''){
    const map=HOST_POLICY.canEdit&&S.mapMode==='tactical'&&S.tacticalMaps[S.tacticalKey];
    const st=map&&season7ManualGate(map);
    const gate=st?season7ManualOpening(st):map&&season7FieldGate(map);
    const field=gate?{id:S.tacticalKey,cols:st?st.w:map.cols,rows:st?st.h:map.rows,angle:gate.angle,
      width:gate.width,depth:gate.depth,...(st?{manualId:st.id,x:st.x,y:st.y}:{})}:null;
    const key=JSON.stringify(field);
    if(!error&&key===syncSeason7Opening.last)return;
    syncSeason7Opening.last=key;
    sendSeason7Opening(field,error);
  }

  function changeSeason7Opening(request){
    if(!HOST_POLICY.canEdit||S.mapMode!=='tactical'||S.tacticalKey!==request.id)return;
    const map=S.tacticalMaps[request.id];
    if(!map)return;
    const st=season7ManualGate(map);
    if(st||request.manualId){
      if(st&&st.id===request.manualId)changeSeason7ManualOpening(map,st,request.width);
      return;
    }
    const gate=map&&season7FieldGate(map,battleParent(map),request);
    if(!gate)return;
    if(gate.width!==request.width||gate.depth!==request.depth){
      syncSeason7Opening('전장 크기에 맞게 정수로 입력하세요.');return;
    }
    const error=season7CrossingError(map,battleParent(map),request);
    if(error){syncSeason7Opening(error);return;}
    map.season7Gate={width:gate.width,depth:gate.depth};
    commit();
    toast('관문 입구 '+gate.width+'칸, 깊이 '+gate.depth+'칸');
  }

  function changeSeason7ManualOpening(map,st,width){
    if(!HOST_POLICY.canEdit||S.mapMode!=='tactical'||map!==S.tacticalMaps[S.tacticalKey]||
      !map.structures.includes(st))return;
    const gate=season7ManualOpening(st);
    if(!Number.isInteger(width)||width<1||width>gate.maxWidth){
      toast('입구 폭은 1~'+gate.maxWidth+'칸입니다.');return;
    }
    if(width===gate.width)return;
    st.season7Entrance=width;
    commit();renderInspector();
  }

  // A manually placed gate can also be turned and resized via the inspector.
  // Compute the candidate without moving the original until it is clear.
  function bindSeason7ManualGate(map,st){
    if(st.kind!=='gate')return;
    const dir=st.gateDir||(st.h>st.w?'v':'h');
    const length=document.getElementById('tGateEditLength'),depth=document.getElementById('tGateEditThickness');
    const entry=season7ManualOpening(st);
    const box=document.createElement('div');
    box.className='s7-manual-opening';
    box.innerHTML=`<div class="s7-cell-stepper">
      <label for="s7EntryWidth">입구 폭</label>
      <button type="button" aria-label="입구 한 칸 줄이기">−</button>
      <input id="s7EntryWidth" type="number" min="1" step="1" inputmode="numeric">
      <button type="button" aria-label="입구 한 칸 늘리기">＋</button><span>칸</span>
    </div><small></small>`;
    document.getElementById('tName').closest('.field').before(box);
    const input=box.querySelector('input'),[less,more]=box.querySelectorAll('button');
    input.value=entry.width;input.max=entry.maxWidth;
    less.disabled=!HOST_POLICY.canEdit||entry.width<=1;
    more.disabled=!HOST_POLICY.canEdit||entry.width>=entry.maxWidth;
    input.disabled=!HOST_POLICY.canEdit;
    less.onclick=()=>changeSeason7ManualOpening(map,st,entry.width-1);
    more.onclick=()=>changeSeason7ManualOpening(map,st,entry.width+1);
    input.onchange=()=>{changeSeason7ManualOpening(map,st,input.valueAsNumber);input.value=season7ManualOpening(st).width;};
    input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
    const start=entry.vertical?st.y+entry.top:st.x+entry.left;
    box.querySelector('small').textContent='금색 입구 / '+(entry.vertical?'Y ':'X ')+(start+1)+(entry.width>1?'–'+(start+entry.width):'');
    const apply=nextDir=>{
      const v=nextDir==='v',len=length.valueAsNumber,thick=depth.valueAsNumber;
      const w=clamp(v?thick:len,1,map.cols),h=clamp(v?len:thick,1,map.rows);
      const x=clamp(Math.round(st.x+(st.w-w)/2),0,map.cols-w);
      const y=clamp(Math.round(st.y+(st.h-h)/2),0,map.rows-h);
      const next={...st,gateDir:nextDir,x,y,w,h};
      if(!Number.isInteger(len)||!Number.isInteger(thick)||len<1||thick<1){
        toast('관문 크기는 1칸 이상 정수로 입력하세요.');
      }else if(!tacticalPlacementIsFree(map,next,st.id)){
        toast('관문이나 다른 건물과 겹쳐 변경하지 않았습니다.');
      }else{
        Object.assign(st,next);
        if(st.season7Entrance!=null)st.season7Entrance=season7ManualOpening(st).width;
        commit();
      }
      renderInspector();
    };
    for(const button of document.querySelectorAll('#tSelectedGateOrientation [data-selected-gate-dir]')){
      button.onclick=()=>apply(button.dataset.selectedGateDir);
    }
    length.onchange=depth.onchange=()=>apply(dir);
  }

  function adapt(replace,origin,nonce){
    replace(/function tacticalPlacementIsFree\(map,next,ignoreId=null\)\{/,[
      season7Opening,season7FieldGate,season7GateConflict,season7CrossingError,
      season7ManualGate,season7ManualOpening,drawSeason7Entrance,changeSeason7ManualOpening,
      syncSeason7Opening,changeSeason7Opening,bindSeason7ManualGate,
      `function sendSeason7Opening(field,error){
        parent.postMessage({type:'season7-editor:opening',channel:${JSON.stringify(nonce)},field,error},${JSON.stringify(origin)});
      }`,
      '$&','  if(season7GateConflict(season7FieldGate(map),next))return false;'
    ].join('\n'));
    replace(/if\(event\.data\.type==="nxt-tactical-map:configure"\)\{/,`
    if(event.data.type==='nxt-tactical-map:opening'&&event.source===parent&&event.origin===${JSON.stringify(origin)}){
      changeSeason7Opening(event.data);return;
    }
    $&`);
    replace(/  const fit=\(px,py\)=>\{const c=\{\.\.\.st,x:px,y:py\};return !map\.structures\.some\(old=>tacticalPlacementConflict\(old,c\)\);\};/,
      '  const fit=(x,y)=>tacticalPlacementIsFree(map,{...st,x,y});');
    // The linked gate is fixed to the crossing. Validate the entire operation
    // before rotating, resizing the board or shifting the surrounding layout.
    replace(/  if\(heading\)gate\.gateHeading=heading;/,`  const field=S.tacticalMaps[gate.battleId];
  if(field){
    const error=season7CrossingError(field,{...gate,gateHeading:heading||null});
    if(error)return season7PlacementFeedback(error);
  }
$&`);
    replace(/  map\.cols=clamp\(Math\.round\(\+cols\|\|map\.cols\),10,MAX_BATTLE\);map\.rows=clamp\(Math\.round\(\+rows\|\|map\.rows\),10,MAX_BATTLE\);/,
      `  cols=clamp(Math.round(+cols||map.cols),10,MAX_BATTLE);rows=clamp(Math.round(+rows||map.rows),10,MAX_BATTLE);
  if(battleParent(map)?.poi==='gate'){
    const error=season7CrossingError({...map,cols,rows});
    if(error){toast(error);return false;}
    if(map.structures.some(st=>st.x+st.w>cols||st.y+st.h>rows)){
      toast("기존 배치가 전장을 벗어나 크기를 유지했습니다.");return false;
    }
  }
  map.cols=cols;map.rows=rows;`);
    replace(/resizeBattleMap\(map,document\.getElementById\("tCols"\)\.value,document\.getElementById\("tRows"\)\.value\);/,
      call=>'if('+call.slice(0,-1)+'===false){renderInspector();return;}');
    replace(/  for\(const st of map\.structures\|\|\[\]\)\{st\.x\+=dx;st\.y\+=dy;\}/,`  const gate=season7FieldGate(map);
  if(gate&&map.structures.some(st=>season7GateConflict(gate,{...st,x:st.x+dx,y:st.y+dy})))return false;
$&`);
    replace(/toast\("지도 경계 때문에 더 이동할 수 없습니다"\)/,
      'toast(season7FieldGate(map)?"관문 또는 지도 경계 때문에 이동할 수 없습니다.":"지도 경계 때문에 더 이동할 수 없습니다")');
    replace(/  if\(tacticalStructDrag\)\{if\(tacticalStructDrag\.moved\)\{save\(\);toast\("전투맵 건물을 옮겼습니다"\);\}/,
      `  if(tacticalStructDrag){if(tacticalStructDrag.moved){
    const map=S.tacticalMaps[S.tacticalKey],st=map?.structures.find(item=>item.id===tacticalStructDrag.id);
    if(st&&st.kind!=='marker'&&(season7GateConflict(season7FieldGate(map),st)||
        (['shelter','gate'].includes(st.kind)&&!tacticalPlacementIsFree(map,st,st.id)))){
      st.x=tacticalStructDrag.ox;st.y=tacticalStructDrag.oy;
      renderInspector();toast("관문이나 다른 건물과 겹쳐 원래 위치로 돌렸습니다.");
    }else{save();toast("전투맵 건물을 옮겼습니다");}
  }`);
    // Leave the grid guides visible outside a selected gate. The cursor
    // otherwise obscures the gate name and the highlighted opening cells.
    replace(/  drawTacticalCellCursor\(ctx\);/,`  if(tacticalCursorIsActive()&&['pan','select','river'].includes(S.tacticalTool)){
    const {tx,ty}=tacticalCellCursor;
    const gate=map.structures.find(st=>st.kind==='gate'&&tx>=st.x&&ty>=st.y&&tx<st.x+st.w&&ty<st.y+st.h);
    if(gate){
      ctx.save();ctx.beginPath();ctx.rect(x,y,bw,bh);
      ctx.rect(x+gate.x*tc,y+gate.y*tc,gate.w*tc,gate.h*tc);
      ctx.clip('evenodd');drawTacticalCellCursor(ctx);ctx.restore();
    }else drawTacticalCellCursor(ctx);
  }else drawTacticalCellCursor(ctx);`);
    // Manual gates retain their original 9 × 1 default and saved dimensions.
    replace(/(id="tGate(?:Edit)?Length" type="number" min=")5"/g,(_,prefix)=>prefix+'1"');
    replace(/S\.tacticalGateLength=Math\.max\(5,/,'S.tacticalGateLength=Math.max(1,');
    replace(/((?:S\.tacticalGateLength|gateLength)=clamp\(Math\.round\(\+(?:S\.tacticalGateLength|input\.value)\|\|9\),)5,/g,(_,prefix)=>prefix+'1,');
    replace(/    document\.querySelectorAll\("#tSelectedGateOrientation [^\n]+?gateThick\.onchange=[^\n]+?renderInspector\(\);\};/,
      '    bindSeason7ManualGate(map,st);');
    replace(/  st\.w=w;st\.h=h;\n  \/\* V3\.59:/,`  if(season7GateConflict(season7FieldGate(map),{
    ...st,w,h,x:clamp(st.x,0,map.cols-w),y:clamp(st.y,0,map.rows-h)
  })){toast("관문과 겹쳐 변경하지 않았습니다.");return st;}
$&`);
  }

  function controls(send){
    const el=key=>document.getElementById('season7Field'+key);
    const menu=el('Gate'),summary=menu.querySelector('summary'),width=el('Width'),depth=el('Depth');
    const apply=el('Apply'),hint=el('Hint'),reset=el('Reset'),steps=menu.querySelectorAll('[data-step]');
    let current=null;
    function preview(){
      if(!current)return;
      const w=width.valueAsNumber,h=depth.valueAsNumber;
      const gate=season7Opening(current.cols,current.rows,current.angle,w,h);
      const invalid=w!==gate.width||h!==gate.depth;
      const span=(lo,hi,offset=0)=>String(offset+lo+1)+(hi-lo>1?'–'+(offset+hi):'');
      const direction=gate.vertical?'세로':'가로';
      hint.dataset.error=String(invalid);
      hint.textContent=current.manualId?(invalid?'입구 폭은 1~'+gate.maxWidth+'칸까지 가능합니다.':
        '금색 입구 / '+(gate.vertical?'Y '+span(gate.top,gate.bottom,current.y):'X '+span(gate.left,gate.right,current.x))+
        ' / 건물 '+current.cols+'×'+current.rows+'칸 유지'):
        invalid?(gate.diagonal?'폭과 깊이의 합을 '+gate.diagonalLimit+'칸 이내로 입력하세요.':
        '폭 1–'+gate.maxWidth+'칸, 깊이 1–'+gate.maxDepth+'칸까지 가능합니다.'):
        gate.diagonal?'대각선 '+(gate.angle<0?'↗':'↘')+' / 관문 방향 기준 '+w+' × '+h+'칸':
        direction+' / X '+span(gate.left,gate.right)+' / Y '+span(gate.top,gate.bottom);
      apply.disabled=invalid||(w===current.width&&h===current.depth);
      for(const btn of steps){
        const field=btn.dataset.axis==='width'?width:depth;
        btn.disabled=+btn.dataset.step<0?field.valueAsNumber<=1:field.valueAsNumber>=+field.max;
      }
    }
    function restore(){
      if(!current)return;
      const gate=season7Opening(current.cols,current.rows,current.angle,current.width,current.depth);
      width.max=String(gate.maxWidth);depth.max=String(gate.maxDepth);
      width.value=String(current.width);depth.value=String(current.depth);
      preview();
    }
    function sync(field,error=''){
      if(error&&field?.id===current?.id){
        hint.dataset.error='true';hint.textContent=error;return;
      }
      current=field;menu.hidden=!field;menu.open=false;
      if(!field)return;
      depth.parentElement.hidden=!!field.manualId;
      menu.querySelector('strong').textContent=field.manualId?'직접 배치한 관문':'이 전장의 관문';
      reset.textContent=field.manualId?'기본 '+Math.min(5,field.angle?field.rows:field.cols)+'칸':'기본 5 × 2';
      const title='관문 입구 '+field.width+'칸'+(field.manualId?'':', 깊이 '+field.depth+'칸')+' 조정';
      summary.title=title;summary.setAttribute('aria-label',title);
      summary.dataset.mobile='관문 '+field.width+'칸';
      el('Label').textContent='관문 입구 '+field.width+'칸';
    }
    menu.addEventListener('toggle',()=>{if(menu.open)restore();});
    for(const btn of steps)btn.addEventListener('click',()=>{
      const field=btn.dataset.axis==='width'?width:depth;
      field.stepUp(Number(btn.dataset.step));preview();
    });
    for(const field of [width,depth]){
      field.addEventListener('input',preview);
      field.addEventListener('keydown',event=>{
        if(event.key==='Enter'){event.preventDefault();apply.click();}
      });
    }
    reset.addEventListener('click',()=>{
      width.value=Math.min(5,+width.max);
      depth.value=current.manualId?current.depth:2;
      preview();
    });
    apply.addEventListener('click',()=>{
      if(current&&!apply.disabled)send('opening',{id:current.id,manualId:current.manualId,width:width.valueAsNumber,depth:depth.valueAsNumber});
    });
    return {menu,sync};
  }
  window.Season7FieldGate={adapt,controls};
})();
