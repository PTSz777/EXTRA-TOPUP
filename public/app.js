const $ = id => document.getElementById(id);
let products = [];
let activeFilter = "all";
let adminToken = "";
let modalReturnFocus = null;

async function api(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "เกิดข้อผิดพลาด กรุณาลองใหม่");
  return data;
}
function money(value) { return new Intl.NumberFormat("th-TH").format(value); }
function showModal(html) {
  if ($("modal").classList.contains("hidden")) modalReturnFocus = document.activeElement;
  $("modalContent").innerHTML = html;
  const title = $("modalContent").querySelector("h2");
  if (title) title.id = "dialogTitle";
  $("modal").classList.remove("hidden");
  const firstControl = $("modalContent").querySelector("input, button, select");
  (firstControl || $("modalClose")).focus();
}
function closeModal() {
  $("modal").classList.add("hidden");
  if (modalReturnFocus?.isConnected) modalReturnFocus.focus();
}
const gameArt={
  "Free Fire":"https://prod.assets.earlygamecdn.com/images/Free-Fire-Codes_2025-11-20-093139_akqi.jpg?transform=Card+Publication+Webp",
  "Genshin Impact":"https://backoffice.lepetitjournal.com/sites/default/files/2021-05/genshin-impact_1.jpg",
  "Honkai: Star Rail":"https://image.api.playstation.com/vulcan/ap/rnd/202308/1103/dcc7704fa2c06188b722550d1d37476f1695762cf9b58537.jpg",
  "Honor of Kings":"https://staticg.sportskeeda.com/editor/2024/02/34620-17067806974651-1920.jpg",
  "Mobile Legends":"https://media.esports.gg/uploads/2022/11/mobile-legends-cover.jpg",
  "PUBG Mobile":"https://media.pocketgamer.com/artwork/na-29411-1572390524/pubg-mobile-ios-artwork-key-art.jpg",
  "Roblox":"https://prod.assets.earlygamecdn.com/images/RobloxActiveCodes_2023-04-03-130932_hzxi.jpg?transform=Article+Webp",
  "RoV":"https://game-guide.fr/wp-content/uploads/2018/09/GC18-Arena-of-valor.jpg",
  "VALORANT":"https://cdn.mos.cms.futurecdn.net/QotLyoh6LR4VT8KvE3tGze.jpg",
  "Wuthering Waves":"https://static.actugaming.net/media/2022/06/wuthering-waves-key-art.jpg",
  "Zenless Zone Zero":"https://s0.rbk.ru/v6_top_pics/media/img/9/46/347207102976469.jpeg"
};
const gameFallback={"Free Fire":"🔥","Mobile Legends":"⚔","PUBG Mobile":"🎯","RoV":"🛡","Genshin Impact":"✨","Honor of Kings":"👑","VALORANT":"⚡","Honkai: Star Rail":"🚂","Zenless Zone Zero":"🎭","Wuthering Waves":"🌊","Roblox":"◈"};
function gameArtwork(game, compact=false) {
  const fallback=gameFallback[game]||"✦";
  const image=gameArt[game];
  if (!image) return `<span class="game-art-fallback">${fallback}</span>`;
  return `<img class="game-art-image${compact?" compact":""}" src="${image}" alt="${escapeHtml(game)} ภาพจากเกม" loading="lazy" decoding="async" onerror="this.onerror=null;this.classList.add('art-failed');this.closest('.game-art')?.classList.add('art-has-failed');this.replaceWith(Object.assign(document.createElement('span'),{className:'game-art-fallback',textContent:'${fallback}'}))">`;
}
function renderFeaturedGames(games) {
  const featured=["VALORANT","Roblox","Genshin Impact","Free Fire"].filter(game=>games.includes(game));
  const container=$("featuredGames");
  if (!container) return;
  container.innerHTML=featured.map((game,index)=>`<button class="featured-game" type="button" data-feature-game="${escapeHtml(game)}" style="--featured-order:${index}"><span class="featured-art game-art">${gameArtwork(game,true)}</span><span><b>${escapeHtml(game)}</b><small>ดูแพ็กเกจ →</small></span><i aria-hidden="true">✦</i></button>`).join("");
  container.querySelectorAll("[data-feature-game]").forEach(button=>button.addEventListener("click",()=>{
    activeFilter=button.dataset.featureGame;
    $("search").value="";
    renderProducts();
    $("games").scrollIntoView({behavior:"smooth",block:"start"});
  }));
}
function renderFilters() {
  const games = [...new Set(products.map(product => product.game))].sort((a, b) => a.localeCompare(b));
  const allSelected=activeFilter==="all";
  $("filters").innerHTML = `<button class="filter${allSelected?" active":""}" data-filter="all" aria-pressed="${allSelected}">ทุกเกม</button>` +
    games.map(game => { const selected=activeFilter===game; return `<button class="filter${selected?" active":""}" data-filter="${escapeHtml(game)}" aria-pressed="${selected}">${escapeHtml(game)}</button>`; }).join("");
  if (activeFilter !== "all" && !games.includes(activeFilter)) activeFilter = "all";
}
function renderProducts() {
  renderFilters();
  const gameTotal = new Set(products.map(product => product.game)).size;
  renderFeaturedGames([...new Set(products.map(product => product.game))]);
  const packageStat = $("packageStat");
  const gameStat = $("gameStat");
  if (packageStat) packageStat.textContent = `${products.length}+ แพ็ก`;
  if (gameStat) gameStat.textContent = `${gameTotal} เกม`;
  const query = $("search").value.trim().toLowerCase();
  const filtered = products.filter(p => (activeFilter === "all" || p.game === activeFilter) &&
    `${p.game} ${p.name}`.toLowerCase().includes(query));
  $("resultCount").textContent = `พบ ${filtered.length} แพ็กเกจ`;
  $("searchClear").classList.toggle("hidden", !query);
  $("products").innerHTML = filtered.length ? filtered.map(p => `
    <article class="product-card">
      <div class="game-icon game-art"><span class="game-art-shade"></span>${gameArtwork(p.game)}<span class="art-game-label">${escapeHtml(p.game)}</span><span class="art-sparkle" aria-hidden="true">✦</span></div>
      <div class="game-name">${escapeHtml(p.game)}</div>
      <h3>${escapeHtml(p.name)}</h3>
      <div class="product-bottom"><div class="price">฿${money(p.price)} <small>/ แพ็กเกจ</small></div>
      <button class="buy-button" data-buy="${escapeHtml(p.id)}" aria-label="เลือกแพ็กเกจ ${escapeHtml(p.game)} ${escapeHtml(p.name)}">เลือกแพ็กเกจ <span aria-hidden="true">→</span></button></div>
    </article>`).join("") : `<div class="empty"><b>ยังไม่พบแพ็กเกจนี้</b><span>ลองเปลี่ยนคำค้นหาหรือเลือกดูทุกเกม</span><button class="text-button" id="clearFilters" type="button">ล้างตัวกรอง</button></div>`;
  document.querySelectorAll("[data-buy]").forEach(button => button.addEventListener("click", () => openOrder(button.dataset.buy)));
  $("clearFilters")?.addEventListener("click", () => {
    activeFilter = "all";
    $("search").value = "";
    document.querySelectorAll(".filter").forEach(item => {
      const selected = item.dataset.filter === "all";
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    renderProducts();
  });
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
}
async function loadProducts() {
  try { products = await api("/api/products"); renderProducts(); }
  catch (error) {
    $("resultCount").textContent = "โหลดแพ็กเกจไม่สำเร็จ";
    $("products").innerHTML = `<div class="empty"><b>โหลดแพ็กเกจไม่สำเร็จ</b><span>${escapeHtml(error.message)}</span><button class="text-button" id="retryProducts" type="button">ลองอีกครั้ง</button></div>`;
    $("retryProducts").addEventListener("click", loadProducts);
  }
}
function openOrder(id) {
  const p = products.find(item => item.id === id);
  if (!p) return;
  const isGiftCard = p.type === "gift-card";
  showModal(`<div class="dialog-eyebrow">ORDER DETAILS</div><h2>ตรวจสอบแพ็กเกจ</h2><div class="order-summary"><span>${escapeHtml(p.game)}</span><b>${escapeHtml(p.name)}</b><strong>฿${money(p.price)}</strong></div>
    <p class="form-hint">${isGiftCard ? "เลือกมูลค่าบัตรและระบุช่องทางรับรหัส" : "กรอกข้อมูลผู้เล่นให้ตรงกับในเกม ระบบจะสร้างเลขคำสั่งซื้อสำหรับติดตามสถานะ"}</p>
    <form id="orderForm">
${isGiftCard ? `<p class="form-hint">บัตร Roblox เป็นรหัสดิจิทัล แอดมินจะส่งรหัสให้หลังตรวจสอบยอดชำระ</p><label for="contact">LINE ID หรืออีเมลสำหรับรับรหัส <span class="required-mark">จำเป็น</span></label><input id="contact" required minlength="5" maxlength="100" placeholder="กรอกช่องทางติดต่อ" autocomplete="email">` : `      <label for="playerId">Player ID <span class="required-mark">จำเป็น</span></label><input id="playerId" required minlength="3" maxlength="60" placeholder="กรอก Player ID" autocomplete="off">
      <label for="serverId">Server ID <span class="optional-mark">ถ้ามี</span></label><input id="serverId" maxlength="40" placeholder="กรอก Server ID" autocomplete="off">
      <label for="contact">ช่องทางติดต่อ <span class="optional-mark">ไม่บังคับ</span></label><input id="contact" maxlength="100" placeholder="LINE หรือเบอร์ติดต่อ" autocomplete="off">`}
      <div id="orderError" class="inline-error hidden" role="alert"></div>
      <button class="primary-button" type="submit"><span>สร้างเลขคำสั่งซื้อ</span><span aria-hidden="true">→</span></button>
    </form>
    <div class="notice">ชำระผ่าน PromptPay ได้ · การยืนยันยอดและเติมเกมดำเนินการโดยแอดมิน</div>`);
  $("orderForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.submitter; button.disabled = true; button.innerHTML = "กำลังสร้างรายการ...";
    try {
      const data = await api("/api/orders", { method:"POST", body:JSON.stringify({
        productId:id, playerId:$("playerId")?.value || "", serverId:$("serverId")?.value || "", contact:$("contact")?.value || ""
      })});
      showModal(`<div class="success-mark" aria-hidden="true">✓</div><div class="dialog-eyebrow">ORDER CREATED</div><h2>สร้างรายการแล้ว</h2><p>เก็บเลขนี้ไว้ใช้ติดตามสถานะคำสั่งซื้อ</p>
        <div class="order-code-wrap"><span class="order-code">${escapeHtml(data.order.id)}</span><button class="copy-button" id="copyOrder" type="button">คัดลอกเลข</button></div>
        <div class="order-details"><span>${escapeHtml(data.order.game)} · ${escapeHtml(data.order.productName)}</span><b>฿${money(data.order.price)}</b></div>
        <section class="payment-panel">
          <h3>ชำระผ่าน PromptPay</h3><p>สแกน QR แล้วชำระตามยอดคำสั่งซื้อ</p>
          <img class="payment-qr" src="/payment-qr.jpg" alt="QR PromptPay สำหรับชำระเงิน">
          <div class="payment-amount">ยอดชำระ <b>฿${money(data.order.price)}</b></div>
          <label class="receipt-upload" for="receiptFile">แนบสลิป (JPG, PNG, WebP ไม่เกิน 5 MB)</label>
          <input id="receiptFile" type="file" accept="image/jpeg,image/png,image/webp">
          <div id="receiptMessage" class="receipt-message" role="status">หลังแนบสลิป แอดมินจะตรวจสอบยอดก่อนยืนยัน</div>
        </section>
        <div class="success-actions"><button class="primary-button" id="trackThisOrder" type="button">ติดตามคำสั่งซื้อนี้</button><button class="text-button" id="doneButton" type="button">ปิด</button></div>`);
      $("receiptFile").addEventListener("change", async event => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) { $("receiptMessage").textContent = "ไฟล์ต้องมีขนาดไม่เกิน 5 MB"; event.target.value = ""; return; }
        $("receiptMessage").textContent = "กำลังอัปโหลดสลิป...";
        event.target.disabled = true;
        try {
          const form = new FormData(); form.append("receipt", file);
          const response = await fetch("/api/orders/" + encodeURIComponent(data.order.id) + "/receipt", { method:"POST", body:form });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || "อัปโหลดสลิปไม่สำเร็จ");
          $("receiptMessage").textContent = result.message;
          $("receiptMessage").classList.add("receipt-pending");
        } catch (error) {
          $("receiptMessage").textContent = error.message;
          event.target.disabled = false;
        }
      });
      $("copyOrder").addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(data.order.id);
          $("copyOrder").textContent = "คัดลอกแล้ว ✓";
        } catch { $("copyOrder").textContent = data.order.id; }
      });
      $("trackThisOrder").addEventListener("click", () => openTrack(data.order.id));
      $("doneButton").addEventListener("click", closeModal);
    } catch (error) {
      $("orderError").textContent = error.message;
      $("orderError").classList.remove("hidden");
      button.disabled = false;
      button.innerHTML = "<span>สร้างเลขคำสั่งซื้อ</span><span aria-hidden=\"true\">→</span>";
    }
  });
}
function openTrack(orderId = "") {
  showModal(`<div class="dialog-eyebrow">ORDER TRACKING</div><h2>ติดตามคำสั่งซื้อ</h2><p class="form-hint">กรอกเลขคำสั่งซื้อที่ได้รับหลังสร้างรายการ</p><form id="trackForm"><label for="orderId">หมายเลขคำสั่งซื้อ</label><input id="orderId" required placeholder="ET-YYYYMMDD-XXXXXX" value="${escapeHtml(orderId)}" autocomplete="off"><button class="primary-button"><span>ตรวจสอบสถานะ</span><span aria-hidden="true">→</span></button></form><div id="trackResult" aria-live="polite"></div>`);
  $("trackForm").addEventListener("submit", async event => {
    event.preventDefault();
    $("trackResult").textContent = "กำลังค้นหา...";
    try {
      const o = await api("/api/orders/" + encodeURIComponent($("orderId").value));
      $("trackResult").innerHTML = `<div class="tracking-result"><span class="status-label">สถานะปัจจุบัน</span><b class="status-value">${escapeHtml(o.status)}</b><div class="tracking-detail"><span>${escapeHtml(o.game)} · ${escapeHtml(o.productName)}</span><b>฿${money(o.price)}</b></div><div class="tracking-payment"><span>การชำระเงิน:</span><b>${escapeHtml(o.paymentStatus)}</b><span>${o.receiptUploaded ? "แนบสลิปแล้ว · รอตรวจสอบ" : "ยังไม่มีสลิปแนบ"}</span></div></div>`;
    } catch (error) { $("trackResult").innerHTML = `<div class="inline-error" role="alert">${escapeHtml(error.message)}<br><span>ตรวจสอบเลขอีกครั้ง แล้วลองใหม่ได้เลย</span></div>`; }
  });
}
function openAdmin() {
  showModal(`<h2>เข้าสู่ระบบผู้ดูแล</h2><form id="loginForm"><label for="adminUser">Username</label><input id="adminUser" required autocomplete="username" placeholder="ชื่อผู้ใช้"><label for="adminPass">Password</label><input id="adminPass" type="password" required autocomplete="current-password" placeholder="รหัสผ่าน"><button class="primary-button">เข้าสู่ระบบ</button></form><p>ตั้งค่า ADMIN_USERNAME และ ADMIN_PASSWORD ใน Railway → Variables ก่อนใช้งาน</p>`);
  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const result = await api("/api/admin/login", { method:"POST", body:JSON.stringify({ username:$("adminUser").value, password:$("adminPass").value }) });
      adminToken = result.token; await showAdmin();
    } catch (error) { alert(error.message); }
  });
}
async function showAdmin() {
  try {
    const [summary, orders] = await Promise.all([api("/api/admin/summary"), api("/api/admin/orders")]);
    showModal(`<h2>Admin Dashboard</h2><div class="admin-stats">
      <div class="stat"><b>${summary.totalOrders}</b><span>คำสั่งซื้อทั้งหมด</span></div>
      <div class="stat"><b>${summary.pendingOrders}</b><span>รอตรวจสอบ</span></div>
      <div class="stat"><b>${summary.completedOrders}</b><span>เติมสำเร็จ</span></div>
      <div class="stat"><b>฿${money(summary.totalRevenue)}</b><span>ยอดที่ทำเครื่องหมายว่าชำระแล้ว</span></div>
    </div>
    <table class="admin-table"><thead><tr><th>รายการ</th><th>สินค้า / ผู้เล่น</th><th>ชำระเงิน / สถานะ</th></tr></thead><tbody>
    ${orders.slice(0,50).map(o=>`<tr><td>${escapeHtml(o.id)}<br>฿${money(o.price)}</td><td>${escapeHtml(o.game)}<br>${escapeHtml(o.playerId)}${o.contact ? `<br>${escapeHtml(o.contact)}` : ""}</td><td><select data-status="${escapeHtml(o.id)}">
      ${o.receiptUploaded ? `<button type="button" class="receipt-view" data-receipt="${escapeHtml(o.id)}">ดูสลิป</button>` : `<span class="no-receipt">ยังไม่มีสลิป</span>`}
      <select data-payment="${escapeHtml(o.id)}">${["ยังไม่ชำระ","ชำระแล้ว"].map(s=>`<option ${o.paymentStatus===s?"selected":""}>${s}</option>`).join("")}</select>
      <select data-status="${escapeHtml(o.id)}">${["รอตรวจสอบการชำระเงิน","กำลังดำเนินการ","เติมสำเร็จ","ยกเลิก"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select>
    </td></tr>`).join("")}
    </tbody></table><button class="primary-button" id="refreshAdmin">รีเฟรชข้อมูล</button><button class="primary-button" id="logoutAdmin" style="background:#34384a">ออกจากระบบ</button>`);
    document.querySelectorAll("[data-receipt]").forEach(button => button.addEventListener("click", async () => {
      try {
        const response = await fetch("/api/admin/orders/" + encodeURIComponent(button.dataset.receipt) + "/receipt", { headers:{ Authorization:"Bearer " + adminToken } });
        if (!response.ok) { const result = await response.json().catch(() => ({})); throw new Error(result.error || "เปิดสลิปไม่สำเร็จ"); }
        const url = URL.createObjectURL(await response.blob());
        showModal(`<h2>สลิปการชำระเงิน</h2><img class="admin-receipt-image" src="${url}" alt="สลิปที่ลูกค้าแนบ"><button id="closeReceipt" class="primary-button">กลับรายการ</button>`);
        $("closeReceipt").addEventListener("click", () => { URL.revokeObjectURL(url); showAdmin(); });
      } catch (error) { alert(error.message); }
    }));
    document.querySelectorAll("[data-payment]").forEach(select => select.addEventListener("change", async () => {
      try { await api("/api/admin/orders/"+encodeURIComponent(select.dataset.payment), { method:"PATCH", body:JSON.stringify({paymentStatus:select.value}) }); alert("อัปเดตการชำระเงินแล้ว"); }
      catch (error) { alert(error.message); showAdmin(); }
    }));
    document.querySelectorAll("[data-status]").forEach(select => select.addEventListener("change", async () => {
      try { await api("/api/admin/orders/"+encodeURIComponent(select.dataset.status), { method:"PATCH", body:JSON.stringify({status:select.value}) }); alert("อัปเดตสถานะแล้ว"); }
      catch (error) { alert(error.message); }
    }));
    $("refreshAdmin").addEventListener("click", showAdmin);
    $("logoutAdmin").addEventListener("click", async () => { try { await api("/api/admin/logout",{method:"POST"}); } catch {} adminToken=""; closeModal(); });
  } catch (error) { adminToken=""; showModal(`<h2>ไม่สามารถเปิด Admin</h2><p>${escapeHtml(error.message)}</p>`); }
}

$("search").addEventListener("input", renderProducts);
$("searchClear").addEventListener("click", () => { $("search").value = ""; renderProducts(); $("search").focus(); });
$("filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item => {
    const selected = item === button;
    item.classList.toggle("active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  renderProducts();
});
$("trackOpen").addEventListener("click", openTrack);
$("adminOpen").addEventListener("click", openAdmin);
$("modalClose").addEventListener("click", closeModal);
$("modal").addEventListener("click", event => { if (event.target === $("modal")) closeModal(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !$("modal").classList.contains("hidden")) closeModal();
});
loadProducts();

const helperPopover = $("helperPopover");
const helperLauncher = $("helperLauncher");
let helperDismissed = false;
function toggleHelper(open) {
  if (!helperPopover || !helperLauncher) return;
  helperPopover.classList.toggle("is-open", open);
  helperPopover.setAttribute("aria-hidden", String(!open));
  helperLauncher.setAttribute("aria-expanded", String(open));
}
function dismissHelper() {
  helperDismissed = true;
  toggleHelper(false);
  try { sessionStorage.setItem("extra-helper-dismissed", "1"); } catch {}
}
if (helperLauncher) {
  helperLauncher.addEventListener("click", () => toggleHelper(!helperPopover.classList.contains("is-open")));
  $("helperDismiss").addEventListener("click", dismissHelper);
  $("helperTrack").addEventListener("click", () => { toggleHelper(false); openTrack(); });
  $("helperExplore").addEventListener("click", () => toggleHelper(false));
  $("helperSteps").addEventListener("click", () => toggleHelper(false));
  try { helperDismissed = sessionStorage.getItem("extra-helper-dismissed") === "1"; } catch {}
  if (!helperDismissed) window.setTimeout(() => toggleHelper(true), 2600);
}

const backTopWidget=$("backTop");
if (backTopWidget) {
  const updateBackTop=()=>backTopWidget.classList.toggle("is-visible",window.scrollY>520);
  window.addEventListener("scroll",updateBackTop,{passive:true});
  updateBackTop();
  backTopWidget.addEventListener("click",()=>window.scrollTo({top:0,behavior:"smooth"}));
}
