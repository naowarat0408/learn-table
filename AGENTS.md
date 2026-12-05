# Project Rules — `learn-table`

## 1. Auto-Push to GitHub After Code Changes
- **ทุกครั้งที่มีการแก้ไข Code** ในโปรเจกต์นี้:
  1. ตรวจสอบให้แน่ใจว่า Build ผ่าน (`npm.cmd run build`)
  2. ส่งโค้ดล่าสุดขึ้น GitHub Repository (`https://github.com/naowarat0408/learn-table`) ทันที โดยรัน:
     ```powershell
     node scripts/push-github.mjs "<commit message>"
     ```
     *(ต้องรันด้วยสิทธิ์เครือข่ายนอก Sandbox และใช้ Token จาก `Github.md`)*
- **กฎความปลอดภัย (ห้ามละเมิด)**:
  - ห้ามอัปโหลดไฟล์ `.env`, `Github.md`, `Filebase.md`, `node_modules/`, และ `dist/` ขึ้น GitHub เด็ดขาด
