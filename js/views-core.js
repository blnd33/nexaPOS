/* =====================================================================
   NEXA — Views: Dashboard, POS Checkout, Products
   ===================================================================== */
window.Views = window.Views || {};

/* ------------------------------ DASHBOARD ------------------------------ */
Views.dashboard = async (root) => {
  const m = await Store.metrics();
  const spark = m.last7.map((d) => ({ l: d.label, v: d.total }));
  const stat = (ico, cls, label, value, delta) => `
    <div class="stat"><div class="ico ${cls}">${ico}</div>
      <div class="label">${label}</div><div class="value mono">${value}</div>
      ${delta ? `<div class="delta ${delta.startsWith('-') ? 'text-red' : 'text-green'}">${delta}</div>` : ''}</div>`;

  root.innerHTML = `
    <div class="page-head">
      <div><h1>Business Overview</h1><div class="sub">${UI.fmtDate(Date.now())} · Live snapshot of your store</div></div>
      <div class="row">${App.can('reports') ? '<a class="btn ghost" href="#/reports">View Reports</a>' : ''}${App.can('pos') ? '<a class="btn primary" href="#/pos">＋ New Sale</a>' : ''}</div>
    </div>

    <div class="stats" style="margin-bottom:16px">
      ${stat('💵', '', "Today's Sales", UI.money(m.todaySales), '+' + m.todayCount + ' orders')}
      ${stat('📈', 'g', 'Net Profit (Today)', UI.money(m.todayProfit), m.marginTxt)}
      ${stat('🧾', 'o', 'Expenses (Today)', UI.money(m.todayExpense), null)}
      ${stat('🪙', 'c', 'Cash in Drawer', UI.money(m.cashDrawer), null)}
    </div>
    <div class="stats" style="margin-bottom:22px">
      ${stat('🛒', '', 'Total Orders', UI.num(m.totalOrders), null)}
      ${stat('💰', 'g', 'Total Revenue', UI.money(m.totalRevenue), null)}
      ${stat('📦', 'c', 'Inventory Value', UI.money(m.invValue), null)}
      ${stat('⚠️', 'r', 'Low-stock Items', UI.num(m.lowStock.length), m.lowStock.length ? 'Needs attention' : 'All good')}
    </div>

    <div class="grid" style="grid-template-columns:1.7fr 1fr">
      <div class="card">
        <div class="card-head"><h3>Sales — Last 7 days</h3><span class="badge blue">Revenue</span></div>
        ${UI.lineChart(spark)}
      </div>
      <div class="card">
        <div class="card-head"><h3>Profit & Loss</h3><span class="badge green">This month</span></div>
        <div class="kv"><span class="k">Gross Sales</span><b class="v mono">${UI.money(m.mSales)}</b></div>
        <div class="kv"><span class="k">Cost of Goods</span><b class="v mono">${UI.money(m.mCost)}</b></div>
        <div class="kv"><span class="k">Gross Profit</span><b class="v mono text-green">${UI.money(m.mSales - m.mCost)}</b></div>
        <div class="kv"><span class="k">Expenses</span><b class="v mono text-red">${UI.money(m.mExpense)}</b></div>
        <div class="kv"><span class="k" style="font-weight:700;color:var(--text)">Net Profit</span><b class="v mono" style="font-size:17px;color:var(--green)">${UI.money(m.mSales - m.mCost - m.mExpense)}</b></div>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1fr 1fr; margin-top:18px">
      <div class="card">
        <div class="card-head"><h3>Top-selling Products</h3>${App.can('reports') ? '<a class="tiny muted" href="#/reports">Details →</a>' : ''}</div>
        ${m.topProducts.length ? UI.bars(m.topProducts.map((t) => ({ l: t.name, v: t.qty })), (v) => v + ' pcs') : '<div class="muted">No sales yet</div>'}
      </div>
      <div class="card">
        <div class="card-head"><h3>Low-stock Alerts</h3><span class="badge red">${m.lowStock.length}</span></div>
        ${m.lowStock.length ? m.lowStock.slice(0, 6).map((p) => `
          <div class="list-item"><div class="thumb-sm">${p.icon || '📦'}</div>
            <div class="grow"><b>${UI.esc(p.name)}</b><div class="tiny muted">Min ${p.minStock} · ${p.sku}</div></div>
            <span class="badge ${p.stock === 0 ? 'red' : 'orange'}">${p.stock} left</span></div>`).join('')
        : '<div class="muted">Everything is well stocked 👍</div>'}
      </div>
    </div>

    <div class="grid" style="grid-template-columns:1.4fr 1fr; margin-top:18px">
      <div class="card pad0">
        <div class="card-head" style="padding:18px 20px 0"><h3>Recent Sales</h3>${App.can('reports') ? '<a class="tiny muted" href="#/reports">All →</a>' : ''}</div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Invoice</th><th>Time</th><th>Cashier</th><th>Payment</th><th class="right">Total</th></tr></thead><tbody>
          ${m.recent.map((s) => `<tr><td><b>#${s.no}</b></td><td class="muted">${UI.fmtDT(s.ts)}</td><td>${UI.esc(s.cashier)}</td><td><span class="badge gray">${s.pay}</span></td><td class="right mono"><b>${UI.money(s.total)}</b></td></tr>`).join('')}
        </tbody></table></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Best Cashier</h3><span class="badge cyan">Performance</span></div>
        ${m.cashiers.length ? m.cashiers.map((c, i) => `
          <div class="list-item"><div class="avatar" style="width:36px;height:36px;font-size:13px">${c.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</div>
            <div class="grow"><b>${UI.esc(c.name)}</b><div class="tiny muted">${c.count} orders</div></div>
            <b class="mono">${UI.money(c.total)}</b>${i === 0 ? '<span class="badge green">Top</span>' : ''}</div>`).join('')
        : '<div class="muted">No data</div>'}
      </div>
    </div>`;
};

/* ------------------------------ POS CHECKOUT ------------------------------ */
let CART = { items: [], discount: 0, discountPct: 0, customer: 'Walk-in Customer', pay: 'Cash', held: [] };
const PAY_METHODS = [['Cash', '💵'], ['Card', '💳'], ['Split', '🔀'], ['Debt', '📝']];

Views.pos = async (root) => {
  const products = (await Store.products()).filter((p) => p.active !== false);
  const cats = await Store.categories();
  let activeCat = 'all', query = '';

  root.innerHTML = `
    <div class="pos">
      <div class="pos-left">
        <div class="row between" style="margin-bottom:12px">
          <div class="topbar-like search" style="flex:1;display:flex;gap:8px;align-items:center;background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:10px 16px">
            <span>🔎</span><input id="posSearch" placeholder="Search product or scan barcode…" style="border:none;background:transparent;outline:none;width:100%"/>
          </div>
          <button class="btn dark" id="openCart">🛒 Cart (<span id="cartCount">0</span>)</button>
        </div>
        <div class="cat-chips" id="catChips">
          <div class="chip active" data-cat="all">All Items</div>
          ${cats.map((c) => `<div class="chip" data-cat="${c.id}">${c.icon || ''} ${UI.esc(c.name)}</div>`).join('')}
        </div>
        <div class="prod-grid" id="posGrid"></div>
      </div>
      <div class="pos-right" id="posRight"></div>
    </div>`;

  const grid = root.querySelector('#posGrid');
  const drawGrid = () => {
    const list = products.filter((p) =>
      (activeCat === 'all' || p.category === activeCat) &&
      (!query || p.name.toLowerCase().includes(query) || (p.barcode || '').includes(query) || (p.sku || '').toLowerCase().includes(query)));
    grid.innerHTML = list.length ? list.map((p) => `
      <div class="prod-card" data-add="${p.id}">
        <div class="thumb">${p.icon || '📦'}</div>
        <div class="name">${UI.esc(p.name)}</div>
        <div class="row between"><span class="price mono">${UI.money(p.price)}</span></div>
        <div class="stk">${p.stock <= 0 ? '<span class="text-red">Out of stock</span>' : p.stock + ' in stock'}</div>
      </div>`).join('') : '<div class="muted" style="padding:40px">No products found</div>';
  };
  drawGrid();
  drawCart(root);

  root.querySelector('#catChips').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return;
    root.querySelectorAll('.chip').forEach((x) => x.classList.remove('active'));
    c.classList.add('active'); activeCat = c.dataset.cat; drawGrid();
  });
  const search = root.querySelector('#posSearch');
  search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); drawGrid(); });
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const hit = products.find((p) => (p.barcode || '') === query || p.name.toLowerCase() === query);
      if (hit) { addToCart(hit); search.value = ''; query = ''; drawGrid(); }
    }
  });
  grid.addEventListener('click', (e) => {
    const el = e.target.closest('[data-add]'); if (!el) return;
    const p = products.find((x) => x.id === el.dataset.add); if (p) addToCart(p);
  });
  root.querySelector('#openCart').onclick = () => root.querySelector('#posRight').classList.add('open');

  function addToCart(p) {
    if (p.stock <= 0) { UI.toast(p.name + ' is out of stock', 'warn'); return; }
    const ex = CART.items.find((i) => i.id === p.id);
    if (ex) ex.qty++; else CART.items.push({ id: p.id, name: p.name, price: p.price, cost: p.cost, qty: 1, min: p.wholesale });
    drawCart(root);
  }
};

function cartTotals() {
  const sub = CART.items.reduce((s, i) => s + i.price * i.qty, 0);
  const pctAmt = sub * (CART.discountPct / 100);
  const disc = CART.discount + pctAmt;
  const total = Math.max(0, sub - disc);
  const cost = CART.items.reduce((s, i) => s + i.cost * i.qty, 0);
  return { sub, disc, total, cost, profit: total - cost };
}

function drawCart(root) {
  const right = root.querySelector('#posRight'); if (!right) return;
  const t = cartTotals();
  const cnt = CART.items.reduce((s, i) => s + i.qty, 0);
  const cc = root.querySelector('#cartCount'); if (cc) cc.textContent = cnt;

  right.innerHTML = `
    <div class="cart-head row between">
      <div><b style="font-size:16px">Current Order</b><div class="tiny muted" id="custLabel">👤 ${UI.esc(CART.customer)}</div></div>
      <button class="icon-btn no-print" id="closeCart" style="display:none">✕</button>
    </div>
    <div class="cart-items">
      ${CART.items.length ? CART.items.map((i) => `
        <div class="cart-row">
          <div class="ci-name">${UI.esc(i.name)}<div class="tiny muted mono">${UI.money(i.price)}${i.price < i.min ? ' <span class="text-orange">⚠ below wholesale</span>' : ''}</div></div>
          <div class="qty"><button data-dec="${i.id}">−</button><span>${i.qty}</span><button data-inc="${i.id}">＋</button></div>
          <b class="mono" style="min-width:64px;text-align:right">${UI.money(i.price * i.qty)}</b>
          <button class="icon-btn sm" data-rm="${i.id}" style="width:28px;height:28px;border:none">🗑</button>
        </div>`).join('') : '<div class="empty-cart">🛒<div style="margin-top:8px">Cart is empty<br><span class="tiny">Tap products to add</span></div></div>'}
    </div>
    <div class="cart-foot">
      <div class="row" style="gap:8px;margin-bottom:10px">
        <button class="btn ghost sm grow" id="pickCust">👤 Customer</button>
        <button class="btn ghost sm grow" id="applyDisc">％ Discount</button>
        <button class="btn ghost sm grow" id="holdOrder">⏸ Hold${CART.held.length ? ' (' + CART.held.length + ')' : ''}</button>
      </div>
      <div class="pay-chips" id="payChips">
        ${PAY_METHODS.map(([m, ic]) => `<div class="pay-chip ${(CART.pay || 'Cash') === m ? 'active' : ''}" data-pay="${m}">${ic} ${m === 'Debt' ? 'Account' : m}</div>`).join('')}
      </div>
      <div class="sum-row"><span class="muted">Subtotal</span><span class="mono">${UI.money(t.sub)}</span></div>
      <div class="sum-row"><span class="muted">Discount</span><span class="mono text-red">− ${UI.money(t.disc)}</span></div>
      <div class="sum-row total"><span>Total</span><span class="mono">${UI.money(t.total)}</span></div>
      <button class="btn primary block lg" id="checkout" style="margin-top:12px" ${CART.items.length ? '' : 'disabled'}>💳 Charge ${UI.money(t.total)}</button>
    </div>`;

  right.querySelectorAll('[data-inc]').forEach((b) => b.onclick = () => { const i = CART.items.find((x) => x.id === b.dataset.inc); i.qty++; drawCart(root); });
  right.querySelectorAll('[data-dec]').forEach((b) => b.onclick = () => { const i = CART.items.find((x) => x.id === b.dataset.dec); i.qty--; if (i.qty <= 0) CART.items = CART.items.filter((x) => x !== i); drawCart(root); });
  right.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { CART.items = CART.items.filter((x) => x.id !== b.dataset.rm); drawCart(root); });
  right.querySelector('#payChips').addEventListener('click', (e) => {
    const c = e.target.closest('[data-pay]'); if (!c) return;
    CART.pay = c.dataset.pay; drawCart(root);
  });
  const cb = right.querySelector('#closeCart'); if (cb) cb.onclick = () => right.classList.remove('open');
  right.querySelector('#applyDisc').onclick = () => discountModal(root);
  right.querySelector('#pickCust').onclick = () => customerModal(root);
  right.querySelector('#holdOrder').onclick = () => {
    if (!CART.items.length) return UI.toast('Cart is empty', 'warn');
    CART.held.push({ items: [...CART.items], ts: Date.now() });
    CART.items = []; CART.discount = 0; CART.discountPct = 0;
    UI.toast('Order held', 'info'); drawCart(root);
  };
  // One tap: charge, save and print. No payment dialog, no receipt preview.
  right.querySelector('#checkout').onclick = (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    btn.disabled = true; // guard against a double-tap creating two sales
    completeSale(root, CART.pay || 'Cash');
  };
}

function discountModal(root) {
  UI.modal({
    title: 'Apply Discount',
    body: `<div class="form-grid"><div class="field"><label>Discount amount</label><input class="input mono" id="dAmt" type="number" value="${CART.discount}"></div>
      <div class="field"><label>Discount percent (%)</label><input class="input mono" id="dPct" type="number" value="${CART.discountPct}"></div></div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="dOk">Apply</button>`
  });
  document.getElementById('dOk').onclick = () => {
    CART.discount = +document.getElementById('dAmt').value || 0;
    CART.discountPct = +document.getElementById('dPct').value || 0;
    UI.close(); drawCart(root);
  };
}

async function customerModal(root) {
  const custs = await Store.customers();
  UI.modal({
    title: 'Select Customer',
    body: `<div class="field"><input class="input" id="cSearch" placeholder="Search customer…"></div>
      <div id="cList">${custs.map((c) => `<div class="list-item" data-cust="${UI.esc(c.name)}" style="cursor:pointer">
        <div class="thumb-sm">👤</div><div class="grow"><b>${UI.esc(c.name)}</b><div class="tiny muted">${c.phone || 'No phone'} ${c.debt ? '· Debt ' + UI.money(c.debt) : ''}</div></div></div>`).join('')}</div>`
  });
  document.querySelectorAll('[data-cust]').forEach((el) => el.onclick = () => { CART.customer = el.dataset.cust; UI.close(); drawCart(root); UI.toast('Customer set'); });
}

async function completeSale(root, pay) {
  const t = cartTotals();
  const store = await DB.setting('store');
  const sales = await DB.all('sales');
  const no = 1000 + sales.length + 1;
  const sale = {
    id: UI.uid('inv'), no, ts: Date.now(), items: CART.items.map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty, cost: i.cost })),
    subtotal: t.sub, discount: t.disc, tax: 0, total: t.total, cost: t.cost, profit: t.profit,
    pay, cashier: App.user.name, customer: CART.customer, status: 'completed', type: 'sale'
  };
  await DB.put('sales', sale);
  // decrement stock
  for (const it of CART.items) {
    const p = await DB.get('products', it.id);
    if (p) { p.stock = Math.max(0, (p.stock || 0) - it.qty); await DB.put('products', p); }
  }
  if (pay === 'Debt') {
    const cu = (await Store.customers()).find((c) => c.name === CART.customer);
    if (cu) { cu.debt = (cu.debt || 0) + t.total; await DB.put('customers', cu); }
  }
  Store.bust();
  CART = { items: [], discount: 0, discountPct: 0, customer: 'Walk-in Customer', pay: 'Cash', held: CART.held };
  drawCart(root);
  UI.toast('Sale #' + no + ' completed · printing receipt');
  printReceipt(sale, store);
}

/* Receipt markup — shared by the auto-print path (POS), the preview (Invoices)
   and refunds. Refund records store negative amounts; the receipt shows them
   as positive figures under a REFUND heading. */
function receiptHTML(sale, store) {
  const isRefund = sale.type === 'refund';
  const abs = (n) => Math.abs(n);
  const rows = sale.items.map((i) => `<tr><td>${UI.esc(i.name)}</td><td style="text-align:center">${abs(i.qty)}</td><td style="text-align:right">${UI.money(abs(i.price * i.qty))}</td></tr>`).join('');
  return `<div class="receipt" id="rcpt">
      <div class="r-center"><b style="font-size:16px">${UI.esc(store?.name || 'Nexa Market')}</b><br>${UI.esc(store?.address || '')}<br>${UI.esc(store?.phone || '')}</div>
      ${isRefund ? '<div class="r-center" style="margin-top:6px;font-weight:bold;letter-spacing:2px">◆ REFUND ◆</div>' : ''}
      <hr><div>${isRefund ? 'Refund' : 'Invoice'}: #${sale.no}${isRefund ? `<br>Against invoice: #${sale.refundOf}` : ''}<br>Date: ${new Date(sale.ts).toLocaleString()}<br>Cashier: ${UI.esc(sale.cashier)}<br>Customer: ${UI.esc(sale.customer)}</div><hr>
      <table><thead><tr><th style="text-align:left">Item</th><th>Qty</th><th style="text-align:right">Amt</th></tr></thead><tbody>${rows}</tbody></table><hr>
      ${isRefund ? '' : `<div style="display:flex;justify-content:space-between"><span>Subtotal</span><span>${UI.money(sale.subtotal)}</span></div>
      <div style="display:flex;justify-content:space-between"><span>Discount</span><span>− ${UI.money(sale.discount)}</span></div>`}
      <div style="display:flex;justify-content:space-between" class="r-total"><span>${isRefund ? 'REFUNDED' : 'TOTAL'}</span><span>${UI.money(abs(sale.total))}</span></div>
      <div style="display:flex;justify-content:space-between"><span>${isRefund ? 'Refunded to' : 'Paid'} (${sale.pay})</span><span>${UI.money(abs(sale.total))}</span></div>
      <hr><div class="r-center">${isRefund ? 'Refund processed' : UI.esc(store?.footer || 'Thank you!')}</div>
      <div class="r-center" style="letter-spacing:2px;font-size:18px;margin-top:6px">*${isRefund ? 'R' : ''}${sale.no}*</div>
    </div>`;
}

/* How much of each line item on an invoice has already been refunded. */
async function refundedQtyMap(originalNo) {
  const all = await DB.all('sales');
  const map = {};
  all.filter((s) => s.type === 'refund' && s.refundOf === originalNo).forEach((r) =>
    r.items.forEach((i) => { map[i.id] = (map[i.id] || 0) + Math.abs(i.qty); }));
  return map;
}

/* Refund dialog — pick items/quantities from a past sale to return. */
async function refundModal(root, sale, afterDone) {
  if (sale.type === 'refund') return UI.toast('This is already a refund receipt', 'warn');
  const done = await refundedQtyMap(sale.no);
  const lines = sale.items.map((i) => ({ ...i, sold: i.qty, already: done[i.id] || 0, remain: i.qty - (done[i.id] || 0) }));
  if (lines.every((l) => l.remain <= 0)) return UI.toast('This invoice is already fully refunded', 'warn');

  const rowHTML = (l) => `<div class="cart-row" data-line="${l.id}">
      <div class="ci-name">${UI.esc(l.name)}<div class="tiny muted mono">${UI.money(l.price)} · sold ${l.sold}${l.already ? ` · refunded ${l.already}` : ''}</div></div>
      ${l.remain > 0
        ? `<div class="qty"><button data-rdec>−</button><span data-rqty>0</span><button data-rinc>＋</button></div>`
        : '<span class="badge gray">Refunded</span>'}
    </div>`;

  UI.modal({
    title: `Refund — Invoice #${sale.no}`,
    body: `<p class="tiny muted" style="margin-top:-6px">Select the quantity of each item to return. Stock is added back and the money is refunded.</p>
      <div style="margin-top:12px">${lines.map(rowHTML).join('')}</div>
      <div class="sum-row total" style="margin-top:14px"><span>Refund total</span><span class="mono" id="refTotal">${UI.money(0)}</span></div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="refDo" disabled>↩ Refund &amp; Print</button>`
  });

  const state = {}; lines.forEach((l) => state[l.id] = 0);
  const recalc = () => {
    const total = lines.reduce((a, l) => a + state[l.id] * l.price, 0);
    document.getElementById('refTotal').textContent = UI.money(total);
    document.getElementById('refDo').disabled = total <= 0;
  };
  document.querySelectorAll('[data-line]').forEach((rowEl) => {
    const id = rowEl.dataset.line; const l = lines.find((x) => x.id === id); if (l.remain <= 0) return;
    const span = rowEl.querySelector('[data-rqty]');
    rowEl.querySelector('[data-rinc]').onclick = () => { if (state[id] < l.remain) { state[id]++; span.textContent = state[id]; recalc(); } };
    rowEl.querySelector('[data-rdec]').onclick = () => { if (state[id] > 0) { state[id]--; span.textContent = state[id]; recalc(); } };
  });
  document.getElementById('refDo').onclick = () => processRefund(root, sale, lines.map((l) => ({ ...l, qty: state[l.id] })).filter((l) => l.qty > 0), afterDone);
}

async function processRefund(root, sale, picked, afterDone) {
  const store = await DB.setting('store');
  const amount = picked.reduce((a, l) => a + l.qty * l.price, 0);
  const cost = picked.reduce((a, l) => a + l.qty * (l.cost || 0), 0);
  const all = await DB.all('sales');
  const no = 1000 + all.length + 1;

  const refund = {
    id: UI.uid('ref'), no, ts: Date.now(), type: 'refund', refundOf: sale.no,
    items: picked.map((l) => ({ id: l.id, name: l.name, price: l.price, cost: l.cost || 0, qty: -l.qty })),
    subtotal: -amount, discount: 0, tax: 0, total: -amount, cost: -cost, profit: -(amount - cost),
    pay: sale.pay, cashier: App.user.name, customer: sale.customer, status: 'refunded'
  };
  await DB.put('sales', refund);

  // restock the returned units
  for (const l of picked) {
    const p = await DB.get('products', l.id);
    if (p) { p.stock = (p.stock || 0) + l.qty; await DB.put('products', p); }
  }
  // if the original was on account, the customer now owes less
  if (sale.pay === 'Debt') {
    const cu = (await Store.customers()).find((c) => c.name === sale.customer);
    if (cu) { cu.debt = Math.max(0, (cu.debt || 0) - amount); await DB.put('customers', cu); }
  }

  Store.bust();
  UI.close();
  UI.toast(`Refunded ${UI.money(amount)} · printing`, 'info');
  printReceipt(refund, store);
  if (afterDone) afterDone();
}

/* Send a receipt straight to the printer — no preview, no extra click.
   Only #printArea is printed (see the print rules in styles.css). Enable your
   browser's kiosk-printing flag to skip the OS print dialog entirely. */
function printReceipt(sale, store) {
  const area = document.getElementById('printArea');
  if (!area) return;
  area.innerHTML = receiptHTML(sale, store);
  document.body.classList.add('print-receipt');

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return; cleaned = true;
    document.body.classList.remove('print-receipt');
    area.innerHTML = '';
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 4000); // fallback if afterprint never fires
}

/* Preview an existing receipt (Invoices screen), with a manual print button. */
function showReceipt(sale, store) {
  UI.modal({
    title: 'Receipt #' + sale.no,
    body: receiptHTML(sale, store),
    footer: `<button class="btn ghost" data-close>Close</button><button class="btn primary" id="rcPrint">🖨 Print</button>`
  });
  document.getElementById('rcPrint').onclick = () => printReceipt(sale, store);
}

/* ------------------------------ PRODUCTS ------------------------------ */
Views.products = async (root) => {
  const products = await Store.products();
  const cats = await Store.categories();
  const catName = (id) => (cats.find((c) => c.id === id) || {}).name || '—';
  const canEdit = App.canEdit('products'); // Cashiers get a read-only catalog

  root.innerHTML = `
    <div class="page-head">
      <div><h1>Products</h1><div class="sub">${products.length} products · ${cats.length} categories${canEdit ? '' : ' · <span class="badge gray">View only</span>'}</div></div>
      ${canEdit ? '<div class="row"><button class="btn ghost" id="mgCats">🏷 Categories</button><button class="btn primary" id="addP">＋ Add Product</button></div>' : ''}
    </div>
    <div class="card pad0">
      <div class="row between" style="padding:16px 18px">
        <div class="search" style="flex:1;max-width:340px;display:flex;gap:8px;align-items:center;background:var(--surface-2);border:1px solid var(--border);border-radius:999px;padding:9px 14px">
          <span>🔎</span><input id="pSearch" placeholder="Search name, SKU, barcode…" style="border:none;background:transparent;outline:none;width:100%"></div>
        <span class="badge blue" id="pCount">${products.length} items</span>
      </div>
      <div class="table-wrap"><table class="tbl"><thead><tr>
        <th>Product</th><th>Category</th><th>SKU / Barcode</th><th class="right">Cost</th><th class="right">Price</th><th class="right">Stock</th><th>Status</th><th></th>
      </tr></thead><tbody id="pBody"></tbody></table></div>
    </div>`;

  const body = root.querySelector('#pBody');
  const draw = (list) => {
    body.innerHTML = list.map((p) => `<tr>
      <td><div class="row"><div class="thumb-sm">${p.icon || '📦'}</div><div><b>${UI.esc(p.name)}</b><div class="tiny muted">${p.unit || 'pcs'}</div></div></div></td>
      <td><span class="badge gray">${UI.esc(catName(p.category))}</span></td>
      <td class="tiny mono">${p.sku || '—'}<br><span class="muted">${p.barcode || '—'}</span></td>
      <td class="right mono">${UI.money(p.cost)}</td>
      <td class="right mono"><b>${UI.money(p.price)}</b></td>
      <td class="right"><span class="badge ${p.stock <= 0 ? 'red' : p.stock <= (p.minStock || 0) ? 'orange' : 'green'}">${p.stock}</span></td>
      <td>${p.active !== false ? '<span class="badge green">Active</span>' : '<span class="badge gray">Inactive</span>'}</td>
      <td>${canEdit ? `<button class="btn sm ghost" data-edit="${p.id}">Edit</button>` : ''}</td>
    </tr>`).join('') || '<tr><td colspan="8" class="muted" style="padding:30px;text-align:center">No products</td></tr>';
    if (canEdit) body.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => productForm(root, products.find((x) => x.id === b.dataset.edit)));
  };
  draw(products);
  root.querySelector('#pSearch').oninput = (e) => {
    const q = e.target.value.toLowerCase();
    draw(products.filter((p) => p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q) || (p.barcode || '').includes(q)));
  };
  if (canEdit) {
    root.querySelector('#addP').onclick = () => productForm(root, null);
    root.querySelector('#mgCats').onclick = () => categoryModal(root);
  }
};

async function productForm(root, p) {
  const cats = await Store.categories();
  const sups = await Store.suppliers();
  const isNew = !p;
  p = p || { active: true, unit: 'pcs', minStock: 10, icon: '📦' };
  UI.modal({
    title: isNew ? 'Add Product' : 'Edit Product', wide: true,
    body: `<div class="form-grid">
      <div class="field full"><label>Product name *</label><input class="input" id="f_name" value="${UI.esc(p.name || '')}"></div>
      <div class="field"><label>Category</label><select class="select" id="f_cat">${cats.map((c) => `<option value="${c.id}" ${c.id === p.category ? 'selected' : ''}>${UI.esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Emoji / Icon</label><input class="input" id="f_icon" value="${UI.esc(p.icon || '📦')}"></div>
      <div class="field"><label>Barcode</label><input class="input mono" id="f_barcode" value="${UI.esc(p.barcode || '')}"></div>
      <div class="field"><label>SKU</label><input class="input mono" id="f_sku" value="${UI.esc(p.sku || '')}"></div>
      <div class="field"><label>Cost price (${UI.currency().code})</label><input class="input mono" id="f_cost" type="number" step="${UI.currency().step}" min="0" value="${p.cost || 0}"></div>
      <div class="field"><label>Selling price * (${UI.currency().code})</label><input class="input mono" id="f_price" type="number" step="${UI.currency().step}" min="0" value="${p.price || 0}"></div>
      <div class="field"><label>Wholesale price (${UI.currency().code})</label><input class="input mono" id="f_wholesale" type="number" step="${UI.currency().step}" min="0" value="${p.wholesale || 0}"></div>
      <div class="field"><label>Unit type</label><input class="input" id="f_unit" value="${UI.esc(p.unit || 'pcs')}"></div>
      <div class="field"><label>Stock quantity</label><input class="input mono" id="f_stock" type="number" value="${p.stock || 0}"></div>
      <div class="field"><label>Min-stock alert</label><input class="input mono" id="f_min" type="number" value="${p.minStock || 0}"></div>
      <div class="field"><label>Supplier</label><select class="select" id="f_sup"><option value="">— None —</option>${sups.map((s) => `<option value="${s.id}" ${s.id === p.supplier ? 'selected' : ''}>${UI.esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Status</label><select class="select" id="f_active"><option value="1" ${p.active !== false ? 'selected' : ''}>Active</option><option value="0" ${p.active === false ? 'selected' : ''}>Inactive</option></select></div>
    </div>`,
    footer: `${isNew ? '' : '<button class="btn danger" id="delP" style="margin-right:auto">Delete</button>'}
      <button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="saveP">Save Product</button>`
  });
  document.getElementById('saveP').onclick = async () => {
    const name = document.getElementById('f_name').value.trim();
    if (!name) return UI.toast('Name is required', 'err');
    const rec = {
      id: p.id || UI.uid('p'), name, category: document.getElementById('f_cat').value, icon: document.getElementById('f_icon').value || '📦',
      barcode: document.getElementById('f_barcode').value.trim(), sku: document.getElementById('f_sku').value.trim(),
      cost: UI.roundTo(document.getElementById('f_cost').value), price: UI.roundTo(document.getElementById('f_price').value),
      wholesale: UI.roundTo(document.getElementById('f_wholesale').value), unit: document.getElementById('f_unit').value,
      stock: +document.getElementById('f_stock').value || 0, minStock: +document.getElementById('f_min').value || 0,
      supplier: document.getElementById('f_sup').value, active: document.getElementById('f_active').value === '1', expiry: p.expiry || null
    };
    await DB.put('products', rec); Store.bust(); UI.close(); UI.toast(isNew ? 'Product added' : 'Product updated'); Views.products(root);
  };
  const del = document.getElementById('delP');
  if (del) del.onclick = () => UI.confirm('Delete "' + p.name + '"? This cannot be undone.', async () => {
    await DB.del('products', p.id); Store.bust(); UI.close(); UI.toast('Product deleted', 'info'); Views.products(root);
  }, { danger: true });
}

async function categoryModal(root) {
  const cats = await Store.categories();
  UI.modal({
    title: 'Categories',
    body: `<div class="row" style="margin-bottom:14px"><input class="input" id="newCat" placeholder="New category name"><input class="input" id="newCatIcon" placeholder="🏷" style="max-width:70px"><button class="btn primary" id="addCat">Add</button></div>
      <div id="catList">${cats.map((c) => `<div class="list-item"><div class="thumb-sm">${c.icon || '🏷'}</div><b class="grow">${UI.esc(c.name)}</b><button class="btn sm ghost" data-delcat="${c.id}">Remove</button></div>`).join('')}</div>`
  });
  document.getElementById('addCat').onclick = async () => {
    const n = document.getElementById('newCat').value.trim(); if (!n) return;
    await DB.put('categories', { id: UI.uid('c'), name: n, icon: document.getElementById('newCatIcon').value || '🏷' });
    Store.bust(); UI.toast('Category added'); categoryModal(root);
  };
  document.querySelectorAll('[data-delcat]').forEach((b) => b.onclick = async () => { await DB.del('categories', b.dataset.delcat); Store.bust(); categoryModal(root); });
}
