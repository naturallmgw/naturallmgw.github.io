// The hub home page: overall progress and a card for each course.
import { COURSES } from './courses.js';
import { $, esc, paintAccount } from './ui.js';
import { start, getState, readSet, readLast } from './engine.js';

// Each course site publishes catalog.json (its tracks and modules) when it is built.
const FALLBACK = { sh: 52, descent: 83, koc: 55, pm: 60, cc: 79, dt: 70, bl: 65, js: 87, jv: 67, git: 60, dsa: 93 };
const catalogs = {};
Promise.all(COURSES.map(async (c) => {
  try { const r = await fetch(c.path + 'catalog.json', { cache: 'no-cache' }); if (r.ok) catalogs[c.id] = await r.json(); } catch (e) {}
})).then(() => render());

const modsOf = (c) => (catalogs[c.id] ? catalogs[c.id].tracks.flatMap((t) => t.mods) : null);
const totalOf = (c) => { const m = modsOf(c); return m ? m.length : FALLBACK[c.id]; };
const doneOf = (c) => { const d = new Set(readSet(c.key)); const m = modsOf(c); return m ? m.filter((x) => d.has(x.id)).length : d.size; };

function ring(n, t) {
  const r = 27, L = 2 * Math.PI * r, f = t ? n / t : 0;
  return `<div class="ring" aria-hidden="true"><svg viewBox="0 0 64 64"><circle class="bgc" cx="32" cy="32" r="${r}"/><circle class="fg" cx="32" cy="32" r="${r}" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${(L * (1 - f)).toFixed(1)}"/></svg><b>${Math.round(100 * f)}%</b></div>`;
}

function render() {
  const st = getState();
  const last = readLast();
  let all = 0, allT = 0;
  const parts = [];
  $('#grid').innerHTML = COURSES.map((c) => {
    const t = totalOf(c), n = doneOf(c); all += n; allT += t; parts.push([c, n]);
    const done = new Set(readSet(c.key));
    const cat = catalogs[c.id];
    const tracks = cat ? cat.tracks.map((tr) => {
      const k = tr.mods.filter((m) => done.has(m.id)).length;
      return `<li><span class="tn">${esc(tr.name)}</span><span class="tb"><i style="width:${tr.mods.length ? (100 * k / tr.mods.length) : 0}%"></i></span><span class="tc">${k}/${tr.mods.length}</span></li>`;
    }).join('') : '';
    const lv = last[c.id];
    let go, cont = '';
    if (lv && lv.path && lv.path.startsWith(c.path)) {
      go = `<a class="btn pri sm" href="${esc(lv.path)}">Continue</a>`;
      cont = `<span class="cont">Last opened: <a href="${esc(lv.path)}">${esc(lv.title)}</a></span>`;
    } else {
      const first = cat && cat.tracks.flatMap((x) => x.mods).find((m) => m.lesson);
      go = first ? `<a class="btn pri sm" href="${c.path}lessons/${esc(first.lesson)}/">Start lesson 1</a>` : `<a class="btn pri sm" href="${c.path}">Start</a>`;
    }
    return `<article class="course h-${c.hue}" aria-labelledby="c-${c.id}">
      <div class="chead">${ring(n, t)}<div><p class="subj">${esc(c.subject)}</p><h3 id="c-${c.id}"><a href="${c.path}">${esc(c.name)}</a></h3><span class="sr">${n} of ${t} lessons done</span></div></div>
      <p class="bl">${esc(c.blurb)}</p>
      ${tracks ? `<ul class="tracks" aria-label="Progress by part">${tracks}</ul>` : ''}
      <div class="cfoot">${cont}${go}<a class="btn sm" href="${c.path}">Course map</a></div>
    </article>`;
  }).join('');
  $('#ovn').firstChild.textContent = String(all);
  $('#ovt').textContent = String(allT);
  $('#ovbar').innerHTML = parts.map(([c, n]) => `<i style="width:${allT ? 100 * n / allT : 0}%;background:var(--${c.hue})"></i>`).join('');
  $('#ovleg').innerHTML = parts.map(([c, n]) => `<li><b style="background:var(--${c.hue})"></b>${esc(c.name)}<span>${n} / ${totalOf(c)}</span></li>`).join('');

  const s = $('#sync'), tx = $('#synct');
  s.className = 'sync';
  if (st.user) {
    const who = st.user.name || st.user.email;
    if (st.status === 'synced') { s.classList.add('ok'); tx.textContent = `Saved to ${who}'s account.`; }
    else if (st.status === 'syncing' || st.status === 'starting') tx.textContent = 'Saving to your account…';
    else { s.classList.add('bad'); tx.textContent = st.status === 'offline' ? 'You\'re offline. Your progress will be saved when you reconnect.' : 'Couldn\'t reach your account just now. I\'ll try again.'; }
    $('#ctas').innerHTML = `<a class="btn pri" href="#courses">Continue learning</a><a class="btn" href="/account/">Your account</a>`;
  } else {
    tx.textContent = all ? 'Saved in this browser only. Sign up to keep it in an account.' : 'Sign up to save your progress in an account.';
    $('#ctas').innerHTML = `<a class="btn pri" href="/account/?tab=signup">Create a free account</a><a class="btn" href="#courses">Browse the courses</a>`;
  }
  paintAccount(st.user);
}

render();
window.addEventListener('nl-sync', render);
window.addEventListener('storage', render);
start().catch((e) => console.warn(e));
