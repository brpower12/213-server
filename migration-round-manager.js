let migrationRoundState=null;
let migrationRoundReadSeq=0;
let migrationRoundConnected=false;
let migrationRoundPending=false;
let migrationRoundEdit=null;

function migrationRoundOwner(){
  try{return embeddedPermissionGranted()&&window.parent.canManageMigrationRound()===true;}
  catch(_error){return false;}
}
function canUseMigrationRoundControls(){
  const settings=$('migration-round-controls').closest('#capacity-details');
  return (!settings||settings.classList.contains('on'))&&migrationRoundOwner();
}
function syncRoundControls(){
  const panel=$('migration-round-controls');
  if(!panel)return;
  const visible=canUseMigrationRoundControls(),ready=visible&&migrationRoundConnected&&!!migrationRoundState;
  panel.hidden=!visible;
  const status=$('migration-round-settings-status');
  if(status)status.textContent=$('migrationRoundLabel').textContent;
  $('migration-round-start').hidden=!ready||!ROUND_CLOSED;
  $('migration-round-close').hidden=!ready||ROUND_CLOSED;
  for(const id of ['migration-round-input','migration-round-open','migration-round-close']){
    $(id).disabled=!ready||migrationRoundPending;
  }
  $('migration-round-feedback').textContent=ready?'':'접수 상태를 확인한 뒤 열거나 마감할 수 있습니다. 연결이 되지 않으면 새로고침해 주세요.';
  const dialog=$('migration-round-dialog');
  if(!visible&&dialog.open&&!migrationRoundPending)dialog.close();
}
function parseManagerRoundState(data){
  if(data?.result!=='ok'||data.roundVersion!==1||!ROUND_PATTERN.test(data.applicationRound||'')||
      !['open','closed'].includes(data.status)||!Number.isSafeInteger(data.revision)||data.revision<0||
      !Array.isArray(data.closedRounds)||!data.closedRounds.every(round=>typeof round==='string'&&ROUND_PATTERN.test(round))||
      data.closedRounds.includes(data.applicationRound)!==(data.status==='closed'))return null;
  return data;
}
async function refreshMigrationRound(){
  const request=++migrationRoundReadSeq;
  if(!embeddedPermissionGranted())return null;
  try{
    const state=parseManagerRoundState(await api('getMigrationRound'));
    if(request!==migrationRoundReadSeq||!embeddedPermissionGranted())return null;
    if(!state)throw new Error('Invalid round status');
    migrationRoundState=state;
    migrationRoundConnected=true;
    APPLICATION_ROUND=state.applicationRound;
    CLOSED_ROUNDS=state.closedRounds;
    ROUND_CLOSED=state.status==='closed';
    return state;
  }catch(_error){
    if(request===migrationRoundReadSeq)migrationRoundConnected=false;
    return null;
  }finally{
    if(request===migrationRoundReadSeq){updateRoundCounts();syncRoundControls();}
  }
}
function showMigrationRoundDialog(operation){
  if(!canUseMigrationRoundControls()||!migrationRoundConnected||!migrationRoundState||migrationRoundPending)return;
  if(operation!==(ROUND_CLOSED?'open':'close'))return;
  const input=$('migration-round-input'),next=operation==='open'?input.value.trim():APPLICATION_ROUND;
  const feedback=$('migration-round-feedback');
  if(operation==='open'&&(!ROUND_PATTERN.test(next)||next<=APPLICATION_ROUND||CLOSED_ROUNDS.includes(next))){
    feedback.textContent='마감된 회차 이후의 새 회차를 YYYY-MM 형식으로 입력해 주세요.';
    input.focus();
    return;
  }
  migrationRoundEdit={operation,applicationRound:next,expectedRevision:migrationRoundState.revision};
  $('migration-round-dialog-title').textContent=operation==='open'?'새 이민 접수 열기':'이민 접수 마감';
  $('migration-round-dialog-description').textContent=operation==='open'
    ?`${roundLabel(next)} 신청 접수를 시작합니다.`
    :`${roundLabel(next)} 신청 접수를 마감합니다. 신청 명단은 이전 이민 기록에 표시됩니다.`;
  $('migration-round-confirm').textContent=operation==='open'?'접수 열기':'접수 마감';
  $('migration-round-secret').value='';
  $('migration-round-dialog-error').textContent='';
  $('migration-round-dialog').showModal();
  $('migration-round-secret').focus();
}
async function writeMigrationRound(edit,secret){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
    const response=await fetch(SHEET,{
      method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},credentials:'omit',cache:'no-store',
      signal:controller.signal,body:JSON.stringify({action:'setMigrationRound',...edit,roundAdminSecret:secret})
    });
    if(!response.ok)throw new Error('Round write response unavailable');
    return await response.json();
  }finally{clearTimeout(timer);}
}
async function confirmMigrationRound(event){
  event.preventDefault();
  const edit=migrationRoundEdit,dialog=$('migration-round-dialog'),secretField=$('migration-round-secret');
  const secret=secretField.value;
  if(!edit||!secret||!canUseMigrationRoundControls()||migrationRoundPending)return;
  if(!migrationRoundConnected||migrationRoundState?.revision!==edit.expectedRevision){
    dialog.close();toast('회차 상태가 바뀌었습니다. 현재 접수 상태를 다시 확인해 주세요.');return;
  }
  secretField.value='';
  migrationRoundPending=true;
  const errorLabel=$('migration-round-dialog-error');
  const dialogButtons=[$('migration-round-confirm'),$('migration-round-cancel'),secretField];
  dialogButtons.forEach(control=>control.disabled=true);
  errorLabel.textContent='접수 상태를 저장하는 중입니다...';
  syncRoundControls();
  try{
    let response;
    try{response=await writeMigrationRound(edit,secret);}catch(_error){/* Verify the live state before retrying an uncertain write. */}
    if(response?.code==='ROUND_UNAUTHORIZED'||response?.code==='ROUND_AUTH_NOT_CONFIGURED'){
      errorLabel.textContent=response.code==='ROUND_UNAUTHORIZED'?'회차 관리 비밀번호를 확인해 주세요.':'Apps Script에 회차 관리 비밀번호 설정이 필요합니다.';
      return;
    }
    const expectedStatus=edit.operation==='open'?'open':'closed';
    const observed=await refreshMigrationRound();
    const matches=observed?.applicationRound===edit.applicationRound&&observed.status===expectedStatus&&observed.revision===edit.expectedRevision+1;
    dialog.close();
    if(response?.result==='error'||!matches){
      const messages={
        ROUND_CONFLICT:'다른 곳에서 접수 상태를 바꿨습니다. 최신 상태를 확인해 주세요.',
        ROUND_EXISTS:'이미 신청 기록이 있는 회차입니다. 다른 회차를 입력해 주세요.'
      };
      toast(messages[response?.code]||'변경 결과를 확인하지 못했습니다. 새로고침해 접수 상태를 확인해 주세요.');
      return;
    }
    $('migration-round-input').value='';
    setRound(edit.operation==='open'?'current':'archive');
    closeCapacitySettings();
    toast(edit.operation==='open'?'새 회차 접수를 열었습니다.':'접수를 마감했습니다.');
    await loadData();
  }finally{
    migrationRoundPending=false;
    dialogButtons.forEach(control=>control.disabled=false);
    syncRoundControls();
    if(dialog.open)secretField.focus();
  }
}
function setupMigrationRoundControls(){
  $('migration-round-form').addEventListener('submit',confirmMigrationRound);
  $('migration-round-open').addEventListener('click',()=>showMigrationRoundDialog('open'));
  $('migration-round-close').addEventListener('click',()=>showMigrationRoundDialog('close'));
  const dialog=$('migration-round-dialog');
  $('migration-round-cancel').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('cancel',event=>{if(migrationRoundPending)event.preventDefault();});
  dialog.addEventListener('close',()=>{
    $('migration-round-secret').value='';migrationRoundEdit=null;syncRoundControls();
  });
  syncRoundControls();
}
