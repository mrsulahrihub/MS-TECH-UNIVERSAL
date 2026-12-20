/* ============================================================
  MS.TECH Universal ERP
  File 04b: js/config.js — Supabase Connection Config
  Step 05: Database Setup

  KAISE SETUP KARNA HAI:
  1. Supabase.com > Apna Project > Settings > API
  2. Wahan se "Project URL" aur "anon public" key copy karo
  3. Neeche SUPABASE_URL aur SUPABASE_ANON_KEY me paste karo
  4. File save karo

  SECURITY:
  - Sirf ANON / PUBLISHABLE key yahan dalo.
  - SERVICE-ROLE key KABHI frontend me mat dalo.
  - Ye key public hoti hai, security RLS policies se hoti hai.
============================================================ */

// ---- 1. APNI KEYS YAHAN DALO ----
const SUPABASE_URL = "https://kzjavpexrrvaqqmnmoci.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_EPEnuBUO7Zi0Z88IvZ_SaQ_BUksItM7";

// ---- 2. Supabase Client banana ----
// Ye file har page par sabse pehle load hogi, supabase-js CDN ke baad.
// Har HTML me is tarah add karna hai:
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
//   <script src="js/config.js"></script>
var supabaseClient = null;
window.supabaseClient = null;

if (typeof supabase !== "undefined") {
  // Agar keys abhi placeholder hain to warning do, app crash na ho
  if (SUPABASE_URL.includes("YOUR-PROJECT")) {
    console.warn("MS.TECH: Supabase keys abhi set nahi hui. js/config.js me apni URL + ANON KEY dalo.");
  } else {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    window.supabaseClient = supabaseClient;
    window.SUPABASE_URL = SUPABASE_URL;
    window.SUPABASE_ANON_KEY = SUPABASE_ANON_KEY;
  }
} else {
  console.warn("MS.TECH: supabase-js CDN load nahi hua. HTML me CDN script check karo.");
}

// ---- 3. Helper: Current logged-in user lena ----
async function mstechGetUser() {
  if (!supabaseClient) return null;
  const { data } = await supabaseClient.auth.getUser();
  return data?.user || null;
}

// ---- 4. Helper: Login check — agar login nahi to login.html ----
async function mstechRequireLogin() {
  const user = await mstechGetUser();
  if (!user) {
    window.location.href = "login.html";
    return null;
  }
  return user;
}

// ---- 5. Helper: Activity Log likhna ----
async function mstechLog(action, moduleName, details) {
  if (!supabaseClient) return;
  const user = await mstechGetUser();
  if (!user) return;
  await supabaseClient.from("activity_logs").insert({
    owner_id: user.id,
    action: action,
    module: moduleName || "",
    details: details || ""
  });
}

// ---- 6. Helper: Rs format ----
function mstechRs(n) {
  return "Rs " + Number(n || 0).toLocaleString("en-PK");
}

// ---- 7. Helper: Toast ----
function mstechToast(text) {
  let t = document.getElementById("mstech-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "mstech-toast";
    t.style.cssText = "position:fixed;bottom:20px;right:20px;background:#fff;color:#0f172a;padding:12px 16px;border-radius:12px;font-size:13.5px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.4);z-index:999;display:none";
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.style.display = "block";
  setTimeout(() => { t.style.display = "none"; }, 3000);
}

// ============================================================
// SHOP-AWARE SUPABASE: SuperAdmin shop select kiye baghair data
// save/read nahi hoga. Har insert me shop_id + owner_id khud
// lag jayega, har select sirf active shop ka data layega.
// ============================================================
window.MSTECH_SHOP_TABLES=['products','customers','suppliers','purchases','purchase_items','purchase_payments','sales','sale_items','sale_payments','returns','expenses','accounts','account_transactions','stock_movements','categories','settings','users'];
window.mstechActiveShop=function(){try{return JSON.parse(localStorage.getItem('mstech_active_shop')||'null')}catch(e){return null}};
window.mstechActiveShopUuid=function(){var s=window.mstechActiveShop(); if(!s)return null; var id=s.supabase_id||s.uuid||s.id; return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||'')?id:null};
if(window.supabaseClient && !window.supabaseClient.__mstechShopWrapped){
  var _origFrom=window.supabaseClient.from.bind(window.supabaseClient);
  window.supabaseClient.from=function(table){
    var q=_origFrom(table);
    if(window.MSTECH_SHOP_TABLES.indexOf(table)===-1) return q;
    var sid=window.mstechActiveShopUuid();
    var uid=null; try{uid=localStorage.getItem('mstech_user_id')}catch(e){}
    ['insert','upsert'].forEach(function(m){
      var orig=q[m].bind(q);
      q[m]=function(payload,opts){
        if(!sid) return Promise.resolve({data:null,error:{message:'Pehle SuperAdmin se shop create/select karo. Shop ke baghair data save nahi hoga.'}});
        var add=function(o){ if(o&&typeof o==='object'&&!Array.isArray(o)){ o=Object.assign({},o); if(!o.shop_id)o.shop_id=sid; if(uid&&!o.owner_id)o.owner_id=uid; } return o; };
        payload=Array.isArray(payload)?payload.map(add):add(payload);
        return orig(payload,opts);
      };
    });
    ['select','update','delete'].forEach(function(m){
      if(typeof q[m]!=='function')return;
      var orig=q[m].bind(q);
      q[m]=function(){
        var b=orig.apply(null,arguments);
        if(sid && b && typeof b.eq==='function'){ try{b=b.eq('shop_id',sid)}catch(e){} }
        return b;
      };
    });
    return q;
  };
  window.supabaseClient.__mstechShopWrapped=true;
  // user id cache (owner_id ke liye)
  window.supabaseClient.auth.getUser().then(function(r){ if(r&&r.data&&r.data.user){try{localStorage.setItem('mstech_user_id',r.data.user.id)}catch(e){}} }).catch(function(){});
}
