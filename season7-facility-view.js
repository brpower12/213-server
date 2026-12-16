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
  if(cell.poi==='gate')return base*(large ? 1.26 : 1.05);
  // Normalize the painted silhouettes, including the market's outer frame.
  const symbol=cellSize*(large ? .74 : .64);
  if(cell.poi==='outpost'||cell.poi==='outpost_faction')return symbol/season7OutpostBounds[1];
  if(cell.poi==='market')return symbol*.97;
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
  if(marker.cell.poi==='gate')return season7GateBounds(marker.angle-angle);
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
      if(fit<1&&gate.rect.edgeDir&&Math.abs(depth-season7GateAcross)<.001&&
        !site.rect.vertex&&season7IsPointFacility(site.cell)&&
        Math.abs(horizontal?dx:dy)<.01&&Math.abs(Math.abs(horizontal?dy:dx)-cellSize/2)<.01){
        const room=cellSize-gate.size*depth-2*margin;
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
// A diagonal crossing with two flanking outposts reads as a single row. Keep
// the saved offsets and the water anchor unchanged. Other layouts stay freeform.
function alignSeason7Crossings(markers,cellSize){
  const sites=new Map();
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
    if(a.cx>gate.cx-cellSize*.27||b.cx<gate.cx+cellSize*.27)continue;
    a.cy=b.cy=gate.cy;
    for(const m of [a,gate,b]){
      m.crossing=gate.key;
      // Share the row between the gate and two posts. The junction crystal
      // keeps its normal dimensions until the actual shapes touch.
      m.size=Math.min(m.size,cellSize*(m===gate ? .28 : .4));
      m.largeSize=Math.min(m.largeSize,cellSize*(m===gate ? .32 : .44));
    }
  }
}
function season7WorldMarkers(transform,cellSize,textScale=1,withGateTags=true){
  const markers=[];
  const preview=textScale===1?season7FacilityScalePreview:null;
  for(const [key,cell] of Object.entries(S.cells)){
    if(!cell.poi)continue;
    const [gx,gy]=key.split(',').map(Number),rect=nodeRect(cell,gx,gy,cellSize,transform);
    const gate=cell.poi==='gate',outpost=cell.poi==='outpost'||cell.poi==='outpost_faction';
    const angle=gate?rect.rotation||0:0;
    const percent=preview?.key===key?preview.percent:season7FacilityScalePercent(cell);
    const size=season7FacilitySize(cell,rect.w,rect.h,false,cellSize);
    const largeSize=season7LargeFacilities?season7FacilitySize(cell,rect.w,rect.h,true,cellSize):size;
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
  alignSeason7Crossings(markers,cellSize);
  fitSeason7Markers(markers,cellSize);
  arrangeSeason7Names(markers,cellSize,textScale,transform(0,0));
  if(withGateTags)arrangeSeason7Gates(markers,cellSize,textScale,transform);
  return markers;
}
function drawSeason7Node(target,cell,cx,cy,size,rotation,nameplate){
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
  if(!nameplate&&(cell.poi==='outpost_faction'||SEASON7_PLACEMENT_LEVELS[cell.poi]?.length)&&size>=8){
    const compact=size<22;
    const label=compact?String(cell.lvl||POI_BY[cell.poi].lvlBase):markerLevelText(cell);
    const font=Math.max(6,Math.min(64,size*(compact ? .43 : .33)));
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
  for(const {cell,rect,cx,cy,size,nameplate} of markers)drawSeason7Node(target,cell,cx,cy,size,rect.rotation,nameplate);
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
function season7GateCaption(marker,font,unit,padding=unit){
  const {cell,size,angle}=marker;
  const variant=gateVariant(cell.sub||'');
  const camp=['I','II','III'].includes(variant.code);
  const short=camp?'진영 '+variant.code:season7GateWords[variant.code]||'관문';
  const diagonal=Math.abs(Math.sin(2*angle))>.5,vertical=Math.abs(Math.sin(angle))>.99;
  const span=size*(diagonal ? 1.48 : vertical ? 1.97 : 1.12);
  const full=cell.sub&&size>80*unit&&ctx.measureText(cell.sub).width+7*unit<=span;
  const text=full?cell.sub:short;
  const w=ctx.measureText(text).width+6*padding,h=font+5*padding;
  const inline=w<=span&&h<=size*(vertical ? 1.1 : .78);
  return {text,font,w,h,unit,variant,inline,vertical};
}
// Reserve a single row for neighboring gates before placing either caption.
// At phone widths the two names together can be wider than their two tiles.
function season7GateRowOffsets(tags,left,right,gap){
  const rows=tags.filter(t=>!t.tag.inline&&!t.tag.vertical)
    .sort((a,b)=>a.gate.cy-b.gate.cy||a.gate.cx-b.gate.cx);
  for(let i=0;i<rows.length;){
    const first=rows[i];
    let width=first.tag.w,j=i+1;
    while(j<rows.length){
      const a=rows[j-1],b=rows[j];
      if(b.gate.cy!==a.gate.cy||b.gate.cx-a.gate.cx>=(a.tag.w+b.tag.w)/2+gap)break;
      width+=gap+b.tag.w;j++;
    }
    if(j>i+1&&width<=right-left){
      let x=clamp((first.gate.cx+rows[j-1].gate.cx-width)/2,left,right-width);
      for(const item of rows.slice(i,j)){
        const offset=x+item.tag.w/2-item.gate.cx;
        if(Math.abs(offset)<item.tag.w)item.offset=offset;
        x+=item.tag.w+gap;
      }
    }
    i=j;
  }
}
// Gates need a legible name even when their symbol shares a tile with two
// outposts. Fit the lettering independently, after all facility sizes are final.
function arrangeSeason7Gates(markers,cellSize,textScale,transform){
  const gates=markers.filter(m=>m.cell.poi==='gate');
  if(!gates.length)return;
  const output=textScale!==1;
  // Give a full-resolution PNG the same label proportions as a 768px board.
  const unit=output?cellSize*GRID/768:1;
  const font=(clamp(Math.round(10+cellSize/unit*.11),12,14)+(season7LargeFacilities?2:0))*unit;
  // On very short screens trim padding before sacrificing letter size.
  const padding=cellSize<14*unit ? .4*unit : unit;
  const gap=Math.max(1.25*unit,2*padding);
  const [left,top]=transform(0,0),edge=cellSize*GRID;
  const xMin=output?left:Math.max(left,0),xMax=output?left+edge:Math.min(left+edge,W);
  const yMin=output?top:Math.max(top,0),yMax=output?top+edge:Math.min(top+edge,H);
  const occupied=[];
  for(const marker of markers){
    occupied.push({...season7MarkerBox(marker),marker});
    if(marker.nameplate)occupied.push(marker.nameplate);
  }
  for(const label of S.worldLabels||[])occupied.push(worldLabelMetrics(ctx,label,transform,cellSize/CELL));
  const tags=[];
  ctx.save();ctx.font=season7GateFont(font);
  for(const gate of gates){
    const shape=season7MarkerBox(gate);
    if(shape.x+shape.w<xMin||shape.x>xMax||shape.y+shape.h<yMin||shape.y>yMax)continue;
    tags.push({gate,shape,tag:season7GateCaption(gate,font,unit,padding),offset:0});
  }
  ctx.restore();
  season7GateRowOffsets(tags,xMin+unit,xMax-unit,2*unit);
  for(const {gate,shape,tag,offset} of tags){
    const {cx,cy}=gate;
    const {w,h,vertical,inline}=tag;
    const dx=(shape.w+w)/2+gap,dy=(shape.h+h)/2+gap;
    const choices=[];
    if(inline)choices.push([0,0]);
    if(vertical)choices.push([-dx,0],[dx,0]);
    // Prefer the upper bank to leave the cell below clear for construction.
    if(offset)choices.push([offset,-dy]);
    for(const shift of [0,-w*.18,w*.18,-w*.48,w*.48])choices.push([shift,-dy]);
    if(!vertical)choices.push([-dx,0],[dx,0]);
    choices.push([-dx,-dy],[dx,-dy]);
    if(offset)choices.push([offset,dy]);
    choices.push([-dx,dy],[dx,dy],[0,dy]);
    if(!inline)choices.push([0,0]);
    let best,penalty=Infinity;
    for(const [ox,oy] of choices){
      const center=!ox&&!oy;
      const x=clamp(cx+ox-w/2,xMin+unit,xMax-w-unit);
      const y=clamp(cy+oy-h/2,yMin+unit,yMax-h-unit);
      const box={x,y,w,h};
      let score=0;
      for(const other of occupied){
        if(center&&other.marker===gate)continue;
        if(!season7BoxesOverlap(box,other,unit))continue;
        const width=Math.min(x+w,other.x+other.w)-Math.max(x,other.x)+unit;
        const height=Math.min(y+h,other.y+other.h)-Math.max(y,other.y)+unit;
        score+=width*height*(other.text?4:1);
      }
      if(score>=penalty)continue;
      best={...tag,x,y,center};penalty=score;
      if(!score)break;
    }
    gate.gateTag=best;
    occupied.push(best);
  }
}
function drawSeason7GateInscription(target,marker,textScale){
  const {cx,cy}=marker;
  let tag=marker.gateTag;
  if(!tag){
    if(marker.rect)return;
    // Linked tactical gates have a single label and no world-map neighbors.
    const font=Math.max(12,13*textScale);
    ctx.save();ctx.font=season7GateFont(font);
    tag=season7GateCaption(marker,font,textScale);
    ctx.restore();
    tag.x=cx-tag.w/2;tag.y=cy-tag.h/2;tag.center=true;
  }
  const {text,font,unit,variant,x,y,w,h,center}=tag;
  target.save();
  if(!center){
    const endX=clamp((cx+x+w/2)/2,x+3*unit,x+w-3*unit),endY=clamp(cy,y+3*unit,y+h-3*unit);
    const len=Math.max(1,Math.hypot(endX-cx,endY-cy));
    const t=Math.min(.82,marker.size*.36/len);
    target.beginPath();target.moveTo(cx+(endX-cx)*t,cy+(endY-cy)*t);target.lineTo(endX,endY);
    target.lineWidth=3*unit;target.strokeStyle='#11201c';target.stroke();
    target.lineWidth=1.35*unit;target.strokeStyle=variant.edge;target.stroke();
  }
  roundRectPath(target,x,y,w,h,3*unit);
  target.fillStyle='#101d1b';target.fill();
  target.fillStyle=variant.fill;target.globalAlpha=.43;target.fill();target.globalAlpha=1;
  target.lineWidth=unit;target.strokeStyle=variant.edge;target.stroke();
  target.font=season7GateFont(font);
  target.fillStyle='#fffdf4';
  target.fillText(text,x+w/2,y+h/2+font*.035);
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
    const font=Math.min(12*textScale,cellSize*(marker.crossing ? .059 : .08)),h=font*1.46;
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
      const {cx,cy,size,widthRatio,heightRatio}=selected,w=size*widthRatio+4,h=size*heightRatio+4;
      ctx.save();ctx.strokeStyle=var_gold();ctx.lineWidth=1.25;
      roundRectPath(ctx,cx-w/2,cy-h/2,w,h,2);ctx.stroke();ctx.restore();
    }else{
${original}
    }`);
    // A tap on the name selects its gate. Only the symbol itself can start a
    // drag or receive an edit, so the name never blocks placing a neighbor.
    replace(/hitKey=siteAtScreen\(sx,sy\)/,'hitKey=siteAtScreen(sx,sy,false,tool==="select")');
    replace(/function siteAtScreen\(sx,sy\)\{[\s\S]*?\n\}(?=\nfunction placePoiAt)/, `function siteAtScreen(sx,sy,visibleOnly=false,selectTags=false){
  let best=null,distance=Infinity;
  const cellSize=CELL*S.view.scale;
  const markers=season7WorldMarkers(toScreen,cellSize,1,selectTags);
  if(selectTags){
    for(const {key,gateTag:t} of markers){
      if(t&&sx>=t.x&&sx<=t.x+t.w&&sy>=t.y&&sy<=t.y+t.h)return key;
    }
  }
  for(const {key,cell,rect,cx,cy,size,angle,along,across,nameplate} of markers){
    const gate=cell.poi==='gate';
    const dx=sx-cx,dy=sy-cy,cosine=Math.cos(angle),sine=Math.sin(angle);
    if(gate&&rect.edgeDir&&Math.abs(rect.edgeDir==='h'?dy:dx)>cellSize*.43)continue;
    const x=dx*cosine+dy*sine,y=dy*cosine-dx*sine;
    const width=visibleOnly?size*along:Math.max(gate?10:rect.w,size*along);
    const height=visibleOnly?size*across:Math.max(gate?10:rect.h,size*across);
    const pad=visibleOnly?Math.min(3,Math.max(1,size*.08)):gate?Math.max(1,size*.08):5;
    if(nameplate&&sx>=nameplate.x&&sx<=nameplate.x+nameplate.w&&sy>=nameplate.y&&sy<=nameplate.y+nameplate.h)return key;
    if(Math.abs(x)>width/2+pad||Math.abs(y)>height/2+pad)continue;
    if(gate&&!season7GateHit(x,y,size,pad))continue;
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
