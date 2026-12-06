# SIAKAD – Sistem Informasi Akademik

Sistem Informasi Akademik (SIAKAD) merupakan aplikasi berbasis web yang dikembangkan untuk membantu pengelolaan informasi akademik, meliputi data mahasiswa, dosen, mata kuliah, KRS, nilai, dan ringkasan akademik.

## Teknologi yang Digunakan

- Next.js
- JavaScript
- PostgreSQL
- Node.js

## Persyaratan

Pastikan sudah menginstal:

- Node.js
- npm
- PostgreSQL

## Instalasi

Clone repository:

```bash
git clone https://github.com/PareLerap/siakad.git
```

Masuk ke direktori proyek:

```bash
cd siakad
```

Instal dependensi:

```bash
npm install
```

Buat file `.env.local` di direktori utama proyek dan sesuaikan konfigurasi database PostgreSQL.

## Menjalankan Aplikasi

Jalankan development server:

```bash
npm run dev
```

Buka browser dan akses:

```text
http://localhost:3000
```

## Struktur Backend

```text
src/
├── app/
│   ├── admin/
│   └── api/
│       ├── mahasiswa/
│       ├── nilai/
│       ├── ringkasan-akademik/
│       └── test-db/
└── lib/
    └── db.js
```

## Pengembangan

Proyek ini dikembangkan sebagai bagian dari Proyek Akhir mata kuliah Pemrograman Web dan Sistem Basis Data, Program Studi Sistem Informasi, Universitas Hasanuddin.


---

## Frontend (ditambahkan)

Halaman: `/dashboard`, `/mahasiswa`, `/dosen`, `/mata-kuliah`, `/krs`, `/nilai`, `/khs`, `/ringkasan`, `/profil`.
Seluruh data dibaca dan ditulis lewat API (`src/lib/api.js`); tidak ada mock data.

```text
src/lib/        api.js (layer API), hooks.js, format.js, loaders.js, db.js
src/components/ ui/ (primitives, modal, toast, state), tables/, forms/CrudPage.js, layout/Shell.js
```

### Perubahan backend minimal
1. `api/mata-kuliah/[kode-mk]/route.js`: folder bernama `[kode-mk]` tetapi kode membaca `params.kode_mk` (selalu `undefined`, sehingga GET/PUT/DELETE detail tidak pernah menemukan data). Diganti menjadi `params["kode-mk"]`.
2. `api/nilai` (POST) dan `api/nilai/[id_nilai]` (PUT): `nilai_huruf` tidak lagi wajib dikirim karena diisi trigger database; ditambah validasi rentang 0-100. Frontend hanya mengirim `nilai_angka`.
3. `/` dan `/admin` kini mengalihkan ke `/dashboard` (halaman lama membaca database langsung dari server component).

4. `GET /api/users` (baru): daftar akun untuk dropdown ID User pada form mahasiswa/dosen. `password_hash` tidak pernah dikembalikan. Endpoint ini belum dilindungi autentikasi, sama seperti endpoint lain.
5. Pesan error unik/FK di backend mahasiswa dibuat lebih akurat (email juga unik).

### Kesesuaian dengan `database/siakad_db.sql`
Skema, trigger (`trg_konversi_nilai_huruf`, `trg_cek_maksimal_sks`), dan view telah dicocokkan dengan kode. Nama kolom view dipakai persis (`nama_mahasiswa`, `nama_dosen`, `bobot_nilai`, `jumlah_mk`, `total_sks_diambil`, `total_sks_dinilai`, `ips`). IPS dan total SKS pada KHS diambil dari `v_ringkasan_akademik`. Format semester divalidasi sebagai `YYYY/YYYY Ganjil|Genap` sesuai data contoh. Pesan error constraint (mis. `uq_krs_mhs_mk_semester`) diterjemahkan di `src/lib/api.js`. Salin `.env.example` menjadi `.env.local`, lalu impor `database/siakad_db.sql` ke PostgreSQL.

## Autentikasi, Otorisasi & Keamanan

- **Login** di `/login` (username atau email + kata sandi). Sesi berupa cookie `httpOnly`, `SameSite=Lax`, `Secure` di production, ditandatangani HMAC-SHA256 (`AUTH_SECRET`), berlaku 8 jam. Setiap request membaca ulang pengguna dari DB, sehingga perubahan peran/penghapusan akun langsung berlaku.
- **Kata sandi** di-hash dengan `scrypt` (salt acak, perbandingan timing-safe). Hash placeholder dari seed (`$2b$10$dummy...`) tidak dapat dipakai login.
- **Pembatasan login**: 5 percobaan gagal per username+IP => terkunci 15 menit (di memori proses; untuk deployment multi-instance gunakan penyimpanan bersama seperti Redis).
- **CSRF**: cookie `SameSite=Lax` + pengecekan `Origin` pada semua request yang mengubah data.
- **Otorisasi ditegakkan di server** pada setiap Route Handler (`guard()` di `src/lib/http.js`), bukan hanya di UI. `src/proxy.js` hanya lapisan pertama untuk halaman.
- Semua query memakai parameter (`$1, $2`), input divalidasi, dan pesan error database tidak dibocorkan ke klien. Header keamanan diatur di `next.config.mjs`.

### Hak akses

| Fitur | ADMIN | DOSEN | MAHASISWA |
|---|---|---|---|
| Akun pengguna (`/api/users`) | CRUD | - | - |
| Mahasiswa | CRUD | Lihat yang mengambil MK-nya | Lihat dirinya |
| Dosen | CRUD | Lihat nama | Lihat nama |
| Mata kuliah | CRUD | Lihat | Lihat |
| KRS | CRUD | Lihat KRS MK yang diampu | Lihat, tambah, dan hapus (belum bernilai) milik sendiri |
| Nilai | CRUD | CRUD hanya untuk MK yang diampu | Lihat milik sendiri (via KHS) |
| KHS / Ringkasan | Semua | Mahasiswa MK-nya | Milik sendiri |
| Cek DB (`/api/test-db`) | Ya | - | - |

Akun login terhubung ke data akademik lewat kolom `id_user` pada tabel `mahasiswa` / `dosen`.

## Setup

1. Buat database, impor `database/siakad_db.sql`, lalu `database/002_hardening.sql`.
2. Salin `.env.example` menjadi `.env.local`; isi `DATABASE_URL` dan `AUTH_SECRET` (`openssl rand -base64 48`).
3. Setel password akun seed: `SEED_PASSWORD='KataSandiKuat123' npm run db:passwords`. Akun seed: `admin`, `siti.rabiatul`, `hendra.wijaya`, `rahmawati.s`, `arif.hidayat`, `h071251001` ... `h071251005`. **Ganti password setelah login pertama.**
4. `npm install`, lalu `npm run lint`, `npm run build`, `npm start` (atau `npm run dev`). Bila production dijalankan lewat HTTP (tanpa HTTPS) set `COOKIE_SECURE=false`.

### Catatan
- Pagination dan filter dilakukan di sisi klien (API belum mendukung query/paging).
- Aturan 24 SKS, duplikasi mata kuliah, dan konversi huruf tetap ditegakkan database.
- Font memakai system font stack agar build tidak membutuhkan akses internet.
