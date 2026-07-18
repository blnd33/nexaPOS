/* =====================================================================
   NEXA — Localization (Arabic)
   Templates stay in English; when Arabic is active the rendered DOM is
   translated by exact text-node match. Dynamic values (names, money, dates)
   never match a key, so they're left untouched. Kurdish falls back to English
   for now (no dictionary yet).
   ===================================================================== */
const I18N = {
  ar: {
    // Brand / chrome
    'BUSINESS OS': 'نظام الأعمال', 'POS & BUSINESS OS': 'نقاط البيع ونظام الأعمال',
    'Online': 'متصل', 'Offline': 'غير متصل', 'Offline Mode': 'وضع عدم الاتصال',
    '＋ Sale': '＋ بيع', '＋ New Sale': '＋ بيع جديد', 'View Reports': 'عرض التقارير',
    // Nav groups
    'Main': 'الرئيسية', 'Catalog': 'الكتالوج', 'Finance': 'المالية', 'People': 'الأشخاص', 'System': 'النظام',
    // Nav items
    'Dashboard': 'لوحة التحكم', 'POS Checkout': 'نقطة البيع', 'Products': 'المنتجات', 'Inventory': 'المخزون',
    'Barcode': 'الباركود', 'Financial Center': 'المركز المالي', 'Expenses': 'المصروفات', 'Invoices': 'الفواتير',
    'Reports': 'التقارير', 'Customers': 'العملاء', 'Suppliers': 'الموردون', 'Users & Roles': 'المستخدمون والصلاحيات',
    'Settings': 'الإعدادات', 'Backup & Restore': 'النسخ والاستعادة', 'Offline Status': 'حالة الاتصال',
    // Common actions
    'Save': 'حفظ', 'Cancel': 'إلغاء', 'Edit': 'تعديل', 'Delete': 'حذف', 'Add': 'إضافة', 'Close': 'إغلاق',
    'Print': '🖨 طباعة', 'Apply': 'تطبيق', 'Remove': 'إزالة', 'Confirm': 'تأكيد', 'Please confirm': 'يرجى التأكيد',
    'View': 'عرض', 'Refund': 'استرجاع', 'Pay': 'دفع', 'Save Product': 'حفظ المنتج', 'View only': 'عرض فقط',
    // Common labels
    'Name': 'الاسم', 'Phone': 'الهاتف', 'Address': 'العنوان', 'Notes': 'ملاحظات', 'Note': 'ملاحظة',
    'Status': 'الحالة', 'Active': 'نشط', 'Inactive': 'غير نشط', 'Category': 'الفئة', 'Categories': 'الفئات',
    'SKU': 'رمز المنتج', 'Unit type': 'نوع الوحدة', 'Supplier': 'المورد', 'Amount': 'المبلغ', 'Date': 'التاريخ',
    'Payment': 'الدفع', 'Payment method': 'طريقة الدفع', 'Total': 'الإجمالي', 'Subtotal': 'المجموع الفرعي',
    'Discount': 'الخصم', 'Items': 'العناصر', 'Time': 'الوقت', 'Cashier': 'الكاشير', 'Customer': 'العميل',
    'Company': 'الشركة', 'Min': 'الحد الأدنى', 'Cost': 'التكلفة', 'Price': 'السعر', 'Stock': 'المخزون',
    'Role': 'الصلاحية', 'Email': 'البريد الإلكتروني', 'Revenue': 'الإيرادات', 'Profit': 'الربح',
    // Buttons (with icons/glyphs as they appear)
    '＋ Add Product': '＋ إضافة منتج', '🏷 Categories': '🏷 الفئات', '＋ Add Customer': '＋ إضافة عميل',
    '＋ Add Supplier': '＋ إضافة مورد', '＋ Add User': '＋ إضافة مستخدم', '＋ Add Expense': '＋ إضافة مصروف',
    '🧾 New Purchase': '🧾 شراء جديد', 'New Purchase': 'شراء جديد', 'Purchase': 'شراء', 'Record Purchase': 'تسجيل الشراء',
    // Dashboard
    'Business Overview': 'نظرة عامة على النشاط', "Today's Sales": 'مبيعات اليوم', 'Net Profit (Today)': 'صافي الربح (اليوم)',
    'Expenses (Today)': 'مصروفات اليوم', 'Cash in Drawer': 'النقد في الدرج', 'Total Orders': 'إجمالي الطلبات',
    'Total Revenue': 'إجمالي الإيرادات', 'Inventory Value': 'قيمة المخزون', 'Low-stock Items': 'أصناف منخفضة المخزون',
    'Needs attention': 'يحتاج انتباه', 'All good': 'كل شيء جيد', 'Profit & Loss': 'الأرباح والخسائر',
    'Gross Sales': 'إجمالي المبيعات', 'Cost of Goods': 'تكلفة البضاعة', 'Gross Profit': 'إجمالي الربح',
    'Net Profit': 'صافي الربح', 'This month': 'هذا الشهر', 'Top-selling Products': 'المنتجات الأكثر مبيعاً',
    'Low-stock Alerts': 'تنبيهات نقص المخزون', 'Recent Sales': 'المبيعات الأخيرة', 'Best Cashier': 'أفضل كاشير',
    'Performance': 'الأداء', 'Top': 'الأول', 'Invoice': 'فاتورة', 'Details →': 'التفاصيل →', 'All →': 'الكل →',
    'Everything is well stocked 👍': 'كل الأصناف متوفرة 👍',
    // POS
    'All Items': 'كل الأصناف', 'Current Order': 'الطلب الحالي', 'Walk-in Customer': 'عميل عابر',
    '👤 Customer': '👤 العميل', '％ Discount': '％ خصم', '⏸ Hold': '⏸ تعليق', 'Cash': 'نقدي', 'Card': 'بطاقة',
    'Split': 'مقسّم', 'Account': 'آجل', 'Exact': 'المبلغ بالضبط', 'Clear': 'مسح', 'Change due': 'الباقي',
    '💵 Cash': '💵 نقدي', '💳 Card': '💳 بطاقة', '🔀 Split': '🔀 مقسّم', '📝 Account': '📝 آجل',
    'Cart is empty': 'السلة فارغة', 'Tap products to add': 'اضغط على المنتجات للإضافة', 'Select Customer': 'اختر العميل',
    'Apply Discount': 'تطبيق خصم', 'Beverages': 'مشروبات', 'Snacks': 'وجبات خفيفة', 'Groceries': 'بقالة',
    'Household': 'منزلية', 'Electronics': 'إلكترونيات', 'Health': 'صحة',
    // Login
    'Welcome back 👋': 'مرحباً بعودتك 👋', 'Sign in to your Nexa workspace.': 'سجّل الدخول إلى مساحة عمل Nexa.',
    'SELECT USER': 'اختر المستخدم', 'PIN': 'الرمز السري', 'Sign In →': 'تسجيل الدخول →',
    'Your business,': 'نشاطك التجاري،', 'fully in control': 'تحت سيطرتك بالكامل', '— even offline.': '— حتى بدون إنترنت.',
    'Works with zero internet — never stops selling': 'يعمل بدون إنترنت — لا يتوقف البيع أبداً',
    'Fast checkout, barcode scanning & receipt printing': 'دفع سريع ومسح باركود وطباعة إيصالات',
    'Full inventory, finance & reports in one place': 'المخزون والمالية والتقارير في مكان واحد',
    'Data stored safely on your device': 'بياناتك محفوظة بأمان على جهازك',
    'Sign out of Nexa?': 'تسجيل الخروج من Nexa؟',
    // Settings
    'Store': 'المتجر', 'Currency': 'العملة', 'Receipt & Invoice': 'الإيصال والفاتورة',
    'Appearance & Language': 'المظهر واللغة', 'Data & Offline': 'البيانات والاتصال', 'Store name': 'اسم المتجر',
    'Save Store Info': 'حفظ معلومات المتجر', 'Theme': 'المظهر', 'Light': 'فاتح', 'Dark': 'داكن',
    'Language & Direction': 'اللغة والاتجاه', 'Selling currency': 'عملة البيع', 'Exchange rate': 'سعر الصرف',
    'Preview': 'معاينة', 'Team Members': 'أعضاء الفريق', 'Roles & Permissions': 'الأدوار والصلاحيات',
    'No access': 'لا يوجد وصول', 'Language': 'اللغة', 'Toggle theme': 'تبديل المظهر',
    // Placeholders
    'Search products, invoices, customers…': 'ابحث في المنتجات والفواتير والعملاء…',
    'Search product or scan barcode…': 'ابحث عن منتج أو امسح الباركود…',
    'Search name, SKU, barcode…': 'ابحث بالاسم أو الرمز أو الباركود…',
    'Enter PIN': 'أدخل الرمز السري', 'Search customer…': 'ابحث عن عميل…',
    'Search invoice #, cashier…': 'ابحث برقم الفاتورة أو الكاشير…'
  }
};

/* Translate a subtree in place. Only whole, exactly-matching text nodes and
   placeholders are replaced, so mixed/dynamic content is never mangled. */
function translateTree(node, lang) {
  const dict = I18N[lang];
  if (!node || !dict) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  texts.forEach((n) => {
    const key = n.nodeValue.trim();
    if (key && dict[key] !== undefined) n.nodeValue = n.nodeValue.replace(key, dict[key]);
  });
  const scope = node.querySelectorAll ? node : document;
  (node.querySelectorAll ? node.querySelectorAll('[placeholder]') : []).forEach((el) => {
    const key = el.getAttribute('placeholder').trim();
    if (dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
  });
  (node.querySelectorAll ? node.querySelectorAll('[title]') : []).forEach((el) => {
    const key = el.getAttribute('title').trim();
    if (dict[key] !== undefined) el.setAttribute('title', dict[key]);
  });
}
window.I18N = I18N;
window.translateTree = translateTree;
