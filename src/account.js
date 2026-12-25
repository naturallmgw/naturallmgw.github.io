// Sign up, log in, forgotten password and log out.
import { $, esc, initial, paintAccount } from './ui.js';
import { auth, ready, signUp, logIn, logOut, resetPassword, friendly } from './fb.js';
import { start, syncNow, clearLocal, FLAG } from './engine.js';

const q = new URLSearchParams(location.search);
// Only send people back to a page on this site.
const nextUrl = () => { const n = q.get('next') || ''; return /^\/(?!\/)[^\s\\]*$/.test(n) ? n : '/'; };

function tab(which) {
  const login = which !== 'signup';
  $('#t-login').setAttribute('aria-selected', String(login));
  $('#t-signup').setAttribute('aria-selected', String(!login));
  $('#f-login').hidden = !login; $('#f-signup').hidden = login;
  $('#ah').textContent = login ? 'Welcome back' : 'Create your account';
  $('#al').textContent = login ? 'Log in to pick up where you left off on all eleven courses.' : 'Free. Your finished lessons on all eleven courses are saved to it.';
}
$('#t-login').onclick = () => tab('login');
$('#t-signup').onclick = () => tab('signup');

function show(user) {
  $('#loading').hidden = true;
  $('#out').hidden = !!user; $('#in').hidden = !user;
  paintAccount(user ? { name: user.displayName, email: user.email } : null);
  if (user) {
    $('#mav').textContent = initial({ name: user.displayName, email: user.email });
    $('#mname').textContent = user.displayName || 'Your account';
    $('#memail').textContent = user.email || '';
  }
}

const busy = (form, on) => form.querySelectorAll('button,input').forEach((el) => { el.disabled = on; });
const say = (el, text, kind) => { el.textContent = text; el.className = 'msg' + (kind ? ' ' + kind : ''); };

async function finish(form, msg) {
  try { localStorage.setItem(FLAG, '1'); } catch (e) {}
  say(msg, 'Saving your progress…', 'good');
  await syncNow();
  location.href = nextUrl();
}

$('#f-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget, m = $('#lm');
  const email = $('#le').value.trim(), pw = $('#lp').value;
  if (!email || !pw) return say(m, 'Please enter your email and password.', 'err');
  busy(f, true); say(m, 'Logging in…');
  try { await logIn(email, pw); await finish(f, m); }
  catch (err) { say(m, friendly(err), 'err'); busy(f, false); }
});

$('#f-signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget, m = $('#sm');
  const name = $('#sn').value.trim(), email = $('#se').value.trim(), pw = $('#sp').value;
  if (!name) return say(m, 'Please tell us your name.', 'err');
  if (!email) return say(m, 'Please enter your email.', 'err');
  if (pw.length < 8) return say(m, 'Please choose a password of at least 8 characters.', 'err');
  busy(f, true); say(m, 'Creating your account…');
  try { await signUp(name, email, pw); await finish(f, m); }
  catch (err) { say(m, friendly(err), 'err'); busy(f, false); }
});

$('#forgot').addEventListener('click', async () => {
  const m = $('#lm'), email = $('#le').value.trim();
  if (!email) { $('#le').focus(); return say(m, 'Type your email above first, then press this again.', 'err'); }
  try { await resetPassword(email); say(m, `If there is an account for ${email}, a link to set a new password is on its way. Check your inbox and spam folder.`, 'good'); }
  catch (err) { say(m, friendly(err), 'err'); }
});

$('#logout').addEventListener('click', async () => {
  const m = $('#om'), uid = auth.currentUser && auth.currentUser.uid;
  say(m, 'Saving and logging out…');
  try { await syncNow(); } catch (e) {}
  await logOut();
  clearLocal(uid);
  say(m, '');
  tab('login'); show(null);
});

tab(q.get('tab') === 'signup' ? 'signup' : 'login');
const user = await ready();
show(user);
start().catch((e) => console.warn(e));
window.addEventListener('nl-sync', (e) => {
  if (!$('#in').hidden) {
    const s = e.detail.status;
    $('#mstat').textContent = s === 'synced' ? 'Your progress on all eleven courses is saved to this account.' : s === 'syncing' ? 'Saving your progress…' : s === 'offline' ? 'You\'re offline. Your progress will be saved when you reconnect.' : $('#mstat').textContent;
  }
});
void esc;
