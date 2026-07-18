/* =====================================================================
   NEXA — Views: Users & Permissions, Settings, Backup/Restore, Offline
   ===================================================================== */

// Human-readable module list a role can access — derived from the real ACCESS
// map in app.js, so what's shown here is exactly what's enforced.
function roleModules(role) {
  const a = ACCESS[role];
  if (a === '*') return ['All modules', 'User management', 'Settings', 'Delete records'];
  return (a || []).map((id) => TITLES[id] || id);
}
const ROLES = () => Object.keys(ACCESS);

/* ------------------------------ USERS ------------------------------ */
Views.users = async (root) => {
  const users = await DB.all('users');
  const logs = (await DB.all('logs')).sort((a, b) => b.ts - a.ts).slice(0, 12);

  root.innerHTML = `
    <div class="page-head"><div><h1>Users & Permissions</h1><div class="sub">${users.length} users · role-based access control</div></div>
      <button class="btn primary" id="addU">＋ Add User</button></div>
    <div class="grid" style="grid-template-columns:1.5fr 1fr">
      <div class="card pad0"><div class="card-head" style="padding:18px 20px 4px"><h3>Team Members</h3></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>User</th><th>Role</th><th>PIN</th><th>Status</th><th></th></tr></thead>
        <tbody>${users.map((u) => `<tr><td><div class="row"><div class="avatar" style="width:34px;height:34px;font-size:12px">${u.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div><div><b>${UI.esc(u.name)}</b><div class="tiny muted">${UI.esc(u.email || '')}</div></div></div></td>
          <td><span class="badge blue">${UI.esc(u.role)}</span></td><td class="mono">••••</td>
          <td>${u.active ? '<span class="badge green">Active</span>' : '<span class="badge gray">Disabled</span>'}</td>
          <td><button class="btn sm ghost" data-edit="${u.id}">Edit</button></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><div class="card-head"><h3>Roles & Permissions</h3></div>
        ${ROLES().map((role) => `<div style="margin-bottom:14px"><b class="tiny" style="text-transform:uppercase;letter-spacing:.04em;color:var(--primary)">${role}</b>
          <div class="row wrap" style="gap:6px;margin-top:6px">${roleModules(role).map((p) => `<span class="badge gray">${p}</span>`).join('')}</div></div>`).join('')}</div>
    </div>
    <div class="card" style="margin-top:18px"><div class="card-head"><h3>Activity & Login Log</h3></div>
      ${logs.length ? logs.map((l) => `<div class="list-item"><span>${l.type === 'login' ? '🔑' : '📝'}</span><div class="grow"><b>${UI.esc(l.user)}</b> <span class="muted">${UI.esc(l.action)}</span></div><span class="tiny muted">${UI.fmtDT(l.ts)}</span></div>`).join('')
        : '<div class="muted">Activity will appear here as your team uses Nexa.</div>'}</div>`;

  root.querySelector('#addU').onclick = () => userForm(root, null);
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => userForm(root, users.find((u) => u.id === b.dataset.edit)));
};

function userForm(root, u) {
  const isNew = !u; u = u || { active: true, role: 'Cashier' };
  UI.modal({
    title: isNew ? 'Add User' : 'Edit User',
    body: `<div class="form-grid">
      <div class="field full"><label>Full name *</label><input class="input" id="u_name" value="${UI.esc(u.name || '')}"></div>
      <div class="field"><label>Email</label><input class="input" id="u_email" value="${UI.esc(u.email || '')}"></div>
      <div class="field"><label>Login PIN</label><input class="input mono" id="u_pin" maxlength="6" value="${UI.esc(u.pin || '')}"></div>
      <div class="field"><label>Role</label><select class="select" id="u_role">${ROLES().map((r) => `<option ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
      <div class="field"><label>Status</label><select class="select" id="u_active"><option value="1" ${u.active ? 'selected' : ''}>Active</option><option value="0" ${!u.active ? 'selected' : ''}>Disabled</option></select></div>
    </div>`,
    footer: `${isNew ? '' : '<button class="btn danger" id="u_del" style="margin-right:auto">Delete</button>'}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="u_ok">Save</button>`
  });
  document.getElementById('u_ok').onclick = async () => {
    const name = document.getElementById('u_name').value.trim(); if (!name) return UI.toast('Name required', 'err');
    await DB.put('users', { id: u.id || UI.uid('u'), name, email: document.getElementById('u_email').value, pin: document.getElementById('u_pin').value || '0000', role: document.getElementById('u_role').value, active: document.getElementById('u_active').value === '1' });
    UI.close(); UI.toast('User saved'); Views.users(root);
  };
  const del = document.getElementById('u_del');
  if (del) del.onclick = () => UI.confirm('Delete user "' + u.name + '"?', async () => { await DB.del('users', u.id); UI.close(); UI.toast('Deleted', 'info'); Views.users(root); }, { danger: true });
}

/* ------------------------------ SETTINGS ------------------------------ */
Views.settings = async (root, initialTab = 'store') => {
  const store = await DB.setting('store') || {};
  const theme = document.documentElement.getAttribute('data-theme') || 'light';
  root.innerHTML = `
    <div class="page-head"><div><h1>Settings</h1><div class="sub">Configure Nexa for your business</div></div></div>
    <div class="tabs" id="setTabs">
      <div class="tab active" data-t="store">Store</div><div class="tab" data-t="currency">Currency</div>
      <div class="tab" data-t="receipt">Receipt & Invoice</div>
      <div class="tab" data-t="app">Appearance & Language</div><div class="tab" data-t="data">Data & Offline</div></div>
    <div id="setBody"></div>`;

  const b = root.querySelector('#setBody');
  const panels = {
    store: () => `<div class="card" style="max-width:640px"><div class="form-grid">
        <div class="field full"><label>Store name</label><input class="input" id="st_name" value="${UI.esc(store.name || '')}"></div>
        <div class="field"><label>Phone</label><input class="input mono" id="st_phone" value="${UI.esc(store.phone || '')}"></div>
        <div class="field full"><label>Address</label><input class="input" id="st_addr" value="${UI.esc(store.address || '')}"></div>
      </div><button class="btn primary" id="st_save">Save Store Info</button></div>`,

    currency: () => {
      const cur = UI.currency();
      const list = Object.values(UI.currencies());
      return `<div class="card" style="max-width:640px">
        <div class="section-title">Selling currency</div>
        <p class="muted tiny" style="margin-top:-6px;margin-bottom:12px">All prices, receipts and reports use this currency.</p>
        <div class="role-pick" id="curPick">
          ${list.map((c) => `<div class="role-btn ${c.code === cur.code ? 'active' : ''}" data-cur="${c.code}">
            <div style="font-size:20px;font-family:var(--font-display)">${c.symbol}</div>
            <div style="margin-top:4px">${c.code} — ${c.name}</div></div>`).join('')}
        </div>

        <div class="section-title" style="margin-top:22px">Exchange rate</div>
        <div class="row" style="gap:10px;align-items:center">
          <span class="mono" style="font-weight:700">1 USD =</span>
          <input class="input mono" id="fxRate" type="number" min="1" step="1" value="${UI.rate()}" style="max-width:160px">
          <span class="mono" style="font-weight:700">د.ع</span>
        </div>
        <p class="tiny muted" style="margin-top:8px">Used when converting your existing prices between currencies. Default is the Central Bank of Iraq official rate.</p>

        <div class="card" style="background:var(--surface-2);margin-top:20px;box-shadow:none">
          <div class="section-title" style="margin:0 0 8px">Preview</div>
          <div class="kv"><span class="k">Example price</span><b class="v mono" id="curPreview">${UI.money(cur.code === 'IQD' ? 1500 : 1.25)}</b></div>
          <div class="kv"><span class="k">Decimals</span><b class="v mono">${cur.decimals}</b></div>
        </div>
        <p class="tiny muted" style="margin-top:14px">The Iraqi dinar is sold in whole numbers — Nexa hides decimals and offers 250 / 500 / 1,000 / 5,000 / 10,000 / 25,000 / 50,000 quick-cash keys at checkout.</p>
      </div>`;
    },
    receipt: () => `<div class="card" style="max-width:640px"><div class="field"><label>Receipt footer message</label><textarea class="input" id="rc_footer">${UI.esc(store.footer || 'Thank you!')}</textarea></div>
        <div class="form-grid"><div class="field"><label class="row" style="gap:8px"><input type="checkbox" checked> Show logo</label></div>
        <div class="field"><label class="row" style="gap:8px"><input type="checkbox" checked> Show barcode/QR</label></div>
        <div class="field"><label>Default printer</label><select class="select"><option>Thermal 80mm</option><option>Thermal 58mm</option><option>A4 (Laser/Inkjet)</option></select></div>
        <div class="field"><label>Copies</label><input class="input mono" type="number" value="1"></div></div>
        <button class="btn primary" id="rc_save">Save Receipt Settings</button></div>`,
    app: () => `<div class="card" style="max-width:640px"><div class="section-title">Theme</div>
        <div class="role-pick"><div class="role-btn ${theme === 'light' ? 'active' : ''}" data-theme="light">☀️ Light</div><div class="role-btn ${theme === 'dark' ? 'active' : ''}" data-theme="dark">🌙 Dark</div></div>
        <div class="section-title" style="margin-top:18px">Language & Direction</div>
        <div class="role-pick" style="grid-template-columns:1fr 1fr 1fr"><div class="role-btn ${App.lang === 'en' ? 'active' : ''}" data-lang="en">English</div><div class="role-btn ${App.lang === 'ar' ? 'active' : ''}" data-lang="ar">العربية</div><div class="role-btn ${App.lang === 'ku' ? 'active' : ''}" data-lang="ku">کوردی</div></div>
        <p class="tiny muted" style="margin-top:10px">Arabic switches the interface to full RTL with Arabic text (Cairo font). Kurdish flips to RTL layout; its translation is coming in a later update.</p></div>`,
    data: () => `<div class="grid" style="grid-template-columns:1fr 1fr;max-width:840px">
        <div class="card"><h3>💾 Backup & Restore</h3><p class="muted tiny">Export all local data to a file, or restore from one.</p>
          <a class="btn primary block" href="#/backup" style="margin-top:12px">Open Backup Center</a></div>
        <div class="card"><h3>📡 Offline Database</h3><p class="muted tiny">Nexa stores everything in your browser (IndexedDB). Manage local storage here.</p>
          <a class="btn ghost block" href="#/offline" style="margin-top:12px">Offline & Storage Status</a></div></div>`
  };
  const render = (t) => {
    b.innerHTML = panels[t]();
    const bind = {
      store: () => root.querySelector('#st_save').onclick = async () => {
        Object.assign(store, { name: st_name.value, phone: st_phone.value, address: st_addr.value });
        await DB.setting('store', store);
        UI.toast('Store info saved');
      },
      currency: () => {
        const rateIn = b.querySelector('#fxRate');
        rateIn.oninput = async () => {
          const v = +rateIn.value; if (v > 0) { UI.setRate(v); await DB.setting('fxRate', v); }
        };
        b.querySelectorAll('[data-cur]').forEach((el) => el.onclick = () => switchCurrency(root, el.dataset.cur, +rateIn.value));
      },
      receipt: () => root.querySelector('#rc_save').onclick = async () => { await DB.setting('store', { ...store, footer: rc_footer.value }); UI.toast('Receipt settings saved'); },
      app: () => {
        b.querySelectorAll('[data-theme]').forEach((el) => el.onclick = () => { App.setTheme(el.dataset.theme); render('app'); });
        b.querySelectorAll('[data-lang]').forEach((el) => el.onclick = () => { b.querySelectorAll('[data-lang]').forEach((x) => x.classList.remove('active')); el.classList.add('active'); App.setLang(el.dataset.lang); });
      },
      data: () => {}
    };
    bind[t] && bind[t]();
  };
  render(initialTab);
  root.querySelectorAll('#setTabs .tab').forEach((x) => x.classList.toggle('active', x.dataset.t === initialTab));
  root.querySelector('#setTabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab'); if (!t) return;
    root.querySelectorAll('.tab').forEach((x) => x.classList.remove('active')); t.classList.add('active'); render(t.dataset.t);
  });
};

/* Switch the store's selling currency.
   Changing the symbol alone would leave a 0.75 USD item reading "1 د.ع", so the
   user is asked whether to re-price the existing database at the given rate. */
async function switchCurrency(root, toCode, rateVal) {
  const from = UI.currency();
  if (from.code === toCode) return;
  const to = UI.currencies()[toCode];
  if (rateVal > 0) { UI.setRate(rateVal); await DB.setting('fxRate', rateVal); }

  const factor = UI.fxFactor(from.code, toCode);
  const sample = (await Store.products())[0];
  const preview = sample
    ? `<div class="kv"><span class="k">${UI.esc(sample.name)}</span><b class="v mono">${UI.money(sample.price)}
        <span class="muted">→</span> ${fmtIn(UI.roundTo(sample.price * factor, toCode), to)}</b></div>` : '';

  UI.modal({
    title: `Switch to ${to.name}`,
    body: `<p style="font-size:14.5px;color:var(--text-2)">Convert every price, invoice, expense and balance to
        <b>${to.name}</b> at <b class="mono">1 USD = ${UI.rate().toLocaleString()} د.ع</b>?</p>
      <div class="card" style="background:var(--surface-2);box-shadow:none;margin-top:14px">${preview}
        <div class="kv"><span class="k">Records affected</span><b class="v mono">${(await Store.products()).length} products · ${(await Store.sales()).length} invoices</b></div>
      </div>
      <p class="tiny muted" style="margin-top:14px">Converting keeps your history and reports consistent. Choose
        <b>Switch only</b> if your prices are already entered in ${to.name}.</p>`,
    footer: `<button class="btn ghost" data-close>Cancel</button>
      <button class="btn ghost" id="cur_only">Switch only</button>
      <button class="btn primary" id="cur_conv">Convert &amp; switch</button>`
  });

  const apply = async (convert) => {
    if (convert) await App.convertAllAmounts(factor, toCode);
    UI.setCurrency(toCode);
    await DB.setting('currency', toCode);
    const store = await DB.setting('store');
    await DB.setting('store', { ...store, currency: toCode });
    UI.close();
    UI.toast(`Now selling in ${to.name}`);
    Views.settings(root, 'currency');
  };
  document.getElementById('cur_conv').onclick = () => apply(true);
  document.getElementById('cur_only').onclick = () => apply(false);
}
/* Format a value in a currency that isn't the active one (for previews). */
function fmtIn(v, c) {
  const s = Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: c.decimals, maximumFractionDigits: c.decimals });
  return c.position === 'before' ? `${c.symbol}${s}` : `${s} ${c.symbol}`;
}

/* ------------------------------ BACKUP ------------------------------ */
Views.backup = async (root) => {
  const counts = {};
  for (const s of DB.stores) counts[s] = (await DB.all(s)).length;
  const lastBackup = await DB.setting('lastBackup');
  root.innerHTML = `
    <div class="page-head"><div><h1>Backup & Restore</h1><div class="sub">Keep your business data safe — export, import, auto-backup</div></div></div>
    <div class="grid" style="grid-template-columns:1fr 1fr">
      <div class="card"><h3>📤 Export Backup</h3><p class="muted tiny">Download a complete snapshot of all your data as a JSON file.</p>
        <div class="kv" style="margin-top:10px"><span class="k">Products</span><b class="v">${counts.products}</b></div>
        <div class="kv"><span class="k">Sales invoices</span><b class="v">${counts.sales}</b></div>
        <div class="kv"><span class="k">Customers</span><b class="v">${counts.customers}</b></div>
        <div class="kv"><span class="k">Last backup</span><b class="v">${lastBackup ? UI.fmtDT(lastBackup) : 'Never'}</b></div>
        <button class="btn primary block" id="doExport" style="margin-top:14px">⬇ Download Backup File</button></div>
      <div class="card"><h3>📥 Restore Backup</h3><p class="muted tiny">Import data from a Nexa backup file. This replaces current data.</p>
        <input type="file" id="restoreFile" accept=".json" class="input" style="margin-top:12px">
        <button class="btn warn block" id="doRestore" style="margin-top:12px">⬆ Restore From File</button>
        <hr style="border:none;border-top:1px solid var(--border);margin:18px 0">
        <h3 class="text-red">⚠ Danger Zone</h3><p class="muted tiny">Erase all local data and reset Nexa.</p>
        <button class="btn danger block" id="doWipe" style="margin-top:10px">Reset All Data</button></div>
    </div>
    <div class="card" style="margin-top:18px"><div class="row between"><div><h3>🔄 Automatic Local Backup</h3><p class="muted tiny">Nexa saves a rolling backup snapshot in local storage after each session.</p></div>
      <label class="row" style="gap:8px"><input type="checkbox" id="autoBk" checked> Enabled</label></div></div>`;

  root.querySelector('#doExport').onclick = async () => {
    const data = await DB.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `nexa-backup-${UI.dayKey(Date.now())}.json`; a.click();
    await DB.setting('lastBackup', Date.now()); UI.toast('Backup downloaded'); Views.backup(root);
  };
  root.querySelector('#doRestore').onclick = () => {
    const f = root.querySelector('#restoreFile').files[0];
    if (!f) return UI.toast('Choose a backup file first', 'warn');
    UI.confirm('Restore will replace all current data. Continue?', () => {
      const reader = new FileReader();
      reader.onload = async () => {
        try { await DB.importAll(JSON.parse(reader.result)); Store.bust(); UI.toast('Data restored'); Views.backup(root); }
        catch (e) { UI.toast('Invalid backup file', 'err'); }
      };
      reader.readAsText(f);
    });
  };
  root.querySelector('#doWipe').onclick = () => UI.confirm('This permanently erases ALL data. Are you absolutely sure?', async () => {
    await DB.wipe(); await DB.setting('seeded', false); Store.bust(); UI.toast('All data reset', 'info'); location.reload();
  }, { danger: true });
};

/* ------------------------------ OFFLINE STATUS ------------------------------ */
Views.offline = async (root) => {
  const online = navigator.onLine;
  let usage = null;
  if (navigator.storage && navigator.storage.estimate) usage = await navigator.storage.estimate();
  const usedMB = usage ? (usage.usage / 1048576).toFixed(2) : '—';
  const quotaMB = usage ? (usage.quota / 1048576).toFixed(0) : '—';
  const pct = usage ? (usage.usage / usage.quota * 100).toFixed(1) : 0;
  const swReady = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
  const counts = {}; for (const s of ['products', 'sales', 'customers', 'expenses']) counts[s] = (await DB.all(s)).length;

  root.innerHTML = `
    <div class="page-head"><div><h1>Offline & Storage</h1><div class="sub">Nexa is offline-first — it never stops selling without internet</div></div>
      <span class="status-chip ${online ? '' : 'offline'}"><span class="dot"></span>${online ? 'Online' : 'Offline'}</span></div>

    <div class="stats" style="margin-bottom:20px">
      <div class="stat"><div class="ico ${online ? 'g' : 'o'}">${online ? '🌐' : '📴'}</div><div class="label">Connection</div><div class="value" style="font-size:20px">${online ? 'Online' : 'Offline Mode'}</div><div class="tiny muted">${online ? 'Optional cloud sync available' : 'All features still working'}</div></div>
      <div class="stat"><div class="ico ${swReady ? 'g' : 'r'}">⚙️</div><div class="label">Service Worker</div><div class="value" style="font-size:20px">${swReady ? 'Active' : 'Loading'}</div><div class="tiny muted">App shell cached for offline</div></div>
      <div class="stat"><div class="ico c">🗄️</div><div class="label">Local Database</div><div class="value" style="font-size:20px">IndexedDB</div><div class="tiny muted">${counts.products} products · ${counts.sales} sales</div></div>
      <div class="stat"><div class="ico">💽</div><div class="label">Storage Used</div><div class="value mono" style="font-size:20px">${usedMB} MB</div><div class="tiny muted">of ${quotaMB} MB quota</div></div>
    </div>

    <div class="grid" style="grid-template-columns:1.3fr 1fr">
      <div class="card"><div class="card-head"><h3>How Nexa works offline</h3></div>
        ${[['⚙️', 'Service Worker', 'Caches the entire app so it loads instantly with zero internet.'],
           ['🗄️', 'Local IndexedDB', 'Every product, sale, invoice and report is stored on this device.'],
           ['🖨️', 'Local Printing', 'Receipts print directly from the browser to thermal/A4 printers.'],
           ['📷', 'Barcode Scanning', 'USB/Bluetooth scanners work as keyboard input — no internet needed.'],
           ['🔒', 'Auto Local Backup', 'Data is snapshotted locally so nothing is lost.'],
           ['☁️', 'Optional Cloud Sync', 'When online, data can optionally sync — but the core is offline-first.']
          ].map((r) => `<div class="list-item"><div class="thumb-sm">${r[0]}</div><div class="grow"><b>${r[1]}</b><div class="tiny muted">${r[2]}</div></div><span class="badge green">Ready</span></div>`).join('')}
      </div>
      <div class="card"><div class="card-head"><h3>Storage Usage</h3></div>
        <div class="value mono" style="font-size:30px;font-weight:800">${usedMB}<span style="font-size:14px" class="muted"> MB</span></div>
        <div class="progress" style="margin:14px 0"><i style="width:${Math.max(pct, 2)}%"></i></div>
        <div class="tiny muted">${pct}% of available browser storage used</div>
        <hr style="border:none;border-top:1px solid var(--border);margin:16px 0">
        <button class="btn primary block" id="installBtn">📲 Install Nexa as App</button>
        <a class="btn ghost block" href="#/backup" style="margin-top:8px">Backup Data Now</a>
      </div>
    </div>`;

  root.querySelector('#installBtn').onclick = () => {
    if (window.__deferredPrompt) { window.__deferredPrompt.prompt(); }
    else UI.toast('Use your browser menu → "Install app" / "Add to Home screen"', 'info');
  };
};
