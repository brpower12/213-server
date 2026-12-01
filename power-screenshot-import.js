(()=>{
  'use strict';

  const exactName=value=>String(value??'').normalize('NFKC').trim().toLocaleLowerCase('ko').replace(/\s+/g,' ');
  const looseName=value=>exactName(value).replace(/[^\p{L}\p{N}]/gu,'');
  const displayPower=value=>value==null?'-':(value>=1000?Number((value/1000).toPrecision(12))+'G':value+'M');
  const cropType=/^image\/(?:jpeg|png)$/i;
  const uploadType=/^image\/(?:jpeg|png|webp)$/i;
  const imageName=/\.(?:jpe?g|png|webp)$/i;
  let active=null;

  function parsePower(text){
    const match=String(text??'').normalize('NFKC').trim().match(/^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*([MG])$/i);
    if(!match)return null;
    const whole=match[1].replace(/,/g,''),fraction=match[2]||'';
    const exponent=(match[3].toUpperCase()==='G'?3:0)-fraction.length;
    const number=Number(whole+fraction+'e'+exponent);
    return Number.isFinite(number)&&number>0&&number<=Number.MAX_SAFE_INTEGER?number:null;
  }

  function add(parent,tag,text,className){
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(className)node.className=className;
    parent.append(node);
    return node;
  }

  function current(state){
    if(active!==state)return false;
    try{return state.options.isCurrent()===true;}catch(_error){return false;}
  }

  function announce(state,message,error=false){
    state.message.textContent=message;
    state.message.classList.toggle('power-shot-error',error);
  }

  function releaseCrops(state){
    for(const url of state.urls)URL.revokeObjectURL(url);
    state.urls.clear();
  }

  function cropUrl(crop,state){
    if(crop instanceof Blob&&cropType.test(crop.type)){
      const url=URL.createObjectURL(crop);
      state.urls.add(url);
      return url;
    }
    if(typeof crop==='string'&&/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/i.test(crop))return crop;
    return '';
  }

  function close(){
    const state=active;
    if(!state)return;
    active=null;
    state.scan?.abort();
    if(state.nameLabelFrame)cancelAnimationFrame(state.nameLabelFrame);
    releaseCrops(state);
    if(state.dialog.open&&typeof state.dialog.close==='function')state.dialog.close();
    state.dialog.remove();
    document.body.classList.remove('power-shot-open');
    if(state.previousFocus?.isConnected){
      try{state.previousFocus.focus({preventScroll:true});}catch(_error){state.previousFocus.focus();}
    }
  }

  function memberOptions(row,select,state){
    const prompt=add(select,'option','공식 인원 선택');
    prompt.value='';
    const possible=looseName(row.nickname);
    const matches=possible?state.members.filter(member=>looseName(member.nickname)===possible).slice(0,3):[];
    if(matches.length<3&&possible.length>=2&&typeof window.identityDistance==='function'){
      const maxDistance=possible.length<=4?1:possible.length<=8?2:3;
      const closest=state.members
        .filter(member=>!matches.includes(member))
        .map(member=>({member,distance:window.identityDistance(row.nickname,member.nickname)}))
        .filter(result=>result.distance<=maxDistance)
        .sort((a,b)=>a.distance-b.distance)
        .slice(0,3-matches.length);
      matches.push(...closest.map(result=>result.member));
    }
    const possibleIds=new Set(matches.map(member=>member.id));
    const related=matches.length?add(select,'optgroup'):null;
    if(related)related.label='닉네임 확인 후보';
    const roster=add(select,'optgroup');
    roster.label='현재 연맹 명단';
    const counts=new Map();
    for(const member of state.members){
      const key=exactName(member.nickname);
      counts.set(key,(counts.get(key)||0)+1);
    }
    for(const member of [...matches,...state.members.filter(record=>!possibleIds.has(record.id))]){
      const suffix=counts.get(exactName(member.nickname))>1?' / 인원 '+member.id:'';
      const option=add(possibleIds.has(member.id)?related:roster,'option',member.nickname+suffix);
      option.value=member.id;
    }
    select.value=row.memberId;
  }

  function rowStatus(row){
    const questions=[];
    if(!row.memberId)questions.push(row.matches>1?'같은 닉네임이 여러 명입니다. 원본을 보고 해당 인원을 선택하세요.':'닉네임이 일치하지 않습니다. 원본을 보고 같은 인원인지 확인하세요.');
    if(row.power==null)questions.push('숫자와 M/G 단위를 확인하세요.');
    if(questions.length)return questions.join(' ');
    if(row.duplicate)return '같은 인원과 같은 값의 중복 행입니다.';
    if(row.conflict)return '같은 인원의 값이 다릅니다. 원본을 보고 한 행만 선택하세요.';
    if(row.power===row.member.currentPower)return '현재 1편대와 같습니다.';
    if(row.needsReview||row.edited)return '원본의 닉네임과 1편대가 이 인원과 일치하는지 확인하고 선택하세요.';
    return '공식 닉네임과 일치합니다.';
  }

  function scheduleMemberLabels(state){
    if(state.nameLabelFrame||!state.rows.length)return;
    state.nameLabelFrame=requestAnimationFrame(()=>{
      state.nameLabelFrame=0;
      if(active!==state)return;
      const measure=document.createElement('canvas').getContext('2d');
      if(!measure)return;
      const rows=state.rows.filter(row=>!row.card.hidden);
      if(!rows.length)return;
      const style=getComputedStyle(rows[0].select);
      measure.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const padding=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+16;
      const labels=rows.map(row=>{
        const label=row.member?row.select.selectedOptions[0]?.textContent||'':'';
        return measure.measureText(label).width>row.select.clientWidth-padding?label:'';
      });
      rows.forEach((row,index)=>{
        row.fullMemberText.textContent=labels[index];row.fullMemberText.hidden=!labels[index];
      });
    });
  }

  function refreshRows(state){
    const byMember=new Map();
    for(const row of state.rows){
      row.member=state.memberById.get(row.memberId);
      row.power=parsePower(row.input.value);
      row.duplicate=false;
      row.conflict=false;
      if(row.member&&row.power!=null){
        if(!byMember.has(row.memberId))byMember.set(row.memberId,[]);
        byMember.get(row.memberId).push(row);
      }
    }
    for(const group of byMember.values()){
      const values=new Map();
      for(const row of group){
        if(!values.has(row.power))values.set(row.power,[]);
        values.get(row.power).push(row);
      }
      for(const duplicates of values.values()){
        const preferred=duplicates.find(row=>!row.needsReview&&!row.edited)||duplicates[0];
        for(const row of duplicates){
          row.duplicate=row!==preferred;
          row.conflict=values.size>1;
        }
      }
    }
    let selected=0,availableMatches=0;
    const usable=current(state)&&!state.staged;
    for(const row of state.rows){
      row.available=usable&&Boolean(row.member)&&row.power!=null&&!row.duplicate&&row.power!==row.member.currentPower;
      row.requiresReview=!row.duplicate&&(!row.member||row.power==null||row.conflict||row.needsReview||row.edited);
      row.canBulk=row.available&&!row.requiresReview;
      row.card.hidden=row.duplicate;
      row.check.disabled=!row.available;
      if(!row.available)row.check.checked=false;
      row.select.disabled=!usable;
      row.select.title=row.member?.nickname||'';
      row.input.disabled=!usable;
      row.currentValue.textContent=displayPower(row.member?.currentPower);
      row.nextValue.textContent=displayPower(row.power);
      row.status.textContent=rowStatus(row);
      row.status.classList.toggle('power-shot-error',!row.member||row.power==null||row.conflict||row.needsReview);
      if(row.check.checked)selected++;
      if(row.canBulk&&!row.check.checked)availableMatches++;
    }
    state.stage.disabled=selected===0;
    state.bulk.disabled=availableMatches===0;
    state.bulk.hidden=state.rows.length===0||state.staged;
    state.count.textContent=state.staged?'입력칸 반영 완료':selected?selected+'개 선택됨':'선택된 항목 없음';
    scheduleMemberLabels(state);
  }

  function editRow(state,row,nextId){
    for(const item of state.rows){
      if(item===row||(item.memberId&&(item.memberId===row.memberId||item.memberId===nextId)))item.check.checked=false;
    }
    row.memberId=nextId;
    row.edited=true;
    refreshRows(state);
  }

  function groupReviewRows(state){
    const review=state.rows.filter(row=>row.requiresReview);
    const arranged=[];
    const seen=new Set();
    for(const row of review){
      if(!row.conflict)arranged.push(row.card);
      else if(!seen.has(row.memberId)){
        seen.add(row.memberId);
        arranged.push(...review.filter(item=>item.conflict&&item.memberId===row.memberId).map(item=>item.card));
      }
    }
    state.results.prepend(...arranged);
    return review.length;
  }

  function outsideArenaScope(state,result){
    if(result?.source!=='arena')return false;
    const tag=value=>exactName(value).replace(/^\[|\]$/g,'').replace(/\s/g,'');
    const server=value=>exactName(value).match(/^#?\s*(\d+)$/)?.[1];
    const seenTag=tag(result.allianceTag),expectedTag=tag(state.options.scopeAlliance);
    const seenServer=server(result.serverText),expectedServer=server(state.options.scopeServer);
    return Boolean((seenTag&&expectedTag&&seenTag!==expectedTag)||(seenServer&&expectedServer&&seenServer!==expectedServer));
  }

  function addResult(state,result,index){
    if(!result||typeof result!=='object')return;
    const nickname=typeof result.nickname==='string'?result.nickname.slice(0,150).trim():'';
    const powerText=typeof result.powerText==='string'?result.powerText.slice(0,80).trim():'';
    const key=exactName(nickname);
    const matches=key?state.members.filter(member=>exactName(member.nickname)===key):[];
    const row={
      nickname,matches:matches.length,memberId:matches.length===1?matches[0].id:'',
      needsReview:result.source==='arena'||Boolean(result.needsReview),edited:false
    };
    const card=add(state.results,'article',null,'power-shot-row');
    row.card=card;
    card.dataset.resultIndex=String(index);
    const title=add(card,'div',null,'power-shot-row-title');
    add(title,'strong',nickname||'닉네임을 읽지 못했습니다');
    const screen=result.source==='arena'?'경기장 사진':'스크린샷';
    const source=Number.isInteger(result.fileIndex)&&result.fileIndex>0?screen+' '+result.fileIndex:screen;
    add(title,'span',source,'power-shot-muted');
    const url=cropUrl(result.crop,state);
    if(url){
      row.crop=add(card,'details',null,'power-shot-crop');
      add(row.crop,'summary','원본 행');
      const pane=add(row.crop,'div');
      const image=add(pane,'img');
      image.alt=source+' 원본 행';
      image.src=url;
    }
    const fields=add(card,'div',null,'power-shot-fields');
    const memberLabel=add(fields,'label',null,'power-shot-field');
    add(memberLabel,'span','반영 대상');
    row.select=add(memberLabel,'select');
    row.select.dataset.role='member';
    row.select.setAttribute('aria-label',(nickname||'닉네임을 읽지 못한 행')+' 반영 대상');
    memberOptions(row,row.select,state);
    row.fullMemberText=add(memberLabel,'small',null,'power-shot-selected-name');
    row.fullMemberText.hidden=true;
    row.fullMemberText.setAttribute('aria-hidden','true');
    const powerLabel=add(fields,'label',null,'power-shot-field');
    add(powerLabel,'span','인식한 1편대');
    row.input=add(powerLabel,'input');
    row.input.dataset.role='power';
    row.input.type='text';
    row.input.maxLength=40;
    row.input.autocomplete='off';
    row.input.placeholder='예: 6.22G';
    row.input.value=powerText;
    row.input.setAttribute('aria-label',(nickname||'닉네임을 읽지 못한 행')+' 인식한 1편대');
    const value=add(card,'div',null,'power-shot-values');
    add(value,'span','현재');
    row.currentValue=add(value,'b');
    row.currentValue.dataset.role='current';
    add(value,'span','→');
    row.nextValue=add(value,'b');
    row.nextValue.dataset.role='next';
    const review=add(card,'div',null,'power-shot-review');
    row.status=add(review,'p');
    row.status.dataset.role='status';
    row.status.id='powerScreenshotRowStatus-'+index;
    const checkLabel=add(review,'label',null,'power-shot-check');
    row.check=add(checkLabel,'input');
    row.check.dataset.role='select';
    row.check.type='checkbox';
    row.check.setAttribute('aria-label',(nickname||'닉네임을 읽지 못한 행')+' 선택');
    row.check.setAttribute('aria-describedby',row.status.id);
    add(checkLabel,'span','이 행 선택');
    row.select.addEventListener('change',()=>editRow(state,row,row.select.value));
    row.input.addEventListener('input',()=>editRow(state,row,row.memberId));
    row.check.addEventListener('change',()=>{
      if(row.check.checked){
        for(const other of state.rows){
          if(other!==row&&other.memberId===row.memberId)other.check.checked=false;
        }
      }
      refreshRows(state);
    });
    state.rows.push(row);
  }

  function invalidate(state){
    state.picker.disabled=true;
    state.layout.disabled=true;
    state.progress.hidden=true;
    state.cancel.hidden=true;
    announce(state,'전투력 입력 화면이 변경되었습니다. 창을 닫고 서버와 연맹을 다시 확인하세요.',true);
    refreshRows(state);
  }

  async function scan(state,files){
    if(!current(state)){invalidate(state);return;}
    if(!files.length||state.scan||state.staged)return;
    const valid=files.filter(file=>uploadType.test(file.type)||(!file.type&&imageName.test(file.name)));
    releaseCrops(state);
    state.rows=[];
    state.results.replaceChildren();
    state.warnings.replaceChildren();
    state.warnings.hidden=true;
    state.empty.hidden=true;
    refreshRows(state);
    if(!valid.length){announce(state,'PNG, JPG 또는 WebP 스크린샷을 선택하세요.',true);return;}
    const engine=window.PowerScreenshotOcr;
    if(typeof engine?.scan!=='function'){announce(state,'이미지 인식 기능을 불러오지 못했습니다.',true);return;}
    const controller=new AbortController();
    state.scan=controller;
    const moveFocus=document.activeElement===state.picker;
    state.picker.disabled=true;
    state.layout.disabled=true;
    state.cancel.hidden=false;
    state.cancel.disabled=false;
    state.progress.hidden=false;
    state.progress.value=0;
    if(moveFocus)state.cancel.focus();
    announce(state,'스크린샷을 읽는 중입니다.');
    const report=progress=>{
      if(active!==state||state.scan!==controller)return;
      if(!current(state)){controller.abort();return;}
      const {index,total,stage}=progress||{};
      const fraction=Math.max(0,Math.min(1,Number(progress?.progress)||0));
      if(Number.isInteger(index)&&Number.isInteger(total)&&total>0){
        state.progress.value=Math.max(0,Math.min(1,(index-1+fraction)/total));
        const step=stage==='loading'?'인식 준비 중':'스크린샷 인식 중';
        announce(state,step+' / '+index+' / '+total);
      }
    };
    try{
      const result=await engine.scan(valid,{signal:controller.signal,onProgress:report,layout:state.layout.value});
      if(active!==state)return;
      if(!current(state)){invalidate(state);return;}
      if(controller.signal.aborted){announce(state,'스크린샷 인식을 취소했습니다.');return;}
      const rows=Array.isArray(result?.rows)?result.rows:[];
      const warnings=Array.isArray(result?.warnings)?result.warnings.filter(value=>typeof value==='string'):[];
      const eligibleRows=rows.filter(row=>!outsideArenaScope(state,row));
      const outside=rows.length-eligibleRows.length;
      if(outside)warnings.unshift(`선택한 서버나 연맹이 다른 경기장 인원 ${outside}건을 제외했습니다.`);
      if(valid.length!==files.length)warnings.unshift('지원하지 않는 형식의 파일은 제외했습니다.');
      if(warnings.length){
        warnings.forEach(warning=>add(state.warnings,'li',warning));
        state.warnings.hidden=false;
      }
      eligibleRows.forEach((row,index)=>addResult(state,row,index));
      refreshRows(state);
      let preselected=0;
      for(const row of state.rows){
        if(row.canBulk){row.check.checked=true;preselected++;}
        if(row.crop)row.crop.open=row.requiresReview;
      }
      const needsReview=groupReviewRows(state);
      state.empty.hidden=state.rows.length!==0;
      announce(state,state.rows.length?state.rows.length+'개 행을 읽었습니다. '+
        (needsReview?needsReview+'개 행의 인원 또는 1편대를 확인해 주세요.':preselected?'선택된 1편대를 확인해 주세요.':'바뀐 1편대 값이 없습니다.'):'스크린샷 인식이 끝났습니다.');
    }catch(_error){
      if(active!==state)return;
      if(!current(state)){invalidate(state);return;}
      announce(state,controller.signal.aborted?'스크린샷 인식을 취소했습니다.':'스크린샷을 읽지 못했습니다. 파일을 확인하고 다시 선택하세요.',!controller.signal.aborted);
    }finally{
      if(active===state){
        const focusPicker=document.activeElement===state.cancel;
        state.scan=null;
        state.cancel.hidden=true;
        state.progress.hidden=true;
        state.picker.disabled=!current(state);
        state.layout.disabled=state.picker.disabled;
        if(focusPicker&&!state.picker.disabled)state.picker.focus();
        refreshRows(state);
      }
    }
  }

  function stage(state){
    if(!current(state)){invalidate(state);return;}
    if(state.staged)return;
    refreshRows(state);
    const picked=new Map();
    for(const row of state.rows){
      if(row.available&&row.check.checked)picked.set(row.memberId,{id:row.memberId,power:row.power});
    }
    if(!picked.size)return;
    let result;
    try{result=state.options.onStage([...picked.values()]);}
    catch(_error){announce(state,'입력칸에 반영하지 못했습니다. 입력 화면을 확인하세요.',true);return;}
    if(active!==state)return;
    const success=Number.isInteger(result?.applied)&&result.applied>0;
    state.staged=success;
    if(success){
      state.picker.disabled=true;
      state.layout.disabled=true;
      state.summary.scrollTop=0;
    }
    announce(state,typeof result?.message==='string'&&result.message?result.message:
      success?result.applied+'개 1편대 입력칸에 반영했습니다. 창을 닫고 변경사항을 저장하세요.':'반영하지 못했습니다. 입력 화면을 다시 확인하세요.',!success);
    refreshRows(state);
  }

  function open(options){
    if(typeof options?.isCurrent!=='function'||typeof options?.onStage!=='function')return false;
    close();
    const dialog=document.createElement('dialog');
    dialog.id='powerScreenshotDialog';
    dialog.className='power-shot-dialog';
    dialog.setAttribute('aria-labelledby','powerScreenshotTitle');
    dialog.setAttribute('aria-describedby','powerScreenshotHelp');
    dialog.setAttribute('aria-modal','true');
    dialog.innerHTML='<header class="power-shot-header"><div><h2 id="powerScreenshotTitle">스크린샷 인식</h2><p id="powerScreenshotScope"></p></div><button type="button" class="btn" id="powerScreenshotClose">닫기</button></header>'+
      '<div class="power-shot-main"><p id="powerScreenshotHelp">연맹 멤버 또는 폭풍 경기장 화면을 올려 주세요. 경기장에서 읽은 행은 명단과 전투력을 직접 확인해 주세요.</p>'+
      '<div class="power-shot-actions"><label class="power-shot-field power-shot-layout"><span>화면 종류</span><select id="powerScreenshotLayout"><option value="auto">자동 구분</option><option value="members">연맹 멤버</option><option value="arena">폭풍 경기장</option></select></label><input type="file" id="powerScreenshotFiles" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" multiple hidden><button type="button" id="powerScreenshotPicker" class="btn">스크린샷 선택</button><button type="button" id="powerScreenshotCancel" class="btn" hidden>인식 취소</button><button type="button" id="powerScreenshotSelectMatches" class="btn" hidden>일치 항목 선택</button></div>'+
      '<p id="powerScreenshotStatus" class="power-shot-status" role="status"></p><progress id="powerScreenshotProgress" aria-label="스크린샷 인식 진행률" max="1" hidden></progress>'+
      '<ul id="powerScreenshotWarnings" class="power-shot-warnings" hidden></ul><p id="powerScreenshotEmpty" class="power-shot-muted" hidden>인식한 행이 없습니다. 닉네임과 1편대가 선명한 스크린샷을 선택하세요.</p><div id="powerScreenshotResults" class="power-shot-results"></div></div>'+
      '<footer class="power-shot-footer"><span id="powerScreenshotSelectionCount" aria-live="polite"></span><button type="button" class="btn primary" id="powerScreenshotStage" disabled>선택한 1편대 반영</button></footer>';
    const el=id=>dialog.querySelector('#powerScreenshot'+id);
    const memberById=new Map();
    for(const member of Array.isArray(options.members)?options.members:[]){
      if(typeof member?.id==='string'&&member.id&&typeof member.nickname==='string'&&member.nickname.trim()&&!memberById.has(member.id))memberById.set(member.id,member);
    }
    const state={
      options,dialog,memberById,previousFocus:document.activeElement,urls:new Set(),rows:[],
      members:[...memberById.values()].sort((a,b)=>a.nickname.localeCompare(b.nickname,'ko')),
      picker:el('Picker'),layout:el('Layout'),cancel:el('Cancel'),bulk:el('SelectMatches'),stage:el('Stage'),
      message:el('Status'),progress:el('Progress'),warnings:el('Warnings'),empty:el('Empty'),results:el('Results'),
      count:el('SelectionCount'),summary:dialog.querySelector('.power-shot-main'),scan:null,staged:false
    };
    active=state;
    if(!current(state)){active=null;return false;}
    el('Scope').textContent=String(options.scopeLabel??'');
    el('Close').addEventListener('click',close);
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    const files=el('Files');
    state.picker.addEventListener('click',()=>files.click());
    files.addEventListener('change',()=>{
      const selected=Array.from(files.files||[]);
      files.value='';
      scan(state,selected);
    });
    state.cancel.addEventListener('click',()=>{
      state.scan?.abort();
      state.cancel.disabled=true;
      announce(state,'스크린샷 인식을 취소하는 중입니다.');
    });
    state.bulk.addEventListener('click',()=>{
      refreshRows(state);
      for(const row of state.rows){if(row.canBulk)row.check.checked=true;}
      refreshRows(state);
    });
    state.stage.addEventListener('click',()=>stage(state));
    document.body.append(dialog);
    document.body.classList.add('power-shot-open');
    if(typeof dialog.showModal==='function')dialog.showModal();
    else{
      dialog.setAttribute('open','');
      dialog.setAttribute('role','dialog');
      dialog.classList.add('power-shot-fallback');
      dialog.addEventListener('keydown',event=>{
        if(event.key==='Escape'){event.preventDefault();close();return;}
        if(event.key!=='Tab')return;
        const controls=[...dialog.querySelectorAll('button,input,select,summary')].filter(control=>!control.disabled&&control.getClientRects().length);
        const first=controls[0],last=controls[controls.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      });
    }
    if(!state.members.length){
      state.picker.disabled=true;
      state.layout.disabled=true;
      announce(state,'선택한 연맹에 반영할 인원이 없습니다.');
    }
    refreshRows(state);
    (state.picker.disabled?el('Close'):state.picker).focus();
    return true;
  }

  window.addEventListener('resize',()=>{if(active)scheduleMemberLabels(active);});
  window.PowerScreenshotImport={open,close};
})();
