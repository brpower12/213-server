/* Season 7 world-map symbols and their display size. */
(() => {
  'use strict';

  function drawSeason7Symbol(ctx, kind) {
    // Shapes are drawn in a 20-unit square. Their silhouettes remain distinct at map fit.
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
    const stone = '#c8d4be';
    const moss = '#819e83';
    const dark = '#344a43';
    switch (kind) {
      case 'gate':
        rect('#78b7b8', -3.5, -10, 7, 20);
        rect('#647873', -8, -5, 16, 10);
        rect('#ded6b7', -8, -6, 4, 12);
        rect('#ded6b7', 4, -6, 4, 12);
        rect('#9f7753', -4, -2, 8, 4);
        return;
      case 'home':
        poly(stone, [[-9,-5],[-5,-9],[5,-9],[9,-5],[9,5],[5,9],[-5,9],[-9,5]]);
        rect(moss, -7, -3, 14, 9);
        rect(dark, -3, 2, 6, 6);
        rect('#f6dda2', -3, -5, 6, 3);
        return;
      case 'outpost_faction':
      case 'outpost':
        poly(stone, [[-8,8],[-5,-5],[5,-5],[8,8]]);
        rect(dark, -4, -6, 8, 4);
        poly('#7ad5cc', [[-7,-9],[6,-8],[2,-3],[-3,-4]]);
        rect(moss, -4, 4, 8, 4);
        return;
      case 'market':
        poly('#ecd09a', [[-9,-2],[-6,-7],[6,-7],[9,-2]]);
        rect('#ba754c', -4, -7, 3, 5);
        rect('#ba754c', 2, -7, 3, 5);
        rect(stone, -7, -1, 2.5, 8);
        rect(stone, 4.5, -1, 2.5, 8);
        rect('#dda265', -7, 4, 14, 4);
        return;
      case 'supreme':
        rect('#b68b5c', -8, 6, 16, 3);
        poly('#ffdb78', [[0,-10],[8,-1],[0,8],[-8,-1]]);
        poly('#df893f', [[0,-10],[8,-1],[0,8],[2,-1]]);
        poly('#fff1b7', [[0,-10],[2,-1],[-8,-1]]);
        return;
      case 'season7_crystal':
        poly('#df6b65', [[-9,6],[-8,0],[-4,-3],[-1,8]]);
        poly('#ec876d', [[-4,8],[-1,-5],[3,-9],[7,-4],[8,6],[4,9]]);
        poly('#ae493f', [[3,-9],[7,-4],[8,6],[4,9],[2,2]]);
        return;
      default:
        poly(moss, [[-9,7],[-7,-4],[-4,-7],[4,-7],[7,-4],[9,7]]);
        rect(stone, -5, -3, 10, 3);
        rect(dark, -3, 2, 6, 4);
    }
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
function drawSeason7Node(target,cell,x,y,w,h,rotation){
  const owner=S.allies.find(a=>a.id===cell.ally);
  const size=season7FacilitySize(cell,w,h),cx=x+w/2,cy=y+h/2;
  drawFootprintGuide(target,cell,x,y,w,h);
  target.save();
  target.fillStyle='#20302b';target.strokeStyle=owner?.color||(cell.poi==='gate'?gateVariant(cell.sub||'').edge:'#9aaa8f');
  target.lineWidth=Math.max(1,Math.min(3,size*.075));
  roundRectPath(target,cx-size/2,cy-size/2,size,size,size*.14);target.fill();target.stroke();
  target.translate(cx,cy);target.rotate(rotation);target.scale(size/23,size/23);
  drawSeason7Symbol(target,cell.poi);
  target.restore();
  if(size>=19){
    const label=cell.poi==='gate'?gateVariant(cell.sub||'').code:markerLevelText(cell);
    if(label){
      target.save();
      const font=Math.max(7,size*.20),baseline=cy+size*.44;
      target.font='800 '+font+'px sans-serif';target.textAlign='center';target.textBaseline='middle';
      target.lineWidth=Math.max(2,font*.34);target.strokeStyle='#17241e';target.fillStyle='#fff3cc';
      target.strokeText(label,cx,baseline);target.fillText(label,cx,baseline);
      target.restore();
    }
  }
}
function drawNode(c,x,y,w,h=w,rotation=0){drawSeason7Node(ctx,c,x,y,w,h,rotation);}`);
    replace(/const vs=nodeVisualSize\(c,r\.w,r\.h\),hit=Math\.max\(10,vs\*\.78\)/,
      'const vs=season7FacilitySize(c,r.w,r.h),hit=Math.max(10,vs*.84)');
    replace(/(drawGateMountainConnectors\(c,T,scale\);)\s*for\(const k in S\.cells\)\{[\s\S]*?\n  \}(?=\n  for\(const a of S\.arrows\)drawWorldArrow\(c,a,T)/,
      `$1
  for(const [key,cell] of Object.entries(S.cells)){
    if(!cell.poi)continue;
    const [gx,gy]=key.split(',').map(Number),r=nodeRect(cell,gx,gy,cs,T);
    drawSeason7Node(c,cell,r.x,r.y,r.w,r.h,r.rotation);
  }`);
    replace(/c\.fillText\("격자 20×20[^"\n]+",18,oc\.height-16\);/,
      'c.fillText("시즌 7 / 213 전략지도 / 20×20 구역",18,oc.height-16);');
  }

  window.Season7FacilityView = {adapt};
})();
