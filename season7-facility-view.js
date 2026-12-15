/* Season 7 world-map symbols and their display size. */
(() => {
  'use strict';

  const season7GateSpine = [[-4.4,-11.3],[4.4,-11.3],[4.4,11.3],[-4.4,11.3]];
  const season7GateArmor = [[-13,-1],[-9.5,-4.2],[9.5,-4.2],[13,-1],[11.1,4.4],[-11.1,4.4]];
  const season7OutpostBounds = [18 / 23, 18.6 / 23];

  function drawSeason7Symbol(ctx, kind, variant = '', color = '', gateColor = '') {
    // Gate armor runs along local X. Only the terrain renderer draws water.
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
        poly('#4b4e3e', [[-4,-9],[4,-9],[4,9],[-4,9]]);
        rect('#aaa47d', -2.8, -8.8, 5.6, 17.6);
        rect('#d9cca1', -1.1, -7.5, 2.2, 15);
        return;
      case 'gate': {
        const forbidden = variant === '금지구역 관문';
        poly('#33372f', season7GateSpine);
        rect('#909088', -3.1, -10.8, 6.2, 21.6);
        rect('#b8b6a2', -1, -10.8, 2, 21.6);
        poly('#474e37', season7GateArmor);
        poly('#848960', [[-11.8,-.8],[-8.9,-3.5],[8.9,-3.5],[11.8,-.8],[10.4,2.8],[-10.4,2.8]]);
        rect('#303429', -3.3, -2.8, 6.6, 6);
        rect('#d3cdab', -8, -3.6, 4.8, 3.5);
        rect('#d3cdab', 3.2, -3.6, 4.8, 3.5);
        rect('#a7a07c', -7.5, -.1, 3.8, 2.2);
        rect('#a7a07c', 3.7, -.1, 3.8, 2.2);
        const signal = gateColor || (forbidden ? '#c083ac' : '#b8ab75');
        rect(signal, -3.3, -.8, 6.6, 1.8);
        rect(signal, -10.7, .3, 2, 1.9);
        rect(signal, 8.7, .3, 2, 1.9);
        if (color) rect(color, -2.1, 2.4, 4.2, 1);
        return;
      }
      case 'home': {
        poly('#3d4840', [[-11,3],[-8.3,0],[8.3,0],[11,3],[11,6.8],[7.8,10.2],[-7.8,10.2],[-11,6.8]]);
        poly('#8b8e72', [[-10.2,3],[-7.8,.7],[7.8,.7],[10.2,3],[10.2,6.2],[7.3,9],[-7.3,9],[-10.2,6.2]]);
        for (const side of [-1, 1]) {
          const wing = (points) => points.map(([x, y]) => [x * side, y]);
          poly(side < 0 ? '#aea98b' : '#7b836e', wing([[4.1,-.1],[9.6,-.1],[10.4,2],[10.4,6],[8.6,7.5],[4.1,6.7]]));
          poly('#d0c5a6', wing([[4.3,-.5],[6.3,-2.6],[9,-2.6],[10.4,-.5],[9.5,1.7],[4.3,1.7]]));
          rect('#465549', side * 7.4 - .9, 2.8, 1.8, 2.1);
        }
        poly('#404b41', [[-5.6,-6.7],[5.6,-6.7],[5.9,-3.7],[5.9,5.8],[3.5,8.3],[-3.5,8.3],[-5.9,5.8]]);
        poly('#cec6aa', [[-4.8,-5.3],[3.1,-5.3],[3.1,7.1],[-3.1,7.1],[-4.8,5.4]]);
        poly('#80886f', [[3.1,-5.3],[5,-5.3],[5,5.4],[3.1,7.1]]);
        rect('#77846c', -3.7, -3.6, 1.3, 7.5);
        rect('#77846c', 1.25, -3.6, 1.35, 6);
        rect('#414e43', -1.55, 3.3, 3.1, 4);
        rect('#c29761', -1.85, 7.25, 3.7, 1.15);
        poly('#9d572e', [[-6.5,-8.2],[6.5,-8.2],[6.5,-5.7],[4,-4.1],[-4,-4.1],[-6.5,-5.7]]);
        poly('#f5bf5e', [[-5.9,-6.7],[5.9,-6.7],[5.7,-5.5],[3.7,-4.5],[-3.7,-4.5],[-5.7,-5.5]]);
        poly('#e5a04b', [[-6.5,-8.2],[-4,-10.6],[4,-10.6],[6.5,-8.2],[4,-5.6],[-4,-5.6]]);
        poly('#ffd17b', [[-5,-8.2],[-3.2,-9.9],[3.2,-9.9],[4.9,-8.2],[3.15,-6.8],[-3.15,-6.8]]);
        poly('#756750', [[-2.8,-8.4],[-1.5,-9.2],[1.5,-9.2],[2.8,-8.4],[1.6,-7.7],[-1.6,-7.7]]);
        return;
      }
      case 'outpost_faction':
      case 'outpost': {
        const faction = kind === 'outpost_faction';
        poly('#354536', [[-9,7],[-6.7,5.2],[6.7,5.2],[9,7],[6.8,9.3],[-6.8,9.3]]);
        poly(color || (faction ? '#527b77' : '#72805b'), [[-8.2,7],[-6.1,5.8],[6.1,5.8],[8.2,7],[6.4,8.4],[-6.4,8.4]]);
        if (faction) {
          poly('#284942', [[-8.45,5.2],[-8.45,-5.1],[-4.6,-5.1],[-4.6,-2.6],[4.6,-2.6],
            [4.6,-5.1],[8.45,-5.1],[8.45,5.2],[6.25,7],[-6.25,7]]);
          rect('#7fdbcb', -7.75, -4.4, 2.7, 3.4);
          rect('#7fdbcb', 5.05, -4.4, 2.7, 3.4);
          rect('#6bc5b5', -7.75, -.95, 15.5, 3.35);
          poly('#408c83', [[-7.75,2.4],[7.75,2.4],[7.75,4.9],[5.9,6.4],[-5.9,6.4],[-7.75,4.9]]);
          rect('#203d37', -2.2, 3.15, 4.4, 3.25);
          rect('#284942', -.8, -5.8, 1.6, 3.3);
          rect('#e9ab4d', -2.35, -9.3, 4.7, 3.7);
          rect('#ffe998', -2.35, -9.3, 4.7, 1.65);
          return;
        }
        poly('#524835', [[-3.6,6.6],[-3.15,-4.5],[3.15,-4.5],[3.6,6.6],[1.9,7.7],[-1.9,7.7]]);
        poly('#f3d7a5', [[-2.85,6.1],[-2.45,-4.6],[.95,-4.6],[.95,7],[-1.75,7]]);
        poly('#b38c5e', [[.95,-4.6],[2.4,-4.6],[2.9,6.2],[.95,7]]);
        rect('#574735', -.95, 2.9, 1.9, 3.9);
        poly('#80603b', [[-5.1,-3.55],[-.8,-9.3],[.8,-9.3],[5.1,-3.55],[2.6,-2.75],[-2.6,-2.75]]);
        poly('#ffe5b5', [[-4.4,-3.65],[-.8,-9.3],[.3,-9.3],[1.35,-3.65]]);
        return;
      }
      case 'market':
        // The blue dome and its brass ribs stay visible above the level badge.
        poly('#182e31', [[-10,2],[-7,-1],[7,-1],[10,2],[10,6],[6,9],[-6,9],[-10,6]]);
        poly('#997858', [[-9,1],[9,1],[9,5],[5,8],[-5,8],[-9,5]]);
        rect('#dfc59a', -7.5, .7, 3.3, 5.2);
        rect('#b59877', 4.2, .7, 3.3, 5.2);
        rect('#473b30', -3.5, 2, 7, 5);
        rect('#cf9440', -4.6, 1.4, 9.2, 2);
        poly('#204965', [[-9.5,0],[-8,-4.8],[-4,-8],[0,-9],[4,-8],[8,-4.8],[9.5,0],[6,2],[-6,2]]);
        poly('#387da6', [[-8.6,-.5],[-7.2,-4.2],[-3.7,-7],[0,-8],[3.7,-7],[6.7,-4],[7.5,-.5],[4,.8],[-5,.8]]);
        poly('#84cfe4', [[-8,-1],[-6.4,-4.2],[-3,-6.5],[.6,-7.4],[-2.3,-4.5],[-4.1,-1]]);
        for (const side of [-1, 1]) {
          poly(side<0?'#ffdb93':'#bb9258', [[side*1.4,-7.7],[side*2.7,-7.4],[side*5,-3.5],[side*5.9,.5],[side*4.7,.5],[side*4,-3.3]]);
        }
        oval('#ba8747', 0, -8, 2.9, 1.6);
        oval('#ffe5ae', 0, -8.5, 2, .8);
        poly('#ecc279', [[-9.5,-1],[-5,0],[5,0],[9.5,-1],[9.5,.9],[5,2],[-5,2],[-9.5,.9]]);
        return;
      case 'supreme':
        oval('#46463a', 0, 5.2, 10.1, 4.5);
        oval(color || '#b5ab8b', 0, 4.2, 9.5, 3.9);
        oval('#71634d', 0, 4, 7.5, 2.9);
        oval('#d39a47', 0, 3.6, 5.5, 2.5);
        rect('#eee0b7', -4.2, -.8, 8.4, 3);
        oval('#f5c96b', 0, -.8, 5, 2.3);
        poly('#e98b31', [[-.3,-10],[2.8,-4.7],[3.8,-1.8],[1.5,1],[-1.7,.6],[-3.4,-1.9],[-2.4,-5.1]]);
        poly('#ffe584', [[-.3,-9.2],[.9,-5.3],[2.2,-3],[.8,-.4],[-1.6,-1.8],[-1.4,-4.6]]);
        for (const side of [-1, 1]) {
          const x = side * 6.45;
          const barrel = side < 0 ? x - 1.9 : x;
          for (const y of [3.25, 6.65]) {
            oval('#3e4945', x, y, 1.48, 1.02);
            oval('#a6ab91', x, y - .04, 1.18, .73);
            rect('#45564e', barrel, y - .43, 1.9, .8);
            rect('#d9d4b6', barrel, y - .41, 1.9, .35);
            oval('#6c7c72', x, y - .19, .8, .57);
            oval('#b7c2a9', x, y - .32, .48, .3);
          }
        }
        return;
      case 'season7_crystal':
        poly('#4c4e40', [[-9.8,5],[-5.7,0],[5.6,0],[9.6,5.3],[7,8.7],[-7.2,8.7]]);
        poly(color || '#b8b49a', [[-8.6,4],[-5.1,.5],[5.5,.5],[8.4,4.2],[5.9,7.3],[-6,7.3]]);
        poly('#9e421f', [[-7,1.8],[-6.9,-2.5],[-3.8,-8.7],[1.4,-9.7],[5.7,-6.2],[7.5,-.7],[6.4,3.5],[1.4,5.3],[-4.7,4.2]]);
        poly('#f18c34', [[-5.8,-2.4],[-3.6,-7.8],[1.2,-9],[5,-5.4],[5.9,.4],[2.1,3.6],[-3.2,3.4]]);
        poly('#ffc963', [[-3.6,-7.8],[1.2,-9],[3.1,-5],[-.8,-2.1],[-4.7,-3.7]]);
        poly('#ca5b25', [[3.1,-5],[5,-5.4],[5.9,.4],[2.1,3.6],[.8,.4]]);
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
    canvas.width = canvas.height = 64;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.translate(32, 32);
      ctx.scale(1.92, 1.92);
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
    replace(/function drawNode\(c,x,y,w,h=w,rotation=0\)\{[\s\S]*?\n\}(?=\nfunction markerLevelText)/, `const season7GateSpine=${JSON.stringify(season7GateSpine)};
const season7GateArmor=${JSON.stringify(season7GateArmor)};
const season7OutpostBounds=${JSON.stringify(season7OutpostBounds)};
${drawSeason7Symbol.toString()}
let season7FacilityScalePreview=null;
function season7FacilityScalePercent(cell){
  const scale=cell?.markerScale;
  return Number.isInteger(scale)&&scale>=50&&scale<=150?scale:100;
}
function season7FacilitySize(cell,w,h,large){
  const base=Math.min(w,h);
  if(cell.poi==='gate')return Math.max(Math.min(12,base*1.28),base*(large ? 1.13 : .98));
  if(cell.poi==='outpost'||cell.poi==='outpost_faction')return Math.max(large?14:12,base*(large ? .72 : .62));
  const wide=cell.poi==='home'||cell.poi==='supreme';
  const ratio=wide?(large ? .92 : .75):(large ? 1 : .89);
  return Math.min(base,Math.max(9,base*ratio));
}
const season7GateAlong=1.18,season7GateAcross=1.02;
function season7MarkerStroke(size){return Math.max(.5,Math.min(3,size*.075));}
function season7GateBounds(angle){
  const cosine=Math.cos(angle),sine=Math.sin(angle);
  let halfWidth=0,halfHeight=0;
  for(const shape of [season7GateSpine,season7GateArmor]){
    for(const [x,y] of shape){
      halfWidth=Math.max(halfWidth,Math.abs(x*cosine-y*sine));
      halfHeight=Math.max(halfHeight,Math.abs(x*sine+y*cosine));
    }
  }
  return [2*halfWidth/23,2*halfHeight/23];
}
function season7MarkerBoundsInAxes(marker,angle){
  const cosine=Math.abs(Math.cos(angle)),sine=Math.abs(Math.sin(angle));
  if(marker.nameplate){
    const [width,height]=season7GateBounds(marker.angle-angle);
    const {widthRatio,heightRatio}=marker.nameplate;
    return [Math.max(width,widthRatio*cosine+heightRatio*sine),Math.max(height,widthRatio*sine+heightRatio*cosine)];
  }
  return [marker.widthRatio*cosine+marker.heightRatio*sine,marker.widthRatio*sine+marker.heightRatio*cosine];
}
function season7MarkerPairFit(a,b,dx,dy,margin,sizeA=a.size,sizeB=b.size,keepB=false){
  function fitOnAxis(distance,widthA,widthB){
    const halfA=sizeA*widthA/2,halfB=sizeB*widthB/2,available=Math.abs(distance)-margin;
    return keepB?(available-halfB)/halfA:available/(halfA+halfB);
  }
  let fit=Math.max(fitOnAxis(dx,a.widthRatio,b.widthRatio),fitOnAxis(dy,a.heightRatio,b.heightRatio));
  // Rotated gate axes can separate marks whose horizontal bounds still overlap.
  for(const angle of [a.angle,b.angle]){
    if(fit>=1||Math.abs(Math.sin(2*angle))<.001)continue;
    const cosine=Math.cos(angle),sine=Math.sin(angle);
    const [aw,ah]=season7MarkerBoundsInAxes(a,angle),[bw,bh]=season7MarkerBoundsInAxes(b,angle);
    const along=fitOnAxis(dx*cosine+dy*sine,aw,bw);
    const across=fitOnAxis(dy*cosine-dx*sine,ah,bh);
    fit=Math.max(fit,along,across);
  }
  return fit;
}
function enlargeSeason7Facilities(markers,gap){
  // A custom enlargement uses available space without resizing adjacent marks.
  for(const marker of markers){
    if(marker.percent<=100)continue;
    const base=marker.crowded?marker.defaultSize:marker.largeSize;
    const requested=base*marker.percent/100;
    let maximum=requested;
    for(const other of markers){
      if(other===marker)continue;
      const margin=gap+(season7MarkerStroke(requested)+season7MarkerStroke(other.size))/2;
      const fit=season7MarkerPairFit(marker,other,other.cx-marker.cx,other.cy-marker.cy,margin,requested,other.size,true);
      if(Number.isFinite(fit))maximum=Math.min(maximum,requested*fit);
    }
    marker.size=Math.max(marker.size,maximum);
  }
}
function season7WorldMarkers(transform,cellSize,textScale=1){
  const markers=[];
  const preview=textScale===1?season7FacilityScalePreview:null;
  for(const [key,cell] of Object.entries(S.cells)){
    if(!cell.poi)continue;
    const [gx,gy]=key.split(',').map(Number),rect=nodeRect(cell,gx,gy,cellSize,transform);
    const gate=cell.poi==='gate',outpost=cell.poi==='outpost'||cell.poi==='outpost_faction';
    const angle=gate?rect.rotation||0:0;
    const percent=preview?.key===key?preview.percent:season7FacilityScalePercent(cell);
    const reduction=Math.min(1,percent/100);
    const nominal=season7FacilitySize(cell,rect.w,rect.h,false);
    const size=nominal*reduction;
    const largeSize=season7LargeFacilities?season7FacilitySize(cell,rect.w,rect.h,true)*reduction:size;
    const nameplate=gate?{widthRatio:Math.min(1.85,36*textScale/nominal,cellSize*.93/nominal),heightRatio:Math.min(.86,17*textScale/nominal)}:null;
    const [widthRatio,heightRatio]=gate?season7MarkerBoundsInAxes({angle,nameplate},0):outpost?season7OutpostBounds:[1,1];
    markers.push({key,cell,rect,cx:rect.x+rect.w/2,cy:rect.y+rect.h/2,size,defaultSize:size,largeSize,percent,crowded:false,angle,nameplate,
      along:gate?season7GateAlong:widthRatio,across:gate?season7GateAcross:heightRatio,widthRatio,heightRatio});
  }
  // Reduce visible markers that would intersect while keeping their map anchors fixed.
  const centerOrder=markers.slice().sort((a,b)=>a.cx-b.cx);
  const widest=Math.max(0,...markers.map(marker=>marker.largeSize*marker.widthRatio/2));
  const gap=Math.min(2,cellSize*.08);
  for(let i=0;i<centerOrder.length;i++){
    const a=centerOrder[i];
    for(let j=i+1;j<centerOrder.length;j++){
      const b=centerOrder[j],dx=b.cx-a.cx;
      if(dx>a.largeSize*a.widthRatio/2+widest+gap+3)break;
      const dy=b.cy-a.cy;
      if(season7LargeFacilities){
        const margin=gap+(season7MarkerStroke(a.largeSize)+season7MarkerStroke(b.largeSize))/2;
        if(season7MarkerPairFit(a,b,dx,dy,margin,a.largeSize,b.largeSize)<1)a.crowded=b.crowded=true;
      }
      const margin=gap+(season7MarkerStroke(a.size)+season7MarkerStroke(b.size))/2;
      const fit=season7MarkerPairFit(a,b,dx,dy,margin);
      if(fit>=1||!Number.isFinite(fit))continue;
      a.size*=Math.max(.04,fit);b.size*=Math.max(.04,fit);
    }
  }
  // Enlarging isolated marks never makes a crowded neighbor smaller.
  if(season7LargeFacilities)for(const marker of markers)if(!marker.crowded)marker.size=marker.largeSize;
  enlargeSeason7Facilities(markers,gap);
  return markers;
}
function drawSeason7Node(target,cell,cx,cy,size,rotation){
  const owner=S.allies.find(a=>a.id===cell.ally);
  const natural=['gate','outpost','outpost_faction','supreme','season7_crystal'].includes(cell.poi);
  target.save();
  target.translate(cx,cy);
  if(!natural){
    target.fillStyle='#29382d';target.strokeStyle=owner?.color||'#83907b';target.lineWidth=season7MarkerStroke(size)*.72;
    roundRectPath(target,-size/2,-size/2,size,size,size*.13);target.fill();target.stroke();
  }
  target.rotate(rotation);
  target.scale(size/23,size/23);
  const gateColor=cell.poi==='gate'?gateVariant(cell.sub||'').edge:'';
  drawSeason7Symbol(target,cell.poi,cell.sub,owner?.color,gateColor);
  target.restore();
  if(SEASON7_PLACEMENT_LEVELS[cell.poi]?.length&&size>=14){
    const compact=size<22;
    const label=compact?String(cell.lvl):markerLevelText(cell);
    const font=Math.max(7,Math.min(22,size*(compact ? .43 : .33)));
    const width=Math.min(size*.73,font*(label.length*.62+.45)),height=font*1.16;
    const x=cx+(size*(natural ? .38 : .46)-width/2),y=cy+size*(natural ? .39 : .46)-height/2;
    target.save();
    target.fillStyle='#18251eef';
    roundRectPath(target,x-width/2,y-height/2,width,height,height*.22);target.fill();
    target.font='800 '+font+'px "Pretendard Variable",Pretendard,Arial,sans-serif';
    target.textAlign='center';target.textBaseline='middle';target.fillStyle='#ffdf99';
    target.fillText(label,x,y+font*.045,width*.88);
    target.restore();
  }
}
function drawSeason7WorldMarkers(target,transform,cellSize,textScale=1){
  const markers=season7WorldMarkers(transform,cellSize,textScale);
  for(const {cell,rect} of markers)drawFootprintGuide(target,cell,rect.x,rect.y,rect.w,rect.h);
  for(const {cell,rect,cx,cy,size} of markers)drawSeason7Node(target,cell,cx,cy,size,rect.rotation);
  return markers;
}
function season7BoxesOverlap(a,b,padding){
  return a.x<b.x+b.w+padding&&a.x+a.w>b.x-padding&&a.y<b.y+b.h+padding&&a.y+a.h>b.y-padding;
}
const season7GateWords={분:'분쟁',격:'격전',원:'원정',금:'금지'};
const season7CampGateNumbers={I:1,II:2,III:3};
function drawSeason7GateNames(target,markers,textScale=1){
  target.save();
  target.textAlign='center';target.textBaseline='middle';
  for(const {cell,cx,cy,size,nameplate} of markers){
    if(!nameplate)continue;
    const w=size*nameplate.widthRatio,h=size*nameplate.heightRatio;
    if(w<6||h<4.5)continue;
    const variant=gateVariant(cell.sub||'');
    const campNumber=season7CampGateNumbers[variant.code];
    const text=campNumber?(w>=24*textScale?'진영 '+variant.code:'진'+campNumber):
      w>=15*textScale?season7GateWords[variant.code]||variant.code:variant.code;
    const x=cx-w/2,y=cy-h/2,rim=Math.min(.7*textScale,h*.12),post=Math.min(1.2*textScale,w*.09);
    target.fillStyle='#293731';
    roundRectPath(target,x,y,w,h,Math.min(1.5*textScale,h*.23));target.fill();
    target.fillStyle=variant.fill;
    target.fillRect(x+rim,y+rim,w-2*rim,h-2*rim);
    target.fillStyle=variant.edge;
    target.fillRect(x+rim,y+rim,post,h-2*rim);
    target.fillRect(x+w-rim-post,y+rim,post,h-2*rim);
    const font=Math.min(12*textScale,h-2*rim);
    target.font='750 '+font+'px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif';
    target.fillStyle='#fff9ea';target.fillText(text,cx,cy,w-2*(rim+post));
  }
  target.restore();
}
function drawSeason7SiteLabels(markers,cellSize){
  drawSeason7GateNames(ctx,markers);
  const bounds=markers.map(({cx,cy,size,widthRatio,heightRatio})=>{
    const stroke=season7MarkerStroke(size),w=size*widthRatio+stroke,h=size*heightRatio+stroke;
    return {x:cx-w/2,y:cy-h/2,w,h};
  });
  for(const key of new Set([selKey,hoverKey])){
    const index=markers.findIndex(marker=>marker.key===key);
    if(index<0)continue;
    const {cell,cx,cy,rect}=markers[index],plate=bounds[index],text=siteLabel(cell);
    if(cell.poi==='gate'||cellSize<=18)continue;
    const fontBasis=Math.max(rect.w,rect.h,cellSize);
    ctx.save();ctx.font=\`700 \${Math.max(9,Math.min(12,fontBasis*.20))}px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic","Segoe UI",Arial,sans-serif\`;
    const width=ctx.measureText(text).width+9;ctx.restore();
    if(width>W-8)continue;
    const centered=clamp(cx-width/2,4,W-width-4);
    const candidates=[[centered,plate.y+plate.h+5],[centered,plate.y-19],[plate.x+plate.w+5,cy-7],[plate.x-width-5,cy-7]];
    for(const [x,y] of candidates){
      if(x<4||y<4||x+width>W-4||y+14>H-4)continue;
      if(bounds.some(b=>season7BoxesOverlap({x,y,w:width,h:14},b,3)))continue;
      label(x+width/2,y+15,text,fontBasis);bounds.push({x,y,w:width,h:14});break;
    }
  }
}
function season7GateHit(x,y,size,pad){
  const units=23/size;
  x*=units;y*=units;
  for(const shape of [season7GateSpine,season7GateArmor]){
    let inside=false;
    for(let i=0,j=shape.length-1;i<shape.length;j=i++){
      const [ax,ay]=shape[j],[bx,by]=shape[i];
      if(seg(x,y,ax,ay,bx,by)<=pad*units)return true;
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    if(inside)return true;
  }
  return false;
}`);
    replace(/(  \/\/ POIs\n)  for\(const k in S\.cells\)\{[\s\S]*?\n  \}(?=\n  if\(siteDrag)/,
      '$1  const siteMarkers=drawSeason7WorldMarkers(ctx,toScreen,cs);');
    replace(/  if\(cs>18\)\{\s*const labelKeys=\[\.\.\.new Set\(\[hoverKey,selKey\]\.filter\(Boolean\)\)\];[\s\S]*?\n  \}(?=\n  \/\/ sel ring)/,
      '  drawSeason7SiteLabels(siteMarkers,cs);');
    replace(/(  \/\/ sel ring\n  if\(selKey\)\{\n)([\s\S]*?)(?=\n  \}\n  document\.getElementById\("nodeCount"\))/, (_match,start,original)=>start+`
    const gate=siteMarkers.find(marker=>marker.key===selKey&&marker.cell.poi==='gate');
    if(gate){
      const {cx,cy,size,widthRatio,heightRatio}=gate,w=size*widthRatio+4,h=size*heightRatio+4;
      ctx.save();ctx.strokeStyle=var_gold();ctx.lineWidth=1.25;
      roundRectPath(ctx,cx-w/2,cy-h/2,w,h,2);ctx.stroke();ctx.restore();
    }else{
${original}
    }`);
    replace(/function siteAtScreen\(sx,sy\)\{[\s\S]*?\n\}(?=\nfunction placePoiAt)/, `function siteAtScreen(sx,sy,visibleOnly=false){
  let best=null,distance=Infinity;
  for(const {key,cell,rect,cx,cy,size,angle,along,across,nameplate} of season7WorldMarkers(toScreen,CELL*S.view.scale)){
    const gate=cell.poi==='gate';
    const dx=sx-cx,dy=sy-cy,cosine=Math.cos(angle),sine=Math.sin(angle);
    const x=dx*cosine+dy*sine,y=dy*cosine-dx*sine;
    const width=visibleOnly?size*along:Math.max(gate?10:rect.w,size*along);
    const height=visibleOnly?size*across:Math.max(gate?10:rect.h,size*across);
    const pad=visibleOnly?Math.min(3,Math.max(1,size*.08)):gate?Math.max(1,size*.08):5;
    const named=nameplate&&Math.abs(dx)<=size*nameplate.widthRatio/2&&Math.abs(dy)<=size*nameplate.heightRatio/2;
    if(!named){
      if(Math.abs(x)>width/2+pad||Math.abs(y)>height/2+pad)continue;
      if(visibleOnly&&gate&&!season7GateHit(x,y,size,pad))continue;
    }
    const delta=Math.hypot(dx,dy);
    if(delta<distance){best=key;distance=delta;}
  }
  return best;
}`);
    replace(/(drawGateMountainConnectors\(c,T,scale\);)\s*for\(const k in S\.cells\)\{[\s\S]*?\n  \}(?=\n  for\(const a of S\.arrows\)drawWorldArrow\(c,a,T)/,
      '$1\n  const siteMarkers=drawSeason7WorldMarkers(c,T,cs,scale*.65);');
    replace(/drawWorldLabels\(c,T,scale,null\);/,
      '$&\n  drawSeason7GateNames(c,siteMarkers,scale*.65);');
    replace(/c\.fillText\("격자 20×20[^"\n]+",18,oc\.height-16\);/,
      'c.fillText("시즌 7 / 213 전략지도 / 20×20 구역",18,oc.height-16);');
  }

  window.Season7FacilityView = {adapt, icon};
})();
