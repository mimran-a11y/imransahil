// Accounts, cloud-saved prices and saved formulas (Supabase).
{
const SUPABASE_URL = 'https://sonrpxxhqqkwqnmpqqjx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ClEudQq882aivR6gxWMdGA_6b37nMTY'; // public key, safe in the browser; data is protected by row-level security
const $ = id => document.getElementById(id);
const {fmt, esc, COL} = FF;
let sb = null, user = null, profile = null, recovering = false;
try { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY); } catch (e) { sb = null; }

const msg = (t, kind) => { const m = $('amsg'); m.textContent = t || ''; m.className = 'amsg ' + (kind || ''); };
const formData = f => Object.fromEntries(new FormData(f).entries());
const busy = (f, on) => { const b = f.querySelector('button[type=submit]'); if (b) { b.disabled = on; b.style.opacity = on ? .6 : 1; } };
const friendly = e => {
  const m = (e && e.message) || String(e);
  if (/Invalid login/i.test(m)) return 'Wrong email or password.';
  if (/Email not confirmed/i.test(m)) return 'Please confirm your email first — check your inbox (and spam folder).';
  if (/already registered/i.test(m)) return 'This email already has an account. Try logging in.';
  if (/rate limit/i.test(m)) return 'Too many attempts. Please wait a few minutes and try again.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'No internet connection. Please try again.';
  return m;
};

// ---- tabs
function tab(which) {
  $('tSignup').setAttribute('aria-pressed', which === 'signup');
  $('tLogin').setAttribute('aria-pressed', which === 'login');
  $('fSignup').hidden = which !== 'signup'; $('fLogin').hidden = which !== 'login'; msg('');
}
$('tSignup').addEventListener('click', () => tab('signup'));
$('tLogin').addEventListener('click', () => tab('login'));

// ---- sign up
$('fSignup').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = formData(f);
  if (!d.full_name.trim()) return msg('Please enter your name.', 'err');
  if (!/^\S+@\S+\.\S+$/.test(d.email)) return msg('Please enter a valid email.', 'err');
  if ((d.password || '').length < 8) return msg('Password must be at least 8 characters.', 'err');
  if (!sb) return msg('Sign-up is unavailable right now. Please try again later.', 'err');
  busy(f, true); msg('Creating your account…');
  const { data, error } = await sb.auth.signUp({
    email: d.email.trim(), password: d.password,
    options: { data: { full_name: d.full_name.trim(), phone: d.phone.trim(), farm_name: d.farm_name.trim(), city: d.city.trim(), role: d.role },
               emailRedirectTo: location.origin + location.pathname + '#account' }
  });
  busy(f, false);
  if (error) return msg(friendly(error), 'err');
  if (data.session) { msg('Welcome! Your account is ready.', 'ok'); }
  else { f.reset(); tab('login'); msg('Almost done — we emailed you a link. Open it to confirm your account, then log in.', 'ok'); }
});

// ---- log in / forgot
$('fLogin').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = formData(f);
  if (!sb) return msg('Log-in is unavailable right now.', 'err');
  busy(f, true); msg('Logging in…');
  const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
  busy(f, false);
  if (error) return msg(friendly(error), 'err');
  msg('Logged in.', 'ok'); location.hash = '#saved';
});
$('forgot').addEventListener('click', async () => {
  const email = $('fLogin').email.value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return msg('Type your email above first, then tap "Forgot password?".', 'err');
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname + '#account' });
  msg(error ? friendly(error) : 'If that email has an account, a reset link is on its way.', error ? 'err' : 'ok');
});
$('fReset').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, p = f.password.value;
  if (p.length < 8) return msg('Password must be at least 8 characters.', 'err');
  busy(f, true); const { error } = await sb.auth.updateUser({ password: p }); busy(f, false);
  if (error) return msg(friendly(error), 'err');
  recovering = false; f.reset(); msg('Password updated.', 'ok'); render();
});

// ---- profile
async function loadProfile() {
  const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  profile = data || {};
  const f = $('fProfile');
  for (const k of ['full_name', 'phone', 'farm_name', 'city', 'role', 'birds']) if (f[k]) f[k].value = profile[k] ?? '';
  $('hello').textContent = profile.full_name ? `Salaam, ${profile.full_name.split(' ')[0]}` : 'Your account';
}
$('fProfile').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = formData(f);
  if (!d.full_name.trim()) return msg('Please enter your name.', 'err');
  const row = { id: user.id, full_name: d.full_name.trim(), phone: d.phone.trim(), farm_name: d.farm_name.trim(), city: d.city.trim(), role: d.role,
                birds: d.birds === '' ? null : Math.max(0, parseInt(d.birds, 10) || 0), updated_at: new Date().toISOString() };
  busy(f, true); const { error } = await sb.from('profiles').upsert(row); busy(f, false);
  if (error) return msg(friendly(error), 'err');
  msg('Profile saved.', 'ok'); loadProfile();
});
$('logout').addEventListener('click', async () => { await sb.auth.signOut(); msg('Logged out.', 'ok'); });

// ---- prices sync (cloud copy of the Prices page)
let priceTimer = null, pricesLoaded = false;
FF.onPrices = () => {
  if (!user || !pricesLoaded) return;
  clearTimeout(priceTimer);
  priceTimer = setTimeout(async () => {
    await sb.from('price_lists').upsert({ user_id: user.id, data: FF.getSt().ings, updated_at: new Date().toISOString() });
  }, 800);
};
async function loadPrices() {
  const { data } = await sb.from('price_lists').select('data').eq('user_id', user.id).maybeSingle();
  if (data && data.data && Object.keys(data.data).length) FF.setIngs(data.data);
  else await sb.from('price_lists').upsert({ user_id: user.id, data: FF.getSt().ings }); // first login: keep the prices already entered
  pricesLoaded = true;
}

// ---- saved formulas
$('saveF').addEventListener('click', async () => {
  const L = window._last;
  if (!user) { location.hash = '#account'; msg('Sign up or log in to save formulas.', ''); return; }
  if (!L) return;
  const st = FF.getSt();
  const name = `${L.spec.en.split(' (')[0]} · ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
  const mix = L.used.map(g => ({ id: g.id, name: g.en, pct: +(L.res[g.id] * 100).toFixed(3), price: g.price }));
  const b = $('saveF'); b.disabled = true;
  const { error } = await sb.from('formulas').insert({ name, feed_type: st.type, batch_kg: st.batch, bag_kg: st.bag, cost_per_kg: +L.ck.toFixed(3), mix });
  b.disabled = false;
  $('copied').textContent = error ? 'Could not save — try again' : 'Saved to your account';
});
async function loadSaved() {
  const list = $('savedList');
  if (!user) { $('savedNote').innerHTML = 'Sign in to keep formulas and prices on every device. <a href="#account">Sign up free</a>'; list.innerHTML = ''; return; }
  $('savedNote').textContent = 'Formulas you saved from the Mix page, newest first.';
  list.innerHTML = '<p class="note">Loading…</p>';
  const { data, error } = await sb.from('formulas').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) { list.innerHTML = `<p class="note">${esc(friendly(error))}</p>`; return; }
  if (!data.length) { list.innerHTML = '<p class="note">Nothing saved yet. On the Mix page, tap “Save to my account”.</p>'; return; }
  list.innerHTML = data.map(r => `<div class="card"><h3>${esc(r.name)}</h3>
    <div class="meta">PKR ${fmt(r.cost_per_kg, 2)}/kg · PKR ${fmt(r.cost_per_kg * r.bag_kg)} per ${fmt(r.bag_kg)} kg bag · ${esc(new Date(r.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }))}</div>
    <details><summary>Show mix (${fmt(r.batch_kg)} kg batch)</summary><table><tbody>${(r.mix || []).map(m => `<tr><td><span class="sw" style="background:${COL[m.id] || '#999'}"></span>${esc(m.name)}</td><td class="n">${fmt(m.pct, 2)} %</td><td class="n">${fmt(m.pct / 100 * r.batch_kg, 1)} kg</td></tr>`).join('')}</tbody></table></details>
    <div class="btns"><button class="btn" data-del="${esc(r.id)}">Delete</button></div></div>`).join('');
}
$('savedList').addEventListener('click', async e => {
  const id = e.target.dataset && e.target.dataset.del; if (!id) return;
  if (e.target.dataset.sure !== '1') { e.target.dataset.sure = '1'; e.target.textContent = 'Tap again to delete'; return; }
  await sb.from('formulas').delete().eq('id', id); loadSaved();
});

// ---- admin: sign-up list (the database only returns rows to the admin account)
let isAdmin = false, admRows = [];
const ROLE = { farmer: 'Farmer', feed_mill: 'Feed mill', nutritionist: 'Nutritionist / vet', other: 'Other' };
const dt = v => v ? new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
async function checkAdmin() {
  isAdmin = false;
  if (user) { const { data } = await sb.rpc('is_admin'); isAdmin = data === true; }
  $('navAdmin').hidden = !isAdmin;
  if (location.hash === '#admin') loadAdmin();
}
async function loadAdmin() {
  const note = $('admNote');
  if (!user || !isAdmin) { note.innerHTML = 'This page is only for the app owner. <a href="#account">Log in</a>'; $('admRows').innerHTML = ''; $('admKpis').innerHTML = ''; $('admSplit').innerHTML = ''; return; }
  note.textContent = 'Loading…';
  const { data, error } = await sb.rpc('admin_list_users');
  if (error) { note.textContent = friendly(error); return; }
  admRows = data || [];
  const now = Date.now(), wk = 7 * 864e5;
  const n = admRows.length, week = admRows.filter(r => now - new Date(r.signed_up) < wk).length;
  const active = admRows.filter(r => r.last_sign_in && now - new Date(r.last_sign_in) < wk).length;
  const saved = admRows.filter(r => r.formulas > 0).length;
  note.textContent = `${n} account${n === 1 ? '' : 's'} · newest first. Unconfirmed accounts haven't opened their email link yet.`;
  $('admKpis').innerHTML = [[n, 'Total sign-ups'], [week, 'New this week'], [active, 'Active this week'], [saved, 'Saved a formula']]
    .map(([v, l]) => `<div class="kpi"><b>${fmt(v)}</b><span>${l}</span></div>`).join('');
  $('admKpis').style.gridTemplateColumns = 'repeat(auto-fit,minmax(140px,1fr))';
  const count = key => { const m = {}; for (const r of admRows) { const k = (key(r) || '').trim() || 'Not given'; m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6); };
  const bars = (title, rows) => { const mx = Math.max(1, ...rows.map(r => r[1])); return `<div><h3>${title}</h3>${rows.map(([k, v]) => `<div class="hb"><span>${esc(k)}</span><i style="width:${v / mx * 100}%"></i><b>${v}</b></div>`).join('') || '<p class="note">No data yet</p>'}</div>`; };
  $('admSplit').innerHTML = bars('By city', count(r => r.city ? r.city.replace(/\b\w/g, c => c.toUpperCase()) : '')) + bars('By role', count(r => ROLE[r.role] || r.role));
  drawAdmin();
}
function filtered() {
  const q = $('admQ').value.trim().toLowerCase(), role = $('admRole').value;
  return admRows.filter(r => (!role || r.role === role) && (!q || [r.full_name, r.phone, r.email, r.farm_name, r.city].join(' ').toLowerCase().includes(q)));
}
function drawAdmin() {
  const rows = filtered();
  $('admRows').innerHTML = rows.map(r => `<tr>
    <td><b>${esc(r.full_name || '—')}</b>${r.confirmed ? '' : ' <span class="pill warn">unconfirmed</span>'}</td>
    <td class="nw">${r.phone ? `<a href="https://wa.me/${esc(waNum(r.phone))}" target="_blank" rel="noopener">${esc(r.phone)}</a>` : '—'}</td>
    <td>${esc(r.email)}</td><td>${esc(r.farm_name || '—')}</td><td>${esc(r.city || '—')}</td>
    <td><span class="pill">${esc(ROLE[r.role] || r.role || '—')}</span></td>
    <td class="n">${r.birds != null ? fmt(r.birds) : '—'}</td><td class="n">${fmt(r.formulas)}</td>
    <td class="nw">${dt(r.signed_up)}</td><td class="nw">${dt(r.last_sign_in)}</td></tr>`).join('') || '<tr><td colspan="10">No matching sign-ups.</td></tr>';
}
// Pakistani mobile 03xx… → 923xx… for WhatsApp links
const waNum = p => { let d = String(p).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '92' + d.slice(1); return d; };
$('admQ').addEventListener('input', drawAdmin);
$('admRole').addEventListener('change', drawAdmin);
$('admRefresh').addEventListener('click', loadAdmin);
$('admCsv').addEventListener('click', () => {
  const cols = ['full_name', 'phone', 'email', 'farm_name', 'city', 'role', 'birds', 'formulas', 'signed_up', 'last_sign_in', 'confirmed'];
  const cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const csv = [cols.join(',')].concat(filtered().map(r => cols.map(c => cell(r[c])).join(','))).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = `feed-signups-${new Date().toLocaleDateString('en-CA')}.csv`; document.body.appendChild(a); a.click(); a.remove();
});

// ---- render by state
function render() {
  const nav = $('navAcct');
  nav.firstChild.textContent = user ? 'Account' : 'Sign up';
  $('fReset').hidden = !recovering;
  $('acctOut').hidden = !!user || recovering;
  $('acctIn').hidden = !user || recovering;
  if (user) $('acctEmail').textContent = 'Signed in as ' + user.email;
  $('saveF').textContent = user ? 'Save to my account' : 'Sign up to save';
}
FF.onRoute = r => { if (r === 'saved') loadSaved(); if (r === 'admin') loadAdmin(); };

if (sb) {
  sb.auth.onAuthStateChange((event, session) => {
    const was = user && user.id; user = session ? session.user : null;
    if (event === 'PASSWORD_RECOVERY') { recovering = true; location.hash = '#account'; }
    render();
    if (user && user.id !== was) { setTimeout(() => { loadProfile(); loadPrices(); checkAdmin(); if (location.hash === '#saved') loadSaved(); }, 0); }
    if (!user) { profile = null; pricesLoaded = false; isAdmin = false; $('navAdmin').hidden = true; if (location.hash === '#saved') loadSaved(); if (location.hash === '#admin') loadAdmin(); }
  });
}
render();
if (location.hash === '#saved') loadSaved();
if (location.hash === '#admin') loadAdmin();
}
