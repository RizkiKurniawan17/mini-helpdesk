# Project Specification: Mini IT Helpdesk & Ticketing

## 1. Tujuan Utama
Web aplikasi IT Helpdesk full-stack dengan sistem login dan pembedaan role (**User** vs **Admin/Teknisi**) untuk mengirim keluhan IT, melacak status pengerjaan tiket (`Open` -> `In Progress` -> `Resolved`), serta berdiskusi lewat kolom komentar di tiap tiket.

## 2. Tech Stack
- **Framework:** Next.js (App Router) + TypeScript (strict)
- **Styling:** Tailwind CSS + `lucide-react` (gaya Dark Atmospheric Frosted Glass, responsive mobile-first)
- **Backend & Database:** Supabase (Auth + PostgreSQL + Row Level Security) via `@supabase/supabase-js` dan `@supabase/ssr`
- **Deployment:** Vercel

## 3. Fitur Utama (MVP — Wajib Ada)
1. **Autentikasi & Role (RBAC):**
   - Halaman `/login` dan `/register` (Email + Password + Nama Lengkap).
   - Setiap user baru otomatis mendapat role `user` di tabel `profiles` (via database trigger).
   - Role `admin` (Teknisi) bisa di-set manual lewat Supabase Dashboard untuk keamanan MVP.
   - Proteksi route via Next.js `middleware.ts` (belum login otomatis diarahkan ke `/login`).
2. **Dashboard Tiket (`/dashboard`):**
   - **Tampilan User:** Melihat daftar tiket miliknya sendiri, filter berdasarkan status, dan tombol **Buat Tiket Baru**.
   - **Tampilan Admin/Teknisi:** Melihat **semua tiket** dari seluruh user, ringkasan statistik (Total Open, In Progress, Resolved), serta filter berdasarkan status & prioritas.
3. **Buat Tiket Baru:**
   - Form modal/halaman dengan field: Judul, Kategori (`Hardware`, `Software`, `Network`, `Account`), Prioritas (`Low`, `Medium`, `High`), dan Deskripsi masalah.
4. **Detail Tiket & Kolom Komentar (`/tickets/[id]`):**
   - Menampilkan detail lengkap tiket, pembuat tiket, badge kategori, prioritas, dan status.
   - **Khusus Admin/Teknisi:** Dropdown/tombol cepat untuk mengubah status tiket (`open` -> `in_progress` -> `resolved`).
   - **Diskusi/Komentar:** User pemilik tiket dan Admin bisa saling mengirim balasan komentar secara kronologis (menampilkan nama pengirim, badge `Teknisi` jika admin, dan waktu kirim).

## 4. Out of Scope (JANGAN Dibuat Dulu)
- Upload lampiran file/gambar (fokus ke teks & alur tiket dulu)
- Notifikasi email/Telegram otomatis
- Reset password via email / OAuth Google
- Real-time WebSocket subscription (cukup Server Actions / `router.refresh()` setelah submit)

## 5. Struktur Database (Supabase PostgreSQL)
1. `profiles`: `id` (uuid, FK ke `auth.users`), `full_name` (text), `role` (`'user' | 'admin'`, default `'user'`), `created_at`.
2. `tickets`: `id` (uuid), `user_id` (uuid, FK ke `profiles.id`), `title` (text), `description` (text), `category` (text), `priority` (`'low' | 'medium' | 'high'`), `status` (`'open' | 'in_progress' | 'resolved'`), `created_at`, `updated_at`.
3. `ticket_comments`: `id` (uuid), `ticket_id` (uuid, FK ke `tickets.id`), `user_id` (uuid, FK ke `profiles.id`), `message` (text), `created_at`.

**Aturan RLS (Wajib):**
- `user` hanya boleh melihat & membuat tiket miliknya sendiri, serta berkomentar di tiket miliknya sendiri.
- `admin` boleh melihat semua tiket, mengubah status semua tiket, dan berkomentar di semua tiket.

## 6. Referensi Desain & UI
- **Gaya:** Dark Atmospheric Frosted Glass (mesh gradient kabut biru gelap lembut, `backdrop-blur-2xl` / `blur(24px) saturate(160%)`, border tipis berkilau `rgba(184, 208, 222, 0.22)`, sudut `rounded-3xl`, tipografi sans-serif neo-grotesque `"Helvetica Neue", Inter, system-ui, sans-serif` dengan tracking rapat pada heading).
- **Palet Warna Utama:**
  - Base / Background Gelap: `#101820`
  - Surface / Card Secondary: `#354B60`
  - Primary Accent: `#7394AC`
  - Muted Text / Border Glow: `#B8D0DE`
  - Primary Text / Highlight: `#F0F5F7`
- **Status & Prioritas Badge (kontras tinggi di atas surface gelap):** Status `Open` (Amber), `In Progress` (Blue/Sky), `Resolved` (Emerald). Prioritas `High` (Rose).
