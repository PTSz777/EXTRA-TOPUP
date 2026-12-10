# EXTRA-TOPUP v2 — Premium starter

เว็บร้านเติมเกมต้นแบบ Node.js + Express พร้อมหน้าแสดงแพ็กเกจ, ค้นหา/กรองเกม, สร้างคำสั่งซื้อทดสอบ, ตรวจสอบสถานะ และหน้า Admin

## โครงสร้างไฟล์
- `server.js` — Express API และ server
- `package.json` — dependencies และคำสั่ง start
- `.env.example` — ตัวอย่าง environment variables
- `.gitignore` — ป้องกันอัปโหลดไฟล์ลับ
- `public/index.html` — หน้าเว็บไซต์
- `public/style.css` — ดีไซน์ Premium Dark
- `public/app.js` — การทำงานฝั่งหน้าเว็บ

## Deploy บน Railway
1. อัปโหลดไฟล์ใน ZIP ไปแทนที่ไฟล์เดิมใน GitHub โดยคงโครงสร้างเดิม
2. Commit changes ที่ branch `main`
3. Railway จะ Deploy ใหม่เมื่อเปิด Auto Deploy
4. ใน Railway → Variables ตั้งค่า:
   - `ADMIN_USERNAME` = ชื่อผู้ดูแลที่ต้องการ
   - `ADMIN_PASSWORD` = รหัสผ่านที่ยาวและไม่ซ้ำกับที่อื่น
   - `STORE_NAME` = `EXTRA-TOPUP`
5. ใน Railway → Settings → Networking ตรวจสอบ Public Domain ให้ชี้ไปยังพอร์ตที่แอปใช้

## Port สำคัญ
แอปฟังที่ `0.0.0.0` และใช้ `process.env.PORT` ที่ Railway กำหนดให้อัตโนมัติ หาก Railway Logs แสดง `listening on 0.0.0.0:8080` ให้ตั้ง Target Port ของ Public Networking เป็น `8080` (หรือค่าที่ Logs แสดง) ไม่ต้อง hardcode 3000 ใน production

## Environment Variables
คัดลอก `.env.example` เป็น `.env` สำหรับทดสอบในเครื่อง และตั้ง `ADMIN_PASSWORD` เป็นรหัสผ่านที่คาดเดายาก ห้ามอัปโหลดไฟล์ `.env` หรือรหัสผ่านจริงขึ้น GitHub

## ทดสอบในเครื่อง
ต้องติดตั้ง Node.js 20+
```bash
npm install
cp .env.example .env
# แก้ ADMIN_PASSWORD ใน .env
npm start
```
เปิด `http://localhost:3000`

## ข้อจำกัดสำคัญก่อนเปิดขายจริง
- รายการสินค้าและราคาใน seed เป็นข้อมูลตัวอย่าง ต้องตรวจสอบและแก้ให้ตรงกับผู้ให้บริการ
- ระบบนี้ยังไม่รับชำระเงินจริง ไม่สร้าง QR รับเงิน และยังไม่เชื่อม API เติมเกมอัตโนมัติ
- ห้ามเปลี่ยนสถานะเป็นเติมสำเร็จเพื่อยืนยันการชำระเงินจริงโดยไม่มีหลักฐาน
- ข้อมูลเก็บใน `data.json` บน filesystem เพื่อให้เริ่มต้นง่าย เหมาะกับทดสอบเท่านั้น; Railway filesystem อาจไม่ถาวรเมื่อ redeploy/restart เว้นแต่ตั้ง Volume อย่างถูกต้อง ควรย้ายไป PostgreSQL ก่อนใช้งานจริง
- Admin ต้องกด "ชำระแล้ว" แยกจากสถานะออเดอร์ และจะเปลี่ยนเป็น "กำลังดำเนินการ/เติมสำเร็จ" ไม่ได้ถ้ายังไม่ชำระ; ออเดอร์ที่ปิดแล้ว (เติมสำเร็จ/ยกเลิก) แก้ไม่ได้
- Session ของ Admin เก็บในหน่วยความจำและจะหมดเมื่อ process restart; ควรใช้ persistent session store ก่อน production
- ก่อนรับเงินจริง ต้องเชื่อม Payment Gateway ที่ตรวจสอบ webhook/signature ฝั่ง server ได้ และ API ผู้ให้บริการเติมเกมอย่างเป็นทางการ พร้อม idempotency, reconciliation, audit log และระบบคืนเงิน
- เปลี่ยนรหัสผ่าน Admin เริ่มต้นทันที และเก็บ secrets ใน Railway Variables เท่านั้น
