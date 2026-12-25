// Keeps "Mark done" progress in this browser and in the learner's account the same.
// All eleven course sites and the hub live on one web address, so they share
// localStorage and the Firebase sign-in. Each site already saves its progress
// under its own key; this file copies those keys to and from the account.
import { KEYS } from './courses.js';
import { auth, ready, onUser, loadDoc, saveDoc } from './fb.js';

export const FLAG = 'nl-auth';
export const LAST = 'nl-last';
const rawSet = Storage.prototype.setItem;
const ls = () => window.localStorage;
const parse = (s, d) => { try { const v = JSON.parse(s); return v ?? d; } catch (e) { return d; } };
export const readSet = (k) => { const v = parse(ls().getItem(k), []); return Array.isArray(v) ? v.map(String) : []; };
export const readLast = () => parse(ls().getItem(LAST), {}) || {};

function writeLocal(k, value) {
  const s = JSON.stringify(value);
  if (ls().getItem(k) === s) return;
  rawSet.call(ls(), k, s);
  // The course pages repaint their buttons and bars on a storage event for their key.
  window.dispatchEvent(new StorageEvent('storage', { key: k, newValue: s, storageArea: ls() }));
}

// Three-way merge: keep what either side added and drop what either side removed
// since the last sync. With no earlier sync on this browser, keep everything.
function merge(base, local, remote) {
  if (!base) return [...new Set([...remote, ...local])];
  const b = new Set(base), l = new Set(local);
  const out = new Set(remote);
  for (const x of local) if (!b.has(x)) out.add(x);
  for (const x of base) if (!l.has(x)) out.delete(x);
  return [...out];
}
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
function mergeLast(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || (v && v.at > out[k].at)) out[k] = v;
  return out;
}

let state = { status: 'starting', user: null };
const emit = (patch) => { state = { ...state, ...patch }; window.dispatchEvent(new CustomEvent('nl-sync', { detail: state })); };
export const getState = () => state;

let running = null, again = false;
export async function syncNow() {
  if (running) { again = true; return running; }
  running = (async () => {
    do {
      again = false;
      const user = auth.currentUser;
      if (!user) return;
      emit({ status: 'syncing' });
      try {
        const remote = (await loadDoc(user.uid)) || {};
        const rp = remote.progress || {};
        const baseKey = 'nl-base:' + user.uid;
        const base = parse(ls().getItem(baseKey), null);
        const progress = {};
        let changed = !remote.progress;
        for (const k of KEYS) {
          const r = Array.isArray(rp[k]) ? rp[k].map(String) : [];
          const m = merge(base && base[k], readSet(k), r);
          progress[k] = m;
          writeLocal(k, m);
          if (!same(m, r)) changed = true;
        }
        const last = mergeLast(remote.last, readLast());
        writeLocal(LAST, last);
        if (JSON.stringify(last) !== JSON.stringify(remote.last || {})) changed = true;
        const name = user.displayName || remote.name || '';
        if (name && remote.name !== name) changed = true;
        if (changed) await saveDoc(user.uid, { progress, last, name, email: user.email || '' });
        rawSet.call(ls(), baseKey, JSON.stringify(progress));
        emit({ status: 'synced', at: Date.now(), name });
      } catch (e) {
        console.warn('[NLM Learn] sync failed', e);
        emit({ status: navigator.onLine ? 'error' : 'offline' });
        return;
      }
    } while (again);
  })().finally(() => { running = null; });
  return running;
}

let timer = 0;
const soon = () => { clearTimeout(timer); timer = setTimeout(syncNow, 700); };

// Notice when a course page saves its progress, then push it to the account.
Storage.prototype.setItem = function (k, v) {
  rawSet.call(this, k, v);
  if (this === ls() && (KEYS.includes(k) || k === LAST) && auth.currentUser) soon();
};

export async function start() {
  const user = await ready();
  if (!user) { ls().removeItem(FLAG); emit({ status: 'signed-out', user: null }); }
  onUser((u) => {
    if (u) { rawSet.call(ls(), FLAG, '1'); emit({ user: { name: u.displayName || '', email: u.email || '' } }); syncNow(); }
    else emit({ status: 'signed-out', user: null });
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && auth.currentUser) syncNow(); });
  window.addEventListener('online', () => { if (auth.currentUser) syncNow(); });
}

// Signing out takes this account's progress off this browser (it stays in the
// account), so the next person on a shared computer starts clean.
export function clearLocal(uid) {
  for (const k of KEYS) writeLocal(k, []);
  writeLocal(LAST, {});
  ls().removeItem(FLAG);
  if (uid) ls().removeItem('nl-base:' + uid);
}
