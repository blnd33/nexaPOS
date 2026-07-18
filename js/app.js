/* =====================================================================
   NEXA — Application core: Store (analytics), Router, Chrome, Auth
   ===================================================================== */

/* ---------------- Store: cached data + analytics ---------------- */
const Store = (() => {
  let cache = {};
  const get = async (s) => { if (!cache[s]) cache[s] = await DB.all(s); return cache[s]; };
  return {
    bust() { cache = {}; },
    products: () => get('products'),
    categories: () => get('categories'),
    sales: () => get('sales'),
    customers: () => get('customers'),
    suppliers: () => get('suppliers'),
    async metrics() {
      const sales = await get('sales');
      const products = await get('products');
      const expenses = await DB.all('expenses');
      const now = new Date();
      const isSale = (s) => s.type !== 'refund'; // refunds net into money totals but aren't "orders"
      const todays = sales.filter((s) => UI.isToday(s.ts));
      const todaySales = todays.reduce((a, s) => a + s.total, 0);   // net of refunds
      const todayProfit = todays.reduce((a, s) => a + s.profit, 0); // net of refunds
      const todayExpense = expenses.filter((e) => UI.isToday(e.ts)).reduce((a, e) => a + e.amount, 0);

      // Cash drawer is a per-day concept: opening float + today's cash in − today's cash out
      const drawer = await DB.setting('drawer') || { opening: 0 };
      const cashSales = todays.filter((s) => s.pay === 'Cash').reduce((a, s) => a + s.total, 0);
      const cashExp = expenses.filter((e) => e.pay === 'Cash' && UI.isToday(e.ts)).reduce((a, e) => a + e.amount, 0);

      // last 7 days
      const last7 = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now); d.setDate(d.getDate() - i);
        const key = UI.dayKey(d.getTime());
        const total = sales.filter((s) => UI.dayKey(s.ts) === key).reduce((a, s) => a + s.total, 0);
        last7.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), total });
      }

      // this month
      const inMonth = (t) => new Date(t).getMonth() === now.getMonth() && new Date(t).getFullYear() === now.getFullYear();
      const mSales = sales.filter((s) => inMonth(s.ts)).reduce((a, s) => a + s.total, 0);
      const mCost = sales.filter((s) => inMonth(s.ts)).reduce((a, s) => a + (s.cost || 0), 0);
      const mExpense = expenses.filter((e) => inMonth(e.ts)).reduce((a, e) => a + e.amount, 0);

      // top products
      const q = {}; sales.forEach((s) => s.items.forEach((i) => q[i.name] = (q[i.name] || 0) + i.qty));
      const topProducts = Object.entries(q).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 6);

      // cashiers — total nets refunds, but the order count only counts real sales
      const cby = {}; sales.forEach((s) => { cby[s.cashier] = cby[s.cashier] || { count: 0, total: 0 }; if (isSale(s)) cby[s.cashier].count++; cby[s.cashier].total += s.total; });
      const cashiers = Object.entries(cby).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.total - a.total).slice(0, 4);

      return {
        todaySales, todayProfit, todayExpense, todayCount: todays.filter(isSale).length,
        cashDrawer: (drawer.opening || 0) + cashSales - cashExp,
        totalOrders: sales.filter(isSale).length, totalRevenue: sales.reduce((a, s) => a + s.total, 0),
        invValue: products.reduce((a, p) => a + p.cost * p.stock, 0),
        lowStock: products.filter((p) => p.stock <= (p.minStock || 0)),
        marginTxt: todaySales ? (todayProfit / todaySales * 100).toFixed(0) + '% margin' : '—',
        last7, mSales, mCost, mExpense,
        topProducts, cashiers,
        recent: [...sales].sort((a, b) => b.ts - a.ts).slice(0, 6)
      };
    }
  };
})();
window.Store = Store;

/* ---------------- Navigation config ---------------- */
const NAV = [
  { group: 'Main' },
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'pos', label: 'POS Checkout', icon: '🛒' },
  { group: 'Catalog' },
  { id: 'products', label: 'Products', icon: '📦' },
  { id: 'inventory', label: 'Inventory', icon: '🗃️' },
  { id: 'barcode', label: 'Barcode', icon: '🏷️' },
  { group: 'Finance' },
  { id: 'finance', label: 'Financial Center', icon: '💰' },
  { id: 'expenses', label: 'Expenses', icon: '🧾' },
  { id: 'invoices', label: 'Invoices', icon: '📄' },
  { id: 'reports', label: 'Reports', icon: '📈' },
  { group: 'People' },
  { id: 'customers', label: 'Customers', icon: '👥' },
  { id: 'suppliers', label: 'Suppliers', icon: '🏭' },
  { id: 'users', label: 'Users & Roles', icon: '🔐' },
  { group: 'System' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
  { id: 'backup', label: 'Backup & Restore', icon: '💾' },
  { id: 'offline', label: 'Offline Status', icon: '📡' }
];
const TITLES = Object.fromEntries(NAV.filter((n) => n.id).map((n) => [n.id, n.label]));
const ALL_ROUTES = NAV.filter((n) => n.id).map((n) => n.id);

/* ---------------- Access control ----------------
   Single source of truth for what each role can open. '*' = every module.
   `offline` is available to everyone (it's just device/connection status).
   READONLY lists modules a role may view but not modify (write buttons hidden). */
const ACCESS = {
  'Super Admin': '*',
  'Admin': '*',
  'Manager': ['dashboard', 'pos', 'products', 'inventory', 'barcode', 'finance', 'expenses', 'invoices', 'reports', 'customers', 'suppliers', 'offline'],
  'Cashier': ['pos', 'products', 'customers', 'invoices', 'offline'],
  'Accountant': ['dashboard', 'finance', 'expenses', 'invoices', 'reports', 'customers', 'suppliers', 'offline'],
  'Inventory Staff': ['dashboard', 'products', 'inventory', 'barcode', 'suppliers', 'offline']
};
const READONLY = {
  'Cashier': ['products']
};

/* ---------------- App core ---------------- */
const App = {
  user: null,
  lang: 'en',

  async init() {
    await Seed.run();
    const cur = await DB.setting('currency'); UI.setCurrency(cur || 'USD');
    const fx = await DB.setting('fxRate'); UI.setRate(fx || 1320);
    const lang = await DB.setting('lang'); if (lang) this.applyLangSetting(lang);
    const theme = await DB.setting('theme'); if (theme) document.documentElement.setAttribute('data-theme', theme);
    this.registerSW();
    this.watchConnection();
    this.installTranslateObserver();

    // Splash then login
    setTimeout(() => {
      const sp = document.getElementById('splash');
      sp.style.opacity = '0'; setTimeout(() => sp.remove(), 500);
      this.showLogin();
    }, 1600);
  },

  showLogin() {
    document.getElementById('app').classList.add('hide');
    const el = document.getElementById('login');
    el.classList.remove('hide');
    const FEATURES = [
      ['#FF8A3D', 'Works with zero internet — never stops selling'],
      ['#FFB23D', 'Fast checkout, barcode scanning & receipt printing'],
      ['#4F9BFF', 'Full inventory, finance & reports in one place'],
      ['#3FD8FF', 'Data stored safely on your device']
    ];
    el.innerHTML = `
      <div class="login">
        <div class="hero">
          <div class="brand-lg">
            <div class="nexa-badge"><img src="assets/nexa-mark-gradient.svg" alt="Nexa"></div>
            <div><div class="wordmark">Nexa</div><div class="wordmark-sub">POS &amp; BUSINESS OS</div></div>
          </div>
          <div class="tagline">Your business, <span>fully in control</span> — even offline.</div>
          <div class="feats">
            ${FEATURES.map(([c, label]) => `<div class="feat"><span class="fi"><i style="background:${c}"></i></span>${label}</div>`).join('')}
          </div>
        </div>
        <div class="panel"><div class="box">
          <h2>Welcome back 👋</h2><p class="lead">Sign in to your Nexa workspace.</p>
          <div class="form-label" style="margin-top:32px">SELECT USER</div>
          <div class="user-pick" id="userPick"></div>
          <div class="field"><label>PIN</label><input class="input" id="pinIn" type="password" maxlength="6" placeholder="Enter PIN" value=""></div>
          <button class="btn primary block lg" id="loginBtn" style="margin-top:20px;padding:16px;font-size:16px">Sign In →</button>
          <p class="tiny" style="margin-top:18px;text-align:center;color:#9AA2B3">Demo PINs — Owner: 1234 · Manager: 2222 · Cashier: 3333</p>
        </div></div>
      </div>`;

    DB.all('users').then((users) => {
      const pick = document.getElementById('userPick');
      let selected = users.find((u) => u.active) || users[0];
      const paint = () => pick.innerHTML = users.filter((u) => u.active).map((u) => `
        <div class="user-card ${u.id === selected.id ? 'active' : ''}" data-u="${u.id}">
          <div class="u-name">${UI.esc(u.name)}</div><div class="u-role">${UI.esc(u.role)}</div>
        </div>`).join('');
      paint();
      pick.addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (!b) return; selected = users.find((u) => u.id === b.dataset.u); paint(); });
      const login = () => {
        const pin = document.getElementById('pinIn').value;
        if (pin && pin !== selected.pin) return UI.toast('Incorrect PIN', 'err');
        this.user = selected;
        DB.put('logs', { id: UI.uid('log'), ts: Date.now(), user: selected.name, type: 'login', action: 'signed in' });
        this.enterApp();
      };
      document.getElementById('loginBtn').onclick = login;
      document.getElementById('pinIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') login(); });
    });
  },

  enterApp() {
    document.getElementById('login').classList.add('hide');
    document.getElementById('app').classList.remove('hide');
    this.renderChrome();
    const current = location.hash.replace('#/', '').split('?')[0];
    const target = '#/' + this.homeRoute();
    // Land on the user's first permitted module; re-route even if the hash
    // already points there (setting the same hash won't fire hashchange).
    if (!current || !this.can(current)) { if (location.hash === target) this.route(); else location.hash = target; }
    else this.route();
    if (!this._hashBound) { window.addEventListener('hashchange', () => this.route()); this._hashBound = true; }
    UI.toast('Welcome, ' + this.user.name.split(' ')[0] + '!');
  },

  renderChrome() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <aside class="sidebar" id="sidebar">
        <div class="brand">
          <div class="nexa-badge"><img src="assets/nexa-mark-gradient.svg" alt=""></div>
          <div><div class="wordmark">Nexa</div><div class="wordmark-sub">BUSINESS OS</div></div>
        </div>
        <nav id="nav"></nav>
        <div style="margin-top:auto;padding:12px 8px">
          <div class="row" style="gap:10px;padding:10px;background:rgba(255,255,255,.05);border-radius:12px">
            <div class="avatar" style="width:34px;height:34px;font-size:12px">${this.user.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div>
            <div class="grow"><div style="color:#fff;font-weight:600;font-size:13px">${UI.esc(this.user.name)}</div><div class="tiny" style="color:#7D90B3">${UI.esc(this.user.role)}</div></div>
            <button class="icon-btn" id="logout" title="Sign out" style="background:transparent;border:none;color:#7D90B3">⎋</button>
          </div>
        </div>
      </aside>
      <div class="backdrop" id="backdrop"></div>
      <div class="main">
        <header class="topbar">
          <button class="icon-btn menu-toggle" id="menuBtn">☰</button>
          <div class="page-title" id="pageTitle">Dashboard</div>
          <div class="search"><span>🔎</span><input id="globalSearch" placeholder="Search products, invoices, customers…"></div>
          <span class="status-chip ${navigator.onLine ? '' : 'offline'}" id="netChip"><span class="dot"></span>${navigator.onLine ? 'Online' : 'Offline'}</span>
          <button class="icon-btn" id="langBtn" title="Language">🌐</button>
          <button class="icon-btn" id="themeBtn" title="Toggle theme">🌓</button>
          ${this.can('pos') ? '<a class="btn primary" href="#/pos">＋ Sale</a>' : ''}
        </header>
        <div class="content" id="content"></div>
      </div>`;

    // nav — only modules this role can open; group headers with no visible items are dropped
    const nav = document.getElementById('nav');
    let html = '', pendingGroup = null;
    for (const n of NAV) {
      if (n.group) { pendingGroup = n.group; continue; }
      if (!this.can(n.id)) continue;
      if (pendingGroup) { html += `<div class="nav-group">${pendingGroup}</div>`; pendingGroup = null; }
      html += `<a class="nav-item" data-route="${n.id}" href="#/${n.id}"><span class="ni">${n.icon}</span>${n.label}${n.id === 'offline' ? '<span class="dot" style="margin-left:auto;background:var(--green)"></span>' : ''}</a>`;
    }
    nav.innerHTML = html;

    document.getElementById('logout').onclick = () => UI.confirm('Sign out of Nexa?', () => { this.user = null; this.showLogin(); });
    document.getElementById('themeBtn').onclick = () => this.setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    document.getElementById('langBtn').onclick = (e) => { e.stopPropagation(); this.showLangMenu(e.currentTarget); };
    document.getElementById('menuBtn').onclick = () => { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('backdrop').classList.toggle('show'); };
    document.getElementById('backdrop').onclick = () => { document.getElementById('sidebar').classList.remove('open'); document.getElementById('backdrop').classList.remove('show'); };
    const gs = document.getElementById('globalSearch');
    gs.addEventListener('keydown', (e) => { if (e.key === 'Enter' && gs.value.trim()) { location.hash = '#/products'; } });
    this.translate(app);
  },

  async route() {
    let id = (location.hash.replace('#/', '') || this.homeRoute()).split('?')[0];
    // Access guard: block direct-URL access to modules this role can't open.
    if (!this.can(id)) {
      const content = document.getElementById('content');
      if (content) content.innerHTML = `<div class="card" style="max-width:520px;margin:40px auto;text-align:center;padding:40px">
        <div style="font-size:40px">🔒</div>
        <h2 style="margin-top:12px">No access</h2>
        <p class="muted" style="margin-top:8px">Your role (<b>${UI.esc(this.user.role)}</b>) doesn't have permission to open <b>${UI.esc(TITLES[id] || id)}</b>.</p>
        <a class="btn primary" style="margin-top:18px" href="#/${this.homeRoute()}">Go to ${TITLES[this.homeRoute()] || 'home'}</a></div>`;
      document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
      const t = document.getElementById('pageTitle'); if (t) t.textContent = 'No access';
      return;
    }
    const view = Views[id] || Views.dashboard;
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.route === id));
    const title = document.getElementById('pageTitle'); if (title) title.textContent = TITLES[id] || 'Dashboard';
    if (title) this.translate(title);
    // POS gets full-bleed content
    const content = document.getElementById('content');
    content.style.padding = id === 'pos' ? '0' : '';
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('backdrop').classList.remove('show');
    try { await view(content); } catch (e) { console.error(e); content.innerHTML = `<div class="card">⚠ Error loading page: ${e.message}</div>`; }
    this.translate(content);
    window.scrollTo(0, 0);
  },

  nav(id) { location.hash = '#/' + id; },

  /* ---- permission helpers ---- */
  can(id) {
    if (!this.user) return false;
    const a = ACCESS[this.user.role];
    return a === '*' || (a && a.includes(id));
  },
  canEdit(id) {
    if (!this.can(id)) return false;
    const ro = READONLY[this.user.role];
    return !(ro && ro.includes(id));
  },
  homeRoute() { return ALL_ROUTES.find((id) => this.can(id)) || 'offline'; },

  /* Re-price the whole database into another currency.
     Every monetary field is rewritten and rounded to the target currency's
     precision, so history, debts and reports all stay consistent with the
     prices the cashier now sees. */
  async convertAllAmounts(factor, toCode) {
    const r = (v) => UI.roundTo((Number(v) || 0) * factor, toCode);

    const products = await DB.all('products');
    products.forEach((p) => { p.cost = r(p.cost); p.price = r(p.price); p.wholesale = r(p.wholesale); });
    await DB.bulk('products', products);

    const sales = await DB.all('sales');
    sales.forEach((s) => {
      ['subtotal', 'discount', 'tax', 'total', 'cost', 'profit'].forEach((k) => { if (s[k] != null) s[k] = r(s[k]); });
      (s.items || []).forEach((i) => { i.price = r(i.price); i.cost = r(i.cost); });
    });
    await DB.bulk('sales', sales);

    const expenses = await DB.all('expenses');
    expenses.forEach((e) => { e.amount = r(e.amount); });
    await DB.bulk('expenses', expenses);

    const customers = await DB.all('customers');
    customers.forEach((c) => { c.debt = r(c.debt); });
    await DB.bulk('customers', customers);

    const suppliers = await DB.all('suppliers');
    suppliers.forEach((s) => { s.debt = r(s.debt); });
    await DB.bulk('suppliers', suppliers);

    const payments = await DB.all('payments');
    payments.forEach((p) => { p.amount = r(p.amount); });
    await DB.bulk('payments', payments);

    const drawer = await DB.setting('drawer');
    if (drawer) await DB.setting('drawer', { ...drawer, opening: r(drawer.opening) });

    Store.bust();
  },

  setTheme(t) { document.documentElement.setAttribute('data-theme', t); DB.setting('theme', t); const c = document.querySelector('meta[name=theme-color]'); if (c) c.content = t === 'dark' ? '#070D1A' : '#0C1526'; },
  // Set document direction/lang without re-rendering (used at startup).
  applyLangSetting(l) {
    this.lang = l;
    const rtl = l === 'ar' || l === 'ku';
    document.documentElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', l);
  },
  // Translate a freshly-rendered subtree into the active language (Arabic only for now).
  translate(node) { if (this.lang === 'ar') window.translateTree(node || document.body, 'ar'); },
  // Catch every in-place re-render (POS cart, settings tabs, modals, toasts) so
  // they get translated too. Idempotent: translated Arabic no longer matches an
  // English key, and we only observe childList (not characterData) so no loop.
  installTranslateObserver() {
    if (this._mo) return;
    this._mo = new MutationObserver((muts) => {
      if (this.lang !== 'ar') return;
      for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) window.translateTree(n, 'ar'); });
    });
    this._mo.observe(document.body, { childList: true, subtree: true });
  },
  // Language dropdown anchored under the top-bar globe button.
  showLangMenu(anchor) {
    document.querySelectorAll('.lang-menu').forEach((m) => m.remove()); // toggle closed if already open
    if (anchor.dataset.open === '1') { anchor.dataset.open = '0'; return; }
    anchor.dataset.open = '1';

    const LANGS = [['en', 'English'], ['ar', 'العربية'], ['ku', 'کوردی']];
    const menu = document.createElement('div');
    menu.className = 'lang-menu';
    menu.innerHTML = LANGS.map(([c, label]) =>
      `<div class="lang-opt ${this.lang === c ? 'active' : ''}" data-l="${c}">${label}${this.lang === c ? ' ✓' : ''}</div>`).join('');
    document.body.appendChild(menu);

    const r = anchor.getBoundingClientRect();
    menu.style.top = `${r.bottom + 6}px`;
    // keep the 170px-wide menu on screen, right-aligned to the button
    menu.style.left = `${Math.max(8, Math.min(r.right - 170, window.innerWidth - 178))}px`;

    const close = () => { menu.remove(); anchor.dataset.open = '0'; document.removeEventListener('click', onDoc); };
    const onDoc = (e) => { if (!menu.contains(e.target) && e.target !== anchor) close(); };
    setTimeout(() => document.addEventListener('click', onDoc), 0);
    menu.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-l]'); if (!opt) return;
      close();
      if (opt.dataset.l !== this.lang) this.setLang(opt.dataset.l);
    });
  },

  setLang(l) {
    this.applyLangSetting(l);
    DB.setting('lang', l);
    // Re-render chrome + current view from the English templates, then translate.
    if (this.user) { this.renderChrome(); this.route(); }
    UI.toast(l === 'ar' ? 'تم تفعيل اللغة العربية' : l === 'ku' ? 'کوردی (RTL) — ژمارەیەک دەق هێشتا بە ئینگلیزییە' : 'Language set to English', 'info');
  },

  watchConnection() {
    const upd = () => {
      const chip = document.getElementById('netChip');
      if (chip) { chip.classList.toggle('offline', !navigator.onLine); chip.innerHTML = `<span class="dot"></span>${navigator.onLine ? 'Online' : 'Offline'}`; }
      UI.toast(navigator.onLine ? 'Back online — cloud sync available' : 'Offline mode — you can keep selling', navigator.onLine ? 'ok' : 'warn');
    };
    window.addEventListener('online', upd); window.addEventListener('offline', upd);
  },

  registerSW() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('service-worker.js').catch((e) => console.warn('SW failed', e));
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__deferredPrompt = e; });
  }
};
window.App = App;

document.addEventListener('DOMContentLoaded', () => App.init());
