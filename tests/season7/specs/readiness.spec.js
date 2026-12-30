import { readFile } from 'node:fs/promises';
import { test, expect } from '../support/fixture.js';

const url='https://season7.test/213-server/';
const entry=new URL('../../../submit.html',import.meta.url);

async function openSubmit(page,polls=null){
  await page.route(url+'submit.html',async route=>route.fulfill({contentType:'text/html; charset=utf-8',body:await readFile(entry)}));
  await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js',route=>route.fulfill({
    contentType:'application/javascript',body:`
      window.calls=[];
      window.supabase={createClient:()=>({rpc:async(name,args)=>{
        if(name==='get_submit_guide')return {data:'{}'};
        if(name==='get_participation_submission_status')return {data:[]};
        if(name==='get_open_participation_polls')return {data:${JSON.stringify(polls)}||[1,2].map(id=>({
          id,title:'전장 '+id,options:[{id:7,category:'attend',label:'참여'}]}))};
        window.calls.push({name,args});
        return {data:'ok'};
      }})};`
  }));
  page.on('dialog',d=>d.accept());
  await page.goto(url+'submit.html');
}

test('산업 10 + T11 전투력 제출, 임시 저장과 UID 변경 시 잘못된 복원 방지',async({page})=>{
  await openSubmit(page);
  await page.click('#hPowerTitle');
  for(const [id,value] of Object.entries({fAlliance:'NXT',fNick:'하늘',fGameUid:'0123456789010213',fShelter:'10',fS1:'2G',fS2:'1G',fS3:'800M'})){
    await page.fill('#'+id,value);
  }
  await page.selectOption('#fTroop','슈터');
  await page.check('#fT11');
  await page.reload();await page.click('#hPowerTitle');
  await expect(page.locator('#fT11')).toBeChecked();
  await page.click('#submitBtn');
  await expect(page.locator('#doneSummary')).toContainText('10 · T11');
  const calls=await page.evaluate(()=>window.calls);
  expect(calls).toHaveLength(1);
  expect(calls[0]).toMatchObject({name:'submit_power_with_uid_v2',args:{p_troop:'슈터',p_game_uid:'0123456789010213',p_shelter:'10',p_has_t11:true,p_s1:2000}});
  await page.reload();await page.click('#hPowerTitle');
  await expect(page.locator('#fT11')).toBeChecked();
  await page.fill('#fNick','다른 사람');
  await expect(page.locator('#fT11')).not.toBeChecked();
  await expect(page.locator('#fGameUid')).toHaveValue('');
});

test('투표 T11, 고급 텔레포트 미입력과 0개 구분, 재투표, 언어와 대상 변경',async({page})=>{
  await openSubmit(page);await page.click('#hVoteTitle');await page.click('.choice-item');
  for(const [id,value] of Object.entries({vAllianceInput:'NXT',vNickInput:'하늘',vIndustryInput:'10',vSquad1Input:'2G',vNoteInput:'T11 / 3개'.padEnd(300,'가')})){
    await page.fill('#'+id,value);
  }
  await page.selectOption('#vTroopInput','라이더');
  await page.check('#vT11');
  const amount=page.locator('#vTeleportInput');
  for(const input of ['-1','1.5','1e3','12개','2147483648']){
    await amount.fill(input);await page.click('#voteSubmitBtn');
    await expect(amount).toHaveAttribute('aria-invalid','true');
  }
  expect(await page.evaluate(()=>window.calls)).toEqual([]);
  for(const [text,number] of [['',null],['0',0],['１２',12]]){
    await amount.fill(text);
    await page.click('#voteSubmitBtn');
    await expect(page.locator('#vDoneIndustryValue')).toHaveText('10 · T11');
    await expect(page.locator('#vDoneTeleportValue')).toHaveText(number===null?'미입력':String(number));
    const last=await page.evaluate(()=>window.calls.at(-1));
    expect(last).toMatchObject({name:'submit_participation_vote_v2',args:{p_has_t11:true,p_advanced_teleports:number,p_troop:'라이더',p_industry:10,p_note:'T11 / 3개'.padEnd(300,'가')}});
    await page.click('#voteAgainBtn');
  }
  await amount.fill('5');
  for(const lang of ['en','ja','zh','ko']){
    await page.click('[data-l="'+lang+'"]');
    await expect(page.locator('#vT11')).toBeChecked();
    await expect(amount).toHaveValue('5');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.evaluate(()=>selectPublicPoll(2));
  await expect(amount).toHaveValue('');
  await page.evaluate(()=>selectPublicPoll(1));
  await expect(amount).toHaveValue('12');
  await page.fill('#vNickInput','다른 사람');
  await expect(amount).toHaveValue('');
  await expect(page.locator('#vT11')).not.toBeChecked();
});


async function openSheet(page){
  await page.goto(url+'sheet.html');
  await page.waitForFunction(()=>deviceStatus==='approved'&&alliances.length>0);
}

test('투표 관리에서 재투표 중복 제외, T11 참여 가능 인원과 텔레포트 합계, 필터 CSV',async({page,hasTouch})=>{
  await openSheet(page);
  await page.evaluate(()=>{
    document.querySelectorAll('.view').forEach(view=>view.classList.toggle('active',view.id==='view-polls'));
    participationCurrent={id:5,title_ko:'전장 배치'};
    participationMembers=['하늘','바다','모래','나무','구름','강'].map((nickname,i)=>({
      id:i+1,alliance_id:7,nickname,troop_type:'슈터',shelter:'10',has_t11:i===0||i===5
    }));
    participationOptions=['attend','partial','absent'].map((category,i)=>({id:i+1,label_ko:['참여','부분 참여','미참여'][i],category}));
    const answer=(id,member_id,option_id,has_t11,advanced_teleports)=>({
      id,member_id,alliance_name:'NXT',nickname:participationMembers[member_id-1].nickname,option_id,has_t11,advanced_teleports,
      submitted_at:new Date(Date.UTC(2026,11,24,1,id)).toISOString(),troop_type:'슈터',industry_level:10,squad1:2000,note:'기존 메모'
    });
    participationResponses=[answer(1,1,1,true,999),answer(2,1,1,true,12),answer(3,2,2,true,0),
      answer(4,3,3,true,30),answer(5,4,1,false,5),answer(6,5,1,null,null)];
    const all=buildParticipationRows();
    populatePollResultFilters(get213Alliances());
    renderPollAllianceSummary(participationCurrent,get213Alliances(),all);
    setParticipationMobileTab('results');
    renderPollResults(all);
  });
  const stats=page.locator('#pollReadiness'),rows=page.locator('#pollResultsTable tbody tr');
  await expect(stats).toBeVisible();
  await expect(stats).toContainText('T11 3명 · 참여 1 · 부분 1 · 미참여 1');
  await expect(stats).toContainText('47개 · 입력 4명');
  await expect(rows).toHaveCount(6);
  if(hasTouch)await page.locator('#pollMobileFilterToggle').click();
  await page.selectOption('#pollResultTier','t11');
  await page.selectOption('#pollResultState','available');
  await page.selectOption('#pollResultSort','teleports');
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('하늘');
  await expect(rows.last()).toContainText('바다');
  await expect(stats).toContainText('T11 2명');
  await expect(stats).toContainText('12개 · 입력 2명');
  const [file]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>exportPollResultsCsv())]);
  const csv=await readFile(await file.path(),'utf8');
  expect(csv).toContain('산업 레벨,T11,고급 텔레포트(개)');
  expect(csv).toContain('슈터,10,보유,0,2000');
  expect(csv).toContain('슈터,10,보유,12,2000');
  expect(csv).not.toContain('999');
  expect(csv.split('\r\n')).toHaveLength(3);
});

test('같은 끝자리의 UID 구분, 최신 제출 T11 필터와 개인 순위, 명단 수정',async({page})=>{
  await openSheet(page);
  const result=await page.evaluate(async()=>{
    subFilter='all';
    const submission=(id,nickname,game_uid,has_t11,status='pending')=>({
      id,nickname,alliance_name:'NXT',server_name:'213',game_uid,has_t11,status,troop_type:'슈터',shelter:'10',
      submitted_at:new Date(Date.UTC(2026,11,23,10,id)).toISOString(),squad1:2000
    });
    subCache=[submission(1,'하늘','1000000000000213',true),submission(2,'이름변경','1000000000000213',false),
      submission(3,'바다','2000000000000213',true),submission(4,'구름','3000000000000213',true,'rejected')];
    $('subTierOnly').checked=true;renderSubs();
    const members=['하늘','바다','모래'].map((nickname,i)=>({
      id:i+1,alliance_id:7,nickname,troop_type:'슈터',shelter:'10',has_t11:[false,true,null][i]
    }));
    $('rankBandTier').value='t11';
    renderUserRank(members,new Map(members.map(m=>[m.id,{squad1:2000}])));
    const tr=buildRow(members[1],{squad1:2000},1);
    const r=tr._row,before=isDirty(r);
    tr.querySelector('[data-f=has_t11]').checked=false;
    const dirty=isDirty(r),original=sb.from,updates=[];
    sb.from=table=>({update:meta=>({eq:async(key,id)=>{updates.push({table,id,meta});return {error:null};}})});
    try{
      await saveRow(r);
      const legacy=buildRow(members[2],{squad1:2000},2);
      legacy.querySelector('[data-f=nickname]').value='모래알';
      await saveRow(legacy._row);
    }finally{sb.from=original;}
    return {stats:$('subTierStats').textContent,list:$('subList').textContent,
      rank:$('rankBandResultSummary').textContent,before,dirty,after:isDirty(r),updates};
  });
  expect(result.stats).toContain('T11 1명');
  expect(result.list).toContain('바다');
  expect(result.list).not.toMatch(/하늘|구름|이름변경/);
  expect(result.rank).toContain('선별 1명 / T11 1명');
  expect(result).toMatchObject({before:false,dirty:true,after:false,updates:[
    {table:'members',id:2,meta:{shelter:'10',has_t11:false}},
    {table:'members',id:3,meta:{nickname:'모래알'}}
  ]});
  expect(result.updates[1].meta).not.toHaveProperty('has_t11');
});

test('기준일 이후 1,000건을 넘는 제출도 마지막 페이지까지 T11 집계',async({page})=>{
  await openSheet(page);
  const summary=await page.evaluate(async()=>{
    const records=Array.from({length:1001},(_,i)=>({
      id:1001-i,status:'uid_pending',game_uid:i===1000?'2000000000000213':'1000000000000213',
      server_name:'213',alliance_name:'NXT',nickname:i===1000?'바다':'하늘',has_t11:i>0,
      submitted_at:new Date(Date.UTC(2026,11,25,10,0,1001-i)).toISOString()
    }));
    const original=sb.from,pages=[];
    sb.from=table=>{
      if(table!=='submissions')return original.call(sb,table);
      const query={
        select:()=>query,eq:()=>query,gte:()=>query,order:()=>query,in:()=>({count:records.length}),
        range:(first,last)=>{
          pages.push(first);
          return {data:records.slice(first,Math.min(last+1,first+500))};
        }
      };
      return query;
    };
    try{
      $('subTierOnly').checked=true;
      await loadSubs();
      return {pages,count:subCache.length,stats:$('subTierStats').textContent,list:$('subList').textContent};
    }finally{sb.from=original;}
  });
  expect(summary.pages).toEqual([0,500,1000,1001]);
  expect(summary.count).toBe(1001);
  expect(summary.stats).toContain('T11 1명');
  expect(summary.list).toContain('바다');
  expect(summary.list).not.toContain('하늘');
});

test('T11 병사와 병종을 함께 선별하고 모바일 고급 필터를 접어도 집계와 전력을 표시',async({page,hasTouch})=>{
  await openSheet(page);
  await page.evaluate(()=>{
    document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-rank'));
    const members=['하늘','강','숲'].map((nickname,i)=>({
      id:i+1,alliance_id:7,nickname,troop_type:i===2?'파이터':'슈터',shelter:'10',has_t11:i!==1
    }));
    rankCache={members,recs:new Map(members.map(m=>[m.id,{squad1:2000}]))};
    setRankMode('user');
  });
  const toggle=page.locator('#rankAdvanced > summary');
  if(hasTouch)await toggle.click();
  await page.selectOption('#rankBandTier','t11');
  await expect(page.locator('#rankBandResultSummary')).toContainText('선별 2명 / T11 2명');
  await page.selectOption('#rankBandTroop','슈터');
  await expect(page.locator('#rankBandResultSummary')).toContainText('선별 1명 / T11 1명');
  await toggle.click();
  await expect(toggle).toContainText('T11만');
  const rank=page.locator('#rankBox');
  await expect(rank.locator('.rank-data-row')).toHaveCount(1);
  await expect(rank.locator('.tier-badge')).toBeVisible();
  await expect(rank.locator('td.selected-power')).toBeVisible();
  await page.evaluate(()=>setRankMode('alliance'));
  for(const [heading,expected] of [['인원','3명'],['T11','2명'],['1편대 총합','6G']]){
    const head=rank.getByRole('columnheader',{name:heading,exact:true});
    await expect(head).toBeVisible();
    const index=await head.evaluate(th=>th.cellIndex);
    const cell=rank.locator('tbody td').nth(index);
    await expect(cell).toBeVisible();
    await expect(cell).toHaveText(expected);
  }
});

test('배치용 명단의 T11 값과 1편대 숫자를 구간 이름과 구별, 이전 양식은 T11 유지',async({page})=>{
  await openSheet(page);
  page.on('dialog',dialog=>dialog.accept());
  const output=await page.evaluate(async()=>{
    const updates=[],records=[];
    const rows=[
      ['연맹','닉네임','산업','T11','1편대 구간','1편대(G)'],
      ['NXT','하늘','10','보유','2G대',2.25],
      ['NXT','바다','10','미선택','1G대',1.7],
      ['NXT','구름','10','','1G대',1.2]
    ];
    window.XLSX={read:()=>({SheetNames:['배치용 명단'],Sheets:{'배치용 명단':rows}}),utils:{sheet_to_json:data=>data}};
    const original=sb.from;
    sb.from=table=>{
      if(table==='power_records')return {insert:batch=>{records.push(...batch);return {};}};
      if(table!=='members')return original.call(sb,table);
      const query={
        select:()=>query,eq:()=>query,ilike:()=>query,limit:()=>({data:[{id:updates.length+1}]}),
        update:meta=>({eq:()=>{updates.push(meta);return {};} })
      };
      return query;
    };
    try{
      fillEntrySelectors();
      $('entryServer').value='213 서버';
      await importExcel(new File([],'test.xlsx'));
      rows.splice(0,rows.length,['연맹','닉네임','산업','1편대(G)'],['NXT','숲','10',2.5]);
      $('entryServer').value='213 서버';
      await importExcel(new File([],'legacy.xlsx'));
    }finally{sb.from=original;}
    return {updates,power:records.map(r=>r.squad1)};
  });
  expect(output.power).toEqual([2250,1700,1200,2500]);
  expect(output.updates[0]).toMatchObject({has_t11:true,shelter:'10'});
  expect(output.updates[1]).toMatchObject({has_t11:false});
  for(const m of output.updates.slice(2))expect(m).not.toHaveProperty('has_t11');
});

test.describe('투표 마감 한국 시간과 게임 시간',()=>{
  // A non-Korean computer must send the same UTC timestamp as a Korean one.
  test.use({timezoneId:'America/Los_Angeles'});

  test('KST 입력 미리보기, 자정과 날짜 경계, 기존 투표 시각 보존',async({page})=>{
    await page.clock.setFixedTime(new Date('2026-12-30T06:00:00Z'));
    await openSheet(page);
    await page.click('nav button[data-view="polls"]');
    const closes=page.locator('#pollClosesAt'),preview=page.locator('#pollServerDeadline');
    await expect(closes).toBeVisible();
    await expect(preview).toContainText('한국 시간');
    for(const [input,local,iso] of [
      ['2026-12-30T15:00','12월 30일 04:00','2026-12-30T06:00:00.000Z'],
      ['2027-01-01T20:00','1월 1일 09:00','2027-01-01T11:00:00.000Z'],
      ['2027-01-03T10:00','1월 2일 23:00','2027-01-03T01:00:00.000Z'],
      ['2027-01-03T11:00','1월 3일 00:00','2027-01-03T02:00:00.000Z'],
      ['2027-01-01T00:10','2026년 12월 31일 13:10','2026-12-31T15:10:00.000Z'],
      ['2028-03-01T04:50','2월 29일 17:50','2028-02-29T19:50:00.000Z']
    ]){
      await closes.fill(input);
      await expect(preview).toHaveText('게임 시간 '+local+' (SVT)');
      expect(await page.evaluate(()=>readParticipationForm().closes_at)).toBe(iso);
    }
    await closes.clear();
    await expect(preview).not.toContainText('(SVT)');
    expect(await page.evaluate(()=>readParticipationForm().closes_at)).toBeNull();
    const original={opens_at:'2026-12-30T04:20:05.123+00:00',closes_at:'2027-01-01T11:00:42.483925+00:00'};
    await page.evaluate(data=>{Object.assign(participationCurrent,data);fillParticipationEditor();},original);
    await expect(page.locator('#pollOpensAt')).toHaveValue('2026-12-30T13:20');
    await expect(closes).toHaveValue('2027-01-01T20:00');
    await expect(preview).toContainText('1월 1일 09:00 (SVT)');
    await page.fill('#pollTitleKo','1/2 진영 쟁탈전 참여 조사 투표');
    expect(await page.evaluate(()=>readParticipationForm())).toMatchObject(original);
    await page.click('.poll-manager-bar .btn.primary');
    await expect(closes).toHaveValue('');
    await expect(preview).not.toContainText('(SVT)');
  });
});

test('투표 마감 KST 저장과 다시 열기, 잘못된 시작과 마감 차단',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-30T06:00:00Z'));
  await openSheet(page);
  page.on('dialog',dialog=>dialog.accept());
  await page.click('nav button[data-view="polls"]');
  await expect(page.locator('#pollClosesAt')).toBeVisible();
  // In-memory tables exercise the real save, open and reload code paths.
  await page.evaluate(()=>{
    const tables=window.pollTables={participation_polls:[],participation_poll_options:[],participation_responses:[],members:[]};
    const from=sb.from.bind(sb);
    sb.from=name=>{
      if(!Object.hasOwn(tables,name))return from(name);
      const data=tables[name];
      let saved;
      const query={
        data,select:()=>query,eq:()=>query,order:()=>query,in:()=>query,
        single:()=>({data:saved||data[0]}),range:(a,b)=>({data:data.slice(a,b+1)}),
        insert:row=>{saved={...row,id:data.length+1};data.push(saved);return query;},
        update:patch=>({eq:(key,id)=>{Object.assign(data.find(row=>row[key]===id),patch);return {};}})
      };
      return query;
    };
  });
  await page.fill('#pollTitleKo','1/2 진영 쟁탈전 참여 조사 투표');
  await page.check('#pollTargetAlliances input[value=NXT]');
  const labels=page.locator('#pollOptionsEditor .poll-option-label');
  await labels.first().fill('참여');await labels.last().fill('미참여');
  await page.fill('#pollOpensAt','2026-12-30T15:00');
  await page.fill('#pollClosesAt','2026-12-30T14:59');
  await page.click('.poll-editor-actions .primary');
  await expect(page.locator('#pollEditorMessage')).toContainText('시작 시간보다');
  await page.click('.poll-editor-actions .ok');
  await expect(page.locator('#pollEditorMessage')).toContainText('이미 지났습니다');
  expect(await page.evaluate(()=>pollTables.participation_polls)).toEqual([]);
  await page.fill('#pollClosesAt','2027-01-01T20:00');
  await page.click('.poll-editor-actions .primary');
  await expect(page.locator('#pollEditorMessage')).toContainText('저장하고');
  await page.click('.poll-editor-actions .ok');
  await expect(page.locator('#pollEditorMessage')).toContainText('진행 중');
  await expect(page.locator('#pollServerDeadline')).toHaveText('게임 시간 1월 1일 09:00 (SVT)');
  const saved=await page.evaluate(()=>pollTables.participation_polls[0]);
  expect(saved).toMatchObject({status:'open',opens_at:'2026-12-30T06:00:00.000Z',closes_at:'2027-01-01T11:00:00.000Z'});
  expect(await page.evaluate(poll=>{
    const end=Date.parse(poll.closes_at);
    return [end-1,end].map(now=>participationEffectiveStatus(poll,now));
  },saved)).toEqual(['open','closed']);
});

test('투표 마감 목록, 상세와 제출 완료 후 KST와 SVT 4개 언어 확인',async({page,hasTouch})=>{
  await page.clock.setFixedTime(new Date('2026-12-30T06:00:00Z'));
  const polls=['2027-01-01T11:00:00Z','2027-01-03T01:00:00Z',null].map((closes_at,i)=>({
    id:i+1,closes_at,title:['1/2 진영 쟁탈전 참여 조사 투표','1/3 분쟁관문 참여 조사 투표','무기한 투표'][i],
    options:[{id:7,category:'attend',label:'참여'}]
  }));
  await openSubmit(page,polls);await page.click('#hVoteTitle');
  const card=page.locator('.poll-select-card'),detail=page.locator('#publicPollDeadline');
  await expect(card).toHaveCount(3);
  await expect(card.first()).toContainText('1월 1일 20:00 (KST)');
  await expect(card.first()).toContainText('1월 1일 09:00 (SVT)');
  await expect(card.last()).toContainText('마감 시간 없음');
  await card.nth(1).click();
  await expect(detail).toContainText('1월 3일 10:00 (KST)');
  await expect(detail).toContainText('1월 2일 23:00 (SVT)');
  if(hasTouch)await page.setViewportSize({width:320,height:730});
  for(const [language,label] of [['en','Closes'],['ja','締切'],['zh','截止时间'],['ko','마감']]){
    await page.click('[data-l="'+language+'"]');
    await expect(detail).toContainText(label);
    await expect(detail.locator('.svt')).toContainText('23:00 (SVT)');
    await expect(card.nth(1)).toContainText('10:00 (KST)');
    await expect(card.first()).toContainText('09:00 (SVT)');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
      [...document.querySelectorAll('#voteView .poll-dual-time')].every(el=>el.scrollWidth<=el.clientWidth+1))).toBe(true);
  }
  await page.click('.choice-item');
  for(const [id,value] of Object.entries({vAllianceInput:'NXT',vNickInput:'하늘',vIndustryInput:'10',vSquad1Input:'2G'}))await page.fill('#'+id,value);
  await page.selectOption('#vTroopInput','라이더');
  await page.click('#voteSubmitBtn');
  const follow=page.locator('.vote-followup-card').nth(1);
  await expect(follow).toContainText('1월 3일 10:00 (KST)');
  await expect(follow).toContainText('1월 2일 23:00 (SVT)');
  expect(await page.evaluate(()=>{
    const end=Date.parse(publicPolls[1].closes_at);
    return [end-1,end].map(now=>activePublicPolls(now).some(o=>o.id===2));
  })).toEqual([true,false]);
});
