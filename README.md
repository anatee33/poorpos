# Poor POS

เข้ากันได้กับ Node.js 16 ขึ้นไป

1. `npm install`
2. คัดลอก `.env.example` เป็น `.env` แล้วใส่ URL/anon key ของ Supabase
3. รัน `schema.sql` ใน Supabase → SQL Editor
4. Supabase → Authentication: ปิด Anonymous sign-ins, ตั้ง Site URL; (ตั้ง SMTP แล้วแก้เทมเพลตให้มี `{{ .Token }}` เพื่อส่งรหัส 6 หลัก)
5. `npm run dev` / `npm run build` (deploy โฟลเดอร์ `dist` ที่ Cloudflare Pages)
