/* ============================================================
  MS.TECH Universal ERP
  File 04b: js/config.js  [MS-TECH-CONFIG-v2 — Dec 2026] — Supabase Connection Config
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
window.supabaseClient = null;  // var is liye, taake window.supabaseClient bhi bane (let window par nahi chadhta)

if (typeof supabase !== "undefined") {
  // Agar keys abhi placeholder hain to warning do, app crash na ho
  if (SUPABASE_URL.includes("YOUR-PROJECT")) {
    console.warn("MS.TECH: Supabase keys abhi set nahi hui. js/config.js me apni URL + ANON KEY dalo.");
  } else {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    // FIX: client ko window par bhi rakh do — dashboard/inventory/test sab window.supabaseClient dekhte hain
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
