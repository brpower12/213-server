(function () {
  'use strict';

  const CDN='https://cdn.jsdelivr.net';
  const WORKER_PATH=CDN+'/npm/tesseract.js@5.1.1/dist/worker.min.js';
  const CORE_PATH=CDN+'/npm/tesseract.js-core@5.1.1';
  const LANGUAGE_PATH=CDN+'/gh/tesseract-ocr/tessdata_fast@4.1.0';
  const MAX_FILES=12;
  const MAX_FILE_BYTES=12*1024*1024;
  const MAX_SOURCE_PIXELS=24000000;
  const MAX_ROWS=160;
  const MAX_POWER_RECHECKS_PER_LANE=12;
  // The two text lanes begin to the right of each member portrait.
  const LANES=[{left:.165,right:.501},{left:.623,right:.985}];
  const ARENA_LANE={left:.32,right:.75};
  const ARENA_TITLE_RE=/폭풍경기장|stormarena/u;
  const ARENA_HEADER_NAMES=[/(?:랭킹|ranking|rank)/u,/(?:서바이버|survivor)/u,/(?:포인트|points)/u];
  const ARENA_HEADER_LABEL_RE=/^(?:랭킹|ranking|rank|서바이버|survivor|포인트|points)$/u;
  const ARENA_TAG_RE=/^\[\s*([\p{L}\p{N}_-]{1,12})\s*\]\s*(.*)$/u;
  const POWER_RE=/(^|[^\p{L}\p{N}.])([0-9OIl]{1,6}(?:\s*[.,·]\s*[0-9OIl]{1,5})?)\s*([GgMm])(?=$|[^\p{L}\p{N}])/gu;
  const UNSURE_POWER_RE=/([0-9OIl]{1,6}[.,·][0-9OIl]{2,4})\s*$/u;
  const ARENA_PARTIAL_POWER_RE=/(^|[^\p{L}\p{N}.])([0-9OIl]{1,6}[.,·][0-9OIl]{2,4})(?=$|[^\p{L}\p{N}.])/u;
  const NON_MEMBER_RE=/^(?:멤버|연맹원|연맹장|부연맹장|연맹\s*(?:관리|직책|순위)|경기장\s*전투력|전투력|접속\s*(?:중|상태)|온라인|오프라인|산업\s*(?:레벨|수치)?|순위|활동|members?|(?:online|offline|leader|rank|power)|[0-9]+\s*(?:초|분|시간|일|주)\s*(?:전)?|[0-9]+\s*(?:h|d|m)\s+ago)$/iu;

  function abortError() {
    return new DOMException('사진 인식이 취소되었습니다.','AbortError');
  }

  function checkAbort(signal) {
    if(signal?.aborted)throw abortError();
  }

  function startWorker(signal) {
    checkAbort(signal);
    const source=new Blob([`importScripts(${JSON.stringify(WORKER_PATH)});`],{type:'text/javascript'});
    const url=URL.createObjectURL(source);
    let worker;
    try{worker=new Worker(url);}catch(error){URL.revokeObjectURL(url);throw error;}
    let nextJob=0;

    // Use the pinned worker's serial message API so we can terminate it even during startup.
    function run(action,payload,{timeout=30000,progress,transfer=[]}={}) {
      checkAbort(signal);
      return new Promise((resolve,reject)=>{
        const jobId=String(++nextJob);
        const finish=(callback,value)=>{
          clearTimeout(timer);
          signal?.removeEventListener('abort',abort);
          worker.removeEventListener('message',message);
          worker.removeEventListener('error',failed);
          callback(value);
        };
        const abort=()=>finish(reject,abortError());
        const failed=event=>{
          event.preventDefault();
          finish(reject,new Error('사진 인식 작업을 시작할 수 없습니다.'));
        };
        const message=({data})=>{
          if(data?.jobId!==jobId||data.action!==action)return;
          if(data.status==='resolve')finish(resolve,data.data);
          if(data.status==='reject')finish(reject,new Error('사진 인식 작업을 완료할 수 없습니다.'));
          if(data.status==='progress'&&Number.isFinite(data.data?.progress))progress?.(data.data.progress);
        };
        const timer=setTimeout(()=>finish(reject,new Error('사진 인식 시간이 초과되었습니다.')),timeout);
        signal?.addEventListener('abort',abort,{once:true});
        worker.addEventListener('message',message);
        worker.addEventListener('error',failed);
        try{worker.postMessage({workerId:'power-screenshot',jobId,action,payload},transfer);}
        catch(error){finish(reject,error);}
      });
    }

    return {run,close(){worker.terminate();URL.revokeObjectURL(url);}};
  }

  async function prepareWorker(worker,notify) {
    await worker.run('load',{options:{corePath:CORE_PATH,lstmOnly:true}},{progress:value=>notify(value*.25)});
    await worker.run('loadLanguage',{langs:['eng','kor'],options:{langPath:LANGUAGE_PATH,gzip:false,lstmOnly:true}},{
      timeout:60000,progress:value=>notify(.25+value*.60)
    });
    await worker.run('initialize',{langs:['eng','kor'],oem:1,config:{}},{progress:value=>notify(.85+value*.15)});
  }

  async function validateImage(file) {
    if(file.size>MAX_FILE_BYTES)throw new Error('파일 크기가 12MB를 넘습니다.');
    const header=new Uint8Array(await file.slice(0,24).arrayBuffer());
    const png=[137,80,78,71,13,10,26,10].every((byte,index)=>header[index]===byte);
    const jpeg=header[0]===255&&header[1]===216&&header[2]===255;
    const webp=String.fromCharCode(...header.slice(0,4))==='RIFF'&&String.fromCharCode(...header.slice(8,12))==='WEBP';
    if(!png&&!jpeg&&!webp)throw new Error('PNG, JPG 또는 WebP 이미지를 선택해 주세요.');
    if(png&&header.length===24&&String.fromCharCode(...header.slice(12,16))==='IHDR'){
      const dimensions=new DataView(header.buffer);
      if(dimensions.getUint32(16)*dimensions.getUint32(20)>MAX_SOURCE_PIXELS){
        throw new Error('해상도가 너무 높습니다. 연맹원 목록 화면만 올려 주세요.');
      }
    }
  }

  function canvasOf(width,height) {
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    return canvas;
  }

  async function readImage(file,signal) {
    await validateImage(file);
    checkAbort(signal);
    const url=URL.createObjectURL(file),image=new Image();
    try{
      await new Promise((resolve,reject)=>{
        const finish=(callback,value)=>{
          clearTimeout(timer);
          signal?.removeEventListener('abort',abort);
          image.onload=null;image.onerror=null;
          callback(value);
        };
        const abort=()=>finish(reject,abortError());
        const timer=setTimeout(()=>finish(reject,new Error('이미지를 여는 데 시간이 너무 오래 걸립니다.')),12000);
        signal?.addEventListener('abort',abort,{once:true});
        image.onload=()=>finish(resolve);
        image.onerror=()=>finish(reject,new Error('이미지를 열 수 없습니다.'));
        image.src=url;
      });
      checkAbort(signal);
      const width=image.naturalWidth,height=image.naturalHeight;
      if(width<180||height<140)throw new Error('이미지가 너무 작습니다. 연맹원 목록이 나온 원본 사진을 올려 주세요.');
      if(width*height>MAX_SOURCE_PIXELS)throw new Error('해상도가 너무 높습니다. 연맹원 목록 화면만 올려 주세요.');
      const scale=Math.min(1120/width,2800/height,Math.max(1,900/width));
      const canvas=canvasOf(Math.round(width*scale),Math.round(height*scale));
      const ctx=canvas.getContext('2d',{alpha:false});
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);
      return canvas;
    }finally{
      image.removeAttribute('src');
      URL.revokeObjectURL(url);
    }
  }

  function encode(canvas,type='image/png',quality) {
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
      if(blob)resolve(blob);
      else reject(new Error('인식할 이미지 영역을 준비하지 못했습니다.'));
    },type,quality));
  }

  function collectLines(data) {
    const lines=(data?.blocks||[]).flatMap(block=>
      (block.paragraphs||[]).flatMap(paragraph=>paragraph.lines||[]));
    return lines.map(line=>({...line,text:String(line.text||'').normalize('NFKC').trim()}))
      .filter(line=>line.text&&line.bbox?.x1>line.bbox?.x0&&line.bbox?.y1>line.bbox?.y0)
      .sort((a,b)=>a.bbox.y0-b.bbox.y0||a.bbox.x0-b.bbox.x0);
  }

  function readPower(line) {
    const matches=[...line.text.matchAll(POWER_RE)];
    if(!matches.length){
      const raw=UNSURE_POWER_RE.exec(line.text);
      return raw?{powerText:raw[1],at:raw.index,uncertain:true,hasUnit:false}:null;
    }
    if(matches.length>1)return null;
    const match=matches[0],at=match.index+match[1].length;
    const powerText=match[2].replace(/\s/g,'')+match[3].toUpperCase();
    const suffix=line.text.slice(match.index+match[0].length);
    if(/^\s*(?:(?:ago|left|remaining)\b|(?:초|분|시간|일|전|남음)(?=$|[\s.,!?]))/iu.test(suffix))return null;
    const uncertain=!/^[0-9]+(?:\.[0-9]+)?[GM]$/.test(powerText)||Number(powerText.slice(0,-1))<=0||Number(line.confidence)<76;
    return {powerText,at,uncertain,hasUnit:true};
  }

  function looksLikeName(text) {
    return text.length<=56&&/[\p{L}\p{N}]/u.test(text)&&!NON_MEMBER_RE.test(text)&&
      !/^\d{1,3}\s*[.)]?$/u.test(text)&&!/^\d{1,2}\s*[:：]\s*\d{2}/u.test(text)&&
      !/^(?:\d\s*)?(?:[시분간초일]\s*){1,3}(?:전|편)?$/u.test(text)&&!readPower({text});
  }

  function powerBox(line,power) {
    const start=[...line.text.slice(0,power.at).replace(/\s/g,'')].length;
    const length=power.powerText.length;
    const letters=(line.words||[]).flatMap(word=>word.symbols||[]);
    if(letters.length!==[...line.text.replace(/\s/g,'')].length)return line.bbox;
    const first=letters[start]?.bbox,last=letters[start+length-1]?.bbox;
    return first&&last?{x0:first.x0,x1:last.x1,y0:line.bbox.y0,y1:line.bbox.y1}:line.bbox;
  }

  function findRows(lines,frameWidth) {
    const rows=[];
    let previousPowerY=-Infinity;
    for(let i=0;i<lines.length;i++){
      const value=lines[i],power=readPower(value);
      if(!power)continue;
      const box=value.bbox;
      const leftBound=frameWidth*.109,maxDistance=frameWidth*.082;
      let name=null;
      for(let j=i-1;j>=0;j--){
        const candidate=lines[j],b=candidate.bbox;
        if(box.y0-b.y0>maxDistance||b.y0<=previousPowerY)break;
        if(b.y1>box.y0+frameWidth*.012||b.x0>leftBound||b.x0>box.x0+frameWidth*.04||!looksLikeName(candidate.text))continue;
        name=candidate;break;
      }
      previousPowerY=box.y0;
      const valueBox=powerBox(value,power);
      const strongValue=power.hasUnit&&Number(value.confidence)>=80&&valueBox.x0>=frameWidth*.060&&valueBox.x0<=frameWidth*.135;
      if(!name&&!strongValue)continue;
      const nickname=name?.text||'';
      rows.push({nickname,powerText:power.powerText,valueBox,
        top:name?.bbox.y0??Math.max(0,box.y0-frameWidth*.055),bottom:Math.max(name?.bbox.y1||0,box.y1),
        needsReview:!name||power.uncertain||Number(name.confidence)<81||/[.·…]{2,}|[�]|[가-힣]\s+[가-힣]/u.test(nickname)||nickname.length===1});
    }
    return rows;
  }

  function isArenaName(text) {
    const normalized=text.toLocaleLowerCase('ko').replace(/[^\p{L}\p{N}]/gu,'');
    return looksLikeName(text)&&!/^(?:#\s*\d{1,4}|\[\s*[^\]]+\s*\])$/u.test(text)&&
      !ARENA_TITLE_RE.test(normalized)&&!ARENA_HEADER_LABEL_RE.test(normalized);
  }

  function readArenaPower(line) {
    const initial=readPower(line);
    if(initial?.hasUnit)return initial;
    const raw=ARENA_PARTIAL_POWER_RE.exec(line.text);
    return raw?{powerText:raw[2],at:raw.index+raw[1].length,uncertain:true,hasUnit:false}:null;
  }

  function findArenaRows(lines,frameWidth) {
    const rows=[];
    let previousPowerY=-Infinity;
    for(const [index,value] of lines.entries()){
      const power=readArenaPower(value);
      if(!power)continue;
      const box=value.bbox,valueBox=powerBox(value,power);
      if(valueBox.x0<frameWidth*.042||valueBox.x0>frameWidth*.265)continue;
      let name=null,tagOnly=null;
      for(let i=index-1;i>=0;i--){
        const line=lines[i],b=line.bbox;
        const gap=box.y0-b.y0;
        if(gap>frameWidth*.137||b.y0<=previousPowerY)break;
        if(gap<frameWidth*.024||b.y1>box.y1+frameWidth*.028||b.x0>frameWidth*.117||b.x0>valueBox.x0+frameWidth*.016)continue;
        const tag=ARENA_TAG_RE.exec(line.text);
        if(tag&&!tag[2]){tagOnly??={line,tag:tag[1]};continue;}
        if(!isArenaName(line.text))continue;
        name=line;break;
      }
      previousPowerY=box.y0;
      if(!name&&!tagOnly)continue;
      const tag=name&&ARENA_TAG_RE.exec(name.text),nickname=tag?tag[2].trim():name?.text||'';
      if(name&&!isArenaName(nickname))continue;
      const topLine=name||tagOnly.line;
      const row={nickname,powerText:power.powerText,valueBox,top:topLine.bbox.y0,bottom:Math.max(topLine.bbox.y1,box.y1),needsReview:true};
      if(tag||tagOnly)row.allianceTag=tag?.[1]||tagOnly.tag;
      for(let i=index+1;i<lines.length;i++){
        const line=lines[i];
        if(line.bbox.y0-box.y0>frameWidth*.09)break;
        const server=/^#\s*(\d{1,4})$/u.exec(line.text);
        if(!server||line.bbox.x0>frameWidth*.115||line.bbox.y0<box.y1-frameWidth*.007)continue;
        row.serverText='#'+server[1];row.bottom=Math.max(row.bottom,line.bbox.y1);
        break;
      }
      rows.push(row);
    }
    return rows;
  }

  async function recognizeCanvas(canvas,worker,options,progress) {
    const image=new Uint8Array(await (await encode(canvas)).arrayBuffer());
    return worker.run('recognize',{
      image,options:{user_defined_dpi:'300',...options},
      output:{blocks:true,text:false,hocr:false,tsv:false}
    },{transfer:[image.buffer],progress});
  }

  async function inspectArenaHeader(source,worker,progress) {
    const height=Math.min(source.height,Math.ceil(source.width*.93));
    const top=canvasOf(source.width,height);
    try{
      top.getContext('2d',{alpha:false}).drawImage(source,0,0,source.width,height,0,0,top.width,top.height);
      const lines=collectLines(await recognizeCanvas(top,worker,{tessedit_pageseg_mode:'11'},progress));
      const header=lines.map(({text,bbox})=>({text:text.toLocaleLowerCase('ko').replace(/[^\p{L}\p{N}]/gu,''),bbox}));
      const title=ARENA_TITLE_RE.test(header.filter(line=>line.bbox.y0<source.width*.205&&line.bbox.x0>source.width*.22&&line.bbox.x1<source.width*.78)
        .map(line=>line.text).join(''));
      for(const label of header){
        if(!ARENA_HEADER_NAMES.some(pattern=>pattern.test(label.text)))continue;
        const near=header.filter(line=>Math.abs(line.bbox.y0-label.bbox.y0)<=source.width*.045);
        const rankColumns=near.map(line=>line.text).join('');
        if(ARENA_HEADER_NAMES[1].test(rankColumns)&&ARENA_HEADER_NAMES[2].test(rankColumns)){
          return {isArena:true,top:Math.max(...near.map(line=>line.bbox.y1))+Math.round(source.width*.012)};
        }
      }
      // Do not capture the podium if the title is present but its list headings are illegible.
      return {isArena:title,top:title?Math.min(source.height-1,Math.round(source.width*.78)):0};
    }finally{top.width=0;top.height=0;}
  }

  async function recheckPower(column,row,worker,frameWidth,arena) {
    const box=row.valueBox,padding=Math.ceil(frameWidth*.009);
    const x=arena?Math.max(0,Math.min(box.x0-padding,Math.round(frameWidth*.068))):Math.max(0,box.x0-padding);
    const y=Math.max(0,box.y0-padding);
    const right=arena?Math.max(box.x1+padding,Math.round(frameWidth*.277)):box.x1+padding;
    const width=Math.min(column.width-x,right-x),height=Math.min(column.height-y,box.y1+padding-y);
    const crop=canvasOf(width*2,height*2);
    try{
      crop.getContext('2d',{alpha:false}).drawImage(column,x,y,width,height,0,0,crop.width,crop.height);
      const options={tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.GM'};
      const result=collectLines(await recognizeCanvas(crop,worker,options)).map(readPower).filter(Boolean);
      const candidate=result.length===1?result[0]:null;
      if(candidate?.hasUnit&&!candidate.uncertain)row.powerText=candidate.powerText;
    }finally{crop.width=0;crop.height=0;}
  }

  async function makeCrop(source,lane,row) {
    const padding=Math.round(source.width*.025);
    const x=Math.max(0,Math.round(lane.left*source.width)-padding);
    const y=Math.max(0,row.top-padding);
    const width=Math.min(source.width-x,Math.round(lane.right*source.width)+padding-x);
    const height=Math.min(source.height-y,row.bottom+padding-y);
    const scale=Math.min(1,420/width,180/height),crop=canvasOf(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)));
    try{
      crop.getContext('2d',{alpha:false}).drawImage(source,x,y,width,height,0,0,crop.width,crop.height);
      return await encode(crop,'image/jpeg',.78);
    }finally{crop.width=0;crop.height=0;}
  }

  async function scanImage(source,worker,signal,notify,limit,requestedLayout) {
    const detected=requestedLayout==='members'?{isArena:false,top:0}:
      await inspectArenaHeader(source,worker,value=>notify(value*.15));
    const arena=requestedLayout==='arena'||detected.isArena;
    const layout=arena?'arena':'members',lanes=arena?[ARENA_LANE]:LANES;
    const top=arena?detected.top:0;
    const progress=(index,value)=>notify(.15+.85*(index+value)/lanes.length);
    const rows=[];
    for(const [index,lane] of lanes.entries()){
      checkAbort(signal);
      const left=Math.round(source.width*lane.left),width=Math.round(source.width*lane.right)-left;
      const column=canvasOf(width,source.height-top);
      try{
        column.getContext('2d',{alpha:false}).drawImage(source,left,top,width,column.height,0,0,width,column.height);
        const data=await recognizeCanvas(column,worker,{tessedit_pageseg_mode:'11'},value=>progress(index,value*.8));
        const reader=arena?findArenaRows:findRows;
        const recognized=reader(collectLines(data),source.width);
        const needsRecheck=recognized.filter(row=>!/^[0-9]+(?:\.[0-9]+)?[GM]$/.test(row.powerText)||arena&&/^\d+G$/.test(row.powerText))
          .slice(0,MAX_POWER_RECHECKS_PER_LANE);
        for(const [step,row] of needsRecheck.entries()){
          checkAbort(signal);
          await recheckPower(column,row,worker,source.width,arena);
          progress(index,.8+.2*(step+1)/needsRecheck.length);
        }
        rows.push(...recognized.map(row=>({...row,lane,index,top:row.top+top,bottom:row.bottom+top})));
      }finally{column.width=0;column.height=0;}
    }
    const chosen=rows.sort((a,b)=>a.top-b.top||a.index-b.index).slice(0,limit);
    const result=[];
    for(const {nickname,powerText,needsReview,allianceTag,serverText,lane,...row} of chosen){
      checkAbort(signal);
      result.push({nickname,powerText,needsReview,source:layout,...(allianceTag?{allianceTag}:{}),...(serverText?{serverText}:{}),
        crop:await makeCrop(source,lane,row)});
    }
    return {rows:result,layout,truncated:chosen.length<rows.length};
  }

  async function scan(files,{signal,onProgress,layout='auto'}={}) {
    checkAbort(signal);
    const selected=Array.from(files||[]),input=selected.slice(0,MAX_FILES),rows=[],warnings=[];
    if(input.length<selected.length)warnings.push(`사진은 한 번에 ${MAX_FILES}장까지 인식합니다.`);
    let worker=null;
    try{
      for(const [position,file] of input.entries()){
        checkAbort(signal);
        const index=position+1;
        const notify=(stage,progress)=>onProgress?.({index,total:input.length,stage,progress:Math.max(0,Math.min(1,progress))});
        let image;
        try{image=await readImage(file,signal);}
        catch(error){
          checkAbort(signal);
          warnings.push(`${index}번 사진: ${error.message||'이미지를 열 수 없습니다.'}`);
          continue;
        }
        try{
          if(!worker){
            notify('loading',0);
            try{worker=startWorker(signal);await prepareWorker(worker,value=>notify('loading',value));}
            catch(error){checkAbort(signal);throw new Error('사진 인식 도구를 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.');}
          }
          notify('recognizing',0);
          try{
            const result=await scanImage(image,worker,signal,value=>notify('recognizing',value),MAX_ROWS-rows.length,layout);
            checkAbort(signal);
            rows.push(...result.rows.map(row=>({...row,fileIndex:index})));
            if(!result.rows.length)warnings.push(result.layout==='arena'
              ?`${index}번 사진: 경기장 순위 목록에서 닉네임과 전투력을 함께 읽지 못했습니다. 두 값이 보이는 원본 사진을 확인해 주세요.`
              :`${index}번 사진: 닉네임과 전투력을 함께 읽은 인원이 없습니다. 원본 사진에서 두 값이 보이는지 확인해 주세요.`);
            if(result.truncated||rows.length>=MAX_ROWS&&index<input.length){
              warnings.push(`한 번에 최대 ${MAX_ROWS}개 후보를 표시합니다. 나머지 사진은 나누어 올려 주세요.`);
              break;
            }
          }catch(error){
            checkAbort(signal);
            warnings.push(`${index}번 사진: ${error.message||'사진을 인식하지 못했습니다.'}`);
            worker.close();worker=null;
          }
          notify('complete',1);
        }finally{image.width=0;image.height=0;}
      }
      return {rows,warnings};
    }finally{worker?.close();}
  }

  window.PowerScreenshotOcr={scan};
})();
