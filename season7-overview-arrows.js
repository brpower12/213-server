/* Route tools for the Season 7 overview, backed by the strategy editor's arrows. */
(() => {
  'use strict';

  function adapt(replace) {
    replace(/function applySeason7Tile\(e\)\{/, `let season7ArrowInput=null;
function endSeason7Arrow(e){
  if(season7ArrowInput.pointer!==e.pointerId)return;
  const start=season7ArrowInput,arrow=draftArrow;
  season7ArrowInput=null;draftArrow=null;
  if(arrow&&e.type==='pointerup'&&season7CanMark()&&season7Brush.mode==='arrow'&&
      Math.hypot(e.clientX-start.x,e.clientY-start.y)>=8){
    const rect=stage.getBoundingClientRect();
    [arrow.x2,arrow.y2]=toWorld(e.clientX-rect.left,e.clientY-rect.top).map(value=>clamp(value,0,worldW()));
    if(Math.hypot(arrow.x2-arrow.x1,arrow.y2-arrow.y1)>10){
      S.arrows.push(arrow);commit();return;
    }
  }
  draw();
}
function applySeason7Tile(e){`);
    replace(/function setSeason7Brush\(mode,ally,placement=null\)\{/, `$&
  if(season7ArrowInput){season7ArrowInput=null;draftArrow=null;draw();}`);
    replace(/const mode=data\.mode==='erase'\|\|\(data\.mode==='paint'&&ally\)\?data\.mode:'';/,
      `const mode=['erase','erase-arrow','erase-facility'].includes(data.mode)||(['paint','arrow'].includes(data.mode)&&ally)?data.mode:'';
    if(mode==='arrow')toast('출발점에서 목표 방향으로 끌어 주세요.');
    if(mode==='erase-arrow')toast('지울 화살표의 선을 누르세요.');
    if(mode==='erase-facility')toast('지울 시설 표식을 누르세요.');
    if(mode==='erase')toast('색을 지울 칸을 누르세요.');`);
    replace(/if\(ptrs\.size===2\)\{season7PaintTap=null;/, '$&season7ArrowInput=null;');
    replace(/(if\(season7CanMark\(\)&&season7Brush\.mode&&e\.button===0&&ptrs\.size===1\)\{\n    const tile=cellAt\(sx,sy\);)/,
      `$1
    if(season7Brush.mode==='arrow'&&tile){
      if(S.arrows.length>=300){toast('화살표는 최대 300개까지 표시할 수 있습니다.');return;}
      const ally=S.allies.find(team=>team.id===season7Brush.ally);
      if(!ally)return;
      const [x,y]=toWorld(sx,sy);
      season7ArrowInput={pointer:e.pointerId,x:e.clientX,y:e.clientY};
      draftArrow={x1:x,y1:y,x2:x,y2:y,ally:ally.id,color:ally.color,width:worldArrowWidth(S.curArrowWidth)};
      return;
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
