/* Drawing preferences for Season 7. Keep credentials and hidden state out of map files. */
(()=>{
  'use strict';
  const {season7Colors}=window.Season7Progress;
  function season7Luminance(hex){
    const [r,g,b]=[1,3,5].map(i=>{
      const c=parseInt(hex.slice(i,i+2),16)/255;
      return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
    });
    return .2126*r+.7152*g+.0722*b;
  }
  function season7AutoInk(bg){
    return season7Luminance(bg)>.179?'#000000':'#ffffff';
  }
  function season7NameStyle(team){
    const {season7NameColor:ink,season7NameBg:bg}=season7Colors(team);
    return {bg,ink:ink||(bg&&season7AutoInk(bg))};
  }
  function watermarkControl({current,send}){
    const menu=document.getElementById('season7MarkMenu');
    const trigger=menu.querySelector('summary');
    const label=trigger.getAttribute('aria-label');
    const presets=menu.querySelectorAll('button[data-strength]');
    function setMode(stamp){
      if(menu.dataset.stamp===String(stamp))return;
      menu.dataset.stamp=String(stamp);
      trigger.dataset.mobile=stamp?'워터마크':'표시';
      trigger.querySelector('span').textContent=stamp?'워터마크':'전략 표시';
      trigger.title=stamp?'워터마크 진하기와 표시 설정':label;
      trigger.setAttribute('aria-label',trigger.title);
      trigger.querySelector('path').setAttribute('d',stamp?
        'M4 21h16M3 17v-2a3 3 0 0 1 3-3h2l1-2-1-4a4 4 0 1 1 8 0l-1 4 1 2h2a3 3 0 0 1 3 3v2z':
        'M5 21V4m0 1c6-6 9 5 15 0v11c-6 5-9-6-15 0');
    }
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
      for(const btn of presets)btn.setAttribute('aria-pressed',String(!hidden&&level===+btn.dataset.strength));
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
        if(Number.isInteger(stored)&&stored>=1&&stored<=85)level=stored;
      }catch(_){}
      restore();
    }
    function change(next){
      level=next;
      try{localStorage.setItem(key(),String(level));}catch(_){}
      restore();
    }
    strength.addEventListener('input',()=>change(strength.valueAsNumber));
    for(const btn of presets)btn.addEventListener('click',()=>change(Number(btn.dataset.strength)));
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
    return {menu,start,settings,restore,setMode};
  }

  // These routines also run in the isolated map frame. No editor account or
  // authentication material is passed to the renderer.
  const season7PatternNames=Object.freeze(['단색','사선','점','역사선','가로','세로','격자','마름모']);
  function season7ValidPattern(value){
    return Number.isInteger(value)&&value>=0&&value<season7PatternNames.length;
  }
  // Group the menu entries without changing the stored order and automatic slots.
  function season7Grouped(teams){
    const groups=new Map();
    for(const team of teams){
      const color=String(team.color).toLowerCase();
      if(!groups.has(color))groups.set(color,[]);
      groups.get(color).push(team);
    }
    return [...groups.values()].sort((a,b)=>Number(b.length>1)-Number(a.length>1)).flat();
  }
  function season7TeamStyle(teams,team){
    const matches=teams.filter(t=>String(t.color).toLowerCase()===String(team.color).toLowerCase());
    const manual=season7ValidPattern(team.season7Pattern);
    const count=season7PatternNames.length;
    const index=matches.findIndex(t=>t.id===team.id);
    let pattern=manual?team.season7Pattern:Math.max(0,index)%count;
    if(!manual){
      // Preserve the old slots for automatic teams wherever possible. Only
      // teams displaced by a manual choice need a new unclaimed pattern.
      const taken=new Set(matches.map(t=>t.season7Pattern).filter(season7ValidPattern));
      if(taken.has(pattern)||index>=count){
        const displaced=[];
        matches.forEach((t,i)=>{
          if(season7ValidPattern(t.season7Pattern))return;
          if(i<count&&!taken.has(i))taken.add(i);
          else displaced.push(i);
        });
        const free=season7PatternNames.map((_,i)=>i).filter(i=>!taken.has(i));
        pattern=free[displaced.indexOf(index)]??pattern;
      }
    }
    return {shared:matches.length>1,manual,pattern,name:season7PatternNames[pattern]};
  }
  function season7Swatch(element,teams,team){
    season7PatternSwatch(element,team.color,season7TeamStyle(teams,team).pattern);
  }
  function season7PatternSwatch(element,color,pattern){
    const stripe=angle=>'repeating-linear-gradient('+angle+'deg,transparent 0 3px,#fff9 3px 4.5px)';
    const images=['none',stripe(135),'radial-gradient(circle,#fff 1px,transparent 1.5px)',
      stripe(45),stripe(0),stripe(90),stripe(0)+','+stripe(90),stripe(45)+','+stripe(135)];
    element.style.backgroundColor=color;
    element.style.backgroundImage=images[pattern];
    element.style.backgroundSize=pattern===2?'5px 5px':'auto';
  }
  function installMark(){
    let level=36,until=0;
    function apply(data){
      if(Number.isInteger(data.strength)&&data.strength>=1&&data.strength<=85)level=data.strength;
      until=Number.isFinite(data.hiddenUntil)?Math.min(Date.now()+600000,data.hiddenUntil):0;
    }
    function metrics(target,bx,by,bw,bh){
      if(until>Date.now()||bw<=0||bh<=0)return null;
      const world=S.mapMode==='world',screen=target===ctx;
      if(!world&&screen){
        // A zoomed battle can be several screens wide. Keep the credit inside
        // the visible board, at the same relative position as a cropped PNG.
        bw=Math.min(W,bx+bw)-Math.max(0,bx);
        bh=Math.min(H,by+bh)-Math.max(0,by);
        if(bw<1||bh<1)return null;
        bx=Math.max(0,bx);by=Math.max(0,by);
      }
      const text='213 NXT / 부앙(Bu-ang)';
      const fs=Math.min(bw*.058,bh*.09,screen?Math.max(14,Math.min(36,bw*.024)):bw*.026);
      const font='800 '+fs+'px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';
      target.save();target.font=font;
      const width=Math.min(target.measureText(text).width, bw*(world ? .365 : .85));
      target.restore();
      const crossing=!world&&battleParent(S.tacticalMaps[S.tacticalKey])?.poi==='gate';
      return {text,font,fs,width,cx:bx+bw/2,cy:by+bh*(world ? .41 : crossing ? .18 : .38)};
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
    const boxes=[],obstacles=[],landmarks=[];
    for(const m of markers){
      const bounds=season7MarkerBox(m);
      boxes.push(bounds);
      if(m.cell.poi==='gate'||m.cell.poi==='season7_crystal')landmarks.push(bounds);
      // On a large post the space beside the narrower roof is still clear.
      if(!m.miniPost&&(m.cell.poi==='outpost'||m.cell.poi==='outpost_faction')){
        const unit=m.size/23;
        obstacles.push({x:m.cx-1.4*unit,y:bounds.y,w:6.8*unit,h:4*unit},
          {x:m.cx-6.7*unit,y:m.cy-7.9*unit,w:13.4*unit,h:6*unit},
          {x:bounds.x,y:m.cy-2*unit,w:bounds.w,h:bounds.h/2+2*unit});
      }else obstacles.push(bounds);
      for(const b of [m.nameplate,m.gateTag])if(b){boxes.push(b);obstacles.push(b);}
    }
    const [left,top]=T(0,0),side=cs*GRID;
    const mark=creatorMark.metrics(target,left,top,side,side);
    if(mark)boxes.push({x:mark.cx-mark.width/2,y:mark.cy-mark.fs*.62,w:mark.width,h:mark.fs*1.24});
    for(const label of S.worldLabels||[]){
      const b=worldLabelMetrics(target,label,T,cs/CELL);
      boxes.push(b);obstacles.push(b);
    }
    const space={boxes,obstacles,landmarks,left,top,side};
    season7Reservations.set(target,space);
    return space;
  }

  function season7CenterName(target,name,x,y,cs,boxes,landmarks,style){
    // Keep the badge centred in the usable part of this square. A vertical
    // gate covers part of its bank and a crystal can cover either corner.
    const gap=cs*.026;
    let left=x+gap,right=x+cs-gap,top=y+gap,bottom=y+cs-gap;
    for(const b of landmarks){
      const r=b.x+b.w,d=b.y+b.h;
      if(r<x||d<y||b.x>x+cs||b.y>y+cs)continue;
      if(d<=y+cs*.43)top=Math.max(top,d+gap);
      else if(b.y>=y+cs*.57)bottom=Math.min(bottom,b.y-gap);
      else if(r<=x+cs*.43)left=Math.max(left,r+gap);
      else if(b.x>=x+cs*.57)right=Math.min(right,b.x-gap);
      else if(b.y-y>=cs*.22)bottom=Math.min(bottom,b.y-gap);
    }
    const characters=Array.from(name);
    const split=characters.length>5?Math.ceil(characters.length/2):0;
    const lines=split?[characters.slice(0,split).join(''),characters.slice(split).join('')]:[name];
    const ratio=clamp(+S.season7NameSize||100,60,150)/100;
    const font=Math.min(Math.max(cs*.22,bottom-top)/(lines.length+.25),cs*(split ? .32 : .52),
      cs*(split ? .24 : .36)*ratio,target===ctx?34*ratio:Infinity);
    target.font='820 '+font+'px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';
    const width=Math.min(right-left,Math.max(...lines.map(line=>target.measureText(line).width))+font*.43);
    const height=font*(lines.length+.25);
    const cx=clamp(x+cs/2,left+width/2,right-width/2),cy=clamp(y+cs/2,top+height/2,bottom-height/2);
    target.fillStyle=style.bg||'rgba(10,29,24,.90)';
    roundRectPath(target,cx-width/2,cy-height/2,width,height,font*.24);target.fill();
    target.fillStyle=style.ink||'#fffdf4';
    lines.forEach((line,i)=>target.fillText(line,cx,cy+font*(i+(1-lines.length)/2+.045),width-font*.26));
    boxes.push({x:cx-width/2,y:cy-height/2,w:width,h:height});
  }

  // Coordinates are in grid units. Only pointerup changes the saved map.
  // Each preview is local to the live canvas and never enters a PNG or backup.
  function season7PlanController(){
    let drag=null,selected=null,request=0;
    const hits=[];
    const current=hit=>hit&&S.season7Plans?.[hit.key]===hit.note;
    const contains=(b,x,y)=>b&&Math.abs(x-b.x)<=b.w/2&&Math.abs(y-b.y)<=b.h/2;
    function hitAt(x,y,erase=false){
      const direct=hits.findLast(h=>{
        if(contains(h.box,x,y))return true;
        if(!h.r)return false;
        const distance=Math.hypot(h.x-x,h.y-y);
        if(h.ring)return Math.abs(distance-h.ring)<=h.pad||distance<=Math.min(12,h.ring);
        return distance<=Math.max(5,h.r+2);
      });
      return direct||(erase&&hits.findLast(h=>h.ring&&Math.hypot(h.x-x,h.y-y)<h.ring));
    }
    function cancel(clear=false){
      const redraw=drag?.moved||(clear&&selected);
      drag=null;
      if(clear)selected=null;
      if(redraw)season7QueueDraw();
    }
    function start(e,x,y){
      const mode=season7Brush.mode;
      if(!season7CanMark()||e.button!==0||ptrs.size!==1||!['','plan','erase-plan'].includes(mode))return false;
      const grip=mode!=='erase-plan'&&hits.find(h=>contains(h.grip,x,y)&&current(h)&&
        Math.hypot(h.grip.x-x,h.grip.y-y)<Math.hypot((h.ring?h:h.box).x-x,(h.ring?h:h.box).y-y));
      const hit=grip||hitAt(x,y,mode==='erase-plan');
      if(!hit&&!mode){cancel(true);return false;}
      if(!hit&&!cellAt(x,y))return false;
      const note=hit?.note||season7Brush.note;
      drag={pointer:e.pointerId,mode,hit,grip,fromX:x,fromY:y,x,y,note,original:S};
      return true;
    }
    function move(e,x,y){
      if(!drag||drag.pointer!==e.pointerId)return false;
      const d=drag,dx=x-d.fromX,dy=y-d.fromY;
      if(!d.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?5:3))return true;
      d.moved=true;
      if(d.mode==='erase-plan')return true;
      if(d.grip){
        const {box,note}=d.hit;
        if(d.hit.ring){
          const radius=Math.hypot(x-d.hit.x,y-d.hit.y);
          d.note={...note,diameter:clamp(Math.round(20*radius/(CELL*S.view.scale))/10,.2,20)};
        }else{
          const factor=clamp(1+2*dy/box.h,6/note.size,44/note.size);
          d.note={...note,size:Math.round(note.size*factor),width:clamp(Math.round((note.width||100)*(1+2*dx/box.w)/factor),50,250)};
        }
        d.x=d.hit.x;d.y=d.hit.y;
      }else{
        d.x=d.hit?d.hit.x+dx:x;d.y=d.hit?d.hit.y+dy:y;
      }
      season7QueueDraw();
      return true;
    }
    function write(key,note,old){
      if(old&&!current(old))return;
      S.season7Plans??={};
      if(old&&old.key!==key)delete S.season7Plans[old.key];
      if(note)S.season7Plans[key]=note;
      else delete S.season7Plans[key];
      selected=note?{key,note}:null;
      selKey=null;selWorldLabelId=null;
      historyLastRecordAt=0;commit();historyLastRecordAt=0;renderInspector();
    }
    function end(e){
      if(!drag||drag.pointer!==e.pointerId)return;
      const rect=stage.getBoundingClientRect(),sx=e.clientX-rect.left,sy=e.clientY-rect.top;
      if(e.type!=='pointerup'||!season7CanMark()||drag.original!==S||!cellAt(sx,sy))return cancel();
      move(e,sx,sy);
      const d=drag,{hit,mode}=d;
      drag=null;season7QueueDraw();
      if(hit&&!current(hit))return;
      if(mode==='erase-plan'){
        if(!d.moved&&hit)write(hit.key,null,hit);
        return;
      }
      if(!d.moved&&hit&&!mode){
        selected=hit;
        if(e.pointerType==='touch')stage.addEventListener('touchend',ev=>ev.preventDefault(),{once:true,passive:false});
        sendSeason7PlanRequest(++request,hit.note);
        return;
      }
      if(d.grip){if(d.moved)write(hit.key,d.note,hit);return;}
      if(d.moved&&hit){
        if(!cellAt(d.x,d.y))return;
      }else if(!season7Brush.note)return;
      const note=d.moved&&hit?{...hit.note}:{...season7Brush.note,ally:season7Brush.ally};
      const stack=!d.moved&&hit&&[hit.note.kind,note.kind].includes('date')&&
        [hit.note.kind,note.kind].some(kind=>kind==='circle'||kind==='star');
      if(!d.moved&&hit&&!stack){
        if(hit.note.offset)note.offset=hit.note.offset;
        write(hit.key,note,hit);return;
      }
      const x=d.moved?d.x:sx,y=d.moved?d.y:sy;
      const tile=cellAt(x,y);
      if(!tile)return;
      if(d.moved||note.kind==='date'||stack){
        const [wx,wy]=toWorld(x,y);
        note.offset=[clamp(wx/CELL-tile.gx,0,1),clamp(wy/CELL-tile.gy,0,1)];
      }
      const old=stack?null:hit;
      let key=tile.key,n=0;
      // Several deadlines can be placed near the same crossing. Never erase
      // a different note just because a drag ended inside its grid square.
      while(S.season7Plans?.[key]&&key!==old?.key)key=tile.key+','+(++n);
      write(key,note,old);
    }
    function edit(token,note){
      if(token!==request||!current(selected)){toast('표시를 다시 선택하세요.');return;}
      if(note&&selected.note.offset)note.offset=selected.note.offset;
      write(selected.key,note,selected);
    }
    function eraseAt(x,y){
      const hit=hitAt(x,y,true);
      if(!current(hit))return false;
      write(hit.key,null,hit);
      return true;
    }
    return {start,move,end,edit,cancel,hits,eraseAt,
      active:note=>selected?.note===note&&season7CanMark()&&['','plan'].includes(season7Brush.mode),
      preview:()=>drag?.moved&&drag.mode!=='erase-plan'?drag:null};
  }

  function season7PlanMarks(target,T,cs){
    const [left,top]=T(0,0),side=cs*GRID,screen=target===ctx;
    const preview=screen&&season7PlanInput.preview();
    if(screen)season7PlanInput.hits.length=0;
    const items=Object.entries(S.season7Plans||{});
    if(preview)items.push(['preview',preview.note]);
    if(!items.length)return;
    // A ring drawn after a deadline must not obscure the date on screen or in PNG.
    const layer=note=>note?.kind==='date'?2:note?.kind==='text'?1:0;
    items.sort((a,b)=>layer(a[1])-layer(b[1]));
    target.save();
    target.beginPath();target.rect(left,top,side,side);target.clip();
    target.textAlign='center';target.textBaseline='middle';
    target.lineJoin='round';target.lineCap='round';
    for(const [key,note] of items){
      const moving=preview&&key==='preview';
      if(!note||key===preview?.hit?.key||(!moving&&!/^\d{1,2},\d{1,2}(?:,\d+)?$/.test(key)))continue;
      const [col,row]=key.split(',').map(Number);
      if(col>=GRID||row>=GRID)continue;
      const custom=season7Colors(note,true);
      const color=custom.color||S.allies.find(a=>a.id===note.ally)?.color||'#ffcd73';
      const size=clamp(+note.size||18,6,44)/44;
      const fs=cs*size;
      const text=String(note.text||'').slice(0,28).trim();
      const offset=Array.isArray(note.offset)&&note.offset.length===2&&note.offset.every(v=>Number.isFinite(v)&&v>=0&&v<=1)?note.offset:[.5,.5];
      const cx=moving?preview.x:left+(col+offset[0])*cs,cy=moving?preview.y:top+(row+offset[1])*cs;
      const icon=!['text','date'].includes(note.kind);
      const circle=note.kind==='circle';
      const legacyRadius=icon?Math.min(text?cs*.31:cs*.46,fs*.76):0;
      const r=circle&&Number.isFinite(note.diameter)?cs*clamp(note.diameter,.2,20)/2:legacyRadius;
      const hit={key,note,x:cx,y:cy,r};
      if(screen&&!moving)season7PlanInput.hits.push(hit);
      target.globalAlpha=moving?.8:1;
      if(icon){
        target.save();target.translate(cx,cy);
        if(circle){
          const radius=note.diameter?r:r*.8;
          const thickness=Math.min(radius*.36,Math.max(1.6,cs*.125*size));
          hit.ring=radius;hit.pad=thickness+(screen?(coarsePointer()?7:4):0);
          target.beginPath();target.arc(0,0,radius,0,Math.PI*2);
          target.lineWidth=thickness*1.85;target.strokeStyle='#0b1919';target.stroke();
          target.lineWidth=thickness;target.strokeStyle=color;target.stroke();
          if(screen&&!moving&&season7PlanInput.active(note)){
            const rad=coarsePointer()?7:5;
            const [x,y]=[[radius,0],[-radius,0],[0,radius],[0,-radius]].find(([dx,dy])=>
              cx+dx>Math.max(0,left)+rad&&cx+dx<Math.min(W,left+side)-rad&&
              cy+dy>Math.max(0,top)+rad&&cy+dy<Math.min(H,top+side)-rad)||[radius,0];
            hit.grip={x:cx+x,y:cy+y,w:rad*3.4,h:rad*3.4};
            target.beginPath();target.arc(x,y,rad,0,Math.PI*2);
            target.fillStyle='#ffda89';target.fill();target.lineWidth=1.6;target.strokeStyle='#102720';target.stroke();
          }
        }else if(note.kind==='star'){
          target.scale(r,r);
          target.beginPath();
          for(let i=0;i<10;i++){
            const a=(i-2.5)*Math.PI/5,rad=i%2?.43:.92;
            target.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);
          }
          target.closePath();target.fillStyle=color;target.fill();
          target.lineWidth=.25;target.strokeStyle='#0b1919';target.stroke();
          target.lineWidth=.085;target.strokeStyle='#fff7d7';target.stroke();
        }else{
          target.scale(r,r);
          target.fillStyle=custom.color||'#132622';
          target.strokeStyle=custom.color?'#0b1919':color;target.lineWidth=.13;
          target.beginPath();target.arc(0,0,.92,0,2*Math.PI);target.fill();target.stroke();
          target.strokeStyle=target.fillStyle=custom.color?season7AutoInk(color):'#fffbea';target.lineWidth=.12;
          if(note.kind==='flag'){
            target.beginPath();target.moveTo(-.35,.52);target.lineTo(-.35,-.53);target.stroke();
            target.beginPath();target.moveTo(-.32,-.52);target.lineTo(.56,-.22);target.lineTo(-.32,.12);target.fill();
          }else if(note.kind==='shield'){
            target.beginPath();target.moveTo(0,-.54);target.lineTo(.45,-.35);
            target.quadraticCurveTo(.5,.27,0,.57);target.quadraticCurveTo(-.5,.27,-.45,-.35);
            target.closePath();target.stroke();
          }else{
            target.beginPath();target.arc(0,0,.48,0,2*Math.PI);target.stroke();
            target.beginPath();target.arc(0,0,.17,0,2*Math.PI);target.fill();
            for(let i=0;i<4;i++){target.rotate(Math.PI/2);target.beginPath();target.moveTo(0,.4);target.lineTo(0,.68);target.stroke();}
          }
        }
        target.restore();
      }
      if(!text)continue;
      target.font='780 '+fs+'px "Pretendard Variable",Pretendard,sans-serif';
      const width=clamp(+note.width||100,50,250)/100;
      const w=Math.min(side-.2*cs,Math.max(fs*1.25,(target.measureText(text).width+fs*.77)*width)),h=fs*1.38;
      const tx=clamp(cx,left+w/2+cs*.05,left+side-w/2-cs*.05);
      const dy=r+h/2+fs*.06;
      const ty=clamp(icon?cy+(cy+dy+h/2>top+side?-dy:dy):cy,top+h/2,top+side-h/2);
      hit.box={x:tx,y:ty,w,h};
      roundRectPath(target,tx-w/2,ty-h/2,w,h,fs*.29);
      target.fillStyle=custom.bgColor||'rgba(13,32,28,.94)';target.fill();
      target.strokeStyle=color;target.lineWidth=Math.max(.65,fs*.078);target.stroke();
      target.fillStyle=custom.textColor||(custom.bgColor?season7AutoInk(custom.bgColor):'#fffcf4');
      target.fillText(text,tx,ty+fs*.045,w-fs*.46);
      if(screen&&!moving&&!circle&&season7PlanInput.active(note)){
        const gx=tx+w/2,gy=ty+h/2,rad=coarsePointer()?6:5;
        hit.grip={x:gx,y:gy,w:rad*3.4,h:rad*3.4};
        target.beginPath();target.arc(gx,gy,rad,0,Math.PI*2);
        target.fillStyle='#ffda89';target.fill();target.lineWidth=1.6;target.strokeStyle='#102720';target.stroke();
      }
    }
    target.restore();
  }

  function season7BankName(target,bank,id,names,codes,x,y,cs,boxes,style){
    const east=bank.endsWith('e'),south=bank.startsWith('s');
    const small=S.season7TerritoryStyle==='sites';
    const name=names.get(id),chars=Array.from(name);
    let label=small?codes.get(id):name;
    if(!small&&(cs<82||chars.length>4)&&chars.length>2){
      label=chars.slice(0,2).join('').toUpperCase();
      if([...names].some(([k,n])=>k!==id&&n.toUpperCase().startsWith(label))){
        const codeChars=chars.filter(ch=>/[\p{L}\p{N}]/u.test(ch));
        label=codeChars.length>1?(codeChars[0]+codeChars.at(-1)).toUpperCase():codes.get(id);
      }
    }
    const inset=small?.20:.316;
    const cx=x+cs*(east?1-inset:inset),cy=y+cs*(south?1-inset:inset);
    const ratio=clamp(+S.season7NameSize||100,60,150)/100;
    const fs=small?cs*.146:Math.min(cs*.214,cs*.194*ratio,32*ratio);
    const h=fs*1.2,w=small?cs*.297:cs*.565;
    target.save();
    target.translate(cx,cy);
    target.rotate(east===south?-Math.PI/4:Math.PI/4);
    target.fillStyle=style.bg||'#10241f';target.strokeStyle='#f4f1da';
    target.lineWidth=cs*.012;
    roundRectPath(target,-w/2,-h/2,w,h,Math.min(w,h)*.2);target.fill();target.stroke();
    target.font='840 '+fs+'px "Pretendard Variable",Pretendard,"Noto Sans KR",sans-serif';
    target.fillStyle=style.ink||'#fffef7';target.fillText(label,0,fs*.045,w-fs*.32);
    target.restore();
    const side=(w+h)/Math.SQRT2;
    boxes.push({x:cx-side/2,y:cy-side/2,w:side,h:side});
  }

  function season7TerritoryNames(target,T,cs){
    const territory=Object.entries(S.territory||{});
    if(!territory.length)return;
    const screen=target===ctx;
    const codes=season7TerritoryCodes(S.allies);
    const styles=new Map(S.allies.map(team=>[team.id,season7NameStyle(team)]));
    const names=new Map(S.allies.map(a=>[a.id,a.name.match(/\[([^\]]+)\]/)?.[1]||a.name]));
    const {boxes,left,top,obstacles,landmarks}=season7LabelSpace(target,T,cs);
    const routes=S.arrows.map(a=>[...T(a.x1,a.y1),...T(a.x2,a.y2)]);
    const size=screen?Math.min(17,cs*.245,Math.max(8,cs*.23)):cs*.23;
    const sizes=[size,size*.83,size*.60];
    const inset=Math.min(cs*.03,size*.22),gap=cs*.009;
    target.save();
    target.textAlign='center';target.textBaseline='middle';
    for(const [key,id] of territory){
      const text=codes.get(id);
      if(!text)continue;
      const [col,row]=key.split(',').map(Number);
      const x=left+col*cs,y=top+row*cs;
      if(screen&&(x+cs<=0||y+cs<=0||x>=W||y>=H))continue;
      const bank=key.split(',')[2];
      const style=styles.get(id);
      if(bank){
        season7BankName(target,bank,id,names,codes,x,y,cs,boxes,style);
        continue;
      }
      if(S.season7TerritoryStyle!=='sites'){
        season7CenterName(target,names.get(id),x,y,cs,boxes,landmarks,style);
        continue;
      }
      const tile={x,y,w:cs,h:cs};
      const nearby=obstacles.filter(b=>season7BoxesOverlap(tile,b,gap));
      // A gate or a vertex crystal can occupy the exact corner. Slide only
      // along the two adjoining edges and stay within the same square.
      const anchors=[[inset,inset]];
      for(const b of nearby){
        if(b.x>x+inset+gap||b.y>y+inset+gap)continue;
        const right=b.x+b.w-x+gap*2,bottom=b.y+b.h-y+gap*2;
        if(right>inset&&right<cs*.5)anchors.push([right,inset]);
        if(bottom>inset&&bottom<cs*.5)anchors.push([inset,bottom]);
      }
      if(routes.length)anchors.push([cs*.42,inset],[inset,cs*.42]);
      const letters=Array.from(text).length;
      for(const h of sizes){
        const w=h*(letters===1?1:letters===2?1.42:1.85);
        const anchor=anchors.find(([dx,dy])=>{
          const box={x:x+dx,y:y+dy,w,h};
          if(nearby.some(b=>season7BoxesOverlap(box,b,gap)))return false;
          return !routes.some(line=>seg(box.x+w/2,box.y+h/2,...line)<Math.hypot(w,h)/2+cs*.1);
        });
        if(!anchor)continue;
        const bx=x+anchor[0],by=y+anchor[1];
        target.fillStyle=style.bg||'rgba(12,34,28,.91)';
        roundRectPath(target,bx,by,w,h,h*.19);target.fill();
        target.font='800 '+h+'px "Pretendard Variable",Pretendard,sans-serif';
        target.fillStyle=style.ink||'#fffcf4';
        target.fillText(text,bx+w/2,by+h*.54,w-h*.22);
        boxes.push({x:bx,y:by,w,h});
        break;
      }
    }
    target.restore();
  }

  function season7RouteMark(target,id,x1,y1,x2,y2,width,unit,T){
    const team=id&&S.allies.find(a=>a.id===id);
    if(!team)return;
    const style=season7TeamStyle(S.allies,team);
    if(!style.shared&&!style.manual)return;
    const length=Math.hypot(x2-x1,y2-y1);
    if(style.pattern&&length>1){
      // Use the shaft's own axes, so the motif turns with the arrow.
      const p=style.pattern,step=Math.max(4,width*1.65),half=width*.46;
      target.save();
      target.translate(x1,y1);target.rotate(Math.atan2(y2-y1,x2-x1));
      target.beginPath();target.rect(0,-half,length,width*.92);target.clip();
      target.strokeStyle=target.fillStyle='rgba(255,255,245,.90)';
      target.lineCap='butt';target.lineWidth=Math.max(.9,width*.24);
      target.beginPath();
      if(p===4||p===6){target.moveTo(0,0);target.lineTo(length,0);}
      for(let x=step/2;x<length+half;x+=step){
        if(p===1||p===7){target.moveTo(x-half,half);target.lineTo(x+half,-half);}
        if(p===3||p===7){target.moveTo(x-half,-half);target.lineTo(x+half,half);}
        if(p===5||p===6){target.moveTo(x,-half);target.lineTo(x,half);}
        if(p===2){const r=Math.max(.75,width*.26);target.moveTo(x+r,0);target.arc(x,0,r,0,Math.PI*2);}
      }
      if(p===2)target.fill();else target.stroke();
      target.restore();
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
    // The legacy loader rebuilds each alliance. Keep only explicit, valid
    // choices. Omitting the property leaves pre-existing maps automatic.
    replace(/normalizedAllies\.push\(\{id,name:/,
      'normalizedAllies.push({id,...season7Colors(ally),...(season7ValidPattern(ally.season7Pattern)?{season7Pattern:ally.season7Pattern}:{}),name:');
    replace(/    el\.appendChild\(row\);\n    const selectAlly=/,
      '    season7Swatch(row.querySelector(".sw"),S.allies,a);\n$&');
    // Replace the unprotected legacy battle toggle in this frame only.
    replace(/  if\(wmTool\)\{const wmMap=[^\n]+/,'  if(wmTool)wmTool.hidden=true;');
    replace(/    <div class="tactical-map-options"><button class="mini-btn" id="tWatermarkToggle"[^\n]+/,'');
    replace(/const wm=document\.getElementById\("tWatermarkToggle"\);.*?(?=const cp=document\.getElementById\("tCopy"\);)/,'');
    // Use the same background layer for battle screens and all three exports.
    replace(/  if\(map\.watermark!==false\)drawCreatorWatermark\((?:ctx|c),[^\n]+/g,'');
    replace(/  season7GateOnField\(ctx,map,parent,x,y,tc\);/,'$&\n  drawCreatorWatermark(ctx,x,y,bw,1,bh);');
    replace(/  season7GateOnField\(c,map,parent,baseX,baseY,cp\);/,'$&\n  drawCreatorWatermark(c,pad,head,w,1,h);');
    replace(/function drawCreatorWatermark\([\s\S]*?\n\}(?=\nfunction label\()/,
      'const season7PatternNames='+JSON.stringify(season7PatternNames)+';\n'+
      [installMark,season7Colors,season7Luminance,season7AutoInk,season7NameStyle,
       season7ValidPattern,season7Grouped,season7TeamStyle,season7PatternSwatch,season7Swatch,season7Texture,season7NameChip,season7LabelSpace,season7CenterName,season7BankName,season7TerritoryNames,season7RouteMark,season7PlanController,season7PlanMarks]
        .map(fn=>fn.toString()).join('\n')+'\nconst creatorMark=installMark(),drawCreatorWatermark=creatorMark.draw,season7Reservations=new WeakMap(),season7PlanInput=season7PlanController();');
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
  if(!Object.keys(S.territory||{}).length)return;
  const styleById=new Map(S.allies.map(team=>[team.id,season7TeamStyle(S.allies,team)]));`);
    replace(/target\.fillStyle=hexA\(ally\.color,TERRITORY_FILL_ALPHA\);target\.fillRect\(x,y,cs,cs\);/,`
    const half=k.split(',')[2];
    if(half){
      const x0=half.endsWith('e')?x+cs:x,y0=half.startsWith('s')?y+cs:y;
      target.save();target.beginPath();target.moveTo(x0,y0);
      target.lineTo(x0===x?x+cs:x,y0);target.lineTo(x0,y0===y?y+cs:y);
      target.closePath();target.clip();
    }
    $&
    const style=styleById.get(ally.id);
    season7Texture(target,x,y,cs,style.pattern);`);
    replace(/target\.strokeRect\(x\+inset,y\+inset,Math\.max\(1,cs-lineWidth\),Math\.max\(1,cs-lineWidth\)\);/,'$&\n    if(half)target.restore();');
    // Paint text after the grid and waterways on both screen and full PNGs.
    replace(/  const siteMarkers=drawSeason7WorldMarkers\((ctx|c),(toScreen|T),cs/g,
      '  season7TerritoryNames($1,$2,cs);\n$&');
    replace(/drawSeason7SiteLabels\(siteMarkers,cs\);/,'$&\n  season7PlanMarks(ctx,toScreen,cs);');
    replace(/drawSeason7Names\(c,siteMarkers,scale\*\.65\);/,'$&\n  season7PlanMarks(c,T,cs);');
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

  window.Season7Display=Object.freeze({adapt,watermarkControl,season7Grouped,season7TeamStyle,season7Swatch,
    season7PatternNames,season7PatternSwatch,season7Luminance,season7AutoInk});
})();
