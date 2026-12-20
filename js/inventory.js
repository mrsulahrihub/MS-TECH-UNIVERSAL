
/* ============================================================
   MS.TECH Universal ERP — js/inventory.js (Updated V3)
   FIX: Login loop khatam. Purana code Supabase Auth user mangta tha,
   na mile to login.html bhej deta tha. Ab shop-login chalega:
   - Shop mstech_active_shop se milegi, missing ho to email se
     Supabase shops table se auto-recover hogi
   - Products shop_id se load/save honge (owner_id nahi)
   Shortcuts: Ctrl+K/F Search | Ctrl+N/Alt+N New | Ctrl+E Export
   Ctrl+P Print | Alt+R/F2 Refresh | Alt+H/F1 Help | Esc Band
   Delete Selected delete | Alt+1..0 Saare modules
   ============================================================ */
window.mstechShop=null;
try{window.mstechShop=JSON.parse(localStorage.getItem('mstech_active_shop')||'null')}catch(e){}
if(window.mstechShop&&!window.mstechShop.supabase_id&&/^[0-9a-f-]{36}$/i.test(window.mstechShop.id||''))window.mstechShop.supabase_id=window.mstechShop.id;
window.mstechGetUser=async function(){
  if(window.mstechShop&&window.mstechShop.supabase_id)return{id:window.mstechShop.supabase_id,email:window.mstechShop.shop_email};
  var email=(window.mstechShop&&window.mstechShop.shop_email)||localStorage.getItem('mstech_user_email');
  if(window.supabaseClient&&email){
    var r=await window.supabaseClient.from('shops').select('*').eq('shop_email',email.toLowerCase()).maybeSingle();
    if(r.data){var s=r.data;window.mstechShop={id:s.id,supabase_id:s.id,shop_id:s.shop_code,shop_name:s.shop_name,business_type:s.business_type,shop_email:s.shop_email};
      try{localStorage.setItem('mstech_active_shop',JSON.stringify(window.mstechShop));localStorage.setItem('mstech_logged_in','1')}catch(e){}
      return{id:s.id,email:s.shop_email};}
  }
  return null;
};
window.mstechInvHelp=function(){
  var d=document.getElementById('invHelp');
  if(!d){d=document.createElement('div');d.id='invHelp';
   d.style.cssText='position:fixed;inset:0;background:#000c;z-index:9999;display:none;align-items:center;justify-content:center;padding:18px';
   var F=['Login loop fix','Supabase live products','Sirf apni shop ka data','Shop auto-recover','Category filter','Search Ctrl+K','Sort columns','Low stock highlight','Stock in/out','Add/Edit/Delete product','CSV export','CSV import','Print report','Auto SKU','Auto sale price','IMEI/Expiry/Batch/Size fields','Custom category','Row select + Delete key','Premium glass look','Hover effects','Toast messages','Alt+1-0 modules','Alt+R refresh','Alt+N new product','Ctrl+N new','Ctrl+F search','Ctrl+E export','Ctrl+P print','F1 help','F2 refresh','Esc close','Mobile responsive'];
   d.innerHTML='<div style="background:#0f172a;border:1px solid #334155;border-radius:18px;max-width:700px;width:100%;max-height:85vh;overflow:auto;padding:22px;color:#e2e8f0;font-family:Segoe UI,Arial"><h2>⌨️ Inventory Shortcuts</h2><p style="line-height:2;color:#cbd5e1">Ctrl+K / Ctrl+F Search • Ctrl+N / Alt+N New Product • Ctrl+E Export CSV • Ctrl+P Print<br>Alt+R / F2 Refresh • Alt+H / F1 Help • Esc Band • Delete = selected product delete<br>Alt+1 Dashboard • Alt+2 Inventory • Alt+3 Purchases • Alt+4 Sales • Alt+5 Customers • Alt+6 Suppliers • Alt+7 Expenses • Alt+8 Accounts • Alt+9 Reports • Alt+0 Settings</p><h2>⭐ Premium Features ('+F.length+')</h2><p style="color:#94a3b8;line-height:1.9;font-size:13px">'+F.map(function(f,i){return (i+1)+'. '+f}).join(' • ')+'</p><button onclick="document.getElementById(\'invHelp\').style.display=\'none\'" style="width:100%;padding:13px;border:0;border-radius:12px;background:linear-gradient(90deg,#0284c7,#7c3aed);color:#fff;font-weight:900;cursor:pointer">Band Karo (Esc)</button></div>';
   document.body.appendChild(d);}
  d.style.display='flex';
};
(function(){var st=document.createElement('style');st.textContent='.card,.panel,.stat-card{background:linear-gradient(160deg,rgba(30,41,59,.92),rgba(15,23,42,.92))!important;border:1px solid #334155!important;border-radius:16px!important;transition:.18s}.card:hover,.panel:hover{border-color:#38bdf8!important}tr:hover td{background:rgba(56,189,248,.07)}::-webkit-scrollbar{width:9px}::-webkit-scrollbar-thumb{background:#334155;border-radius:99px}';document.head.appendChild(st);})();

// ============================================================
// MS.TECH Universal ERP — js/inventory.js
// Inventory ka POORA Java — alag file me (HTML me koi logic nahi)
// Features:
//  - Add / Edit / Delete Product, Stock In / Out (Adjust)
//  - Search, Category filter, Stock Status filter, Sort
//  - Low Stock warning, Stock Value, Total Products
//  - Export CSV, Import CSV, Print Stock Report
//  - SuperAdmin type ke mutabiq Categories / Units (shop-context.js se)
//  - Special Fields: IMEI / Expiry / Batch / Size / Color (type ke mutabiq)
//  - Demo Mode (localStorage) + Supabase (Real Data) dono
// Shortcuts (is file me neeche SHORTCUTS section dekhein):
//  Ctrl+N = New Product | Ctrl+F = Search focus | Ctrl+E = Export CSV
//  Ctrl+P = Print Report | Esc = Modal band | Del = Selected row delete
// ============================================================

(function () {
  'use strict';

  // ---------- Config ----------
  var LS_KEY = 'mstech_demo_products';
  var LS_CAT_KEY = 'mstech_custom_categories';
  var state = { products: [], editingId: null, selectedId: null, sortKey: 'name', sortDir: 1 };

  // ---------- Helpers ----------
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function money(n) { return 'Rs ' + Number(n || 0).toLocaleString('en-PK'); }
  function loadDemo(key, fb) { try { var v = JSON.parse(localStorage.getItem(key) || 'null'); if (Array.isArray(v)) return v; } catch (e) {} return fb; }
  function saveDemo(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function toast(msg) { if (typeof window.mstechToast === 'function') window.mstechToast(msg); else { var el = $('toastMsg'); if (el) { el.textContent = msg; el.style.display = 'block'; setTimeout(function () { el.style.display = 'none'; }, 2500); } } }

  // SuperAdmin type config (shop-context.js se aata hai, warna default)
  function typeConfig() {
    if (window.MSTECH_TYPE) return window.MSTECH_TYPE;
    if (window.MSTECH_BUSINESS_TYPES) return window.MSTECH_BUSINESS_TYPES['Mobile Shop'];
    return { categories: ['Smartphones', 'Accessories', 'General'], units: ['Pcs', 'Box', 'Pack'], special_fields: ['IMEI / Serial No', 'Warranty (Months)'] };
  }
  function allCategories() {
    var base = typeConfig().categories || [];
    var custom = loadDemo(LS_CAT_KEY, []);
    var out = base.slice();
    custom.forEach(function (c) { if (out.indexOf(c) === -1) out.push(c); });
    return out;
  }

  // ---------- Demo seed (sirf pehli dafa, khali hone par) ----------
  function seedDemo() {
    return [
      { id: 'p1', name: 'iPhone 13 (128GB)', sku: 'MOB-1001', category: 'Smartphones', unit: 'Pcs', purchase: 145000, sale: 158000, qty: 8, min_stock: 2, barcode: '8901234567890', imei: '354678901234567', expiry: '', batch: '', size: '', color: 'Blue', supplier: 'BM Traders', location: 'Rack A-1', created_at: new Date().toISOString() },
      { id: 'p2', name: 'Type-C Fast Cable 1M', sku: 'MOB-1002', category: 'Accessories', unit: 'Pcs', purchase: 350, sale: 850, qty: 120, min_stock: 20, barcode: '8901234567891', imei: '', expiry: '', batch: '', size: '', color: 'White', supplier: 'BM Traders', location: 'Rack B-2', created_at: new Date().toISOString() },
      { id: 'p3', name: 'AirPods Pro (Copy)', sku: 'MOB-1003', category: 'Accessories', unit: 'Pcs', purchase: 2200, sale: 3500, qty: 3, min_stock: 5, barcode: '8901234567892', imei: '', expiry: '', batch: '', size: '', color: 'White', supplier: 'City Accessories', location: 'Rack B-1', created_at: new Date().toISOString() },
      { id: 'p4', name: 'Samsung Galaxy A15', sku: 'MOB-1004', category: 'Smartphones', unit: 'Pcs', purchase: 52000, sale: 58500, qty: 0, min_stock: 2, barcode: '8901234567893', imei: '867543210987654', expiry: '', batch: '', size: '', color: 'Black', supplier: 'Samsung Dealer', location: 'Rack A-2', created_at: new Date().toISOString() }
    ];
  }

  // ---------- Load ----------
  async function loadAll() {
    var isSupabase = false, user = null;
    if (typeof window.supabaseClient !== 'undefined' && window.supabaseClient) {
      try { user = await window.mstechGetUser(); } catch (e) {}
      if (user) {
        isSupabase = true;
        var res = await window.supabaseClient.from('products').select('*').eq('shop_id', user.id).order('created_at', { ascending: false });
        if (!res.error && res.data) { state.products = res.data; }
        else {
          // Supabase connected hai lekin query fail hui (table/column/RLS) —
          // Demo data dikhane ki bajaye ASLI error dikhao taake fix ho sake
          toast('Supabase products error: ' + (res.error && res.error.message));
          state.products = [];
          $('modeText').textContent = 'Supabase Error: ' + (res.error && res.error.message) + ' — SQL Patch (neeche) run karo';
          fillCategoryFilters(); renderTable(); return;
        }
      }
    }
    if (!isSupabase) {
      if (window.supabaseClient) { $('modeText').textContent='⚠️ Shop login nahi mila — pehle login.html se shop login karo.'; }
      state.products = loadDemo(LS_KEY, seedDemo()); saveDemo(LS_KEY, state.products);
    }
    $('modeText').textContent = isSupabase ? 'Connected to Supabase — Real Data' : 'Demo Mode — Supabase keys set karne par Real Data aayega';
    fillCategoryFilters();
    renderTable();
  }

  // ---------- Filters / Category dropdowns ----------
  function fillCategoryFilters() {
    var cats = allCategories();
    var catFilter = $('catFilter');
    if (catFilter) {
      var old = catFilter.value;
      catFilter.innerHTML = '<option value="">All Categories</option>' + cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '<option value="__custom">+ Add New Category…</option>';
      if (cats.indexOf(old) !== -1) catFilter.value = old;
    }
    var fCat = $('f_category');
    if (fCat) {
      var old2 = fCat.value;
      fCat.innerHTML = cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
      if (cats.indexOf(old2) !== -1) fCat.value = old2;
    }
    var fUnit = $('f_unit');
    if (fUnit) {
      var units = typeConfig().units || ['Pcs'];
      var oldU = fUnit.value;
      fUnit.innerHTML = units.map(function (u) { return '<option value="' + esc(u) + '">' + esc(u) + '</option>'; }).join('');
      if (units.indexOf(oldU) !== -1) fUnit.value = oldU;
    }
    var hint = $('specialFieldsHint');
    if (hint) hint.textContent = 'Special fields for this business type: ' + (typeConfig().special_fields || []).join(' • ');
    var specLabel = $('specialFieldsLabel');
    if (specLabel) specLabel.textContent = 'Special Fields — ' + (typeConfig().special_fields || []).join(' / ');
  }

  function stockStatus(p) {
    if (Number(p.qty) <= 0) return 'Out of Stock';
    if (Number(p.qty) <= Number(p.min_stock || 0)) return 'Low Stock';
    return 'In Stock';
  }

  // ---------- Render ----------
  function getFiltered() {
    var q = ($('searchInput').value || '').trim().toLowerCase();
    var cf = $('catFilter').value;
    var sf = $('stockFilter').value;
    var list = state.products.slice();
    if (cf === '__custom') { addCustomCategory(); return list; }
    if (q) list = list.filter(function (p) { return String(p.name || '').toLowerCase().indexOf(q) !== -1 || String(p.sku || '').toLowerCase().indexOf(q) !== -1 || String(p.barcode || '').toLowerCase().indexOf(q) !== -1 || String(p.category || '').toLowerCase().indexOf(q) !== -1; });
    if (cf) list = list.filter(function (p) { return p.category === cf; });
    if (sf) list = list.filter(function (p) { return stockStatus(p) === sf; });
    list.sort(function (a, b) {
      var k = state.sortKey, av = a[k], bv = b[k];
      if (k === 'name' || k === 'category') return String(av || '').localeCompare(String(bv || '')) * state.sortDir;
      return (Number(av || 0) - Number(bv || 0)) * state.sortDir;
    });
    return list;
  }

  function renderTable() {
    var list = getFiltered();
    var tb = $('tbody');
    var totalVal = 0, totalQty = 0, low = 0, out = 0;
    state.products.forEach(function (p) { totalVal += Number(p.qty || 0) * Number(p.purchase || 0); totalQty += Number(p.qty || 0); if (stockStatus(p) === 'Low Stock') low++; if (stockStatus(p) === 'Out of Stock') out++; });
    $('stTotal').textContent = state.products.length;
    $('stQty').textContent = totalQty.toLocaleString('en-PK');
    $('stValue').textContent = money(totalVal);
    $('stLow').textContent = low;
    $('stOut').textContent = out;
    $('resultCount').textContent = list.length + ' products found';
    $('emptyBox').style.display = list.length ? 'none' : 'block';
    tb.innerHTML = list.map(function (p) {
      var st = stockStatus(p);
      var pill = st === 'In Stock' ? '<span class="pill green">In Stock</span>' : st === 'Low Stock' ? '<span class="pill amber">Low Stock</span>' : '<span class="pill red">Out of Stock</span>';
      var margin = Number(p.sale || 0) - Number(p.purchase || 0);
      var isSel = state.selectedId === p.id ? ' style="background:rgba(56,189,248,.08)"' : '';
      return '<tr data-id="' + p.id + '"' + isSel + ' onclick="Inv.selectRow(\'' + p.id + '\', this)">' +
        '<td><b>' + esc(p.name) + '</b><div style="color:#94a3b8;font-size:12px">SKU: ' + esc(p.sku || '—') + ' • ' + esc(p.barcode || '') + '</div></td>' +
        '<td>' + esc(p.category || '') + '</td>' +
        '<td>' + money(p.purchase) + '</td><td>' + money(p.sale) + '</td>' +
        '<td><b>' + Number(p.qty || 0) + ' ' + esc(p.unit || 'Pcs') + '</b></td>' +
        '<td>' + pill + '</td><td style="color:#86efac">' + money(margin) + '</td>' +
        '<td style="white-space:nowrap"><button class="btn small" onclick="event.stopPropagation();Inv.openStockModal(\'' + p.id + '\')">📥 Stock</button> ' +
        '<button class="btn small" onclick="event.stopPropagation();Inv.editProduct(\'' + p.id + '\')">Edit</button> ' +
        '<button class="btn small danger" onclick="event.stopPropagation();Inv.deleteProduct(\'' + p.id + '\')">Delete</button></td></tr>';
    }).join('');
  }

  // ---------- Modal: Add / Edit ----------
  function openAddModal() {
    state.editingId = null;
    $('formTitle').textContent = 'Add New Product';
    $('productForm').reset();
    fillCategoryFilters();
    $('f_min_stock').value = 5;
    $('formError').textContent = '';
    $('formModalBg').classList.add('show');
    setTimeout(function () { $('f_name').focus(); }, 50);
  }
  function closeFormModal() { $('formModalBg').classList.remove('show'); }
  function editProduct(id) {
    var p = state.products.find(function (x) { return String(x.id) === String(id); });
    if (!p) return;
    state.editingId = p.id;
    $('formTitle').textContent = 'Edit Product — ' + p.name;
    fillCategoryFilters();
    $('f_name').value = p.name || '';
    $('f_sku').value = p.sku || '';
    $('f_category').value = p.category || '';
    $('f_unit').value = p.unit || 'Pcs';
    $('f_purchase').value = p.purchase || 0;
    $('f_sale').value = p.sale || 0;
    $('f_qty').value = p.qty || 0;
    $('f_min_stock').value = p.min_stock != null ? p.min_stock : 5;
    $('f_barcode').value = p.barcode || '';
    $('f_imei').value = p.imei || '';
    $('f_expiry').value = p.expiry || '';
    $('f_batch').value = p.batch || '';
    $('f_size').value = p.size || '';
    $('f_color').value = p.color || '';
    $('f_supplier').value = p.supplier || '';
    $('f_location').value = p.location || '';
    $('formError').textContent = '';
    $('formModalBg').classList.add('show');
  }
  function autoSku() {
    if ($('f_sku').value.trim()) return;
    var prefix = (typeConfig().prefix || 'PRD');
    $('f_sku').value = prefix + '-' + String(Date.now()).slice(-6);
  }
  function autoSaleFromPurchase() {
    var pur = Number($('f_purchase').value || 0);
    if (pur > 0 && !Number($('f_sale').value || 0)) $('f_sale').value = Math.round(pur * 1.15);
  }
  function validateForm(p) {
    if (!p.name) return 'Product Name is required.';
    if (!p.category) return 'Category is required.';
    if (p.purchase < 0 || p.sale < 0 || p.qty < 0) return 'Price / Quantity cannot be negative.';
    if (p.sale < p.purchase) return 'Sale Price cannot be less than Purchase Price. (Business rule)';
    var dup = state.products.find(function (x) { return String(x.sku || '').toLowerCase() === String(p.sku || '').toLowerCase() && String(x.id) !== String(state.editingId); });
    if (p.sku && dup) return 'This SKU already exists. Use a different SKU.';
    return '';
  }
  async function saveProduct(e) {
    if (e) e.preventDefault();
    var p = {
      name: $('f_name').value.trim(), sku: $('f_sku').value.trim(), category: $('f_category').value,
      unit: $('f_unit').value, purchase: Number($('f_purchase').value || 0), sale: Number($('f_sale').value || 0),
      qty: Number($('f_qty').value || 0), min_stock: Number($('f_min_stock').value || 0),
      barcode: $('f_barcode').value.trim(), imei: $('f_imei').value.trim(), expiry: $('f_expiry').value,
      batch: $('f_batch').value.trim(), size: $('f_size').value.trim(), color: $('f_color').value.trim(),
      supplier: $('f_supplier').value.trim(), location: $('f_location').value.trim()
    };
    var err = validateForm(p);
    if (err) { $('formError').textContent = err; return; }
    var btn = $('saveBtn'); btn.disabled = true; btn.textContent = 'Saving…';
    try {
      if (window.supabaseClient) {
        var user = await window.mstechGetUser();
        if (user) {
          await window.mstechSaveProduct(state.editingId ? p : Object.assign({ shop_id: user.id }, p), state.editingId);
          await loadAll();
        } else throw new Error('Shop login nahi mila — login.html se shop login karo');
      } else {
        if (state.editingId) { var i = state.products.findIndex(function (x) { return String(x.id) === String(state.editingId); }); if (i >= 0) state.products[i] = Object.assign({}, state.products[i], p); }
        else state.products.unshift(Object.assign({ id: 'p' + Date.now() }, p));
        saveDemo(LS_KEY, state.products);
        renderTable();
      }
      closeFormModal(); toast('Product saved successfully');
    } catch (ex) { $('formError').textContent = 'Error: ' + (ex.message || ex); }
    finally { btn.disabled = false; btn.textContent = 'Save Product'; }
  }
  async function deleteProduct(id) {
    var p = state.products.find(function (x) { return String(x.id) === String(id); });
    if (!p) return;
    if (!confirm('Delete "' + p.name + '"? This cannot be undone.')) return;
    if (window.supabaseClient) {
      var user = null; try { user = await window.mstechGetUser(); } catch (e) {}
      if (user) { var d = await window.supabaseClient.from('products').delete().eq('id', id); if (d.error) { alert('Error: ' + d.error.message); return; } await loadAll(); return; }
    }
    state.products = state.products.filter(function (x) { return String(x.id) !== String(id); });
    saveDemo(LS_KEY, state.products); renderTable(); toast('Product deleted');
  }

  // ---------- Stock In / Out ----------
  function openStockModal(id) {
    var p = state.products.find(function (x) { return String(x.id) === String(id); });
    if (!p) return;
    state.selectedId = id;
    $('stockTitle').textContent = 'Adjust Stock — ' + p.name;
    $('stockCurrent').textContent = 'Current Stock: ' + Number(p.qty || 0) + ' ' + (p.unit || 'Pcs');
    $('stockQty').value = '';
    $('stockType').value = 'in';
    $('stockNote').value = '';
    $('stockModalBg').classList.add('show');
  }
  function closeStockModal() { $('stockModalBg').classList.remove('show'); }
  async function saveStock(e) {
    if (e) e.preventDefault();
    var p = state.products.find(function (x) { return String(x.id) === String(state.selectedId); });
    if (!p) return;
    var qty = Number($('stockQty').value || 0);
    if (qty <= 0) { alert('Quantity must be greater than 0.'); return; }
    var type = $('stockType').value;
    var newQty = type === 'in' ? Number(p.qty || 0) + qty : Number(p.qty || 0) - qty;
    if (newQty < 0) { alert('Stock cannot go below 0. Current: ' + p.qty); return; }
    if (window.supabaseClient) {
      var user = null; try { user = await window.mstechGetUser(); } catch (e) {}
      if (user) { var up = await window.supabaseClient.from('products').update({ qty: newQty }).eq('id', p.id); if (up.error) { alert('Error: ' + up.error.message); return; } await loadAll(); }
    } else { p.qty = newQty; saveDemo(LS_KEY, state.products); renderTable(); }
    closeStockModal(); toast(type === 'in' ? 'Stock added: +' + qty : 'Stock removed: -' + qty);
  }

  // ---------- Custom Category ----------
  function addCustomCategory() {
    var name = prompt('Enter new category name:');
    if (!name) { $('catFilter').value = ''; renderTable(); return; }
    name = name.trim();
    if (!name) return;
    var custom = loadDemo(LS_CAT_KEY, []);
    if (custom.indexOf(name) === -1) custom.push(name);
    saveDemo(LS_CAT_KEY, custom);
    fillCategoryFilters();
    $('catFilter').value = name;
    renderTable(); toast('Category added: ' + name);
  }

  // ---------- Export / Import / Print ----------
  function exportCSV() {
    if (!state.products.length) { alert('No products to export.'); return; }
    var rows = [['Name', 'SKU', 'Category', 'Unit', 'Purchase', 'Sale', 'Qty', 'Min Stock', 'Barcode', 'IMEI', 'Expiry', 'Batch', 'Size', 'Color', 'Supplier', 'Location']];
    state.products.forEach(function (p) { rows.push([p.name, p.sku, p.category, p.unit, p.purchase, p.sale, p.qty, p.min_stock, p.barcode, p.imei, p.expiry, p.batch, p.size, p.color, p.supplier, p.location]); });
    var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var blob = new Blob([csv], { type: 'text/csv' }); var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'inventory-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
    toast('CSV exported');
  }
  function importCSV(e) {
    var file = e.target.files[0]; if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var lines = String(reader.result).split(/\r?\n/).filter(function (l) { return l.trim(); });
        if (lines.length < 2) { alert('CSV is empty.'); return; }
        var headers = lines[0].split(',').map(function (h) { return h.replace(/"/g, '').trim().toLowerCase(); });
        var count = 0;
        for (var i = 1; i < lines.length; i++) {
          var vals = lines[i].split(',').map(function (v) { return v.replace(/^"|"$/g, '').trim(); });
          var obj = {}; headers.forEach(function (h, idx) { obj[h] = vals[idx] || ''; });
          if (!obj.name) continue;
          state.products.unshift({ id: 'p' + Date.now() + i, name: obj.name, sku: obj.sku || '', category: obj.category || 'General', unit: obj.unit || 'Pcs', purchase: Number(obj.purchase || 0), sale: Number(obj.sale || 0), qty: Number(obj.qty || 0), min_stock: Number(obj['min stock'] || obj.min_stock || 5), barcode: obj.barcode || '', imei: obj.imei || '', expiry: obj.expiry || '', batch: obj.batch || '', size: obj.size || '', color: obj.color || '', supplier: obj.supplier || '', location: obj.location || '' });
          count++;
        }
        saveDemo(LS_KEY, state.products); renderTable();
        alert(count + ' products imported successfully.');
      } catch (ex) { alert('Import error: ' + ex.message); }
    };
    reader.readAsText(file);
    e.target.value = '';
  }
  function printReport() { window.print(); }

  // ---------- Sort / Select ----------
  function setSort(key) { if (state.sortKey === key) state.sortDir *= -1; else { state.sortKey = key; state.sortDir = 1; } renderTable(); }
  function selectRow(id) { state.selectedId = id; renderTable(); }

  // ---------- Shortcuts ----------
  function initShortcuts() {
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      // Ctrl/Cmd + key
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey) {
        var k = e.key.toLowerCase();
        if (k === 'n') { e.preventDefault(); openAddModal(); return; }
        if (k === 'f') { e.preventDefault(); var s = $('searchInput'); if (s) s.focus(); return; }
        if (k === 'e') { e.preventDefault(); exportCSV(); return; }
        if (k === 'p') { e.preventDefault(); printReport(); return; }
      }

      if (e.altKey) {
        var PAGES={'1':'dashboard.html','2':'inventory.html','3':'purchases.html','4':'sales.html','5':'customers.html','6':'suppliers.html','7':'expenses.html','8':'accounts.html','9':'reports.html','0':'settings.html'};
        var ak=e.key.toLowerCase();
        if (PAGES[ak]) { e.preventDefault(); location.href=PAGES[ak]; return; }
        if (ak==='r') { e.preventDefault(); loadAll(); toast('↻ Refresh ho gaya'); return; }
        if (ak==='h') { e.preventDefault(); window.mstechInvHelp(); return; }
        if (ak==='n') { e.preventDefault(); openAddModal(); return; }
      }
      if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k') { e.preventDefault(); var s2=$('searchInput'); if(s2){s2.focus();s2.select()} return; }
      if (e.key==='F1') { e.preventDefault(); window.mstechInvHelp(); return; }
      if (e.key==='F2') { e.preventDefault(); loadAll(); toast('↻ Refresh ho gaya'); return; }
      if (e.key === 'Escape') { closeFormModal(); closeStockModal(); return; }
      if (e.key === 'Delete' && !typing && state.selectedId) { deleteProduct(state.selectedId); return; }
      // Quick: press "n" on table (not typing) = new product
      if (!typing && e.key.toLowerCase() === 'n') { openAddModal(); }
    });
  }

  // ---------- Public API (HTML onclick="Inv.xxx()" se call hota hai) ----------
  window.Inv = {
    openAddModal: openAddModal, closeFormModal: closeFormModal, editProduct: editProduct,
    deleteProduct: deleteProduct, saveProduct: saveProduct, openStockModal: openStockModal,
    closeStockModal: closeStockModal, saveStock: saveStock, exportCSV: exportCSV, importCSV: importCSV,
    printReport: printReport, renderTable: renderTable, setSort: setSort, selectRow: selectRow,
    addCustomCategory: addCustomCategory, autoSku: autoSku, autoSaleFromPurchase: autoSaleFromPurchase,
    fillCategoryFilters: fillCategoryFilters, loadAll: loadAll
  };

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', function () {
    var form = $('productForm'); if (form) form.addEventListener('submit', saveProduct);
    var sf = $('stockForm'); if (sf) sf.addEventListener('submit', saveStock);
    var modalBg = $('formModalBg'); if (modalBg) modalBg.addEventListener('click', function (e) { if (e.target.id === 'formModalBg') closeFormModal(); });
    var stockBg = $('stockModalBg'); if (stockBg) stockBg.addEventListener('click', function (e) { if (e.target.id === 'stockModalBg') closeStockModal(); });
    var cf = $('catFilter'); if (cf) cf.addEventListener('change', function () { if (cf.value === '__custom') addCustomCategory(); else renderTable(); });
    initShortcuts();
    loadAll();
  });
})();


window.mstechSaveProduct=async function(payload,editingId){
  var data=Object.assign({},payload);if(!data.expiry)data.expiry=null;
  if(!editingId&&data.shop_id&&data.name){
    var ex=await window.supabaseClient.from('products').select('*').eq('shop_id',data.shop_id).ilike('name',data.name.trim()).eq('category',data.category||'');
    if(ex.data&&ex.data.length){var oldP=ex.data[0];
      data.qty=Number(oldP.qty||0)+Number(data.qty||0);editingId=oldP.id;delete data.shop_id;
      setTimeout(function(){alert('ℹ️ Ye product pehle se mojood tha, naya nahi banaya. Quantity purane me add kar di. Total Qty: '+data.qty)},300);}
  }
  for(var attempt=0;attempt<15;attempt++){
    var res=editingId?await window.supabaseClient.from('products').update(data).eq('id',editingId):await window.supabaseClient.from('products').insert(data);
    if(!res.error)return res;
    var m=String(res.error.message||'').match(/'([a-z_]+)' column/);
    if(m&&m[1] in data){delete data[m[1]];continue}
    throw res.error;
  }
  throw new Error('Save nahi ho saka');
};

/* ===== Category Format: Supabase shop type ke mutabiq ===== */
window.MSTECH_FORMATS={
 'Mobile Shop':{icon:'📱',prefix:'MOB',example:'e.g. iPhone 13 (128GB)',categories:['Smartphones','Accessories','Chargers','Cables','Cover / Case','Handsfree','Power Bank','SIM / Card','Repair Parts','General'],units:['Pcs','Box','Pack'],show:['imei','size','color'],labels:{imei:'IMEI / Serial No',size:'Storage / Size',color:'Color'},special:'IMEI / Serial No • Warranty (Months)'},
 'Pharmacy / Medical Store':{icon:'💊',prefix:'PHR',example:'e.g. Panadol 500mg (Strip)',categories:['Tablets','Capsules','Syrup','Injection','Drops','Cream / Ointment','Surgical','Baby Care','Vitamins','General'],units:['Strip','Box','Bottle','Pcs','Pack','Tube'],show:['expiry','batch'],labels:{expiry:'Expiry Date *',batch:'Batch No'},special:'Expiry Date • Batch No • Strip/Box packing'},
 'Grocery / Kiryana':{icon:'🛒',prefix:'GRC',example:'e.g. Atta 10kg / Sugar 1kg',categories:['Atta / Rice','Daal / Chana','Sugar / Salt','Oil / Ghee','Tea / Coffee','Spices','Snacks','Drinks','Soap / Detergent','General'],units:['Kg','Gram','Liter','Ml','Pcs','Pack','Dozen','Bag','Box'],show:['expiry','size'],labels:{expiry:'Expiry Date',size:'Weight / Size'},special:'Weight (Kg/Gram) • Expiry Date'},
 'Restaurant / Cafe':{icon:'🍽️',prefix:'RST',example:'e.g. Chicken Biryani (Plate)',categories:['Biryani / Rice','Karahi','BBQ','Fast Food','Pizza','Drinks','Tea / Coffee','Dessert','General'],units:['Plate','Pcs','Glass','Cup','Pack'],show:['size'],labels:{size:'Size (Small/Large)'},special:'Plate • Size • Table order'},
 'Garments / Clothing':{icon:'👕',prefix:'GRM',example:'e.g. Mens Kurta (Large)',categories:['Mens','Womens','Kids','Shalwar Kameez','T-Shirt','Jeans','Abaya','General'],units:['Pcs','Pair','Set','Pack'],show:['size','color','batch'],labels:{size:'Size',color:'Color',batch:'Design / Article No'},special:'Size • Color • Article No'},
 'Electronics':{icon:'🔌',prefix:'ELC',example:'e.g. LED TV 32 inch',categories:['TV','Fridge','AC','Washing Machine','Fan','Kitchen','Audio','General'],units:['Pcs','Box','Set'],show:['imei','size','color'],labels:{imei:'Serial No',size:'Size / Model',color:'Color'},special:'Serial No • Warranty • Model'},
 'Cosmetics':{icon:'💄',prefix:'COS',example:'e.g. Face Wash 100ml',categories:['Skincare','Makeup','Hair Care','Perfume','Soap','General'],units:['Pcs','Bottle','Tube','Pack','Box'],show:['expiry','size','color'],labels:{expiry:'Expiry Date',size:'Size (ml/g)',color:'Shade / Color'},special:'Expiry • Shade • Size'},
 'Hardware':{icon:'🔧',prefix:'HRD',example:'e.g. Cement Bag / Paint 1L',categories:['Cement','Paint','Pipe / Fitting','Electric','Tools','Sanitary','General'],units:['Bag','Kg','Liter','Pcs','Box','Meter','Ft'],show:['size','color'],labels:{size:'Size',color:'Color'},special:'Size • Weight • Color'},
 'General Store':{icon:'🏪',prefix:'GEN',example:'e.g. Product name',categories:['General','Food','Household','Personal Care','Stationery'],units:['Pcs','Pack','Box','Kg','Liter'],show:['expiry','size'],labels:{expiry:'Expiry Date',size:'Size'},special:'Expiry • Size'}
};
window.mstechApplyFormat=function(){
  var type=(window.mstechShop&&window.mstechShop.business_type)||'General Store';
  var f=window.MSTECH_FORMATS[type]||window.MSTECH_FORMATS['General Store'];
  window.MSTECH_TYPE={categories:f.categories,units:f.units,special_fields:f.special.split(' • ')};
  var $id=function(i){return document.getElementById(i)};
  var fill=function(el,arr){if(!el)return;var cur=el.value;el.innerHTML=arr.map(function(x){return '<option value="'+x+'">'+x+'</option>'}).join('');if(arr.indexOf(cur)>-1)el.value=cur};
  fill($id('f_category'),f.categories);fill($id('f_unit'),f.units);
  var cf=$id('catFilter');if(cf){var cur2=cf.value;cf.innerHTML='<option value="">All Categories</option>'+f.categories.map(function(x){return '<option value="'+x+'">'+x+'</option>'}).join('');cf.value=cur2}
  if($id('f_name'))$id('f_name').placeholder=f.example;
  if($id('f_sku'))$id('f_sku').placeholder='e.g. '+f.prefix+'-1001';
  ['imei','expiry','batch','size','color'].forEach(function(k){
    var input=$id('f_'+k);if(!input)return;
    var wrap=input.parentElement;var show=f.show.indexOf(k)>-1;
    var safeWrap=wrap&&wrap.querySelectorAll('input,select,textarea').length===1;
    if(safeWrap)wrap.style.display=show?'':'none';
    else{input.style.display=show?'':'none';var lb=input.previousElementSibling;if(lb&&lb.tagName==='LABEL')lb.style.display=show?'':'none'}
    if(show&&f.labels[k]){var lab=safeWrap?wrap.querySelector('label'):(input.previousElementSibling&&input.previousElementSibling.tagName==='LABEL'?input.previousElementSibling:null);if(lab)lab.textContent=f.labels[k];input.placeholder=f.labels[k].replace(' *','')}
  });
  document.querySelectorAll('*').forEach(function(el){
    if(el.children.length===0&&/Special Fields —/.test(el.textContent))el.textContent='Special Fields — '+f.special;
    if(el.children.length===0&&/Special fields for this business type:/.test(el.textContent))el.textContent='Special fields for '+type+': '+f.special;
  });
  var mt=$id('modeText');
  if(mt&&window.mstechShop)mt.textContent=f.icon+' '+window.mstechShop.shop_name+' • '+type+' — Connected to Supabase, Real Data';
  return f;
};
// Shop Supabase se FRESH lo (category wahi jo SuperAdmin me select hai)
var _oldGetUser=window.mstechGetUser;
window.mstechGetUser=async function(){
  var email=(window.mstechShop&&window.mstechShop.shop_email)||localStorage.getItem('mstech_user_email');
  var sid=window.mstechShop&&window.mstechShop.supabase_id;
  if(window.supabaseClient&&(sid||email)){
    var q=window.supabaseClient.from('shops').select('*');
    q=sid?q.eq('id',sid):q.eq('shop_email',email.toLowerCase());
    var r=await q.maybeSingle();
    if(r.data){var s=r.data;window.mstechShop={id:s.id,supabase_id:s.id,shop_id:s.shop_code,shop_name:s.shop_name,owner:s.owner,phone:s.phone,city:s.city,address:s.address,business_type:s.business_type,status:s.status,shop_email:s.shop_email};
      try{localStorage.setItem('mstech_active_shop',JSON.stringify(window.mstechShop));localStorage.setItem('mstech_logged_in','1')}catch(e){}
      window.mstechApplyFormat();
      return{id:s.id,email:s.shop_email};}
  }
  window.mstechApplyFormat();
  return _oldGetUser?await _oldGetUser():null;
};
document.addEventListener('DOMContentLoaded',function(){setTimeout(window.mstechApplyFormat,300)});


/* ===== V6: Premium Print + Extra Features + Shortcuts ===== */
window.mstechProductsCache=[];
window.mstechLoadCache=async function(){
  try{var u=await window.mstechGetUser();if(!u||!window.supabaseClient)return[];
  var r=await window.supabaseClient.from('products').select('*').eq('shop_id',u.id).order('name');
  window.mstechProductsCache=r.data||[];return window.mstechProductsCache}catch(e){return[]}
};
window.mstechPremiumPrint=async function(){
  var rows=await window.mstechLoadCache();
  var shop=window.mstechShop||{};var f=window.mstechApplyFormat?window.mstechApplyFormat():{icon:'🏪'};
  var totQty=0,totPur=0,totSale=0,low=0,out=0;
  var body=rows.map(function(p,i){
    var q=Number(p.qty||0);totQty+=q;totPur+=q*Number(p.purchase||0);totSale+=q*Number(p.sale||0);
    if(q<=0)out++;else if(q<=Number(p.min_stock||0))low++;
    var st=q<=0?'<span style="color:#dc2626;font-weight:700">Out of Stock</span>':(q<=Number(p.min_stock||0)?'<span style="color:#d97706;font-weight:700">Low Stock</span>':'<span style="color:#16a34a;font-weight:700">In Stock</span>');
    return '<tr><td>'+(i+1)+'</td><td><b>'+(p.name||'')+'</b><br><small>'+(p.sku||'')+' '+(p.barcode||'')+'</small></td><td>'+(p.category||'')+'</td><td>'+q+' '+(p.unit||'')+'</td><td>Rs '+Number(p.purchase||0).toLocaleString()+'</td><td>Rs '+Number(p.sale||0).toLocaleString()+'</td><td>Rs '+(q*Number(p.sale||0)).toLocaleString()+'</td><td>'+st+'</td></tr>';
  }).join('')||'<tr><td colspan="8" style="text-align:center;padding:30px">No products found</td></tr>';
  var w=window.open('','_blank');
  w.document.write('<html><head><title>Inventory Report</title><style>@page{size:A4;margin:12mm}body{font-family:Segoe UI,Arial;color:#0f172a}header{background:linear-gradient(90deg,#0284c7,#7c3aed);color:#fff;padding:20px;border-radius:14px}h1{margin:0;font-size:26px}.sub{opacity:.9}.cards{display:flex;gap:10px;margin:14px 0}.card{flex:1;border:1px solid #e2e8f0;border-radius:12px;padding:12px;text-align:center}.card b{font-size:19px;display:block}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#0f172a;color:#fff;padding:9px;text-align:left}td{padding:8px;border-bottom:1px solid #e2e8f0}tr:nth-child(even)td{background:#f8fafc}tfoot td{background:#e0f2fe;font-weight:800}footer{margin-top:16px;text-align:center;color:#64748b;font-size:11px}@media print{button{display:none}}</style></head><body>'
  +'<header><h1>'+f.icon+' '+(shop.shop_name||'MS.TECH Shop')+'</h1><div class="sub">'+(shop.business_type||'')+' • Inventory Report • '+new Date().toLocaleString()+'</div><div class="sub">'+(shop.city||'')+' '+(shop.phone||'')+'</div></header>'
  +'<div class="cards"><div class="card"><b>'+rows.length+'</b>Total Products</div><div class="card"><b>'+totQty+'</b>Total Qty</div><div class="card"><b>Rs '+totPur.toLocaleString()+'</b>Purchase Value</div><div class="card"><b>Rs '+totSale.toLocaleString()+'</b>Sale Value</div><div class="card"><b style="color:#d97706">'+low+'</b>Low Stock</div><div class="card"><b style="color:#dc2626">'+out+'</b>Out of Stock</div></div>'
  +'<table><thead><tr><th>#</th><th>Product</th><th>Category</th><th>Qty</th><th>Purchase</th><th>Sale</th><th>Stock Value</th><th>Status</th></tr></thead><tbody>'+body+'</tbody>'
  +'<tfoot><tr><td colspan="3">TOTAL</td><td>'+totQty+'</td><td></td><td></td><td>Rs '+totSale.toLocaleString()+'</td><td></td></tr></tfoot></table>'
  +'<footer>MS.TECH Universal ERP • Smart Technology. Smarter Business.</footer>'
  +'<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
  w.document.close();
};
window.mstechSummary=async function(){
  var rows=await window.mstechLoadCache();
  var q=0,pur=0,sale=0,low=0,out=0,cats={};
  rows.forEach(function(p){var n=Number(p.qty||0);q+=n;pur+=n*Number(p.purchase||0);sale+=n*Number(p.sale||0);if(n<=0)out++;else if(n<=Number(p.min_stock||0))low++;cats[p.category||'General']=(cats[p.category||'General']||0)+1});
  var top=Object.keys(cats).sort(function(a,b){return cats[b]-cats[a]}).slice(0,5).map(function(c){return c+': '+cats[c]}).join(' • ');
  alert('📊 Inventory Summary\n\nTotal Products: '+rows.length+'\nTotal Qty: '+q+'\nPurchase Value: Rs '+pur.toLocaleString()+'\nSale Value: Rs '+sale.toLocaleString()+'\nExpected Profit: Rs '+(sale-pur).toLocaleString()+'\nLow Stock: '+low+'\nOut of Stock: '+out+'\n\nTop Categories: '+top);
};
window.mstechFilterStock=function(mode){
  document.querySelectorAll('tbody tr').forEach(function(tr){
    var txt=tr.textContent.toLowerCase();var show=true;
    if(mode==='low')show=txt.indexOf('low')>-1;
    if(mode==='out')show=txt.indexOf('out of stock')>-1;
    tr.style.display=show?'':'none';
  });
};
(function(){
  function addBar(){
    if(document.getElementById('invPremiumBar'))return;
    var anchor=document.getElementById('searchInput');if(!anchor)return;
    var bar=document.createElement('div');bar.id='invPremiumBar';
    bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:12px 0';
    var btns=[['🖨️ Premium Print (Alt+P)',function(){window.mstechPremiumPrint()}],['📊 Summary (Alt+S)',function(){window.mstechSummary()}],['⚠️ Low Stock (Alt+L)',function(){window.mstechFilterStock('low')}],['📦 Out of Stock (Alt+O)',function(){window.mstechFilterStock('out')}],['✖ Clear Filter (Alt+C)',function(){window.mstechFilterStock('all')}]];
    btns.forEach(function(b){var btn=document.createElement('button');btn.textContent=b[0];btn.type='button';
      btn.style.cssText='padding:10px 14px;border:1px solid #334155;border-radius:11px;background:linear-gradient(160deg,#1e293b,#0f172a);color:#e2e8f0;font-weight:700;cursor:pointer';
      btn.onclick=b[1];bar.appendChild(btn)});
    anchor.closest('div').parentElement.insertBefore(bar,anchor.closest('div').nextSibling);
  }
  document.addEventListener('DOMContentLoaded',function(){setTimeout(addBar,600)});
  setTimeout(addBar,1200);
  document.addEventListener('keydown',function(e){
    var k=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&k==='p'){e.preventDefault();e.stopPropagation();window.mstechPremiumPrint();return}
    if(e.altKey&&k==='p'){e.preventDefault();window.mstechPremiumPrint()}
    if(e.altKey&&k==='s'){e.preventDefault();window.mstechSummary()}
    if(e.altKey&&k==='l'){e.preventDefault();window.mstechFilterStock('low')}
    if(e.altKey&&k==='o'){e.preventDefault();window.mstechFilterStock('out')}
    if(e.altKey&&k==='c'){e.preventDefault();window.mstechFilterStock('all');var s=document.getElementById('searchInput');if(s){s.value='';s.dispatchEvent(new Event('input',{bubbles:true}))}}
  },true);
  document.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    if(/print/i.test(b.textContent)&&b.id!=='invPremiumBar'){e.preventDefault();e.stopPropagation();window.mstechPremiumPrint()}
  },true);
})();

/* V9: Force-open + Duplicate merge */
window.mstechOpenAdd=function(){var m=document.getElementById('formModalBg');if(!m)return;
 try{window.mstechApplyFormat()}catch(e){}
 m.classList.add('show');m.style.display='flex';m.style.zIndex='99999';
 var n=document.getElementById('f_name');if(n)setTimeout(function(){n.focus()},80);};
document.addEventListener('click',function(e){var b=e.target.closest('button');if(b&&/new product/i.test(b.textContent))setTimeout(window.mstechOpenAdd,60)},true);
document.addEventListener('keydown',function(e){
 if(e.altKey&&e.key.toLowerCase()==='n'){e.preventDefault();window.mstechOpenAdd()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='n'){e.preventDefault();window.mstechOpenAdd()}
 if(e.altKey&&e.key.toLowerCase()==='m'){e.preventDefault();window.mstechMergeDuplicates()}
 if(e.key==='Escape'){var m=document.getElementById('formModalBg');if(m)m.style.display=''}},true);
(function(){var st=document.createElement('style');st.textContent='.modal-bg.show{display:flex!important;z-index:99999!important}';document.head.appendChild(st)})();
window.mstechMergeDuplicates=async function(){
  var rows=await window.mstechLoadCache();var groups={};
  rows.forEach(function(p){var k=(p.name||'').trim().toLowerCase()+'|'+(p.category||'').trim().toLowerCase();(groups[k]=groups[k]||[]).push(p)});
  var merged=0;
  for(var k in groups){var g=groups[k];if(g.length<2)continue;
    var total=g.reduce(function(s,p){return s+Number(p.qty||0)},0);
    await window.supabaseClient.from('products').update({qty:total}).eq('id',g[0].id);
    for(var i=1;i<g.length;i++){await window.supabaseClient.from('products').delete().eq('id',g[i].id);merged++}}
  alert(merged?('✅ '+merged+' duplicate merge ho gaye. Ab same Name + Category ka sirf 1 product rahega.'):'ℹ️ Koi duplicate nahi mila.');
  location.reload();};
(function(){function addBtn(){var bar=document.getElementById('invPremiumBar');if(!bar||document.getElementById('mergeBtn'))return;
 var b=document.createElement('button');b.id='mergeBtn';b.type='button';b.textContent='🔗 Merge Duplicates (Alt+M)';
 b.style.cssText='padding:10px 14px;border:1px solid #334155;border-radius:11px;background:linear-gradient(160deg,#1e293b,#0f172a);color:#e2e8f0;font-weight:700;cursor:pointer';
 b.onclick=function(){window.mstechMergeDuplicates()};bar.appendChild(b)}
 document.addEventListener('DOMContentLoaded',function(){setTimeout(addBtn,900)});setTimeout(addBtn,1600)})();

