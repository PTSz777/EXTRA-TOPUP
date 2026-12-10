const $ = id => document.getElementById(id);
let products = [];
let activeFilter = "all";
let adminToken = "";

async function api(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "เกิดข้อผิดพลาด กรุณาลองใหม่");
  return data;
}
function money(value) { return new Intl.NumberFormat("th-TH").format(value); }
function showModal(html) { $("modalContent").innerHTML = html; $("modal").classList.remove("hidden"); }
function closeModal() { $("modal").classList.add("hidden"); }
function iconFor(game) {
  return ({ "Free Fire":"🔥", "Mobile Legends":"⚔", "PUBG Mobile":"🎯", "RoV":"🛡", "Genshin Impact":"✦", "Honor of Kings":"👑" })[game] || "✦";
}
function renderProducts() {
  const query = $("search").value.trim().toLowerCase();
  const filtered = products.filter(p => (activeFilter === "all" || p.game === activeFilter) &&
    `${p.game} ${p.name}`.toLowerCase().includes(query));
  $("products").innerHTML = filtered.length ? filtered.map(p => `
    <article class="product-card">
      <div class="game-icon">${iconFor(p.game)}</div>
      <div class="game-name">${escapeHtml(p.game)}</div>
      <h3>${escapeHtml(p.name)}</h3>
      <div class="product-bottom"><div class="price">฿${money(p.price)} <small>/ แพ็กเกจ</small></div>
      <button class="buy-button" data-buy="${escapeHtml(p.id)}">เลือก</button></div>
    </article>`).join("") : `<div class="empty">ไม่พบแพ็กเกจที่ค้นหา</div>`;
  document.querySelectorAll("[data-buy]").forEach(button => button.addEventListener("click", () => openOrder(button.dataset.buy)));
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
}
async function loadProducts() {
  try { products = await api("/api/products"); renderProducts(); }
  catch (error) { $("products").innerHTML = `<div class="empty">${escapeHtml(error.message)}</div>`; }
}
function openOrder(id) {
  const p = products.find(item => item.id === id);
  if (!p) return;
  showModal(`<h2>สร้างรายการสั่งซื้อ</h2><p>${escapeHtml(p.game)} · ${escapeHtml(p.name)} · <b>฿${money(p.price)}</b></p>
    <form id="orderForm">
      <label for="playerId">Player ID *</label><input id="playerId" required minlength="3" maxlength="60" placeholder="กรอก Player ID">
      <label for="serverId">Server ID (ถ้ามี)</label><input id="serverId" maxlength="40" placeholder="กรอก Server ID">
      <label for="contact">ช่องทางติดต่อ (ไม่บังคับ)</label><input id="contact" maxlength="100" placeholder="LINE หรือเบอร์ติดต่อ">
      <button class="primary-button" type="submit">ยืนยันสร้างรายการ</button>
    </form>
    <div class="notice">รายการนี้เป็นรายการทดสอบ ยังไม่มีการรับชำระเงินจริงหรือเติมเกมอัตโนมัติ กรุณาอย่าโอนเงิน</div>`);
  $("orderForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.submitter; button.disabled = true; button.textContent = "กำลังสร้าง...";
    try {
      const data = await api("/api/orders", { method:"POST", body:JSON.stringify({
        productId:id, playerId:$("playerId").value, serverId:$("serverId").value, contact:$("contact").value
      })});
      showModal(`<h2>สร้างรายการสำเร็จ</h2><p>หมายเลขคำสั่งซื้อของคุณ</p><div class="order-code">${escapeHtml(data.order.id)}</div>
        <p>เกม: ${escapeHtml(data.order.game)}<br>แพ็กเกจ: ${escapeHtml(data.order.productName)}<br>ยอดตัวอย่าง: ฿${money(data.order.price)}</p>
        <div class="notice">สถานะ: ${escapeHtml(data.order.status)} · ยังไม่ใช่การชำระเงิน กรุณาเก็บหมายเลขนี้ไว้ตรวจสอบ</div>
        <button class="primary-button" id="doneButton">ปิดหน้าต่าง</button>`);
      $("doneButton").addEventListener("click", closeModal);
    } catch (error) { alert(error.message); button.disabled = false; button.textContent = "ยืนยันสร้างรายการ"; }
  });
}
function openTrack() {
  showModal(`<h2>ตรวจสอบคำสั่งซื้อ</h2><form id="trackForm"><label for="orderId">หมายเลขคำสั่งซื้อ</label><input id="orderId" required placeholder="ET-YYYYMMDD-XXXXXXXXXX"><button class="primary-button">ตรวจสอบสถานะ</button></form><div id="trackResult"></div>`);
  $("trackForm").addEventListener("submit", async event => {
    event.preventDefault();
    $("trackResult").textContent = "กำลังค้นหา...";
    try {
      const o = await api("/api/orders/" + encodeURIComponent($("orderId").value));
      $("trackResult").innerHTML = `<div class="notice">สถานะ: ${escapeHtml(o.status)}<br>เกม: ${escapeHtml(o.game)}<br>แพ็กเกจ: ${escapeHtml(o.productName)}<br>ยอด: ฿${money(o.price)}</div>`;
    } catch (error) { $("trackResult").textContent = error.message; }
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
    <table class="admin-table"><thead><tr><th>รายการ</th><th>สินค้า / ผู้เล่น</th><th>การชำระเงิน</th><th>สถานะ</th></tr></thead><tbody>
    ${orders.slice(0,50).map(o=>`<tr><td>${escapeHtml(o.id)}<br>฿${money(o.price)}</td><td>${escapeHtml(o.game)}<br>${escapeHtml(o.playerId)}</td><td><select data-payment="${escapeHtml(o.id)}">
      ${["ยังไม่ชำระ","ชำระแล้ว"].map(s=>`<option ${o.paymentStatus===s?"selected":""}>${s}</option>`).join("")}
    </select></td><td><select data-status="${escapeHtml(o.id)}">
      ${["รอตรวจสอบการชำระเงิน","กำลังดำเนินการ","เติมสำเร็จ","ยกเลิก"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}
    </select></td></tr>`).join("")}
    </tbody></table><button class="primary-button" id="refreshAdmin">รีเฟรชข้อมูล</button><button class="primary-button" id="logoutAdmin" style="background:#34384a">ออกจากระบบ</button>`);
    document.querySelectorAll("[data-status]").forEach(select => select.addEventListener("change", async () => {
      try { await api("/api/admin/orders/"+encodeURIComponent(select.dataset.status), { method:"PATCH", body:JSON.stringify({status:select.value}) }); alert("อัปเดตสถานะแล้ว"); await showAdmin(); }
      catch (error) { alert(error.message); await showAdmin(); }
    }));
    document.querySelectorAll("[data-payment]").forEach(select => select.addEventListener("change", async () => {
      try { await api("/api/admin/orders/"+encodeURIComponent(select.dataset.payment), { method:"PATCH", body:JSON.stringify({paymentStatus:select.value}) }); alert("อัปเดตการชำระเงินแล้ว"); await showAdmin(); }
      catch (error) { alert(error.message); await showAdmin(); }
    }));
    $("refreshAdmin").addEventListener("click", showAdmin);
    $("logoutAdmin").addEventListener("click", async () => { try { await api("/api/admin/logout",{method:"POST"}); } catch {} adminToken=""; closeModal(); });
  } catch (error) { adminToken=""; showModal(`<h2>ไม่สามารถเปิด Admin</h2><p>${escapeHtml(error.message)}</p>`); }
}

$("search").addEventListener("input", renderProducts);
$("filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(item => item.classList.toggle("active", item === button));
  renderProducts();
});
$("trackOpen").addEventListener("click", openTrack);
$("adminOpen").addEventListener("click", openAdmin);
$("modalClose").addEventListener("click", closeModal);
$("modal").addEventListener("click", event => { if (event.target === $("modal")) closeModal(); });
loadProducts();
