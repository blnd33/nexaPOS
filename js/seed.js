/* =====================================================================
   NEXA — Demo data seeder (runs once on first launch)
   ===================================================================== */
const Seed = (() => {
  const emoji = ['🥤', '🍫', '🍞', '🧴', '☕', '🧃', '🍪', '🧀', '🥛', '🍚', '🧻', '🔋', '💊', '🧼', '🍟', '🥫'];

  async function run() {
    const done = await DB.setting('seeded');
    if (done) return;

    const cats = [
      { id: 'c1', name: 'Beverages', icon: '🥤' },
      { id: 'c2', name: 'Snacks', icon: '🍫' },
      { id: 'c3', name: 'Groceries', icon: '🛒' },
      { id: 'c4', name: 'Household', icon: '🧴' },
      { id: 'c5', name: 'Electronics', icon: '🔋' },
      { id: 'c6', name: 'Health', icon: '💊' }
    ];
    await DB.bulk('categories', cats);

    const names = [
      ['Cola Can 330ml', 'c1', 0.35, 0.75, 120], ['Mineral Water 1.5L', 'c1', 0.20, 0.50, 200],
      ['Orange Juice 1L', 'c1', 0.90, 1.80, 45], ['Energy Drink', 'c1', 0.70, 1.50, 8],
      ['Espresso Coffee 250g', 'c1', 3.20, 6.50, 30], ['Milk 1L', 'c1', 0.80, 1.40, 60],
      ['Chocolate Bar', 'c2', 0.40, 1.00, 90], ['Potato Chips', 'c2', 0.55, 1.25, 15],
      ['Cookies Pack', 'c2', 0.60, 1.40, 40], ['Peanuts 200g', 'c2', 0.75, 1.60, 25],
      ['White Rice 5kg', 'c3', 3.50, 6.00, 35], ['Sugar 1kg', 'c3', 0.70, 1.20, 5],
      ['Cooking Oil 1L', 'c3', 1.80, 3.00, 22], ['Pasta 500g', 'c3', 0.45, 0.95, 70],
      ['Cheese Block 500g', 'c3', 2.80, 4.50, 18], ['Dish Soap', 'c4', 0.90, 1.80, 33],
      ['Toilet Paper 8pk', 'c4', 2.10, 3.90, 27], ['Laundry Powder 2kg', 'c4', 3.40, 5.90, 12],
      ['AA Batteries 4pk', 'c5', 1.20, 2.80, 50], ['USB-C Cable', 'c5', 1.50, 4.50, 20],
      ['Phone Charger 20W', 'c5', 3.80, 8.90, 9], ['LED Bulb 9W', 'c5', 1.10, 2.50, 40],
      ['Pain Relief 20tab', 'c6', 0.80, 2.20, 6], ['Vitamin C 30tab', 'c6', 1.90, 4.20, 30],
      ['Hand Sanitizer', 'c6', 0.60, 1.50, 44], ['Face Mask 10pk', 'c6', 0.90, 2.00, 55]
    ];
    const products = names.map((n, i) => ({
      id: 'p' + (i + 1), name: n[0], category: n[1], cost: n[2], price: n[3], wholesale: +(n[3] * 0.85).toFixed(2),
      stock: n[4], minStock: 10, barcode: '6' + String(220000000000 + i * 137).padStart(12, '0'),
      sku: 'SKU-' + String(1000 + i), unit: 'pcs', supplier: 's' + ((i % 3) + 1), active: true,
      icon: emoji[i % emoji.length], expiry: n[1] === 'c3' || n[1] === 'c6' ? Date.now() + 86400000 * (30 + i * 5) : null
    }));
    await DB.bulk('products', products);

    await DB.bulk('suppliers', [
      { id: 's1', name: 'Metro Wholesale', company: 'Metro Trading Co.', phone: '+964 770 111 2233', debt: 1240.50, products: 'Beverages, Groceries' },
      { id: 's2', name: 'FreshLine Distributors', company: 'FreshLine Ltd.', phone: '+964 750 445 6677', debt: 0, products: 'Snacks, Household' },
      { id: 's3', name: 'TechParts Supply', company: 'TechParts LLC', phone: '+964 751 998 1020', debt: 560.00, products: 'Electronics, Health' }
    ]);

    await DB.bulk('customers', [
      { id: 'cu1', name: 'Walk-in Customer', phone: '', debt: 0, points: 0, address: '' },
      { id: 'cu2', name: 'Ahmed Karim', phone: '+964 770 555 1234', debt: 45.50, points: 320, address: 'Erbil, 60m St.' },
      { id: 'cu3', name: 'Sara Ali', phone: '+964 750 222 8899', debt: 0, points: 180, address: 'Sulaymaniyah' },
      { id: 'cu4', name: 'Rojin Cafe', phone: '+964 751 333 4455', debt: 220.00, points: 900, address: 'Duhok Center' }
    ]);

    await DB.bulk('users', [
      { id: 'u1', name: 'Owner Admin', role: 'Super Admin', pin: '1234', active: true, email: 'owner@nexa.app' },
      { id: 'u2', name: 'Diyar M.', role: 'Manager', pin: '2222', active: true, email: 'diyar@nexa.app' },
      { id: 'u3', name: 'Lana K.', role: 'Cashier', pin: '3333', active: true, email: 'lana@nexa.app' },
      { id: 'u4', name: 'Hemn A.', role: 'Accountant', pin: '4444', active: true, email: 'hemn@nexa.app' },
      { id: 'u5', name: 'Aland S.', role: 'Inventory Staff', pin: '5555', active: false, email: 'aland@nexa.app' }
    ]);

    // Generate ~60 sales across last 14 days
    const sales = []; const cashiers = ['Lana K.', 'Diyar M.', 'Owner Admin'];
    const pays = ['Cash', 'Card', 'Cash', 'Split', 'Cash'];
    for (let d = 13; d >= 0; d--) {
      const count = 6 + Math.floor(Math.random() * 7);
      for (let k = 0; k < count; k++) {
        const items = []; const n = 1 + Math.floor(Math.random() * 4); let sub = 0, cost = 0;
        for (let j = 0; j < n; j++) {
          const p = products[Math.floor(Math.random() * products.length)];
          const q = 1 + Math.floor(Math.random() * 3);
          items.push({ id: p.id, name: p.name, price: p.price, qty: q, cost: p.cost });
          sub += p.price * q; cost += p.cost * q;
        }
        const disc = Math.random() < 0.25 ? +(sub * 0.05).toFixed(2) : 0;
        const total = +(sub - disc).toFixed(2);
        // Spread sales across business hours (09:00–20:00) and never into the future,
        // otherwise "today" would list sales that haven't happened yet.
        const day = new Date(); day.setDate(day.getDate() - d); day.setHours(9, 0, 0, 0);
        let ts = day.getTime() + Math.floor(Math.random() * 11 * 3600000);
        if (ts > Date.now()) ts = Date.now() - Math.floor(Math.random() * 3600000);
        sales.push({
          id: UI.uid('inv'), no: 0, ts, items, subtotal: +sub.toFixed(2), discount: disc, tax: 0,
          total, cost: +cost.toFixed(2), profit: +(total - cost).toFixed(2),
          pay: pays[Math.floor(Math.random() * pays.length)], cashier: cashiers[Math.floor(Math.random() * cashiers.length)],
          customer: 'Walk-in Customer', status: 'completed', type: 'sale'
        });
      }
    }
    sales.sort((a, b) => a.ts - b.ts).forEach((s, i) => s.no = 1001 + i);
    await DB.bulk('sales', sales);

    // Expenses
    const exCats = [['Rent', 'c-rent'], ['Utilities', 'c-util'], ['Salaries', 'c-sal'], ['Maintenance', 'c-main'], ['Delivery', 'c-del'], ['Supplies', 'c-sup']];
    const expenses = [];
    for (let d = 12; d >= 0; d -= 3) {
      const e = exCats[Math.floor(Math.random() * exCats.length)];
      expenses.push({
        id: UI.uid('exp'), ts: Date.now() - d * 86400000, category: e[0], amount: +(15 + Math.random() * 95).toFixed(2),
        pay: 'Cash', note: e[0] + ' expense', recurring: e[0] === 'Rent'
      });
    }
    await DB.bulk('expenses', expenses);

    await DB.setting('store', {
      name: 'Nexa Market', phone: '+964 770 000 1122', address: 'Main Street, City Center',
      currency: 'USD', tax: 0, footer: 'Thank you for shopping with us!', logo: ''
    });
    await DB.setting('currency', 'USD');
    await DB.setting('fxRate', 1320);
    await DB.setting('drawer', { opening: 200, ts: Date.now() });
    await DB.setting('seeded', true);
    console.log('[Nexa] Demo data seeded.');
  }
  return { run };
})();
window.Seed = Seed;
