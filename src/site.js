// Loaded by every course site (as /sync.js). It is small on purpose: Firebase is
// only downloaded when this browser has signed in on NLM Learn.
import { courseForPath } from './courses.js';

const FLAG = 'nl-auth', LAST = 'nl-last', HIDE = 'nl-chip-hide';
const HUB = '/';
const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

// Remember the last lesson opened on each course, for "Continue" on the hub.
const course = courseForPath(location.pathname);
if (course && /\/lessons\/[^/]+\/?$/.test(location.pathname)) {
  try {
    const last = JSON.parse(get(LAST) || '{}') || {};
    const h1 = document.querySelector('main h1, h1');
    const title = ((h1 && h1.textContent) || document.title).replace(/\s+/g, ' ').trim().slice(0, 120);
    last[course.id] = { path: location.pathname, title, at: Date.now() };
    localStorage.setItem(LAST, JSON.stringify(last));
  } catch (e) {}
}

// A small badge in the corner: "Sign in to save" or the signed-in learner.
const host = document.createElement('div');
host.id = 'nl-chip';
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = `<style>
:host{position:fixed;right:14px;bottom:14px;z-index:2147483000;font:500 13px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif}
a,button{font:inherit;color:inherit}
.c{display:flex;align-items:center;gap:8px;background:#15171c;color:#f4f1ea;border:1px solid #3a3e48;border-radius:999px;padding:6px 6px 6px 12px;box-shadow:0 6px 24px rgba(0,0,0,.28);max-width:calc(100vw - 28px)}
.c a.go{text-decoration:none;display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c a.go:hover span.t{text-decoration:underline}
.dot{width:9px;height:9px;border-radius:50%;background:#8b8f99;flex:none}
.ok .dot{background:#3ddc84}.busy .dot{background:#f5c542}.bad .dot{background:#ff6b5b}
.av{width:24px;height:24px;border-radius:50%;background:#f5c542;color:#15171c;display:grid;place-items:center;font-weight:700;font-size:12px;flex:none}
.x{border:0;background:transparent;cursor:pointer;width:24px;height:24px;border-radius:50%;opacity:.7}
.x:hover{opacity:1;background:rgba(255,255,255,.12)}
.min .t{display:none}.min{padding:4px}
@media print{:host{display:none}}
</style><div class="c" role="status"></div>`;
const box = root.querySelector('.c');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function paint(s) {
  if (s.user) {
    const n = s.user.name || s.user.email || 'you';
    const word = s.status === 'synced' ? 'Progress saved' : s.status === 'syncing' ? 'Saving…' : s.status === 'offline' ? 'Offline, will save later' : s.status === 'error' ? 'Couldn\'t save yet' : 'Signed in';
    box.className = 'c min ' + (s.status === 'synced' ? 'ok' : s.status === 'syncing' ? 'busy' : s.status === 'error' || s.status === 'offline' ? 'bad' : '');
    box.innerHTML = `<a class="go" href="${HUB}" title="${esc(word)} to ${esc(n)}'s account. Open your dashboard on NLM Learn."><span class="av" aria-hidden="true">${esc(n.trim()[0] || '?').toUpperCase()}</span><span class="t">${esc(word)}</span><span class="dot" aria-hidden="true"></span></a>`;
    box.onmouseenter = () => box.classList.remove('min');
    box.onmouseleave = () => box.classList.add('min');
    host.hidden = false;
  } else {
    if (Number(get(HIDE) || 0) > Date.now()) { host.hidden = true; return; }
    box.className = 'c';
    const next = encodeURIComponent(location.pathname + location.hash);
    box.innerHTML = `<a class="go" href="${HUB}account/?next=${next}"><span class="dot" aria-hidden="true"></span><span class="t">Sign in to save your progress</span></a><button class="x" type="button" aria-label="Hide for a week">✕</button>`;
    root.querySelector('.x').onclick = () => { try { localStorage.setItem(HIDE, String(Date.now() + 7 * 864e5)); } catch (e) {} host.hidden = true; };
    host.hidden = false;
  }
}

function mount() {
  document.body.appendChild(host);
  window.addEventListener('nl-sync', (e) => paint(e.detail));
  if (get(FLAG)) {
    paint({ user: { name: '', email: '' }, status: 'starting' });
    import('./engine.js').then((m) => m.start()).catch(() => paint({ user: null }));
  } else paint({ user: null });
}
if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
