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

