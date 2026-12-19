// Shared front-end helpers: API calls, session, header, time and money formatting, countdowns.
const TOKEN_KEY = 'mazroof_token';
const App = {
  token() { try { return localStorage.getItem(TOKEN_KEY); } catch (e) { return null; } },
  setToken(t) { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch (e) { /* ignore */ } },
  serverOffset: 0,   // server time - browser time (countdowns use the server clock, FR13.10)

  async api(path, { method = 'GET', body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (App.token()) headers.Authorization = `Bearer ${App.token()}`;
    let res;
    try { res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
    catch (e) { throw Object.assign(new Error('تعذر الاتصال بالخادم، تحقق من الإنترنت'), { code: 'NETWORK' }); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'حدث خطأ'), { status: res.status, code: data.code });
    return data;
  },

  async session() {
    if (!App.token()) return { signedIn: false };
    const s = await App.api('/session').catch(() => ({ signedIn: false }));
    if (!s.signedIn) App.setToken(null);
    return s;
  },

  async syncClock() {
    try { const { now } = await App.api('/time'); App.serverOffset = new Date(now) - Date.now(); } catch (e) { /* keep 0 */ }
  },
  now() { return Date.now() + App.serverOffset; },

  // ---------- formatting (Arabic, Cairo time, FR13.8) ----------
  money(v) { return v === null || v === undefined ? '—' : `${Number(v).toLocaleString('ar-EG')} جنيه`; },
  num(v) { return v === null || v === undefined ? '—' : Number(v).toLocaleString('ar-EG'); },
  date(v) { return v ? new Date(v).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' }) : '—'; },
  duration(ms) {
    if (ms <= 0) return 'انتهى المزاد';
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const two = (n) => String(n).padStart(2, '0');
    return (d ? `${d.toLocaleString('ar-EG')} يوم ` : '') + `${two(h)}:${two(m)}:${two(sec)}`.replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[x]);
  },
  statusLabel(s) { return { open: 'مفتوح', scheduled: 'لم يبدأ', ended: 'انتهى', draft: 'مسودة', none: 'بدون مزاد', won: 'فزت', not_won: 'لم تفز' }[s] || s; },
  esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  param(name) { return new URLSearchParams(location.search).get(name); },
  msg(el, text, kind = 'error') { el.innerHTML = text ? `<div class="msg ${kind}">${App.esc(text)}</div>` : ''; },

  // live countdowns: <span data-end="ISO"> ... switches to "انتهى المزاد" at zero without reload (FR13.9-13.11)
  startCountdowns(onEnded) {
    const tick = () => {
      document.querySelectorAll('[data-end]').forEach((el) => {
        const left = new Date(el.dataset.end) - App.now();
        el.textContent = App.duration(left);
        if (left <= 0 && !el.classList.contains('ended')) {
          el.classList.add('ended');
          if (onEnded) onEnded(el);
        }
      });
    };
    tick(); return setInterval(tick, 1000);
  },

  // ---------- header (FR21.3, FR6.2) ----------
  async header({ admin = false } = {}) {
    const s = await App.session();
    const h = document.createElement('header');
    h.className = 'site-header';
    let nav;
    if (s.signedIn && s.user.role === 'admin') {
      nav = `<a href="/admin/">لوحة التحكم</a><a href="/">الموقع</a><span class="phone">${App.esc(s.user.username)}</span><button id="signout">تسجيل الخروج</button>`;
    } else if (s.signedIn) {
      nav = `<a href="/my-bids">مزايداتي</a><span class="phone">${App.esc(s.user.phone)}</span><button id="signout">تسجيل الخروج</button>`;
    } else {
      nav = `<a class="cta" href="/signin">تسجيل الدخول</a>`;
    }
    h.innerHTML = `<div class="container"><a class="brand" href="${admin ? '/admin/' : '/'}"><span class="brand-mark">🚗</span><span>Mazroof Cars<small>${admin ? 'لوحة تحكم المسؤول' : 'مزادات السيارات المتضررة'}</small></span></a><nav class="nav">${nav}</nav></div>`;
    document.body.prepend(h);
    const so = h.querySelector('#signout');
    if (so) so.onclick = async () => { await App.api('/auth/sign-out', { method: 'DELETE' }).catch(() => {}); App.setToken(null); location.href = admin ? '/admin/login' : '/'; };
    return s;
  },
  footer() {
    const f = document.createElement('footer');
    f.className = 'site-footer';
    f.textContent = 'Mazroof Cars · مشروع CSE251 · مزاد بالظرف المغلق: لا أحد يرى مبالغ الآخرين';
    document.body.append(f);
  },
};
