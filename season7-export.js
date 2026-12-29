/* Season 7 only. Reuse the map drawing paths for downloads, independently of the viewport. */
(()=>{
  'use strict';

  // These functions run in the map iframe, next to its existing canvas renderer.
  function season7SaveCanvas(render, label, source){
    if(season7Encoding)return;
    const mobile=coarsePointer()||Math.min(screen.width,screen.height)<760;
    // Leave headroom under the 16 MP canvas limit on mobile WebKit.
    const budgets=mobile?[3960,3000,2048]:[5376,3960,2560];
    const date=season7ExportDate;
    const initial=stateSnapshot();
    season7Encoding=true;
    const attempt=()=>{
      const canvas=document.createElement('canvas');
      const release=()=>{canvas.width=canvas.height=0;};
      const retry=()=>{
        release();
        if(budgets.length){
          setTimeout(()=>{
            // Never restore an obsolete snapshot over edits made while encoding.
            if(initial!==stateSnapshot()){
              season7Encoding=false;
              toast('지도가 변경되었습니다. PNG 저장을 다시 눌러 주세요.');
            }else attempt();
          },30);
          return;
        }
        season7Encoding=false;
        toast('이미지를 만들 수 없습니다. 다른 탭을 닫고 다시 시도해 주세요.');
      };
      try{
        const plan=render(budgets.shift());
        if(!plan){season7Encoding=false;return;}
        const {width,height,draw}=plan;
        canvas.width=width;canvas.height=height;
        const target=canvas.getContext('2d',{alpha:false});
        if(!target){retry();return;}
        target.imageSmoothingEnabled=true;
        target.imageSmoothingQuality='high';
        draw(target);
        if(target.isContextLost?.()){retry();return;}
        canvas.toBlob(blob=>{
          if(!blob?.size||blob.type!=='image/png'){retry();return;}
          release();
          season7Encoding=false;
          const link=document.createElement('a'),url=URL.createObjectURL(blob);
          link.href=url;
          const title=String(source||'시즌7').trim().replace(/[^\w가-힣-]+/g,'_').slice(0,48);
          link.download='213s7_'+date+title+'_'+label+'_HQ_'+width+'x'+height+'.png';
          document.body.append(link);link.click();link.remove();
          setTimeout(()=>URL.revokeObjectURL(url),60000);
          toast('고화질 PNG / '+width+' × '+height+' px');
        },'image/png');
      }catch(error){console.error('Season 7 PNG',error);retry();}
    };
    toast('고화질 PNG를 만들고 있습니다.');
    attempt();
  }

  function season7GateOnField(target,map,parent,x,y,cell){
    const gate=season7FieldGate(map,parent);
    if(!gate)return;
    const {waterAngle,angle}=gate;
    const length=cell*Math.hypot(map.cols,map.rows);
    target.save();
    target.beginPath();target.rect(x,y,map.cols*cell,map.rows*cell);target.clip();
    target.save();target.translate(x+map.cols*cell/2,y+map.rows*cell/2);target.rotate(waterAngle);
    for(const [width,color] of [[1.2,'#455e4e'],[.88,'#34747c'],[.38,'#80b8b2']]){
      target.fillStyle=color;target.fillRect(-length/2,-cell*width/2,length,cell*width);
    }
    target.restore();
    const cx=x+gate.cx*cell,cy=y+gate.cy*cell,w=gate.width*cell,h=gate.depth*cell;
    target.save();target.translate(cx,cy);target.rotate(angle);
    target.beginPath();target.rect(-w/2,-h/2,w,h);target.clip();
    // One paving block per entrance cell on each bank, including at fit zoom.
    target.fillStyle='#263838';target.fillRect(-w/2,-h/2,w,h);
    const gap=Math.min(cell*.14,Math.max(.8,cell*.052));
    for(let i=0;i<gate.width;i++){
      const left=-w/2+i*cell+gap/2;
      target.fillStyle=i%2?'#778381':'#98a098';
      target.fillRect(left,-h/2+gap,cell-gap,h-2*gap);
      target.fillStyle='#f6d178';
      for(const y of [-h/2,h/2-gap])target.fillRect(left,y,cell-gap,gap);
    }
    const span=Math.min(w,cell*7),depth=Math.min(h*.79,cell*2.4);
    target.scale(span/38,depth/20);
    drawSeason7Symbol(target,'gate',parent.sub,'',gateVariant(parent.sub).edge);
    target.restore();
    target.textAlign='center';target.textBaseline='middle';
    drawSeason7GateInscription(target,{cell:parent,cx,cy,angle,span:span*26/38,depth:depth*.78},Math.max(.8,cell/16));
    target.restore();
  }

  // A phone in landscape can leave less than 180px for the field. Keep
  // identical grid geometry for hit testing, drawing and the fit button.
  function season7FieldBaseCell(cols,rows){
    const pad=Math.max(24,Math.min(48,W*.045));
    const usable=size=>Math.max(1,Math.min(size-8,Math.max(180,size-pad*2)));
    return Math.min(usable(W)/cols,usable(H)/rows);
  }

  function season7FitWork(map){
    const box=tacticalExportContentBounds(map,battleParent(map));
    const base=season7FieldBaseCell(map.cols,map.rows);
    const cell=Math.min((W-20)/(box.x1-box.x0),Math.max(1,H-78)/(box.y1-box.y0));
    map.zoom=clamp(cell/base,1,12);
    map.panX=(map.cols-box.x1-box.x0)*base*map.zoom/2;
    map.panY=(map.rows-box.y1-box.y0)*base*map.zoom/2-(map.zoom>1?14:0);
    save();draw();
  }

  // Use the same measured text for automatic framing and PNG rendering.
  // At the edge, move the annotation inside the board without editing the note.
  function season7NoteLayout(map,n){
    const cell=32,fs=tacticalNoteFontSize(n,cell),lineHeight=fs*1.18;
    const inset=fs*.13,width=map.cols*cell-2*inset,height=map.rows*cell-2*inset;
    ctx.save();
    ctx.font='800 '+fs+'px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic","Segoe UI",Arial,sans-serif';
    const lines=[];
    let text='';
    for(const char of String(n.text||'메모')){
      if(text&&ctx.measureText(text+char).width>width){lines.push(text);text='';}
      text+=char;
    }
    lines.push(text);
    const w=Math.max(...lines.map(s=>ctx.measureText(s).width)),h=lines.length*lineHeight;
    ctx.restore();
    const scale=Math.min(1,height/h,width/w);
    const x=clamp(n.x*cell,inset,Math.max(inset,width+inset-w*scale));
    const y=clamp(n.y*cell,inset,Math.max(inset,height+inset-h*scale));
    return {x,y,w:w*scale,h:h*scale,lines,scale,lineHeight};
  }

  function adapt(replace,origin){
    replace(/function closePngExportDialog\(\)\{/,[
      'let season7Encoding=false,season7ExportDate="";',season7SaveCanvas,season7GateOnField,season7FieldBaseCell,season7FitWork,season7NoteLayout,
      'function closePngExportDialog(){'
    ].join('\n'));
    replace(/if\(event\.data\.type==="nxt-tactical-map:configure"\)\{/,`
    if(event.data.type==='nxt-tactical-map:export-png'&&event.origin===${JSON.stringify(origin)}&&event.source===parent&&HOST_POLICY.configured){
      season7ExportDate=/^\\d{4}-\\d{2}-\\d{2}$/.test(event.data.date)?event.data.date+'_':'';
      document.getElementById('btnPng').click();return;
    }
    $&`);
    replace(/<div class="png-export-head">[\s\S]*?(?=<button type="button" class="png-export-cancel")/,`<div class="png-export-head"><div>
      <b id="pngExportTitle">전략맵 PNG 저장</b>
      <small>확대 위치와 관계없이 선택한 범위를 고화질로 저장합니다.</small>
    </div></div>
    <div class="png-export-options">
      <button type="button" class="png-export-option recommended" id="btnPngWork"><b>작전 구간 맞춤 <em>추천</em></b><span>시설, 경로, 메모와 지형이 모두 보이게 저장</span></button>
      <button type="button" class="png-export-option" id="btnPngFull"><b>전장 전체</b><span id="s7FullGrid"></span></button>
      <button type="button" class="png-export-option selection" id="btnPngSelect"><b>직접 범위 지정</b><span>지도를 드래그해 선택한 구간만 저장</span></button>
    </div>`);
    replace(/if\(S\.mapMode==="tactical"\)\{openPngExportDialog\(\);return;\}/,`if(season7Encoding)return;
  if(S.mapMode==="tactical"){
    if(tacticalPngSelect.active)cancelPngSelection(true);
    const map=S.tacticalMaps[S.tacticalKey];if(!map)return;
    document.getElementById('s7FullGrid').textContent=map.cols+' × '+map.rows+'칸 전체 저장';
    openPngExportDialog();return;
  }`);
    replace(/  const pad=Math.max\(24,Math.min\(48,W\*\.045\)\),top=52,availW=[^\n]+\n  const baseCell=Math.min\(availW\/cols,availH\/rows\)/,
      '  const top=0,baseCell=season7FieldBaseCell(cols,rows)');
    replace(/function fit\(force=false\)\{[^\n]*?if\(S\.mapMode==="tactical"\)\{/,`$&
    if(force&&S.tacticalKey)return season7FitWork(tacticalMap(S.tacticalKey));`);
    replace(/  if\(parent\?\.poi==="gate"\)\{\n    const horizontal=[^\n]+midX=cols\/2[\s\S]*?\n  \}/,
      '  season7GateOnField(ctx,map,parent,x,y,tc);');
    replace(/  if\(parent\?\.poi==="gate"\)\{const horizontal=.*?drawFacilityMarker\(c,"gate"[^\n]+/,
      '  season7GateOnField(c,map,parent,baseX,baseY,cp);');
    // The automatic waterway is scenery. Only include its crossing, not the entire map width.
    replace(/  for\(const n of map\.notes\|\|\[\]\)\{const fs=Math\.max\(8,[^\n]+\n  if\(parent\?\.poi==="gate"\)\{const horizontal=[^\n]+/,
      `  for(const n of map.notes||[]){
    const {x,y,w,h}=season7NoteLayout(map,n);
    add(x/32,y/32,(x+w)/32,(y+h)/32);
  }
  const gate=season7FieldGate(map,parent);
  if(gate)add(gate.left,gate.top,gate.right,gate.bottom);`);
    replace(/map=ensureMainSite\(S\.tacticalKey\),parent=battleParent\(map\),full=/,
      'map=S.tacticalMaps[S.tacticalKey],parent=battleParent(map),full=');
    // Render at a stable logical cell size so text, arrowheads and markers all scale
    // together. The physical canvas is bounded even for a 200 by 200 battle.
    replace(/  \/\* V3\.48: 작업영역은[\s\S]*?(?=  const bg=c\.createLinearGradient\(pad,head,)/,`  const cp=32,pad=10,head=pad,w=exportCols*cp,h=exportRows*cp,baseX=pad-rect.x0*cp,baseY=head-rect.y0*cp;
  const token=S.tacticalKey;
  season7SaveCanvas(limit=>{
    if(S.mapMode!=='tactical'||S.tacticalKey!==token||S.tacticalMaps[token]!==map)return null;
    const ratio=limit/(maxDim*cp+2*pad);
    return {width:Math.round((w+pad*2)*ratio),height:Math.round((h+head*2)*ratio),draw(c){
  c.scale(ratio,ratio);c.fillStyle='#263829';c.fillRect(0,0,w+pad*2+1,h+head*2+1);
`);
    replace(/  oc\.toBlob\(async b=>[^\n]+/,`    }};
  },full?'전장전체':selected?'선택구간':'작전구간',map.name);`);
    replace(/c\.lineWidth=Math\.max\(\.8,cp\*\.10\)/,'c.lineWidth=1.15');
    replace(/  for\(const n of map\.notes\|\|\[\]\)drawTacticalNote\(c,n,baseX[^\n]+/,`  for(const note of map.notes||[]){
    const {x,y,scale,lines,lineHeight}=season7NoteLayout(map,note);
    c.save();c.translate(baseX+x,baseY+y);c.scale(scale,scale);
    lines.forEach((text,i)=>drawTacticalNote(c,{...note,text},0,i*lineHeight,cp,false));
    c.restore();
  }`);
    replace(/const fs=Math\.max\(12,\(isExport\?27:18\)\*scale\);/,
      'const fs=isExport?Math.min(27*scale,bw*.028,bh*.046):Math.max(12,18*scale);');
    replace(/target\.strokeText\(label,sx\+sw\/2,sy\+sh\/2\);target\.fillStyle="#f6f9fb";target\.fillText\(label,sx\+sw\/2,sy\+sh\/2\);/,
      'target.strokeText(label,sx+sw/2,sy+sh/2,sw*.92);target.fillStyle="#f6f9fb";target.fillText(label,sx+sw/2,sy+sh/2,sw*.92);');
    replace(/  const mobileLike=[^\n]+\n  const pad=56,scale=[\s\S]*?(?=  const g=c\.createLinearGradient\(bx,by,bx,by\+bw\);)/,
      `  const scale=6,cs=CELL*scale,bw=worldW()*scale;
  const atOrigin=(x,y)=>[x*scale,y*scale];
  const markers=season7WorldMarkers(atOrigin,cs,scale*.65);
  let edge=0;
  for(const marker of markers){
    for(const box of [season7MarkerBox(marker),marker.nameplate,marker.gateTag]){
      if(box)edge=Math.max(edge,-box.x,-box.y,box.x+box.w-bw,box.y+box.h-bw);
    }
  }
  const pad=Math.ceil(edge+scale*3),size=bw+2*pad;
  const T=(x,y)=>[pad+x*scale,pad+y*scale],bx=pad,by=pad;
  season7SaveCanvas(limit=>({width:limit,height:limit,draw(c){
  c.scale(limit/size,limit/size);
  c.fillStyle='#263829';c.fillRect(0,0,size,size);
`);
    replace(/drawWorldLabels\(c,T,scale,null\);/,`for(const label of S.worldLabels||[]){
    const box=worldLabelMetrics(c,label,T,scale);
    const fit=Math.min(1,(bw-10)/box.w),mx=box.w*fit/2+4,my=box.h*fit/2+4;
    const center=[clamp(box.cx,bx+mx,bx+bw-mx),clamp(box.cy,by+my,by+bw-my)];
    drawWorldLabel(c,label,()=>center,scale*fit,false);
  }`);
    replace(/  c\.textAlign="left";c\.fillStyle="rgba\(71,83,94,\.75\)";[^\n]+\n  c\.fillText\("시즌 7 [^\n]+/,'');
    replace(/  oc\.toBlob\(b=>\{\n    if\(!b\)[\s\S]*?\n  \},"image\/png"\);/,
      `  }}),'전체지도',S.scenario);`);
  }
  window.Season7Export={adapt};
})();
