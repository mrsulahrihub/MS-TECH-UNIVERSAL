// ============================================================
// MS.TECH Universal ERP — js/dashboard.js
// Dashboard ka POORA Java — Supabase se LIVE data
// Tables (supabase.sql ke mutabiq):
//   products: name, purchase_price, sale_price, stock_qty, min_stock
//   sales: invoice_no, sale_date, grand_total, paid_amount, balance,
//          payment_method, status, customer_id + sale_items(qty, total, purchase_cost)
//   purchases: purchase_date, grand_total, balance
//   expenses: expense_date, amount
//   customers / suppliers: opening_balance
// Field fallback bhi hai: agar kisi purani table me purchase / qty / total
// naam se columns hon to wo bhi parh liye jayenge.
// ============================================================
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function rs(n) { return 'Rs ' + Number(n || 0).toLocaleString('en-PK'); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  // Column-name fallback: nayi schema + purani dono chalengi
  function pick(o) { for (var i = 1; i < arguments.length; i++) { if (o && o[arguments[i]] != null && o[arguments[i]] !== '') return o[arguments[i]]; } return 0; }
  function dayKey(d) { var x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function todayKey() { return dayKey(new Date()); }
  function daysAgoKey(n) { var d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); }
  function toast(t) { var el = $('toast'); if (!el) return; el.textContent = t; el.style.display = 'block'; setTimeout(function () { el.style.display = 'none'; }, 3500); }

  var chart = null;

  async function loadDashboard() {
    // ---- 1. Supabase connected hai ya nahi? ----
    if (typeof window.supabaseClient === 'undefined' || !window.supabaseClient) {
      setMode('⚠️ Supabase connected nahi — js/config.js me URL + ANON KEY check karo. Demo data dikhaya ja raha hai.', '#fda4af');
      renderEmpty(); return;
    }
    var user = null;
    try { user = await window.mstechGetUser(); } catch (e) {}
    if (!user) { try{localStorage.removeItem('mstech_logged_in');}catch(e){} window.location.href = 'login.html'; return; }
    if ($('userEmail')) $('userEmail').textContent = user.email || '';
    if ($('avatarLetter')) $('avatarLetter').textContent = (user.email || 'M').charAt(0).toUpperCase();
    setMode('✅ Connected to Supabase — Live Data', '#86efac');

    // ---- 2. Saari tables ek saath fetch (parallel = fast) ----
    var res = await Promise.all([
      window.supabaseClient.from('products').select('*').eq('owner_id', user.id),
      window.supabaseClient.from('sales').select('*, sale_items(*)').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(200),
      window.supabaseClient.from('purchases').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(200),
      window.supabaseClient.from('expenses').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(200),
      window.supabaseClient.from('customers').select('id,name,opening_balance').eq('owner_id', user.id).limit(500)
    ]);
    var products = res[0].data || [], sales = res[1].data || [], purchases = res[2].data || [], expenses = res[3].data || [], customers = res[4].data || [];
    var custName = {}; customers.forEach(function (c) { custName[c.id] = c.name; });
    if (res[0].error) { toast('Products error: ' + res[0].error.message); }
    if (res[1].error) { toast('Sales error: ' + res[1].error.message); }

    var today = todayKey(), yesterday = daysAgoKey(1);

    // ---- 3. STAT CARDS ----
    var salesToday = sales.filter(function (s) { return dayKey(pick(s, 'sale_date', 'created_at')) === today; });
    var salesYday = sales.filter(function (s) { return dayKey(pick(s, 'sale_date', 'created_at')) === yesterday; });
    var purchToday = purchases.filter(function (p) { return dayKey(pick(p, 'purchase_date', 'created_at')) === today; });
    var expToday = expenses.filter(function (e) { return dayKey(pick(e, 'expense_date', 'created_at')) === today; });

    var totalSalesToday = salesToday.reduce(function (a, s) { return a + num(pick(s, 'grand_total', 'total')); }, 0);
    var totalSalesYday = salesYday.reduce(function (a, s) { return a + num(pick(s, 'grand_total', 'total')); }, 0);
    var totalPurchToday = purchToday.reduce(function (a, p) { return a + num(pick(p, 'grand_total', 'total')); }, 0);
    var totalExpToday = expToday.reduce(function (a, e) { return a + num(pick(e, 'amount', 'total')); }, 0);

    // Profit = Sale Items ka (total - purchase_cost*qty), sirf aaj ki sales par
    var grossToday = 0;
    salesToday.forEach(function (s) {
      (s.sale_items || []).forEach(function (it) { grossToday += num(pick(it, 'total')) - num(pick(it, 'purchase_cost', 'cost')) * num(pick(it, 'qty')); });
    });
    var netToday = grossToday - totalExpToday;

    var invValue = products.reduce(function (a, p) { return a + num(pick(p, 'stock_qty', 'qty')) * num(pick(p, 'purchase_price', 'purchase')); }, 0);
    var invCount = products.filter(function (p) { return num(pick(p, 'stock_qty', 'qty')) > 0; }).length;
    var lowItems = products.filter(function (p) { return num(pick(p, 'stock_qty', 'qty')) <= num(pick(p, 'min_stock', 'min')) && num(pick(p, 'stock_qty', 'qty')) >= 0; })
      .sort(function (a, b) { return num(pick(a, 'stock_qty', 'qty')) - num(pick(b, 'stock_qty', 'qty')); });
    var custOut = sales.reduce(function (a, s) { return a + num(pick(s, 'balance')); }, 0)
      + customers.reduce(function (a, c) { return a + num(pick(c, 'opening_balance')); }, 0);
    var supOut = purchases.reduce(function (a, p) { return a + num(pick(p, 'balance')); }, 0);

    setText('statSales', rs(totalSalesToday));
    setText('statPurchases', rs(totalPurchToday));
    setText('statExpenses', rs(totalExpToday));
    setText('statProfit', rs(netToday));
    setText('statProfitSub', 'Gross Profit: ' + rs(grossToday) + '  •  Expenses: ' + rs(totalExpToday));
    setText('statInventory', rs(invValue));
    setText('statInventorySub', invCount + ' products in stock');
    setText('statLowStock', lowItems.length);
    setText('statCustOut', rs(custOut));
    setText('statSupOut', rs(supOut));
    var diff = totalSalesYday > 0 ? ((totalSalesToday - totalSalesYday) / totalSalesYday * 100) : (totalSalesToday > 0 ? 100 : 0);
    var sub = $('statSalesSub');
    if (sub) { sub.textContent = (diff >= 0 ? '▲ ' : '▼ ') + Math.abs(diff).toFixed(0) + '% vs yesterday'; sub.className = 'sub ' + (diff >= 0 ? 'up' : 'warn'); }

    // ---- 4. LOW STOCK LIST ----
    var lowBox = $('lowStockList');
    if (lowBox) {
      lowBox.innerHTML = lowItems.length ? lowItems.slice(0, 8).map(function (p) {
        return '<div class="alert-row"><span>' + esc(p.name) + '</span><span><span class="pill red">Stock: ' + num(pick(p, 'stock_qty', 'qty')) + '</span> <span style="color:#94a3b8;font-size:12px">Min: ' + num(pick(p, 'min_stock', 'min')) + '</span></span></div>';
      }).join('') : '<p style="color:#94a3b8;font-size:13.5px">No low stock items. All good! ✅</p>';
    }

    // ---- 5. RECENT SALES (aakhri 8) ----
    var body = $('recentSalesBody'), empty = $('emptySales');
    if (body) {
      if (!sales.length) { body.innerHTML = ''; if (empty) empty.style.display = 'block'; }
      else {
        if (empty) empty.style.display = 'none';
        body.innerHTML = sales.slice(0, 8).map(function (s) {
          var items = (s.sale_items || []).reduce(function (a, it) { return a + num(pick(it, 'qty')); }, 0);
          var paid = num(pick(s, 'paid_amount')) >= num(pick(s, 'grand_total', 'total')) && num(pick(s, 'balance')) <= 0;
          var pill = paid ? 'green' : (num(pick(s, 'paid_amount')) > 0 ? 'amber' : 'red');
          var label = paid ? 'Paid' : (num(pick(s, 'paid_amount')) > 0 ? 'Partial' : 'Unpaid');
          return '<tr><td><b>' + esc(pick(s, 'invoice_no', 'id')) + '</b></td><td>' + esc(custName[s.customer_id] || 'Walk-in Customer') + '</td><td>' + items + '</td><td>' + esc(pick(s, 'payment_method', 'method') || 'Cash') + '</td><td><b>' + rs(pick(s, 'grand_total', 'total')) + '</b></td><td><span class="pill ' + pill + '">' + label + '</span></td></tr>';
        }).join('');
      }
    }

    // ---- 6. CHART: aakhri 7 din — Sales vs Profit ----
    drawChart(sales, '7');
    var range = $('chartRange');
    if (range) range.onchange = function () { drawChart(sales, range.value); };
  }

  function drawChart(sales, days) {
    var n = days === '30' ? 30 : 7;
    var labels = [], salesArr = [], profitArr = [];
    for (var i = n - 1; i >= 0; i--) {
      var key = daysAgoKey(i);
      var daySales = sales.filter(function (s) { return dayKey(pick(s, 'sale_date', 'created_at')) === key; });
      var sTotal = daySales.reduce(function (a, s) { return a + num(pick(s, 'grand_total', 'total')); }, 0);
      var pTotal = 0;
      daySales.forEach(function (s) { (s.sale_items || []).forEach(function (it) { pTotal += num(pick(it, 'total')) - num(pick(it, 'purchase_cost', 'cost')) * num(pick(it, 'qty')); }); });
      labels.push(new Date(key + 'T00:00:00').toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }));
      salesArr.push(sTotal); profitArr.push(pTotal);
    }
    // 30 din ho to hafton me group karo (chart saaf rahega)
    if (n === 30) {
      var wL = [], wS = [], wP = [];
      for (var w = 0; w < 4; w++) { wL.push('Week ' + (w + 1)); wS.push(salesArr.slice(w * 7, w * 7 + 7).reduce(function (a, b) { return a + b; }, 0) + (w === 3 ? salesArr.slice(28).reduce(function (a, b) { return a + b; }, 0) : 0)); wP.push(profitArr.slice(w * 7, w * 7 + 7).reduce(function (a, b) { return a + b; }, 0) + (w === 3 ? profitArr.slice(28).reduce(function (a, b) { return a + b; }, 0) : 0)); }
      labels = wL; salesArr = wS; profitArr = wP;
    }
    var ctx = $('salesChart'); if (!ctx || typeof Chart === 'undefined') return;
    if (chart) chart.destroy();
    chart = new Chart(ctx.getContext('2d'), {
      type: 'bar',
      data: { labels: labels, datasets: [
        { label: 'Sales', data: salesArr, backgroundColor: 'rgba(56,189,248,.7)', borderRadius: 8 },
        { label: 'Profit', data: profitArr, backgroundColor: 'rgba(34,197,94,.7)', borderRadius: 8 }
      ] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#cbd5e1' } } }, scales: { x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,.06)' } }, y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,.06)' } } } }
    });
  }

  function setText(id, v) { var el = $(id); if (el) el.textContent = v; }
  function setMode(text, color) {
    var el = $('supabaseMode'); if (!el) { // agar badge nahi hai to topbar ke neeche bana do
      var t = $('todayText'); if (t && t.parentNode) { el = document.createElement('p'); el.id = 'supabaseMode'; el.style.cssText = 'font-size:13px;margin-top:4px'; t.parentNode.appendChild(el); }
    }
    if (el) { el.textContent = text; el.style.color = color || '#94a3b8'; }
  }
  function renderEmpty() {
    ['statSales', 'statPurchases', 'statExpenses', 'statProfit', 'statInventory', 'statCustOut', 'statSupOut'].forEach(function (id) { setText(id, 'Rs 0'); });
    setText('statLowStock', '0');
    var lowBox = $('lowStockList'); if (lowBox) lowBox.innerHTML = '<p style="color:#94a3b8;font-size:13.5px">Supabase connect karo taake live data aaye.</p>';
    var body = $('recentSalesBody'); if (body) body.innerHTML = '';
    var empty = $('emptySales'); if (empty) empty.style.display = 'block';
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  window.Dash = { loadDashboard: loadDashboard };

  document.addEventListener('DOMContentLoaded', function () {
    if ($('todayText')) $('todayText').textContent = 'Today: ' + new Date().toLocaleDateString('en-PK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var search = $('globalSearch');
    if (search) search.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); window.location.href = 'inventory.html?search=' + encodeURIComponent(search.value); } });
    var logout = $('logoutBtn');
    if (logout) logout.addEventListener('click', async function () {
      if (!confirm('Are you sure you want to logout?')) return;
      try { if (window.supabaseClient) await window.supabaseClient.auth.signOut(); } catch (e) {}
      try { localStorage.removeItem('mstech_logged_in'); } catch (e) {}
      window.location.href = 'login.html';
    });
    function checkMobile() { var m = $('menuBtn'); if (m) m.style.display = window.innerWidth <= 760 ? 'inline-block' : 'none'; }
    window.addEventListener('resize', checkMobile); checkMobile();
    loadDashboard();
  });
})();
