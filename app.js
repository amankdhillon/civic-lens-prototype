/* Civic Lens, UC San Diego edition: the phone app. Runs entirely on demo-db.js (sample data in this browser). */
const app=document.getElementById('app'),ov=document.getElementById('ov'),ph=document.getElementById('phone');
const UIP=window.CL_DEMO?'cl-uidemo:':'cl-ui:';
const ui={get:k=>{try{return JSON.parse(localStorage.getItem(UIP+k))}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(UIP+k,JSON.stringify(v))}catch(e){}}};
const OPT={A:'Support',B:'Oppose',N:'Not sure'};
const KIND={q:['Question','q'],op:['Opinion','op'],ex:['Explanation','ex']};
const S={screen:ui.get('screen')||'tabs',tab:ui.get('tab')||'home',dec:ui.get('dec'),back:'tabs',
 cal:null,calOpen:null,filter:'all',sheet:false,draft:{kind:'q',text:'',src:'',anon:false,err:''},replyTo:null,replyAnon:false,
 more:{},saving:{},toast:'',deferred:false,busy:false,form:null,formErr:'',panel:false};

/* ---------- small pieces ---------- */
const me=()=>Store.profile();
const item=id=>Store.ITEMS[id];
const mtg=id=>Store.meetingOf(id);
const shortBody=b=>b.replace(' College Council','');
const hdr=(left,right='')=>`<header class="hdr">${left}<span class="sp"></span>${right}</header>`;
const backBtn=(a='back',label='Back')=>`<button class="iconbtn" data-a="${a}" aria-label="${label}">${ic('back',20)}</button>`;
const av=(n,cls='')=>`<span class="av ${cls}" aria-hidden="true">${esc((n||'?')[0].toUpperCase())}</span>`;
const openItems=()=>Object.keys(Store.ITEMS).filter(id=>Store.status(id)==='open');
function say(m){S.toast=m;render(true);clearTimeout(say.t);say.t=setTimeout(()=>{S.toast='';render()},2400)}
function bar(t,big){const p=k=>pct(t[k],t.t);
 return `<div class="bar${big?' big':''}" role="img" aria-label="Support ${p('A')}%, Oppose ${p('B')}%, Not sure ${p('N')}%"><i class="a" style="width:${p('A')}%"></i><i class="b" style="width:${p('B')}%"></i><i class="n" style="width:${p('N')}%"></i></div>
  <div class="legend"><span><i class="a"></i>Support ${p('A')}%</span><span><i class="b"></i>Oppose ${p('B')}%</span><span><i class="n"></i>Not sure ${p('N')}%</span></div>`}
function chipFor(id){const s=Store.status(id);
 return s==='open'?'<span class="chip ok">Open</span>':s==='closed'?'<span class="chip">Input closed</span>':'<span class="chip navy">Decided</span>'}
const tabs=()=>`<nav class="tabs" aria-label="Main">${[['home','Home','home'],['calendar','Calendar','cal'],['discuss','Discuss','chat'],['profile','Profile','user']].map(([k,l,i])=>
 `<button data-a="tab" data-v="${k}"${S.screen==='tabs'&&S.tab===k?' aria-current="page"':''}>${ic(i,22)}<span>${l}</span></button>`).join('')}</nav>`;

/* ---------- Create your profile ---------- */
function vCreate(edit){const f=S.form||(S.form=edit&&me()?{...me()}:{name:'',kind:'student',college:'',year:'',show:true});const st=f.kind==='student';
 return hdr(edit?backBtn('back','Back to profile'):'')+`<main class="body narrow"><div class="ttl"><h1>${edit?'Edit your profile':'Create your profile'}</h1><p class="mute">UC San Diego edition</p></div>
 <form class="col" data-f="profile" novalidate>
  <label class="f">Display name<input id="f-name" maxlength="30" autocomplete="nickname" value="${esc(f.name)}"></label>
  <div class="f"><span id="kind-l">I’m a</span><div class="seg" role="radiogroup" aria-labelledby="kind-l">${[['student','Student'],['guest','Guest']].map(([k,l])=>`<button type="button" role="radio" data-a="kind" data-v="${k}" aria-checked="${f.kind===k}">${l}</button>`).join('')}</div></div>
  ${st?`<div class="two"><label class="f">College<select id="f-college"><option value="">Choose</option>${COLLEGES.map(c=>`<option${f.college===c?' selected':''}>${c}</option>`).join('')}</select></label>
   <label class="f">Year<select id="f-year"><option value="">Choose</option>${YEARS.map(y=>`<option${f.year===y?' selected':''}>${y}</option>`).join('')}</select></label></div>
   <label class="check"><input type="checkbox" id="f-show"${f.show?' checked':''}> Show my college and year on my posts</label>`:''}
  ${S.formErr?`<p class="err" role="alert">${esc(S.formErr)}</p>`:''}
  <button class="btn" type="submit">${edit?'Save':'Continue'}</button>
  ${edit?'':'<p class="xs mute center">No password needed. Your profile is saved on this device.</p>'}
 </form></main>`}

/* ---------- Welcome ---------- */
function vWelcome(){const rows=[['City council','AS Senate'],['Council district','Your college'],['Meeting agenda','Decision cards'],['Public comment','Discussion and votes']];
 return `<main class="body narrow"><div class="ttl"><span class="eyebrow">Civic Lens · UC San Diego edition</span><h1>Your campus works like a city</h1>
  <p>Learn what’s being decided, talk it over, and get your voice on the record before officials vote.</p></div>
  <div class="card navy citymap"><table><thead><tr><th scope="col">In a city</th><th scope="col">On campus</th></tr></thead><tbody>${rows.map(([a,b])=>`<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>
  <ol class="steps"><li><span class="num">1</span><span><b>Read it in plain language.</b></span></li><li><span class="num">2</span><span><b>Discuss and vote</b> until the meeting starts.</span></li><li><span class="num">3</span><span><b>Officials get your input,</b> and you see what they decided.</span></li></ol>
  <p class="notice">${esc(CL_SAMPLE_NOTICE)}</p>
  <button class="btn" data-a="started">Get started</button></main>`}

/* ---------- Home ---------- */
function vHome(){const now=Date.now();const next=Store.MEET.find(m=>m.start>now);const unread=Store.unread();
 const open=openItems().sort((a,b)=>mtg(a).start-mtg(b).start).slice(0,8);
 const decided=Object.keys(Store.ITEMS).filter(id=>Store.status(id)==='outcome').sort((a,b)=>mtg(b).start-mtg(a).start).slice(0,3);
 const hero=next?(()=>{const n=next.items.filter(id=>Store.status(id)==='open').length;
  return `<section class="hero" aria-label="Next meeting"><span class="eyebrow">Next meeting</span><h2>${esc(next.body)}</h2>
   <p>${fDay(next.start)} · ${fTime(next.start)} · ${esc(next.location||'Location to be announced')}</p>
   <div class="row"><span class="col" style="gap:0"><b>${n} decision${n===1?'':'s'} open</b><span>Input closes ${inWords(next.start-now)}</span></span><span class="sp"></span><button class="btn white" data-a="weighin" data-v="${next.id}">Weigh in</button></div></section>`})()
  :`<section class="hero"><span class="eyebrow">Next meeting</span><h2>No upcoming meetings</h2></section>`;
 const ago2=a=>{const s=Store.agreement(a);return s==='with'?'With the student majority':s==='against'?'Against the student majority':s==='split'?'Students were split':'No final vote yet'};
 return hdr(`<span class="brand">Civic Lens</span>`,`<button class="iconbtn" data-a="activity" aria-label="Activity${unread?`, ${unread} new`:''}">${ic('bell',22)}${unread?'<span class="dot"></span>':''}</button>`)+
 `<main class="body"><h1>Welcome, ${esc(me().name)}.</h1>${hero}
  <section class="col"><div class="row"><h2>Open decisions</h2><span class="sp"></span>${open.length?'<button class="link" data-a="tab" data-v="discuss">See all</button>':''}</div>
   ${open.length?`<div class="hscroll">${open.map((id,i)=>{const c=Store.counts(id);return `<button class="dcard ${i%2?'blue':'gold'}" data-a="open" data-v="${id}"><span class="meta">${shortBody(mtg(id).body)} · ${fShort(mtg(id).start)}</span><b>${esc(item(id).title)}</b><span class="meta">${c.posts} posts · ${c.replies} repl${c.replies===1?'y':'ies'}</span></button>`}).join('')}</div>`:'<p class="mute">No decisions are open right now.</p>'}</section>
  ${decided.length?`<section class="col"><h2>Recently decided</h2><div class="card list">${decided.map(id=>`<button class="lrow" data-a="open" data-v="${id}"><span class="okdot">${ic('check',16)}</span><span class="col" style="flex:1;gap:0"><b>${esc(item(id).title)}</b><span class="xs mute">${esc(item(id).outcome.result)} · ${ago2(id)}</span></span>${ic('chev',18)}</button>`).join('')}</div></section>`:''}
 </main>${tabs()}`}

/* ---------- Calendar ---------- */
const ymd=d=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dowOf=s=>new Date(s+'T12:00:00Z').getUTCDay();
function vCalendar(){const today=ymd(new Date());const sel=S.cal||today;const ws=addDays(sel,-dowOf(sel));const days=[...Array(7)].map((_,i)=>addDays(ws,i));
 const inWeek=Store.MEET.filter(m=>{const k=ymd(m.start);return k>=days[0]&&k<=days[6]});const has=new Set(inWeek.map(m=>ymd(m.start)));
 const sd=new Date(sel+'T12:00:00Z');const mon=sd.toLocaleDateString('en-US',{timeZone:'UTC',month:'short',year:'numeric'});
 return hdr(`<div class="calhd"><span class="bignum">${sd.getUTCDate()}</span><span class="col" style="gap:0"><b>${sd.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'long'})}</b><span class="mute sm">${mon}</span></span></div>`,
  sel!==today?'<button class="pill" data-a="today">Today</button>':'')+
 `<main class="body"><div class="wk" role="group" aria-label="Week of ${new Date(days[0]+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',day:'numeric'})}">
  <button class="iconbtn sm" data-a="week" data-v="-7" aria-label="Previous week">${ic('back',18)}</button>
  ${days.map(d=>{const x=new Date(d+'T12:00:00Z');return `<button class="day${d===sel?' sel':''}${d===today?' now':''}" data-a="day" data-v="${d}" aria-pressed="${d===sel}" aria-label="${x.toLocaleDateString('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'})}${has.has(d)?', has meetings':''}"><span>${'SMTWTFS'[x.getUTCDay()]}</span><b>${x.getUTCDate()}</b><i${has.has(d)?'':' hidden'}></i></button>`}).join('')}
  <button class="iconbtn sm" data-a="week" data-v="7" aria-label="Next week">${ic('chev',18)}</button></div>
  <div class="col">${inWeek.map(m=>{const open=m.items.filter(id=>Store.status(id)==='open').length;const ex=S.calOpen===m.id;const onSel=ymd(m.start)===sel;
   const sub=m.items.length?(open?`${open} open · Input closes at ${fTime(m.start)}`:`${m.items.length} items · Input closed`):'Agenda posts closer to the date';
   return `<div class="mrow"><span class="tcol"><b>${fTime(m.start)}</b><span>${fmt(m.start,{weekday:'short'})} ${fmt(m.start,{day:'numeric'})}</span></span>
    <div class="mcard${onSel?' sel':''}"><button class="mhead" data-a="meeting" data-v="${m.id}" aria-expanded="${ex}"><span class="col" style="flex:1;gap:0"><b>${esc(m.body)}</b><span class="xs">${sub}</span></span>${ic(ex?'x':'chev',18)}</button>
    ${ex?`<div class="mitems"><p class="xs">${ic('pin',14)} ${esc(m.location||'Location to be announced')}${m.livestream?` · <a href="${esc(m.livestream)}" target="_blank" rel="noopener">${ic('video',14)} Livestream</a>`:''}</p>
     ${m.items.map(id=>`<button class="irow" data-a="open" data-v="${id}"><span style="flex:1">${esc(item(id).title)}</span>${chipFor(id)}</button>`).join('')}</div>`:''}</div></div>`}).join('')||'<p class="mute">No meetings this week.</p>'}</div>
 </main>${tabs()}`}

/* ---------- Discuss ---------- */
function vDiscuss(){const list=openItems().map(id=>({id,c:Store.counts(id)})).sort((a,b)=>b.c.last.localeCompare(a.c.last));
 return hdr('<h1 class="h1s">Discuss</h1>')+`<main class="body">${list.map(({id,c})=>`<button class="card drow" data-a="open" data-v="${id}"><span class="meta">${shortBody(mtg(id).body)} Council · ${fShort(mtg(id).start)}</span><b>${esc(item(id).title)}</b><span class="xs mute">${c.posts+c.replies} posts · active ${ago(c.last)}</span></button>`).join('')||'<p class="mute">No decisions are open right now.</p>'}</main>${tabs()}`}

/* ---------- Decision ---------- */
function postHtml(p,open,id){const long=p.text.length>220&&!S.more[p.id];const src=/^https?:\/\//i.test(p.src)?p.src:'';const a=p.author;
 const line=[a.line,ago(p.created)].filter(Boolean).join(' · ');
 return `<article class="post${p.kind==='ex'&&src?' src':''}"><div class="row wrapr"><span class="tag">${ic(KIND[p.kind][1],14)}${KIND[p.kind][0]}</span>${p.kind==='ex'&&src?`<span class="chip ok">${ic('check',12)}Sourced</span>`:''}</div>
  <p>${esc(long?p.text.slice(0,180).replace(/\s+\S*$/,'')+'…':p.text)}${p.text.length>220?` <button class="link" data-a="more" data-v="${p.id}">${long?'Read more':'Show less'}</button>`:''}</p>
  ${src?`<a class="srcrow" href="${esc(src)}" target="_blank" rel="noopener noreferrer">${ic('book',16)}<span>${esc(src.replace(/^https?:\/\//,'').replace(/\/$/,''))}</span></a>`:''}
  <div class="who">${av(a.name,a.anon?'anon':'')}<span class="sm" style="flex:1;min-width:0"><b>${esc(a.name)}</b>${p.mine?' (you)':''}${line?` <span class="mute">· ${esc(line)}</span>`:''}</span>
   <button class="star" data-a="star" data-v="${p.id}" aria-pressed="${p.starred}" aria-label="${p.starred?'Remove your star':'Star: this helped me most'}, ${p.stars} stars"${open?'':' disabled'}>${ic('star',16)}${p.stars||''}</button></div>
  ${p.replies.length?`<details class="replies" data-key="rp-${p.id}"><summary>View ${p.replies.length} repl${p.replies.length===1?'y':'ies'}</summary>${p.replies.map(r=>`<div class="reply"><p class="sm">${esc(r.text)}</p><span class="xs mute"><b>${esc(r.author.name)}</b>${r.mine?' (you)':''}${r.author.line?' · '+esc(r.author.line):''} · ${ago(r.created)}</span></div>`).join('')}</details>`:''}
  ${open?(S.replyTo===p.id?`<form class="col" data-f="reply" data-v="${p.id}"><label class="f">Your reply<textarea id="f-reply" rows="3" maxlength="1000"></textarea></label>${anonToggle('f-ranon',S.replyAnon)}<div class="row"><button class="btn sm" type="submit"${S.busy?' disabled':''}>Send reply</button><button type="button" class="btn ghost sm" data-a="replyx">Cancel</button></div></form>`
   :`<button class="rbtn" data-a="reply" data-v="${p.id}">${ic('op',15)}Reply</button>`):''}</article>`}
const anonToggle=(id,on)=>`<label class="check"><input type="checkbox" id="${id}"${on?' checked':''}> Post anonymously</label>`;
function summaryHtml(id){const s=Store.summary(id),t=s.tally;
 const grp=(title,g)=>`<div class="col tight"><span class="eyebrow">${title}</span>${g.shown.map(x=>`<div class="grow"><span class="sm">${esc(x.name)}</span><span class="minibar"><i class="a" style="width:${pct(x.A,x.t)}%"></i><i class="b" style="width:${pct(x.B,x.t)}%"></i><i class="n" style="width:${pct(x.N,x.t)}%"></i></span><span class="xs mute">${pct(x.A,x.t)}% support</span></div>`).join('')}${g.hidden.length?`<p class="xs mute">${g.hidden.map(esc).join(', ')}: not enough votes to show</p>`:''}</div>`;
 return `<div class="col">${bar(t,true)}<p class="xs mute">${t.t} votes · ${s.posts} posts · ${s.people} people took part</p></div>
  <details class="more" data-key="brk-${id}"><summary>By college and year</summary><div class="col">${grp('College',t.colleges)}${grp('Year',t.years)}</div></details>
  ${s.top.length?`<div class="col tight"><span class="eyebrow">Most-starred posts</span>${s.top.map(p=>`<p class="sm quote"><span class="stars">${ic('star',12)}${p.stars}</span>${esc(p.text)}</p>`).join('')}</div>`:''}
  ${s.questions.length?`<div class="col tight"><span class="eyebrow">Top questions</span>${s.questions.map(p=>`<p class="sm quote">${esc(p.text)}</p>`).join('')}</div>`:''}`}
function vDecision(){const id=S.dec,it=item(id),m=mtg(id),s=Store.status(id),open=s==='open';const my=Store.myVote(id);
 const ps=Store.posts(id);const shown=ps.filter(p=>S.filter==='all'||(S.filter==='src'?p.kind==='ex'&&p.src:p.kind===S.filter));
 const sourcedFirst=[...shown.filter(p=>p.kind==='ex'&&p.src),...shown.filter(p=>!(p.kind==='ex'&&p.src)).sort((a,b)=>b.created.localeCompare(a.created))];
 const total=ps.length+ps.reduce((a,p)=>a+p.replies.length,0);
 const status=open?`<span class="chip ok">Open for input</span>${Store.overridden(id)?'':`<span class="xs mute">${ic('clock',14)} Closes at the meeting · ${until(m.start-Date.now())}</span>`}`
  :s==='closed'?`<span class="chip">${ic('lock',12)}Input closed</span>`:`<span class="chip navy">Decided</span><span class="xs mute">Input closed at ${fTime(m.start)}</span>`;
 const o=it.outcome,ag=Store.agreement(id);
 const agLine=ag==='with'?'The council voted with the student majority':ag==='against'?'The council voted against the student majority':ag==='split'?'Students were split':'No final vote yet';
 let body='';
 if(s==='outcome'){body=`<p class="result">${esc(Store.resultLine(id))}</p>
  <section class="card"><h2>What students said</h2>${bar(Store.tally(id),true)}<p class="agree ${ag==='with'?'ok':''}">${ag==='with'?ic('check',16):''}${agLine}</p></section>
  <section class="card"><h2>Sent to officials before the vote</h2><details class="more" data-key="sent-${id}"><summary>See the student input summary</summary><div class="col">${summaryHtml(id)}</div></details></section>
  ${o.note?`<section class="card navy note"><span class="eyebrow">Note from officials</span><p>“${esc(o.note.text)}”</p><span class="xs">${esc(o.note.by)}</span></section>`:''}`}
 else body=`<section class="card"><span class="eyebrow gold">In plain language</span><p>${esc(it.summary)}</p><p class="xs mute">${esc(m.body)} decides on ${fShort(m.start)}.</p></section>
  ${open?`<section class="card"><h2>Your vote</h2><div class="votes" role="group" aria-label="Your vote">${['A','B','N'].map(k=>`<button class="vbtn${my===k?' picked':''}" data-a="vote" data-v="${k}" aria-pressed="${my===k}">${my===k?ic('check',16):''}${OPT[k]}</button>`).join('')}</div>
   ${my?(S.saving[id]==='saving'?`<p class="saved wait" role="status"><span class="spin" aria-hidden="true"></span>Saving…</p>`:`<p class="saved" role="status">${ic('check',16)}<span>Your vote is saved. You can change it until ${fTime(m.start)}, ${fShort(m.start)}. Results show when input closes.</span></p>`):''}</section>`
   :`<p class="banner">${ic('lock',16)}Input closed at ${fTime(m.start)}. Sent to officials.</p><section class="card"><h2>Student input summary</h2>${summaryHtml(id)}</section>`}`;
 return hdr(`${backBtn()}<span class="hmeta">${esc(shortBody(m.body))} · ${fDay(m.start)} · ${fTime(m.start)}</span>`)+
 `<main class="body"><div class="row wrapr">${status}</div><h1 class="q">${esc(it.title)}</h1>${body}
  <section class="col" aria-label="Discussion"><h2>Discussion · ${total}</h2>
   <div class="filters" role="group" aria-label="Filter posts">${[['all','All'],['src','Sourced'],['q','Questions'],['op','Opinions']].map(([k,l])=>`<button class="fchip" data-a="filter" data-v="${k}" aria-pressed="${S.filter===k}">${l}</button>`).join('')}</div>
   ${sourcedFirst.map(p=>postHtml(p,open,id)).join('')||'<p class="mute sm">No posts here yet.</p>'}</section>
 </main>${open&&!S.replyTo?`<div class="composer"><button class="cbar" data-a="compose">Ask, explain or share an opinion…<span class="go">${ic('send',18)}</span></button></div>`:''}`}
function sheet(){const d=S.draft,k=d.kind;
 return `<div class="scrim" data-a="sheetx"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="New post"><form class="col" data-f="post">
  <div class="row"><h2 style="flex:1">New post</h2><button type="button" class="iconbtn" data-a="sheetx" aria-label="Close">${ic('x',20)}</button></div>
  <div class="seg" role="radiogroup" aria-label="Post type">${Object.entries(KIND).map(([key,[l]])=>`<button type="button" role="radio" data-a="kindp" data-v="${key}" aria-checked="${k===key}">${l}</button>`).join('')}</div>
  <label class="f">${k==='q'?'Your question':k==='op'?'Your opinion':'Your explanation'}<textarea id="f-text" rows="4" maxlength="1000">${esc(d.text)}</textarea></label>
  ${k==='ex'?`<label class="f">Source link (optional)<input id="f-src" inputmode="url" autocapitalize="none" autocorrect="off" placeholder="https://" value="${esc(d.src)}"></label>`:''}
  ${anonToggle('f-anon',d.anon)}
  ${d.err?`<p class="err" role="alert">${esc(d.err)}</p>`:''}
  <button class="btn" type="submit">Post</button></form></div>`}

/* ---------- Profile and Activity ---------- */
function vProfile(){const p=me();const line=p.kind==='guest'?'Guest':`${p.college} · ${p.year}`;const shownLine=p.kind==='guest'?'Guest':p.show?line:'';
 return hdr('<h1 class="h1s">Profile</h1>')+`<main class="body"><div class="card prof">${av(p.name,'lg')}<span class="col" style="gap:0"><b class="lgname">${esc(p.name)}</b><span class="mute">${esc(line)}</span></span></div>
  <section class="col tight"><span class="eyebrow">How others see your posts</span><div class="card who">${av(p.name)}<span class="sm"><b>${esc(p.name)}</b>${shownLine?` <span class="mute">· ${esc(shownLine)}</span>`:''}</span></div></section>
  <div class="card list"><button class="lrow" data-a="edit">${ic('user',18)}<span style="flex:1">Edit profile</span>${ic('chev',18)}</button><button class="lrow" data-a="howto">${ic('book',18)}<span style="flex:1">How Civic Lens works</span>${ic('chev',18)}</button>${window.CL_DEMO?`<button class="lrow" data-a="resetq">${ic('x',18)}<span style="flex:1">Start the demo over</span>${ic('chev',18)}</button>`:''}</div>
 </main>${tabs()}`}
function vActivity(){const a=Store.activity();
 return hdr(`${backBtn()}<h1 class="h1s">Activity</h1>`)+`<main class="body">${a.length?`<div class="card list">${a.map(x=>`<button class="lrow" data-a="open" data-v="${x.item}">${ic('bell',18)}<span class="col" style="flex:1;gap:0"><b>${esc(x.title)}</b><span class="xs mute">${esc(x.sub)} · ${ago(x.at)}</span></span>${ic('chev',18)}</button>`).join('')}</div>`:'<p class="mute">Nothing yet.</p>'}</main>`}

/* ---------- demo controls (beside the phone on desktop; from the banner on phones) ---------- */
function panel(){const el=document.getElementById('demopanel');if(!el||!window.CL_DEMO)return;el.hidden=false;document.getElementById('demoband').hidden=false;const id=S.screen==='decision'?S.dec:null;const s=id&&Store.status(id);
 el.innerHTML=`<div class="pbox"><div class="row"><b style="flex:1">Demo controls</b><button class="iconbtn sm pclose" data-a="panel" aria-label="Close demo controls">${ic('x',18)}</button></div>
  ${id?`<p class="xs">${esc(item(id).title)}</p><span class="xs">Jump to</span><div class="seg dark" role="group" aria-label="Jump to">${[['open','Open'],['closed','Closed'],['outcome','Outcome']].map(([k,l])=>`<button data-a="jump" data-v="${k}" aria-pressed="${s===k}"${k==='outcome'&&!item(id).outcome?' disabled':''}>${l}</button>`).join('')}</div>`
  :'<p class="xs">Open a decision to jump between Open, Closed and Outcome.</p>'}
  <button class="btn ghost light sm" data-a="resetq">Start the demo over</button></div>`;
 el.classList.toggle('open',S.panel)}

/* ---------- render: typing-safe (background updates wait while someone is typing) ---------- */
const typing=()=>{const ae=document.activeElement;return !!ae&&ph.contains(ae)&&(ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&/^(text|url|search|)$/.test(ae.type)))};
function screen(){if(!me()||S.screen==='edit')return vCreate(S.screen==='edit');if(!Store.welcomed()||S.screen==='welcome')return vWelcome();
 if(S.screen==='decision'&&item(S.dec))return vDecision();if(S.screen==='activity')return vActivity();
 return ({home:vHome,calendar:vCalendar,discuss:vDiscuss,profile:vProfile}[S.tab]||vHome)()}
let lastKey='';
function render(force){if(!force&&typing()){S.deferred=true;return}S.deferred=false;
 const ae=document.activeElement;const keep={};ph.querySelectorAll('input[id],textarea[id]').forEach(el=>{if(el.type!=='checkbox')keep[el.id]=el.value});
 const focusId=ae&&ph.contains(ae)?ae.id:null;const sel=focusId&&typeof ae.selectionStart==='number'?[ae.selectionStart,ae.selectionEnd]:null;
 const opened={};ph.querySelectorAll('details[data-key]').forEach(d=>opened[d.dataset.key]=d.open);
 const key=S.screen+':'+S.tab+':'+(S.screen==='decision'?S.dec:'');const y=app.scrollTop;
 app.innerHTML=screen();ov.innerHTML=(S.sheet&&S.screen==='decision'?sheet():'')+(S.toast?`<div class="toast" role="status">${esc(S.toast)}</div>`:'');
 ph.querySelectorAll('details[data-key]').forEach(d=>{if(opened[d.dataset.key])d.open=true});
 Object.entries(keep).forEach(([k,v])=>{const el=document.getElementById(k);if(el&&v&&el.type!=='checkbox')el.value=v});
 if(focusId){const el=document.getElementById(focusId);if(el){el.focus({preventScroll:true});if(sel&&typeof el.setSelectionRange==='function')try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}}
 app.scrollTop=key===lastKey?y:0;lastKey=key;panel();
 ui.set('screen',S.screen==='edit'?'tabs':S.screen);ui.set('tab',S.tab);ui.set('dec',S.dec)}

/* ---------- actions ---------- */
const go=(screen,extra={})=>{Object.assign(S,{screen,replyTo:null,sheet:false},extra)};
const A={
 tab:v=>{go('tabs',{tab:v})},
 back:()=>{if(S.screen==='edit'){S.form=null;S.formErr='';go('tabs',{tab:'profile'})}else go('tabs')},
 activity:()=>{go('activity');Store.markRead()},
 open:v=>{if(!item(v))return;go('decision',{dec:v,filter:'all'})},
 weighin:v=>{const m=Store.MEET.find(x=>x.id===v);go('tabs',{tab:'calendar',cal:ymd(m.start),calOpen:v})},
 kind:v=>{S.form.kind=v},
 started:()=>{const t=S.back==='profile'?'profile':'home';S.back='tabs';Store.setWelcomed();go('tabs',{tab:t})},
 howto:()=>{S.back='profile';go('welcome')},
 edit:()=>{S.form={...me()};S.formErr='';go('edit')},
 resetq:()=>{if(confirm('Start the demo over? This clears your profile, votes and posts on this device.'))Store.reset()},
 today:()=>{S.cal=null},
 week:v=>{const sel=S.cal||ymd(new Date());S.cal=addDays(sel,+v)},
 day:v=>{S.cal=v},
 meeting:v=>{S.calOpen=S.calOpen===v?null:v},
 filter:v=>{S.filter=v},
 more:v=>{S.more[v]=!S.more[v]},
 compose:()=>{S.sheet=true;S.draft={kind:'q',text:'',src:'',anon:false,err:''};setTimeout(()=>document.getElementById('f-text')?.focus(),0)},
 sheetx:()=>{S.sheet=false},
 kindp:v=>{S.draft.kind=v;S.draft.text=document.getElementById('f-text')?.value||S.draft.text},
 reply:v=>{S.replyTo=v;S.replyAnon=false;setTimeout(()=>document.getElementById('f-reply')?.focus(),0)},
 replyx:()=>{S.replyTo=null},
 vote:v=>{const id=S.dec;S.saving[id]='saving';Store.vote(id,v).then(()=>{S.saving[id]='saved';if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}say('Vote saved')}).catch(e=>{S.saving[id]='';say(e.message)})},
 star:v=>{const id=S.dec;const nv=Store.myStar(id)===v?null:v;Store.star(id,nv).then(()=>say(nv?'Star saved':'Star removed')).catch(e=>say(e.message))},
 jump:v=>{if(!window.CL_DEMO)return;Store.jump(S.dec,v);S.replyTo=null;S.sheet=false;if(innerWidth<=860)S.panel=false},
 panel:()=>{S.panel=!S.panel}};
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.disabled)return;e.preventDefault();const f=A[el.dataset.a];if(f){f(el.dataset.v);render(true)}});
document.addEventListener('focusout',()=>setTimeout(()=>{if(S.deferred&&!typing())render()},0));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(S.sheet||S.panel)){S.sheet=false;S.panel=false;render(true)}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='f-name'&&S.form)S.form.name=t.value;if(t.id==='f-text')S.draft.text=t.value;if(t.id==='f-src')S.draft.src=t.value});
document.addEventListener('change',e=>{const t=e.target;if(S.form){if(t.id==='f-college')S.form.college=t.value;if(t.id==='f-year')S.form.year=t.value;if(t.id==='f-show')S.form.show=t.checked}
 if(t.id==='f-anon')S.draft.anon=t.checked;if(t.id==='f-ranon')S.replyAnon=t.checked});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.dataset.f;const val=id=>(document.getElementById(id)?.value||'').trim();
 if(f==='profile'){const x=S.form;x.name=val('f-name');
  S.formErr=!x.name?'Add a display name.':x.kind==='student'&&(!x.college||!x.year)?'Choose your college and year.':'';
  if(S.formErr){render(true);return}
  const p={name:x.name,kind:x.kind,college:x.kind==='student'?x.college:'',year:x.kind==='student'?x.year:'',show:x.kind==='student'?!!x.show:false};
  const editing=S.screen==='edit';Store.saveProfile(p);S.form=null;document.activeElement?.blur?.();
  if(editing){go('tabs',{tab:'profile'});say('Profile saved')}else{go('welcome');render(true)}return}
 if(f==='post'){const d=S.draft;d.text=val('f-text');d.src=val('f-src');
  if(d.kind==='ex'&&d.src&&!/^https?:\/\//i.test(d.src))d.src='https://'+d.src;
  try{Store.addPost({item:S.dec,kind:d.kind,text:d.text,src:d.src,anon:d.anon});S.sheet=false;document.activeElement?.blur?.();say(d.anon?'Posted anonymously':'Posted')}
  catch(er){d.err=er.message;render(true)}return}
 if(f==='reply'){const text=val('f-reply');if(!text)return;
  try{Store.addPost({item:S.dec,text,parent:e.target.dataset.v,anon:S.replyAnon});S.replyTo=null;document.activeElement?.blur?.();say(S.replyAnon?'Reply posted anonymously':'Reply posted')}
  catch(er){say(er.message)}}});
/* swipe the week strip */
let sx=null;app.addEventListener('touchstart',e=>{if(e.target.closest('.wk'))sx=e.touches[0].clientX},{passive:true});
app.addEventListener('touchend',e=>{if(sx===null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)>50){A.week(dx<0?7:-7);render(true)}},{passive:true});

/* ---------- boot ---------- */
(function fit(){const vv=window.visualViewport;const f=()=>{ph.style.height=innerWidth<=860?(vv?vv.height:innerHeight)+'px':''};f();addEventListener('resize',f);if(vv)vv.addEventListener('resize',f)})();
Store.on(()=>render());
setInterval(()=>{if(!document.hidden)render()},30000);   // countdowns, and decisions closing at meeting time
if(S.screen==='decision'&&!item(S.dec))S.screen='tabs';
render(true);
