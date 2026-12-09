require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const QRCode = require("qrcode");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA = path.join(__dirname, "data.json");
app.use(express.json({limit:"1mb"}));
app.use(express.static(path.join(__dirname, "public")));

const seed = {
  products: [
    {id:"ff-100",game:"Free Fire",name:"100 Diamonds",price:35,tag:"ยอดนิยม",active:true},
    {id:"ff-310",game:"Free Fire",name:"310 Diamonds",price:99,tag:"คุ้มค่า",active:true},
    {id:"ml-86",game:"Mobile Legends",name:"86 Diamonds",price:49,tag:"",active:true},
    {id:"ml-172",game:"Mobile Legends",name:"172 Diamonds",price:95,tag:"",active:true},
    {id:"pubg-60",game:"PUBG Mobile",name:"60 UC",price:35,tag:"",active:true},
    {id:"pubg-325",game:"PUBG Mobile",name:"325 UC",price:169,tag:"",active:true},
    {id:"rov-คูปอง",game:"RoV",name:"คูปอง ๊",price:49,tag:"",active:true},
    {id:"genshin-60",game:"Genshin Impact",name:"60 Genesis Crystals",price:59,tag:"",active:true}
  ],
  orders: []
};
function load(){try{return JSON.parse(fs.readFileSync(DATA,"utf8"))}catch{return structuredClone(seed)}}
function save(d){fs.writeFileSync(DATA,JSON.stringify(d,null,2))}
let db=load();
const sessions = new Map();
const money = n => Number(n).toFixed(2);
function auth(req,res,next){
  const token=(req.headers.authorization||"").replace(/^Bearer /,"");
  if(!token || !sessions.has(token)) return res.status(401).json({error:"กรุณาเข้าสู่ระบบแอดมิน"});
  next();
}
app.get("/api/config",(req,res)=>res.json({store:process.env.STORE_NAME||"EXTRA-TOPUP",promptpayConfigured:!!process.env.PROMPTPAY_ID}));
app.get("/api/products",(req,res)=>res.json(db.products.filter(p=>p.active)));
app.post("/api/orders",async(req,res)=>{
  const {productId,playerId,serverId,contact}=req.body||{};
  const p=db.products.find(x=>x.id===productId&&x.active);
  if(!p) return res.status(400).json({error:"ไม่พบแพ็กเกจที่เลือก"});
  if(!playerId || String(playerId).trim().length<3) return res.status(400).json({error:"กรุณากรอก Player ID ให้ถูกต้อง"});
  const order={id:"ET"+Date.now().toString().slice(-8)+crypto.randomBytes(2).toString("hex").toUpperCase(),productId:p.id,game:p.game,productName:p.name,price:p.price,playerId:String(playerId).trim(),serverId:String(serverId||"").trim(),contact:String(contact||"").trim(),status:"รอชำระเงิน",createdAt:new Date().toISOString()};
  db.orders.unshift(order);save(db);
  res.json({order});
});
app.get("/api/orders/:id",(req,res)=>{
  const o=db.orders.find(x=>x.id===req.params.id);
  if(!o)return res.status(404).json({error:"ไม่พบคำสั่งซื้อ"});
  res.json({id:o.id,status:o.status,game:o.game,productName:o.productName,price:o.price,createdAt:o.createdAt});
});
app.get("/api/payment/qr/:id",async(req,res)=>{
  const o=db.orders.find(x=>x.id===req.params.id);
  if(!o)return res.status(404).send("Order not found");
  // A real PromptPay payload requires a valid PromptPay ID and EMVCo payload generation.
  // Do not create a fake payment QR. Return instructions until a payment provider is configured.
  res.status(501).json({error:"ยังไม่ได้ตั้งค่าระบบรับชำระเงินจริง",message:"ติดต่อร้านเพื่อรับช่องทางชำระเงิน หรือเชื่อม Payment Gateway ก่อนเปิดใช้งาน"});
});
app.post("/api/admin/login",(req,res)=>{
  const {username,password}=req.body||{};
  if(username!==(process.env.ADMIN_USER||"admin") || password!==(process.env.ADMIN_PASSWORD||"change-this-password"))
    return res.status(401).json({error:"ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"});
  const token=crypto.randomBytes(32).toString("hex");sessions.set(token,true);res.json({token});
});
app.get("/api/admin/orders",auth,(req,res)=>res.json(db.orders));
app.patch("/api/admin/orders/:id",auth,(req,res)=>{
  const o=db.orders.find(x=>x.id===req.params.id);if(!o)return res.status(404).json({error:"ไม่พบออเดอร์"});
  const allowed=["รอตรวจสอบ","ชำระเงินแล้ว","กำลังเติมเกม","สำเร็จ","ยกเลิก","คืนเงิน"];
  if(!allowed.includes(req.body.status))return res.status(400).json({error:"สถานะไม่ถูกต้อง"});
  o.status=req.body.status;save(db);
  // Hook point: after verified payment, call the supplier API from the server.
  res.json({order:o});
});
app.get("/api/admin/products",auth,(req,res)=>res.json(db.products));
app.post("/api/admin/products",auth,(req,res)=>{
  const {game,name,price,tag=""}=req.body||{};
  if(!game||!name||!Number.isFinite(Number(price))||Number(price)<=0)return res.status(400).json({error:"ข้อมูลสินค้าไม่ถูกต้อง"});
  const p={id:"p-"+crypto.randomBytes(5).toString("hex"),game,name,price:Number(price),tag,active:true};db.products.push(p);save(db);res.json(p);
});
app.patch("/api/admin/products/:id",auth,(req,res)=>{
  const p=db.products.find(x=>x.id===req.params.id);if(!p)return res.status(404).json({error:"ไม่พบสินค้า"});
  Object.assign(p,req.body);save(db);res.json(p);
});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`EXTRA-TOPUP running at http://localhost:${PORT}`));
