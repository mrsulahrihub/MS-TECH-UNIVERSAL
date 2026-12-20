/* MS.TECH Dashboard — Premium + Supabase Shop Data
   FIX: Login loop khatam. Guard ab Supabase Auth user nahi mangta,
   sirf shop-login (mstech_active_shop) check karta hai, jo login.html set karta hai.
   Shortcuts: Ctrl+K Search | Alt+R/F2 Refresh | Alt+H/F1 Help | Esc Clear
   Alt+1 Dashboard Alt+2 Inventory Alt+3 Purchases Alt+4 Sales Alt+5 Customers
   Alt+6 Suppliers Alt+7 Expenses Alt+8 Accounts Alt+9 Reports Alt+0 Settings
   Alt+N New Sale | Alt+L Logout | Alt+P Print */
(function(){
"use strict";
var $=function(id){return document.getElementById(id)};
var shop=null; try{shop=JSON.parse(localStorage.getItem('mstech_active_shop')||'null')}catch(e){}
var logged=localStorage.getItem('mstech_logged_in')==='1';
// ---- LOGIN LOOP FIX V2: supabase_id na ho to bhi rukna nahi, recover karo ----
function normShop(s){
  if(!s)return null;
  var id=s.supabase_id||s.uuid||(/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(s.id||'')?s.id:null);
  if(id)s.supabase_id=id;
  return s;
}
shop=normShop(shop);
function showLoginNeeded(reason){
  document.body.innerHTML='<div style="font-family:Segoe UI,Arial;color:#fff;background:radial-gradient(900px 500px at 20% 0%,#0ea5e955,transparent),#020617;min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px"><div style="background:#0f172a;border:1px solid #334155;border-radius:22px;padding:34px;max-width:520px"><div style="font-size:44px">🔐</div><h2>Shop Login Nahi Mila</h2><p style="color:#94a3b8;line-height:1.7">'+reason+'</p><p style="color:#64748b;font-size:12px">Debug: logged='+logged+' • email='+(localStorage.getItem('mstech_user_email')||'—')+' • shop='+(shop?(shop.shop_name||shop.shop_id||'yes'):'none')+'</p><a href="login.html" style="display:inline-block;background:linear-gradient(90deg,#0284c7,#7c3aed);color:#fff;padding:13px 22px;border-radius:12px;text-decoration:none;font-weight:900">Shop Login Kholo →</a><br><a href="superadmin-login.html" style="display:inline-block;margin-top:14px;color:#fbbf24">👑 SuperAdmin Login</a></div></div>';
}
async function recoverShop(){
  // 1) Active shop hai lekin supabase_id missing hai -> email se Supabase se le lo
  var email=(shop&&shop.shop_email)||localStorage.getItem('mstech_user_email');
  if(window.supabaseClient&&email){
    var r=await window.supabaseClient.from('shops').select('*').eq('shop_email',email.toLowerCase()).maybeSingle();
    if(r.data){var s=r.data;shop={id:s.id,supabase_id:s.id,shop_id:s.shop_code,shop_name:s.shop_name,owner:s.owner,phone:s.phone,city:s.city,address:s.address,business_type:s.business_type,status:s.status,shop_email:s.shop_email};
      try{localStorage.setItem('mstech_active_shop',JSON.stringify(shop));localStorage.setItem('mstech_logged_in','1')}catch(e){}
      return true;}
  }
  return !!(shop&&shop.supabase_id);
}
// Premium look inject
(function(){var st=document.createElement('style');st.textContent=
 '.card,.stat-card,.panel{background:linear-gradient(160deg,rgba(30,41,59,.92),rgba(15,23,42,.92))!important;border:1px solid #334155!important;border-radius:18px!important;box-shadow:0 18px 40px rgba(0,0,0,.35);transition:.18s}'
 +'.card:hover,.stat-card:hover,.panel:hover{transform:translateY(-3px);border-color:#38bdf8!important}'
 +'.btn.primary{background:linear-gradient(90deg,#0284c7,#7c3aed)!important;border:0!important}'
 +'::-webkit-scrollbar{width:9px}::-webkit-scrollbar-thumb{background:#334155;border-radius:99px}';
 document.head.appendChild(st);})();
function money(n){return 'Rs '+(Number(n)||0).toLocaleString('en-PK',{maximumFractionDigits:0})}
function toast(m){var e=$('toast');if(e){e.textContent=m;e.style.display='block';setTimeout(function(){e.style.display='none'},3200)}}
function set(id,v){var e=$(id);if(e)e.textContent=v}
var chart=null,allSales=[];
var FEATURES=['Login loop fix','Supabase se live data','Sirf apni shop ka data (shop_id filter)','Shop verify from Supabase','Category ke mutabiq heading','Today sales','Total sales','Purchases total','Expenses total','Profit calculate','Inventory value','Low stock count','Low stock list','Customer outstanding','Supplier outstanding','Recent sales table','7/30 din chart','Global search','Auto refresh 60 sec','Manual refresh Alt+R','Live clock','Online/offline status','User email show','Avatar letter','Logout confirm','Module shortcuts Alt+1-0','Ctrl+K search','Alt+N new sale','Alt+P print','Help modal Alt+H','Esc clear search','Mobile sidebar','Toast messages','Empty state message','Loading state','Error message clear','Currency format Rs','Number format','Date show','Premium glass UI'];
function helpModal(){
 var d=$('dashHelp');
 if(!d){d=document.createElement('div');d.id='dashHelp';
  d.style.cssText='position:fixed;inset:0;background:#000c;z-index:9999;display:none;align-items:center;justify-content:center;padding:18px';
  d.innerHTML='<div style="background:#0f172a;border:1px solid #334155;border-radius:18px;max-width:720px;width:100%;max-height:85vh;overflow:auto;padding:22px;color:#e2e8f0;font-family:Segoe UI,Arial">'
  +'<h2>⌨️ Dashboard Shortcuts</h2><p style="line-height:2;color:#cbd5e1">Ctrl+K Search • Alt+R / F2 Refresh • Alt+H / F1 Help • Esc Clear<br>'
  +'Alt+1 Dashboard • Alt+2 Inventory • Alt+3 Purchases • Alt+4 Sales/POS • Alt+5 Customers<br>'
  +'Alt+6 Suppliers • Alt+7 Expenses • Alt+8 Accounts • Alt+9 Reports • Alt+0 Settings<br>'
  +'Alt+N New Sale • Alt+P Print • Alt+L Logout</p>'
  +'<h2>⭐ Premium Features ('+FEATURES.length+')</h2><p style="color:#94a3b8;line-height:1.9;font-size:13px">'
  +FEATURES.map(function(f,i){return (i+1)+'. '+f}).join(' • ')+'</p>'
  +'<button onclick="document.getElementById(\'dashHelp\').style.display=\'none\'" style="width:100%;padding:13px;border:0;border-radius:12px;background:#0284c7;color:#fff;font-weight:900;cursor:pointer">Band Karo (Esc)</button></div>';
  document.body.appendChild(d);}
 d.style.display='flex';
}
async function load(){
 if(!shop||!shop.supabase_id){var ok=await recoverShop();if(!ok){showLoginNeeded('Login.html se shop pick karke login karo. Agar login kar chuke ho to ye screen wajah bata rahi hai, loop nahi hoga.');return}}
 set('userEmail',shop.shop_email||localStorage.getItem('mstech_user_email')||'');
 set('avatarLetter',(shop.shop_name||'M').charAt(0).toUpperCase());
 set('todayText',new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' • '+shop.shop_name+' ('+shop.business_type+')');
 if(!window.supabaseClient){set('supabaseMode','🔴 Supabase connect nahi — js/config.js check karo');return}
 set('supabaseMode','⏳ Supabase se '+shop.shop_name+' ka data load ho raha hai…');
 // Shop Supabase me ab bhi hai ya nahi, verify karo (login loop nahi banega)
 var chk=await window.supabaseClient.from('shops').select('id,shop_name,business_type,status').eq('id',shop.supabase_id).maybeSingle();
 if(chk.error){set('supabaseMode','🔴 Supabase error: '+chk.error.message+' — permission SQL run karo');return}
 if(!chk.data){set('supabaseMode','⚠️ Ye shop Supabase me nahi mili. Dobara login karo.');return}
 var sid=shop.supabase_id;
 var res=await Promise.all([
  window.supabaseClient.from('products').select('*').eq('shop_id',sid),
  window.supabaseClient.from('sales').select('*').eq('shop_id',sid).order('created_at',{ascending:false}).limit(200),
  window.supabaseClient.from('purchases').select('*').eq('shop_id',sid).order('created_at',{ascending:false}).limit(200),
  window.supabaseClient.from('expenses').select('*').eq('shop_id',sid).order('created_at',{ascending:false}).limit(200),
  window.supabaseClient.from('customers').select('*').eq('shop_id',sid).limit(500),
  window.supabaseClient.from('suppliers').select('*').eq('shop_id',sid).limit(500)
 ]);
 var products=res[0].data||[],sales=res[1].data||[],purchases=res[2].data||[],expenses=res[3].data||[],customers=res[4].data||[],suppliers=res[5].data||[];
 allSales=sales;
 var err=res.find(function(r){return r.error});
 set('supabaseMode',err?'⚠️ Kuch data load nahi hua: '+err.error.message:'🟢 Live Supabase Data — '+shop.shop_name+' • '+(navigator.onLine?'Online':'Offline'));
 var amt=function(r){return Number(r.total_amount||r.grand_total||r.total||r.amount||0)};
 var today=new Date().toDateString();
 var todaySales=sales.filter(function(s){return new Date(s.created_at).toDateString()===today});
 var salesTotal=sales.reduce(function(a,s){return a+amt(s)},0);
 var purTotal=purchases.reduce(function(a,s){return a+amt(s)},0);
 var expTotal=expenses.reduce(function(a,s){return a+amt(s)},0);
 var invValue=products.reduce(function(a,p){return a+(Number(p.stock||p.quantity||0)*Number(p.purchase_price||p.cost_price||p.price||0))},0);
 var low=products.filter(function(p){return Number(p.stock||p.quantity||0)<=Number(p.min_stock||p.reorder_level||5)});
 set('statSales',money(todaySales.reduce(function(a,s){return a+amt(s)},0)));
 set('statSalesSub','Aaj '+todaySales.length+' sale • Total '+money(salesTotal));
 set('statPurchases',money(purTotal));set('statExpenses',money(expTotal));
 set('statProfit',money(salesTotal-purTotal-expTotal));set('statProfitSub','Sales − Purchases − Expenses');
 set('statInventory',money(invValue));set('statInventorySub',products.length+' products');
 set('statLowStock',low.length);
 set('statCustOut',money(customers.reduce(function(a,c){return a+Number(c.opening_balance||c.balance||0)},0)));
 set('statSupOut',money(suppliers.reduce(function(a,c){return a+Number(c.opening_balance||c.balance||0)},0)));
 var ll=$('lowStockList');
 if(ll)ll.innerHTML=low.length?low.slice(0,8).map(function(p){return '<div style="padding:8px 0;border-bottom:1px solid #1e293b">⚠️ <b>'+(p.name||p.product_name||'Product')+'</b> <span style="color:#fca5a5">Stock: '+(p.stock||p.quantity||0)+'</span></div>'}).join(''):'<p style="color:#86efac">✅ Koi low stock nahi</p>';
 renderSales(sales);drawChart(sales);
}
function renderSales(sales){
 var b=$('recentSalesBody');if(!b)return;
 var q=(($('globalSearch')||{}).value||'').toLowerCase();
 var list=sales.filter(function(s){return !q||JSON.stringify(s).toLowerCase().includes(q)}).slice(0,10);
 if($('emptySales'))$('emptySales').style.display=list.length?'none':'block';
 b.innerHTML=list.map(function(s){return '<tr><td>'+(s.invoice_no||s.id||'').toString().slice(0,12)+'</td><td>'+new Date(s.created_at).toLocaleDateString()+'</td><td>'+(s.customer_name||'Walk-in')+'</td><td>'+money(s.total_amount||s.grand_total||s.total||s.amount)+'</td><td>'+(s.payment_method||s.status||'—')+'</td></tr>'}).join('');
}
function drawChart(sales){
 var c=$('salesChart');if(!c||typeof Chart==='undefined')return;
 var days=Number(($('chartRange')||{}).value||7),labels=[],data=[];
 for(var i=days-1;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);labels.push(d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}));
  data.push(sales.filter(function(s){return new Date(s.created_at).toDateString()===d.toDateString()}).reduce(function(a,s){return a+Number(s.total_amount||s.grand_total||s.total||s.amount||0)},0));}
 if(chart)chart.destroy();
 chart=new Chart(c,{type:'bar',data:{labels:labels,datasets:[{label:'Sales (Rs)',data:data,backgroundColor:'#38bdf8',borderRadius:7}]},options:{responsive:true,plugins:{legend:{labels:{color:'#cbd5e1'}}},scales:{x:{ticks:{color:'#94a3b8'}},y:{ticks:{color:'#94a3b8'}}}}});
}
function mstechDashInit(){
 load();setInterval(load,60000);
 var gs=$('globalSearch');if(gs)gs.addEventListener('input',function(){renderSales(allSales)});
 var cr=$('chartRange');if(cr)cr.addEventListener('change',function(){drawChart(allSales)});
 var mb=$('menuBtn');if(mb)mb.onclick=function(){var s=$('sidebar');if(s)s.classList.toggle('open')};
 var lo=$('logoutBtn');if(lo)lo.onclick=function(){if(confirm('Logout karna hai?')){localStorage.removeItem('mstech_logged_in');localStorage.removeItem('mstech_active_shop');location.href='login.html'}};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mstechDashInit);else mstechDashInit();
var PAGES={'1':'dashboard.html','2':'inventory.html','3':'purchases.html','4':'sales.html','5':'customers.html','6':'suppliers.html','7':'expenses.html','8':'accounts.html','9':'reports.html','0':'settings.html'};
document.addEventListener('keydown',function(e){
 var k=e.key.toLowerCase();
 if(e.ctrlKey&&k==='k'){e.preventDefault();var g=$('globalSearch');if(g){g.focus();g.select()}}
 else if(e.altKey&&PAGES[k]){e.preventDefault();location.href=PAGES[k]}
 else if(e.altKey&&k==='r'){e.preventDefault();load();toast('↻ Data refresh ho gaya')}
 else if(e.altKey&&k==='h'){e.preventDefault();helpModal()}
 else if(e.altKey&&k==='n'){e.preventDefault();location.href='sales.html'}
 else if(e.altKey&&k==='p'){e.preventDefault();window.print()}
 else if(e.altKey&&k==='l'){e.preventDefault();var lo=$('logoutBtn');if(lo)lo.click()}
 else if(e.key==='F1'){e.preventDefault();helpModal()}
 else if(e.key==='F2'){e.preventDefault();load();toast('↻ Data refresh ho gaya')}
 else if(e.key==='Escape'){var h=$('dashHelp');if(h)h.style.display='none';var g2=$('globalSearch');if(g2&&document.activeElement===g2){g2.value='';renderSales(allSales)}}
});
window.mstechDashboardRefresh=load;window.mstechDashboardHelp=helpModal;
})();
