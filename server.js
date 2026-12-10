require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = "0.0.0.0";
const DB_FILE = path.join(__dirname, "data.json");
const STORE_NAME = process.env.STORE_NAME || "EXTRA-TOPUP";

if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(express.json({ limit: "30kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

const seed = {
  products: [
    { id: "ff-100", game: "Free Fire", name: "100 Diamonds", price: 35, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "ff-310", game: "Free Fire", name: "310 Diamonds", price: 99, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "ml-86", game: "Mobile Legends", name: "86 Diamonds", price: 49, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "ml-172", game: "Mobile Legends", name: "172 Diamonds", price: 95, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "pubg-60", game: "PUBG Mobile", name: "60 UC", price: 35, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "rov-100", game: "RoV", name: "100 คูปอง", price: 49, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "genshin-60", game: "Genshin Impact", name: "60 Genesis Crystals", price: 59, active: true, note: "ตัวอย่างแพ็กเกจ" },
    { id: "hok-80", game: "Honor of Kings", name: "80 Tokens", price: 35, active: true, note: "ตัวอย่างแพ็กเกจ" }
  ],
  orders: []
};

let db;
try {
  db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  if (!Array.isArray(db.products) || !Array.isArray(db.orders)) throw new Error("Invalid data file");
} catch {
  db = seed;
  saveDb();
}
function saveDb() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), { mode: 0o600 });
}

const sessions = new Map();
const SESSION_TTL = 8 * 60 * 60 * 1000;
const adminUser = process.env.ADMIN_USERNAME || "admin";
const adminPassword = process.env.ADMIN_PASSWORD || "";

function clean(value, max = 100) {
  return String(value ?? "").trim().slice(0, max);
}
function newOrderId() {
  return "ET-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" +
    crypto.randomBytes(5).toString("hex").toUpperCase();
}
function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function requireAdmin(req, res, next) {
  const token = clean(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const session = sessions.get(token);
  if (!session || session.expires < Date.now()) {
    if (token) sessions.delete(token);
    return res.status(401).json({ error: "กรุณาเข้าสู่ระบบแอดมินใหม่" });
  }
  session.expires = Date.now() + SESSION_TTL;
  next();
}

const orderLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: "draft-7", legacyHeaders: false });

app.get("/api/health", (req, res) => res.json({ ok: true, store: STORE_NAME }));
app.get("/api/config", (req, res) => res.json({ storeName: STORE_NAME }));
app.get("/api/products", (req, res) => {
  res.json(db.products.filter(p => p.active).sort((a, b) => a.game.localeCompare(b.game)));
});

app.post("/api/orders", orderLimiter, (req, res) => {
  const productId = clean(req.body.productId, 60);
  const playerId = clean(req.body.playerId, 60);
  const serverId = clean(req.body.serverId, 40);
  const contact = clean(req.body.contact, 100);
  const product = db.products.find(p => p.id === productId && p.active);
  if (!product) return res.status(400).json({ error: "ไม่พบแพ็กเกจที่เลือก" });
  if (playerId.length < 3) return res.status(400).json({ error: "กรุณากรอก Player ID ให้ถูกต้อง" });

  const order = {
    id: newOrderId(),
    productId: product.id,
    game: product.game,
    productName: product.name,
    price: Number(product.price),
    playerId,
    serverId,
    contact,
    status: "รอตรวจสอบการชำระเงิน",
    paymentStatus: "ยังไม่ชำระ",
    createdAt: new Date().toISOString()
  };
  db.orders.unshift(order);
  saveDb();
  res.status(201).json({ order, notice: "สร้างรายการทดสอบแล้ว ยังไม่มีการรับชำระเงินจริงหรือส่งเติมเกมอัตโนมัติ" });
});

app.get("/api/orders/:id", (req, res) => {
  const id = clean(req.params.id, 80).toUpperCase();
  const order = db.orders.find(o => o.id === id);
  if (!order) return res.status(404).json({ error: "ไม่พบหมายเลขคำสั่งซื้อ" });
  res.json({
    id: order.id, game: order.game, productName: order.productName,
    price: order.price, status: order.status, paymentStatus: order.paymentStatus,
    createdAt: order.createdAt
  });
});

app.post("/api/admin/login", loginLimiter, (req, res) => {
  const username = clean(req.body.username, 80);
  const password = String(req.body.password || "");
  if (!adminPassword || adminPassword.startsWith("CHANGE_THIS")) {
    return res.status(503).json({ error: "แอดมินยังไม่ได้ตั้งรหัสผ่านใน Railway Variables" });
  }
  const userOk = safeEqual(username, adminUser);
  const passOk = safeEqual(password, adminPassword);
  if (!userOk || !passOk) {
    return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
  }
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { expires: Date.now() + SESSION_TTL });
  res.json({ token });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  const token = clean(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  sessions.delete(token);
  res.json({ ok: true });
});

app.get("/api/admin/summary", requireAdmin, (req, res) => {
  const orders = db.orders;
  res.json({
    totalOrders: orders.length,
    pendingOrders: orders.filter(o => o.status === "รอตรวจสอบการชำระเงิน").length,
    completedOrders: orders.filter(o => o.status === "เติมสำเร็จ").length,
    totalRevenue: orders.filter(o => o.paymentStatus === "ชำระแล้ว").reduce((sum, o) => sum + Number(o.price), 0)
  });
});

app.get("/api/admin/orders", requireAdmin, (req, res) => res.json(db.orders));

app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
  const order = db.orders.find(o => o.id === clean(req.params.id, 80).toUpperCase());
  if (!order) return res.status(404).json({ error: "ไม่พบคำสั่งซื้อ" });

  const allowedStatus = ["รอตรวจสอบการชำระเงิน", "กำลังดำเนินการ", "เติมสำเร็จ", "ยกเลิก"];
  const allowedPayment = ["ยังไม่ชำระ", "ชำระแล้ว"];
  const finalStatus = ["เติมสำเร็จ", "ยกเลิก"];
  const status = req.body.status === undefined ? order.status : clean(req.body.status, 40);
  const paymentStatus = req.body.paymentStatus === undefined ? order.paymentStatus : clean(req.body.paymentStatus, 40);

  if (!allowedStatus.includes(status)) return res.status(400).json({ error: "สถานะไม่ถูกต้อง" });
  if (!allowedPayment.includes(paymentStatus)) return res.status(400).json({ error: "สถานะการชำระเงินไม่ถูกต้อง" });
  if (finalStatus.includes(order.status) && (status !== order.status || paymentStatus !== order.paymentStatus)) {
    return res.status(409).json({ error: "คำสั่งซื้อนี้ปิดแล้ว แก้ไขไม่ได้" });
  }
  if ((status === "เติมสำเร็จ" || status === "กำลังดำเนินการ") && paymentStatus !== "ชำระแล้ว") {
    return res.status(409).json({ error: "ต้องยืนยันว่าชำระเงินแล้วก่อน จึงจะเปลี่ยนเป็นสถานะนี้ได้" });
  }

  order.status = status;
  order.paymentStatus = paymentStatus;
  order.updatedAt = new Date().toISOString();
  saveDb();
  res.json(order);
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, HOST, () => {
  console.log(`${STORE_NAME} listening on ${HOST}:${PORT}`);
});
