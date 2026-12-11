/* Civic Lens demo mode: a pretend database that lives in this browser tab.
   Same interface as db.js, so the real app (tester.js) runs unchanged on sample data.
   Turned on by index.html when the link has ?demo=1 or no ?s=CODE. Nothing is sent anywhere. */
function DEMO_DB(){
 const KEY='cl-demo-state-v2',NS='cl:DEMO:';
 const ls={get:k=>{try{return JSON.parse(localStorage.getItem(NS+k))}catch(e){return null}},
           set:(k,v)=>{try{localStorage.setItem(NS+k,JSON.stringify(v))}catch(e){}},
           del:k=>{try{localStorage.removeItem(NS+k)}catch(e){}}};
 const clone=o=>JSON.parse(JSON.stringify(o));
 const uuid=()=>'d-'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);
 const ago=m=>new Date(Date.now()-m*60000).toISOString();
 const ME='me';

 /* ---------- sample people: 3 reps, 14 students, and "you" (Alex, group 1) ---------- */
 const P=(id,name,college,year,path,persona,g,rep=false)=>({id,name,college,year,major:'',kind:'student',team_label:null,path,persona,group_n:g,is_rep:rep,is_bot:false});
 function people(){return [
  P(ME,'Alex','Warren','2nd year','new','firstyear',1),
  P('priya','Priya','Revelle','2nd year','rep','senator',1,true),
  P('jordan','Jordan','Warren','3rd year','rep','council',2,true),
  P('marcus','Marcus','Muir','4th year+','rep','council',3,true),
  P('devon','Devon','Revelle','4th year+','know','asfinance',1),P('lena','Lena','Sixth','Transfer','new','transfer',1),
  P('ana','Ana','Muir','3rd year','know','senior',1),P('ben','Ben','Marshall','1st year','new','intl',1),
  P('kai','Kai','Eighth','2nd year','know','nightshift',2),P('riley','Riley','Roosevelt','1st year','new','firstyear',2),
  P('noor','Noor','Seventh','Transfer','new','transfer',2),P('cleo','Cleo','Warren','3rd year','know','asfinance',2),
  P('ivy','Ivy','Muir','2nd year','know','asfinance',3),P('omar','Omar','Revelle','1st year','new','intl',3),
  P('sam','Sam','Warren','1st year','new','firstyear',3),P('fay','Fay','Sixth','4th year+','know','senior',3)]}
 const NAME_ID={Jordan:'jordan',Priya:'priya',Devon:'devon',Kai:'kai',Ivy:'ivy',Lena:'lena',Riley:'riley',Omar:'omar',Noor:'noor',Sam:'sam'};

 /* how the sample students will vote and what they star (so results look like a real room) */
 const LEAN={d1:{priya:'B',devon:'B',lena:'A',ana:'B',ben:'N',kai:'A',riley:'A',noor:'B',cleo:'A',ivy:'B',omar:'A',sam:'B',fay:'A'},
             d2:{priya:'A',devon:'A',lena:'B',ana:'A',ben:'A',kai:'B',riley:'B',noor:'B',cleo:'A',ivy:'A',omar:'B',sam:'B',fay:'B'}};
 const NOTES={d1:'Students’ top question was when the lineup is announced. The council will ask AS to publish it before tickets go on sale.',
              d2:'Commuters asked what they get if they leave early. The Senate will look at late shuttles before the fee starts.'};

 function fresh(){
  const posts=[];
  const add=(o,parent)=>{const id=uuid();posts.push({id,session:'DEMO',decision_id:o.decision,author_id:NAME_ID[o.who.name]||'devon',kind:o.kind,body:o.body,
    source_url:o.src||null,parent_id:parent||null,created_at:ago(o.mins_ago||20),report_back:false,anon:false});return id};
  SEED_ITEMS.forEach(it=>{const id=add(it);(it.replies||[]).forEach(r=>add({decision:it.decision,kind:'op',body:r.body,mins_ago:r.mins_ago,who:r.who},id))});
  add({decision:'d1',kind:'ex',body:'Outdoor headline sets at festivals like this usually run 75 to 90 minutes.',mins_ago:16,who:{name:'Kai'}});
  add({decision:'d1',kind:'q',body:'Is there a way to see which artist more students actually listen to?',mins_ago:6,who:{name:'Omar'}});
  posts.push({id:uuid(),session:'DEMO',decision_id:'d1',author_id:null,kind:'op',body:'Honestly I’d go to either. I just want the show to end early enough to catch the last bus.',
   source_url:null,parent_id:null,created_at:ago(4),report_back:false,anon:true,_author:'lena'});
  return {v:2,saved:Date.now(),participants:people(),posts,stages:{d1:'open',d2:'draft'},notes:{d1:'',d2:''},
   summaries:Object.fromEntries(DECISIONS.map(d=>[d.id,{session:'DEMO',decision_id:d.id,lines:d.summary.slice(),published:false,checked:false}])),
   votes:{d1:{},d2:{}},stars:{d1:{},d2:{}},repVotes:{d1:{},d2:{}},reports:[],ticks:{d1:0,d2:0}};
 }
 let st=null;try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!st||st.v!==2)st=fresh();
 else{const shift=Date.now()-st.saved;st.posts.forEach(p=>p.created_at=new Date(new Date(p.created_at).getTime()+shift).toISOString())}  // keep "x min ago" fresh
 const save=()=>{st.saved=Date.now();try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
 save();

 /* ---------- events: tell the app something changed ---------- */
 const subs=[];const emit=(...t)=>{save();t.forEach(x=>subs.forEach(f=>f(x)));renderPanel()};
 const me=()=>st.participants.find(p=>p.id===ME);
 const byId=id=>st.participants.find(p=>p.id===id);
 const students=()=>st.participants.filter(p=>p.kind==='student'&&!p.is_rep&&p.path);
 const authorOf=p=>p.anon?p._author||ME:p.author_id;
 const feed=p=>{const {_author,...x}=p;return x};   // what a phone sees: anonymous posts have no author

 /* ---------- simulated room ---------- */
 let trickle=null;
 function startVotes(d){clearInterval(trickle);
  const todo=students().filter(p=>p.id!==ME&&!st.votes[d][p.id]);
  const starPick=()=>{const ex=st.posts.filter(p=>p.decision_id===d&&!p.parent_id&&p.kind==='ex');const any=st.posts.filter(p=>p.decision_id===d&&!p.parent_id);
   return (Math.random()<.7&&ex.length?ex[0]:any[Math.floor(Math.random()*any.length)])?.id};
  trickle=setInterval(()=>{const p=todo.shift();if(!p||st.stages[d]!=='vote'){clearInterval(trickle);return}
   st.votes[d][p.id]=LEAN[d][p.id]||'N';const s=starPick();if(s)st.stars[d][p.id]=s;st.ticks[d]++;emit('vote_ticks')},700)}
 function finishVotes(d){clearInterval(trickle);students().forEach(p=>{if(p.id!==ME&&!st.votes[d][p.id])st.votes[d][p.id]=LEAN[d][p.id]||'N'})}
 function groupCount(d,n){const c={A:0,B:0,N:0};students().filter(p=>p.group_n===n).forEach(p=>{const v=st.votes[d][p.id];if(v)c[v]++});return c}
 function repsVote(d){st.participants.filter(p=>p.is_rep&&p.id!==ME).forEach(r=>{const c=groupCount(d,r.group_n);let v=c.A>c.B?'A':c.B>c.A?'B':'B';
   if(r.id==='marcus'&&d==='d2')v=v==='A'?'B':'A';   // one rep goes against their group, so the result shows it
   st.repVotes[d][r.id]=v})}
 function setStage(d,s){st.stages[d]=s;
  if(s==='closed'||s==='vote'||s==='result')st.summaries[d].published=true;
  if(s==='vote')startVotes(d);
  if(s==='result'){finishVotes(d);repsVote(d);st.notes[d]=NOTES[d]}
  emit('decision_stages','summaries','vote_ticks','participants')}
 function newPost(d){const pool=[['riley','q','Does the fee pay for anything besides Sun God?'],['kai','op','From working shows: whoever it is, add more water stations.'],
   ['noor','q','Will there be shuttles after the headliner ends?'],['ivy','ex','The student activity fee is set by the AS Senate each spring.','https://example.org/as-fees']];
  const [a,k,b,src]=pool[Math.floor(Math.random()*pool.length)];
  st.posts.push({id:uuid(),session:'DEMO',decision_id:d,author_id:a,kind:k,body:b,source_url:src||null,parent_id:null,created_at:new Date().toISOString(),report_back:false,anon:false});
  emit('posts')}
 function replyTo(postId){const p=st.posts.find(x=>x.id===postId);if(!p)return;
  setTimeout(()=>{const r=p.kind==='q'?'Good question. The explanation pinned at the top has the numbers, and Priya’s official update has the dates.':'I see that. I’m still on the fence myself.';
   st.posts.push({id:uuid(),session:'DEMO',decision_id:p.decision_id,author_id:p.kind==='q'?'devon':'sam',kind:'op',body:r,source_url:null,parent_id:p.id,created_at:new Date().toISOString(),report_back:false,anon:false});emit('posts')},5000)}
 function setRole(r){const m=me(),pr=byId('priya');
  if(r==='rep'){Object.assign(m,{path:'rep',persona:'senator',is_rep:true});Object.assign(pr,{path:'know',persona:'senior',is_rep:false})}
  else{Object.assign(m,{path:r,persona:r==='know'?'asfinance':'firstyear',is_rep:false});Object.assign(pr,{path:'rep',persona:'senator',is_rep:true})}
  if(st.stages.d1==='vote')startVotes('d1');if(st.stages.d2==='vote')startVotes('d2');
  emit('participants','posts','decision_stages')}
 if(st.stages.d1==='vote')startVotes('d1');if(st.stages.d2==='vote')startVotes('d2');

 /* ---------- the same API as db.js ---------- */
 const ok=v=>Promise.resolve(clone(v));
 const fail=m=>Promise.reject(new Error(m));
 const dec=d=>{if(!st.stages[d])throw new Error('Unknown decision');return st.stages[d]};
 const top=(d,n)=>{const cnt={};Object.values(st.stars[d]).forEach(id=>cnt[id]=(cnt[id]||0)+1);
  return st.posts.filter(p=>p.decision_id===d&&!p.parent_id&&cnt[p.id]).map(p=>({id:p.id,body:p.body,kind:p.kind,created_at:p.created_at,author_id:p.anon?null:p.author_id,anon:p.anon,stars:cnt[p.id]}))
   .sort((a,b)=>b.stars-a.stars||a.created_at.localeCompare(b.created_at)).slice(0,n)};
 const api={session:'DEMO',demo:true,ls,configured:true,sb:null,uuid,pid:()=>ME,tok:()=>'demo',
  rpc:()=>fail('Not available in demo mode'),
  fetch:{sessions:()=>ok([{code:'DEMO',status:'live',rep_count:3,group_size:4}]),participants:()=>ok(st.participants),
   decision_stages:()=>ok(Object.keys(st.stages).map(d=>({session:'DEMO',decision_id:d,stage:st.stages[d],outcome_note:st.notes[d]}))),
   posts:()=>ok([...st.posts].sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(feed)),
   summaries:()=>ok(Object.values(st.summaries).filter(s=>s.published)),
   vote_ticks:()=>ok(Object.keys(st.ticks).map(d=>({session:'DEMO',decision_id:d,n:st.ticks[d]})))},
  join:()=>ok(me()),getMe:()=>ok(me()),heartbeat:()=>ok(null),
  mine:()=>ok({votes:Object.fromEntries(Object.keys(st.votes).filter(d=>st.votes[d][ME]).map(d=>[d,st.votes[d][ME]])),
   stars:Object.fromEntries(Object.keys(st.stars).filter(d=>st.stars[d][ME]).map(d=>[d,st.stars[d][ME]])),
   rep_votes:Object.fromEntries(Object.keys(st.repVotes).filter(d=>st.repVotes[d][ME]).map(d=>[d,st.repVotes[d][ME]])),
   reports:st.reports.map(r=>r.decision_id),posts:st.posts.filter(p=>authorOf(p)===ME).map(p=>p.id)}),
  agg:d=>{const s=dec(d);if(s!=='vote'&&s!=='result')return fail('Not available yet');
   const room={A:0,B:0,N:0};Object.values(st.votes[d]).forEach(v=>room[v]++);const g=me().group_n;
   return ok({room,group:groupCount(d,g),room_size:students().length,group_size:students().filter(p=>p.group_n===g).length,top:me().is_rep?top(d,2):[]})},
  results:d=>{if(dec(d)!=='result')return fail('Result is not out yet');
   return ok({groups:st.participants.filter(p=>p.is_rep).sort((a,b)=>a.group_n-b.group_n).map(r=>({n:r.group_n,rep_id:r.id,rep_name:r.name,
     size:students().filter(p=>p.group_n===r.group_n).length,...groupCount(d,r.group_n),rep_vote:st.repVotes[d][r.id]||null})),top:top(d,3)})},
  post:o=>{try{const s=dec(o.decision);const m=me();
    if(o.reportBack){if(!(m.is_rep&&s==='result'))return fail('Not allowed')}else if(s!=='open')return fail('Posting is closed for this decision');
    if(o.kind==='off'&&!m.is_rep)return fail('Only reps can post official updates');
    const anon=!!o.anon&&o.kind!=='off'&&!o.reportBack;const id=uuid();
    st.posts.push({id,session:'DEMO',decision_id:o.decision,author_id:anon?null:ME,_author:anon?ME:undefined,kind:o.kind,body:o.body,source_url:o.kind==='ex'?(o.src||null):null,
     parent_id:o.parent||null,created_at:new Date().toISOString(),report_back:!!o.reportBack,anon});
    emit('posts');if(!o.parent&&(o.kind==='q'||o.kind==='op'))replyTo(id);return ok(id)}catch(e){return fail(e.message)}},
  vote:(d,c)=>{const m=me();if(m.is_rep)return fail('Not allowed');if(dec(d)!=='vote')return fail('Voting is not open');
   st.votes[d][ME]=c;st.ticks[d]++;emit('vote_ticks');return new Promise(r=>setTimeout(()=>r(null),350))},
  star:(d,p)=>{if(dec(d)!=='vote')return fail('Voting is not open');if(p)st.stars[d][ME]=p;else delete st.stars[d][ME];save();return new Promise(r=>setTimeout(()=>r(null),300))},
  repVote:(d,c)=>{if(!me().is_rep)return fail('Only reps can do this');if(dec(d)!=='vote')return fail('Voting is not open');
   st.repVotes[d][ME]=c;save();return new Promise(r=>setTimeout(()=>r(null),350))},
  report:(d,b)=>{if(dec(d)!=='closed')return fail('Reports are only open while the decision is closed');
   if(st.reports.some(r=>r.decision_id===d))return fail('You already sent a report');
   st.reports.push({decision_id:d,body:b});save();
   setTimeout(()=>{const D=DECISIONS.find(x=>x.id===d);st.summaries[d].lines[D.errorIdx]=D.errorFix;st.summaries[d].checked=true;emit('summaries')},4000);  // the "facilitator" fixes it
   return ok(null)},
  forget(){},
  subscribe(onEvent,onStatus){subs.push(onEvent);setTimeout(()=>onStatus&&onStatus('SUBSCRIBED'),0);return {}}};

 /* ---------- demo controls (beside the phone; a button opens them on small screens) ---------- */
 const ROLES=[['new','New student'],['know','Knowledgeable'],['rep','Student rep']];
 const STG=[['draft','Draft'],['open','Open'],['closed','Closed'],['vote','Vote'],['result','Result']];
 function renderPanel(){const el=document.getElementById('demopanel');if(!el)return;const r=me().is_rep?'rep':me().path;
  el.innerHTML=`<button class="pbtn sun closep" data-demo="fab">Close demo controls</button><div class="pbox"><span class="lab">DEMO MODE</span><h2>Try Civic Lens</h2>
    <p class="sm">This is the real app running on sample data in your browser. Nothing you post leaves this device. In a live session, a facilitator moves each decision through its stages from the team console.</p></div>
   <div class="pbox"><span class="lab">VIEW THE APP AS</span><div class="seg" role="group" aria-label="View as">${ROLES.map(([k,l])=>`<button data-demo="role" data-v="${k}" aria-pressed="${r===k}">${l}</button>`).join('')}</div></div>
   ${DECISIONS.map((d,i)=>`<div class="pbox"><span class="lab">DECISION ${i+1}: ${esc(d.q.toUpperCase())}</span><div class="seg" role="group" aria-label="Stage for decision ${i+1}">${STG.map(([k,l])=>`<button data-demo="stage" data-d="${d.id}" data-v="${k}" aria-pressed="${st.stages[d.id]===k}">${l}</button>`).join('')}</div></div>`).join('')}
   <div class="pbox"><span class="lab">TRY</span><div class="prow"><button class="pbtn" data-demo="post">Someone posts something new</button></div>
    <p class="xs">Tip: set a decision to <b>Vote</b> and watch the room vote live, then to <b>Result</b>.</p>
    <div class="prow"><button class="pbtn" data-demo="reset">Start the demo over</button></div></div>`}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-demo]');if(!b)return;e.preventDefault();const k=b.dataset.demo;
  if(k==='role')setRole(b.dataset.v);
  if(k==='stage')setStage(b.dataset.d,b.dataset.v);
  if(k==='post'){const d=st.stages.d1==='open'||st.stages.d2!=='open'?'d1':'d2';if(st.stages[d]!=='open')setStage(d,'open');newPost(d)}
  if(k==='reset'){clearInterval(trickle);Object.keys(localStorage).filter(x=>x===KEY||x.startsWith(NS)).forEach(x=>localStorage.removeItem(x));location.reload()}
  if(k==='fab'){document.getElementById('demopanel').classList.toggle('open');renderPanel()}
  else if(k!=='reset'&&innerWidth<=860)document.getElementById('demopanel').classList.remove('open')});
 addEventListener('DOMContentLoaded',()=>{const p=document.getElementById('demopanel'),b=document.getElementById('demoband');
  [p,b].forEach(x=>x&&(x.hidden=false));renderPanel()});
 return api;
}
