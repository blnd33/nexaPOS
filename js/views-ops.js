/* =====================================================================
   NEXA — Views: Inventory, Barcode, Expenses, Customers, Suppliers
   ===================================================================== */

/* ------------------------------ INVENTORY ------------------------------ */
Views.inventory = async (root) => {
  const products = await Store.products();
  const moves = (await DB.all('stockMoves')).sort((a, b) => b.ts - a.ts);
  const invValue = products.reduce((s, p) => s + p.cost * p.stock, 0);
  const retailValue = products.reduce((s, p) => s + p.price * p.stock, 0);
  const low = products.filter((p) => p.stock <= (p.minStock || 0));

  root.innerHTML = `
    <div class="page-head">
      <div><h1>Inventory</h1><div class="sub">Stock control, movements & valuation</div></div>
      <div class="row"><button class="btn ghost" id="adjust">⚖ Adjust Stock</button><button class="btn primary" id="stockIn">📥 Stock In</button></div>
    </div>
    <div class="stats" style="margin-bottom:20px">
      <div class="stat"><div class="ico c">📦</div><div class="label">Inventory Value (cost)</div><div class="value mono">${UI.money(invValue)}</div></div>
      <div class="stat"><div class="ico g">🏷</div><div class="label">Retail Value</div><div class="value mono">${UI.money(retailValue)}</div></div>
      <div class="stat"><div class="ico">🔢</div><div class="label">Total Units</div><div class="value mono">${UI.num(products.reduce((s, p) => s + p.stock, 0))}</div></div>
      <div class="stat"><div class="ico r">⚠️</div><div class="label">Low / Out of Stock</div><div class="value mono">${low.length}</div></div>
    </div>
    <div class="grid" style="grid-template-columns:1.5fr 1fr">
      <div class="card pad0">
        <div class="card-head" style="padding:18px 20px 4px"><h3>Stock Levels</h3><span class="badge blue">${products.length}</span></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Product</th><th class="right">Stock</th><th class="right">Min</th><th>Status</th><th></th></tr></thead>
        <tbody>${products.map((p) => `<tr><td><b>${UI.esc(p.name)}</b></td><td class="right mono">${p.stock}</td><td class="right mono muted">${p.minStock || 0}</td>
          <td><span class="badge ${p.stock <= 0 ? 'red' : p.stock <= (p.minStock || 0) ? 'orange' : 'green'}">${p.stock <= 0 ? 'Out' : p.stock <= (p.minStock || 0) ? 'Low' : 'OK'}</span></td>
          <td class="row" style="gap:4px"><button class="btn sm ghost" data-in="${p.id}">＋</button><button class="btn sm ghost" data-out="${p.id}">−</button></td></tr>`).join('')}</tbody></table></div>
      </div>
      <div class="card pad0">
        <div class="card-head" style="padding:18px 20px 4px"><h3>Movement History</h3></div>
        <div class="table-wrap" style="max-height:520px;overflow-y:auto"><table class="tbl"><thead><tr><th>Item</th><th>Type</th><th class="right">Qty</th><th>Date</th></tr></thead>
        <tbody>${moves.length ? moves.slice(0, 40).map((m) => `<tr><td>${UI.esc(m.product)}</td><td><span class="badge ${m.type === 'in' ? 'green' : m.type === 'out' ? 'orange' : 'blue'}">${m.reason}</span></td>
          <td class="right mono ${m.qty > 0 ? 'text-green' : 'text-red'}">${m.qty > 0 ? '+' : ''}${m.qty}</td><td class="tiny muted">${UI.fmtDT(m.ts)}</td></tr>`).join('')
          : '<tr><td colspan="4" class="muted" style="padding:24px;text-align:center">No movements yet — add stock to begin</td></tr>'}</tbody></table></div>
      </div>
    </div>`;

  const move = (id, dir) => stockMoveModal(root, products.find((p) => p.id === id), dir);
  root.querySelectorAll('[data-in]').forEach((b) => b.onclick = () => move(b.dataset.in, 'in'));
  root.querySelectorAll('[data-out]').forEach((b) => b.onclick = () => move(b.dataset.out, 'out'));
  root.querySelector('#stockIn').onclick = () => stockMoveModal(root, products[0], 'in');
  root.querySelector('#adjust').onclick = () => stockMoveModal(root, products[0], 'adjust');
};

async function stockMoveModal(root, product, dir) {
  const products = await Store.products();
  const titles = { in: 'Stock In', out: 'Stock Out', adjust: 'Stock Adjustment' };
  const reasons = { in: ['Purchase', 'Return from customer', 'Transfer in'], out: ['Damaged', 'Expired', 'Transfer out', 'Internal use'], adjust: ['Manual correction', 'Recount', 'Theft/Loss'] };
  UI.modal({
    title: titles[dir],
    body: `<div class="field"><label>Product</label><select class="select" id="m_prod">${products.map((p) => `<option value="${p.id}" ${p.id === product?.id ? 'selected' : ''}>${UI.esc(p.name)} (${p.stock})</option>`).join('')}</select></div>
      <div class="form-grid"><div class="field"><label>Quantity</label><input class="input mono" id="m_qty" type="number" value="1"></div>
      <div class="field"><label>Reason</label><select class="select" id="m_reason">${reasons[dir].map((r) => `<option>${r}</option>`).join('')}</select></div></div>
      <div class="field"><label>Note</label><input class="input" id="m_note" placeholder="Optional reason / reference"></div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="m_ok">Confirm</button>`
  });
  document.getElementById('m_ok').onclick = async () => {
    const p = await DB.get('products', document.getElementById('m_prod').value);
    let qty = +document.getElementById('m_qty').value || 0;
    const reason = document.getElementById('m_reason').value;
    if (dir === 'out') qty = -Math.abs(qty);
    if (dir === 'adjust') { p.stock = Math.abs(+document.getElementById('m_qty').value); }
    else p.stock = Math.max(0, (p.stock || 0) + qty);
    await DB.put('products', p);
    await DB.put('stockMoves', { id: UI.uid('mv'), ts: Date.now(), product: p.name, qty: dir === 'adjust' ? 0 : qty, reason, type: dir, note: document.getElementById('m_note').value, by: App.user.name });
    Store.bust(); UI.close(); UI.toast('Stock updated'); Views.inventory(root);
  };
}

/* ------------------------------ BARCODE ------------------------------ */
Views.barcode = async (root) => {
  const products = await Store.products();
  root.innerHTML = `
    <div class="page-head"><div><h1>Barcode Management</h1><div class="sub">Generate, print & scan barcode labels</div></div></div>
    <div class="grid" style="grid-template-columns:1fr 1.4fr">
      <div class="card">
        <h3>Barcode Scanner Test</h3><p class="muted tiny">Connect a USB/Bluetooth scanner (acts as keyboard) and scan into the box, or type a code.</p>
        <div class="field" style="margin-top:12px"><input class="input mono" id="scanIn" placeholder="Scan or type barcode…" autofocus></div>
        <div id="scanResult"></div>
        <hr style="border:none;border-top:1px solid var(--border);margin:16px 0">
        <h3>Generate Barcode</h3><p class="muted tiny">Create a code for products without one.</p>
        <div class="row" style="margin-top:10px"><input class="input mono" id="genOut" readonly><button class="btn primary" id="genBtn">Generate</button></div>
      </div>
      <div class="card pad0">
        <div class="card-head" style="padding:18px 20px 4px"><h3>Printable Labels</h3><button class="btn sm primary" onclick="window.print()">🖨 Print Sheet</button></div>
        <div style="padding:0 18px 18px"><div class="grid" id="labels" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px"></div></div>
      </div>
    </div>`;

  const labels = root.querySelector('#labels');
  labels.innerHTML = products.slice(0, 12).map((p) => `
    <div class="card" style="padding:12px;text-align:center">
      <div class="tiny" style="font-weight:700;height:30px;overflow:hidden">${UI.esc(p.name)}</div>
      ${barcodeSVG(p.barcode || '0000000000000')}
      <div class="tiny mono">${p.barcode || '—'}</div>
      <div class="mono" style="font-weight:800;color:var(--primary)">${UI.money(p.price)}</div>
    </div>`).join('');

  const scan = root.querySelector('#scanIn');
  const showRes = (code) => {
    const hit = products.find((p) => (p.barcode || '') === code);
    root.querySelector('#scanResult').innerHTML = hit
      ? `<div class="card" style="margin-top:12px;background:var(--primary-soft)"><div class="row"><div class="thumb-sm">${hit.icon}</div><div class="grow"><b>${UI.esc(hit.name)}</b><div class="tiny muted">${hit.sku} · ${hit.stock} in stock</div></div><b class="mono">${UI.money(hit.price)}</b></div></div>`
      : `<div class="badge red" style="margin-top:12px">No product found for "${UI.esc(code)}"</div>`;
  };
  scan.addEventListener('keydown', (e) => { if (e.key === 'Enter') showRes(scan.value.trim()); });
  root.querySelector('#genBtn').onclick = () => { root.querySelector('#genOut').value = '6' + String(Math.floor(Math.random() * 1e12)).padStart(12, '0'); };
};

function barcodeSVG(code) {
  let bars = '', x = 0;
  for (const ch of String(code)) { const w = (+ch % 3) + 1; bars += `<rect x="${x}" y="0" width="${w}" height="46" fill="var(--text)"/>`; x += w + 2; }
  return `<svg viewBox="0 0 ${x} 46" width="100%" height="46" style="margin:6px 0">${bars}</svg>`;
}

/* ------------------------------ EXPENSES ------------------------------ */
Views.expenses = async (root) => {
  const exp = (await DB.all('expenses')).sort((a, b) => b.ts - a.ts);
  const total = exp.reduce((s, e) => s + e.amount, 0);
  const byCat = {}; exp.forEach((e) => byCat[e.category] = (byCat[e.category] || 0) + e.amount);
  const catRows = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v }));
  const monthTotal = exp.filter((e) => new Date(e.ts).getMonth() === new Date().getMonth()).reduce((s, e) => s + e.amount, 0);

  root.innerHTML = `
    <div class="page-head"><div><h1>Expenses</h1><div class="sub">Track every cost of running the business</div></div>
      <button class="btn primary" id="addExp">＋ Add Expense</button></div>
    <div class="stats" style="margin-bottom:20px">
      <div class="stat"><div class="ico o">🧾</div><div class="label">This Month</div><div class="value mono">${UI.money(monthTotal)}</div></div>
      <div class="stat"><div class="ico">📅</div><div class="label">All-time Expenses</div><div class="value mono">${UI.money(total)}</div></div>
      <div class="stat"><div class="ico c">🔁</div><div class="label">Recurring</div><div class="value mono">${exp.filter((e) => e.recurring).length}</div></div>
      <div class="stat"><div class="ico r">🏷</div><div class="label">Categories</div><div class="value mono">${catRows.length}</div></div>
    </div>
    <div class="grid" style="grid-template-columns:1.5fr 1fr">
      <div class="card pad0"><div class="card-head" style="padding:18px 20px 4px"><h3>Expense Records</h3></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Category</th><th>Note</th><th>Method</th><th>Date</th><th class="right">Amount</th><th></th></tr></thead>
        <tbody>${exp.map((e) => `<tr><td><span class="badge orange">${UI.esc(e.category)}</span> ${e.recurring ? '<span class="badge gray">🔁</span>' : ''}</td>
          <td class="muted">${UI.esc(e.note || '—')}</td><td>${e.pay}</td><td class="tiny muted">${UI.fmtDate(e.ts)}</td>
          <td class="right mono"><b>${UI.money(e.amount)}</b></td><td><button class="btn sm ghost" data-del="${e.id}">✕</button></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><div class="card-head"><h3>By Category</h3></div>${UI.bars(catRows)}</div>
    </div>`;

  root.querySelector('#addExp').onclick = () => expenseForm(root);
  root.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => UI.confirm('Delete this expense?', async () => { await DB.del('expenses', b.dataset.del); UI.toast('Deleted', 'info'); Views.expenses(root); }, { danger: true }));
};

function expenseForm(root) {
  const cats = ['Rent', 'Utilities', 'Salaries', 'Maintenance', 'Delivery', 'Supplies', 'Marketing', 'Other'];
  UI.modal({
    title: 'Add Expense',
    body: `<div class="form-grid">
      <div class="field"><label>Category</label><select class="select" id="e_cat">${cats.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div class="field"><label>Amount (${UI.currency().code})</label><input class="input mono" id="e_amt" type="number" step="${UI.currency().step}" min="0" placeholder="0"></div>
      <div class="field"><label>Payment method</label><select class="select" id="e_pay"><option>Cash</option><option>Card</option><option>Bank Transfer</option></select></div>
      <div class="field"><label>Date</label><input class="input" id="e_date" type="date" value="${new Date().toISOString().slice(0, 10)}"></div>
      <div class="field full"><label>Note</label><input class="input" id="e_note" placeholder="Description"></div>
      <div class="field full"><label class="row" style="gap:8px"><input type="checkbox" id="e_rec"> Recurring expense</label></div>
    </div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="e_ok">Save</button>`
  });
  document.getElementById('e_ok').onclick = async () => {
    const amt = +document.getElementById('e_amt').value;
    if (!amt) return UI.toast('Enter an amount', 'err');
    await DB.put('expenses', { id: UI.uid('exp'), category: document.getElementById('e_cat').value, amount: amt, pay: document.getElementById('e_pay').value, ts: new Date(document.getElementById('e_date').value).getTime(), note: document.getElementById('e_note').value, recurring: document.getElementById('e_rec').checked });
    UI.close(); UI.toast('Expense saved'); Views.expenses(root);
  };
}

/* ------------------------------ CUSTOMERS ------------------------------ */
Views.customers = async (root) => {
  const custs = await Store.customers();
  const sales = await Store.sales();
  const spent = (name) => sales.filter((s) => s.customer === name).reduce((a, s) => a + s.total, 0);
  const totalDebt = custs.reduce((s, c) => s + (c.debt || 0), 0);

  root.innerHTML = `
    <div class="page-head"><div><h1>Customers</h1><div class="sub">${custs.length} customers · ${UI.money(totalDebt)} outstanding debt</div></div>
      <button class="btn primary" id="addCust">＋ Add Customer</button></div>
    <div class="card pad0"><div class="table-wrap"><table class="tbl"><thead><tr>
      <th>Customer</th><th>Phone</th><th>Address</th><th class="right">Total Spent</th><th class="right">Debt</th><th class="right">Points</th><th></th></tr></thead>
      <tbody>${custs.map((c) => `<tr><td><div class="row"><div class="thumb-sm">👤</div><b>${UI.esc(c.name)}</b></div></td>
        <td class="mono">${UI.esc(c.phone || '—')}</td><td class="muted tiny">${UI.esc(c.address || '—')}</td>
        <td class="right mono">${UI.money(spent(c.name))}</td>
        <td class="right mono">${c.debt ? '<span class="badge red">' + UI.money(c.debt) + '</span>' : '<span class="badge green">Clear</span>'}</td>
        <td class="right mono">${c.points || 0}</td>
        <td class="row" style="gap:4px">${c.debt ? `<button class="btn sm success" data-pay="${c.id}">Pay</button>` : ''}<button class="btn sm ghost" data-edit="${c.id}">Edit</button></td></tr>`).join('')}</tbody></table></div></div>`;

  root.querySelector('#addCust').onclick = () => customerForm(root, null);
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => customerForm(root, custs.find((c) => c.id === b.dataset.edit)));
  root.querySelectorAll('[data-pay]').forEach((b) => b.onclick = () => payDebtModal(root, custs.find((c) => c.id === b.dataset.pay), 'customers'));
};

function customerForm(root, c) {
  const isNew = !c; c = c || {};
  UI.modal({
    title: isNew ? 'Add Customer' : 'Edit Customer',
    body: `<div class="form-grid">
      <div class="field full"><label>Name *</label><input class="input" id="c_name" value="${UI.esc(c.name || '')}"></div>
      <div class="field"><label>Phone</label><input class="input mono" id="c_phone" value="${UI.esc(c.phone || '')}"></div>
      <div class="field"><label>Loyalty points</label><input class="input mono" id="c_pts" type="number" value="${c.points || 0}"></div>
      <div class="field full"><label>Address</label><input class="input" id="c_addr" value="${UI.esc(c.address || '')}"></div>
      <div class="field full"><label>Notes</label><textarea class="input" id="c_note">${UI.esc(c.notes || '')}</textarea></div>
    </div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="c_ok">Save</button>`
  });
  document.getElementById('c_ok').onclick = async () => {
    const name = document.getElementById('c_name').value.trim(); if (!name) return UI.toast('Name required', 'err');
    await DB.put('customers', { id: c.id || UI.uid('cu'), name, phone: document.getElementById('c_phone').value, address: document.getElementById('c_addr').value, notes: document.getElementById('c_note').value, points: +document.getElementById('c_pts').value || 0, debt: c.debt || 0 });
    Store.bust(); UI.close(); UI.toast('Saved'); Views.customers(root);
  };
}

function payDebtModal(root, entity, store) {
  UI.modal({
    title: 'Record Payment — ' + entity.name,
    body: `<div class="kv"><span class="k">Current balance</span><b class="v mono text-red">${UI.money(entity.debt)}</b></div>
      <div class="field" style="margin-top:12px"><label>Payment amount</label><input class="input mono" id="pd_amt" type="number" value="${entity.debt}"></div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn success" id="pd_ok">Record Payment</button>`
  });
  document.getElementById('pd_ok').onclick = async () => {
    const amt = +document.getElementById('pd_amt').value || 0;
    entity.debt = Math.max(0, (entity.debt || 0) - amt);
    await DB.put(store, entity);
    await DB.put('payments', { id: UI.uid('pmt'), ts: Date.now(), party: entity.name, amount: amt, kind: store === 'customers' ? 'customer_payment' : 'supplier_payment' });
    Store.bust(); UI.close(); UI.toast('Payment recorded'); (store === 'customers' ? Views.customers : Views.suppliers)(root);
  };
}

/* ------------------------------ SUPPLIERS ------------------------------ */
Views.suppliers = async (root) => {
  const sups = await Store.suppliers();
  const purchases = (await DB.all('purchases')).sort((a, b) => b.ts - a.ts);
  const totalDebt = sups.reduce((s, x) => s + (x.debt || 0), 0);
  const canBuy = App.can('inventory'); // buying stock is an inventory action
  const supName = (id) => (sups.find((s) => s.id === id) || {}).name || '—';

  root.innerHTML = `
    <div class="page-head"><div><h1>Suppliers</h1><div class="sub">${sups.length} suppliers · ${UI.money(totalDebt)} payable</div></div>
      <div class="row">${canBuy ? '<button class="btn ghost" id="newPO">🧾 New Purchase</button>' : ''}<button class="btn primary" id="addSup">＋ Add Supplier</button></div></div>
    <div class="card pad0"><div class="table-wrap"><table class="tbl"><thead><tr>
      <th>Supplier</th><th>Company</th><th>Phone</th><th>Products</th><th class="right">We Owe</th><th></th></tr></thead>
      <tbody>${sups.map((s) => `<tr><td><div class="row"><div class="thumb-sm">🏭</div><b>${UI.esc(s.name)}</b></div></td>
        <td class="muted">${UI.esc(s.company || '—')}</td><td class="mono">${UI.esc(s.phone || '—')}</td><td class="tiny muted">${UI.esc(s.products || '—')}</td>
        <td class="right mono">${s.debt ? '<span class="badge red">' + UI.money(s.debt) + '</span>' : '<span class="badge green">Clear</span>'}</td>
        <td class="row" style="gap:4px">${canBuy ? `<button class="btn sm ghost" data-buy="${s.id}">Purchase</button>` : ''}${s.debt ? `<button class="btn sm success" data-pay="${s.id}">Pay</button>` : ''}<button class="btn sm ghost" data-edit="${s.id}">Edit</button></td></tr>`).join('')}</tbody></table></div></div>

    <div class="card pad0" style="margin-top:18px"><div class="card-head" style="padding:18px 20px 4px"><h3>Purchase History</h3><span class="badge blue">${purchases.length}</span></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Purchase #</th><th>Date</th><th>Supplier</th><th class="right">Items</th><th>Status</th><th class="right">Total</th><th></th></tr></thead>
      <tbody>${purchases.length ? purchases.slice(0, 40).map((p) => `<tr><td><b>P${p.no}</b></td><td class="muted">${UI.fmtDT(p.ts)}</td><td>${UI.esc(supName(p.supplierId))}</td>
        <td class="right mono">${p.items.reduce((a, i) => a + i.qty, 0)}</td>
        <td>${p.paid ? '<span class="badge green">Paid</span>' : '<span class="badge orange">On account</span>'}</td>
        <td class="right mono"><b>${UI.money(p.total)}</b></td>
        <td><button class="btn sm ghost" data-view="${p.id}">View</button></td></tr>`).join('')
        : '<tr><td colspan="7" class="muted" style="padding:24px;text-align:center">No purchases yet — record one with “New Purchase”.</td></tr>'}</tbody></table></div></div>`;

  root.querySelector('#addSup').onclick = () => supplierForm(root, null);
  const npo = root.querySelector('#newPO'); if (npo) npo.onclick = () => purchaseModal(root, null);
  root.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => purchaseModal(root, b.dataset.buy));
  root.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => supplierForm(root, sups.find((s) => s.id === b.dataset.edit)));
  root.querySelectorAll('[data-pay]').forEach((b) => b.onclick = () => payDebtModal(root, sups.find((s) => s.id === b.dataset.pay), 'suppliers'));
  root.querySelectorAll('[data-view]').forEach((b) => b.onclick = () => purchaseView(purchases.find((p) => p.id === b.dataset.view), supName));
};

/* Record a purchase from a supplier: adds stock, logs stock-in movements,
   updates the product's latest cost, and adds to what we owe (unless paid now). */
async function purchaseModal(root, supplierId) {
  const sups = await Store.suppliers();
  const products = (await Store.products()).filter((p) => p.active !== false);
  if (!sups.length) return UI.toast('Add a supplier first', 'warn');
  if (!products.length) return UI.toast('Add products first', 'warn');

  const lines = []; // {id, qty, cost}
  UI.modal({
    title: 'New Purchase', wide: true,
    body: `<div class="form-grid">
        <div class="field"><label>Supplier</label><select class="select" id="po_sup">${sups.map((s) => `<option value="${s.id}" ${s.id === supplierId ? 'selected' : ''}>${UI.esc(s.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Payment</label><select class="select" id="po_paid"><option value="0">On account (add to payable)</option><option value="1">Paid now</option></select></div>
      </div>
      <div class="section-title" style="margin-top:6px">Items</div>
      <div class="row" style="gap:8px;align-items:flex-end">
        <div class="field grow" style="margin:0"><label>Product</label><select class="select" id="po_prod">${products.map((p) => `<option value="${p.id}" data-cost="${p.cost}">${UI.esc(p.name)} · stock ${p.stock}</option>`).join('')}</select></div>
        <div class="field" style="margin:0;width:90px"><label>Qty</label><input class="input mono" id="po_qty" type="number" min="1" value="1"></div>
        <div class="field" style="margin:0;width:120px"><label>Unit cost</label><input class="input mono" id="po_cost" type="number" step="${UI.currency().step}" min="0" value="${products[0].cost}"></div>
        <button class="btn primary" id="po_add" style="margin-bottom:14px">Add</button>
      </div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Product</th><th class="right">Qty</th><th class="right">Cost</th><th class="right">Subtotal</th><th></th></tr></thead><tbody id="po_body"></tbody></table></div>
      <div class="sum-row total" style="margin-top:12px"><span>Purchase total</span><span class="mono" id="po_total">${UI.money(0)}</span></div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="po_save" disabled>Record Purchase</button>`
  });

  const prodSel = document.getElementById('po_prod');
  const costIn = document.getElementById('po_cost');
  prodSel.onchange = () => { costIn.value = prodSel.selectedOptions[0].dataset.cost; };
  const redraw = () => {
    document.getElementById('po_body').innerHTML = lines.map((l, idx) => {
      const p = products.find((x) => x.id === l.id);
      return `<tr><td>${UI.esc(p.name)}</td><td class="right mono">${l.qty}</td><td class="right mono">${UI.money(l.cost)}</td><td class="right mono">${UI.money(l.qty * l.cost)}</td><td><button class="btn sm ghost" data-rm="${idx}">✕</button></td></tr>`;
    }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:16px">No items added</td></tr>';
    const total = lines.reduce((a, l) => a + l.qty * l.cost, 0);
    document.getElementById('po_total').textContent = UI.money(total);
    document.getElementById('po_save').disabled = lines.length === 0;
    document.querySelectorAll('#po_body [data-rm]').forEach((b) => b.onclick = () => { lines.splice(+b.dataset.rm, 1); redraw(); });
  };
  redraw();
  document.getElementById('po_add').onclick = () => {
    const id = prodSel.value; const qty = Math.max(1, +document.getElementById('po_qty').value || 1); const cost = UI.roundTo(costIn.value);
    const existing = lines.find((l) => l.id === id && l.cost === cost);
    if (existing) existing.qty += qty; else lines.push({ id, qty, cost });
    document.getElementById('po_qty').value = 1; redraw();
  };
  document.getElementById('po_save').onclick = () => processPurchase(root, document.getElementById('po_sup').value, document.getElementById('po_paid').value === '1', lines, products);
}

async function processPurchase(root, supplierId, paid, lines, products) {
  const all = await DB.all('purchases');
  const no = 1000 + all.length + 1;
  const total = lines.reduce((a, l) => a + l.qty * l.cost, 0);
  const items = lines.map((l) => ({ id: l.id, name: (products.find((p) => p.id === l.id) || {}).name, qty: l.qty, cost: l.cost }));

  await DB.put('purchases', {
    id: UI.uid('po'), no, ts: Date.now(), supplierId, items, total, paid,
    by: App.user.name, status: paid ? 'paid' : 'unpaid'
  });

  // add stock, log movement, refresh latest cost
  for (const l of lines) {
    const p = await DB.get('products', l.id);
    if (!p) continue;
    p.stock = (p.stock || 0) + l.qty;
    p.cost = l.cost; // latest purchase cost becomes the product cost
    await DB.put('products', p);
    await DB.put('stockMoves', { id: UI.uid('mv'), ts: Date.now(), product: p.name, qty: l.qty, reason: 'Purchase', type: 'in', note: `PO P${no}`, by: App.user.name });
  }
  // on account -> increase payable
  if (!paid) {
    const sup = await DB.get('suppliers', supplierId);
    if (sup) { sup.debt = (sup.debt || 0) + total; await DB.put('suppliers', sup); }
  }
  Store.bust(); UI.close();
  UI.toast(`Purchase P${no} recorded · ${UI.money(total)}`);
  Views.suppliers(root);
}

function purchaseView(po, supName) {
  UI.modal({
    title: `Purchase P${po.no}`,
    body: `<div class="kv"><span class="k">Supplier</span><b class="v">${UI.esc(supName(po.supplierId))}</b></div>
      <div class="kv"><span class="k">Date</span><b class="v">${new Date(po.ts).toLocaleString()}</b></div>
      <div class="kv"><span class="k">Recorded by</span><b class="v">${UI.esc(po.by || '—')}</b></div>
      <div class="kv"><span class="k">Payment</span><b class="v">${po.paid ? 'Paid' : 'On account'}</b></div>
      <div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Product</th><th class="right">Qty</th><th class="right">Cost</th><th class="right">Subtotal</th></tr></thead>
      <tbody>${po.items.map((i) => `<tr><td>${UI.esc(i.name)}</td><td class="right mono">${i.qty}</td><td class="right mono">${UI.money(i.cost)}</td><td class="right mono">${UI.money(i.qty * i.cost)}</td></tr>`).join('')}</tbody></table></div>
      <div class="sum-row total" style="margin-top:12px"><span>Total</span><span class="mono">${UI.money(po.total)}</span></div>`,
    footer: `<button class="btn primary" data-close>Close</button>`
  });
}

function supplierForm(root, s) {
  const isNew = !s; s = s || {};
  UI.modal({
    title: isNew ? 'Add Supplier' : 'Edit Supplier',
    body: `<div class="form-grid">
      <div class="field"><label>Contact name *</label><input class="input" id="s_name" value="${UI.esc(s.name || '')}"></div>
      <div class="field"><label>Company</label><input class="input" id="s_comp" value="${UI.esc(s.company || '')}"></div>
      <div class="field"><label>Phone</label><input class="input mono" id="s_phone" value="${UI.esc(s.phone || '')}"></div>
      <div class="field"><label>Balance owed</label><input class="input mono" id="s_debt" type="number" value="${s.debt || 0}"></div>
      <div class="field full"><label>Products supplied</label><input class="input" id="s_prod" value="${UI.esc(s.products || '')}"></div>
    </div>`,
    footer: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="s_ok">Save</button>`
  });
  document.getElementById('s_ok').onclick = async () => {
    const name = document.getElementById('s_name').value.trim(); if (!name) return UI.toast('Name required', 'err');
    await DB.put('suppliers', { id: s.id || UI.uid('s'), name, company: document.getElementById('s_comp').value, phone: document.getElementById('s_phone').value, products: document.getElementById('s_prod').value, debt: +document.getElementById('s_debt').value || 0 });
    Store.bust(); UI.close(); UI.toast('Saved'); Views.suppliers(root);
  };
}
