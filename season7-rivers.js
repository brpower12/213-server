// Only the Season 7 tactical iframe uses these layers. The overview waterway
// network and the common Season 6 editor keep their existing formats.
(()=>{
  'use strict';

  function riverTools(){
    const el=id=>document.getElementById(id);
    const items=map=>Array.isArray(map.season7Rivers)?map.season7Rivers:[];
    const limit=map=>Math.min(map.cols,map.rows);
    const valid=(map,r)=>r&&[r.x1,r.y1,r.x2,r.y2,r.width].every(Number.isInteger)
      &&r.width>=1&&r.width<=limit(map)&&Math.min(r.x1,r.x2,r.y1,r.y2)>=0
      &&Math.max(r.x1,r.x2)<map.cols&&Math.max(r.y1,r.y2)<map.rows;
    const editable=map=>HOST_POLICY.canEdit&&S.mapMode==='tactical'&&S.tacticalTool==='river'&&
      S.tacticalMaps[S.tacticalKey]===map;
    let current=null,selected=null,draft=null,brush=3;

    // Endpoints are zero-based cells, inclusive. On even-depth gates the
    // centerline is a cell edge. Break half-cell ties toward the lower index.
    function geometry(map,r){
      const {x1,y1,x2,y2,width}=r;
      const center=(i,limit)=>clamp(Math.floor(i+(r.onEdge?0:.5)-width/2),0,limit-width)+width/2;
      if(y1===y2)return {
        cx:(x1+x2+1)/2,cy:center(y1,map.rows),
        length:Math.abs(x2-x1)+1,width,angle:0
      };
      if(x1===x2)return {
        cx:center(x1,map.cols),cy:(y1+y2+1)/2,
        length:Math.abs(y2-y1)+1,width,angle:Math.PI/2
      };
      return {cx:(x1+x2+1)/2,cy:(y1+y2+1)/2,width,
        length:Math.hypot(x2-x1,y2-y1)+1,angle:Math.atan2(y2-y1,x2-x1)};
    }

    // The original crossing is fixed to its source. Only its river depth
    // changes, and it never expands the work-area crop to the whole board.
    function crossing(map){
      const gate=season7FieldGate(map);
      if(!gate)return null;
      const width=Number.isInteger(map.season7RiverWidth)?clamp(map.season7RiverWidth,1,limit(map)):1;
      const angle=gate.waterAngle;
      const center=span=>Math.floor((span-width)/2)+width/2;
      const cx=Math.abs(Math.cos(angle))<1e-9?center(map.cols):map.cols/2;
      const cy=Math.abs(Math.sin(angle))<1e-9?center(map.rows):map.rows/2;
      return {cx,cy,angle,width,length:Math.hypot(map.cols,map.rows)+2};
    }

    function bounds(map,add){
      for(const r of items(map)){
        if(!valid(map,r))continue;
        const {cx,cy,length,width,angle}=geometry(map,r);
        const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
        const dx=(c*length+s*width)/2,dy=(s*length+c*width)/2;
        add(Math.max(0,cx-dx+1e-9),Math.max(0,cy-dy+1e-9),
          Math.min(map.cols,cx+dx-1e-9),Math.min(map.rows,cy+dy-1e-9));
      }
    }

    function hit(g,t){
      const x=t.tx+.5-g.cx,y=t.ty+.5-g.cy,c=Math.cos(g.angle),s=Math.sin(g.angle);
      return Math.abs(x*c+y*s)<=g.length/2+1e-9&&Math.abs(y*c-x*s)<=g.width/2+1e-9;
    }

    function find(map,t){
      return items(map).findLast(r=>valid(map,r)&&hit(geometry(map,r),t));
    }

    function drawStrip(ctx,g,cell,active){
      const w=g.length*cell,h=g.width*cell;
      ctx.save();
      ctx.translate(g.cx*cell,g.cy*cell);ctx.rotate(g.angle);
      ctx.beginPath();ctx.rect(-w/2,-h/2,w,h);ctx.clip();
      const shade=ctx.createLinearGradient(0,-h/2,0,h/2);
      for(const [pos,color] of [[0,'#38594d'],[.055,'#578275'],[.1,'#77b9ae'],[.16,'#3d8b93'],
        [.45,'#24667d'],[.66,'#2a7382'],[.86,'#419298'],[.92,'#7abcb2'],[.96,'#4f776b'],[1,'#34594d']]){
        shade.addColorStop(pos,color);
      }
      ctx.fillStyle=shade;ctx.fillRect(-w/2,-h/2,w,h);
      if(h>=7){
        // Deterministic highlights stay anchored to the water in exports.
        ctx.lineWidth=Math.min(1.6,cell*.06);ctx.lineCap='round';
        ctx.strokeStyle='rgba(177,239,232,.45)';ctx.beginPath();
        for(let i=0;i<g.length;i+=2){
          const a=(i-g.length/2+.23)*cell,b=((i*7%19)/19-.5)*h*.6;
          ctx.moveTo(a,b);ctx.lineTo(a+cell*(.26+(i%7)*.08),b);
        }
        ctx.stroke();
      }
      if(active){
        ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.strokeStyle='#ffdb82';
        ctx.strokeRect(-w/2,-h/2,w,h);
      }
      ctx.restore();
    }

    function drawWater(ctx,map,x,y,cell,screen){
      const channel=crossing(map);
      const editing=screen&&current===map&&editable(map);
      if(!channel&&!items(map).length&&!(editing&&draft))return;
      ctx.save();ctx.translate(x,y);
      ctx.beginPath();ctx.rect(0,0,map.cols*cell,map.rows*cell);ctx.clip();
      if(channel)drawStrip(ctx,channel,cell,editing&&selected==='linked');
      for(const r of items(map))if(valid(map,r))drawStrip(ctx,geometry(map,r),cell,editing&&selected===r);
      if(editing&&draft&&draft.moved){
        ctx.globalAlpha=.87;
        drawStrip(ctx,geometry(map,draft.line),cell,true);
      }
      ctx.restore();
    }

    function clear(){
      draft=selected=current=null;
    }
    function refresh(map,changed=false){
      bind(map);
      if(changed){commit();renderInspector();}
      else draw();
    }
    function remove(map,r){
      const index=items(map).indexOf(r);
      if(index<0)return false;
      map.season7Rivers.splice(index,1);
      if(!map.season7Rivers.length)delete map.season7Rivers;
      if(selected===r)selected=null;
      return true;
    }
    function add(map,r){
      if(!valid(map,r))return;
      const same=items(map).find(t=>valid(map,t)&&!!t.onEdge===!!r.onEdge&&(
        t.x1===r.x1&&t.x2===r.x2&&t.y1===r.y1&&t.y2===r.y2||
        t.x1===r.x2&&t.x2===r.x1&&t.y1===r.y2&&t.y2===r.y1));
      if(same){
        selected=same;brush=same.width;refresh(map);return;
      }
      if(!Array.isArray(map.season7Rivers))map.season7Rivers=[];
      map.season7Rivers.push(r);selected=r;refresh(map,true);
    }

    function gateRiver(map){
      const gate=season7ManualGate(map);
      if(!gate){
        const channel=crossing(map);
        if(channel){selected='linked';brush=channel.width;refresh(map);}
        return;
      }
      const x=gate.x+Math.floor(gate.w/2),y=gate.y+Math.floor(gate.h/2);
      const {vertical,depth}=season7ManualOpening(gate);
      const river=vertical?
        {x1:x,y1:0,x2:x,y2:map.rows-1,width:brush}:
        {x1:0,y1:y,x2:map.cols-1,y2:y,width:brush};
      if(depth%2===0)river.onEdge=true;
      add(map,river);
    }

    function bind(map){
      if(map!==current){clear();current=map;}
      const card=el('s7RiverCard'),input=el('s7RiverWidth');
      const linked=crossing(map);
      if(selected==='linked'?!linked:!items(map).includes(selected))selected=null;
      if(selected)brush=selected==='linked'?linked.width:selected.width;
      brush=clamp(brush,1,limit(map));
      input.max=limit(map);input.value=brush;
      const less=el('s7RiverLess'),more=el('s7RiverMore'),del=el('s7RiverRemove'),gate=el('s7RiverGate');
      const permitted=editable(map);
      input.disabled=!permitted;less.disabled=!permitted||brush===1;more.disabled=!permitted||brush===limit(map);
      const manual=season7ManualGate(map);
      gate.disabled=!permitted||(!manual&&!linked);
      gate.title=manual?'관문을 지나는 수로를 전장 끝까지 그리기':linked?'기본 수로 선택':'전장에서 관문을 하나 선택하세요';
      gate.textContent=!manual&&linked?'기본 수로':'관문 수로';
      del.disabled=!permitted||!selected;
      del.textContent=selected==='linked'?'폭 초기화':'수로 삭제';
      const hint=el('s7RiverHint');
      hint.textContent=selected==='linked'?'기본 수로 선택 / 폭을 바꾸세요':
        selected?'수로 '+(items(map).indexOf(selected)+1)+' 선택 / 폭을 바꾸세요':'끌어서 추가 / 수로를 눌러 폭 변경';
      card.dataset.selected=String(!!selected);
      function change(width){
        if(!editable(map))return;
        if(!Number.isInteger(width)||width<1||width>limit(map)){
          input.value=brush;toast('수로 폭은 1~'+limit(map)+'칸입니다.');return;
        }
        if(width===brush)return;
        brush=width;
        if(selected==='linked')map.season7RiverWidth=width;
        else if(selected)selected.width=width;
        refresh(map,!!selected);
      }
      input.onchange=()=>change(input.valueAsNumber);
      input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
      less.onclick=()=>change(brush-1);more.onclick=()=>change(brush+1);
      gate.onclick=()=>{if(editable(map))gateRiver(map);};
      el('s7RiverNew').onclick=()=>{selected=null;refresh(map);};
      del.onclick=()=>{
        if(!editable(map)||!selected)return;
        if(selected==='linked'){delete map.season7RiverWidth;brush=1;}
        else remove(map,selected);
        selected=null;refresh(map,true);
      };
    }

    function start(e,t){
      if(!current||!editable(current)||!t)return;
      draft={id:e.pointerId,moved:false,line:{x1:t.tx,y1:t.ty,x2:t.tx,y2:t.ty,width:brush}};
    }
    function move(e,sx,sy){
      if(!draft||draft.id!==e.pointerId||!current||!editable(current))return;
      const l=tacticalLayout;
      if(!(l.cell>0))return;
      const r=draft.line;
      const x=clamp(Math.floor((sx-l.x)/l.cell),0,current.cols-1);
      const y=clamp(Math.floor((sy-l.y)/l.cell),0,current.rows-1);
      if(x===r.x2&&y===r.y2)return;
      r.x2=x;r.y2=y;draft.moved=x!==r.x1||y!==r.y1;
      season7QueueDraw();
    }
    function end(e){
      if(!draft||draft.id!==e.pointerId)return;
      const map=current;
      if(e.type!=='pointerup'||!map||!editable(map)){cancel();return;}
      const rect=stage.getBoundingClientRect();
      move(e,e.clientX-rect.left,e.clientY-rect.top);
      const {line,moved}=draft;
      draft=null;
      if(moved){add(map,line);return;}
      const t={tx:line.x1,ty:line.y1};
      const channel=crossing(map);
      selected=find(map,t)||(channel&&hit(channel,t)?'linked':null);
      refresh(map);
    }
    function cancel(){if(draft){draft=null;season7QueueDraw();}}
    function erase(map,t){
      const r=find(map,t);
      return r?remove(map,r):false;
    }
    function shift(map,dx,dy){
      for(const r of items(map))if(valid(map,r)){
        r.x1+=dx;r.x2+=dx;r.y1+=dy;r.y2+=dy;
      }
    }
    function fits(map,cols,rows){
      const max=Math.min(cols,rows);
      if(map.season7RiverWidth>max||items(map).some(r=>valid(map,r)&&r.width>max))return false;
      let ok=true;
      bounds(map,(_x,_y,x1,y1)=>{if(x1>cols||y1>rows)ok=false;});
      return ok;
    }
    return {drawWater,bind,start,move,end,cancel,erase,clear,bounds,shift,fits};
  }

  function adapt(replace){
    replace(/function tacticalMap\(key\)\{/,'const s7Rivers=('+riverTools.toString()+')();\n$&');
    replace(/<button class="tool-button tactical-only" data-ttool="border"/,`<button class="tool-button tactical-only" data-ttool="river">
      <svg class="s7-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6q2.5 3 5 0t5 0 5 0 5 0M2 12q2.5 3 5 0t5 0 5 0 5 0M2 18q2.5 3 5 0t5 0 5 0 5 0"/></svg>수로</button>
    $&`);
    replace(/<div class="tactical-config-card" id="s7BorderCard"/,`<div class="tactical-config-card" id="s7RiverCard" data-context-tool="river">
      <div class="s7-cell-stepper">
        <label for="s7RiverWidth">수로 폭</label>
        <button type="button" id="s7RiverLess" aria-label="수로 한 칸 줄이기">−</button>
        <input id="s7RiverWidth" type="number" min="1" step="1" inputmode="numeric" value="3">
        <button type="button" id="s7RiverMore" aria-label="수로 한 칸 늘리기">＋</button><span>칸</span>
      </div>
      <div class="s7-river-actions">
        <button type="button" id="s7RiverNew">새 수로</button>
        <button type="button" id="s7RiverGate">관문 수로</button>
        <button type="button" id="s7RiverRemove">수로 삭제</button>
      </div>
      <small id="s7RiverHint" role="status"></small>
    </div>
    $&`);
    replace(/  border:\{title:"구분선"/,'  river:{title:"수로",hint:"시작 칸부터 끝 칸까지 끌어 그리세요.",card:"s7RiverCard"},\n$&');
    replace(/"s7BorderCard"\]\.forEach/,'"s7BorderCard","s7RiverCard"].forEach');
    replace(/"route","border"\]\.includes/g,'"route","border","river"].includes');
    replace(/"route","mountain","border","text"/g,'"route","mountain","border","river","text"');
    replace(/  syncSeason7Team\(\);/,`$&
  if(S.mapMode==='tactical'&&S.tacticalTool==='river'&&S.tacticalMaps[S.tacticalKey]){
    s7Rivers.bind(S.tacticalMaps[S.tacticalKey]);
  }else s7Rivers.clear();`);
    replace(/    else if\(ptrs.size===1&&S.tacticalTool==="border"\)/,
      '    else if(ptrs.size===1&&S.tacticalTool==="river")s7Rivers.start(e,tacticalAt(sx,sy));\n$&');
    replace(/      const p=\[\.\.\.ptrs\.values\(\)\];battlePinch=/,'      s7Rivers.cancel();\n$&');
    replace(/    else if\(active&&tacticalBorderPainting\)/,
      '    else if(active&&S.tacticalTool==="river")s7Rivers.move(e,sx,sy);\n$&');
    replace(/function endp\(e\)\{/,'$&\n  s7Rivers.end(e);');
    replace(/      else if\(edge&&map.borders\[edge.key\]\)delete map.borders\[edge.key\];/,
      '$&\n      else if(s7Rivers.erase(map,t))tacticalEraseMountainLock=true;');
    // Rivers stay below the cell grid, bridges, annotations and buildings.
    // Preview graphics are never included in the PNG.
    replace(/  drawTacticalMountainLayer\(ctx,map,x,y,tc\);/,'$&\n  s7Rivers.drawWater(ctx,map,x,y,tc,true);');
    replace(/  drawTacticalMountainLayer\(c,map,baseX,baseY,cp\);/,'$&\n  s7Rivers.drawWater(c,map,baseX,baseY,cp,false);');
    replace(/  for\(const st of map.structures\|\|\[\]\)add\(\+st.x/g,'  s7Rivers.bounds(map,add);\n$&');
    replace(/  map.tiles=shiftTacticalKeyedObject/,'  s7Rivers.shift(map,dx,dy);\n$&');
    replace(/  map.cols=cols;map.rows=rows;/,`  if(!s7Rivers.fits(map,cols,rows)){
    toast("수로가 전장을 벗어나 기존 크기를 유지했습니다.");return false;
  }
$&`);
  }
  window.Season7Rivers={adapt};
})();
