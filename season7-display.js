/* Drawing preferences for Season 7. Keep credentials and hidden state out of map files. */
(()=>{
  'use strict';
  function watermarkControl({current,send}){
    const menu=document.getElementById('season7MarkMenu');
    const strength=document.getElementById('season7MarkStrength');
    const value=document.getElementById('season7MarkValue');
    const off=document.getElementById('season7MarkOff');
    const hint=document.getElementById('season7MarkHint');
    const dialog=document.getElementById('season7PinDialog');
    const pin=document.getElementById('season7MarkPin');
    const error=document.getElementById('season7PinError');
    const submit=dialog.querySelector('[type=submit]');
    let owner='',level=36,until=0,timer,attempt=0,device='';
    const key=()=> '213-season7-mark:'+encodeURIComponent(owner);
    const allowed=()=>current()&&owner==='부앙'&&roleSystemReady&&editorRole==='admin'&&
      programAdminName===owner&&deviceStatus==='approved';
    function settings(){
      if(until&&(!allowed()||device!==getDeviceId()||until<=Date.now()))until=0;
      return {strength:level,hiddenUntil:until};
    }
    function render(){
      const hidden=!!settings().hiddenUntil;
      menu.dataset.off=String(hidden);
      strength.value=String(level);
      strength.disabled=hidden;
      value.textContent=hidden?'숨김':level+'%';
      off.hidden=!allowed();
      off.textContent=hidden?'다시 표시':'숨기기';
      hint.textContent=hidden?'현재 화면과 PNG에서 숨겼습니다. 10분 후 자동으로 표시됩니다.':
        '이 기기의 전체 맵, 전략 편집과 PNG에 적용됩니다.';
    }
    function update(){
      render();
      if(current())send('creator-mark',settings());
    }
    function closePin(){
      attempt++;pin.value='';error.textContent='';submit.disabled=false;
      if(dialog.open)dialog.close();
    }
    function restore(){
      clearTimeout(timer);until=0;device='';closePin();update();
    }
    function start(name){
      owner=name;level=36;
      try{
        const stored=Number(localStorage.getItem(key()));
        if(Number.isInteger(stored)&&stored>=15&&stored<=85)level=stored;
      }catch(_){}
      restore();
    }
    function change(next){
      level=next;
      try{localStorage.setItem(key(),String(level));}catch(_){}
      restore();
    }
    strength.addEventListener('input',()=>change(strength.valueAsNumber));
    document.getElementById('season7MarkReset').addEventListener('click',()=>change(36));
    menu.addEventListener('toggle',()=>{if(menu.open)update();});
    off.addEventListener('click',()=>{
      if(!allowed())return restore();
      if(settings().hiddenUntil)return restore();
      closePin();menu.open=false;dialog.showModal();pin.focus();
    });
    document.getElementById('season7PinCancel').addEventListener('click',closePin);
    dialog.addEventListener('cancel',event=>{event.preventDefault();closePin();});
    dialog.querySelector('form').addEventListener('submit',async event=>{
      event.preventDefault();
      if(!allowed()||!dialog.open||submit.disabled)return;
      const target=current(),id=getDeviceId(),proof=pin.value.trim(),request=++attempt;
      pin.value='';
      if(!proof){error.textContent='관리자 PIN을 입력하세요.';return;}
      submit.disabled=true;error.textContent='';
      let verified=false;
      try{
        // A fresh read-only administrator check. Do not reuse the sheet PIN cache
        // or grant data export privileges as a side effect of hiding the mark.
        const result=await sb.rpc('admin_list_editors_v2',{p_actor:owner,p_device_id:id,p_pin:proof});
        verified=!result.error&&Array.isArray(result.data)&&result.data.some(person=>
          person.name===owner&&(person.role||person.editor_role||(person.name===programAdminName?'admin':'operator'))==='admin');
      }catch(_){}
      if(attempt!==request||!dialog.open)return;
      if(!allowed()||current()!==target||getDeviceId()!==id)return restore();
      if(!verified){
        submit.disabled=false;error.textContent='PIN, 관리자 권한 또는 연결 상태를 확인하세요.';pin.focus();return;
      }
      closePin();device=id;until=Date.now()+600000;
      timer=setTimeout(restore,600000);
      update();menu.open=true;
    });
    window.addEventListener('pagehide',restore);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&until)update();});
    return {menu,start,settings,restore};
  }

  // These routines also run in the isolated map frame. No editor account or
  // authentication material is passed to the renderer.
  function season7TeamStyle(teams,team){
    const matches=teams.filter(t=>String(t.color).toLowerCase()===String(team.color).toLowerCase());
    const index=matches.findIndex(t=>t.id===team.id);
    const pattern=Math.max(0,index)%8;
    return {shared:matches.length>1,pattern,
      name:['단색','사선','점','역사선','가로','세로','격자','마름모'][pattern]};
  }
  function season7Swatch(element,teams,team){
    const {pattern}=season7TeamStyle(teams,team);
    const stripe=angle=>'repeating-linear-gradient('+angle+'deg,transparent 0 3px,#fff9 3px 4.5px)';
    const images=['none',stripe(45),'radial-gradient(circle,#fff 1px,transparent 1.5px)',
      stripe(135),stripe(0),stripe(90),stripe(0)+','+stripe(90),stripe(45)+','+stripe(135)];
    element.style.backgroundColor=team.color;
    element.style.backgroundImage=images[pattern];
    element.style.backgroundSize=pattern===2?'5px 5px':'auto';
  }
  function installMark(){
    let level=36,until=0;
    function apply(data){
      if(Number.isInteger(data.strength)&&data.strength>=15&&data.strength<=85)level=data.strength;
      until=Number.isFinite(data.hiddenUntil)?Math.min(Date.now()+600000,data.hiddenUntil):0;
    }
    function metrics(target,bx,by,bw,bh){
      if(until>Date.now()||bw<=0||bh<=0)return null;
      const world=S.mapMode==='world',screen=target===ctx;
      const text='213 NXT / 부앙(Bu-ang)';
      const fs=Math.min(bw*.058,bh*.09,screen?Math.max(14,Math.min(36,bw*.024)):bw*.026);
      const font='800 '+fs+'px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';
      target.save();target.font=font;
      const width=Math.min(target.measureText(text).width, bw*(world ? .365 : .85));
      target.restore();
      return {text,font,fs,width,cx:bx+bw/2,cy:by+bh*(world ? .41 : .38)};
    }
    function draw(target,bx,by,bw,scale=1,bh=bw){
      const mark=metrics(target,bx,by,bw,bh);
      if(!mark)return;
      const {text,font,fs,width,cx,cy}=mark;
      target.save();
      target.globalAlpha=level/100;
      target.textAlign='center';target.textBaseline='middle';
      target.font=font;
      target.lineWidth=fs*.17;target.lineJoin='round';
      target.strokeStyle='#10251f';target.strokeText(text,cx,cy,width);
      target.fillStyle='#fff5d8';target.fillText(text,cx,cy,width);
      target.restore();
    }
    return {apply,draw,metrics};
  }


  function season7Texture(target,x,y,cs,pattern){
    if(!pattern)return;
    const step=cs/(pattern===2?4:5);
    target.save();
    target.translate(x,y);
    target.beginPath();target.rect(0,0,cs,cs);target.clip();
    target.strokeStyle='rgba(255,255,246,.49)';
    target.fillStyle='rgba(255,255,246,.62)';
    target.lineWidth=cs*.043;
    if(pattern===2){
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        target.beginPath();target.arc(step*(i+.5),step*(j+.5),cs*.046,0,Math.PI*2);target.fill();
      }
    }else{
      target.beginPath();
      for(let i=-5;i<10;i++){
        const p=step*(i+.5);
        if(pattern===1||pattern===7){target.moveTo(p,0);target.lineTo(p-cs,cs);}
        if(pattern===3||pattern===7){target.moveTo(p,0);target.lineTo(p+cs,cs);}
        if(pattern===4||pattern===6){target.moveTo(0,p);target.lineTo(cs,p);}
        if(pattern===5||pattern===6){target.moveTo(p,0);target.lineTo(p,cs);}
      }
      target.stroke();
    }
    target.restore();
  }

  function season7NameChip(target,name,x,y,width,font,color){
    target.save();
    target.font='780 '+font+'px "Pretendard Variable",Pretendard,sans-serif';
    target.textAlign='center';target.textBaseline='middle';
    const w=Math.min(width,target.measureText(name).width+font*.95),h=font*1.44;
    target.fillStyle='rgba(10,29,26,.91)';
    roundRectPath(target,x-w/2,y-h/2,w,h,h*.25);target.fill();
    target.fillStyle=color;target.fillRect(x-w/2+font*.15,y-h*.31,font*.16,h*.62);
    target.fillStyle='#fffcf4';target.fillText(name,x+font*.1,y+font*.045,w-font*.73);
    target.restore();
  }

  // Regions and arrows share one set of reserved rectangles for this draw.
  function season7LabelSpace(target,T,cs){
    if(season7Reservations.has(target))return season7Reservations.get(target);
    const markers=season7WorldMarkers(T,cs,target===ctx?1:cs/CELL*.65);
    const boxes=markers.flatMap(m=>[season7MarkerBox(m),m.nameplate].filter(Boolean));
    const [left,top]=T(0,0),side=cs*GRID;
    const mark=creatorMark.metrics(target,left,top,side,side);
    if(mark)boxes.push({x:mark.cx-mark.width/2,y:mark.cy-mark.fs*.62,w:mark.width,h:mark.fs*1.24});
    for(const label of S.worldLabels||[])boxes.push(worldLabelMetrics(target,label,T,cs/CELL));
    const space={boxes,left,top,side};
    season7Reservations.set(target,space);
    return space;
  }

  // One name per connected region, using the widest clear run nearest its center.
  function season7TerritoryNames(target,T,cs,teams){
    const keys=new Set(Object.keys(S.territory).filter(k=>teams.has(S.territory[k])));
    if(!keys.size)return;
    const {boxes}=season7LabelSpace(target,T,cs);
    const routes=S.arrows.map(a=>[...T(a.x1,a.y1),...T(a.x2,a.y2)]);
    const font=target===ctx?Math.min(15,Math.max(9,cs*.31)):cs*.30;
    const cellKey=(x,y)=>x+','+y;
    while(keys.size){
      const first=keys.values().next().value,team=teams.get(S.territory[first]);
      const queue=[first],group=new Set();
      keys.delete(first);
      let ax=0,ay=0;
      for(const key of queue){
        const [x,y]=key.split(',').map(Number);
        group.add(key);ax+=x;ay+=y;
        for(const next of [cellKey(x+1,y),cellKey(x-1,y),cellKey(x,y+1),cellKey(x,y-1)]){
          if(keys.has(next)&&S.territory[next]===team.id){keys.delete(next);queue.push(next);}
        }
      }
      ax/=queue.length;ay/=queue.length;
      const span=Math.min(4,Math.max(1,Math.ceil((Array.from(team.name).length*.77+1)*font/cs)));
      let best=null;
      for(const key of queue){
        const [x,y]=key.split(',').map(Number);
        for(let n=1;n<=span&&group.has(cellKey(x+n-1,y));n++){
          const mid=x+n/2,[cx,cy]=T(mid*CELL,(y+.5)*CELL);
          const w=(n-.14)*cs,h=font*1.48;
          const box={x:cx-w/2,y:cy-h/2,w,h};
          if(boxes.some(b=>season7BoxesOverlap(box,b,cs*.04)))continue;
          if(routes.some(line=>seg(cx,cy,...line)<Math.hypot(w,h)/2+cs*.18))continue;
          const score=n*GRID*2-Math.hypot(mid-.5-ax,y-ay);
          if(!best||score>best.score)best={cx,cy,w,score,box};
        }
      }
      if(best){
        const {cx,cy,w}=best;
        const letters=Array.from(team.name);
        const label=letters.length>4&&w<font*letters.length*.66?letters.slice(0,3).join('')+'…':team.name;
        season7NameChip(target,label,cx,cy,w,Math.min(font,w/2.5),team.color);
        boxes.push(best.box);
      }
    }
  }

  function season7RouteMark(target,id,x1,y1,x2,y2,width,unit,T){
    const team=id&&S.allies.find(a=>a.id===id);
    if(!team)return;
    const style=season7TeamStyle(S.allies,team);
    if(!style.shared)return;
    const length=Math.hypot(x2-x1,y2-y1);
    if(style.pattern){
      target.save();
      target.strokeStyle='rgba(255,255,245,.90)';
      target.lineCap='butt';target.lineWidth=Math.max(.9,width*.43);
      const dash=Math.max(2,width*.86);
      target.setLineDash([dash*(style.pattern===2 ? .55 : 1.5),dash]);
      target.beginPath();target.moveTo(x1,y1);target.lineTo(x2,y2);target.stroke();target.restore();
    }
    const font=Math.min(target===ctx?14:Infinity,Math.max(target===ctx?9:0,unit*.29));
    if(length>font*4.3){
      const text=Array.from(team.name).slice(0,6).join('');
      const w=Math.min(length*.72,font*(Array.from(text).length*.87+1)),h=font*1.44;
      const space=T&&season7LabelSpace(target,T,unit);
      for(const fraction of [.5,.35,.65,.2,.8,.1,.9]){
        const x=x1+(x2-x1)*fraction,y=y1+(y2-y1)*fraction;
        const box={x:x-w/2,y:y-h/2,w,h};
        if(space){
          const {left,top,side,boxes}=space;
          if(box.x<left||box.y<top||box.x+w>left+side||box.y+h>top+side||
             boxes.some(b=>season7BoxesOverlap(box,b,font*.2)))continue;
          boxes.push(box);
        }
        season7NameChip(target,text,x,y,w,font,team.color);
        break;
      }
    }
  }

  function adapt(replace,origin){
    // Replace the unprotected legacy battle toggle in this frame only.
    replace(/  if\(wmTool\)\{const wmMap=[^\n]+/,'  if(wmTool)wmTool.hidden=true;');
    replace(/    <div class="tactical-map-options"><button class="mini-btn" id="tWatermarkToggle"[^\n]+/,'');
    replace(/const wm=document\.getElementById\("tWatermarkToggle"\);.*?(?=const cp=document\.getElementById\("tCopy"\);)/,'');
    replace(/if\(map\.watermark!==false\)drawCreatorWatermark\(/g,'drawCreatorWatermark(');
    replace(/function drawCreatorWatermark\([\s\S]*?\n\}(?=\nfunction label\()/,
      [installMark,season7TeamStyle,season7Swatch,season7Texture,season7NameChip,season7LabelSpace,season7TerritoryNames,season7RouteMark]
        .map(fn=>fn.toString()).join('\n')+'\nconst creatorMark=installMark(),drawCreatorWatermark=creatorMark.draw,season7Reservations=new WeakMap();');
    replace(/if\(event\.data\.type==="nxt-tactical-map:configure"\)\{/,`
    if(event.data.type==='nxt-tactical-map:creator-mark'&&event.source===parent&&event.origin===${JSON.stringify(origin)}){
      creatorMark.apply(event.data);draw();return;
    }
    $&
      creatorMark.apply(event.data.season7CreatorMark||{});`);

    replace(/  \/\* 워터마크를 최종 오버레이로[^\n]+\n  drawCreatorWatermark\(c,bx,by,bw,scale,bw\);/,'');
    replace(/  drawTerritoryCells\(c,T,scale\);/,'$&\n  drawCreatorWatermark(c,bx,by,bw,scale,bw);');
    replace(/function drawTerritoryCells\(target,T,scale\)\{/,`$&
  season7Reservations.delete(target);
  const shared=new Map();
  if(!Object.keys(S.territory||{}).length)return;
  const styleById=new Map(S.allies.map(team=>[team.id,season7TeamStyle(S.allies,team)]));`);
    replace(/target\.fillStyle=hexA\(ally\.color,TERRITORY_FILL_ALPHA\);target\.fillRect\(x,y,cs,cs\);/,`$&
    const style=styleById.get(ally.id);
    if(style.shared){
      shared.set(ally.id,ally);
      season7Texture(target,x,y,cs,style.pattern);
    }`);
    replace(/(function drawTerritoryCells\([\s\S]*?\n  \})\n\}/,`$1
  if(shared.size)season7TerritoryNames(target,T,cs,shared);
}`);
    replace(/(function drawWorldArrow\([\s\S]*?)(?=  target\.restore\(\);\n\})/,`$1  season7RouteMark(target,a.ally,x1,y1,bx,by,shaft,CELL*scale,T);
`);
    replace(/const route=\{id:"route-"\+Date\.now\(\)\.toString\(36\),/,`$&
      ...(season7SelectedTeam()?.color===S.tacticalRouteColor?{ally:season7SelectedTeam().id}:{}),`);
    replace(/  arrowPath\(\);target\.fillStyle=route\.color[^\n]+/,`  const team=S.allies.find(a=>a.id===route.ally);
  arrowPath();target.fillStyle=target.strokeStyle=team?.color||route.color||"#ff725e";
  target.lineWidth=Math.max(.7,shaft*.18);target.stroke();target.fill();
  season7RouteMark(target,route.ally,x1,y1,bx,by,shaft,cell);`);
    replace(/route\.color=e\.target\.value;save\(\);/,'delete route.ally;route.color=e.target.value;save();');
    replace(/renderAllianceColorPalette\(document\.getElementById\("tRouteEditAllyColors"\),route\.color,c=>\{route\.color=c;commit\(\);renderInspector\(\);\}\);/g,
      'renderAllianceColorPalette(document.getElementById("tRouteEditAllyColors"),route.color,(c,a)=>{route.ally=a.id;route.color=c;commit();renderInspector();},route.ally);');
    replace(/function renderAllianceColorPalette\(root,selectedColor,onPick\)/,'function renderAllianceColorPalette(root,selectedColor,onPick,selectedId)');
    replace(/String\(ally\.color\)\.toLowerCase\(\)===String\(selectedColor\)\.toLowerCase\(\)/,'(selectedId?selectedId===ally.id:$&)');
    replace(/b\.onclick=\(\)=>onPick\(ally\.color,ally\);/,'season7Swatch(b.querySelector("i"),S.allies,ally);$&');
  }

  window.Season7Display=Object.freeze({adapt,watermarkControl,season7TeamStyle,season7Swatch});
})();
