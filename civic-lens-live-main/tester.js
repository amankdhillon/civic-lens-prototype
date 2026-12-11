/* Civic Lens: tester app. Views and copy come from the design prototype; data is real and live. */
const TEAM_PATH={letter:'T',label:'Team',short:'Team',tag:'Post as team'};
const TEAM_MODE=new URLSearchParams(location.search).get('team')==='1';

/* ================= state ================= */
const store={me:null,participants:[],posts:[],stages:{d1:'draft',d2:'draft'},notes:{d1:'',d2:''},summaries:{},ticks:{},status:'lobby',
  mine:{votes:{},stars:{},rep_votes:{},reports:[],posts:[]},agg:{},results:{},net:'ok',loaded:false,saving:{}};
const S={screen:'join',tab:'home',dec:'d1',filter:'all',sheet:null,brief:false,draft:{kind:'q',text:'',src:'',err:'',anon:false},replyTo:null,replyAnon:false,openReport:null,
  err:'',toast:'',form:{name:'',college:'',year:'',major:'',label:'',pass:''},activity:DB.ls.get('act')||[],unread:0,
  seenIds:DB.ls.get('seenIds')||{},seenStage:DB.ls.get('seenStage')||{},viewBase:{},more:{},deferred:false,
  explainer:!!DB.ls.get('explainer'),busy:false};
const app=document.getElementById('app'),ov=document.getElementById('ov'),ph=document.getElementById('phone');

/* ================= derived helpers ================= */
const STU=()=>store.participants.filter(p=>p.kind==='student');
const me=()=>store.me;
const isTeam=()=>me()?.kind==='team';
const isRep=()=>!!me()&&me().kind==='student'&&!!me().is_rep;
const role=()=>me()&&me().path?{path:me().path,persona:me().persona}:null;
const path=()=>isTeam()?TEAM_PATH:role()?PATHS[role().path]:null;
const persona=()=>role()?PATHS[role().path].personas.find(x=>x.id===role().persona)||null:null;
const personaTitle=p=>p.path&&PATHS[p.path]?(PATHS[p.path].personas.find(x=>x.id===p.persona)?.title||''):'';
const repOf=n=>STU().find(p=>p.is_rep&&p.group_n===n);
const gsize=n=>STU().filter(p=>!p.is_rep&&p.path&&p.group_n===n).length;
const myGroup=()=>{const n=me()?.group_n;const r=repOf(n);return{n,rep:r?r.name:'your rep',size:gsize(n)}};
const groupName=g=>`Group ${g.n}`;
const myTitle=()=>isTeam()?(me().team_label||'Team'):isRep()?`${groupName(myGroup())} rep`:persona()?.title||'';
const byId=id=>store.participants.find(p=>p.id===id);
const tops=d=>store.posts.filter(p=>p.decision_id===d&&!p.parent_id);
const repliesOf=id=>store.posts.filter(p=>p.parent_id===id);
function author(id){const p=byId(id)||{name:'Someone',college:'',year:'',major:'',kind:'student'};
 const label=p.kind==='student'?(p.is_rep?`Group ${p.group_n} rep`:personaTitle(p)):(p.team_label||'');
 return{name:p.name,label,college:p.college,year:p.year,major:p.major||'',rep:!!p.is_rep||p.kind==='team'}}
const ANON={name:'Anonymous',label:'Student',college:'',year:'',major:'',rep:false,anon:true};
const postAuthor=p=>p.anon?ANON:author(p.author_id);                 // anonymous posts never carry an author
const isMine=p=>!!me()&&(p.author_id===me().id||(store.mine.posts||[]).includes(p.id));
function ago(iso){const m=Math.max(0,Math.round((Date.now()-new Date(iso).getTime())/60000));return m<1?'just now':m<60?`${m} min ago`:`${Math.round(m/60)} h ago`}
function say(msg){S.toast=msg;render(true);clearTimeout(say.t);say.t=setTimeout(()=>{S.toast='';render()},2600)}
/* "New" badges: what this phone had already seen of each decision */
const isNewPost=p=>{const b=S.viewBase[p.decision_id];return !!b&&!b.includes(p.id)&&!isMine(p)};
function markSeen(d){const ids=store.posts.filter(p=>p.decision_id===d).map(p=>p.id);
 if(!S.viewBase[d])S.viewBase[d]=S.seenIds[d]||ids;
 S.seenIds[d]=ids;S.seenStage[d]=store.stages[d];DB.ls.set('seenIds',S.seenIds);DB.ls.set('seenStage',S.seenStage)}
function newCount(d){const seen=S.seenIds[d];if(!seen)return 0;return store.posts.filter(p=>p.decision_id===d&&!seen.includes(p.id)&&!isMine(p)).length}
const stageIsNew=d=>{const s=store.stages[d];return s!=='draft'&&S.seenStage[d]!==s};
const newChip=(t='New')=>`<span class="chip new">${esc(t)}</span>`;
function notify(title,sub,dec){S.activity.unshift({title,sub,dec,t:'just now'});S.activity=S.activity.slice(0,40);S.unread++;DB.ls.set('act',S.activity)}
const rowsFor=d=>store.results[d]?.groups||[];

/* ================= shared pieces ================= */
const chip=(t,c='')=>`<span class="chip ${c}"><span class="ct">${esc(t)}</span></span>`;
const av=(n,c='')=>`<span class="av ${c}" aria-hidden="true">${esc((n||'?')[0].toUpperCase())}</span>`;
const hdr=(left,right='')=>`<header class="hdr">${left}<span class="sp"></span>${right}</header>`;
const brand=`<span class="brand">Civic Lens · UCSD</span>`;
const hero=(h=150)=>`<div class="herow" style="height:${h}px"><svg class="hero" style="height:100%" viewBox="0 0 390 ${h}" role="img" aria-label="Geisel Library at sunset"><defs><linearGradient id="sky${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16355d"/><stop offset="1" stop-color="#0b5a8f"/></linearGradient></defs><rect width="390" height="${h}" fill="url(#sky${h})"/><circle cx="312" cy="${Math.round(h*.28)}" r="${Math.round(h*.2)}" fill="#c69214"/><g fill="#0e1c33"><rect x="182" y="${h-150}" width="26" height="22"/><rect x="170" y="${h-128}" width="50" height="30"/><rect x="157" y="${h-98}" width="76" height="38"/><rect x="141" y="${h-60}" width="108" height="60"/><rect x="112" y="${h-5}" width="166" height="5"/></g><g fill="#c69214"><rect x="178" y="${h-118}" width="34" height="3"/><rect x="166" y="${h-84}" width="58" height="3"/><rect x="150" y="${h-40}" width="90" height="3"/></g></svg><img src="geisel.jpg" alt="Geisel Library, UC San Diego" onerror="this.remove()"><span class="fade"></span></div>`;
const back=(to,label='Back')=>`<button class="icbtn" data-a="go" data-v="${to}" aria-label="${label}">${ic('back',18)}</button>`;
const pathBadge=k=>{const pa=k?PATHS[k]:path();const kk=k||(isTeam()?'know':role()?.path);return `<span class="path${kk==='rep'?' a':''}" aria-hidden="true">${pa.letter}</span>`};
const briefBtn=()=>'';   // replaced by roleBar(): the role is now always visible under the header
function roleBar(){if(!me())return '';
 if(isTeam())return `<div class="rolebar">${pathBadge()}<span class="rt">Posting as the team · <b>${esc(myTitle())}</b></span></div>`;
 if(!role())return '';const g=myGroup();
 const who=isRep()?`You’re a <b>Student rep</b> · ${groupName(g)} · ${g.size} students`:`You’re a <b>${esc(path().label)}</b> · Rep: <b>${esc(g.rep)}</b>`;
 return `<button class="rolebar" data-a="brief" aria-haspopup="dialog">${pathBadge()}<span class="rt">${who}</span><span class="rb">Your brief ${ic('chev',14)}</span></button>`}
const dots=st=>{const n=STAGES.indexOf(st);return `<span class="dots" aria-label="Stage: ${STAGE_NAME[st]}">${[1,2,3,4].map(i=>`<span class="dot${i<=n?' on':''}"></span>`).join('')}</span> <b class="xs">${STAGE_NAME[st]}</b>`};
const kindChip=d=>d.kind==='final'?chip('Final vote','solid'):chip('Advice only');
function tabs(){const t=[['home','Home','list'],['activity','Activity','bell'],['profile','Me & my college','user']];
  return `<nav class="tabs" aria-label="Main">${t.map(([k,l,i])=>`<button data-a="tab" data-v="${k}"${S.tab===k?' aria-current="page"':''}>${ic(i,22)}${l}${k==='activity'&&S.unread?`<span class="badge">${S.unread}</span>`:''}</button>`).join('')}</nav>`}
function repCard(){if(isTeam()||!me()?.group_n)return '';const g=myGroup();
  if(isRep())return `<div class="card repc"><div class="row">${av(me().name,'rep')}<div class="col" style="flex:1"><b>You represent ${g.size} students</b><span class="sm mute">${groupName(g)}, assigned at random. Every rep has about the same number. You see how they lean as percentages, never names.</span></div><span class="big">${g.size}</span></div></div>`;
  return `<div class="card repc"><div class="row">${av(g.rep,'rep')}<div class="col" style="gap:1px"><span><span class="mute sm">Your rep:</span> <b>${esc(g.rep)}</b></span><b class="xs">${groupName(g)} rep</b><span class="xs mute">Votes on your behalf. Sees how your group of ${g.size} leans, but not who voted what.</span></div></div></div>`}
function map(){const c=me()?.college||'Warren';return `<div class="map" role="img" aria-label="Schematic map of ${esc(c)} College offices and the Associated Students offices">
  <div class="rd" style="left:0;top:190px;width:100%;height:14px"></div><div class="rd" style="left:128px;top:0;width:14px;height:100%"></div>
  <div class="bd" style="left:12px;top:16px;width:104px;height:72px">Other college</div><div class="bd" style="left:12px;top:100px;width:104px;height:78px">Library</div>
  <div class="zone" style="left:150px;top:12px;width:calc(100% - 162px);height:166px"></div>
  <div class="bd" style="left:162px;top:26px;width:82px;height:60px">Provost</div><div class="bd" style="left:254px;top:26px;width:calc(100% - 268px);height:60px">Res. Life</div>
  <div class="bd" style="left:162px;top:98px;width:calc(100% - 176px);height:66px">Commons</div><div class="bd" style="left:12px;top:212px;width:110px;height:30px">Price Center</div>
  <span class="pin" style="left:188px;top:38px">1</span><span class="pin" style="left:278px;top:38px">2</span><span class="pin" style="left:228px;top:112px">3</span><span class="pin as" style="left:48px;top:214px">4</span>
  <span class="tag" style="left:156px;top:168px">${esc(c)} College</span><span class="note">Schematic, not to scale</span></div>`}
const kindTag=k=>`<span class="chip ${k==='off'?'sun':'soft'}">${ic(KIND[k][1],14)}${KIND[k][0]}</span>`;

/* ================= tasks (from the persona brief), derived from real actions ================= */
const curDec=()=>store.stages.d1==='result'?'d2':'d1';
const starterFor=pe=>typeof pe.starter==='string'?pe.starter:(pe.starter[curDec()]||'');
function did(){const dc=curDec();const mineP=store.posts.filter(p=>isMine(p)&&p.decision_id===dc);const top=mineP.filter(p=>!p.parent_id);
 return{explainer:S.explainer,ex:top.some(p=>p.kind==='ex'),op:top.some(p=>p.kind==='op'),q:top.some(p=>p.kind==='q'),
  off:top.some(p=>p.kind==='off'&&!p.report_back),reply:mineP.some(p=>p.parent_id),
  report:store.mine.reports.includes(dc),reportBack:top.some(p=>p.report_back)}}
const reportBackDone=d=>store.posts.some(p=>isMine(p)&&p.report_back&&p.decision_id===d);
function taskDone(t){const D=did();const dc=curDec();const hasV=!!store.mine.votes[dc];
  if(/official update/i.test(t))return D.off;
  if(/report-back/i.test(t))return D.reportBack;
  if(/explainer/i.test(t))return D.explainer;
  if(/^Share something you know/i.test(t))return D.ex||D.op;
  if(/Ask a question/i.test(t))return D.q;
  if(/Answer|Reply|Correct/i.test(t))return D.reply;
  if(/report any mistake/i.test(t))return D.report;
  if(/cast yours/i.test(t))return !!store.mine.rep_votes[dc];
  if(/Vote/i.test(t))return hasV&&!!store.mine.stars[dc];
  return false}
const tasks=()=>(persona()?.tasks||[]).map(t=>[t,taskDone(t)]);
function briefBody(full,noHead){const pa=path(),pe=persona(),td=tasks(),done=td.filter(x=>x[1]).length;if(!pe)return '';
 return `${noHead?'':`<div class="row">${pathBadge()}<div class="col" style="gap:0"><span class="xs mute">Path ${pa.letter} · ${pa.label}</span><b style="font-size:20px">${esc(pe.title)}</b></div></div>`}
  <p class="sm">${esc(pe.sit)}</p>
  <div class="col" style="gap:2px"><span class="eyebrow">You care about</span><b>${esc(pe.cares)}</b></div>
  <div class="col" style="gap:6px"><div class="row"><span class="eyebrow" style="flex:1">Your tasks · ${esc(DECISIONS.find(x=>x.id===curDec()).q)}</span><span class="xs mute">${done} of ${td.length} done</span></div>
   ${td.map(([t,d])=>`<div class="todo${d?' done':''}" role="listitem"><span class="box">${d?ic('check',14):''}</span><span>${esc(t)}</span></div>`).join('')}</div>
  ${full?`<div class="card dash" style="padding:10px 12px"><span class="eyebrow">Stuck? Try starting with</span><i class="sm">“${esc(starterFor(pe))}”</i></div>${repCard()}`:''}`}

/* ================= screens: join, wait, reveal ================= */
function vJoin(){const m=S.form;const o=(l,v)=>['<option value="">Choose</option>',...l.map(x=>`<option${x===v?' selected':''}>${x}</option>`)].join('');
 return hero(170)+`<main class="body">
  <div class="col" style="gap:6px;padding:6px 0"><h1>Talk it over before the vote</h1><p class="mute">See what UCSD student government is about to decide, talk it over with other students, and tell your rep what you think.</p></div>
  <form class="card" data-f="join" novalidate><span class="eyebrow">About you (shown on your posts)</span>
   <label class="f">Name or nickname<input id="f-name" maxlength="30" value="${esc(m.name)}" autocomplete="nickname"></label>
   <div class="row"><label class="f" style="flex:1">College<select id="f-college">${o(COLLEGES,m.college)}</select></label><label class="f" style="flex:1">Year<select id="f-year">${o(YEARS,m.year)}</select></label></div>
   <label class="f">Major (optional)<input id="f-major" maxlength="40" value="${esc(m.major)}"></label>
   ${TEAM_MODE?`<label class="f">Team title (shown on your posts)<input id="f-label" maxlength="40" value="${esc(m.label)}" placeholder="College council chair"></label><label class="f">Team passcode<input id="f-pass" type="password" value="${esc(m.pass)}" autocomplete="off"></label>`:''}
   ${S.err?`<p class="err" role="alert">${esc(S.err)}</p>`:''}
   <button class="btn" type="submit"${S.busy?' disabled':''}>${S.busy?'Joining…':'Join'}</button>
   <p class="xs mute" style="text-align:center">Just looking? <a href="./?demo=1">Open the demo</a> with sample data.</p></form>
  <div class="card dash"><span class="eyebrow">Three paths today</span>${Object.entries(PATHS).map(([k,p])=>`<div class="row" style="align-items:flex-start">${pathBadge(k)}<div class="col" style="gap:0"><b class="sm">${p.label}</b><span class="xs mute">${k==='rep'?'Picked at random in the waiting room.':p.blurb}</span></div></div>`).join('')}</div></main>`}
function vWait(){const st=STU();const n=st.length;const counts=COLLEGES.map(c=>[c,st.filter(p=>p.college===c).length]);const max=Math.max(...counts.map(x=>x[1]),1);const mc=me().college;
 return hdr(brand,`<span class="row">${av(me().name)}<span class="xs"><b>${esc(me().name)}</b> · ${esc(mc)}</span></span>`)+`<main class="body">
  <div class="col"><h1>You’re in</h1><p class="mute">Waiting for the facilitator to start.</p></div>
  <div class="card"><div class="row" style="gap:14px"><span class="spinner" aria-hidden="true"></span><div class="col" style="gap:2px"><span class="big" aria-live="polite">${n} joined</span><span class="sm mute">${n<18?'People are still joining':'Everyone’s here. Starting soon.'}</span></div></div></div>
  <div class="card"><span class="eyebrow">Joined by college</span>${counts.map(([c,k])=>`<div class="row"><span class="sm" style="width:78px;font-weight:600">${c}</span><span class="bar${c===mc?' lead':''}"><i style="width:${Math.round(100*k/max)}%"></i></span><b class="sm" style="width:16px;text-align:right">${k}</b></div>`).join('')}</div>
  <div class="card dash"><span class="eyebrow">When it starts</span>
   <div class="row" style="align-items:flex-start">${pathBadge('rep')}<p class="sm">1 to 5 people are picked at random to be <b>student reps</b>, each given an equal, random group of students.</p></div>
   <div class="row" style="align-items:flex-start">${pathBadge('know')}${pathBadge('new')}<p class="sm">Everyone else becomes a <b>Knowledgeable student</b> or a <b>New student</b>, handed out evenly, each with a persona.</p></div></div></main>`}
function vReveal(){const pa=path(),g=myGroup();
 return `<div class="intro">${hero(120)}<main class="body">
  <div class="row"><span class="chip sun">Getting started</span><span class="xs mute">You’ll only see this once</span></div>
  <div class="col pop" style="gap:6px"><div class="row">${pathBadge()}<span class="mute">${isRep()?'You were picked at random to be a':'Your path today'}</span></div>
   <h1 style="font-size:40px">${pa.label}</h1><p class="mute">${pa.blurb}</p></div>
  ${isRep()?`<div class="card repc"><div class="row"><h2 style="flex:1">You represent ${g.size} students</h2><span class="big">${g.size}</span></div><p class="sm">${groupName(g)}, assigned at random. When voting opens you’ll see how the whole room leans and how your ${g.size} students lean, as percentages. Never who voted what.</p></div>`:''}
  <div class="card hi">${briefBody(false)}</div>
  ${isRep()?'':repCard()}
  <div class="card dash"><div class="row" style="align-items:flex-start">${ic('list',20)}<p class="sm">This is your brief. Your role stays at the top of every screen. Tap it to open the brief again.</p></div></div>
  <button class="btn" data-a="enter">Got it, show me the decisions ${ic('chev',18)}</button></main></div>`}
function collegeBody(){const c=me().college;const off=[[1,'Provost and Dean’s office','Advising, college rules, petitions'],[2,'Residence Life','Housing, RAs, guest policy'],[3,`${esc(c)} College Council`,'Your college’s student government; meets weekly'],[4,'Associated Students offices','Campus-wide student government, in Price Center']];
 return `<details class="exp" data-key="college"><summary>${ic('pin',18)} Your college: ${esc(c)} <span class="xs mute" style="font-weight:400">Offices and map</span></summary>
  <div class="in">${map()}${off.map(([n,t,w])=>`<div class="lr"><span class="num${n===4?' as':''}">${n}</span><div class="col" style="gap:0"><b class="sm">${t}</b><span class="xs mute">${w}</span></div></div>`).join('')}</div></details>`}

/* ================= home, activity, college, profile ================= */
function vHome(){const td=isTeam()?[]:tasks(),done=td.filter(x=>x[1]).length;
 return hdr(brand)+roleBar()+hero(100)+`<main class="body">
  ${isTeam()?`<p class="sm mute">You can post in any open discussion.</p>`
  :`<button class="card sunny tight" data-a="brief" style="flex-direction:row;align-items:center;gap:10px"><span class="col" style="flex:1;gap:0"><b>${esc(myTitle())}</b><span class="xs mute">${done} of ${td.length} tasks done · see your tasks</span></span>${ic('chev',18)}</button>`}
  <div class="col" style="gap:2px"><span class="eyebrow">How this decision is made</span><span class="sm"><b>Dec 8:</b> council chairs advise → <b>Dec 14:</b> AS Senate decides</span></div>
  ${DECISIONS.map(d=>{const st=store.stages[d.id];const nn=newCount(d.id);const fresh=stageIsNew(d.id);
   return `<button class="card dcard${fresh?' isnew':''}" data-a="open" data-v="${d.id}"><div class="row wrapr">${kindChip(d)}${fresh?newChip(st==='open'?'New discussion':'New: '+STAGE_NAME[st]):nn?newChip(nn+' new'):''}<span class="sp"></span>${dots(st)}</div>
   <h2>${d.q}</h2><div class="row"><b class="sm">${STATUS[st]}</b><span class="xs mute">· ${d.body}, ${d.date} · ${store.posts.filter(p=>p.decision_id===d.id).length} posts</span><span class="sp"></span>${ic('chev',18)}</div></button>`}).join('')}
  </main>${tabs()}`}
function vActivity(){return hdr('<h2>Activity</h2>')+roleBar()+`<main class="body">${S.activity.length?`<div class="card" style="gap:0">${S.activity.map(a=>`<button class="lr" data-a="open" data-v="${a.dec}" style="background:none;border:0;border-bottom:1px solid var(--line);width:100%;text-align:left;cursor:pointer;color:inherit;font-family:var(--serif)"><span class="num">${ic('bell',14)}</span><div class="col" style="flex:1;gap:1px"><b>${esc(a.title)}</b><span class="xs mute">${esc(a.sub)}</span></div><span class="xs mute">${a.t}</span></button>`).join('')}</div>`
 :`<div class="card dash"><h2>Nothing yet</h2><p class="sm mute">Replies to your posts and “voting is open” alerts show up here.</p></div>`}</main>${tabs()}`}
function vCollege(){return vProfile()}
function vProfile(){const m=me();const kv=(k,v)=>`<div class="lr"><span class="mute" style="flex:1">${k}</span><b>${esc(v)}</b></div>`;
 const pathRows=isTeam()?kv('Role',myTitle()):(()=>{const g=myGroup();return kv('Path',`${path().letter} · ${path().label}`)+kv('Persona',persona()?.title||'')+(isRep()?kv('Represents',groupName(g)):kv('Your rep',`${g.rep} (${groupName(g)})`))})();
 return hdr('<h2>Me & my college</h2>')+roleBar()+`<main class="body">
  <div class="col" style="align-items:center;text-align:center;padding:4px 0">${av(m.name,'lg')}<h1>${esc(m.name)}</h1><p class="mute">${esc([m.college,m.year,m.major].filter(Boolean).join(' · '))}</p></div>
  <div class="card"><span class="eyebrow">How others see your posts</span><div class="row">${av(m.name)}<div class="col" style="gap:3px"><b>${esc(m.name)}</b>${chip(myTitle(),isRep()||isTeam()?'rep':'')}<span class="row wrapr" style="gap:4px"><span class="mk">${esc(m.college)}</span><span class="mk">${esc(m.year)}</span>${m.major?`<span class="mk">${esc(m.major)}</span>`:''}</span></div></div></div>
  <div class="card" style="gap:0"><h2 style="margin-bottom:4px">Your path today</h2>${pathRows}</div>
  ${collegeBody()}
 </main>${tabs()}`}

/* ================= decision ================= */
function stagebar(st){const n=STAGES.indexOf(st);return `<div class="stagebar" aria-label="This decision’s stage">${['Open','Closed','Vote','Result'].map((l,i)=>`<div class="${i+1<n?'on':i+1===n?'now':''}"><i></i>${i+1}. ${l}</div>`).join('')}</div>`}
const sourced=p=>p.kind==='ex'&&!!p.source_url;
const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';                      // only ever link to http(s)
function bodyHtml(p,cls=''){const long=p.body.length>220&&!S.more[p.id];
 return `<p class="${cls}">${esc(long?p.body.slice(0,180).replace(/\s+\S*$/,'')+'…':p.body)}${p.body.length>220?` <button class="link more" data-a="more" data-v="${p.id}">${long?'Read more':'Show less'}</button>`:''}</p>`}
function postHtml(p,canReply){const a=postAuthor(p);const rs=repliesOf(p.id);const src=safeUrl(p.source_url);const nw=isNewPost(p);
 const badge=p.kind==='off'?chip('Pinned','soft'):sourced(p)?`<span class="chip sourced">${ic('check',13)}Sourced</span>`:p.kind==='ex'?chip('No source yet','soft'):'';
 return `<article class="post${sourced(p)?' src':''}${p.kind==='off'?' off':''}${isMine(p)?' mine':''}${nw?' isnew':''}"><div class="row wrapr">${kindTag(p.kind)}${badge}${nw?newChip():''}</div>
  ${bodyHtml(p)}${src?`<a class="srcrow" href="${esc(src)}" target="_blank" rel="noopener noreferrer">${ic('book',16)}<span><span class="xs mute">Source</span><b class="sm">${esc(src.replace(/^https?:\/\//,'').replace(/\/$/,''))}</b></span></a>`:''}
  <div class="who">${av(a.name,a.rep?'rep':'')}<div class="col" style="flex:1;gap:0"><span class="sm"><b>${esc(a.name)}</b>${isMine(p)?' <span class="xs mute">(you)</span>':''} · ${a.label?`<span class="${a.rep?'b':''}">${esc(a.label)}</span>`:''}</span><span class="xs mute">${esc([a.college,a.year].filter(Boolean).join(' · '))}${a.college?' · ':''}${ago(p.created_at)}</span></div></div>
  ${rs.length?`<details class="exp rp" data-key="rp-${p.id}"><summary>${rs.length===1?'View 1 reply':`View ${rs.length} replies`}${rs.some(isNewPost)?' '+newChip():''}</summary><div class="in">${rs.map(r=>{const ra=postAuthor(r);return `<div class="reply${isNewPost(r)?' isnew':''}">${bodyHtml(r,'sm')}<span class="xs mute"><b>${esc(ra.name)}</b>${ra.label?' · '+esc(ra.label):''} · ${ago(r.created_at)}${isNewPost(r)?' · <b class="newt">New</b>':''}</span></div>`}).join('')}</div></details>`:''}
  ${canReply?(S.replyTo===p.id?`<form class="col" data-f="reply" data-v="${p.id}"><label class="f">Your reply<textarea id="f-reply" style="min-height:70px"></textarea></label>${isTeam()?'':anonToggle('f-ranon',S.replyAnon)}<div class="row"><button class="btn" style="width:auto;min-height:46px" type="submit"${S.busy?' disabled':''}>${S.busy?'Sending…':'Send reply'}</button><button type="button" class="btn ghost" data-a="replyx">Cancel</button></div></form>`
   :`<div class="row"><button class="rbtn" data-a="reply" data-v="${p.id}">${ic('op',16)}${isRep()&&p.kind==='q'?'Answer as rep':'Reply'}</button></div>`):''}</article>`}
function discussion(d,canPost){const all=store.posts.filter(p=>p.decision_id===d.id);const ps=tops(d.id).filter(p=>S.filter==='all'||(S.filter==='src'?sourced(p):p.kind===S.filter));
 const rest=ps.filter(p=>!sourced(p)&&p.kind!=='off');
 const sorted=[...ps.filter(sourced),...ps.filter(p=>p.kind==='off'),...rest.filter(p=>p.kind==='ex'),...rest.filter(p=>p.kind!=='ex').reverse()];
 return `<div class="row"><h2>Discussion</h2><span class="mute b">${all.length}</span></div>
  <div class="filters" role="group" aria-label="Filter posts">${[['all','All'],['src','Sourced'],['off','Official'],['q','Questions'],['op','Opinions'],['ex','Explanations']].map(([k,l])=>`<button class="fchip" data-a="filter" data-v="${k}" aria-pressed="${S.filter===k}">${k==='src'?ic('check',14):k!=='all'?ic(KIND[k][1],14):''}${l}</button>`).join('')}</div>
  <p class="xs mute">Explanations with a source come first, then official updates from reps.</p>
  ${sorted.map(p=>postHtml(p,canPost)).join('')||'<p class="mute sm">No posts of this type yet.</p>'}`}
const anonToggle=(id,on)=>`<label class="tog"><input type="checkbox" id="${id}"${on?' checked':''}><span class="col" style="gap:0"><b class="sm">Post anonymously</b><span class="xs mute">Other students won’t see your name or college. The facilitator still can.</span></span></label>`;
function summaryCard(d){const s=store.summaries[d.id];const open=S.openReport===d.id;const sent=store.mine.reports.includes(d.id);
 if(!s)return `<div class="card hi"><div class="row">${chip('AI summary · being prepared','sun')}</div><h3>What students said</h3><p class="sm mute">The summary will show up here in a moment. This page updates on its own.</p></div>`;
 return `<div class="card hi"><div class="row">${chip(s.checked?'AI summary · checked by the facilitator':'AI summary · not checked yet','sun')}</div><h3>What students said</h3>
  ${s.lines.map(t=>`<div class="row" style="align-items:baseline"><span style="width:6px;height:6px;border-radius:50%;background:var(--ink);flex:none"></span><span>${esc(t)}</span></div>`).join('')}
  <div class="hr"></div>${isTeam()?'':sent?`<p class="sm b">${ic('check',14)} Thanks. Your report went to the facilitator, privately.</p>`:open?`<form class="col" data-f="report" data-v="${d.id}"><label class="f">What’s wrong?<textarea id="f-report" style="min-height:70px"></textarea></label><div class="row"><button class="btn" type="submit" style="width:auto;min-height:42px">Send to facilitator</button><button type="button" class="btn ghost" data-a="reportx">Cancel</button></div><p class="xs mute">Private. Not posted in the discussion.</p></form>`
  :`<button class="link" data-a="report" data-v="${d.id}">${ic('flag',14)} Something wrong? Tell the facilitator</button>`}</div>`}
function stackBar(v,d){const t=v.A+v.B+v.N;return `<div class="stack" role="img" aria-label="${d.opts.map(o=>`${o.t} ${pct(v[o.k],t)} percent`).join(', ')}, not sure ${pct(v.N,t)} percent"><i style="width:${pct(v.A,t)}%;background:var(--navy)"></i><i style="width:${pct(v.B,t)}%;background:var(--sun)"></i><i style="width:${pct(v.N,t)}%;background:#9aa6b8"></i></div>
  <div class="row wrapr" style="gap:12px">${d.opts.map((o,i)=>`<span class="xs"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${i?'var(--sun)':'var(--navy)'};margin-right:4px"></span>${o.k} · ${o.t} <span class="pct">${pct(v[o.k],t)}%</span></span>`).join('')}<span class="xs"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:#9aa6b8;margin-right:4px"></span>Not sure <span class="pct">${pct(v.N,t)}%</span></span></div>`}
/* vote buttons with a clear saved state (fix 1) */
const optLabel=(d,k)=>k==='N'?'Not sure':`${k} · ${d.opts.find(o=>o.k===k)?.t||k}`;
function voteBtn(act,k,label,on,extra=''){return `<button class="vt${on?' picked':''}" data-a="${act}" data-v="${k}" aria-pressed="${on}"${extra}>${on?`<span class="tick">${ic('check',16)}</span>`:''}<span>${esc(label)}</span>${on?'<span class="xs">Your pick</span>':''}</button>`}
function savedBox(key,my,label,after){if(!my)return '';const sv=store.saving[key];
 if(sv==='saving')return `<div class="saved wait" role="status" aria-live="polite"><span class="spin" aria-hidden="true"></span><b>Saving…</b></div>`;
 if(sv==='error')return `<div class="saved bad" role="alert"><b>Not saved.</b> <span class="sm">Check your connection and tap your choice again.</span></div>`;
 return `<div class="saved" role="status" aria-live="polite">${ic('check',18)}<span class="col" style="gap:0"><b>${esc(label)}</b><span class="sm">${after}</span></span></div>`}
function voteStudent(d){const my=store.mine.votes[d.id],star=store.mine.stars[d.id];const ps=tops(d.id);const g=myGroup();
 return `<div class="card hi"><h2>Your vote</h2><p class="sm mute">Goes to ${esc(g.rep)}, your ${groupName(g)} rep. They see your group’s percentages, not your name.</p>
  <div class="vts">${d.opts.map(o=>voteBtn('vote',o.k,`${o.k} · ${o.t}`,my===o.k)).join('')}</div>
  ${voteBtn('vote','N','Not sure',my==='N',' style="min-height:50px"')}
  ${savedBox('vote:'+d.id,my,'Your vote is saved',`You picked <b>${esc(optLabel(d,my||'N'))}</b>. You can change it until voting closes.`)}</div>
 <div class="card"><h2>Which post helped you decide?</h2><p class="sm mute">Star one. Stars show which posts mattered most.</p>
  ${ps.map(p=>{const a=postAuthor(p);return `<div class="lr${star===p.id?' starred':''}"><div class="col" style="flex:1;gap:2px"><span class="xs"><b>${esc(a.name)}</b>${a.label?' · '+esc(a.label):''}${sourced(p)?' · <b>Sourced</b>':''}</span><span class="sm">${esc(p.body.length>140?p.body.slice(0,130)+'…':p.body)}</span></div><button class="star" data-a="star" data-v="${p.id}" aria-pressed="${star===p.id}" aria-label="Star this post">${ic('star',18)}</button></div>`}).join('')||'<p class="sm mute">No posts to star.</p>'}
  ${savedBox('star:'+d.id,star,'Your star is saved','Tap the star again to remove it.')}</div>
 ${my?'':`<p class="xs mute">Your vote is private. Your star is counted on the post.</p>`}`}
function voteRep(d){const g=myGroup();const a=store.agg[d.id]||{room:{A:0,B:0,N:0},group:{A:0,B:0,N:0},room_size:0,group_size:g.size,top:[]};const v=a.group||{A:0,B:0,N:0};const t=v.A+v.B+v.N;const my=store.mine.rep_votes[d.id];
 const room=a.room||{A:0,B:0,N:0};const lead=v.A>v.B?'A':v.B>v.A?'B':null;
 return `<div class="card"><div class="row"><h2 style="flex:1">The whole room</h2><span class="xs b">${pct(room.A+room.B+room.N,a.room_size)}% of ${a.room_size} have voted</span></div>${stackBar(room,d)}</div>
 <div class="card repc"><div class="row"><h2 style="flex:1">Your ${g.size} students</h2><span class="xs b">${pct(t,g.size)}% have voted</span></div>
  <p class="xs mute">${groupName(g)}. Percentages only: you never see who voted what.</p>${stackBar(v,d)}</div>
 <div class="card"><h2>What helped them decide</h2>${(a.top||[]).map(x=>`<div class="row" style="align-items:flex-start"><span class="chip sun">${ic('star',12)}${x.stars}</span><span class="sm">${esc(postAuthor(x).name)}: ${esc(x.body)}</span></div>`).join('')||'<p class="sm mute">Stars will show up here as students vote.</p>'}</div>
 <div class="card hi"><h2>Your vote, for your ${g.size} students</h2><div class="vts">${d.opts.map(o=>voteBtn('repvote',o.k,`${o.k} · ${o.t}`,my===o.k)).join('')}</div>
  ${savedBox('rep:'+d.id,my,'Your vote is saved',`You picked <b>${esc(optLabel(d,my||'A'))}</b>. It stays hidden until the result.${lead&&my&&my!==lead?' You’re voting against how most of your students lean. That’s allowed, and it will show in the result.':''}`)}
  ${my?'':'<p class="xs mute">Hidden from everyone until the result.</p>'}</div>`}
function winnerOf(d){const rows=rowsFor(d);const tally={A:0,B:0};rows.forEach(r=>{if(r.rep_vote)tally[r.rep_vote]++});return{tally,win:tally.A>tally.B?'A':tally.B>tally.A?'B':null}}
function results(d){const R=store.results[d.id];if(!R)return `<div class="card dash"><p class="sm mute">Loading the result…</p></div>`;
 const myN=me().group_n;
 const rows=R.groups.map(g=>{const v={A:g.A,B:g.B,N:g.N};const lean=v.A>v.B?'A':v.B>v.A?'B':'tie';return{g,v,rv:g.rep_vote,lean,name:g.rep_name,mine:myN===g.n}});
 const {tally,win}=winnerOf(d.id);const wo=d.opts.find(o=>o.k===win);
 const all=rows.reduce((t,r)=>({A:t.A+r.v.A,B:t.B+r.v.B,N:t.N+r.v.N}),{A:0,B:0,N:0});
 const note=store.notes[d.id];
 return `<div class="card hi win"><span class="eyebrow">${d.kind==='final'?'Final result':'Reps’ advice'}</span>
   <h1>${wo?`${esc(wo.t)} wins`:'The reps tied'}</h1>
   ${d.opts.map(o=>{const n=tally[o.k],tt=tally.A+tally.B,w=o.k===win;return `<div class="resrow${w?' w':''}"><div class="row"><b>${esc(o.t)}</b>${w?'<span class="chip sun">Winner</span>':''}<span class="sp"></span><span class="big">${n}</span><span class="xs mute">${n===1?'rep vote':'rep votes'}</span></div><span class="bar${w?' lead':''}"><i style="width:${pct(n,tt)}%"></i></span></div>`}).join('')}
   ${note?`<p class="sm"><b>What changed:</b> ${esc(note)}</p>`:''}</div>
 <div class="card"><h3>Where the room landed</h3>${stackBar(all,d)}</div>
 <div class="card" style="gap:0"><h2>How each rep voted</h2><p class="xs mute" style="margin-bottom:4px">Next to how their students leaned</p>
  ${rows.map(r=>{const t=r.v.A+r.v.B+r.v.N;const stat=!r.rv?'Did not vote':r.lean==='tie'?'Students split':r.lean===r.rv?'Followed':'Went against';
   return `<div class="lr"><div class="col" style="flex:1;gap:2px"><span class="row"><b class="sm">Group ${r.g.n}</b>${r.mine?chip(isRep()?'You':'Your rep','rep'):''}</span><span class="xs mute">${esc(r.name)} · ${r.g.size} students: ${pct(r.v.A,t)}% A, ${pct(r.v.B,t)}% B</span></div><div class="col" style="align-items:flex-end;gap:0"><b class="sm">${r.rv?'Voted '+r.rv:'No vote'}</b><span class="xs b" style="color:${!r.rv||r.lean===r.rv||r.lean==='tie'?'var(--ink)':'var(--warn)'}">${stat}</span></div></div>`}).join('')}</div>
 ${isRep()?`<div class="card hi"><h2>Report back</h2><p class="sm mute">Tell your ${myGroup().size} students what happened and why you voted the way you did.</p>${reportBackDone(d.id)?`<p class="sm b">${ic('check',14)} Posted as an official update.</p>`:`<button class="btn" data-a="reportback">Post report-back</button>`}</div>`:''}
 <div class="col"><h2>Most referenced posts</h2><p class="sm mute">Starred by voters as what helped them decide</p></div>
 ${R.top.map((p,i)=>{const a=postAuthor(p);return `<div class="card"><div class="row" style="align-items:flex-start"><b class="mute">#${i+1}</b><div class="col" style="flex:1;gap:3px"><span class="row wrapr"><b class="sm">${esc(a.name)}</b>${a.label?chip(a.label,a.rep?'rep':''):''}</span><span class="sm">${esc(p.body)}</span></div><span class="chip sun">${ic('star',12)}${p.stars}</span></div></div>`}).join('')||'<p class="sm mute">No posts were starred.</p>'}`}
function explainer(d){
 return `<details class="exp" data-key="exp-${d.id}"><summary>${ic('book',18)} What does this mean? <span class="xs mute" style="font-weight:400">Plain-language explainer</span></summary>
  <div class="in">${d.explain.map(t=>`<div class="row" style="align-items:baseline"><span style="width:6px;height:6px;border-radius:50%;background:var(--sun);flex:none"></span><span class="sm">${esc(t)}</span></div>`).join('')}</div></details>`}
function vDecision(){const d=DECISIONS.find(x=>x.id===S.dec);const st=store.stages[d.id];const canPost=st==='open';markSeen(d.id);
 let part='';
 if(st==='draft')part=`<div class="card dash"><h2>Not open yet</h2><p class="sm mute">The facilitator will open this decision soon. It updates here on its own.</p></div>`;
 if(st==='open')part=discussion(d,true);
 if(st==='closed')part=`<div class="card dash"><div class="row">${ic('flag',18)}<b class="sm">Discussion closed. Check the summary before the vote opens.</b></div></div>`+summaryCard(d)+discussion(d,false);
 if(st==='vote')part=isTeam()?`<div class="card dash"><p class="sm mute">Voting is open for students. Votes stay private.</p></div>`:isRep()?voteRep(d):voteStudent(d);
 if(st==='result')part=results(d);
 return hdr(`${back('home','All decisions')}<span class="sm mute">Decision ${d.id.slice(1)} of 2</span>`)+roleBar()+stagebar(st)+`<main class="body">
  <div class="col" style="gap:6px"><div class="row wrapr">${kindChip(d)}<span class="xs mute">${d.body} · ${d.date}</span></div><h1>${d.q}</h1><p class="mute">${d.sum}</p></div>
  <div class="opts">${d.opts.map(o=>`<div class="opt"><div class="row"><span class="k">${o.k}</span><b>${o.t}</b></div>${o.d?`<span class="xs mute">${o.d}</span>`:''}</div>`).join('')}</div>
  ${explainer(d)}
  ${part}</main>${canPost&&!S.replyTo&&!S.sheet?`<button class="fab" data-a="compose">${ic('plus',20)}New post</button>`:''}`}
const canAnon=()=>!isTeam()&&S.draft.kind!=='off'&&!S.draft.reportBack;
function composer(){const k=S.draft.kind;const kinds=isTeam()?['off','q','op','ex']:isRep()?['off','q','op']:['q','op','ex'];
 return `<div class="sheetbg" data-a="sheetx"></div><form class="sheet" data-f="post" novalidate aria-label="New post"><div class="handle"></div>
 <div class="row"><h2 style="flex:1">${S.draft.reportBack?'Report back':'Add to the discussion'}</h2><button type="button" class="link" data-a="sheetx">Cancel</button></div>
 ${S.draft.reportBack?'':`<div class="kinds" role="group" aria-label="Post type" style="grid-template-columns:repeat(${kinds.length},1fr)">${kinds.map(x=>`<button type="button" data-a="kind" data-v="${x}" aria-pressed="${k===x}">${ic(KIND[x][1],22)}${KIND[x][0]}</button>`).join('')}</div>`}
 <label class="f">${k==='off'?'Your official update':'Your post'}<textarea id="f-text" placeholder="${esc(persona()?.starter||'')}">${esc(S.draft.text)}</textarea></label>
 ${k==='ex'?`<label class="f">Source link (optional)<input id="f-src" value="${esc(S.draft.src)}" placeholder="ucsd.edu/page" autocapitalize="none" autocorrect="off" inputmode="url"></label><p class="xs mute">${ic('check',12)} With a source, your explanation gets a <b>Sourced</b> badge and shows first.</p>`:''}
 ${k==='off'?`<p class="xs mute">Official updates are pinned to the top and labeled as coming from a rep.</p>`:''}
 ${canAnon()?anonToggle('f-anon',S.draft.anon):''}
 ${S.draft.err?`<p class="err" role="alert">${esc(S.draft.err)}</p>`:''}
 <div class="row wrapr"><span class="xs mute">Posting as</span>${canAnon()&&S.draft.anon?chip('Anonymous'):`<b class="sm">${esc(me().name)}</b>${chip(myTitle(),isRep()||isTeam()?'rep':'')}<span class="mk">${esc(me().college)}</span>`}</div>
 <button class="btn" type="submit"${S.busy?' disabled':''}>${ic('check',18)} ${S.busy?'Posting…':'Post'}</button></form>`}
function briefSheet(){return `<div class="sheetbg" data-a="briefx"></div><div class="sheet tall" role="dialog" aria-modal="true" aria-label="Your brief"><div class="handle"></div>
 <div class="row"><h2 style="flex:1">Your brief</h2><button type="button" class="link" data-a="briefx">Close</button></div>${briefBody(true)}</div>`}
function vSetup(){return hero(120)+`<main class="body"><div class="card"><h2>Almost ready</h2><p class="sm">${DB.configured?'Connecting…':'This copy of the app isn’t connected to a database yet. Open <b>config.js</b> and paste in the Project URL and publishable key. Or <a href="./?demo=1">open the demo</a>.'}</p></div></main>`}

/* ================= routing and render ================= */
function route(){const m=me();
 if(!m){S.screen='join';return}
 if(isTeam()){if(['join','wait','reveal'].includes(S.screen))S.screen='app';return}
 if(store.status==='lobby'||!m.path){S.screen='wait';return}
 if(!DB.ls.get('revealed')){S.screen='reveal';return}
 if(['join','wait','reveal'].includes(S.screen))S.screen='app'}
function screenHtml(){
 if(!DB.configured||(!store.loaded&&DB.pid()))return vSetup();
 if(!me())return vJoin();
 switch(S.screen){case 'wait':return vWait();case 'reveal':return vReveal();case 'decision':return vDecision();
  default:return S.tab==='activity'?vActivity():S.tab==='college'?vCollege():S.tab==='profile'?vProfile():vHome()}}
let lastKey='';
const typing=()=>{const ae=document.activeElement;return !!ae&&ph.contains(ae)&&(ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&/^(text|password|url|search|email|)$/.test(ae.type)))};
/* render(true) = the person did something; render() = background update.
   Background updates wait while someone is typing, so the text box is never rebuilt under their fingers (fix 2). */
function render(force){
 if(!force&&typing()){S.deferred=true;return}
 S.deferred=false;
 const ae=document.activeElement;const keep={};ph.querySelectorAll('input[id],textarea[id]').forEach(el=>{if(el.type!=='checkbox')keep[el.id]=el.value});
 const focusId=ae&&ph.contains(ae)?ae.id:null;const y=app.scrollTop;
 const sel=focusId&&typeof ae.selectionStart==='number'?[ae.selectionStart,ae.selectionEnd]:null;
 const openD=[...ph.querySelectorAll('details[data-key]')].reduce((o,d)=>(o[d.dataset.key]=d.open,o),{});
 const key=S.screen+S.tab+S.dec+(me()?'1':'0');
 app.innerHTML=screenHtml();
 ov.innerHTML=(store.net==='bad'?'<div class="netband" role="status">Reconnecting…</div>':'')+(S.brief&&me()&&role()&&!isTeam()?briefSheet():'')+(S.sheet&&S.screen==='decision'&&me()?composer():'')+(S.toast?`<div class="toast" role="status">${esc(S.toast)}</div>`:'');
 if(key===lastKey)ph.querySelectorAll('details[data-key]').forEach(d=>{if(d.dataset.key in openD)d.open=openD[d.dataset.key]});
 Object.entries(keep).forEach(([id,v])=>{const el=document.getElementById(id);if(el&&v)el.value=v});
 if(focusId){const el=document.getElementById(focusId);if(el){el.focus({preventScroll:true});if(sel&&typeof el.setSelectionRange==='function')try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}}
 app.scrollTop=key===lastKey?y:0;lastKey=key;
 if(me()){DB.ls.set('screen',S.screen);DB.ls.set('tab',S.tab);DB.ls.set('dec',S.dec)}}

/* ================= sync: realtime + polling fallback ================= */
const pending=new Set();let timer=null,syncing=false,sig='',firstLoad=true;
const known={posts:new Set(),stages:false};
function applyNotify(){const m=me();if(!m)return;
 store.posts.forEach(p=>{if(known.posts.has(p.id))return;known.posts.add(p.id);if(firstLoad||isMine(p))return;
  const par=p.parent_id&&store.posts.find(x=>x.id===p.parent_id);
  if(par&&isMine(par)){const a=postAuthor(p);notify(`${a.name} replied to your post`,`${a.label}: ${p.body.slice(0,90)}`,p.decision_id)}
  else if(!p.parent_id&&p.kind==='off'&&!isTeam()){notify('New official update',p.body.slice(0,90),p.decision_id)}})}
function stageNotify(prev){if(!prev||!me()||isTeam())return;DECISIONS.forEach(d=>{const a=prev[d.id],b=store.stages[d.id];if(a===b)return;
 if(b==='open')notify(`Open: ${d.q}`,'Read the options and add your view.',d.id);
 if(b==='closed')notify(`Closed: ${d.q}`,'Check the summary for mistakes.',d.id);
 if(b==='vote')notify(`Voting is open: ${d.q}`,isRep()?'Watch how your students lean, then cast yours.':'Tell your rep what you think.',d.id);
 if(b==='result')notify(`Result is in: ${d.q}`,'See how each rep voted.',d.id)})}
const FETCH={
 sessions:async()=>{const r=await DB.fetch.sessions();store.status=r[0]?.status||'lobby'},
 participants:async()=>{store.participants=await DB.fetch.participants();const id=DB.pid();const m=store.participants.find(p=>p.id===id);if(m)store.me=m},
 decision_stages:async()=>{const r=await DB.fetch.decision_stages();const prev={...store.stages};r.forEach(x=>{store.stages[x.decision_id]=x.stage;store.notes[x.decision_id]=x.outcome_note||''});stageNotify(known.stages&&prev);known.stages=true},
 posts:async()=>{store.posts=await DB.fetch.posts()},
 summaries:async()=>{const r=await DB.fetch.summaries();store.summaries={};r.forEach(x=>{store.summaries[x.decision_id]=x})},
 vote_ticks:async()=>{const r=await DB.fetch.vote_ticks();store.ticks={};r.forEach(x=>{store.ticks[x.decision_id]=x.n})}};
async function sync(parts){const all=parts==='all';const has=t=>all||parts.has(t);
 if(syncing){pending.add('__again');if(all)pending.add('__all');return}
 syncing=true;
 try{
  await Promise.all(Object.keys(FETCH).filter(has).map(t=>FETCH[t]()));
  if(me()){
   if(all||has('decision_stages')||has('posts'))store.mine={posts:[],...(await DB.mine())};
   for(const d of DECISIONS){const st=store.stages[d.id];
    if(st==='vote'&&isRep()&&(all||has('decision_stages')||has('vote_ticks')))store.agg[d.id]=await DB.agg(d.id);
    if(st==='result'&&(all||has('decision_stages')||!store.results[d.id]||has('participants')))store.results[d.id]=await DB.results(d.id)}}
  store.loaded=true;store.net='ok';route();applyNotify();firstLoad=false;
 }catch(e){console.warn('sync',e);store.net='bad'}
 finally{syncing=false}
 const s=JSON.stringify([store.participants,store.posts,store.stages,store.notes,store.summaries,store.status,store.mine,store.agg,store.results,store.net,S.unread,S.screen,store.ticks]);
 if(s!==sig){sig=s;render()}
 if(pending.delete('__again')){const a=pending.delete('__all');const p=new Set(pending);pending.clear();sync(a?'all':p)}}
function onEvent(t){pending.add(t);clearTimeout(timer);timer=setTimeout(()=>{const p=new Set(pending);pending.clear();sync(p)},150)}
function startSync(){
 if(!DB.configured)return;
 DB.subscribe(onEvent,st=>{if(st==='SUBSCRIBED')sync('all')});
 setInterval(()=>{if(!document.hidden)sync('all')},7000);
 setInterval(()=>{if(!document.hidden&&me())DB.heartbeat().catch(()=>{})},20000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync('all')});
 addEventListener('online',()=>sync('all'));
 sync('all')}

/* ================= actions ================= */
const A={
 go:v=>{S.screen=v;S.err=''},
 tab:v=>{S.screen='app';S.tab=v;if(v==='activity')S.unread=0},
 enter:()=>{DB.ls.set('revealed',true);S.screen='app';S.tab='home'},
 open:v=>{S.screen='decision';S.dec=v;S.viewBase[v]=null;S.filter='all';S.replyTo=null;S.openReport=null},
 more:v=>{S.more[v]=!S.more[v]},
 filter:v=>{S.filter=v},compose:()=>{S.sheet=true;S.replyTo=null;S.draft={kind:isTeam()||isRep()?'off':'q',text:'',src:'',err:'',anon:false}},
 sheetx:()=>{S.sheet=null},kind:v=>{S.draft.text=document.getElementById('f-text')?.value||S.draft.text;S.draft.kind=v},
 brief:()=>{S.brief=true},briefx:()=>{S.brief=false},
 reply:v=>{S.replyTo=v;S.replyAnon=false;setTimeout(()=>document.getElementById('f-reply')?.focus(),0)},replyx:()=>{S.replyTo=null},report:v=>{S.openReport=v},reportx:()=>{S.openReport=null},
 vote:v=>saveChoice('vote:'+S.dec,store.mine.votes,S.dec,v,()=>DB.vote(S.dec,v),'Vote saved'),
 star:v=>{const d=S.dec;const nv=store.mine.stars[d]===v?null:v;saveChoice('star:'+d,store.mine.stars,d,nv,()=>DB.star(d,nv),nv?'Star saved':'Star removed')},
 repvote:v=>saveChoice('rep:'+S.dec,store.mine.rep_votes,S.dec,v,()=>DB.repVote(S.dec,v),'Vote saved'),
 reportback:()=>{const d=DECISIONS.find(x=>x.id===S.dec);const {win}=winnerOf(d.id);const mv=store.mine.rep_votes[d.id];
  S.sheet=true;S.draft={kind:'off',reportBack:true,text:`Report-back: the reps chose ${d.opts.find(o=>o.k===win)?.t.toLowerCase()||'an option'}. I voted ${mv||'with the majority'} because `,src:'',err:''}}};
/* show the choice right away, then confirm once the database has it (or put it back and say so) */
function saveChoice(key,obj,d,v,call,okMsg){const old=obj[d];if(v)obj[d]=v;else delete obj[d];store.saving[key]='saving';
 call().then(()=>{store.saving[key]='saved';sig='';if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}say(okMsg)})
  .catch(e=>{if(old)obj[d]=old;else delete obj[d];store.saving[key]=old?'saved':'';sig='';say(e.message||'Not saved. Try again.')})}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');if(!el||el.disabled)return;e.preventDefault();
 const f=A[el.dataset.a];if(f){f(el.dataset.v);render(true)}});
document.addEventListener('focusout',()=>setTimeout(()=>{if(S.deferred&&!typing())render()},0));
document.addEventListener('toggle',e=>{const d=e.target;if(!(d instanceof HTMLDetailsElement)||!d.dataset.key)return;
 if(d.dataset.key.startsWith('exp-')&&d.open&&!S.explainer){S.explainer=true;DB.ls.set('explainer',true);setTimeout(()=>{sig='';render()},0)}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(S.brief||S.sheet)){S.brief=false;S.sheet=null;render(true)}});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='f-text')S.draft.text=t.value;if(t.id==='f-src')S.draft.src=t.value;
 if(t.id==='f-name')S.form.name=t.value;if(t.id==='f-major')S.form.major=t.value;if(t.id==='f-label')S.form.label=t.value;if(t.id==='f-pass')S.form.pass=t.value});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='f-college')S.form.college=t.value;if(t.id==='f-year')S.form.year=t.value;
 if(t.id==='f-anon'){S.draft.anon=t.checked;render(true)}if(t.id==='f-ranon')S.replyAnon=t.checked});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target.dataset.f;if(S.busy)return;
 const g=id=>(document.getElementById(id)?.value||'').trim();
 if(f==='join'){const m={name:g('f-name'),college:g('f-college'),year:g('f-year'),major:g('f-major'),label:TEAM_MODE?g('f-label'):'',pass:TEAM_MODE?(document.getElementById('f-pass')?.value||''):''};
  S.form=m;S.err=!m.name?'Enter a name or nickname.':!m.college?'Choose your college.':!m.year?'Choose your year.':TEAM_MODE&&(!m.label||!m.pass)?'Team posts need a title and the team passcode.':'';
  if(!S.err){S.busy=true;render(true);try{await DB.join(m);S.err='';S.busy=false;document.activeElement?.blur?.();await sync('all')}catch(er){S.busy=false;S.err=/session code does not exist/i.test(er.message||'')?'This session isn’t open yet. Check the code in your link, or ask the facilitator.':(er.message||'Could not join. Try again.');render(true)}}else render(true);return}
 if(f==='post'){const text=g('f-text');const src=g('f-src');const k=S.draft.kind;
  S.draft.err=!text?'Write something first.':k==='ex'&&src&&!/^(https?:\/\/)?[^\s\/]+\.[^\s]{2,}/i.test(src)?'That doesn’t look like a link. Leave it blank or paste one like ucsd.edu/page':'';
  if(S.draft.err){render(true);return}
  S.busy=true;render(true);const anon=canAnon()&&S.draft.anon;
  try{await DB.post({decision:S.dec,kind:k,body:text,src:k==='ex'&&src?(/^https?:\/\//i.test(src)?src:'https://'+src):'',reportBack:S.draft.reportBack,anon});S.sheet=null;S.draft={kind:'q',text:'',src:'',err:'',anon:false};S.busy=false;
   document.activeElement?.blur?.();say(k==='off'?'Official update posted and pinned.':anon?'Posted anonymously.':'Posted. Everyone sees it now.');await sync(new Set(['posts']))}
  catch(er){S.busy=false;S.draft.err=er.message;render(true)}return}
 if(f==='reply'){const text=g('f-reply');if(!text)return;S.busy=true;render(true);const anon=!isTeam()&&S.replyAnon;
  try{await DB.post({decision:S.dec,kind:'op',body:text,parent:e.target.dataset.v,anon});S.replyTo=null;S.replyAnon=false;S.busy=false;document.activeElement?.blur?.();say(anon?'Reply posted anonymously.':'Reply posted.');await sync(new Set(['posts']))}
  catch(er){S.busy=false;say(er.message)}return}
 if(f==='report'){const text=g('f-report');if(!text)return;S.busy=true;
  try{await DB.report(e.target.dataset.v,text);S.openReport=null;S.busy=false;document.activeElement?.blur?.();store.mine={posts:[],...(await DB.mine())};say('Sent privately to the facilitator.')}
  catch(er){S.busy=false;say(er.message)}return}
});

/* ================= boot ================= */
(function fit(){const vv=window.visualViewport;const f=()=>{ph.style.height=innerWidth<=860?(vv?vv.height:innerHeight)+'px':''};
 f();addEventListener('resize',f);if(vv)vv.addEventListener('resize',()=>{f();scrollTo(0,0)})})();
(async function boot(){
 const sc=DB.ls.get('screen');if(sc==='decision'||sc==='app')S.screen=sc;S.tab=DB.ls.get('tab')||'home';if(S.tab==='college')S.tab='profile';S.dec=DB.ls.get('dec')||'d1';
 render();
 if(!DB.configured)return;
 if(DB.tok()){try{const m=await DB.getMe();if(!m){DB.forget();S.screen='join';store.loaded=true}else store.me=m}catch(e){store.net='bad'}}
 startSync()})();
