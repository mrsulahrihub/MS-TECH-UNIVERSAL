// ============================================================
// MS.TECH Universal ERP — js/shop-context.js
// SuperAdmin ka "brain": har page is file se poochta hai ke
// kaunsi shop ACTIVE hai aur uska business type kya hai.
// Isko har page me <script src="js/shop-context.js"></script>
// ke zariye load karo — config.js ke BAAD.
// Kya karta hai:
//  1) localStorage se active shop parhta hai (SuperAdmin se select hui)
//  2) Us type ka config deta hai: categories, units, special fields,
//     sale_label, customer_label, stock_label
//  3) Page ke upar Active Shop banner dikhata hai + Shop switcher
//  4) Inventory ke category/unit dropdowns us type se bhar deta hai
//  5) Dashboard / Sales / Purchases ke headings us type ke mutabiq badal deta hai
// Agar koi shop select nahi hai to page block NAHI hota —
// sirf banner me "Shop select karo" dikhata hai.
// ============================================================

// ---- 1. BUSINESS TYPES (SuperAdmin wali hi list — dono jagah same rakhni hai) ----
window.MSTECH_BUSINESS_TYPES = {
  'Mobile Shop': { prefix:'MOB', icon:'📱', tagline:'Mobiles, Accessories, Repair — IMEI / Warranty ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Smartphones','Feature Phones','Accessories','Chargers & Cables','Covers & Protectors','Earphones','Smart Watch','Repair Parts','SIM / Recharge'],
    units:['Pcs','Box','Pack'], special_fields:['IMEI / Serial No','Warranty (Months)','Color','Storage (GB)','Repair Job No'],
    sale_label:'Sale / POS', customer_label:'Customer', stock_label:'Stock' },
  'Pharmacy / Medical Store': { prefix:'PHR', icon:'💊', tagline:'Medicines — Expiry, Batch, Strip / Pack ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Tablets','Capsules','Syrups','Injections','Creams & Ointments','Drops','Baby Care','Surgical Items','Vitamins & Supplements'],
    units:['Strip','Pack','Bottle','Box','Tube','Pcs'], special_fields:['Batch No','Expiry Date','Generic Name','Company','Prescription Required'],
    sale_label:'Pharmacy Sale', customer_label:'Patient / Customer', stock_label:'Medicine Stock' },
  'Restaurant / Cafe': { prefix:'RST', icon:'🍔', tagline:'Food — Table, Dine-In / Takeaway, Menu ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Starters','Burgers & Sandwiches','Pizza','BBQ','Desi Food','Chinese','Drinks & Shakes','Desserts','Tea & Coffee'],
    units:['Plate','Serving','Glass','Cup','Pcs'], special_fields:['Table No','Order Type (Dine-In / Takeaway / Delivery)','Spice Level','Recipe / Ingredients'],
    sale_label:'Food Order', customer_label:'Guest / Customer', stock_label:'Kitchen Stock' },
  'Grocery Store': { prefix:'GRC', icon:'🛒', tagline:'Karyana — Kg / Litre, Expiry ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Atta / Rice / Dal','Oil & Ghee','Spices','Dairy & Eggs','Biscuits & Snacks','Tea & Coffee','Soaps & Detergents','Dry Fruits','Beverages'],
    units:['Kg','Litre','Gram','Pack','Pcs','Dozen'], special_fields:['Expiry Date','Weight (Kg)','Brand','Pack Size'],
    sale_label:'Sale / POS', customer_label:'Customer', stock_label:'Karyana Stock' },
  'Garments / Clothing Store': { prefix:'GRM', icon:'👕', tagline:'Kapre — Size, Color, Fabric ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Men Shirts','Men Pants','Women Suits','Kids Wear','Kurti','Jeans','Jackets','Undergarments','Bedsheets'],
    units:['Pcs','Set','Pair'], special_fields:['Size (S/M/L/XL)','Color','Fabric','Brand','Season'],
    sale_label:'Sale / POS', customer_label:'Customer', stock_label:'Garments Stock' },
  'Electronics Store': { prefix:'ELC', icon:'💻', tagline:'Electronics — Warranty, Serial No ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['LED / TV','Fridge & AC','Washing Machine','Fans & Coolers','Laptops','Printers','Speakers','Home Appliances','Cables & Parts'],
    units:['Pcs','Box','Set'], special_fields:['Serial No','Warranty (Months/Years)','Brand','Model No','Voltage / Power'],
    sale_label:'Sale / POS', customer_label:'Customer', stock_label:'Electronics Stock' },
  'Cosmetics Store': { prefix:'COS', icon:'💄', tagline:'Beauty — Shade, Expiry, Brand ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Makeup','Skin Care','Hair Care','Perfumes','Nail Care','Face Wash','Lotions & Creams','Beauty Tools'],
    units:['Pcs','Bottle','Tube','Box','Pack'], special_fields:['Shade / Color','Expiry Date','Brand','Skin Type','Size (ml)'],
    sale_label:'Sale / POS', customer_label:'Customer', stock_label:'Cosmetics Stock' },
  'Hardware Store': { prefix:'HRD', icon:'🔧', tagline:'Hardware — Size, Gauge, Material ke sath',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Tools','Paints','Pipes & Fittings','Electrical','Nails & Screws','Locks','Cement & Sand','Sanitary','Safety Items'],
    units:['Pcs','Kg','Metre','Feet','Box','Bag','Litre'], special_fields:['Size / Gauge','Material','Brand','Length / Weight'],
    sale_label:'Sale / POS', customer_label:'Customer / Contractor', stock_label:'Hardware Stock' },
  'General Store': { prefix:'GEN', icon:'🏪', tagline:'General — Sab kuch ek jagah',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['Grocery','Cosmetics','Stationery','Household','Snacks & Drinks','Toys','Mobile Accessories','Daily Use'],
    units:['Pcs','Pack','Box','Kg','Litre'], special_fields:['Expiry Date','Brand','Category','Pack Size'],
    sale_label:'Sale / POS', customer_label:'Customer', stock_label:'General Stock' },
  'Other Businesses': { prefix:'OTH', icon:'🏢', tagline:'Koi bhi aur business — apni categories khud banao',
    modules:['Dashboard','Inventory','Purchases','Sales / POS','Customers','Suppliers','Expenses','Accounts','Reports','Settings','Users'],
    categories:['General Items','Services','Parts','Accessories','Miscellaneous'],
    units:['Pcs','Pack','Box','Kg','Hour','Service'], special_fields:['Serial / Ref No','Warranty','Notes'],
    sale_label:'Sale / Invoice', customer_label:'Client / Customer', stock_label:'Stock' }
};

// ---- 2. Active Shop parhna / dena ----
function mstechGetActiveShop(){
  try { return JSON.parse(localStorage.getItem('mstech_active_shop') || 'null'); } catch(e){ return null; }
}
function mstechGetTypeConfig(shop){
  if(!shop) return null;
  return window.MSTECH_BUSINESS_TYPES[shop.business_type] || window.MSTECH_BUSINESS_TYPES['Other Businesses'];
}
// Baqi pages ke liye global — purani files bhi inko use kar sakti hain
window.MSTECH_SHOP = mstechGetActiveShop();
window.MSTECH_TYPE = mstechGetTypeConfig(window.MSTECH_SHOP);

// ---- 3. Dropdown bharna (Categories / Units) ----
// selectId: dropdown ki id, items: list, firstLabel: pehla option (jaise "All Categories")
function mstechFillSelect(selectId, items, firstLabel){
  var sel = document.getElementById(selectId);
  if(!sel || !items) return;
  var old = sel.value; // user ki selection bachani hai agar wo list me hai
  sel.innerHTML = (firstLabel ? '<option value="">' + firstLabel + '</option>' : '')
    + items.map(function(x){ return '<option value="' + x + '">' + x + '</option>'; }).join('');
  if(items.indexOf(old) !== -1) sel.value = old;
}

// ---- 4. Page adapt karna (banner + headings + dropdowns) ----
function mstechApplyShopContext(){
  var shop = mstechGetActiveShop();
  window.MSTECH_SHOP = shop;
  window.MSTECH_TYPE = mstechGetTypeConfig(shop);
  var cfg = window.MSTECH_TYPE;
  var page = (window.location.pathname || '').toLowerCase();

  // --- (a) Upar Active Shop banner (har page par, ek hi dafa) ---
  if(!document.getElementById('mstechShopBanner')){
    var banner = document.createElement('div');
    banner.id = 'mstechShopBanner';
    banner.style.cssText = 'margin:0 0 14px;padding:12px 16px;border-radius:14px;display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;font-size:13.5px;background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.35);color:#fff';
    var main = document.querySelector('.main') || document.body;
    if(main && main.firstChild) main.insertBefore(banner, main.firstChild); else document.body.prepend(banner);
  }
  var b = document.getElementById('mstechShopBanner');
  if(b){
    if(shop && cfg){
      b.innerHTML = '<span><b>' + cfg.icon + ' ' + shop.shop_name + '</b> &nbsp;•&nbsp; <span style="font-family:monospace;background:rgba(0,0,0,.3);padding:3px 8px;border-radius:7px">' + shop.shop_id + '</span> &nbsp;•&nbsp; ' + shop.business_type + ' &nbsp;•&nbsp; <span style="color:#cbd5e1">' + cfg.tagline + '</span></span>'
        + '<span style="display:flex;gap:8px"><a href="superadmin.html" style="background:#0284c7;color:#fff;padding:7px 12px;border-radius:9px;text-decoration:none;font-weight:600">🔄 Shop Badlo</a>'
        + '<a href="sales.html" style="background:rgba(255,255,255,.12);color:#fff;padding:7px 12px;border-radius:9px;text-decoration:none">🧾 ' + cfg.sale_label + '</a></span>';
    } else {
      b.style.background = 'rgba(245,158,11,.12)'; b.style.borderColor = 'rgba(245,158,11,.4)';
      b.innerHTML = '<span>⚠️ <b>Koi shop select nahi hai</b> — pehle SuperAdmin se shop select karo, phir poora ERP us type ke mutabiq chalega.</span>'
        + '<a href="superadmin.html" style="background:#f59e0b;color:#111;padding:7px 12px;border-radius:9px;text-decoration:none;font-weight:700">👑 SuperAdmin Kholo →</a>';
    }
  }

  if(!shop || !cfg) return; // shop nahi to headings/dropdowns default hi rahenge

  // --- (b) Headings us type ke mutabiq ---
  var h1 = document.querySelector('.main h1') || document.querySelector('h1');
  if(h1){
    if(page.indexOf('dashboard') !== -1) h1.textContent = cfg.icon + ' ' + shop.shop_name + ' — Dashboard';
    else if(page.indexOf('inventory') !== -1) h1.textContent = '📦 ' + cfg.stock_label;
    else if(page.indexOf('sales') !== -1) h1.textContent = '🧾 ' + cfg.sale_label;
    else if(page.indexOf('purchases') !== -1) h1.textContent = '🛒 Purchases — ' + shop.shop_name;
    else if(page.indexOf('customers') !== -1) h1.textContent = '👥 ' + cfg.customer_label + 's';
    else if(page.indexOf('settings') !== -1) h1.textContent = '⚙️ Settings — ' + shop.shop_name;
  }
  // Page title bhi shop ke naam se
  document.title = shop.shop_name + ' — ' + shop.business_type + ' | MS.TECH ERP';

  // --- (c) Category / Unit dropdowns us type se bharna ---
  // Inventory: filter + add-product form
  mstechFillSelect('catFilter', cfg.categories, 'All Categories');
  mstechFillSelect('f_category', cfg.categories, '');
  mstechFillSelect('f_unit', cfg.units, '');
  // Purchases / Sales me bhi agar category dropdown ho to
  mstechFillSelect('p_category', cfg.categories, 'All Categories');
  mstechFillSelect('sale_category', cfg.categories, 'All Categories');

  // --- (d) Customer label (Sales / Customers pages par) ---
  document.querySelectorAll('[data-shop-customer-label]').forEach(function(el){ el.textContent = cfg.customer_label; });
  document.querySelectorAll('[data-shop-name]').forEach(function(el){ el.textContent = shop.shop_name; });
  document.querySelectorAll('[data-shop-id]').forEach(function(el){ el.textContent = shop.shop_id; });
  document.querySelectorAll('[data-shop-type]').forEach(function(el){ el.textContent = shop.business_type; });

  // --- (e) Special fields ki hint (Inventory form me, agar #specialFieldsHint ho) ---
  var hint = document.getElementById('specialFieldsHint');
  if(hint) hint.textContent = 'Is type ke liye special fields: ' + cfg.special_fields.join(' • ');
}
document.addEventListener('DOMContentLoaded', mstechApplyShopContext);

// ---- SHOP GATE: shop select kiye baghair system work nahi karega ----
document.addEventListener('DOMContentLoaded',function(){
  var page=(location.pathname.split('/').pop()||'').toLowerCase();
  if(['','index.html','login.html','superadmin.html','superadmin-login.html','supabase-test.html'].indexOf(page)!==-1) return;
  var shop=window.mstechGetActiveShop ? mstechGetActiveShop() : null;
  var sid=shop&&(shop.supabase_id||shop.id);
  var isUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(sid||'');
  if(shop && isUuid) return;
  var d=document.createElement('div');
  d.style.cssText='position:fixed;inset:0;background:rgba(2,6,23,.96);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;color:#fff;font-family:Segoe UI,Arial';
  d.innerHTML='<div style="max-width:520px;background:#0f172a;border:1px solid #334155;border-radius:20px;padding:32px"><div style="font-size:42px">👑</div><h2 style="margin:10px 0">Pehle Shop Create / Select Karo</h2><p style="color:#94a3b8;line-height:1.7">SuperAdmin se shop create karke select karo. Uske baad hi pura system work karega aur sara data Supabase me usi shop ke sath save hoga.</p><a href="superadmin.html" style="display:inline-block;margin-top:18px;background:#0284c7;color:#fff;padding:13px 22px;border-radius:12px;text-decoration:none;font-weight:800">👑 SuperAdmin Kholo →</a><br><a href="login.html" style="display:inline-block;margin-top:14px;color:#7dd3fc">Pehle Login karo</a></div>';
  document.body.appendChild(d);
});
