/* Season 7 world-map symbols and their display size. */
(() => {
  'use strict';

  function drawSeason7Symbol(ctx, kind, variant = '') {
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
      case 'gate': {
        const forbidden = variant === '금지구역 관문';
        poly('#4eb0ad', [[-5,-10],[5,-10],[4,-3],[6,5],[5,10],[-6,10],[-4,3],[-6,-4]]);
        rect('#a3ded4', -1, -9, 2, 18);
        poly(dark, [[-10,7],[-9,-5],[-4,-7],[-3,7]]);
        poly(dark, [[3,7],[4,-7],[9,-5],[10,7]]);
        rect(stone, -9, -5, 4.5, 10);
        rect(stone, 4.5, -5, 4.5, 10);
        rect('#eee1bd', -9.5, -7, 6, 2.5);
        rect('#eee1bd', 3.5, -7, 6, 2.5);
        rect(forbidden ? '#a66dc1' : '#a18051', -5, -1.5, 10, 3);
        if (forbidden) poly('#edc8fb', [[-2,-3],[0,-3],[3,3],[1,3]]);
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
  drawSeason7Symbol(target,cell.poi,cell.sub);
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
