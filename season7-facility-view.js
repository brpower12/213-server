/* Season 7 world-map symbols and their display size. */
(() => {
  'use strict';

  const season7GateSpine = [[-6.5,-10],[6.5,-10],[6.5,10],[-6.5,10]];
  const season7GateArmor = [[-19,-4],[-16,-8.6],[16,-8.6],[19,-4],[19,4],[16,8.6],[-16,8.6],[-19,4]];
  const season7OutpostBounds = [18 / 23, 18.6 / 23];

  // A shared 23-unit drawing space for the palette, both maps and PNGs.
  // The top-left faces catch the light, the lower right faces are in shade.
  // Keep all highlights/shadows inside the existing marker hit boxes.
  function drawSeason7Symbol(ctx, kind, variant = '', color = '', gateColor = '') {
    const dark = '#213039', light = '#fff9db';
    const metal = ['#87959a','#61727a','#414e59','#2d3945'];
    const white = ['#fffae9','#e4e2cf','#b1bbbd','#798994'];
    const brass = ['#fff1a5','#efaf4d','#c0742d','#884328'];
    const sea = ['#b9fff0','#6dd7c5','#309e9d','#23576a'];
    const team = color || '#f9b747';
    const tau = Math.PI * 2;
    const {a,b} = ctx.getTransform();
    const detail = Math.hypot(a,b) > 1.9;

    function fill(c) { ctx.fillStyle = c; ctx.fill(); }
    function gradient(x, y, w, h, ...stops) {
      const g = ctx.createLinearGradient(x,y,x+w,y+h);
      stops.forEach((c,i) => g.addColorStop(i/(stops.length-1),c));
      return g;
    }
    function path(points) {
      ctx.beginPath();
      points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    }
    function line(c, width, ...points) {
      path(points); ctx.strokeStyle = c; ctx.lineWidth = width; ctx.stroke();
    }
    function poly(c, ...points) { path(points); ctx.closePath(); fill(c); }
    function box(c, x, y, w, h) { ctx.fillStyle=c; ctx.fillRect(x,y,w,h); }
    function oval(c, x, y, w, h) {
      ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,tau); fill(c);
    }
    function local(x,y,scale,draw) {
      ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale); draw(); ctx.restore();
    }
    // Extrude a chamfered footprint upward. The optional taper widens
    // the lower corners without expanding the roof or its rim.
    function tier(x,y,w,d,h,palette,flare=0) {
      const [lit,left,front,right] = palette;
      const rim = (u,v,b) => [
        [-u,0],[-u*.56,-v],[u*.56,-v],[u,0],[u*.57,v],[-u*.57,v],
      ].map(([a,z])=>[a+x,z+b]);
      const t=rim(w,d,y), b=rim(w+flare,d+flare*.44,y+h);
      poly(dark,t[0],t[1],t[2],t[3],b[3],b[4],b[5],b[0]);
      poly(gradient(x-w,y,0,h+d,left,front),t[0],t[5],b[5],b[0]);
      poly(gradient(x,y+d,0,h,front,right),t[5],t[4],b[4],b[5]);
      poly(right,t[4],t[3],b[3],b[4]);
      poly(gradient(x-w,y-d,w*2,d,lit,left),...t);
      line(lit,.24,t[0],t[5],t[4]);
      if (detail && h>1.4) line('#ffffff52',.17,t[5],b[5]);
    }
    function ring(x,y,w,d,h,palette) {
      const [lit,left,front,right] = palette;
      const side=gradient(x-w,y,2*w,0,front,left,front,right);
      oval(side,x,y+h,w,d);
      box(side,x-w,y,2*w,h);
      oval(gradient(x-w,y-d,2*w,2*d,lit,left,front),x,y,w,d);
      ctx.beginPath(); ctx.ellipse(x,y,w-.14,d-.11,0,.45,2.92);
      ctx.lineWidth=.2; ctx.strokeStyle=lit; ctx.stroke();
    }
    function inset(x,y,rx,ry,signal) {
      tier(x,y,rx,ry,.25,metal);
      poly(signal,[x-rx*.64,y],[x,y-ry*.58],[x+rx*.64,y],[x,y+ry*.58]);
    }
    function steps(x,y,w) {
      for(let i=0;i<3;i++) {
        const half=w+i*.3, top=y+i*.47;
        box('#535f61',x-half,top,half*2,.63);
        box(i===0?light:'#bac4bf',x-half,top,half*2,.25);
      }
    }
    function door(x,y,w,h,signal) {
      const r=w/2;
      poly(dark,[x-r-.42,y+h],[x-r,y+.4],[x-r+.42,y],[x+r-.42,y],[x+r,y+.4],[x+r+.42,y+h]);
      box('#364653',x-r+.3,y+.6,w-.6,h-.6);
      if (detail) box('#172832',x-.12,y+.7,.24,h-.7);
      box(signal,x-r,y+.05,w,.45);
      box('#fff6cf',x-r,y+.05,w*.56,.17);
      steps(x,y+h,w/2+.28);
    }
    function gem(x,y,w,h) {
      ctx.save(); ctx.translate(x,y); ctx.scale(w/4,h/10);
      const apex=[.2,-10], a=[-2,-6.9], b=[-.5,-5.6], c=[1.96,-7.2], foot=[0,0];
      poly('#963822',apex,c,[1.74,-2.4],foot,[-1.85,-2.2],a);
      poly(gradient(0,-8,0,7,'#fff077','#ffb022','#fa7521'),a,b,foot,[-1.85,-2.2]);
      poly(gradient(0,-7,0,6,'#ffbc26','#f06517','#ba3517'),b,c,[1.74,-2.4],foot);
      poly('#fff39c',apex,b,a);
      poly('#ffb72b',apex,c,b);
      poly('#fffde5',apex,[-1.48,-6.9],b);
      poly('#ffe784',[-1.78,-2.4],b,[-.4,-1.4]);
      line('#fffec7',.14,apex,b,foot);
      ctx.restore();
    }
    function sentry(x,y) {
      ring(x,y+.95,1.28,.73,.64,metal);
      ring(x,y,1.09,.65,1.15,white);
      ring(x,y-.12,.73,.44,.32,brass);
      oval(light,x,y-.25,.37,.2);
    }
    ctx.save();
    ctx.lineJoin='round';
    switch(kind) {
      case 'supreme': {
        // Four small defense towers, recessed energy ring and lifted beacon.
        oval('#14252ab0',0,4.63,11,6.24);
        ring(0,3.63,10.72,5.88,1.24,metal);
        ring(0,3.06,10.46,5.68,.84,white);
        ring(0,3.05,9.08,4.94,.51,brass);
        oval('#394752',0,3.03,8.42,4.62);
        oval('#192937',0,3.11,7.23,3.94);
        oval('#ff9a29',0,3.08,6.79,3.54);
        oval('#713c2a',0,3.07,6.21,3.2);
        for(let i=0;i<12;i++){
          const a=i*tau/12;
          const p=r=>[Math.cos(a)*r,3.03+Math.sin(a)*r*.543];
          line('#53616a',.38,p(8.03),p(10.5));
          if (detail) line('#fff1c9',.16,p(8.48),p(9.95));
          if (i%2===0) line('#ffc34d',.72,p(7.15),p(8.15));
        }
        for (const sx of [-1,1]) sentry(sx*6.72,-1.79);
        ring(0,1.79,5.02,2.79,1.71,metal);
        ring(0,1.42,4.59,2.35,.53,brass);
        ring(0,.08,3.71,2.05,1.59,white);
        ring(0,-.72,3.06,1.6,.98,brass);
        oval('#843e21',0,-.72,2.4,1.21);
        const glow=ctx.createRadialGradient(0,-4.6,.3,0,-4.6,6.5);
        glow.addColorStop(0,'#fffcc8'); glow.addColorStop(.44,'#ffaf2d9c'); glow.addColorStop(1,'#ff9a1400');
        oval(glow,0,-4.6,6.5,6.5);
        gem(0,.03,4.6,11);
        for(const s of [-1,1]){
          sentry(7.14*s,4.98);
          tier(4.61*s,6.73,1.1,.82,1.24,white);
          box(team,4.61*s-.54,7.71,1.08,.49);
        }
        tier(0,7.43,2.88,1.06,1.41,white);
        box('#33414b',-1.78,8.65,3.56,1.35);
        box('#ffe297',-.99,8.77,1.98,.49);
        steps(0,9.61,1.85);
        break;
      }
      case 'home': {
        oval('#17262994',0,6.13,11.1,4.59);
        tier(0,4.27,10.6,3.83,2.06,metal);
        tier(0,3.14,10.14,3.79,1.32,white);
        for (const s of [-1,1]) {
          const x=s*7.46;
          tier(x,-.27,2.5,2,3.63,white,.74);
          tier(x,-.78,2.62,1.94,.75,metal);
          tier(x,-1.18,2.27,1.67,.59,white);
          inset(x,-1.32,1.46,.93,team);
          box(dark,x-1.02,1.88,2.04,1.23);
          box(team,x-.8,2.04,1.6,.46);
        }
        tier(0,-4.27,4.93,2.67,8.38,white,1.52);
        tier(0,-5.47,5.17,2.63,1.61,metal);
        for(const s of [-1,1]) {
          const x=s*2.31;
          box('#586573',x-.4,-1.46,.8,6.77);
          box(s<0?light:'#a6b5bf',x-.24,-1.46,.49,6.77);
          box(team,x-.25,-1.36,.5,2.5);
        }
        tier(0,-6.29,5.86,2.9,1.16,white);
        tier(0,-6.83,5.82,2.95,1.08,brass);
        tier(0,-7.61,4.36,2.37,1.09,metal);
        tier(0,-8.06,4.44,2.5,1.19,brass);
        tier(0,-8.32,3.19,1.85,.42,brass);
        poly('#995327',[-2.17,-8.04],[0,-9.27],[2.17,-8.04],[0,-6.81]);
        poly('#fffcca',[-1.2,-8.04],[0,-8.71],[1.2,-8.04],[0,-7.37]);
        box(dark,-1.56,-1.6,3.12,1.75);
        for (const x of [-1,0,1]) box(team,x-.19,-1.3,.38,1.05);
        for (const sx of [-1,1]) {
          line('#596976',.65,[sx*3.81,-1.4],[sx*4.69,5.76]);
          line('#f4f0d7',.29,[sx*3.54,-1.21],[sx*4.43,5.89]);
        }
        tier(0,1.63,3.06,1.34,4.53,white,.58);
        inset(0,1.53,1.72,.84,team);
        door(0,3.62,3.04,4.6,team);
        break;
      }
      case 'outpost':
      case 'outpost_faction': {
        const camp=kind==='outpost_faction', stone=camp?sea:white;
        const signal=color || (camp ? '#ffbc38' : '#a3dafa');
        oval('#1423289c',0,5.39,8.94,3.9);
        tier(0,3.54,8.54,3.56,1.52,metal);
        tier(0,-3.39,5.67,2.83,6.26,stone,1.93);
        tier(0,-4.39,6.09,2.99,1.27,metal);
        tier(0,-4.85,6.59,2.97,.99,stone);
        tier(0,-5.09,4.21,1.92,.41,metal);
        tier(0,-5.48,3.08,1.26,.62,stone);
        for (const s of [-1,1]) {
          const x=s*6.26;
          tier(x,-.23,1.41,1.44,3.75,stone,1.19);
          tier(x,-.71,1.56,1.25,.72,stone);
          box(dark,x-.58,1.22,1.16,1.64);
          box(signal,x-.45,1.39,.9,.53);
        }
        box('#32475a',-2.82,-1.59,5.64,1.03);
        box(signal,-2.4,-1.35,4.8,.34);
        tier(0,.91,3.12,1.65,3.79,stone,.8);
        if (detail) line(stone[2],.32,[-2.2,1],[0,1.91],[2.2,1]);
        door(0,2.75,3.18,3.98,signal);
        if(camp) {
          box('#36434a',-1.29,-9.24,.69,4.3);
          poly(signal,[-.68,-9.24],[5.32,-9.24],[4,-7.51],[5.32,-6],[-.68,-6]);
          box('#ffe697',-.68,-9.24,6,.62);
        } else {
          tier(0,-8,1.19,.93,2.43,white);
          box(signal,-.66,-7.02,1.32,.46);
        }
        break;
      }
      case 'market': {
        oval('#182c34a8',0,5.12,10.42,4.82);
        tier(0,3.71,10.24,3.84,1.66,metal);
        tier(0,.22,8.73,3.32,3.78,white,.73);
        tier(0,.22,9.49,3.45,.88,brass);
        for(const s of [-1,1]){
          tier(6.13*s,2.02,1.51,.78,2.95,white,.51);
          box('#3b5265',6.13*s-.77,3.2,1.54,1.46);
        }
        door(0,4.42,4,2.72,team);
        ring(0,-.68,9.21,3.63,1.03,metal);
        ring(0,-1.13,9.49,3.56,.92,brass);
        const dome=ctx.createRadialGradient(-3.73,-5.51,.3,0,-2.1,8.91);
        dome.addColorStop(0,'#e0fbff'); dome.addColorStop(.23,'#78d3ec');
        dome.addColorStop(.62,'#3482b2'); dome.addColorStop(1,'#18416c');
        ctx.beginPath(); ctx.moveTo(-8.71,-1.1);
        ctx.bezierCurveTo(-8.19,-11.14,8.19,-11.14,8.71,-1.1);
        ctx.bezierCurveTo(8.57,3.11,-8.57,3.11,-8.71,-1.1);
        fill(dome);
        for(const s of [-1,1]){
          ctx.beginPath();ctx.moveTo(s*.58,-8.38);
          ctx.bezierCurveTo(s*3.26,-7.11,s*4.63,-4.19,s*4.72,1.51);
          ctx.strokeStyle='#805432';ctx.lineWidth=.96;ctx.stroke();
          ctx.strokeStyle=gradient(0,-8,0,10,light,'#f4ba67');ctx.lineWidth=.59;ctx.stroke();
        }
        if (detail) {
          ctx.beginPath();
          ctx.moveTo(-7.81,-3.87);
          ctx.bezierCurveTo(-5.22,-1.3,5.22,-1.3,7.81,-3.87);
          ctx.strokeStyle='#142b5140';ctx.lineWidth=.18;ctx.stroke();
        }
        ring(0,-8.46,2.18,1.05,.97,brass);
        oval(light,0,-8.63,1.23,.45);
        break;
      }
      case 'season7_crystal': {
        oval('#142329a8',0,5.3,9.8,4.46);
        tier(0,3.79,9.68,4.14,1.24,metal);
        tier(0,1.65,8.74,3.95,2.56,white,.58);
        ring(0,1.33,6.27,3.31,.67,metal);
        ring(0,1.29,5.38,2.77,.37,brass);
        oval('#58422e',0,1.36,4.68,2.36);
        local(-1.77,2,1,()=>{ctx.rotate(-.4);gem(0,0,3.8,8.43);});
        local(1.78,2.42,1,()=>{ctx.rotate(.43);gem(0,0,3.61,6.93);});
        local(-.12,2.66,1,()=>{ctx.rotate(.135);gem(0,0,5.92,12.4);});
        for (const s of [-1,1]) {
          tier(s*5.66,3.19,1.82,1.22,2.92,white,.69);
          tier(s*5.66,3.03,1.56,.98,.71,white);
          box(dark,s*5.66-.74,5.09,1.48,1.21);
        }
        box(dark,-2.37,6.17,4.74,1.73);
        box(team,-1.94,6.64,3.88,.6);
        break;
      }
      case 'fort': {
        oval('#14263195',0,5.06,10.52,4.84);
        tier(0,3.09,9.81,4.74,1.57,metal);
        tier(0,1.12,8.11,3.99,2.56,white,1.23);
        ring(-.64,.7,6.02,3.39,1.65,metal);
        ring(-.74,-.12,5.39,2.87,1.07,brass);
        tier(-.88,-2.49,4.88,2.67,3.11,white,.44);
        box(dark,-3.23,.48,3.44,1.02);
        box(team,-2.67,.63,2.29,.4);
        for(const s of [-1,1]){
          const x=s*1.33;
          local(x,-2+x*.53,1,()=>{
            ctx.rotate(-.66);
            box(dark,-.66,-1.71,11,3.28);
            box(gradient(0,-1.35,0,2.56,light,'#acb6ba','#4f616b'),-.8,-1.35,11,2.55);
            box('#425463',7.3,-1.47,1.36,2.93);
            oval('#dbdecc',9.88,0,.86,1.67);
            oval(dark,10.16,0,.54,1.16);
          });
        }
        tier(-3.33,-4.08,3.12,1.82,2.43,white);
        box(team,-4.97,-1.86,3.27,.7);
        inset(-3.32,-4.14,1.89,1.04,team);
        for(const x of [-1.36,0,1.36]) box('#4e6173',x-.37,5.66,.74,1.28);
        break;
      }
      case 'gate': {
        const signal = color || gateColor || (variant==='금지구역 관문' ? '#c687bf' : '#f5b255');
        poly(dark,...season7GateSpine);
        box('#8796a0',-6.1,-9.65,12.2,19.28);
        box('#455563',-4.53,-9.65,9.06,19.28);
        for(let y=-9.5;y<10;y+=1.5)box('#acb2a8',-4.53,y,9.06,.69);
        poly(dark,...season7GateArmor);
        ctx.clip();
        box('#25323c',-14.35,-6.8,28.7,13.6);
        for(const y of [-7.93,5.58]){
          box(gradient(0,y,0,2.29,light,'#c0c3b4','#68737c'),-14.35,y,28.7,2.28);
        }
        box(signal,-12,-5.71,24,.71);
        for(const s of [-1,1]){
          const x=s*15.91;
          tier(x,-3.09,2.27,1.97,7.11,white,.77);
          tier(x,-4.96,2.8,2.41,2.34,white);
          tier(x,-5.29,2.25,1.75,.61,brass);
          tier(x,-5.42,1.47,1.02,.29,metal);
          box(dark,x-.72,-1.63,1.44,2.83);
          box(signal,x-.49,-1.38,.98,1.51);
          tier(x,3.1,2.7,2.1,1.42,metal);
          box(signal,x-1.47,4.33,2.94,.91);
        }
        break;
      }
      case 'pass':
        box(dark,-4,-9,8,18);
        for (let y=-8.7;y<8;y+=2.2) box(gradient(0,y,0,2,light,'#926337'),-3.57,y,7.14,2.01);
        for(const x of [-3.5,2.8]) box('#465460',x,-9,.7,18);
        break;
      default:
        tier(0,3.5,9,4.18,1.38,metal);
        tier(0,-3.4,6,3,6.7,white,1.13);
        door(0,1,3.2,4.63,team);
    }
    ctx.restore();
  }

  function season7Icon(kind, variant = '') {
    const canvas = document.createElement('canvas');
    canvas.className = 'season7-facility-icon';
    canvas.width = canvas.height = 64;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    function paint() {
      ctx.save();
      ctx.clearRect(0, 0, 64, 64);
      ctx.translate(32, 32);
      const scale=kind==='gate'?1.54:kind==='supreme'?2.58:1.92;
      ctx.scale(scale,scale);
      drawSeason7Symbol(ctx, kind, variant);
      ctx.restore();
    }
    if (ctx) paint();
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
    replace(/function markerHtml\(id,extra="",color="#f4bd55"\)\{/, `$&
  const kind=id==='turret'?'fort':id;
  if(season7Buildings.has(kind)||kind==='gate'){
    if(!season7Thumbs.has(kind)){
      season7Thumbs.set(kind,season7Icon(kind).toDataURL());
    }
    return '<span class="vector-marker"><img data-site="'+kind+'" alt="" width="100%" height="100%" src="'+season7Thumbs.get(kind)+'"></span>';
  }`);
    replace(/  if\(st\.kind==="shelter"&&stLabel\)\{/, `  if(season7Buildings.has(st.kind)||st.kind==="turret"){
    drawSeason7BattleSite(target,st,parent,stLabel,sx,sy,sw,sh);
  }else if(st.kind==="shelter"&&stLabel){`);
    // Manually placed gates have adjustable dimensions in tactical cells.
    // Stretch the bridge only, then typeset its name inside the central span.
    replace(/function drawTacticalGateStructure\([^\n]+\{[\s\S]*?\n\}(?=\nfunction shelterNicknameLines)/, `function drawTacticalGateStructure(target,st,x,y,w,h,selected=false,cell=10){
  const vertical=st.gateDir?st.gateDir==='v':h>w;
  const cx=x+w/2,cy=y+h/2,angle=vertical?Math.PI/2:0;
  const length=vertical?h:w,thickness=vertical?w:h;
  target.save();
  target.translate(cx,cy);target.rotate(angle);
  target.scale(length/38,thickness/20);
  drawSeason7Symbol(target,'gate',st.sub,'',gateVariant(st.sub).edge);
  target.restore();
  const marker={cell:st,cx,cy,angle,span:length*26/38,depth:thickness*15.6/20};
  drawSeason7GateInscription(target,marker,Math.max(.8,cell/16));
  drawSeason7Entrance(target,st,x,y,cell);
  if(selected){
    target.save();
    target.strokeStyle='#f4bd55';target.lineWidth=2;target.setLineDash([5,4]);
    target.strokeRect(x-2,y-2,w+4,h+4);
    target.restore();
  }
}`);
    replace(/function drawNode\(c,x,y,w,h=w,rotation=0\)\{[\s\S]*?\n\}(?=\nfunction markerLevelText)/, `const season7GateSpine=${JSON.stringify(season7GateSpine)};
const season7GateArmor=${JSON.stringify(season7GateArmor)};
const season7OutpostBounds=${JSON.stringify(season7OutpostBounds)};
const season7Buildings=new Set(['outpost','outpost_faction','home','market','season7_crystal','supreme','fort','pass']);
const season7Thumbs=new Map();
${season7Icon.toString()}
${drawSeason7Symbol.toString()}
let season7FacilityScalePreview=null;
const season7MaxScale=160;
function season7DefaultScale(cell){
  return cell.poi==='season7_crystal'&&cell.anchor==='v'?150:100;
}
function season7FacilityScalePercent(cell){
  const scale=cell?.markerScale;
  return Number.isInteger(scale)&&scale>=50&&scale<=season7MaxScale?scale:season7DefaultScale(cell);
}
// Shrink only the artwork. Keep the space reserved for neighbours, touch
// targets, and level-only badges on narrow crossings.
function season7IconSize(poi,size){
  if(poi==='market')return size*.9;
  if(poi!=='outpost'&&poi!=='outpost_faction')return size;
  return Math.min(size,Math.max(8,size*.9));
}
function season7FacilitySize(cell,w,h,large,cellSize){
  const base=Math.min(w,h);
  if(cell.poi==='gate')return base*(large ? 1.36 : 1.22);
  // Normalize the painted silhouettes, including the market's dome and plinth.
  const symbol=cellSize*(large ? .79 : .69);
  if(cell.poi==='outpost'||cell.poi==='outpost_faction')return symbol/season7OutpostBounds[1];
  if(cell.poi==='market')return symbol*.92;
  if(cell.poi==='season7_crystal')return symbol/.86;
  if(cell.poi==='supreme')return base*(large ? .94 : .87);
  const wide=cell.poi==='home';
  const ratio=wide?(large ? .92 : .75):(large ? 1 : .89);
  return Math.min(base,Math.max(9,base*ratio));
}
const season7GateAlong=38/23,season7GateAcross=20/23;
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
  if(marker.miniPost)return [1,1];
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
// The tapered crystal and a centred post meet at their open corners. Allow
// the crystal to use that space without changing the post's reference size.
function season7CornerFit(crystal,site,fit,cellSize){
  // A diagonal with one post on each bank marks the corner as handled, but
  // leaves the crystal exactly on its vertex. Use the actual separation.
  if(!crystal.rect.vertex||crystal.cell.poi!=='season7_crystal'||
     site.displaced||site.rect.vertex||site.sharesTile||
     Math.abs(Math.abs(site.cx-crystal.cx)-cellSize/2)>.01||
     Math.abs(Math.abs(site.cy-crystal.cy)-cellSize/2)>.01)return fit;
  if(site.cell.poi==='outpost'||site.cell.poi==='outpost_faction'||site.cell.poi==='market'){
    crystal.cornerFit=Math.min(crystal.cornerFit??1,fit);
    site.cornerFit=Math.min(site.cornerFit??1,fit);
    return fit*season7MaxScale/100;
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
      if(dx>season7MaxScale/100*(a.largeSize*a.widthRatio/2+widest)+gap+3)break;
      const margin=a.crossing&&a.crossing===b.crossing?cellSize*.014:gap;
      const fit=season7MarkerPairFit(a,b,dx,dy,margin,a.size,b.size);
      const gate=a.rect.edgeDir?a:b,site=gate===a?b:a;
      const horizontal=gate.rect.edgeDir==='h';
      const depth=horizontal?gate.heightRatio:gate.widthRatio;
      // Give matching waterway gates a consistent span. A centered single-tile
      // building fits in the remaining space on its bank. Free placements and
      // rotated crossings still share the space using their projected shapes.
      const distance=Math.abs(horizontal?dy:dx);
      const centeredBank=site.bank===gate.key&&!site.displaced;
      const bankGap=centeredBank?Math.min(margin,cellSize*.018):margin;
      // At phone widths the minimum post and gate sizes can exceed one
      // cell together. Reserve a half-cell for the post before fitting it.
      const available=2*distance-2*bankGap;
      const gateDepth=gate.size*depth;
      const cap=centeredBank?Math.min(1,(available-Math.min(cellSize*.51,8.16))/gateDepth):1;
      const room=available-gateDepth*cap;
      if(fit<1&&gate.rect.edgeDir&&Math.abs(depth-season7GateAcross)<.001&&
        !site.rect.vertex&&season7IsPointFacility(site.cell)&&room>=(centeredBank?cellSize*.4:Math.min(16,cellSize*.58))&&
        Math.abs(horizontal?dx:dy)<.01&&(site.bank===gate.key||Math.abs(distance-cellSize/2)<.01)){
        const extent=site.size*(horizontal?site.heightRatio:site.widthRatio);
        gate.limit=Math.min(gate.limit,cap);
        if(centeredBank){
          // A custom 70% post already fits. Limit only what would touch the gate.
          site.bankLimit=Math.min(site.bankLimit??Infinity,room/(horizontal?site.heightRatio:site.widthRatio));
        }else site.limit=Math.min(site.limit,room/extent);
      }else{
        // Use the same reduced 100% reference on both sides of a corner.
        // Previously the post/market hit its hard cap at that reference size.
        const corner=Math.max(season7CornerFit(a,b,fit,cellSize),season7CornerFit(b,a,fit,cellSize));
        a.limit=Math.min(a.limit,corner);
        b.limit=Math.min(b.limit,corner);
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
    const limit=Math.max(.001,large?marker.largeLimit:marker.limit);
    const base=large?marker.largeSize:marker.size;
    const reference=Math.min(marker.cornerFit??1,limit);
    const requested=reference*marker.percent/100;
    // For a tight crossing, distribute the remaining clearance across the
    // full upper range. 140, 150 and 160 must not produce the same drawing.
    const adjustable=marker.cell.poi==='market'||marker.cell.poi==='season7_crystal';
    const constrained=adjustable&&marker.cornerFit!=null&&marker.percent>100&&limit<reference*season7MaxScale/100;
    const shown=constrained?reference+(limit-reference)*(marker.percent-100)/(season7MaxScale-100):Math.min(limit,requested);
    marker.scaleLimited=shown+1e-6<requested;
    marker.hitSize=base*shown;
    marker.size=marker.miniPost?marker.hitSize:season7IconSize(marker.cell.poi,marker.hitSize);
    if(marker.bankLimit!==undefined){
      if(marker.size>marker.bankLimit)marker.scaleLimited=true;
      marker.size=Math.min(marker.size,marker.bankLimit);
      marker.hitSize=Math.min(marker.hitSize,marker.bankLimit);
    }
  }
}
// Reserve the original tile for a point, the edge midpoint for a straight
// gate and the actual water segment for a diagonal (its key can be a vertex).
function season7Slot(marker,cs){
  const {rect,cell}=marker;
  const [fx,fy]=season7SiteOffset(cell)||[.5,.5];
  const point=!rect.vertex&&!rect.gate&&season7IsPointFacility(cell);
  return {
    cx:rect.x+rect.w/2-(point?fx-.5:0)*cs,
    cy:rect.y+rect.h/2-(point?fy-.5:0)*cs,
    w:cs*(rect.footprintW||1),h:cs*(rect.footprintH||1)
  };
}
function season7PositionSites(markers,cs){
  const sites=new Map(),vertices=new Map();
  for(const m of markers){
    if(m.rect.vertex){vertices.set(m.key,m);continue;}
    if(!season7IsPointFacility(m.cell))continue;
    const tile=m.key.split(',').slice(0,2).join(',');
    if(!sites.has(tile))sites.set(tile,[]);
    sites.get(tile).push(m);
  }
  for(const group of sites.values())if(group.length>1)for(const site of group)site.sharesTile=true;
  for(const gate of markers){
    if(gate.cell.poi!=='gate')continue;
    if(gate.rect.edgeDir){
      const [dir,x,y]=gate.cell.edge.split(','),horizontal=dir==='h';
      const tiles=[x+','+y,horizontal?x+','+(y-1):(x-1)+','+y];
      for(const tile of tiles){
        const bank=sites.get(tile);
        if(bank?.length!==1||season7SiteOffset(bank[0].cell))continue;
        const site=bank[0];
        if(site.bank)continue;
        site.bank=gate.key;
        if(site.cell.poi==='outpost'||site.cell.poi==='outpost_faction')continue;
        if(horizontal)site.cy+=Math.sign(site.cy-gate.cy)*cs*.12;
        else site.cx+=Math.sign(site.cx-gate.cx)*cs*.12;
        site.displaced=true;
      }
      continue;
    }
    const segment=season7GateSegment(gate.cell);
    if(!segment)continue;
    const {start,end}=segment;
    const gx=Math.min(start[0],end[0]),gy=Math.min(start[1],end[1]);
    const group=sites.get(gx+','+gy);
    if(!group)continue;
    // Two triangular banks in one square. Never change sides or borrow a
    // neighbouring tile as zoom changes. Saved offsets are left untouched.
    // The normal belongs to the water segment. Rotating only the gate
    // artwork must not swap the posts or move the corner crystal.
    const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
    const nx=(start[1]-end[1])/length,ny=(end[0]-start[0])/length;
    const across=m=>(m.cx-gate.cx)*nx+(m.cy-gate.cy)*ny;
    const sides=[[],[]];
    for(const site of group.slice().sort((a,b)=>Math.abs(across(b))-Math.abs(across(a)))){
      const d=across(site);
      const right=Math.abs(d)>.001?d>0:sides[0].length>sides[1].length;
      sides[Number(right)].push(site);
    }
    gate.crossing=gate.key;
    // A pair of posts flanking a diagonal crossing shares a baseline and a
    // fixed symbol width. Derive left/right from the river, not the artwork.
    const row=sides.every(bank=>bank.length===1&&['outpost','outpost_faction'].includes(bank[0].cell.poi));
    if(row){
      gate.postRow=true;
      gate.size=gate.largeSize=cs*.244;
    }
    for(const [i,bank] of sides.entries()){
      const sign=i?1:-1,dx=Math.round(nx)*sign,dy=Math.round(ny)*sign;
      for(const site of bank){
        site.crossing=gate.key;
        if(bank.length===1){
          const corner=dx&&dy&&vertices.get((gx+Number(dx>0))+','+(gy+Number(dy>0))+',v');
          const crystal=corner&&corner.cell.poi==='season7_crystal';
          site.cx=gate.cx+dx*cs*(row ? .346 : .312);
          site.postRow=row;
          site.cy=row ? gate.cy : gate.cy+dy*cs*(crystal ? .29 : .312);
          if(crystal&&!corner.displaced){
            if(!row)corner.cy+=dy*cs*.165;
            corner.displaced=true;
            corner.size=corner.largeSize=cs*(row ? .50 : .47);
            if(!row)corner.crossing=gate.key;
          }
        }else{
          const move=Math.max(0,cs*.25-Math.abs(across(site)));
          site.cx+=nx*sign*move;site.cy+=ny*sign*move;
        }
        site.displaced=true;
        site.size=site.largeSize=cs*(row ? .33 : .39);
        // A round badge has the same diameter on the diagonal. This leaves
        // more room for the level without moving either bank or the gate.
        if(cs<60&&(site.cell.poi==='outpost'||site.cell.poi==='outpost_faction')){
          site.miniPost=true;
          site.widthRatio=site.heightRatio=site.along=site.across=1;
          site.size=site.largeSize=cs*(row ? .262 : .35);
        }
      }
    }
  }
  // Enforce the same painted bounds for normal, enlarged and individually
  // resized markers. Only a deliberate vertex or edge can span grid lines.
  for(const m of markers){
    const slot=season7Slot(m,cs);
    const halfW=m.rect.edgeDir==='v'?cs*.41:slot.w/2-cs*.02;
    const halfH=m.rect.edgeDir==='h'?cs*.41:slot.h/2-cs*.02;
    m.cx=clamp(m.cx,slot.cx-halfW*.82,slot.cx+halfW*.82);
    m.cy=clamp(m.cy,slot.cy-halfH*.82,slot.cy+halfH*.82);
    const maxSize=Math.min(2*(halfW-Math.abs(m.cx-slot.cx))/m.widthRatio,
      2*(halfH-Math.abs(m.cy-slot.cy))/m.heightRatio);
    m.size=Math.min(m.size,maxSize);
    m.largeSize=Math.min(m.largeSize,maxSize);
    m.limit=Math.min(season7MaxScale/100,maxSize/m.size);
    m.largeLimit=Math.min(season7MaxScale/100,maxSize/m.largeSize);
  }
}
// Reuse collision layout across panning, hover and hit tests. Export has
// its own origin and scale. Cell edits and size previews invalidate the layout.
let season7Layout=null;
// Hide only the artwork. The original geometry still participates in fitting,
// so painting one tile never resizes its unpainted neighbours.
function season7VisibleSites(markers,cs){
  if(S.season7TerritoryStyle==='sites'||!Object.keys(S.territory||{}).length)return markers;
  return markers.filter(marker=>{
    const {cell,key,rect}=marker;
    if(cell.poi==='gate'||rect.vertex||cell.poi==='season7_crystal')return true;
    const [x,y]=key.split(',').map(Number);
    if(season7IsPointFacility(cell)&&!S.territory[x+','+y]){
      const slot=season7Slot(marker,cs);
      const dx=marker.cx-slot.cx,dy=marker.cy-slot.cy;
      // The two posts can share a baseline. Classify their displayed centres
      // against the waterway rather than trusting the order of p1, p2 etc.
      const prefix=x+','+y+',';
      return !S.territory[prefix+(dx+dy<0?'nw':'se')]&&!S.territory[prefix+(dx<dy?'sw':'ne')];
    }
    for(let i=0;i<(rect.footprintW||1);i++)for(let j=0;j<(rect.footprintH||1);j++){
      if(!S.territory[(x+i)+','+(y+j)])return true;
    }
    return false;
  });
}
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
    return season7VisibleSites(markers,cellSize);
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
      cell.poi==='season7_crystal'?[.86,.87]:[1,1];
    markers.push({key,cell,rect,cx:rect.x+rect.w/2,cy:rect.y+rect.h/2,size,largeSize,percent,
      angle,along:gate?season7GateAlong:widthRatio,across:gate?season7GateAcross:heightRatio,widthRatio,heightRatio});
  }
  // Public maps can return the same cells in a different order. Break bank
  // ties consistently and paint the same layers in the editor and in PNGs.
  markers.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  season7PositionSites(markers,cellSize);
  fitSeason7Markers(markers,cellSize);
  arrangeSeason7Names(markers,cellSize,textScale,transform(0,0));
  arrangeSeason7Gates(markers,cellSize,textScale);
  if(screen)season7Layout={markers,x:left,y:top,signature};
  return season7VisibleSites(markers,cellSize);
}
function drawSeason7Node(target,cell,cx,cy,size,rotation,nameplate){
  const owner=S.allies.find(a=>a.id===cell.ally);
  target.save();
  target.translate(cx,cy);
  if(owner && ['home','market','fort'].includes(cell.poi)){
    target.beginPath();
    target.ellipse(0,size*.19,size*.49,size*.29,0,0,Math.PI*2);
    target.fillStyle=owner.color;target.fill();
  }
  target.rotate(rotation);
  target.scale(size/23,size/23);
  const gateColor=cell.poi==='gate'?gateVariant(cell.sub||'').edge:'';
  drawSeason7Symbol(target,cell.poi,cell.sub,owner?.color,gateColor);
  target.restore();
  drawSeason7Level(target,cell,cx,cy,size,nameplate);
}
// Keep the saved tactical footprint and grid lines, but use the very same
// artwork as the overview, even on custom-sized and manually placed sites.
function drawSeason7BattleSite(target,st,parent,name,x,y,w,h){
  const poi=st.kind==='turret'?'fort':st.kind;
  const site=st.main&&parent?.poi===poi?parent:{...st,poi};
  const level=st.kind!=='turret'&&markerLevelText(site);
  const code=poi==='season7_crystal'&&site.ally&&season7TerritoryCodes(S.allies).get(site.ally);
  const suffix=(level?' '+level:'')+(code?' / '+code:'');
  let caption=name+suffix;
  const maxFont=Math.min(19,Math.min(w,h)*.13);
  const pad=Math.min(w,h)*.045;
  target.save();
  target.beginPath();target.rect(x,y,w,h);target.clip();
  const type='px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif';
  target.font='750 100'+type;
  const fit=text=>Math.min(maxFont,(w-2*pad)/(target.measureText(text).width/100+1.25));
  let font=fit(caption);
  if(font<9&&poi==='season7_crystal'&&!st.name&&!st.label){
    caption='추출지'+suffix;
    font=fit(caption);
  }
  const footer=font>=9?font*1.5:0;
  const size=season7IconSize(poi,Math.min(w-2*pad,h-2*pad-footer));
  drawSeason7Node(target,site,x+w/2,y+(h-footer)/2,size,0,!!footer||st.kind==='turret');
  if(footer){
    target.font='750 '+font+type;
    const width=Math.min(w-2*pad,target.measureText(caption).width+font*1.25);
    target.fillStyle='#13211ded';
    roundRectPath(target,x+(w-width)/2,y+h-pad-footer,width,footer,font*.33);target.fill();
    target.textBaseline='middle';target.textAlign='center';
    target.fillStyle=poi==='supreme'?'#ffdc88':'#fff8e7';
    target.fillText(caption,x+w/2,y+h-pad-footer/2,width-font);
  }
  target.restore();
}
function drawSeason7Level(target,cell,cx,cy,size,nameplate){
  if(!nameplate&&(cell.poi==='outpost_faction'||SEASON7_PLACEMENT_LEVELS[cell.poi]?.length)&&size>=8){
    const natural=['outpost','outpost_faction','season7_crystal'].includes(cell.poi);
    const compact=size<29;
    const label=compact?String(cell.lvl||POI_BY[cell.poi].lvlBase):markerLevelText(cell);
    const font=Math.min(size*.46,Math.max(6,Math.min(64,size*(compact ? .4 : .33))));
    const width=Math.min(size*.73,font*(label.length*.62+.36)),height=font*1.16;
    const right=natural?(cell.poi==='season7_crystal' ? .42 : .39):.46;
    const x=cx+size*right-width/2,y=cy+size*(natural ? .4 : .46)-height/2;
    target.save();
    target.fillStyle='#18251eef';
    roundRectPath(target,x-width/2,y-height/2,width,height,height*.22);target.fill();
    target.font='800 '+font+'px "Pretendard Variable",Pretendard,Arial,sans-serif';
    target.textAlign='center';target.textBaseline='middle';target.fillStyle='#ffdf99';
    target.fillText(label,x,y+font*.045,width*.88);
    target.restore();
  }
}
// Keep the faction color and the level readable in a single small silhouette.
function drawSeason7MiniPost(target,marker){
  const {cell,cx,cy,size}=marker;
  const camp=cell.poi==='outpost_faction';
  target.save();
  target.translate(cx,cy);
  target.scale(size/24,size/24);
  target.beginPath();target.arc(0,0,12,0,Math.PI*2);
  target.fillStyle='#102822';target.fill();
  target.beginPath();target.arc(0,0,10,0,Math.PI*2);
  target.fillStyle=camp?'#53f2d6':'#fffae8';target.fill();
  target.fillStyle='#0d231f';target.textAlign='center';target.textBaseline='alphabetic';
  target.font='850 19px "Pretendard Variable",Pretendard,Arial,sans-serif';
  target.fillText(String(cell.lvl||POI_BY[cell.poi].lvlBase),0,7,14);
  target.restore();
}
// Rasterize repeated artwork once. Keep level badges and gate names sharp
// at the current zoom, and render original paths for large icons and PNGs.
const season7Sprites=new Map();
function drawSeason7ScreenIcon(marker,nameplate){
  const {cell,cx,cy,size}=marker;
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
    // Owned crystals get a single live badge above the routes, outside the
    // color-keyed sprite cache shared by allies in the same faction.
    const labeled=nameplate||(cell.poi==='season7_crystal'&&cell.ally);
    if(marker.miniPost){
      drawSeason7MiniPost(target,marker);
    }else if(target===ctx&&size<=96&&season7Buildings.has(cell.poi)&&!rect.rotation){
      drawSeason7ScreenIcon(marker,labeled);
    }else drawSeason7Node(target,cell,cx,cy,size,rect.rotation,labeled);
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
// Reserve the stone towers at either end. Work in the sign's local axes
// so its frame and ink have the same limits in every orientation.
function season7GateFace(marker,unit,large){
  const {cell,size,angle}=marker;
  const variant=gateVariant(cell.sub||'');
  const camp=['I','II','III'].includes(variant.code);
  const short=camp?'진 '+variant.code:season7GateWords[variant.code]||'관문';
  const vertical=Math.abs(Math.sin(angle))>.99;
  const tilt=vertical?0:angle;
  const span=marker.span??size*(marker.postRow ? 29 : 26)/23;
  const depth=marker.depth??size*(marker.postRow ? 16.5 : 15.6)/23;
  const faceW=vertical?depth:span,faceH=vertical?span:depth;
  const font=Math.max((large?16:14)*unit,Math.min(22*unit,depth*.32));
  const rim=Math.min(unit,depth*.055);
  const inset=rim+Math.min(1.2*unit,depth*.055);
  return {variant,short,vertical,tilt,faceW,faceH,font,rim,inset};
}
// Use ink extents, including any fallback font's overhang. Measure and
// draw at the same em size, scaling both axes together for small signs.
function season7GateLines(target,marker,face){
  const {short,vertical,font,faceW,faceH,inset}=face;
  const width=faceW-2*inset,height=faceH-2*inset;
  const measure=text=>{
    const m=target.measureText(text);
    return {text,w:m.actualBoundingBoxLeft+m.actualBoundingBoxRight,
      h:m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,
      x:(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
      y:(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2};
  };
  let text=short;
  if(!vertical){
    const names=[marker.cell.sub,short.startsWith('진 ')?short.replace('진 ','진영 '):null];
    for(const name of names){
      if(name&&measure(name).w*font/100<=width){text=name;break;}
    }
  }
  const lines=(vertical?(text.includes(' ')?text.split(' '):Array.from(text)):[text]).map(measure);
  const lineHeight=height/lines.length;
  const scale=Math.min(font/100,...lines.flatMap(m=>[width/m.w,(lineHeight*(vertical ? .94 : 1))/m.h]));
  return {text,lines,lineHeight,scale};
}
function season7GateType(target){
  target.font='750 100px "Pretendard Variable",Pretendard,"Noto Sans KR","Malgun Gothic",Arial,sans-serif';
  target.textAlign='left';target.textBaseline='alphabetic';
}
function arrangeSeason7Gates(markers,cellSize,textScale){
  const unit=textScale===1?1:cellSize*GRID/768;
  ctx.save();season7GateType(ctx);
  for(const gate of markers){
    if(gate.cell.poi!=='gate')continue;
    const face=season7GateFace(gate,unit,season7LargeFacilities);
    const {faceW,faceH,tilt}=face,co=Math.abs(Math.cos(tilt)),si=Math.abs(Math.sin(tilt));
    const w=faceW*co+faceH*si,h=faceH*co+faceW*si;
    gate.gateTag={...face,...season7GateLines(ctx,gate,face),x:gate.cx-w/2,y:gate.cy-h/2,w,h};
  }
  ctx.restore();
}
function drawSeason7GateInscription(target,marker,textScale){
  target.save();
  season7GateType(target);
  const face=marker.gateTag||season7GateFace(marker,Math.max(.85,textScale),false);
  const {variant,tilt,faceW:w,faceH:h,rim}=face;
  const {lines,lineHeight,scale}=marker.gateTag||season7GateLines(target,marker,face);
  target.translate(marker.cx,marker.cy);
  target.rotate(tilt);
  roundRectPath(target,-(w-rim)/2,-(h-rim)/2,w-rim,h-rim,rim*1.4);
  target.fillStyle='#101d1b';target.fill();
  target.fillStyle=variant.fill;target.globalAlpha=.54;target.fill();target.globalAlpha=1;
  target.lineWidth=rim;target.strokeStyle=variant.edge;target.stroke();
  target.clip();
  target.fillStyle='#fffdf4';
  target.scale(scale,scale);
  for(const [i,line] of lines.entries()){
    target.fillText(line.text,line.x,line.y+(i-(lines.length-1)/2)*lineHeight/scale);
  }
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
    const font=Math.min(12*textScale,cellSize*(marker.postRow ? .051 : marker.crossing ? .076 : .085)),h=font*1.46;
    const letters=Array.from(text).reduce((n,c)=>n+(c===' ' ? .32 : 1),0);
    const slot=season7Slot(marker,cellSize),w=font*(letters+2.1);
    const xmin=Math.max(left,slot.cx-slot.w/2)+gap,xmax=Math.min(left+edge,slot.cx+slot.w/2)-gap;
    if(w>xmax-xmin)continue;
    const x=clamp(cx-w/2,xmin,xmax-w);
    const half=rowHalfHeight.get(marker.crossing)??marker.size*marker.heightRatio/2;
    const key=marker.crossing||marker.key;
    if(!labelRows.has(key))labelRows.set(key,[]);
    labelRows.get(key).push({marker,slot,x,w,h,text,font,level,above:cy-half-gap-h,below:cy+half+gap});
  }
  // Select a common clear side for both posts, including a corner crystal.
  for(const row of labelRows.values()){
    for(const side of ['below','above']){
      const boxes=row.map(({x,w,h,text,font,level,...item})=>({x,y:item[side],w,h,text,font,level}));
      if(boxes.some((box,i)=>box.y<Math.max(top,row[i].slot.cy-cellSize/2)+gap||
        box.y+box.h*1.15>Math.min(top+edge,row[i].slot.cy+cellSize/2)-gap||!free(box)||
        boxes.slice(0,i).some(other=>season7BoxesOverlap(box,other,gap*.45))))continue;
      row.forEach(({marker},i)=>{marker.nameplate=boxes[i];});
      occupied.push(...boxes);
      break;
    }
  }
}
function drawSeason7CrystalOwner(target,marker,code,textScale){
  const {cell,cx,cy,size,nameplate}=marker;
  const owner=S.allies.find(team=>team.id===cell.ally);
  if(!owner||!code){
    drawSeason7Level(target,cell,cx,cy,size,nameplate);
    return;
  }
  // The existing nameplate already shows the level at high zoom.
  const compact=size<36*textScale;
  const level=nameplate?'':compact?String(cell.lvl||1):markerLevelText(cell);
  const font=Math.min(18*textScale,size*(compact ? .38 : .29));
  target.font='850 '+font+'px "Pretendard Variable",Pretendard,Arial,sans-serif';
  const codeW=target.measureText(code).width,levelW=target.measureText(level).width;
  const gap=level?font*.34:0;
  const w=Math.min(size*.82,codeW+levelW+gap+font*.42),h=font*1.13;
  const x=cx-w/2,y=cy+size*.42-h;
  const textW=w-gap-font*.32,tagW=textW*codeW/(codeW+levelW);
  const divider=x+font*.16+tagW+gap/2;
  const style=season7NameStyle(owner);
  target.fillStyle='#101e1bf5';
  roundRectPath(target,x,y,w,h,h*.22);target.fill();
  if(style.bg){
    // Only recolor the owner. Keep the separate gold level readable.
    target.save();target.clip();
    target.fillStyle=style.bg;target.fillRect(x,y,level?divider-x:w,h);
    target.restore();
  }
  target.fillStyle=owner.color;
  if(level)target.fillRect(divider-font*.045,y+h*.15,font*.09,h*.70);
  else target.fillRect(x+w*.15,y+h*.91,w*.7,h*.09);
  target.fillStyle=style.ink||'#fff';
  target.fillText(code,x+font*.16+tagW/2,y+h*.54,tagW);
  if(level){
    target.fillStyle='#ffdf99';
    target.fillText(level,divider+gap/2+(textW-tagW)/2,y+h*.54,textW-tagW);
  }
}
function drawSeason7Names(target,markers,textScale=1){
  target.save();
  target.textAlign='center';target.textBaseline='middle';
  let codes;
  for(const marker of markers){
    if(marker.cell.poi==='gate'){
      if(target===ctx&&(marker.cx+marker.size<0||marker.cy+marker.size<0||marker.cx-marker.size>W||marker.cy-marker.size>H))continue;
      drawSeason7GateInscription(target,marker,textScale);
      continue;
    }
    if(marker.cell.poi==='season7_crystal'&&marker.cell.ally){
      codes??=season7TerritoryCodes(S.allies);
      drawSeason7CrystalOwner(target,marker,codes.get(marker.cell.ally),textScale);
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
  updateSeason7Focus(markers);
  drawSeason7Names(ctx,markers);
  if(!selKey&&!hoverKey)return;
  const bounds=markers.map(season7MarkerBox);
  for(const {nameplate,gateTag} of markers)if(nameplate||gateTag)bounds.push(nameplate||gateTag);
  for(const key of new Set([selKey,hoverKey])){
    const index=markers.findIndex(marker=>marker.key===key);
    if(index<0)continue;
    const {cell,cx,cy,rect}=markers[index],plate=bounds[index],text=siteLabel(cell);
    if(cell.poi==='gate'||markers[index].nameplate||markers[index].crossing||cellSize<=18)continue;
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
  for(const marker of markers){
    const {key,cell,rect,cx,cy,angle,along,across,nameplate}=marker;
    const size=visibleOnly?marker.size:marker.hitSize;
    const slot=season7Slot(marker,cellSize);
    if(Math.abs(sx-slot.cx)>slot.w/2||Math.abs(sy-slot.cy)>slot.h/2)continue;
    const gate=cell.poi==='gate';
    const dx=sx-cx,dy=sy-cy,cosine=Math.cos(angle),sine=Math.sin(angle);
    if(gate&&rect.edgeDir&&Math.abs(rect.edgeDir==='h'?dy:dx)>cellSize*.43)continue;
    const x=dx*cosine+dy*sine,y=dy*cosine-dx*sine;
    const exact=visibleOnly||marker.displaced||cell.offset||gate;
    const width=exact?size*along:Math.max(rect.w,size*along);
    const height=exact?size*across:Math.max(rect.h,size*across);
    const pad=visibleOnly?Math.min(3,Math.max(1,size*.08)):gate?Math.max(1,size*.08):5;
    if(nameplate&&sx>=nameplate.x&&sx<=nameplate.x+nameplate.w&&sy>=nameplate.y&&sy<=nameplate.y+nameplate.h)return key;
    if(Math.abs(x)>width/2+pad||Math.abs(y)>height/2+pad)continue;
    // A vertex's rectangular touch padding overlaps the centers of four
    // squares on narrow screens. Leave those corners available to the grid.
    if(visibleOnly&&rect.vertex&&cell.poi==='season7_crystal'&&
        Math.min(Math.abs(sx-slot.cx),Math.abs(sy-slot.cy))>cellSize*.39)continue;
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

  window.Season7FacilityView = {adapt, icon:season7Icon};
})();
