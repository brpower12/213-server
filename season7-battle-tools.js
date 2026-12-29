// Season 7's tactical editor is a private copy of the shared map iframe.
// Reuse its history, whole-cell coordinates, inspector and export canvas.
(()=>{
  'use strict';

  const shapes=[
    ['box','글자','M4 4h16v16H4z M8 8h8m-4 0v8'],
    ['circle','원','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z'],
    ['star','별','M12 2l3.1 6.4 7 1-5 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5-5 7-1z'],
    ['triangle','세모','M12 3 22 20H2z']
  ];
  const shapeButtons=`<div class="s7-shapes" role="group" aria-label="마커 모양">${shapes.map(([value,label,path])=>
    `<button type="button" data-shape="${value}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}</button>`
  ).join('')}</div>`;
  const sizeInput=`<div class="s7-symbol-size">
    <span>크기</span>
    <button type="button" aria-label="마커 한 칸 줄이기" data-delta="-1">−</button>
    <input aria-label="마커 크기" type="number" min="1" step="1" inputmode="numeric">
    <button type="button" aria-label="마커 한 칸 늘리기" data-delta="1">＋</button>
    <span>칸</span>
  </div>`;

  // All functions below are installed in the Season 7 iframe.
  function s7IsSymbol(st){
    return st?.kind==='marker'&&['circle','star','triangle'].includes(st.shape);
  }

  function s7DrawSymbol(target,st,x,y,w,h,selected){
    const side=Math.min(w,h),cx=x+w/2,cy=y+h/2;
    const stroke=Math.min(side*.18,Math.max(1.8,Math.min(side*.075,side/st.w*.21)));
    const r=(side-stroke*1.6)/2;
    target.save();
    target.translate(cx,cy);
    target.lineJoin='round';
    target.beginPath();
    if(st.shape==='circle')target.arc(0,0,r,0,Math.PI*2);
    else if(st.shape==='triangle'){
      target.moveTo(0,-r);target.lineTo(r,r*.88);target.lineTo(-r,r*.88);
    }else{
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,rad=i%2?r*.47:r;
        target.lineTo(Math.sin(a)*rad,-Math.cos(a)*rad+r*.07);
      }
    }
    target.closePath();
    target.fillStyle=hexA(st.color,st.shape==='circle'?.09:.36);target.fill();
    target.strokeStyle='rgba(10,23,21,.82)';target.lineWidth=stroke*1.55;target.stroke();
    target.strokeStyle=st.color;target.lineWidth=stroke;target.stroke();
    if(selected){
      target.setLineDash([5,4]);target.lineWidth=2;target.strokeStyle='#ffce77';
      target.strokeRect(-w/2-2,-h/2-2,w+4,h+4);
    }
    target.restore();
  }

  function s7SymbolSpan(size,map){
    return clamp(Math.round(Number.isFinite(+size)?+size:3),1,Math.min(map.cols,map.rows));
  }

  function s7BindShapeControls(root,map,st=null){
    const shape=st?(s7IsSymbol(st)?st.shape:'box'):S.season7MarkerShape||'box';
    const span=s7SymbolSpan(st?Math.max(st.w,st.h):S.season7MarkerSpan,map);
    const size=root.querySelector('.s7-symbol-size input');
    const change=(next,n)=>{
      if(!HOST_POLICY.canEdit||S.tacticalMaps[S.tacticalKey]!==map)return;
      if(st){
        // Use the clicked cell as the anchor, including for even dimensions.
        if(next==='box')delete st.shape;
        else{
          st.shape=next;
          st.x=clamp(st.x+Math.floor(st.w/2)-Math.floor(n/2),0,map.cols-n);
          st.y=clamp(st.y+Math.floor(st.h/2)-Math.floor(n/2),0,map.rows-n);
          st.w=st.h=n;
        }
        commit();renderInspector();
      }else{
        S.season7MarkerShape=next;S.season7MarkerSpan=n;
        save();syncTacticalQuickControls();
      }
    };
    root.dataset.shape=shape;
    for(const btn of root.querySelectorAll('[data-shape]')){
      btn.setAttribute('aria-pressed',String(shape===btn.dataset.shape));
      btn.onclick=()=>{if(shape!==btn.dataset.shape)change(btn.dataset.shape,span);};
    }
    size.max=Math.min(map.cols,map.rows);
    size.value=span;
    size.onchange=()=>{
      const n=s7SymbolSpan(size.valueAsNumber||span,map);
      size.value=n;
      if(n!==span)change(shape,n);
    };
    for(const button of root.querySelectorAll('[data-delta]')){
      const n=s7SymbolSpan(span+Number(button.dataset.delta),map);
      button.disabled=n===span;
      button.onclick=()=>change(shape,n);
    }
  }

  function s7BorderColor(value){
    return typeof value==='string'&&/^#[\da-f]{6}$/i.test(value)?value.toLowerCase():'#432919';
  }

  function s7BindBorder(){
    const card=document.getElementById('s7BorderCard');
    const input=card.querySelector('input'),choices=card.querySelector('.s7-line-swatches');
    const update=()=>{
      const color=s7BorderColor(S.season7BorderColor);
      input.value=color;
      card.querySelector('output').textContent=color.toUpperCase();
      for(const button of choices.children)button.setAttribute('aria-pressed',String(button.dataset.color===color));
    };
    const change=value=>{
      if(!HOST_POLICY.canEdit)return;
      S.season7BorderColor=s7BorderColor(value);
      update();
    };
    if(!choices.childElementCount){
      const options=[['기본','#432919'],['흰색','#ffffff'],
        ...FACTION_COLORS.slice(0,4).map(f=>[f.no+'진영 '+f.name,f.color])];
      for(const [name,value] of options){
        const btn=document.createElement('button');
        btn.type='button';btn.dataset.color=s7BorderColor(value);
        btn.title=name;btn.setAttribute('aria-label',name);
        btn.style.setProperty('--swatch',btn.dataset.color);
        btn.onclick=()=>{change(value);save();};
        choices.appendChild(btn);
      }
      input.oninput=()=>change(input.value);
      input.onchange=()=>{change(input.value);save();};
    }
    update();
  }

  // Old maps use 1 for every edge. New strokes store the selected hex
  // directly on each edge, so moves, undo and saves cannot lose its color.
  function s7DrawBorders(target,map,x,y,pitch,exporting=false){
    const groups=new Map();
    for(const [key,value] of Object.entries(map.borders)){
      const color=exporting&&value===1?'#3b2416':s7BorderColor(value);
      if(!groups.has(color))groups.set(color,new Path2D());
      const path=groups.get(color),[axis,col,row]=key.split(',');
      const px=x+col*pitch,py=y+row*pitch;
      path.moveTo(px,py);
      path.lineTo(px+(axis==='h'?pitch:0),py+(axis==='v'?pitch:0));
    }
    target.save();
    target.lineWidth=exporting?Math.max(4.5,Math.min(9,pitch*.52)):Math.max(3,Math.min(7,pitch*.46));
    target.lineCap='square';
    for(const [color,path] of groups){
      target.strokeStyle=color;target.stroke(path);
    }
    target.restore();
  }

  function s7PaintBorder(map,edge,erase){
    // Pointer moves at fit zoom can skip many cells. Follow the locked row
    // or column from the previous event all the way to the current segment.
    const h=edge.o==='h',index=h?edge.x:edge.y;
    const previous=lastTacticalBorderKey?+lastTacticalBorderKey.split(',')[h?1:2]:index;
    const low=Math.min(index,previous),high=Math.max(index,previous);
    for(let i=low;i<=high;i++){
      const key=h?'h,'+i+','+edge.y:'v,'+edge.x+','+i;
      if(erase)delete map.borders[key];
      else map.borders[key]=s7BorderColor(S.season7BorderColor);
    }
    lastTacticalBorderKey=edge.key;
  }


  function adapt(replace){
    const helpers=[s7IsSymbol,s7DrawSymbol,s7SymbolSpan,s7BindShapeControls,s7BorderColor,
      s7BindBorder,s7DrawBorders,s7PaintBorder].join('\n');
    replace(/function drawTacticalMarkerBox\([^\n]+\{/,helpers+'\n$&\n  if(s7IsSymbol(st))return s7DrawSymbol(target,st,sx,sy,sw,sh,selected);');

    // Mountain is a legacy tool on the tactical board. Do not migrate or
    // remove old terrain. The world map uses the same internal key for water.
    replace(/<button [^>]*data-ttool="mountain"[^\n]+<\/button>/,'');
    replace(/  mountain:\{title:[^\n]+/,'');
    replace(/function renderTools\(\)\{/,'$&\n  if(S.tacticalTool==="mountain")S.tacticalTool="pan";');
    replace(/산맥 \$\{mountains\}칸 \/ /,'');
    replace(/산맥: 시작점부터 끝점까지 한 번에 드래그/,'구분선은 칸 사이를 따라 드래그');
    replace(/경로\/산맥\/구분선/,'경로/구분선');
    replace(/경로\/산맥\/메모/,'경로/구분선/메모');
    replace(/"1칸 산맥을 삭제했습니다":"산맥 한 덩어리만 통째로 삭제했습니다"/,
      '"이전 지형 한 칸을 지웠습니다.":"이전 지형을 지웠습니다."');
    // Limit terminology changes to fixed UI labels, never map or player data.
    replace(/산맥(?= 표시 스타일| 스타일<\/div>|\/통로|과 통로| 선| 경계| 틀을 불러왔습니다|을 끊어 길을 냅니다)/g,'수로');
    replace(/산맥\/관문 연결/,'수로/관문 연결');
    replace(/name:"산맥",desc:"두꺼운 바위 능선"/,'name:"수로",desc:"칸 사이로 흐르는 물길"');

    // The existing dock moves a card from the sidebar while its tool is active.
    replace(/<div class="tactical-config-card" id="tacticalRouteCard"/,`<div class="tactical-config-card" id="s7BorderCard" data-context-tool="border">
      <div class="s7-line-swatches" role="group" aria-label="구분선 기본 색상"></div>
      <label>직접 선택 <output for="s7BorderColor"></output><input id="s7BorderColor" type="color" aria-label="구분선 색상"></label>
    </div>
    $&`);
    replace(/"tacticalMarkerCard","tacticalRouteCard"\]\.forEach/,'"tacticalMarkerCard","tacticalRouteCard","s7BorderCard"].forEach');
    replace(/  border:\{title:[^\n]+/,'  border:{title:"구분선",hint:"색을 고르고 칸 사이를 따라 그리세요.",card:"s7BorderCard"},');
    replace(/\["marker","route","mountain"\]/,'["marker","route","border"]');
    replace(/\["site","marker","route"\]\.includes\(S.tacticalTool\)/,'["site","marker","route","border"].includes(S.tacticalTool)');
    replace(/\["marker","route"\]\.includes\(S.tacticalTool\)/,'["marker","route","border"].includes(S.tacticalTool)');
    replace(/  lastTacticalBorderKey=edge.key;\s+if\(erase\)delete map.borders\[edge.key\];else map.borders\[edge.key\]=1;/,
      '  s7PaintBorder(map,edge,erase);');
    replace(/  if\(tacticalBorderPainting\)\{tacticalBorderPainting=false;[^\n]+/,
      `  if(tacticalBorderPainting){
    if(e.type==="pointerup"&&tacticalBorderLock){
      const rect=stage.getBoundingClientRect();
      applyTacticalBorder(e.clientX-rect.left,e.clientY-rect.top);
    }
    tacticalBorderPainting=false;lastTacticalBorderKey=null;tacticalBorderLock=null;
    historyLastRecordAt=0;save();renderInspector();
  }`);
    replace(/  ctx.save\(\);ctx.strokeStyle="#432919";ctx.lineWidth=[^\n]+\n  for\(const key in map.borders\)[\s\S]*?\n  ctx.stroke\(\);ctx.restore\(\);/,
      '  s7DrawBorders(ctx,map,x,y,tc);');
    replace(/  c.strokeStyle="#3b2416";c.lineWidth=[^\n]+\n  for\(const key in map.borders\)[^\n]+/,
      '  s7DrawBorders(c,map,baseX,baseY,cp,true);');

    replace(/  marker:\{title:[^\n]+/,'  marker:{title:"마커",hint:"모양과 색을 고른 후 칸을 누르세요.",card:"tacticalMarkerCard"},');
    replace(/<div class="marker-color-row"><input id="tMarkerColor"[^\n]+/,'');
    replace(/<input id="tMarkerText"/,`<div class="s7-symbol-picker">
      ${shapeButtons}
      <input id="tMarkerColor" type="color" aria-label="마커 색상" title="마커 색상">
    </div>
    ${sizeInput}
    <div class="s7-box-controls">
      <div class="marker-preview" id="tMarkerPreview"></div>
      <input id="tMarkerText" aria-label="마커 글자"`);
    replace(/<div class="tactical-inline">(<input id="tMarkerW"[^>]+>)(<input id="tMarkerH"[^>]+>)<\/div>\s*<div class="field"><label>마커 글자 크기<\/label>(<input id="tMarkerFontSize"[^>]+>)<\/div>/,
      '<div class="s7-marker-dimensions"><label>가로$1</label><label>세로$2</label><label>글자 크기$3</label></div>');
    replace(/<button type="button" class="tactical-activate" id="btnMarkerTool"/,'</div>$&');
    replace(/  syncSeason7Team\(\);/,`$&
  if(S.mapMode==='tactical'&&S.tacticalMaps[S.tacticalKey]){
    if(S.tacticalTool==='marker')s7BindShapeControls(document.getElementById('tacticalMarkerCard'),S.tacticalMaps[S.tacticalKey]);
    if(S.tacticalTool==='border')s7BindBorder();
  }`);
    replace(/    const w=clamp\(Math.round\(\+S.tacticalMarkerW\|\|4\)[^\n]+/,`    const shape=S.season7MarkerShape,span=s7SymbolSpan(S.season7MarkerSpan,map);
    const symbol=s7IsSymbol({kind:"marker",shape});
    const w=symbol?span:clamp(Math.round(+S.tacticalMarkerW||4),1,map.cols);
    const h=symbol?span:clamp(Math.round(+S.tacticalMarkerH||2),1,map.rows);`);
    replace(/    const st=\{id:"marker-"[^\n]+/,`$&
    if(symbol){st.shape=shape;st.name=({circle:'원',star:'별',triangle:'세모'})[shape];}`);
    replace(/<div class="tactical-summary"><b>작전 마커 선택됨<\/b>[^\n]+/,
      `<div id="s7EditSymbol"><div class="tactical-summary"><b>마커 편집</b></div>${shapeButtons}${sizeInput}`);
    replace(/<div class="field"><label>마커 텍스트<\/label>/,'<div class="field s7-box-only"><label>마커 글자</label>');
    replace(/<label>마커 색상<\/label><input id="tColor"/,'<label for="tColor">마커 색상</label><input id="tColor"');
    replace(/<div class="field"><label>글자 크기<\/label><input id="tMarkerFontEdit"/,
      '<div class="field s7-box-only"><label>글자 크기</label><input id="tMarkerFontEdit"');
    replace(/(<input id="tMarkerFontEdit"[^\n]+\n\s*)<div class="grid2">([^\n]+)/,'$1<div class="grid2 s7-box-only">$2</div>');
    replace(/      document.getElementById\("tName"\).oninput=(?=[^\n]+tMarkerFontEdit)/,
      '      s7BindShapeControls(document.getElementById("s7EditSymbol"),map,st);\n$&');
    replace(/document.getElementById\("tX"\)\.onchange=[^\n]+(?=return;\n    }\n    const sp=POI_BY)/,
      line=>line.replaceAll('(+e.target.value||1)-1','Math.round(+e.target.value||1)-1'));
    // The browser's synthetic click would otherwise land on the newly
    // opened drawer (or its backdrop) at the original canvas coordinates.
    replace(/if\(cand.openEditor&&tacticalSelection\(\)\)openTacticalSelectionEditor\(\);/,`if(cand.openEditor&&tacticalSelection()){
    if(e.type==="pointerup"&&e.pointerType==="touch")stage.addEventListener("touchend",ev=>{
      if(ev.cancelable)ev.preventDefault();
    },{once:true,passive:false});
    openTacticalSelectionEditor();
  }`);

    // A symbol is an annotation. It must not reserve building cells or
    // steal a placement tap from a shelter underneath it.
    replace(/function tacticalPlacementConflict\(old,next\)\{/,'$&\n  if(s7IsSymbol(old)||s7IsSymbol(next))return false;');
    replace(/for\(const st of map.structures\)for\(let y=st.y;/,
      'for(const st of map.structures)if(!s7IsSymbol(st))for(let y=st.y;');
    replace(/function tacticalStructureAt\(t,map\)\{[\s\S]*?\n\}/,`function tacticalStructureAt(t,map,placing=false){
  const inside=st=>t.tx>=st.x&&t.tx<st.x+st.w&&t.ty>=st.y&&t.ty<st.y+st.h;
  if(!placing){
    const symbol=map.structures.findLast(st=>s7IsSymbol(st)&&inside(st));
    if(symbol)return symbol;
  }
  return map.structures.findLast(st=>!s7IsSymbol(st)&&inside(st))||null;
}`);
    replace(/  const existingStructure=tacticalStructureAt\(t,map\);/,'  const existingStructure=tacticalStructureAt(t,map,true);');
    replace(/      const hit=map.structures.findIndex\(st=>t.tx[^\n]+/,
      '      const symbol=tacticalStructureAt(t,map);\n      const hit=s7IsSymbol(symbol)?map.structures.indexOf(symbol):map.structures.findIndex(st=>t.tx>=st.x&&t.tx<st.x+st.w&&t.ty>=st.y&&t.ty<st.y+st.h&&!st.main);');
    replace(/for\(const st of map.structures\)\{\s*const ally=S.allies.find\(a=>a.id===\(st.main\?/g,
      'for(const st of s7DrawingOrder(map.structures)){const ally=S.allies.find(a=>a.id===(st.main?');
    replace(/function tacticalStructureVisual\(/,`function s7DrawingOrder(items){
  if(!items.some(s7IsSymbol))return items;
  return items.filter(st=>!s7IsSymbol(st)).concat(items.filter(s7IsSymbol));
}
$&`);
  }
  window.Season7BattleTools={adapt};
})();
