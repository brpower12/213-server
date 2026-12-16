/* Season 7 world-map symbols and their display size. */
(() => {
  'use strict';

  const season7GateSpine = [[-6.5,-10],[6.5,-10],[6.5,10],[-6.5,10]];
  const season7GateArmor = [[-19,-4],[-16,-8],[16,-8],[19,-4],[19,4],[16,7],[-16,7],[-19,4]];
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
        const signal = gateColor || (variant === '금지구역 관문' ? '#c083ac' : '#b8ab75');
        // The inscription sits in a recessed span between the two towers.
        poly('#27332e', season7GateSpine);
        rect('#c2bbaa', -5.6, -10, 11.2, 20);
        rect('#746e61', -4.5, -10, 9, 20);
        rect('#464942', -4.5, -9.5, 9, 2.4);
        rect('#938775', -4.5, 7, 9, 2.3);
        poly('#202f29', season7GateArmor);
        rect('#141e1c', -11.6, -6, 23.2, 12);
        rect(color || signal, -11.6, -7, 23.2, 1.45);
        rect('#938775', -11.6, 5, 23.2, 1.1);
        for (const side of [-1, 1]) {
          const x = side * 14.6;
          rect('#525446', x - 3.5, -5, 7, 11);
          rect('#a69a78', x - 2.8, -4, 5.6, 8.8);
          rect('#dccba1', x - 2.8, -4, 2.8, 8.8);
          poly('#f7ddaf', [[x-3.4,-5.6],[x-2,-7],[x+2,-7],[x+3.4,-5.6],[x+3.4,-2.5],[x-3.4,-2.5]]);
          rect('#fff0c9', x - 2.2, -6.6, 4.4, 1.5);
          rect('#8d805f', x - 2.8, -2.5, 5.6, .9);
          rect('#554b39', x - .65, -.9, 1.3, 2.6);
          rect(signal, x - 3, 3, 6, 1.7);
        }
        for(const x of [-3.45,.2]){
          rect('#42473f', x, -3.6, 3.25, 6.5);
          rect('#2b302b', x+.4, -3.1, 2.5, 5.6);
        }
        poly('#bca878',[[-3.4,-3.7],[-1.2,-3.7],[-3.4,-1.5]]);
        poly('#bca878',[[3.4,-3.7],[1.2,-3.7],[3.4,-1.5]]);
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
        const roof=color || (faction?'#4a978c':'#a7b1b4');
        const face=faction?'#7fc2b3':'#e7e9e3',light=faction?'#b2ecda':'#fffef3';
        const shade=faction?'#386661':'#737e82';
        // Offset stone buttresses keep the entrance legible at overview scale.
        poly('#24332ed9',[[-9,5],[-5,1],[6,1],[9,5],[8,7],[1,9.3],[-7,7.5]]);
        poly(shade,[[-8.5,4],[-4,1],[5,1],[8.5,4],[8.5,6],[0,8.5],[-8.5,6]]);
        poly('#323d3b',[[-7.3,4.6],[-5.3,-5.5],[4,-6.7],[7.5,-4.2],[8,5.6],[0,8.2]]);
        poly(face,[[-6.7,4.5],[-5,-4.8],[1,-2.8],[1,7.2]]);
        poly(shade,[[1,-2.8],[6.45,-4.7],[7.4,5.1],[1,7.3]]);
        poly(roof,[[-6.8,-5.5],[-.1,-8.5],[7,-5.4],[1,-1.6]]);
        poly(light,[[-6.8,-5.5],[1,-2.8],[1,-1.2],[-6.8,-4]]);
        poly(face,[[1,-2.8],[7,-5.4],[7,-4],[1,-1.2]]);
        poly('#424f50',[[-4,-5.4],[-.1,-7.1],[4.3,-5.25],[.7,-3.75]]);
        for(const side of [-1,1]){
          const x=side*5.8;
          poly(shade,[[x-1.3,-1],[x+1.3,-1],[x+2,6],[x-2,6]]);
          poly(face,[[x-1.2,-1],[x+.45,-1],[x+.75,5.5],[x-1.9,5.5]]);
          rect(light,x-1.5,-1,3,1.45);
        }
        poly(roof,[[-4,1.4],[-.4,.2],[3.5,1.8],[3.5,7.8],[-.4,8.8],[-4,7.6]]);
        rect('#24342f',-2.15,3.2,3.45,4.95);
        rect(light,-2.8,2.35,4.9,1.05);
        if(faction){
          rect('#353f35',-1,-9.2,1.1,5.2);
          poly('#f5b94f',[[0,-9.2],[5,-9.2],[3.72,-7.5],[5,-6.4],[0,-6.4]]);
          rect('#ffe695',0,-9.2,4.9,.92);
        }else{
          rect('#566061',-1.6,-8.6,3,3.4);
          rect(light,-1.6,-8.6,2,2.65);
        }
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
      case 'season7_crystal': {
        // The raised socket distinguishes an extraction site from loose crystals.
        poly('#303e39',[[-9.8,6],[-9,-.5],[-5,-4],[5,-4],[9,-.5],[9.8,6],[6,9.1],[-6,9.1]]);
        poly('#838881',[[-9,5.7],[-8.4,.5],[8.4,.5],[9,5.7],[5.4,8.4],[-5.4,8.4]]);
        poly(color||'#cecfc5',[[-8.4,.4],[-5,-3.4],[5,-3.4],[8.4,.4],[5,4.5],[-5,4.5]]);
        poly('#f3eedb',[[-8.4,.4],[-5,3.5],[5,3.5],[8.4,.4],[5,5],[-5,5]]);
        poly('#525958',[[-5,0],[-2,-2.2],[3,-2.2],[5,0],[3,2.4],[-3,2.4]]);
        for(const side of [-1,1]){
          const wing=points=>points.map(([x,y])=>[side*x,y]);
          poly('#525c59',wing([[3.2,4],[6.4,2],[7.5,6.5],[4,8.7]]));
          poly(side<0?'#e1e4d6':'#a8ada5',wing([[3.3,4],[5.6,2.6],[6.1,6.8],[3.6,8.2]]));
          poly('#fffbe8',wing([[3.3,4],[5,1.7],[6.4,2],[4.5,4.3]]));
        }
        rect('#c5c6bd',-2.9,5,5.8,3.4);
        rect('#626e68',-2.1,6.2,4.2,1.2);
        poly('#bb5225',[[-4.5,.4],[-4.6,-5.3],[-2,-6.7],[.1,-1],[-1.6,1.6]]);
        poly('#ffb140',[[-4,-.4],[-4.6,-5.3],[-2.6,-4.2],[-1.6,1.6]]);
        poly('#af4f25',[[-2.5,-.6],[-1.6,-6.8],[2,-9.9],[4.6,-9],[4.9,-2.1],[2.9,1.5],[.1,2.3]]);
        poly('#ff9d31',[[-2.5,-.6],[-1.6,-6.8],[2,-9.9],[1.2,-3.4],[.1,2.3]]);
        poly('#ffd46a',[[-1.6,-6.8],[2,-9.9],[4.6,-9],[1.2,-5.7]]);
        poly('#e57624',[[1.2,-5.7],[4.6,-9],[3.9,-2.8],[.1,2.3]]);
        return;
      }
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
      const scale=kind==='gate'?1.54:1.92;
      ctx.scale(scale,scale);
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
      @media(max-width:760px) and (max-height:320px){
        .season7-local.season7-overview #stage .season7-marker-tools:has(#season7MarkerGate:not([hidden])){top:1px}
        .season7-local.season7-overview #stage .season7-marker-tools:has(#season7MarkerGate:not([hidden])) :is(#season7MarkerGate,summary){min-height:34px;height:34px}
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
function season7FacilitySize(cell,w,h,large,cellSize){
  const base=Math.min(w,h);
  if(cell.poi==='gate')return base*(large ? 1.36 : 1.22);
  // Normalize the painted silhouettes, including the market's outer frame.
  const symbol=cellSize*(large ? .79 : .69);
  if(cell.poi==='outpost'||cell.poi==='outpost_faction')return symbol/season7OutpostBounds[1];
  if(cell.poi==='market')return symbol*.92;
  if(cell.poi==='season7_crystal')return symbol/.86;
  const wide=cell.poi==='home'||cell.poi==='supreme';
  const ratio=wide?(large ? .92 : .75):(large ? 1 : .89);
  return Math.min(base,Math.max(9,base*ratio));
}
const season7GateAlong=38/23,season7GateAcross=20/23;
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
  if(marker.cell.poi==='gate'&&!marker.stretch)return season7GateBounds(marker.angle-angle);
  return [marker.widthRatio*cosine+marker.heightRatio*sine,marker.widthRatio*sine+marker.heightRatio*cosine];
}
function season7MarkerPairFit(a,b,dx,dy,margin,sizeA,sizeB){
  function fitOnAxis(distance,widthA,widthB){
    return (Math.abs(distance)-margin)*2/(sizeA*widthA+sizeB*widthB);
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
// Measure the shared space once using unscaled symbols. A slider change must never
// free up extra room for a neighbor, even one that has a saved enlargement.
function fitSeason7Markers(markers,cellSize){
  const sorted=markers.slice().sort((a,b)=>a.cx-b.cx);
  const widest=Math.max(0,...markers.map(m=>m.largeSize*m.widthRatio/2));
  const gap=Math.min(1.5,cellSize*.035);
  for(let i=0;i<sorted.length;i++){
    const a=sorted[i];
    for(let j=i+1;j<sorted.length;j++){
      const b=sorted[j],dx=b.cx-a.cx,dy=b.cy-a.cy;
      if(dx>1.5*(a.largeSize*a.widthRatio/2+widest)+gap+3)break;
      const margin=gap+(season7MarkerStroke(a.largeSize)+season7MarkerStroke(b.largeSize))*.4;
      const fit=season7MarkerPairFit(a,b,dx,dy,margin,a.size,b.size);
      const gate=a.rect.edgeDir?a:b,site=gate===a?b:a;
      const horizontal=gate.rect.edgeDir==='h';
      const depth=horizontal?gate.heightRatio:gate.widthRatio;
      // Give matching waterway gates a consistent span. A centered single-tile
      // building fits in the remaining space on its bank. Free placements and
      // rotated crossings still share the space using their projected shapes.
      const distance=Math.abs(horizontal?dy:dx);
      const room=2*distance-gate.size*depth-2*margin;
      if(fit<1&&gate.rect.edgeDir&&Math.abs(depth-season7GateAcross)<.001&&
        !site.rect.vertex&&season7IsPointFacility(site.cell)&&room>=Math.min(16,cellSize*.58)&&
        Math.abs(horizontal?dx:dy)<.01&&(site.bank===gate.key||Math.abs(distance-cellSize/2)<.01)){
        const extent=site.size*(horizontal?site.heightRatio:site.widthRatio);
        gate.limit=Math.min(gate.limit,1);
        site.limit=Math.min(site.limit,room/extent);
      }else{
        a.limit=Math.min(a.limit,fit);
        b.limit=Math.min(b.limit,fit);
      }
      if(season7LargeFacilities){
        const largeFit=season7MarkerPairFit(a,b,dx,dy,margin,a.largeSize,b.largeSize);
        a.largeLimit=Math.min(a.largeLimit,largeFit);
        b.largeLimit=Math.min(b.largeLimit,largeFit);
      }
    }
  }
  for(const marker of markers){
    const large=season7LargeFacilities&&marker.largeLimit>=1;
    const limit=Math.max(.04,large?marker.largeLimit:marker.limit);
    const base=large?marker.largeSize:marker.size;
    const requested=Math.min(1,limit)*marker.percent/100;
    marker.scaleLimited=requested>limit;
    marker.size=base*Math.min(limit,requested);
  }
}
// A small-scale diagram needs room for two distinct banks. Try nearby
// positions on the same side of the water, keeping the gate fixed.
// Use nominal sizes so adjusting one facility never moves its neighbours.
function season7OverviewPosts(markers,gate,pair,cs,overview,origin){
  const slope=Math.sign(Math.sin(2*gate.angle))||1;
  const posts=pair.filter(p=>p.cell.poi==='outpost'||p.cell.poi==='outpost_faction');
  if(!posts.length||posts.length>2)return false;
  const axis=p=>(p.cx-gate.cx)-slope*(p.cy-gate.cy);
  posts.sort((a,b)=>axis(a)-axis(b));
  if(posts.length===2&&axis(posts[0])*axis(posts[1])>0)return false;
  const nearby=markers.filter(m=>!posts.includes(m)&&Math.abs(m.cx-gate.cx)<cs*3&&Math.abs(m.cy-gate.cy)<cs*3);
  const small=Math.min(1,Math.max(0,(32-overview)/16));
  const desired=cs*(.75+small*.20);
  // Rank candidates in cell units and keep the first symmetric solution
  // when browser rounding produces near-identical scores during zooming.
  const gap=cs*.035;
  // Keep the local crest legible at phone scale, without changing the water.
  gate.size=cs*(.72+small*.39);
  gate.largeSize=gate.size*1.06;
  // At a junction the crystal can touch the middle of the bridge. Give its
  // glyph room along the same bank, but never cover another fixed symbol.
  for(const crystal of nearby){
    if(!crystal.rect.vertex||crystal.cell.poi!=='season7_crystal')continue;
    const dx=crystal.cx-gate.cx,dy=crystal.cy-gate.cy;
    if(Math.abs(Math.abs(dx)-cs/2)>.01||Math.abs(Math.abs(dy)-cs/2)>.01)continue;
    const originX=crystal.cx,originY=crystal.cy;
    let score=-Infinity;
    const step=.22+small*.16;
    for(const [sx,sy] of [[0,0],[0,step],[step,0],[step*.64,step*.64],[-step*.5,step],[step,-step*.5],
      [step*1.25,0],[0,step*1.25],[step*.85,step*.85]]){
      const x=originX+sx*Math.sign(dx)*cs,y=originY+sy*Math.sign(dy)*cs;
      if(Math.min(x-origin[0],y-origin[1],origin[0]+cs*GRID-x,origin[1]+cs*GRID-y)<cs*.4)continue;
      let fit=1;
      for(const m of nearby){
        if(m===crystal)continue;
        fit=Math.min(fit,season7MarkerPairFit(crystal,m,m.cx-x,m.cy-y,gap*2,crystal.size,m.size));
      }
      const value=fit-.18*Math.hypot(sx,sy);
      if(value>score+1e-6){score=value;crystal.cx=x;crystal.cy=y;}
    }
    crystal.displaced=crystal.cx!==originX||crystal.cy!==originY;
  }
  const choices=[[.60,.40],[.72,.30],[.84,.17],[.96,.05],[.48,.53],[.36,.67],[.18,.86],
    [1.12,0],[1.04,.29],[.24,1.02],[.52,.22],[.32,.43],[.45,.13],[.32,.24],[.08,1.12]];
  for(const post of posts){
    const dir=posts.length===1?(Math.sign(axis(post))||1):(post===posts[0]?-1:1);
    let best=-Infinity,point=null;
    for(const [dx,dy] of choices){
      const x=gate.cx+dir*cs*(dx+small*.14),y=gate.cy-dir*slope*cs*(dy+small*.11);
      const edge=Math.min(x-origin[0],y-origin[1],origin[0]+cs*GRID-x,origin[1]+cs*GRID-y);
      let fit=Math.min(1,edge*2/desired);
      for(const m of nearby){
        const margin=gap+.03*(desired+m.size);
        fit=Math.min(fit,season7MarkerPairFit(post,m,m.cx-x,m.cy-y,margin,desired,m.size));
      }
      const score=fit-.13*Math.hypot(x-post.cx,y-post.cy)/cs;
      if(score>best+1e-6){best=score;point=[x,y];}
    }
    [post.cx,post.cy]=point;
    post.displaced=true;
    post.size=desired;
    post.largeSize=desired*1.12;
    post.crossing=gate.crossing=gate.key;
    nearby.push(post);
  }
  return true;
}
function season7BankClearance(markers,cellSize,origin){
  // Make room for a building directly against a straight gate, only when
  // the clear part of its own tile can take the entire symbol.
  for(const gate of markers){
    if(!gate.rect.edgeDir)continue;
    const horizontal=gate.rect.edgeDir==='h';
    const depth=horizontal?gate.heightRatio:gate.widthRatio;
    if(Math.abs(depth-season7GateAcross)>.001)continue;
    for(const post of markers){
      if(post.rect.vertex||!season7IsPointFacility(post.cell))continue;
      const dx=post.cx-gate.cx,dy=post.cy-gate.cy;
      if(Math.abs(horizontal?dx:dy)>.01||Math.abs(Math.abs(horizontal?dy:dx)-cellSize/2)>.01)continue;
      // If there is room along the canal, retain a readable span even when
      // both banks are occupied. The same transform is used for hit testing.
      if(horizontal&&!gate.stretch&&cellSize<24&&
        Math.min(gate.cx-origin[0],origin[0]+cellSize*GRID-gate.cx)>cellSize*1.2&&
        !markers.some(m=>m!==gate&&Math.abs(m.cx-gate.cx)<cellSize*1.55&&Math.abs(m.cy-gate.cy)<cellSize*.48)){
        gate.stretch=Math.min(1.5,24/cellSize);
        gate.along*=gate.stretch;gate.widthRatio*=gate.stretch;
      }
      // A second post in the next row can block the first candidate on
      // narrow screens. Try smaller steps before reducing either symbol.
      for(const step of [.38,.30,.22,.14]){
        const x=post.cx+dx*step,y=post.cy+dy*step;
        const proposed=season7MarkerBox({...post,cx:x,cy:y});
        if(proposed.x<origin[0]||proposed.y<origin[1]||proposed.x+proposed.w>origin[0]+cellSize*GRID||
            proposed.y+proposed.h>origin[1]+cellSize*GRID)continue;
        if(markers.some(m=>m!==gate&&m!==post&&season7BoxesOverlap(proposed,season7MarkerBox(m),cellSize*.015)))continue;
        post.cx=x;post.cy=y;post.displaced=true;post.bank=gate.key;
        break;
      }
    }
  }
}
function alignSeason7Crossings(markers,cellSize,overview,origin,compact){
  const sites=new Map();
  if(compact)season7BankClearance(markers,cellSize,origin);
  if(overview<30){
    // Allow the end towers of a pair of adjacent gates to extend into clear
    // water. Keep the label centre over the same grid edge.
    const gaps=markers.filter(m=>m.rect.edgeDir==='h'&&!m.angle);
    for(const a of gaps){
      const b=gaps.find(m=>Math.abs(m.cy-a.cy)<.01&&Math.abs(m.cx-a.cx-cellSize)<.01);
      if(!b||a.displaced||b.displaced)continue;
      const shift=cellSize*Math.min(.26,(30-overview)*.02);
      if(a.cx-origin[0]<cellSize||b.cx+cellSize>origin[0]+cellSize*GRID)continue;
      if(markers.some(m=>m!==a&&m!==b&&Math.abs(m.cy-a.cy)<cellSize*.8&&
        m.cx>a.cx-cellSize*1.52&&m.cx<b.cx+cellSize*1.52))continue;
      a.cx-=shift;b.cx+=shift;a.displaced=b.displaced=true;
    }
  }
  const crystals=markers.filter(m=>m.cell.poi==='season7_crystal'&&m.rect.vertex);
  for(const marker of markers){
    if(marker.rect.vertex||!season7IsPointFacility(marker.cell))continue;
    const tile=marker.key.split(',').slice(0,2).join(',');
    if(!sites.has(tile))sites.set(tile,[]);
    sites.get(tile).push(marker);
  }
  for(const gate of markers){
    if(gate.cell.poi!=='gate')continue;
    const segment=season7GateSegment(gate.cell);
    if(!segment)continue;
    const {start,end}=segment;
    const tile=Math.min(start[0],end[0])+','+Math.min(start[1],end[1]);
    const pair=sites.get(tile);
    if(!pair)continue;
    if(compact&&season7OverviewPosts(markers,gate,pair,cellSize,overview,origin))continue;
    // Adding a diagonal after a building would put the gate on its exact center.
    // Use the clearer bank for the symbol only, without changing the draft.
    const centered=pair.find(m=>Math.hypot(m.cx-gate.cx,m.cy-gate.cy)<cellSize*.1);
    if(centered){
      const clearance=side=>Math.min(cellSize,...pair.filter(m=>m!==centered)
        .map(m=>Math.hypot(m.cx-gate.cx-side*cellSize*.36,m.cy-gate.cy)));
      const left=clearance(-1),right=clearance(1);
      const side=left===right?(centered.cell.poi==='outpost_faction'?-1:1):left>right?-1:1;
      centered.cx=gate.cx+side*cellSize*.36;
      centered.cy=gate.cy;
      centered.displaced=true;
    }
    // A free offset can be almost on top of a corner crystal. Keep the
    // junction anchored and move only the displayed post along its bank.
    for(const post of pair){
      if(!['outpost','outpost_faction'].includes(post.cell.poi))continue;
      if(crystals.some(m=>Math.max(Math.abs(m.cx-post.cx),Math.abs(m.cy-post.cy))<cellSize*.38)){
        const horizontal=Math.abs(post.cx-gate.cx)>=Math.abs(post.cy-gate.cy);
        const x=horizontal?post.cx:gate.cx,y=horizontal?gate.cy:post.cy;
        if(pair.some(other=>other!==post&&Math.hypot(x-other.cx,y-other.cy)<cellSize*.29))continue;
        post.cx=x;post.cy=y;
        post.displaced=true;
      }
    }
    if(pair.length!==2||pair.some(post=>!['outpost','outpost_faction'].includes(post.cell.poi)||
      Math.abs(post.cy-gate.cy)>cellSize*.23))continue;
    const [a,b]=pair.sort((a,b)=>a.cx-b.cx);
    const bank=cellSize*.27;
    if(a.cx>gate.cx-bank||b.cx<gate.cx+bank)continue;
    a.cy=b.cy=gate.cy;
    for(const m of [a,gate,b]){
      m.crossing=gate.key;
      // Share the row between the gate and two posts. The junction crystal
      // keeps its normal dimensions until the actual shapes touch.
      const isGate=m===gate;
      m.size=Math.min(m.size,cellSize*(isGate ? .31 : .42));
      m.largeSize=Math.min(m.largeSize,cellSize*(isGate ? .34 : .45));
    }
  }
}
// Return the symbols to their detailed locations progressively. A single
// zoom step should not flip a crossing between two unrelated layouts.
function season7PositionSites(markers,cellSize,textScale,origin){
  const overview=textScale===1?cellSize:768/GRID;
  const blend=clamp((overview-46)/64,0,1);
  const detail=blend>0&&blend<1?markers.map(m=>({...m})):null;
  alignSeason7Crossings(markers,cellSize,overview,origin,blend<1);
  if(!detail)return;
  alignSeason7Crossings(detail,cellSize,overview,origin,false);
  markers.forEach((m,i)=>{
    for(const field of ['cx','cy','size','largeSize'])m[field]+=(detail[i][field]-m[field])*blend;
    if(detail[i].displaced)m.displaced=true;
  });
}
// Reuse collision layout across panning, hover and hit tests. Export has
// its own origin and scale. Cell edits and size previews invalidate the layout.
let season7Layout=null;
function season7WorldMarkers(transform,cellSize,textScale=1){
  const screen=transform===toScreen&&textScale===1;
  const preview=screen?season7FacilityScalePreview:null;
  const [left,top]=transform(0,0);
  const signature=screen?JSON.stringify([cellSize,season7LargeFacilities,preview,S.cells]):null;
  if(screen&&season7Layout?.signature===signature){
    const {markers,x,y}=season7Layout;
    const dx=left-x,dy=top-y;
    for(const m of markers){
      m.cell=S.cells[m.key];
      if(!dx&&!dy)continue;
      m.cx+=dx;m.cy+=dy;m.rect.x+=dx;m.rect.y+=dy;
      const label=m.gateTag||m.nameplate;
      if(label){label.x+=dx;label.y+=dy;}
    }
    season7Layout.x=left;season7Layout.y=top;
    return markers;
  }
  const markers=[];
  for(const [key,cell] of Object.entries(S.cells)){
    if(!cell.poi)continue;
    const [gx,gy]=key.split(',').map(Number),rect=nodeRect(cell,gx,gy,cellSize,transform);
    const gate=cell.poi==='gate',outpost=cell.poi==='outpost'||cell.poi==='outpost_faction';
    const angle=gate?rect.rotation||0:0;
    const percent=preview?.key===key?preview.percent:season7FacilityScalePercent(cell);
    const minimum=gate?Math.min(17,cellSize*.88):outpost?Math.min(16,cellSize):0;
    const size=Math.max(minimum,season7FacilitySize(cell,rect.w,rect.h,false,cellSize));
    const largeSize=season7LargeFacilities?Math.max(size,season7FacilitySize(cell,rect.w,rect.h,true,cellSize)):size;
    const [widthRatio,heightRatio]=gate?season7GateBounds(angle):outpost?season7OutpostBounds:
      cell.poi==='season7_crystal'?[.86,.86]:[1,1];
    // A manual rotation may turn the long side across a straight waterway.
    // Keep the centers of both adjoining tiles clear, even with no facilities yet.
    const acrossEdge=rect.edgeDir==='h'?heightRatio:rect.edgeDir==='v'?widthRatio:0;
    const maxSize=acrossEdge?cellSize*.82/acrossEdge:Infinity;
    markers.push({key,cell,rect,cx:rect.x+rect.w/2,cy:rect.y+rect.h/2,size,largeSize,percent,
      limit:Math.min(1.5,maxSize/size),largeLimit:Math.min(1.5,maxSize/largeSize),angle,along:gate?season7GateAlong:widthRatio,
      across:gate?season7GateAcross:heightRatio,widthRatio,heightRatio});
  }
  season7PositionSites(markers,cellSize,textScale,[left,top]);
  fitSeason7Markers(markers,cellSize);
  arrangeSeason7Names(markers,cellSize,textScale,transform(0,0));
  arrangeSeason7Gates(markers,cellSize,textScale);
  if(screen)season7Layout={markers,x:left,y:top,signature};
  return markers;
}
function drawSeason7Node(target,cell,cx,cy,size,rotation,nameplate,stretch=1){
  const owner=S.allies.find(a=>a.id===cell.ally);
  const natural=['gate','outpost','outpost_faction','supreme','season7_crystal'].includes(cell.poi);
  target.save();
  target.translate(cx,cy);
  if(!natural){
    target.fillStyle='#29382d';target.strokeStyle=owner?.color||'#83907b';target.lineWidth=season7MarkerStroke(size)*.72;
    roundRectPath(target,-size/2,-size/2,size,size,size*.13);target.fill();target.stroke();
  }
  target.rotate(rotation);
  target.scale(size*stretch/23,size/23);
  const gateColor=cell.poi==='gate'?gateVariant(cell.sub||'').edge:'';
  drawSeason7Symbol(target,cell.poi,cell.sub,owner?.color,gateColor);
  target.restore();
  drawSeason7Level(target,cell,cx,cy,size,nameplate);
}
function drawSeason7Level(target,cell,cx,cy,size,nameplate){
  if(!nameplate&&(cell.poi==='outpost_faction'||SEASON7_PLACEMENT_LEVELS[cell.poi]?.length)&&size>=8){
    const natural=['outpost','outpost_faction','season7_crystal'].includes(cell.poi);
    const compact=size<29;
    const label=compact?String(cell.lvl||POI_BY[cell.poi].lvlBase):markerLevelText(cell);
    const font=Math.max(6,Math.min(64,size*(compact ? .39 : .33)));
    const width=Math.min(size*.73,font*(label.length*.62+.36)),height=font*1.16;
    const x=cx+size*(natural ? .43 : .46)-width/2,y=cy+size*(natural ? .45 : .46)-height/2;
    target.save();
    target.fillStyle='#18251eef';
    roundRectPath(target,x-width/2,y-height/2,width,height,height*.22);target.fill();
    target.font='800 '+font+'px "Pretendard Variable",Pretendard,Arial,sans-serif';
    target.textAlign='center';target.textBaseline='middle';target.fillStyle='#ffdf99';
    target.fillText(label,x,y+font*.045,width*.88);
    target.restore();
  }
}
// Rasterize repeated artwork once. Keep level badges and gate names sharp
// at the current zoom, and render original paths for large icons and PNGs.
const season7Sprites=new Map();
function drawSeason7ScreenIcon(marker){
  const {cell,cx,cy,size,nameplate}=marker;
  const owner=S.allies.find(a=>a.id===cell.ally);
  const key=[cell.poi,cell.sub,owner?.color].join('/');
  let sprite=season7Sprites.get(key);
  if(!sprite){
    if(season7Sprites.size>=96)season7Sprites.clear();
    sprite=document.createElement('canvas');
    sprite.width=sprite.height=144;
    drawSeason7Node(sprite.getContext('2d'),cell,72,72,128,0,true);
    season7Sprites.set(key,sprite);
  }
  const side=size*144/128;
  ctx.drawImage(sprite,cx-side/2,cy-side/2,side,side);
  drawSeason7Level(ctx,cell,cx,cy,size,nameplate);
}
function drawSeason7WorldMarkers(target,transform,cellSize,textScale=1){
  const markers=season7WorldMarkers(transform,cellSize,textScale);
  const visible=target!==ctx?markers:markers.filter(m=>{
    const pad=Math.max(m.size,m.rect.w,m.rect.h)+6;
    return m.cx+pad>=0&&m.cy+pad>=0&&m.cx-pad<=W&&m.cy-pad<=H;
  });
  for(const {cell,rect} of visible){
    if(rect.footprintW>1||rect.footprintH>1)drawFootprintGuide(target,cell,rect.x,rect.y,rect.w,rect.h);
  }
  const smoothing=target.imageSmoothingQuality;
  if(target===ctx)target.imageSmoothingQuality='high';
  for(const marker of visible){
    const {cell,rect,cx,cy,size,nameplate}=marker;
    if(target===ctx&&size<=64&&['outpost','outpost_faction','market','season7_crystal'].includes(cell.poi)){
      drawSeason7ScreenIcon(marker);
    }else drawSeason7Node(target,cell,cx,cy,size,rect.rotation,nameplate,marker.stretch);
  }
  if(target===ctx)target.imageSmoothingQuality=smoothing;
  return markers;
}
function season7BoxesOverlap(a,b,padding){
  return a.x<b.x+b.w+padding&&a.x+a.w>b.x-padding&&a.y<b.y+b.h+padding&&a.y+a.h>b.y-padding;
}
const season7GateWords={분:'분쟁',격:'격전',원:'원정',금:'금지'};
function season7MarkerBox({cx,cy,size,widthRatio,heightRatio}){
  const w=size*widthRatio,h=size*heightRatio;
  return {x:cx-w/2,y:cy-h/2,w,h};
}
function season7GateFont(px){
  return '800 '+px+'px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic",Arial,sans-serif';
}
// Lay out the plaque in bridge coordinates. Screen bounds are kept separately
// for selection and surrounding labels. Both slopes always read left-to-right.
function season7GateFace(marker,unit,large){
  const {cell,size,angle}=marker;
  const variant=gateVariant(cell.sub||'');
  const camp=['I','II','III'].includes(variant.code);
  const short=camp?'진영 '+variant.code:season7GateWords[variant.code]||'관문';
  const slope=Math.sin(2*angle),vertical=Math.abs(Math.sin(angle))>.99;
  const tilt=Math.abs(slope)>.5?Math.sign(slope)*Math.PI/4:0;
  const font=(large?16:14)*unit;
  const span=size*(vertical?1.54:1.33)*(marker.stretch||1);
  const full=cell.sub&&size>80*unit&&ctx.measureText(cell.sub).width+6*unit<=span;
  const text=full?cell.sub:short;
  const w=Math.min(span,ctx.measureText(text).width+5*unit);
  const h=Math.min(font+2*unit,size*(vertical ? .95 : tilt ? .69 : .81));
  return {text,font,unit,variant,w,h,tilt};
}
function arrangeSeason7Gates(markers,cellSize,textScale){
  const gates=markers.filter(m=>m.cell.poi==='gate');
  if(!gates.length)return;
  const unit=textScale===1?1:cellSize*GRID/768;
  const large=season7LargeFacilities;
  const bounds=markers.map(season7MarkerBox);
  ctx.save();ctx.font=season7GateFont((large?16:14)*unit);
  for(const gate of gates){
    const {cx,cy}=gate,tag=season7GateFace(gate,unit,large);
    let faceW=tag.w,faceH=tag.h;
    // The diagonal plaque fits within the armour. The upright crossing has
    // a horizontal lintel, so limit that crosspiece to the clear gap.
    if(!tag.tilt&&Math.abs(Math.sin(gate.angle))>.99){
      const gap=Math.min(unit,cellSize*.03);
      for(let i=0;i<markers.length;i++){
        if(markers[i]===gate)continue;
        const b=bounds[i],dx=Math.abs(markers[i].cx-cx),dy=Math.abs(markers[i].cy-cy);
        if(2*(dy-gap)>b.h+faceH)continue;
        const free=2*(dx-gap)-b.w;
        faceW=Math.min(faceW,Math.max(gate.size*.8,free));
      }
    }
    const w=tag.tilt?(faceW+faceH)*Math.SQRT1_2:faceW;
    const h=tag.tilt?w:faceH;
    gate.gateTag={...tag,x:cx-w/2,y:cy-h/2,w,h,faceW,faceH};
  }
  ctx.restore();
}
function drawSeason7GateInscription(target,marker,textScale){
  const {cx,cy}=marker;
  let tag=marker.gateTag;
  if(!tag){
    const unit=Math.max(.85,textScale);
    ctx.save();ctx.font=season7GateFont(14*unit);
    tag=season7GateFace(marker,unit,false);
    ctx.restore();
  }
  const {text,unit,variant,tilt,faceW:w=tag.w,faceH:h=tag.h}=tag;
  const font=Math.min(tag.font,h*.94);
  const rim=Math.min(unit,h*.071,w*.04);
  target.save();
  target.translate(cx,cy);
  if(tilt)target.rotate(tilt);
  roundRectPath(target,-w/2,-h/2,w,h,Math.min(2*unit,h*.16));
  target.fillStyle='#101d1b';target.fill();
  target.fillStyle=variant.fill;target.globalAlpha=.36;target.fill();target.globalAlpha=1;
  target.lineWidth=rim;target.strokeStyle=variant.edge;target.stroke();
  target.font=season7GateFont(font);
  target.textAlign='center';target.textBaseline='middle';target.fillStyle='#fffdf4';
  target.fillText(text,0,font*.035,w-rim*2.6);
  target.restore();
}
function arrangeSeason7Names(markers,cellSize,textScale,[left,top]){
  if(cellSize<126*textScale)return;
  const occupied=markers.map(season7MarkerBox),edge=cellSize*GRID;
  const rowHalfHeight=new Map();
  for(const m of markers){
    if(m.crossing)rowHalfHeight.set(m.crossing,Math.max(rowHalfHeight.get(m.crossing)||0,m.size*m.heightRatio/2));
  }
  const gap=Math.min(2*textScale,cellSize*.038);
  const free=box=>!occupied.some(other=>season7BoxesOverlap(box,other,gap*.45));
  const labelRows=new Map();
  for(const marker of markers){
    const {cell,cx,cy}=marker;
    if(!['outpost','outpost_faction','season7_crystal','market','fort'].includes(cell.poi)||marker.size<20*textScale)continue;
    const text=POI_BY[cell.poi].short,level=cell.lvl||POI_BY[cell.poi].lvlBase;
    const font=Math.min(12*textScale,cellSize*(marker.crossing ? .076 : .085)),h=font*1.46;
    const letters=Array.from(text).reduce((n,c)=>n+(c===' ' ? .32 : 1),0);
    const w=font*(letters+2.1),x=clamp(cx-w/2,left,left+edge-w);
    const half=rowHalfHeight.get(marker.crossing)??marker.size*marker.heightRatio/2;
    const key=marker.crossing||marker.key;
    if(!labelRows.has(key))labelRows.set(key,[]);
    labelRows.get(key).push({marker,x,w,h,text,font,level,above:cy-half-gap-h,below:cy+half+gap});
  }
  // Select a common clear side for both posts, including a corner crystal.
  for(const row of labelRows.values()){
    for(const side of ['below','above']){
      const boxes=row.map(({x,w,h,text,font,level,...item})=>({x,y:item[side],w,h,text,font,level}));
      if(boxes.some((box,i)=>box.y<top||box.y+box.h>top+edge||!free(box)||
        boxes.slice(0,i).some(other=>season7BoxesOverlap(box,other,gap*.45))))continue;
      row.forEach(({marker},i)=>{marker.nameplate=boxes[i];});
      occupied.push(...boxes);
      break;
    }
  }
}
function drawSeason7Names(target,markers,textScale=1){
  target.save();
  target.textAlign='center';target.textBaseline='middle';
  for(const marker of markers){
    if(marker.cell.poi==='gate'){
      if(target===ctx&&(marker.cx+marker.size<0||marker.cy+marker.size<0||marker.cx-marker.size>W||marker.cy-marker.size>H))continue;
      drawSeason7GateInscription(target,marker,textScale);
      continue;
    }
    if(!marker.nameplate)continue;
    const {text,font,level,x,y,w,h}=marker.nameplate;
    target.fillStyle='#17231ef5';
    roundRectPath(target,x,y,w,h,h*.24);target.fill();
    target.font='750 '+font+'px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif';
    const inset=font*1.37;
    target.beginPath();target.moveTo(x,y);target.lineTo(x+inset,y);
    target.lineTo(x+inset,y+h*.86);target.lineTo(x+inset/2,y+h*1.1);target.lineTo(x,y+h*.86);target.closePath();
    target.fillStyle='#b66022';target.fill();
    target.strokeStyle='#ffd67e';target.lineWidth=font*.12;target.stroke();
    target.fillStyle='#fff4d2';target.fillText(String(level),x+inset/2,y+h*.49,inset*.8);
    target.fillStyle='#fff9ea';target.fillText(text,x+(w+inset)/2,y+h*.51,w-inset-font*.38);
  }
  target.restore();
}
function drawSeason7SiteLabels(markers,cellSize){
  drawSeason7Names(ctx,markers);
  if(!selKey&&!hoverKey)return;
  const bounds=markers.map(season7MarkerBox);
  for(const {nameplate,gateTag} of markers)if(nameplate||gateTag)bounds.push(nameplate||gateTag);
  for(const key of new Set([selKey,hoverKey])){
    const index=markers.findIndex(marker=>marker.key===key);
    if(index<0)continue;
    const {cell,cx,cy,rect}=markers[index],plate=bounds[index],text=siteLabel(cell);
    if(cell.poi==='gate'||markers[index].nameplate||cellSize<=18)continue;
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
    const selected=siteMarkers.find(marker=>marker.key===selKey&&(marker.cell.poi==='gate'||marker.cell.offset||marker.displaced));
    if(selected){
      const {cx,cy,size,widthRatio,heightRatio,gateTag}=selected;
      const w=Math.max(size*widthRatio,gateTag?.w||0)+4,h=Math.max(size*heightRatio,gateTag?.h||0)+4;
      ctx.save();ctx.strokeStyle=var_gold();ctx.lineWidth=1.25;
      ctx.translate(cx,cy);
      if(gateTag?.tilt){
        ctx.rotate(gateTag.tilt);
        const sw=selected.along*size+4,sh=selected.across*size+4;
        roundRectPath(ctx,-sw/2,-sh/2,sw,sh,3);
      }else roundRectPath(ctx,-w/2,-h/2,w,h,2);
      ctx.stroke();ctx.restore();
    }else{
${original}
    }`);
    // A tap on the name selects its gate. Only the symbol itself can start a
    // drag or receive an edit, so the name never blocks placing a neighbor.
    replace(/hitKey=siteAtScreen\(sx,sy\)/,'hitKey=siteAtScreen(sx,sy,false,tool==="select")');
    replace(/function siteAtScreen\(sx,sy\)\{[\s\S]*?\n\}(?=\nfunction placePoiAt)/, `function siteAtScreen(sx,sy,visibleOnly=false,selectTags=false){
  let best=null,distance=Infinity;
  const cellSize=CELL*S.view.scale;
  const markers=season7WorldMarkers(toScreen,cellSize);
  if(selectTags){
    for(const {key,gateTag:t,rect,cx,cy} of markers){
      if(!t||rect.edgeDir&&Math.abs(rect.edgeDir==='h'?sy-cy:sx-cx)>cellSize*.43)continue;
      const dx=sx-cx,dy=sy-cy,co=Math.cos(t.tilt),si=Math.sin(t.tilt);
      if(Math.abs(dx*co+dy*si)<=t.faceW/2&&Math.abs(dy*co-dx*si)<=t.faceH/2)return key;
    }
  }
  for(const {key,cell,rect,cx,cy,size,angle,along,across,nameplate,stretch=1} of markers){
    const gate=cell.poi==='gate';
    const dx=sx-cx,dy=sy-cy,cosine=Math.cos(angle),sine=Math.sin(angle);
    if(gate&&rect.edgeDir&&Math.abs(rect.edgeDir==='h'?dy:dx)>cellSize*.43)continue;
    const x=dx*cosine+dy*sine,y=dy*cosine-dx*sine;
    const width=visibleOnly?size*along:Math.max(gate?10:rect.w,size*along);
    const height=visibleOnly?size*across:Math.max(gate?10:rect.h,size*across);
    const pad=visibleOnly?Math.min(3,Math.max(1,size*.08)):gate?Math.max(1,size*.08):5;
    if(nameplate&&sx>=nameplate.x&&sx<=nameplate.x+nameplate.w&&sy>=nameplate.y&&sy<=nameplate.y+nameplate.h)return key;
    if(Math.abs(x)>width/2+pad||Math.abs(y)>height/2+pad)continue;
    if(gate&&!season7GateHit(x/stretch,y,size,pad))continue;
    const delta=Math.hypot(dx,dy);
    if(delta<distance){best=key;distance=delta;}
  }
  return best;
}`);
    replace(/(drawGateMountainConnectors\(c,T,scale\);)\s*for\(const k in S\.cells\)\{[\s\S]*?\n  \}(?=\n  for\(const a of S\.arrows\)drawWorldArrow\(c,a,T)/,
      '$1\n  const siteMarkers=drawSeason7WorldMarkers(c,T,cs,scale*.65);');
    replace(/drawWorldLabels\(c,T,scale,null\);/,
      '$&\n  drawSeason7Names(c,siteMarkers,scale*.65);');
    replace(/c\.fillText\("격자 20×20[^"\n]+",18,oc\.height-16\);/,
      'c.fillText("시즌 7 / 213 전략지도 / 20×20 구역",18,oc.height-16);');
  }

  window.Season7FacilityView = {adapt, icon};
})();
