/* Route tools for the Season 7 overview, backed by the strategy editor's arrows. */
(() => {
  'use strict';

  function adapt(replace,origin,nonce) {
    replace(/function applySeason7Tile\(e\)\{/, `let season7ArrowInput=null,season7ArrowTarget=null,season7ArrowRequest=0;
function season7ArrowAt(sx,sy,erasing=false){
  // At fit scale, the touch areas of parallel routes often overlap.
  // Prefer the closest line, then the most recent one for exact ties.
  let closest=null,best=Infinity;
  const radius=coarsePointer()?9:6;
  for(let i=S.arrows.length-1;i>=0;i--){
    const arrow=S.arrows[i],a=toScreen(arrow.x1,arrow.y1),b=toScreen(arrow.x2,arrow.y2);
    const width=4.6*S.view.scale*worldArrowWidth(arrow.width);
    const tolerance=erasing?Math.max(14,width+8):Math.max(radius,width/2+3);
    const distance=seg(sx,sy,...a,...b);
    if(distance<=tolerance&&distance<best){closest=arrow;best=distance;}
  }
  return closest;
}
function season7PickArrow(arrow,e){
  if(!arrow||!season7CanMark())return;
  // A synthetic click after touchend could activate the new menu underneath
  // the finger. Consume only the tap that opens the arrow picker.
  if(e.pointerType==='touch')stage.addEventListener('touchend',event=>event.preventDefault(),{once:true,passive:false});
  season7ArrowTarget=arrow;
  parent.postMessage({type:'season7-editor:arrow-team',channel:${JSON.stringify(nonce)},
    request:++season7ArrowRequest,ally:arrow.ally||null},${JSON.stringify(origin)});
}
function endSeason7Arrow(e){
  if(season7ArrowInput.pointer!==e.pointerId)return;
  const start=season7ArrowInput,arrow=draftArrow;
  season7ArrowInput=null;draftArrow=null;
  const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>=8;
  if(e.type==='pointerup'&&!moved){
    const rect=stage.getBoundingClientRect();
    season7PickArrow(season7ArrowAt(start.x-rect.left,start.y-rect.top),e);
  }
  if(arrow&&e.type==='pointerup'&&season7CanMark()&&season7Brush.mode==='arrow'&&moved){
    const rect=stage.getBoundingClientRect();
    [arrow.x2,arrow.y2]=toWorld(e.clientX-rect.left,e.clientY-rect.top).map(value=>clamp(value,0,worldW()));
    if(Math.hypot(arrow.x2-arrow.x1,arrow.y2-arrow.y1)>10){
      if(S.arrows.length>=300){toast('화살표는 최대 300개까지 표시할 수 있습니다.');draw();return;}
      S.arrows.push(arrow);commit();return;
    }
  }
  draw();
}
function applySeason7Tile(e){`);
    replace(/function setSeason7Brush\(mode,ally,placement=null\)\{/, `$&
  season7ArrowTarget=null;
  if(season7ArrowInput){season7ArrowInput=null;draftArrow=null;draw();}`);
    // Edit the exact object that was tapped, never a different arrow at a
    // recycled index after undo, deletion or switching to another project.
    replace(/if\(data\.action==='brush'\)\{/, `if(data.action==='arrow-team'){
    if(data.request!==season7ArrowRequest||!ally||!S.arrows.includes(season7ArrowTarget))return;
    const arrow=season7ArrowTarget;
    season7ArrowTarget=null;
    if(arrow.ally===ally.id&&arrow.color===ally.color)return;
    arrow.ally=ally.id;arrow.color=ally.color;commit();
    toast(ally.name+' 화살표로 변경했습니다.');
    return;
  }
  $&`);
    replace(/  const worldLabel=worldLabelAtScreen\(sx,sy\);/, `  if(season7CanMark()&&!season7Brush.mode&&e.button===0&&ptrs.size===1){
    const arrow=season7ArrowAt(sx,sy);
    if(arrow&&!siteAtScreen(sx,sy,true)&&!worldLabelAtScreen(sx,sy)){
      season7PaintTap={pointer:e.pointerId,arrow,x:e.clientX,y:e.clientY};
      panStart={sx,sy,ox:S.view.ox,oy:S.view.oy,candidate:true};
      return;
    }
  }
$&`);
    replace(/  if\(!season7PlacingOnWater\(\)&&tile\?\.key!==tap\.key\)return;/,
      '  if(tap.arrow){season7PickArrow(tap.arrow,e);return;}\n$&');
    replace(/const mode=data\.mode==='erase'\|\|\(data\.mode==='paint'&&ally\)\?data\.mode:'';/,
      `const mode=['erase','erase-arrow','erase-facility'].includes(data.mode)||(['paint','arrow'].includes(data.mode)&&ally)?data.mode:'';
    if(mode==='arrow'){
      season7NextRouteTeam=ally.id;
      toast('출발점에서 목표 방향으로 끌어 주세요.');
    }
    if(mode==='erase-arrow')toast('지울 화살표의 선을 누르세요.');
    if(mode==='erase-facility')toast('지울 시설 표식을 누르세요.');
    if(mode==='paint')toast(ally.name+' 점령 / 땅이나 크리스털을 누르세요.');
    if(mode==='erase')toast('점령 표시를 지울 땅이나 크리스털을 누르세요.');`);
    replace(/if\(ptrs\.size===2\)\{season7PaintTap=null;/, '$&season7ArrowInput=null;');
    replace(/(if\(season7CanMark\(\)&&season7Brush\.mode&&e\.button===0&&ptrs\.size===1\)\{\n    const tile=cellAt\(sx,sy\);)/,
      `$1
    if(season7Brush.mode==='arrow'&&tile){
      const ally=S.allies.find(team=>team.id===season7Brush.ally);
      if(!ally)return;
      const [x,y]=toWorld(sx,sy);
      season7ArrowInput={pointer:e.pointerId,x:e.clientX,y:e.clientY};
      draftArrow={x1:x,y1:y,x2:x,y2:y,ally:ally.id,color:ally.color,width:worldArrowWidth(S.curArrowWidth)};
      return;
    }`);
    replace(/function eraseArrow\(sx,sy\)\{[^\n]+\}/,`function eraseArrow(sx,sy){
  const arrow=season7ArrowAt(sx,sy,true);
  if(!arrow)return false;
  S.arrows.splice(S.arrows.indexOf(arrow),1);
  commit();return true;
}`);
    replace(/  if\(season7Brush\.mode==='erase'\)\{/,
      "  if(season7Brush.mode==='erase-arrow'){eraseArrow(sx,sy);return;}\n  if(season7Brush.mode==='erase'){");
    replace(/if\(draftArrow\)\{const\[wx,wy\]=toWorld\(sx,sy\);draftArrow\.x2=wx;draftArrow\.y2=wy;draw\(\);\}/, `if(draftArrow){
    if(season7ArrowInput&&season7ArrowInput.pointer!==e.pointerId)return;
    const [wx,wy]=toWorld(sx,sy);
    draftArrow.x2=season7ArrowInput?clamp(wx,0,worldW()):wx;
    draftArrow.y2=season7ArrowInput?clamp(wy,0,worldW()):wy;
    draw();
  }`);
    replace(/if\(draftArrow\)\{const len=Math\.hypot\(draftArrow\.x2-draftArrow\.x1,draftArrow\.y2-draftArrow\.y1\);/,
      'if(season7ArrowInput)endSeason7Arrow(e);\n  else if(draftArrow){const len=Math.hypot(draftArrow.x2-draftArrow.x1,draftArrow.y2-draftArrow.y1);');
    replace(/(S\.arrows=Array\.isArray\(S\.arrows\)[^\n]*width:Math\.max\(1,Math\.min\(3,\+a\.width\|\|1\.5\)\))\}\)\):\[\];/,
      '$1,...(allyIdMap.has(String(a.ally||""))?{ally:allyIdMap.get(String(a.ally))}:{})})):[];');
    replace(/function drawWorldArrow\(target,a,T,scale,draft=false\)\{/, `$&
  const arrowColor=S.allies.find(team=>team.id===a.ally)?.color||a.color;`);
    replace(/\.test\(String\(a\.color\|\|""\)\)\?a\.color:ARROW_COLORS\[0\]/,
      '.test(String(arrowColor||""))?arrowColor:ARROW_COLORS[0]');
  }

  window.Season7OverviewArrows=Object.freeze({adapt});
})();
