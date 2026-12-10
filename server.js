require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "private-uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true, mode: 0o700 });

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = "0.0.0.0";
const DB_FILE = path.join(__dirname, "data.json");
const STORE_NAME = process.env.STORE_NAME || "EXTRA-TOPUP";

app.set("trust proxy", process.env.TRUST_PROXY === "false" ? 0 : 1);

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
    { id: "ff-100", game: "Free Fire", name: "100 Diamonds", price: 35, active: true },
    { id: "ff-310", game: "Free Fire", name: "310 Diamonds", price: 99, active: true },
    { id: "ff-520", game: "Free Fire", name: "520 Diamonds", price: 159, active: true },
    { id: "ff-1060", game: "Free Fire", name: "1,060 Diamonds", price: 299, active: true },
    { id: "ff-2180", game: "Free Fire", name: "2,180 Diamonds", price: 599, active: true },
    { id: "ff-5600", game: "Free Fire", name: "5,600 Diamonds", price: 1499, active: true },
    { id: "ml-86", game: "Mobile Legends", name: "86 Diamonds", price: 49, active: true },
    { id: "ml-172", game: "Mobile Legends", name: "172 Diamonds", price: 95, active: true },
    { id: "ml-257", game: "Mobile Legends", name: "257 Diamonds", price: 139, active: true },
    { id: "ml-344", game: "Mobile Legends", name: "344 Diamonds", price: 189, active: true },
    { id: "ml-706", game: "Mobile Legends", name: "706 Diamonds", price: 379, active: true },
    { id: "ml-1412", game: "Mobile Legends", name: "1,412 Diamonds", price: 749, active: true },
    { id: "pubg-60", game: "PUBG Mobile", name: "60 UC", price: 35, active: true },
    { id: "pubg-325", game: "PUBG Mobile", name: "325 UC", price: 159, active: true },
    { id: "pubg-660", game: "PUBG Mobile", name: "660 UC", price: 319, active: true },
    { id: "pubg-1800", game: "PUBG Mobile", name: "1,800 UC", price: 799, active: true },
    { id: "pubg-3850", game: "PUBG Mobile", name: "3,850 UC", price: 1590, active: true },
    { id: "pubg-8100", game: "PUBG Mobile", name: "8,100 UC", price: 3190, active: true },
    { id: "rov-60", game: "RoV", name: "60 คูปอง", price: 49, active: true },
    { id: "rov-170", game: "RoV", name: "170 คูปอง", price: 138, active: true },
    { id: "rov-370", game: "RoV", name: "370 คูปอง", price: 295, active: true },
    { id: "rov-620", game: "RoV", name: "620 คูปอง", price: 485, active: true },
    { id: "rov-990", game: "RoV", name: "990 คูปอง", price: 780, active: true },
    { id: "rov-2500", game: "RoV", name: "2,500 คูปอง", price: 1980, active: true },
    { id: "genshin-60", game: "Genshin Impact", name: "60 Genesis Crystals", price: 35, active: true },
    { id: "genshin-300", game: "Genshin Impact", name: "300 + 30 Genesis Crystals", price: 179, active: true },
    { id: "genshin-980", game: "Genshin Impact", name: "980 + 110 Genesis Crystals", price: 549, active: true },
    { id: "genshin-1980", game: "Genshin Impact", name: "1,980 + 260 Genesis Crystals", price: 1100, active: true },
    { id: "genshin-3280", game: "Genshin Impact", name: "3,280 + 600 Genesis Crystals", price: 1800, active: true },
    { id: "genshin-6480", game: "Genshin Impact", name: "6,480 + 1,600 Genesis Crystals", price: 3700, active: true },
    { id: "hok-16", game: "Honor of Kings", name: "16 Tokens", price: 6, active: true },
    { id: "hok-80", game: "Honor of Kings", name: "80 Tokens", price: 30, active: true },
    { id: "hok-240", game: "Honor of Kings", name: "240 Tokens", price: 91, active: true },
    { id: "hok-400", game: "Honor of Kings", name: "400 Tokens", price: 152, active: true },
    { id: "hok-560", game: "Honor of Kings", name: "560 Tokens", price: 214, active: true },
    { id: "hok-800", game: "Honor of Kings", name: "800 + 30 Tokens", price: 306, active: true },
    { id: "hok-1200", game: "Honor of Kings", name: "1,200 + 45 Tokens", price: 459, active: true },
    { id: "hok-2400", game: "Honor of Kings", name: "2,400 + 108 Tokens", price: 919, active: true },
    { id: "hok-4000", game: "Honor of Kings", name: "4,000 + 180 Tokens", price: 1531, active: true },
    { id: "hok-8000", game: "Honor of Kings", name: "8,000 + 360 Tokens", price: 3064, active: true },
    { id: "valo-475", game: "VALORANT", name: "475 VP", price: 123, active: true },
    { id: "valo-1000", game: "VALORANT", name: "1,000 VP", price: 245, active: true },
    { id: "valo-2050", game: "VALORANT", name: "2,050 VP", price: 490, active: true },
    { id: "valo-3650", game: "VALORANT", name: "3,650 VP", price: 865, active: true },
    { id: "valo-5350", game: "VALORANT", name: "5,350 VP", price: 1230, active: true },
    { id: "valo-11000", game: "VALORANT", name: "11,000 VP", price: 2640, active: true },
    { id: "hsr-60", game: "Honkai: Star Rail", name: "60 Oneiric Shards", price: 35, active: true },
    { id: "hsr-300", game: "Honkai: Star Rail", name: "300 + 30 Oneiric Shards", price: 179, active: true },
    { id: "hsr-980", game: "Honkai: Star Rail", name: "980 + 110 Oneiric Shards", price: 549, active: true },
    { id: "hsr-1980", game: "Honkai: Star Rail", name: "1,980 + 260 Oneiric Shards", price: 1100, active: true },
    { id: "hsr-3280", game: "Honkai: Star Rail", name: "3,280 + 600 Oneiric Shards", price: 1800, active: true },
    { id: "hsr-6480", game: "Honkai: Star Rail", name: "6,480 + 1,600 Oneiric Shards", price: 3700, active: true },
    { id: "zzz-60", game: "Zenless Zone Zero", name: "60 Monochromes", price: 35, active: true },
    { id: "zzz-300", game: "Zenless Zone Zero", name: "300 + 30 Monochromes", price: 179, active: true },
    { id: "zzz-980", game: "Zenless Zone Zero", name: "980 + 110 Monochromes", price: 549, active: true },
    { id: "zzz-1980", game: "Zenless Zone Zero", name: "1,980 + 260 Monochromes", price: 1100, active: true },
    { id: "zzz-3280", game: "Zenless Zone Zero", name: "3,280 + 600 Monochromes", price: 1800, active: true },
    { id: "zzz-6480", game: "Zenless Zone Zero", name: "6,480 + 1,600 Monochromes", price: 3700, active: true },
    { id: "ww-60", game: "Wuthering Waves", name: "60 Lunites", price: 34, active: true },
    { id: "ww-300", game: "Wuthering Waves", name: "300 + 30 Lunites", price: 161, active: true },
    { id: "ww-980", game: "Wuthering Waves", name: "980 + 110 Lunites", price: 477, active: true },
    { id: "ww-1980", game: "Wuthering Waves", name: "1,980 + 260 Lunites", price: 952, active: true },
    { id: "ww-3280", game: "Wuthering Waves", name: "3,280 + 600 Lunites", price: 1426, active: true },
    { id: "ww-6480", game: "Wuthering Waves", name: "6,480 + 1,600 Lunites", price: 2667, active: true },
    { id: "roblox-100", game: "Roblox", name: "Digital Gift Card ฿100", price: 100, active: true, type: "gift-card" },
    { id: "roblox-300", game: "Roblox", name: "Digital Gift Card ฿300", price: 300, active: true, type: "gift-card" },
    { id: "roblox-500", game: "Roblox", name: "Digital Gift Card ฿500", price: 500, active: true, type: "gift-card" },
    { id: "roblox-1000", game: "Roblox", name: "Digital Gift Card ฿1,000", price: 1000, active: true, type: "gift-card" },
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
for (const product of seed.products) {
  const existing = db.products.find(item => item.id === product.id);
  if (existing) Object.assign(existing, product);
  else db.products.push(product);
}
saveDb();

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
const receiptLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 6, standardHeaders: "draft-7", legacyHeaders: false });
const receiptUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 }, fileFilter: (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  cb(allowed.includes(file.mimetype) ? null : new Error("รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP"), allowed.includes(file.mimetype));
} });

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
  const isGiftCard = product.type === "gift-card";
  if (isGiftCard ? contact.length < 5 : playerId.length < 3) {
    return res.status(400).json({ error: isGiftCard ? "กรุณากรอก LINE ID หรืออีเมลสำหรับรับรหัส" : "กรุณากรอก Player ID ให้ถูกต้อง" });
  }

  const order = {
    id: newOrderId(),
    productId: product.id,
    game: product.game,
    productName: product.name,
    price: Number(product.price),
    playerId: isGiftCard ? "บัตรของขวัญ" : playerId,
    serverId: isGiftCard ? "" : serverId,
    contact,
    status: "รอตรวจสอบการชำระเงิน",
    paymentStatus: "ยังไม่ชำระ",
    createdAt: new Date().toISOString()
  };
  db.orders.unshift(order);
  saveDb();
  res.status(201).json({ order, notice: "สร้างรายการทดสอบแล้ว ยังไม่มีการรับชำระเงินจริงหรือส่งเติมเกมอัตโนมัติ" });
});

app.post("/api/orders/:id/receipt", receiptLimiter, (req, res) => {
  receiptUpload.single("receipt")(req, res, error => {
    if (error) return res.status(400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "ไฟล์ต้องมีขนาดไม่เกิน 5 MB" : error.message || "อัปโหลดสลิปไม่สำเร็จ" });
    if (!req.file) return res.status(400).json({ error: "กรุณาเลือกไฟล์สลิป" });
    const order = db.orders.find(o => o.id === clean(req.params.id, 80).toUpperCase());
    if (!order) return res.status(404).json({ error: "ไม่พบคำสั่งซื้อ" });
    if (order.paymentStatus === "ชำระแล้ว") return res.status(409).json({ error: "คำสั่งซื้อนี้ยืนยันการชำระเงินแล้ว" });
    const bytes = req.file.buffer;
    const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const webp = bytes.length >= 12 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP";
    if (!jpeg && !png && !webp) return res.status(400).json({ error: "ไฟล์นี้ไม่ใช่ภาพ JPG, PNG หรือ WebP ที่รองรับ" });
    const filename = crypto.randomBytes(24).toString("hex") + (jpeg ? ".jpg" : png ? ".png" : ".webp");
    try {
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), bytes, { flag: "wx", mode: 0o600 });
      if (order.receiptFile) { try { fs.unlinkSync(path.join(UPLOAD_DIR, path.basename(order.receiptFile))); } catch {} }
      order.receiptFile = filename;
      order.receiptUploadedAt = new Date().toISOString();
      saveDb();
      res.status(201).json({ ok: true, receiptUploaded: true, paymentStatus: order.paymentStatus, message: "รับสลิปแล้ว รอแอดมินตรวจสอบยอดเงินจริง" });
    } catch { res.status(500).json({ error: "บันทึกสลิปไม่สำเร็จ กรุณาลองใหม่" }); }
  });
});
app.get("/api/orders/:id", (req, res) => {
  const id = clean(req.params.id, 80).toUpperCase();
  const order = db.orders.find(o => o.id === id);
  if (!order) return res.status(404).json({ error: "ไม่พบหมายเลขคำสั่งซื้อ" });
  res.json({
    id: order.id, game: order.game, productName: order.productName,
    price: order.price, status: order.status, paymentStatus: order.paymentStatus,
    receiptUploaded: Boolean(order.receiptFile), createdAt: order.createdAt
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

app.get("/api/admin/orders", requireAdmin, (req, res) => res.json(db.orders.map(({ receiptFile, ...order }) => ({ ...order, receiptUploaded: Boolean(receiptFile) }))));

app.get("/api/admin/orders/:id/receipt", requireAdmin, (req, res) => {
  const order = db.orders.find(o => o.id === clean(req.params.id, 80).toUpperCase());
  if (!order?.receiptFile) return res.status(404).json({ error: "ยังไม่มีสลิปแนบในคำสั่งซื้อนี้" });
  const filename = path.basename(order.receiptFile);
  const filePath = path.join(UPLOAD_DIR, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "ไม่พบไฟล์สลิป กรุณาตรวจสอบ Railway Volume" });
  const type = filename.endsWith(".png") ? "image/png" : filename.endsWith(".webp") ? "image/webp" : "image/jpeg";
  res.set({ "Content-Type": type, "Content-Disposition": "inline", "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff" });
  fs.createReadStream(filePath).pipe(res);
});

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
