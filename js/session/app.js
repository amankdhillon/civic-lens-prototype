// Civic Lens, Round 2 session page. One scenario, one discussion per agenda item, live updates.
// Classic script. Loads after supabase-js, js/shell/db.js (db, dbEnsureUser, dbPostThread, dbPostReply) and scenario.js.
// Pages have their own address (#/item/<id>), so reload and the back button keep your place.

const S = SCENARIO;
const ITEMS = Object.fromEntries(S.items.map(i => [i.id, i]));
const POLL_MS = 4000;
const app = document.getElementById('app');
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const st = {
  ready: false, fatal: '', me: null, prefill: '', joinErr: '',
  data: { threads: [], posts: [], summaries: {}, phase: 'discuss', outcome: '', outcomeNote: '', reports: [] },
  sig: '', seen: null, fresh: new Set(), liveErr: '',
  menu: false, composer: new Set(), replying: new Set(), allReplies: new Set(), reporting: new Set(),
  formErr: {}, sent: new Set(), toast: '',
};

/* ---------- Helpers ---------- */
function friendly(e) {
  const msg = e?.message || String(e || 'Something went wrong.');
  if (/session_|item_summaries|summary_reports|does not exist|schema cache/i.test(msg))
    return 'The session tables are missing. Run supabase/migration-9-session.sql in the Supabase SQL Editor.';
  if (/row-level security|isn't allowed/i.test(msg)) return "Your role can't do that here.";
  if (/Failed to fetch|reach Supabase/i.test(msg)) return 'Cannot reach the server. Check your connection.';
  return msg;
}
const fmtDay = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const when = it => `${fmtDay(it.date)}, ${it.time}`;
function ago(ts) {
  const t = new Date(ts), s = (Date.now() - t) / 1000;
  if (s < 45) return s < -86400 ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400 && t.getDate() === new Date().getDate()) return t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return t.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
const role = () => S.roles[st.me?.role] || null;
const livesIn = it => !!st.me && it.places.some(p => st.me.places.includes(p));
const canPost = it => livesIn(it) && st.data.phase !== 'decided';
const myHome = () => (st.me?.places || []).map(p => S.places[p]).filter(Boolean)[0] || '';
const phaseIdx = () => Math.max(0, S.phases.findIndex(p => p[0] === st.data.phase));
const decided = () => st.data.phase === 'decided';
function splitSource(body) {
  let src = '';
  const rest = String(body || '').split('\n').filter(l => {
    const m = /^Source:\s*(https?:\/\/\S+)\s*$/.exec(l);
    if (m) { src = m[1]; return false; }
    return true;
  });
  return { text: rest.join('\n').trim(), src };
}
const para = t => E(t).replace(/\n/g, '<br>');
function threadsFor(itemId) {
  const posts = st.data.posts;
  return st.data.threads.filter(t => t.item_id === itemId).map(t => {
    const ps = posts.filter(p => p.thread_id === t.id);
    return { ...t, first: ps[0] || null, replies: ps.slice(1), last: ps.length ? ps[ps.length - 1].created_at : t.created_at };
  }).filter(t => t.first);
}
const postCount = itemId => threadsFor(itemId).reduce((n, t) => n + 1 + t.replies.length, 0);
function toast(msg) {
  st.toast = msg; render(true);
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { st.toast = ''; render(true); }, 2600);
}

/* ---------- Data ---------- */
async function isFacilitator(uid) {
  const { data, error } = await db.from('session_facilitators').select('user_id').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return !!data;
}
async function load() {
  const q = [
    db.from('session_thread_view').select('*').order('created_at', { ascending: true }),
    db.from('session_post_view').select('*').order('created_at', { ascending: true }),
    db.from('item_summaries').select('*').like('item_id', 'bv-%'),
    db.from('session_state').select('*').eq('id', 1).maybeSingle(),
  ];
  if (st.me?.facilitator) q.push(db.from('summary_reports').select('*').like('item_id', 'bv-%').order('created_at', { ascending: false }));
  const r = await Promise.all(q);
  for (const x of r) if (x.error) throw x.error;
  const next = {
    threads: r[0].data || [], posts: r[1].data || [],
    summaries: Object.fromEntries((r[2].data || []).map(s => [s.item_id, s])),
    phase: r[3].data?.phase || 'discuss', outcome: r[3].data?.outcome || '', outcomeNote: r[3].data?.outcome_note || '',
    reports: r[4]?.data || [],
  };
  const sig = JSON.stringify(next);
  if (sig === st.sig) return false;
  if (st.sig && next.phase !== st.data.phase) {
    const p = S.phases.find(x => x[0] === next.phase);
    if (p) setTimeout(() => toast(`The facilitator moved everyone to step ${S.phases.indexOf(p) + 1}: ${p[1]}.`), 0);
  }
  const ids = [...next.threads.map(t => t.id), ...next.posts.map(p => p.id)];
  st.fresh = st.seen ? new Set(ids.filter(id => !st.seen.has(id))) : new Set();
  st.seen = new Set(ids);
  st.data = next; st.sig = sig;
  return true;
}
// Called every few seconds and after each post. Re-renders only when something changed.
async function refresh() {
  try {
    const changed = await load();
    const hadErr = !!st.liveErr; st.liveErr = '';
    if (changed || hadErr) render(true);
  } catch (e) {
    const m = 'Live updates paused: ' + friendly(e);
    if (m !== st.liveErr) { st.liveErr = m; render(true); }
  }
}

/* ---------- Render, keeping what people are typing ---------- */
function snapshot() {
  const out = { fields: {}, focus: null, sel: null, y: window.scrollY };
  app.querySelectorAll('[data-keep]').forEach(el => {
    if (el.type === 'radio' || el.type === 'checkbox') out.fields[el.dataset.keep + '|' + el.value] = el.checked;
    else if (el.dataset.dirty) out.fields[el.dataset.keep] = el.value;
  });
  out.open = [...app.querySelectorAll('details[data-key]')].filter(d => d.open).map(d => d.dataset.key);
  const a = document.activeElement;
  if (a?.dataset?.keep) {
    out.focus = a.dataset.keep + (a.type === 'radio' ? '|' + a.value : '');
    try { out.sel = [a.selectionStart, a.selectionEnd]; } catch (e) {}
  }
  return out;
}
function restore(s) {
  app.querySelectorAll('[data-keep]').forEach(el => {
    if (el.type === 'radio' || el.type === 'checkbox') {
      const k = el.dataset.keep + '|' + el.value;
      if (k in s.fields) el.checked = s.fields[k];
    } else if (el.dataset.keep in s.fields) { el.value = s.fields[el.dataset.keep]; el.dataset.dirty = '1'; }
  });
  app.querySelectorAll('details[data-key]').forEach(d => { d.open = s.open.includes(d.dataset.key); });
  if (s.focus) {
    const [k, v] = s.focus.split('|');
    const el = [...app.querySelectorAll('[data-keep]')].find(x => x.dataset.keep === k && (v === undefined || x.value === v));
    if (el) {
      el.focus({ preventScroll: true });
      if (s.sel && s.sel[0] != null && el.setSelectionRange) try { el.setSelectionRange(s.sel[0], s.sel[1]); } catch (e) {}
    }
  }
  window.scrollTo(0, s.y);
}
function render(keep) {
  const saved = keep ? snapshot() : null;
  app.innerHTML = view();
  if (saved) restore(saved);
}
function route() {
  const [name, id, tab] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: name || 'home', id, tab };
}

/* ---------- Views ---------- */
function view() {
  if (!st.ready) return `<div class="wrap"><p class="muted">Loading…</p></div>`;
  if (st.fatal) return `<header class="top"><span class="brand">Civic Lens</span></header><div class="wrap"><section class="card"><h1>Can't start</h1><p class="err">${E(st.fatal)}</p><button class="btn" data-act="retry">Try again</button></section></div>`;
  if (!st.me) return viewJoin();
  const r = route();
  let body;
  if (r.name === 'item' && ITEMS[r.id]) body = viewItem(ITEMS[r.id], r.tab);
  else if (r.name === 'about') body = viewAbout();
  else if (r.name === 'facilitator') body = viewFacilitator();
  else body = viewHome();
  return topBar() + phaseBar() + `<main id="main">${body}</main>` +
    (st.liveErr ? `<p class="status err">${E(st.liveErr)}</p>` : '') +
    (st.toast ? `<div class="toast" role="status">${E(st.toast)}</div>` : '');
}

function topBar() {
  const r = role();
  const menu = st.menu ? `<nav class="menu" aria-label="Menu">
      <a href="#/">Agenda items</a>
      <a href="#/about">What is Civic Lens?</a>
      ${st.me.facilitator ? `<a href="#/facilitator">Facilitator tools</a>` : ''}
      <button data-act="switch">Change name or role</button>
    </nav>` : '';
  return `<header class="top"><a class="brand" href="#/">Civic Lens</a><span class="sp"></span>
    <span class="who">${E(st.me.nickname)} · ${E(r?.short || '')}</span>
    <button data-act="menu" aria-expanded="${st.menu}">Menu</button>${menu}</header>`;
}

function phaseBar() {
  const i = phaseIdx(), p = S.phases[i];
  return `<div class="phase" role="status" aria-live="polite">
    <ol class="steps" aria-hidden="true">${S.phases.map((_, j) => `<li class="${j < i ? 'done' : j === i ? 'now' : ''}"></li>`).join('')}</ol>
    <p><b>Step ${i + 1} of 3: ${E(p[1])}.</b> ${E(p[2])}</p></div>`;
}

const decisionTag = it => it.decision === 'final'
  ? `<span class="tag final">${decided() ? 'Vote held' : 'Final vote'}</span>`
  : `<span class="tag advice">Advice only</span>`;
const postTag = it => decided() ? `<span class="tag read">Discussion closed</span>`
  : canPost(it) ? `<span class="tag can">You can post</span>` : `<span class="tag read">You can read</span>`;

function summaryStatus(it) {
  const s = st.data.summaries[it.id];
  if (st.data.phase === 'discuss' || !s || !s.body.trim()) return '';
  return s.checked ? ' · Summary checked' : ' · AI summary drafted';
}

function factsCard() {
  if (st.me.role !== 'background') return '';
  return `<details class="card" data-key="facts"><summary><b>Your background facts</b></summary>
    <p class="muted">Share these as Explanations, with the source link.</p>
    <ul class="facts">${S.facts.map(([k, v, u]) => `<li><b>${E(k)}:</b> ${E(v)}<br><span class="muted">Source: ${E(u)}</span></li>`).join('')}</ul></details>`;
}

function viewHome() {
  const r = role();
  const cards = S.items.map(it => {
    const n = postCount(it.id);
    const res = it.decision === 'final' ? st.data.outcome : S.plannersOutcome;
    const out = decided() && res ? `<p><b>Result:</b> ${E(res)}</p>` : '';
    return `<a class="card itemcard" href="#/item/${it.id}">
      <div class="tags">${decisionTag(it)}${postTag(it)}</div>
      <h3>${E(it.title)}</h3>
      <p class="muted">${E(it.bodyShort)} · ${E(when(it))}</p>
      ${out}
      <p class="muted">${n} post${n === 1 ? '' : 's'}${summaryStatus(it)}</p>
      <span class="go">Open discussion →</span></a>`;
  }).join('');
  return `<div class="wrap">
    <section class="card"><p class="lead">${E(S.purpose)}</p>
      <p class="muted">You're playing <b>${E(r.label)}</b>. ${E(r.hint)}</p>
      <details class="what" data-key="whats-this"><summary>What's this?</summary>
        <p>Bayview is a fictional city. It is deciding whether to turn a parking lane on Maple Avenue into a protected bike lane. The neighborhood planning group gives advice first; then the City Council votes. Each one has its own discussion here, and only the people it represents can post on it.</p></details>
    </section>
    <h2>How this decision is made</h2>
    <p class="flow"><span><b>Dec 8:</b> Planning group advises</span><span aria-hidden="true">→</span><span><b>Dec 14:</b> City Council decides</span></p>
    ${cards}
    ${factsCard()}
  </div>`;
}

function outcomeBlock(it) {
  if (!decided()) return '';
  if (it.decision === 'final') {
    if (!st.data.outcome) return `<section class="card outcome"><p><b>Vote held.</b> The result will appear here.</p></section>`;
    return `<section class="card outcome"><p><b>Vote held ${E(fmtDay(it.date))}:</b> ${E(st.data.outcome)}</p>
      ${st.data.outcomeNote ? `<p><b>How the discussion was used:</b> ${para(st.data.outcomeNote)}</p>` : ''}</section>`;
  }
  const c = S.items.find(x => x.decision === 'final');
  return `<section class="card outcome"><p><b>Recommendation sent ${E(fmtDay(it.date))}:</b> ${E(S.plannersOutcome)}</p>
    <p>The City Council made the final decision. <a href="#/item/${c.id}">See the council item</a></p></section>`;
}

function summaryBlock(it) {
  const s = st.data.summaries[it.id];
  if (st.data.phase === 'discuss') return '';
  if (!s || !s.body.trim()) {
    return `<section class="card summary empty"><p><span class="tag ai">AI summary</span></p><p class="muted">A summary of this discussion is being drafted. It will appear here.</p></section>`;
  }
  const tag = s.checked
    ? `<span class="tag ok">AI draft · checked by ${E(s.checked_by || 'a facilitator')}</span>`
    : `<span class="tag ai">AI draft · not checked yet</span>`;
  const sent = st.sent.has(it.id), open = st.reporting.has(it.id);
  const form = open && !sent ? `<form data-form="report" data-item="${it.id}">
      <label for="rep-${it.id}">What's wrong in the summary?</label>
      <textarea id="rep-${it.id}" data-keep="rep-${it.id}" maxlength="500"></textarea>
      <div class="row"><button class="btn">Send to facilitator</button><button type="button" class="btn ghost" data-act="report-close" data-item="${it.id}">Cancel</button></div>
      <p class="muted">Reports go to the facilitator. They aren't posted publicly.</p></form>` : '';
  const link = sent ? `<p class="okmsg">Thanks. Your report went to the facilitator.</p>`
    : open ? '' : `<button class="linkbtn" data-act="report-open" data-item="${it.id}">Report an error in this summary</button>`;
  return `<section class="card summary ${s.checked ? 'checked' : ''}">
    <p>${tag}</p><p>${para(s.body)}</p>
    <p class="muted">Written by AI from the posts below. A facilitator checks it before the vote.</p>
    ${link}${form}</section>`;
}

function viewItem(it, tab) {
  const n = postCount(it.id);
  const det = tab === 'details';
  return `<div class="wrap">
    <p><a href="#/" class="muted">← All items</a></p>
    <div class="tags">${decisionTag(it)}</div>
    <h1>${E(it.title)}</h1>
    <p class="muted">${E(it.body)} · ${E(when(it))}</p>
    <p>${E(it.summary)}</p>
    <p class="muted"><b>Who decides:</b> ${E(it.whoDecides)}</p>
    ${outcomeBlock(it)}
    ${summaryBlock(it)}
    <nav class="tabs"><a href="#/item/${it.id}" class="${det ? '' : 'on'}" ${det ? '' : 'aria-current="page"'}>Discussion (${n})</a>
      <a href="#/item/${it.id}/details" class="${det ? 'on' : ''}" ${det ? 'aria-current="page"' : ''}>Details</a></nav>
    ${det ? viewDetails(it) : viewDiscussion(it)}
  </div>`;
}

function viewDetails(it) {
  return `<dl class="details">${it.details.map(([k, v]) => `<dt>${E(k)}</dt><dd>${E(v)}</dd>`).join('')}
    <dt>Meeting</dt><dd>${E(it.body)}, ${E(when(it))}, Bayview City Hall</dd></dl>
    <p class="muted">Bayview and this item are fictional, for a class test.</p>`;
}

function ruleBox(it) {
  if (decided()) return `<div class="rule"><b>Discussion closed.</b> The vote was held, so new posts are off. Everything posted stays here to read.</div>`;
  const you = canPost(it)
    ? `You're a ${E(role().short.toLowerCase())} in ${E(myHome())}, so you can post.`
    : `You live in ${E(myHome())}, which this ${it.decision === 'final' ? 'body' : 'group'} doesn't represent, so you can read but not post here.`;
  return `<div class="rule"><b>Who can post:</b> Anyone can read. ${E(it.postRule)} ${you}
    <details class="what" data-key="why-${it.id}"><summary>Why?</summary><p>Each body answers to the people it represents, so their voices are the ones it needs to hear. Each post shows the author's district so you can see who is speaking. In this prototype you chose your neighborhood when you joined; addresses aren't checked.</p></details></div>`;
}

function composer(it) {
  if (!canPost(it)) return '';
  if (!st.composer.has(it.id)) return `<p><button class="btn" data-act="compose" data-item="${it.id}">Add a comment</button></p>`;
  const k = 'kind-' + it.id;
  const opt = (v, l, on) => `<label><input type="radio" name="${k}" value="${v}" data-keep="${k}" ${on ? 'checked' : ''}>${l}</label>`;
  return `<form class="card composer" data-form="post" data-item="${it.id}">
    <fieldset style="border:0;padding:0;margin:0"><legend class="muted" style="font-weight:600">What kind of post?</legend>
      <div class="kinds">${opt('question', 'Question', true)}${opt('opinion', 'Opinion')}${opt('information', 'Explanation')}</div></fieldset>
    <details class="what" data-key="kinds-${it.id}"><summary>What's the difference?</summary>
      <p><b>Question:</b> something you want answered. <b>Opinion:</b> what you think should happen, and why. <b>Explanation:</b> a fact that helps others understand the item. Explanations need a source and are pinned to the top.</p></details>
    <label for="txt-${it.id}">Your post</label>
    <textarea id="txt-${it.id}" data-keep="txt-${it.id}" maxlength="900"></textarea>
    <div class="srcfield"><label for="src-${it.id}">Source link (required for explanations)</label>
      <input id="src-${it.id}" type="url" data-keep="src-${it.id}" placeholder="https://"></div>
    ${st.formErr[it.id] ? `<p class="err">${E(st.formErr[it.id])}</p>` : ''}
    <div class="row"><button class="btn">Post</button><button type="button" class="btn ghost" data-act="compose-close" data-item="${it.id}">Cancel</button></div>
  </form>`;
}

const KIND_TAG = {
  information: '<span class="tag exp">Explanation</span>',
  question: '<span class="tag q">Question</span>',
  opinion: '<span class="tag op">Opinion</span>',
};
function byline(p) {
  const r = S.roles[p.author_role];
  const bits = [`<b>${E(p.author_name)}</b>`];
  if (r && (p.author_role === 'background' || p.author_role === 'facilitator')) bits.push(E(r.short));
  if (p.author_place) bits.push(E(p.author_place.replace(/^Bayview /, '')));
  bits.push(E(ago(p.created_at)));
  return `<div class="byline">${bits.join(' · ')}</div>`;
}

function postHtml(it, t) {
  const pinned = t.kind === 'information';
  const { text, src } = splitSource(t.first.body);
  const showAll = st.allReplies.has(t.id) || t.replies.length <= 2;
  const reps = showAll ? t.replies : t.replies.slice(-2);
  const replyForm = st.replying.has(t.id) ? `<form data-form="reply" data-thread="${t.id}">
      <label for="rp-${t.id}">Your reply</label><textarea id="rp-${t.id}" data-keep="rp-${t.id}" maxlength="900"></textarea>
      ${st.formErr[t.id] ? `<p class="err">${E(st.formErr[t.id])}</p>` : ''}
      <div class="row"><button class="btn">Reply</button><button type="button" class="btn ghost" data-act="reply-close" data-thread="${t.id}">Cancel</button></div></form>` : '';
  const thread = (t.replies.length || replyForm) ? `<div class="replies">
      ${!showAll ? `<button class="linkbtn" data-act="all-replies" data-thread="${t.id}">Show all ${t.replies.length} replies</button>` : ''}
      ${reps.map(p => `<div class="reply${st.fresh.has(p.id) ? ' fresh' : ''}"><p>${para(p.body)}</p>${byline(p)}</div>`).join('')}
      ${replyForm}</div>` : '';
  return `<article class="post${pinned ? ' pinned' : ''}${st.fresh.has(t.id) ? ' fresh' : ''}">
    <div class="tags">${KIND_TAG[t.kind] || ''}${pinned ? '<span class="tag">Pinned</span>' : ''}</div>
    <p>${para(text)}</p>
    ${src ? `<p class="src">Source: <a href="${E(src)}" target="_blank" rel="noopener">${E(src.replace(/^https?:\/\//, ''))}</a>${/^https?:\/\/example\.org\//.test(src) ? ' <span class="muted">(fictional, for this test)</span>' : ''}</p>` : ''}
    ${byline({ ...t.first, author_role: t.author_role, author_place: t.author_place, author_name: t.author_name })}
    ${thread}
    ${canPost(it) && !st.replying.has(t.id) ? `<button class="linkbtn" data-act="reply" data-thread="${t.id}">Reply</button>` : ''}
  </article>`;
}

function viewDiscussion(it) {
  const ts = threadsFor(it.id);
  const pinned = ts.filter(t => t.kind === 'information').sort((a, b) => a.created_at.localeCompare(b.created_at));
  const rest = ts.filter(t => t.kind !== 'information').sort((a, b) => b.last.localeCompare(a.last));
  const list = [...pinned, ...rest].map(t => postHtml(it, t)).join('') ||
    `<p class="muted">No posts yet. Ask a question or share what you know.</p>`;
  return ruleBox(it) + factsCard() + composer(it) + list;
}

function viewAbout() {
  return `<div class="wrap"><section class="card"><h1>What is Civic Lens?</h1>
    <p class="lead">${E(S.purpose)}</p>
    <h2>How it works</h2>
    <ol><li>An agenda item is posted before the meeting. Residents ask questions, share opinions, and add explanations with sources.</li>
      <li>An AI draft summarizes the discussion. A facilitator checks it, and anyone can report a mistake.</li>
      <li>The body votes. The result, and how the discussion was used, are posted back here.</li></ol>
    <h2>Who can post</h2>
    <p>Anyone can read everything. You can post on an item only if the body deciding it represents where you live. The planning group represents Hillside; the City Council represents all of Bayview.</p>
    <h2>About this prototype</h2>
    <p class="muted">Bayview, its streets, people, and sources are fictional. Addresses aren't checked: you picked your neighborhood when you joined.</p>
  </section></div>`;
}

function viewFacilitator() {
  if (!st.me.facilitator) return `<div class="wrap"><section class="card"><h1>Facilitator tools</h1><p>Choose "Change name or role" in the menu and pick Facilitator with your team's code.</p></section></div>`;
  const i = phaseIdx();
  const ready = S.items.filter(it => st.data.summaries[it.id]?.body?.trim()).length;
  const phases = S.phases.map(([id, label], j) =>
    `<button class="btn ${j === i ? 'on' : 'ghost'}" data-act="phase" data-phase="${id}">${j + 1}. ${E(label)}${j === i ? ' (now)' : ''}</button>`).join('');
  const items = S.items.map(it => {
    const s = st.data.summaries[it.id];
    const d = S.starterDrafts[it.id];
    const status = !s || !s.body.trim() ? 'No summary yet. Residents see nothing until step 2.'
      : s.checked ? `Checked by ${E(s.checked_by)}. Residents see it as checked.`
      : 'Saved as an unchecked AI draft. Residents see it from step 2, labelled "not checked yet".';
    const reps = st.data.reports.filter(r => r.item_id === it.id && !r.resolved);
    return `<section class="card"><h3>${E(it.title)}</h3><p class="muted">${E(it.bodyShort)} · ${postCount(it.id)} posts · <a href="#/item/${it.id}">Open item</a></p>
      <label for="sum-${it.id}">AI summary (written by your hidden teammate)</label>
      <textarea id="sum-${it.id}" data-keep="sum-${it.id}" maxlength="1500">${E(s?.body || '')}</textarea>
      <p class="muted">${status}</p>
      <div class="row"><button class="btn ghost" data-act="starter" data-item="${it.id}">Insert starter draft</button>
        <button class="btn ghost" data-act="save-sum" data-item="${it.id}">Save as AI draft</button>
        <button class="btn" data-act="check-sum" data-item="${it.id}">Save and mark checked</button></div>
      <details class="what" data-key="planted-${it.id}"><summary>Planted error in the starter draft (team only)</summary><p>${E(d.error)}</p></details>
      <h2>Error reports (${reps.length} open)</h2>
      ${reps.map(r => `<div class="post"><p>${para(r.body)}</p><div class="byline">${E(ago(r.created_at))}</div>
        <button class="linkbtn" data-act="resolve" data-id="${r.id}">Mark resolved</button></div>`).join('') || '<p class="muted">None.</p>'}
    </section>`;
  }).join('');
  return `<div class="wrap">
    <h1>Facilitator tools</h1>
    <section class="card"><h2>Session step (everyone sees this)</h2><div class="phasebtns">${phases}</div>
      <p class="muted">${ready} of ${S.items.length} summaries saved. Residents see summaries from step 2. Posting closes in step 3.</p></section>
    ${items}
    <section class="card"><h2>Vote result (shown in step 3)</h2>
      <label for="outc">Result</label><textarea id="outc" data-keep="outc">${E(st.data.outcome || S.defaultOutcome)}</textarea>
      <label for="outn">How the discussion was used</label>
      <textarea id="outn" data-keep="outn" placeholder="For example: Council members cited the delivery concerns raised by Hillside residents and added two loading zones.">${E(st.data.outcomeNote)}</textarea>
      <div class="row"><button class="btn" data-act="save-outcome">Save result</button></div></section>
    <section class="card"><h2>Between runs</h2><p class="muted">Deletes participants' posts, summaries, and reports, and goes back to step 1. The two seeded posts stay.</p>
      <button class="btn red" data-act="reset">Reset the session</button></section>
  </div>`;
}

function viewJoin() {
  const roles = Object.entries(S.roles).map(([k, r]) => `<label class="choice"><input type="radio" name="role" value="${k}" data-keep="role">
      <span><b>${E(r.label)}</b><span class="muted">${E(r.hint)}</span></span></label>`).join('');
  return `<header class="top"><span class="brand">Civic Lens</span></header>
  <div class="wrap">
    <section class="card"><h1>Talk it over before the vote</h1><p class="lead">${E(S.purpose)}</p>
      <p class="muted">Class prototype. Bayview is a fictional city deciding on a bike lane.</p></section>
    <form class="card" data-form="join">
      <label for="nick">Your name or nickname</label>
      <input id="nick" type="text" maxlength="30" data-keep="nick" value="${E(st.prefill)}" autocomplete="nickname">
      <label>Your role (from your instructions)</label>
      <div class="choices">${roles}</div>
      <div class="codefield"><label for="code">Facilitator code</label><input id="code" type="password" data-keep="code"></div>
      ${st.joinErr ? `<p class="err">${E(st.joinErr)}</p>` : ''}
      <div class="row"><button class="btn">Start</button></div>
    </form></div>`;
}

/* ---------- Actions ---------- */
async function join(form) {
  const nick = form.querySelector('#nick').value.trim();
  const roleKey = form.querySelector('input[name=role]:checked')?.value;
  const code = form.querySelector('#code').value.trim();
  st.joinErr = '';
  if (!nick) st.joinErr = 'Enter a name or nickname.';
  else if (!roleKey) st.joinErr = 'Choose the role from your instructions.';
  else if (roleKey === 'facilitator' && !code) st.joinErr = 'Enter the facilitator code.';
  if (st.joinErr) return render(true);
  const btn = form.querySelector('button.btn'); btn.disabled = true;
  try {
    const user = await dbEnsureUser();
    if (roleKey === 'facilitator') {
      const r = await db.rpc('session_claim_facilitator', { p_code: code });
      if (r.error) throw r.error;
      if (!r.data) { st.joinErr = "That facilitator code isn't right."; btn.disabled = false; return render(true); }
    }
    const have = await db.from('profiles').select('id').eq('id', user.id).maybeSingle();
    if (have.error) throw have.error;
    if (!have.data) {
      const ins = await db.from('profiles').insert({ id: user.id, nickname: nick });
      if (ins.error && ins.error.code !== '23505') throw ins.error;
    }
    const places = S.roles[roleKey].places;
    const up = await db.from('profiles').update({ nickname: nick, place_ids: places, session_role: roleKey }).eq('id', user.id);
    if (up.error) throw up.error;
    st.me = { id: user.id, nickname: nick, role: roleKey, places, facilitator: await isFacilitator(user.id) };
    st.sig = '';
    await load();
    if (!location.hash || location.hash === '#/') render(); else location.hash = '#/';
    window.scrollTo(0, 0);
  } catch (e) { st.joinErr = friendly(e); btn.disabled = false; render(true); }
}

async function submitPost(form) {
  const id = form.dataset.item;
  const kind = form.querySelector(`input[name="kind-${id}"]:checked`)?.value || 'question';
  const txt = form.querySelector('textarea'), src = form.querySelector('input[type=url]');
  const text = txt.value.trim();
  let url = src.value.trim();
  st.formErr[id] = '';
  if (!text) st.formErr[id] = 'Write something first.';
  else if (kind === 'information' && !/^https?:\/\/[^\s.]+\.\S+$/.test(url)) st.formErr[id] = 'Explanations need a source link that starts with https://';
  if (st.formErr[id]) return render(true);
  if (kind !== 'information') url = '';
  const body = url ? `${text}\nSource: ${url}` : text;
  const btn = form.querySelector('button.btn'); btn.disabled = true;
  try {
    await dbPostThread({ userId: st.me.id, scope: 'item', id, title: text.replace(/\s+/g, ' ').slice(0, 80), kind, body });
    txt.value = ''; src.value = ''; delete txt.dataset.dirty; delete src.dataset.dirty;
    st.composer.delete(id);
    await refresh(); render(true);
    toast('Posted. Everyone sees it within a few seconds.');
  } catch (e) { st.formErr[id] = friendly(e); btn.disabled = false; render(true); }
}

async function submitReply(form) {
  const tid = form.dataset.thread, txt = form.querySelector('textarea'), text = txt.value.trim();
  st.formErr[tid] = '';
  if (!text) { st.formErr[tid] = 'Write a reply first.'; return render(true); }
  const btn = form.querySelector('button.btn'); btn.disabled = true;
  try {
    await dbPostReply({ userId: st.me.id, threadId: tid, body: text });
    txt.value = ''; delete txt.dataset.dirty;
    st.replying.delete(tid); st.allReplies.add(tid);
    await refresh(); render(true);
    toast('Reply posted.');
  } catch (e) { st.formErr[tid] = friendly(e); btn.disabled = false; render(true); }
}

async function submitReport(form) {
  const id = form.dataset.item, txt = form.querySelector('textarea'), text = txt.value.trim();
  if (!text) return;
  try {
    const r = await db.from('summary_reports').insert({ item_id: id, body: text });
    if (r.error) throw r.error;
    txt.value = ''; delete txt.dataset.dirty;
    st.reporting.delete(id); st.sent.add(id); render(true);
  } catch (e) { toast(friendly(e)); }
}

async function saveSummary(id, checked) {
  const el = document.getElementById('sum-' + id), body = el.value.trim();
  if (!body) return toast('Write the summary first.');
  const r = await db.from('item_summaries').upsert({
    item_id: id, body, checked, checked_by: checked ? st.me.nickname : '', updated_at: new Date().toISOString(),
  });
  if (r.error) throw r.error;
  delete el.dataset.dirty;
  await refresh(); render(true);
  toast(checked ? 'Saved and marked checked.' : 'Saved as an unchecked AI draft.');
}

const ACTS = {
  retry: () => location.reload(),
  menu: () => { st.menu = !st.menu; render(true); },
  switch: () => { st.prefill = st.me.nickname; st.me = null; st.menu = false; render(); },
  compose: el => { st.composer.add(el.dataset.item); render(true); document.getElementById('txt-' + el.dataset.item)?.focus(); },
  'compose-close': el => { st.composer.delete(el.dataset.item); render(true); },
  reply: el => { st.replying.add(el.dataset.thread); render(true); document.getElementById('rp-' + el.dataset.thread)?.focus(); },
  'reply-close': el => { st.replying.delete(el.dataset.thread); render(true); },
  'all-replies': el => { st.allReplies.add(el.dataset.thread); render(true); },
  'report-open': el => { st.reporting.add(el.dataset.item); render(true); document.getElementById('rep-' + el.dataset.item)?.focus(); },
  'report-close': el => { st.reporting.delete(el.dataset.item); render(true); },
  phase: async el => {
    const r = await db.from('session_state').update({ phase: el.dataset.phase, updated_at: new Date().toISOString() }).eq('id', 1);
    if (r.error) throw r.error;
    await refresh();
  },
  starter: el => {
    const t = document.getElementById('sum-' + el.dataset.item);
    t.value = S.starterDrafts[el.dataset.item].text; t.dataset.dirty = '1'; t.focus();
  },
  'save-sum': el => saveSummary(el.dataset.item, false),
  'check-sum': el => saveSummary(el.dataset.item, true),
  resolve: async el => {
    const r = await db.from('summary_reports').update({ resolved: true }).eq('id', el.dataset.id);
    if (r.error) throw r.error;
    await refresh();
  },
  'save-outcome': async () => {
    const o = document.getElementById('outc'), n = document.getElementById('outn');
    const r = await db.from('session_state').update({ outcome: o.value.trim(), outcome_note: n.value.trim(), updated_at: new Date().toISOString() }).eq('id', 1);
    if (r.error) throw r.error;
    delete o.dataset.dirty; delete n.dataset.dirty;
    await refresh(); toast('Result saved.');
  },
  reset: async () => {
    if (!confirm("Delete all participants' posts, summaries, and reports, and go back to step 1?")) return;
    const r = await db.rpc('session_reset');
    if (r.error) throw r.error;
    st.sig = ''; st.seen = null;
    await refresh(); render(true); toast('Session reset.');
  },
};

app.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  if (!el) {
    if (st.menu && !e.target.closest('.menu')) { st.menu = false; render(true); }
    return;
  }
  e.preventDefault();
  try { await ACTS[el.dataset.act]?.(el); } catch (err) { toast(friendly(err)); }
});
app.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, kind = f.dataset.form;
  if (kind === 'join') join(f);
  else if (kind === 'post') submitPost(f);
  else if (kind === 'reply') submitReply(f);
  else if (kind === 'report') submitReport(f);
});
app.addEventListener('input', e => { if (e.target.dataset?.keep) e.target.dataset.dirty = '1'; });
app.addEventListener('change', e => { if (e.target.dataset?.keep) e.target.dataset.dirty = '1'; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.menu) { st.menu = false; render(true); } });
window.addEventListener('hashchange', () => { st.menu = false; render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && st.me) refresh(); });

/* ---------- Start ---------- */
async function boot() {
  render();
  try {
    const user = await dbEnsureUser();
    const { data: p, error } = await db.from('profiles').select('id,nickname,place_ids,session_role').eq('id', user.id).maybeSingle();
    if (error) throw error;
    st.prefill = p?.nickname || '';
    if (p && S.roles[p.session_role]) {
      st.me = { id: p.id, nickname: p.nickname, role: p.session_role, places: p.place_ids || [], facilitator: await isFacilitator(user.id) };
      await load();
    }
  } catch (e) { st.fatal = friendly(e); }
  st.ready = true;
  render();
  setInterval(() => { if (!document.hidden && st.me) refresh(); }, POLL_MS);
}
boot();
