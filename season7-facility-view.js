/* Season 7 world-map symbols and their display size. */
(() => {
  'use strict';

  function drawSeason7Symbol(ctx, kind, variant = '') {
    // Most symbols use a 20-unit square. The gate is wider along the river.
    const rect = (color, x, y, width, height) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    };
    const poly = (color, points) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath();
      ctx.fill();
    };
    const oval = (color, x, y, horizontal, vertical) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(x, y, horizontal, vertical, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    const stone = '#d1d1b1';
    const moss = '#9ba764';
    const dark = '#48584d';
    switch (kind) {
      case 'pass':
        rect('#77bab9', -12, -4, 8.5, 8);
        rect('#77bab9', 3.5, -4, 8.5, 8);
        rect('#335d5b', -12, 2, 8.5, 2);
        rect('#335d5b', 3.5, 2, 8.5, 2);
        rect('#cab98b', -2.5, -8, 5, 16);
        return;
      case 'gate': {
        const forbidden = variant === '금지구역 관문';
        poly('#4eb0ad', [[-15,-3],[-9,-4],[-5,-3],[4,-4],[10,-3],[15,-4],[15,3],[9,4],[4,3],[-5,4],[-10,3],[-15,4]]);
        rect('#a3ded4', -15, -.6, 30, 1.2);
        poly('#6b7472', [[-3.5,-8],[3.5,-8],[3,8],[-3,8]]);
        rect('#a7aeaa', -2, -8, 4, 16);
        poly(dark, [[-8,5],[-7,-4],[-3.5,-5],[-3,5]]);
        poly(dark, [[3,5],[3.5,-5],[7,-4],[8,5]]);
        rect(stone, -7.2, -3.5, 3.7, 7.5);
        rect(stone, 3.5, -3.5, 3.7, 7.5);
        rect('#eee1bd', -7.8, -5, 5, 2);
        rect('#eee1bd', 2.8, -5, 5, 2);
        rect('#283238', -3.5, -1, 7, 4);
        rect(forbidden ? '#b57aca' : '#a18051', -3.5, -1, 7, 1.5);
        if (forbidden) poly('#edc8fb', [[-1.8,-1],[0,-1],[2,3],[.2,3]]);
        return;
      }
      case 'home':
        poly(stone, [[-10,-2],[-8,-5],[8,-5],[10,-2],[10,5],[7,9],[-7,9],[-10,5]]);
        poly('#79866d', [[-8,-1],[-6,-3],[6,-3],[8,-1],[8,4],[6,7],[-6,7],[-8,4]]);
        rect(dark, -5, -1, 10, 7);
        rect('#b7b79a', -4, -6, 8, 10);
        poly('#ee884a', [[-6,-5],[-4,-8],[4,-8],[6,-5],[3,-3],[-3,-3]]);
        poly('#ffd174', [[-4,-8],[1,-10],[5,-9],[3,-6],[-1,-5]]);
        rect('#36483f', -1.5, 0, 3, 4);
        return;
      case 'outpost_faction':
      case 'outpost':
        poly(dark, [[-7,9],[-5,-3],[5,-3],[7,9]]);
        poly(stone, [[-5,7],[-3,-2],[3,-2],[5,7]]);
        poly(moss, [[-6,8],[-5,4],[-2,5],[1,3],[4,4],[6,8]]);
        rect('#5e7168', -1.5, -6, 3, 8);
        poly('#8bd1bc', [[-6,-8],[6,-10],[5,-6],[2,-4],[-3,-4]]);
        rect('#e2ebbe', -2, 0, 4, 2);
        return;
      case 'market':
        rect('#a2794b', -8, -1, 16, 9);
        rect('#514335', -5, 1, 10, 5);
        poly('#3977ad', [[-9,0],[-8,-4],[-5,-7],[-1,-9],[3,-8],[7,-5],[9,0]]);
        poly('#80bfd8', [[-6,-3],[-4,-6],[-1,-8],[2,-7],[3,-5],[-1,-3]]);
        rect('#ceae6a', -9, 0, 18, 2);
        rect('#f9d479', 0, 2, 8, 4);
        rect('#a4773b', 2, 3, 4, 1.5);
        return;
      case 'supreme':
        oval('#6c624e', 0, 7, 8.5, 2.8);
        oval('#c4a77c', 0, 5.5, 8, 2.7);
        rect('#977e57', -5, 3, 10, 2.5);
        oval('#ebcf8d', 0, 3, 5.3, 2);
        poly('#eeb23f', [[0,-10],[2,-5],[4,-2],[3,1],[0,3],[-3,1],[-4,-2],[-2,-5]]);
        poly('#fff3a3', [[0,-9],[1,-3],[2,-1],[0,1],[-1,0],[-2,-2]]);
        return;
      case 'season7_crystal':
        oval('#969f8c', 0, 6.5, 9.5, 3);
        oval('#514c41', 0, 5.7, 6.5, 2);
        poly('#e76a22', [[-8,3],[-8,-2],[-4,-8],[2,-9],[7,-5],[9,0],[7,5],[-2,7]]);
        poly('#ff9a45', [[-8,-2],[-4,-8],[2,-9],[3,-3],[-2,1]]);
        poly('#ffc677', [[-4,-8],[2,-9],[3,-3],[-1,-4]]);
        poly('#9a3b17', [[3,-3],[7,-5],[9,0],[7,5],[2,6],[5,0]]);
        return;
      case 'fort':
        poly('#9aa295', [[-9,5],[-6,1],[6,1],[9,6],[5,9],[-7,9]]);
        poly('#62776c', [[-7,3],[-5,-4],[0,-6],[6,-3],[7,3],[3,6],[-4,6]]);
        poly('#d1d9b4', [[-2,-2],[7,-8],[10,-4],[0,2]]);
        poly('#455b55', [[3,-4],[8,-8],[10,-4],[6,-2]]);
        rect('#e9b46d', -5, 3, 4, 2);
        return;
      default:
        poly(moss, [[-9,7],[-7,-4],[-4,-7],[4,-7],[7,-4],[9,7]]);
        rect(stone, -5, -3, 10, 3);
        rect(dark, -3, 2, 6, 4);
    }
  }

  function icon(kind, variant = '') {
    const canvas = document.createElement('canvas');
    canvas.className = 'season7-facility-icon';
    canvas.width = canvas.height = 28;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.translate(14, 14);
      ctx.scale(.84, .84);
      drawSeason7Symbol(ctx, kind, variant);
    }
    return canvas;
  }

  function adapt(replace) {
    replace(/<\/head>/, `<style>
      .season7-local .marker-mode-toggle{display:none!important}
      .season7-local .zoomctl #season7FacilitySize{display:grid;place-content:center;gap:2px;width:44px;padding:0;font-size:11px;line-height:1.1}
      .season7-local .zoomctl #season7FacilitySize small{font-size:10px;color:#ced9c5}
      .season7-local .zoomctl #season7FacilitySize[aria-pressed="true"]{border-color:#d8bb82!important;color:#ffe3a8!important}
      .season7-local[data-mapmode="tactical"] #season7FacilitySize{display:none!important}
      @media(max-width:370px){
        .season7-local.season7-overview[data-mapmode="world"] #tools #btnSeason7LinkedBattle:not([hidden]){font-size:11px;padding-inline:5px}
      }
    </style></head>`);
    replace(/(<button type="button" id="zfit"[^>]*>맞춤<\/button>)/,
      '$1\n          <button type="button" id="season7FacilitySize" aria-label="시설 표식 크게 보기" aria-pressed="false" title="시설 표식 크기"><span>표식</span><small>기본</small></button>');
    replace(/const zoomControls=document\.querySelector\("\.zoomctl"\);/, `$&
const facilitySizeButton=document.getElementById('season7FacilitySize');
let season7LargeFacilities=false;
facilitySizeButton.onclick=()=>{
  season7LargeFacilities=!season7LargeFacilities;
  facilitySizeButton.setAttribute('aria-pressed',String(season7LargeFacilities));
  facilitySizeButton.querySelector('small').textContent=season7LargeFacilities?'크게':'기본';
  draw();
};`);
    replace(/function drawNode\(c,x,y,w,h=w,rotation=0\)\{[\s\S]*?\n\}(?=\nfunction markerLevelText)/, `${drawSeason7Symbol.toString()}
function season7FacilitySize(cell,w,h){
  const base=Math.min(w,h);
  if(cell.poi==='gate')return Math.min(base*2,Math.max(9,base*(season7LargeFacilities ? 1.9 : 1.46)));
  const wide=cell.poi==='home'||cell.poi==='supreme';
  const ratio=wide?(season7LargeFacilities ? .89 : .69):(season7LargeFacilities ? .99 : .80);
  return Math.min(base,Math.max(8,base*ratio));
}
const season7GateAlong=1.4,season7GateAcross=.74;
function season7MarkerStroke(size){return Math.max(.5,Math.min(3,size*.075));}
function season7WorldMarkers(transform,cellSize){
  const markers=[];
  for(const [key,cell] of Object.entries(S.cells)){
    if(!cell.poi)continue;
    const [gx,gy]=key.split(',').map(Number),rect=nodeRect(cell,gx,gy,cellSize,transform);
    const gate=cell.poi==='gate',vertical=gate&&Math.abs(Math.sin(rect.rotation))>.5;
    const along=gate?season7GateAlong:1,across=gate?season7GateAcross:1;
    markers.push({key,cell,rect,cx:rect.x+rect.w/2,cy:rect.y+rect.h/2,size:season7FacilitySize(cell,rect.w,rect.h),
      widthRatio:vertical?across:along,heightRatio:vertical?along:across});
  }
  // Reduce visible markers that would intersect while keeping their map anchors fixed.
  const centerOrder=markers.slice().sort((a,b)=>a.cx-b.cx);
  const widest=Math.max(0,...markers.map(marker=>marker.size*marker.widthRatio/2));
  const gap=Math.min(2,cellSize*.08);
  for(let i=0;i<centerOrder.length;i++){
    const a=centerOrder[i];
    for(let j=i+1;j<centerOrder.length;j++){
      const b=centerOrder[j],dx=b.cx-a.cx;
      if(dx>a.size*a.widthRatio/2+widest+gap+3)break;
      const dy=Math.abs(b.cy-a.cy),margin=gap+(season7MarkerStroke(a.size)+season7MarkerStroke(b.size))/2;
      const alongX=(dx-margin)/(a.size*a.widthRatio/2+b.size*b.widthRatio/2);
      const alongY=(dy-margin)/(a.size*a.heightRatio/2+b.size*b.heightRatio/2);
      const fit=Math.max(alongX,alongY);
      if(fit>=1||!Number.isFinite(fit))continue;
      a.size*=Math.max(.04,fit);b.size*=Math.max(.04,fit);
    }
  }
  return markers;
}
function drawSeason7Node(target,cell,cx,cy,size,rotation){
  const owner=S.allies.find(a=>a.id===cell.ally);
  const gate=cell.poi==='gate',vertical=gate&&Math.abs(Math.sin(rotation))>.5;
  const plateWidth=gate?size*season7GateAlong:size,plateHeight=gate?size*season7GateAcross:size;
  target.save();
  target.translate(cx,cy);
  if(gate)target.rotate(rotation);
  target.fillStyle='#20302b';target.strokeStyle=owner?.color||(gate?gateVariant(cell.sub||'').edge:'#9aaa8f');
  target.lineWidth=season7MarkerStroke(size);
  roundRectPath(target,-plateWidth/2,-plateHeight/2,plateWidth,plateHeight,size*.14);target.fill();target.stroke();
  if(!gate)target.rotate(rotation);
  target.scale(size/23,size/23);
  drawSeason7Symbol(target,cell.poi,cell.sub);
  target.restore();
  if(size>=19){
    const label=gate?gateVariant(cell.sub||'').code:markerLevelText(cell);
    if(label){
      target.save();
      const font=Math.max(7,size*.18),baseline=cy+size*(gate?(vertical?.43:0):.24);
      const labelX=cx+(gate&&!vertical?size*.41:0),maxWidth=size*(gate?.41:.84);
      target.font='800 '+font+'px sans-serif';target.textAlign='center';target.textBaseline='middle';
      target.lineWidth=Math.max(2,font*.34);target.strokeStyle='#17241e';target.fillStyle='#fff3cc';
      target.strokeText(label,labelX,baseline,maxWidth);target.fillText(label,labelX,baseline,maxWidth);
      target.restore();
    }
  }
}
function drawSeason7WorldMarkers(target,transform,cellSize){
  const markers=season7WorldMarkers(transform,cellSize);
  for(const {cell,rect} of markers)drawFootprintGuide(target,cell,rect.x,rect.y,rect.w,rect.h);
  for(const {cell,rect,cx,cy,size} of markers)drawSeason7Node(target,cell,cx,cy,size,rect.rotation);
  return markers;
}
function drawSeason7SiteLabels(markers,cellSize){
  if(cellSize<=18)return;
  const bounds=markers.map(({cx,cy,size,widthRatio,heightRatio})=>{
    const stroke=season7MarkerStroke(size),w=size*widthRatio+stroke,h=size*heightRatio+stroke;
    return {x:cx-w/2,y:cy-h/2,w,h};
  });
  for(const key of new Set([selKey,hoverKey])){
    const index=markers.findIndex(marker=>marker.key===key);
    if(index<0)continue;
    const {cell,cx,cy,rect}=markers[index],plate=bounds[index],text=siteLabel(cell);
    const fontBasis=Math.max(rect.w,rect.h,cellSize);
    ctx.save();ctx.font=\`700 \${Math.max(9,Math.min(12,fontBasis*.20))}px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic","Segoe UI",Arial,sans-serif\`;
    const width=ctx.measureText(text).width+9;ctx.restore();
    if(width>W-8)continue;
    const centered=clamp(cx-width/2,4,W-width-4);
    const candidates=[[centered,plate.y+plate.h+5],[centered,plate.y-19],[plate.x+plate.w+5,cy-7],[plate.x-width-5,cy-7]];
    for(const [x,y] of candidates){
      if(x<4||y<4||x+width>W-4||y+14>H-4)continue;
      if(bounds.some(b=>x<b.x+b.w+3&&x+width>b.x-3&&y<b.y+b.h+3&&y+14>b.y-3))continue;
      label(x+width/2,y+15,text,fontBasis);bounds.push({x,y,w:width,h:14});break;
    }
  }
}`);
    replace(/(  \/\/ POIs\n)  for\(const k in S\.cells\)\{[\s\S]*?\n  \}(?=\n  if\(siteDrag)/,
      '$1  const siteMarkers=drawSeason7WorldMarkers(ctx,toScreen,cs);');
    replace(/  if\(cs>18\)\{\s*const labelKeys=\[\.\.\.new Set\(\[hoverKey,selKey\]\.filter\(Boolean\)\)\];[\s\S]*?\n  \}(?=\n  \/\/ sel ring)/,
      '  drawSeason7SiteLabels(siteMarkers,cs);');
    replace(/function siteAtScreen\(sx,sy\)\{[\s\S]*?\n\}(?=\nfunction placePoiAt)/, `function siteAtScreen(sx,sy){
  let best=null,distance=Infinity;
  for(const {key,cell,rect,cx,cy,size,widthRatio,heightRatio} of season7WorldMarkers(toScreen,CELL*S.view.scale)){
    const gate=cell.poi==='gate';
    const width=gate?Math.max(10,size*widthRatio):rect.w,height=gate?Math.max(10,size*heightRatio):rect.h;
    const pad=gate?Math.max(1,size*.08):5;
    if(Math.abs(sx-cx)>width/2+pad||Math.abs(sy-cy)>height/2+pad)continue;
    const delta=Math.hypot(sx-cx,sy-cy);
    if(delta<distance){best=key;distance=delta;}
  }
  return best;
}`);
    replace(/(drawGateMountainConnectors\(c,T,scale\);)\s*for\(const k in S\.cells\)\{[\s\S]*?\n  \}(?=\n  for\(const a of S\.arrows\)drawWorldArrow\(c,a,T)/,
      '$1\n  drawSeason7WorldMarkers(c,T,cs);');
    replace(/c\.fillText\("격자 20×20[^"\n]+",18,oc\.height-16\);/,
      'c.fillText("시즌 7 / 213 전략지도 / 20×20 구역",18,oc.height-16);');
  }

  window.Season7FacilityView = {adapt, icon};
})();
