/* Civic Lens demo data store. Everything lives in this browser (localStorage); nothing is sent anywhere.
   Meetings and discussions come from meetings-data.js and past-discussions.js.
   A decision's status comes from its meeting time (America/Los_Angeles):
     before the meeting = open · after = outcome (if the sample data has one) or closed.
   Demo controls can override one decision's status ("Jump to"). */
const COLLEGES=['Revelle','Muir','Marshall','Warren','Roosevelt','Sixth','Seventh','Eighth'];
const YEARS=['1st year','2nd year','3rd year','4th year+','Transfer','Graduate'];
const MIN_GROUP=5;   // breakdown groups with fewer votes than this are hidden

const Store=(()=>{
 const KEY=window.CL_DEMO?'cl-ucsd-demo-v1':'cl-ucsd-v1';   // demo-link data is kept apart from the main link
 const blank=()=>({v:1,profile:null,welcomed:false,myPosts:[],botPosts:[],votes:{},stars:{},overrides:{},activity:[],seen:{},readAt:0});
 let st;try{st=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!st||st.v!==1)st=blank();
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
 const subs=[];const emit=()=>{checkStatus();save();subs.forEach(f=>f())};

 /* ---------- static sample data ---------- */
 const MEET=MEETINGS.map(m=>({id:m.id,body:m.body,college:m.college,start:laDate(m.date,m.time),
   location:!m.location||m.location==='[Location]'?'':m.location,livestream:m.livestream||'',items:m.items.map(i=>i.id)})).sort((a,b)=>a.start-b.start);
 const ITEMS={};MEETINGS.forEach(m=>m.items.forEach(i=>{ITEMS[i.id]={...i,meetingId:m.id}}));
 const meetingOf=id=>MEET.find(m=>m.id===ITEMS[id]?.meetingId);
 const T0=Date.now();
 const seedPosts={};   // item id -> posts (times relative to page load, so the demo never shows stale "x ago")
 Object.values(ITEMS).forEach(it=>{
  const raw=[...it.posts,...((typeof PAST_EXTRA!=='undefined'&&PAST_EXTRA[it.id])||[])];
  seedPosts[it.id]=raw.map(p=>({id:p.id,item:it.id,by:p.by,kind:p.type,text:p.text,src:p.src||'',seedStars:p.stars||0,
   created:new Date(T0-p.hoursAgo*3.6e6).toISOString(),replies:(p.replies||[]).map(r=>({id:r.id,by:r.by,text:r.text,created:new Date(T0-r.hoursAgo*3.6e6).toISOString()}))}))});

 /* ---------- sample voters (made up, so the summary has something to show) ---------- */
 function rng(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);
  return ()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
 const voterCache={};
 function voters(id){if(voterCache[id])return voterCache[id];const it=ITEMS[id],m=meetingOf(id),r=rng(id);
  let n,sp;
  if(it.outcome){n=it.outcome.students.votes;sp=it.outcome.students}
  else{const stars=seedPosts[id].reduce((a,p)=>a+p.seedStars,0);n=Math.round(30+stars*0.8+r()*20);const a=55+Math.round(r()*30),nn=6+Math.round(r()*9);sp={A:a,N:nn,B:100-a-nn}}
  let cA=Math.round(n*sp.A/100),cB=Math.round(n*sp.B/100);const cN=Math.max(0,n-cA-cB);
  const choices=[...Array(cA).fill('A'),...Array(cB).fill('B'),...Array(cN).fill('N')].slice(0,n);
  for(let i=choices.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
  const yw=[.26,.24,.2,.16,.1,.04];
  const pickYear=()=>{let x=r(),i=0;while(i<yw.length-1&&(x-=yw[i])>0)i++;return YEARS[i]};
  return voterCache[id]=choices.map(c=>{const guest=r()<.05;
   return {choice:c,guest,college:guest?'':(r()<.55?m.college:COLLEGES[Math.floor(r()*8)]),year:guest?'':pickYear()}})}

 /* ---------- status ---------- */
 function natural(id){const m=meetingOf(id);return Date.now()<m.start?'open':ITEMS[id].outcome?'outcome':'closed'}
 const status=id=>st.overrides[id]||natural(id);
 function checkStatus(){Object.keys(st.votes).forEach(id=>{const s=status(id),prev=st.seen[id];if(s===prev)return;
   if(prev==='open'&&s!=='open')push(`Input closed: ${ITEMS[id].title}`,'Your vote was sent to officials.',id);
   if(s==='outcome'&&prev!=='outcome')push(`Outcome posted: ${ITEMS[id].title}`,resultLine(id),id);
   st.seen[id]=s})}
 function push(title,sub,item){st.activity.unshift({id:'a'+Date.now()+Math.random().toString(36).slice(2,6),title,sub,item,at:new Date().toISOString()});st.activity=st.activity.slice(0,40)}
 function resultLine(id){const o=ITEMS[id].outcome;if(!o)return '';return /^\d/.test(o.councilVote)?`${o.result}, ${o.councilVote}`:`${o.result} · ${o.councilVote}`}
 /* did the council side with the student majority? */
 function agreement(id){const o=ITEMS[id].outcome;if(!o)return null;const t=tally(id);
  if(/tabled|moved|continued/i.test(o.result+' '+o.councilVote))return 'pending';
  if(Math.abs(t.A-t.B)<=t.t*0.05)return 'split';
  const passed=/approved|recommended/i.test(o.result);return (t.A>t.B)===passed?'with':'against'}

 /* ---------- people ---------- */
 function author(by,anon){
  if(anon||by==='anon')return {name:'Anonymous',line:'',anon:true,me:by==='me'};
  if(by==='me'){const p=st.profile||{};return {name:p.name||'You',line:p.kind==='guest'?'Guest':p.show?`${p.college} · ${p.year}`:'',me:true}}
  const x=PEOPLE[by];if(!x)return {name:'Someone',line:''};
  return {name:x.name,line:x.kind==='student'?`${x.college} · ${x.year}`:'Guest'}}

 /* ---------- reads ---------- */
 function posts(id){
  const myStar=st.stars[id];
  const all=[...seedPosts[id],...st.myPosts.filter(p=>p.item===id&&!p.parent).map(p=>({...p,by:'me',seedStars:0,replies:[]}))];
  return all.map(p=>{const rs=[...p.replies,...st.myPosts.filter(x=>x.parent===p.id).map(x=>({...x,by:'me'})),...st.botPosts.filter(x=>x.parent===p.id)]
     .sort((a,b)=>a.created.localeCompare(b.created));
   return {id:p.id,kind:p.kind,text:p.text,src:p.src||'',created:p.created,author:author(p.by,p.anon),mine:p.by==='me',
    stars:p.seedStars+(myStar===p.id?1:0),starred:myStar===p.id,
    replies:rs.map(r=>({id:r.id,text:r.text,created:r.created,author:author(r.by,r.anon),mine:r.by==='me'}))}})}
 function counts(id){const ps=posts(id);return {posts:ps.length,replies:ps.reduce((a,p)=>a+p.replies.length,0),
   last:ps.reduce((a,p)=>[p.created,...p.replies.map(r=>r.created)].reduce((x,y)=>y>x?y:x,a),'')}}
 function tally(id){const vs=voters(id).slice();const my=st.votes[id];const p=st.profile;
  if(my)vs.push({choice:my,guest:p?.kind==='guest',college:p?.kind==='student'?p.college:'',year:p?.kind==='student'?p.year:''});
  const c=l=>{const o={A:0,B:0,N:0,t:l.length};l.forEach(v=>o[v.choice]++);return o};
  const group=(key,names)=>{const shown=[],hidden=[];names.forEach(n=>{const g={name:n,...c(vs.filter(v=>v[key]===n))};
    if(g.t>=MIN_GROUP)shown.push(g);else if(g.t>0)hidden.push(n)});return {shown,hidden}};
  return {...c(vs),colleges:group('college',COLLEGES),years:group('year',YEARS)}}
 function summary(id){const ps=posts(id);const t=tally(id);const n=counts(id);
  return {tally:t,top:[...ps].sort((a,b)=>b.stars-a.stars).slice(0,3).filter(p=>p.stars>0),
   questions:ps.filter(p=>p.kind==='q').sort((a,b)=>b.replies.length-a.replies.length||b.stars-a.stars).slice(0,2),
   posts:n.posts+n.replies,people:Math.max(t.t,new Set(ps.flatMap(p=>[p.author.name,...p.replies.map(r=>r.author.name)])).size)}}

 /* ---------- writes ---------- */
 const later=(v,ms=350)=>new Promise(r=>setTimeout(()=>r(v),ms));
 const guard=id=>{if(status(id)!=='open')throw new Error('Input for this decision is closed.')};
 function addPost(o){guard(o.item);const text=(o.text||'').trim();
  if(!text)throw new Error('Write something first.');if(text.length>1000)throw new Error('Please keep it under 1,000 characters.');
  if(o.src&&!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(o.src))throw new Error('Source links must start with https://');
  const p={id:'m'+Date.now().toString(36),item:o.item,kind:o.parent?'op':o.kind,text,src:o.kind==='ex'&&!o.parent?o.src||'':'',anon:!!o.anon,parent:o.parent||null,created:new Date().toISOString()};
  st.myPosts.push(p);emit();
  if(!o.parent&&(p.kind==='q'||p.kind==='op')){   // someone from that college replies, so Activity has something to show
   const m=meetingOf(o.item);const by=Object.keys(PEOPLE).find(k=>PEOPLE[k].college===m.college)||'devon';
   setTimeout(()=>{st.botPosts.push({id:'b'+Date.now().toString(36),item:o.item,by,parent:p.id,created:new Date().toISOString(),
     text:p.kind==='q'?'Good question. I’d ask that at the meeting too. The summary at the top covers part of it.':'Fair point. I hadn’t thought about it that way.'});
    push(`${PEOPLE[by].name} replied to your post`,ITEMS[o.item].title,o.item);emit()},5000)}
  return p}
 function vote(id,c){try{guard(id)}catch(e){return Promise.reject(e)}st.votes[id]=c;st.seen[id]=status(id);emit();return later(true)}
 function star(id,postId){try{guard(id)}catch(e){return Promise.reject(e)}if(postId)st.stars[id]=postId;else delete st.stars[id];emit();return later(true,250)}
 function jump(id,s){if(s==='outcome'&&!ITEMS[id].outcome)return;if(s===natural(id))delete st.overrides[id];else st.overrides[id]=s;emit()}

 setInterval(()=>{const before=JSON.stringify(st.seen);checkStatus();if(JSON.stringify(st.seen)!==before){save();subs.forEach(f=>f())}},30000);
 checkStatus();save();

 return {MEET,ITEMS,meetingOf,status,natural,agreement,resultLine,posts,counts,tally,summary,addPost,vote,star,jump,
  profile:()=>st.profile,saveProfile(p){st.profile=p;emit()},welcomed:()=>st.welcomed,setWelcomed(){st.welcomed=true;emit()},
  myVote:id=>st.votes[id]||null,myStar:id=>st.stars[id]||null,overridden:id=>!!st.overrides[id],
  activity:()=>st.activity,unread:()=>st.activity.filter(a=>a.at>new Date(st.readAt).toISOString()).length,markRead(){st.readAt=Date.now();save()},
  on:f=>subs.push(f),
  reset(){const ui=window.CL_DEMO?'cl-uidemo:':'cl-ui:';Object.keys(localStorage).filter(k=>k===KEY||k.startsWith(ui)).forEach(k=>localStorage.removeItem(k));location.reload()}};
})();
