// Header bits shared by the hub pages: theme switch and the account area.
export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const initial = (u) => esc(((u && (u.name || u.email)) || '?').trim()[0] || '?').toUpperCase();

const tg = $('#theme');
if (tg) tg.addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('nl-theme', t); } catch (e) {}
});

export function paintAccount(user) {
  const a = $('#acct'); if (!a) return;
  a.innerHTML = user
    ? `<a class="who" href="/account/" title="Your account"><span class="av" aria-hidden="true">${initial(user)}</span><span>${esc(user.name || 'Your account')}</span></a>`
    : `<a class="btn sm" href="/account/">Log in</a><a class="btn sm pri" href="/account/?tab=signup">Sign up</a>`;
}
