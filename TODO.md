/# TODO — Mini IT Helpdesk & Ticketing (MVP)

Urutan pengerjaan bertahap untuk menyelesaikan MVP sesuai [SPEC.md](./SPEC.md) dan [RULES.md](./RULES.md). Setiap task diselesaikan satu per satu dan diakhiri dengan verifikasi `npx tsc --noEmit` serta `npm run build`.

## Daftar Task

- [x] **Task 1: Setup Supabase Client, Tipe Data & `supabase/schema.sql`**
  - Buat `supabase/schema.sql` berisi definisi tabel (`profiles`, `tickets`, `ticket_comments`), trigger auto-create `profiles` (default role `user`), dan kebijakan RLS untuk `user` & `admin`.
  - Buat tipe TypeScript strict (`src/types/database.ts`) untuk entitas database dan enum (`category`, `priority`, `status`, `role`).
  - Setup client `@supabase/ssr`: `src/lib/supabase/client.ts` (Client Components) dan `src/lib/supabase/server.ts` (Server Components & Server Actions) yang aman meskipun `.env.local` belum terisi.

- [x] **Task 2: Proteksi Route, Refresh Session & Tema Dasar iOS Liquid Glass**
  - Pasang dependency `lucide-react`.
  - Implementasi refresh session & proteksi route (redirect user belum login ke `/login`, arahkan `/` ke `/dashboard` atau `/login`) sesuai konvensi Next.js 16 (`src/proxy.ts` / `src/middleware.ts`).
  - Siapkan base styling iOS Liquid Glass di `src/app/globals.css` dan `src/app/layout.tsx` (mesh gradient lembut, warna aksen Deep Royal Blue `#0b2275`, utility glassmorphism).

- [ ] **Task 3: Halaman Autentikasi (`/login`, `/register`) & Auth Actions**
  - Buat Server Actions untuk `login`, `register` (Email, Password, Nama Lengkap dengan validasi input), dan `logout`.
  - Bangun halaman `/login` dan `/register` responsif mobile-first dengan gaya iOS Liquid Glass dan feedback error/loading.

- [ ] **Task 4: Dashboard Tiket (`/dashboard`), RBAC View & Filter**
  - Buat komponen header/navbar (nama user, badge role `User` / `Teknisi`, tombol logout) dan komponen reusable untuk badge status (`Open`, `In Progress`, `Resolved`), prioritas (`Low`, `Medium`, `High`), dan kategori.
  - Bangun halaman `/dashboard`:
    - **User:** daftar tiket milik sendiri + filter status.
    - **Admin/Teknisi:** semua tiket + ringkasan statistik (Total Open, In Progress, Resolved) + filter status & prioritas.

- [ ] **Task 5: Fitur Buat Tiket Baru (Modal & Server Action)**
  - Buat Server Action `createTicket` dengan validasi ketat (judul, kategori `Hardware | Software | Network | Account`, prioritas `low | medium | high`, deskripsi tidak kosong/spasi saja) dan revalidasi `/dashboard`.
  - Bangun komponen modal **Buat Tiket Baru** di `src/components/` yang bisa ditutup dengan tombol `Esc`, memiliki `aria-label` pada tombol ikon, dan terhubung dari tombol di `/dashboard`.

- [ ] **Task 6: Detail Tiket & Ubah Status Khusus Admin (`/tickets/[id]`)**
  - Bangun halaman `/tickets/[id]` yang menampilkan detail lengkap tiket, informasi pembuat, tanggal, serta badge kategori, prioritas, dan status (menangani tiket tidak ditemukan / tidak berhak akses).
  - Buat Server Action `updateTicketStatus` (verifikasi role `admin` di server) dan kontrol dropdown/tombol cepat khusus Admin/Teknisi untuk mengubah status (`open` -> `in_progress` -> `resolved`).

- [ ] **Task 7: Kolom Komentar Tiket & Verifikasi Akhir MVP**
  - Buat Server Action `createComment` dengan validasi teks komentar (tanpa `dangerouslySetInnerHTML`) dan revalidasi halaman detail tiket.
  - Bangun komponen diskusi kronologis di `/tickets/[id]` (nama pengirim, badge `Teknisi` jika admin, waktu kirim) beserta form balas komentar.
  - Review akhir sesuai `RULES.md` (komponen `<200` baris, `aria-label`, `Esc` modal, responsivitas mobile-first, bebas `any`) dan verifikasi penuh `npx tsc --noEmit`, `npm run lint`, dan `npm run build`.
