# Agent Coding Rules — Mini IT Helpdesk & Ticketing

## 1. Workflow Wajib
- **Baca dulu, baru kerja:** Selalu baca `SPEC.md` dan `TODO.md` sebelum menulis kode.
- **Plan sebelum eksekusi:** Sebutkan file yang akan dibuat/diubah dan tunggu konfirmasi sebelum edit kode.
- **1 Task per sesi:** Kerjakan hanya task yang diminta. Jangan tambah fitur di luar `SPEC.md`.

## 2. Aturan Next.js, Supabase & Keamanan
- Gunakan **Next.js App Router** (`src/app/`) dan **TypeScript strict** (dilarang memakai `any`).
- Gunakan `@supabase/ssr` dengan pemisahan yang jelas:
  - `src/lib/supabase/client.ts` untuk Client Components.
  - `src/lib/supabase/server.ts` untuk Server Components & Server Actions.
  - `src/middleware.ts` untuk refresh session & proteksi route.
- **Keamanan:** Dilarang keras menaruh `SUPABASE_SERVICE_ROLE_KEY` di kode client. Hanya gunakan `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Sediakan file `supabase/schema.sql` berisi perintah SQL pembuatan tabel, trigger auto-create profile, dan kebijakan RLS agar mudah di-copy-paste ke Supabase SQL Editor.
- Validasi semua input user (tidak boleh kosong/hanya spasi) dan jangan pernah gunakan `dangerouslySetInnerHTML`.

## 3. Manajemen Dependency & File
- Hanya izinkan `lucide-react`, `@supabase/supabase-js`, dan `@supabase/ssr` sebagai dependency tambahan.
- Pecah UI ke `src/components/` agar setiap file tetap ringkas (<200 baris).
- Semua tombol ikon wajib punya `aria-label` dan modal bisa ditutup dengan `Esc`.

## 4. Verifikasi Sebelum Selesai
- Jalankan `npx tsc --noEmit` dan `npm run build` setelah setiap task selesai.
- Pastikan build tidak gagal hanya karena `.env.local` belum terisi (atau ingatkan user jika env belum diset).
