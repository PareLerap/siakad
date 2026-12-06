-- ============================================================================
-- SISTEM INFORMASI AKADEMIK (SIAKAD) - KELOMPOK 1
-- DBMS      : PostgreSQL
-- File      : siakad_db.sql (DDL, Constraints, Triggers, Indexes, Views, Seed)
-- ============================================================================

-- Jalankan baris ini terlebih dahulu secara terpisah jika database belum dibuat:
-- CREATE DATABASE siakad_db;

-- Bersihkan objek lama agar skrip aman dijalankan ulang (idempotent)
DROP VIEW IF EXISTS v_ringkasan_akademik CASCADE;
DROP VIEW IF EXISTS v_khs_mahasiswa CASCADE;
DROP VIEW IF EXISTS v_krs_lengkap CASCADE;

DROP TABLE IF EXISTS nilai CASCADE;
DROP TABLE IF EXISTS krs CASCADE;
DROP TABLE IF EXISTS mata_kuliah CASCADE;
DROP TABLE IF EXISTS dosen CASCADE;
DROP TABLE IF EXISTS mahasiswa CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ============================================================================
-- 1. DATA DEFINITION LANGUAGE (DDL) - TABEL & CONSTRAINTS
-- ============================================================================

-- 1.1 Tabel Users (Mendukung KF-01 Autentikasi & BR-10 Hak Akses)
CREATE TABLE users (
    id_user SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'dosen', 'mahasiswa')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 1.2 Tabel Mahasiswa (Mendukung BR-01 & BR-12)
CREATE TABLE mahasiswa (
    nim VARCHAR(15) PRIMARY KEY,
    id_user INT UNIQUE REFERENCES users(id_user) ON UPDATE CASCADE ON DELETE SET NULL,
    nama VARCHAR(100) NOT NULL,
    program_studi VARCHAR(100) NOT NULL,
    angkatan SMALLINT NOT NULL CHECK (angkatan >= 2000 AND angkatan <= 2100),
    email VARCHAR(100) NOT NULL UNIQUE
);

-- 1.3 Tabel Dosen (Mendukung BR-02 & BR-12)
CREATE TABLE dosen (
    nidn VARCHAR(20) PRIMARY KEY,
    id_user INT UNIQUE REFERENCES users(id_user) ON UPDATE CASCADE ON DELETE SET NULL,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE
);

-- 1.4 Tabel Mata Kuliah (Mendukung BR-03, BR-11, BR-12)
CREATE TABLE mata_kuliah (
    kode_mk VARCHAR(15) PRIMARY KEY,
    nama_mk VARCHAR(100) NOT NULL,
    sks SMALLINT NOT NULL CHECK (sks > 0 AND sks <= 6),
    nidn VARCHAR(20) NOT NULL REFERENCES dosen(nidn) ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 1.5 Tabel KRS (Mendukung BR-04, BR-05, BR-06, BR-07, BR-12)
CREATE TABLE krs (
    id_krs SERIAL PRIMARY KEY,
    nim VARCHAR(15) NOT NULL REFERENCES mahasiswa(nim) ON UPDATE CASCADE ON DELETE RESTRICT,
    kode_mk VARCHAR(15) NOT NULL REFERENCES mata_kuliah(kode_mk) ON UPDATE CASCADE ON DELETE RESTRICT,
    semester VARCHAR(20) NOT NULL,
    tanggal_pengisian TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_krs_mhs_mk_semester UNIQUE (nim, kode_mk, semester)
);

-- 1.6 Tabel Nilai (Mendukung BR-08, BR-09, BR-12)
CREATE TABLE nilai (
    id_nilai SERIAL PRIMARY KEY,
    id_krs INT NOT NULL REFERENCES krs(id_krs) ON UPDATE CASCADE ON DELETE CASCADE,
    nilai_angka NUMERIC(5,2) NOT NULL CHECK (nilai_angka >= 0 AND nilai_angka <= 100),
    nilai_huruf VARCHAR(2) CHECK (nilai_huruf IN ('A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'E')),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_nilai_id_krs UNIQUE (id_krs)
);

-- ============================================================================
-- 2. FUNCTIONS & TRIGGERS (VALIDASI OTOMATIS)
-- ============================================================================

-- 2.1 Trigger Konversi Otomatis nilai_angka -> nilai_huruf
CREATE OR REPLACE FUNCTION fn_konversi_nilai_huruf()
RETURNS TRIGGER AS $$
BEGIN
    NEW.nilai_huruf := CASE
        WHEN NEW.nilai_angka >= 85 THEN 'A'
        WHEN NEW.nilai_angka >= 80 THEN 'A-'
        WHEN NEW.nilai_angka >= 75 THEN 'B+'
        WHEN NEW.nilai_angka >= 70 THEN 'B'
        WHEN NEW.nilai_angka >= 65 THEN 'B-'
        WHEN NEW.nilai_angka >= 60 THEN 'C+'
        WHEN NEW.nilai_angka >= 50 THEN 'C'
        WHEN NEW.nilai_angka >= 40 THEN 'D'
        ELSE 'E'
    END;
    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_konversi_nilai_huruf
BEFORE INSERT OR UPDATE OF nilai_angka ON nilai
FOR EACH ROW
EXECUTE FUNCTION fn_konversi_nilai_huruf();

-- 2.2 Trigger Validasi Batas Maksimal 24 SKS per Semester
CREATE OR REPLACE FUNCTION fn_cek_maksimal_sks()
RETURNS TRIGGER AS $$
DECLARE
    v_sks_baru  SMALLINT;
    v_total_sks INT;
BEGIN
    SELECT sks INTO v_sks_baru
    FROM mata_kuliah
    WHERE kode_mk = NEW.kode_mk;

    SELECT COALESCE(SUM(mk.sks), 0) INTO v_total_sks
    FROM krs k
    JOIN mata_kuliah mk ON k.kode_mk = mk.kode_mk
    WHERE k.nim = NEW.nim
      AND k.semester = NEW.semester
      AND (TG_OP = 'INSERT' OR k.id_krs <> OLD.id_krs);

    IF (v_total_sks + v_sks_baru) > 24 THEN
        RAISE EXCEPTION 'Gagal: Total SKS mahasiswa % pada semester % melebihi batas maksimal 24 SKS (saat ini: %, ditambah: %)',
            NEW.nim, NEW.semester, v_total_sks, v_sks_baru;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cek_maksimal_sks
BEFORE INSERT OR UPDATE ON krs
FOR EACH ROW
EXECUTE FUNCTION fn_cek_maksimal_sks();

-- ============================================================================
-- 3. INDEXES (OPTIMASI PENCARIAN & JOIN)
-- ============================================================================

CREATE INDEX idx_mahasiswa_nama ON mahasiswa(nama);
CREATE INDEX idx_mahasiswa_prodi_angkatan ON mahasiswa(program_studi, angkatan);
CREATE INDEX idx_matakuliah_nidn ON mata_kuliah(nidn);
CREATE INDEX idx_krs_nim_semester ON krs(nim, semester);
CREATE INDEX idx_krs_kode_mk ON krs(kode_mk);

-- ============================================================================
-- 4. VIEWS (MEMPERMUDAH QUERY BACKEND & PELAPORAN KI-04 s.d. KI-06)
-- ============================================================================

-- 4.1 View KRS Lengkap
CREATE VIEW v_krs_lengkap AS
SELECT
    k.id_krs,
    k.semester,
    k.tanggal_pengisian,
    m.nim,
    m.nama AS nama_mahasiswa,
    m.program_studi,
    m.angkatan,
    mk.kode_mk,
    mk.nama_mk,
    mk.sks,
    d.nidn,
    d.nama AS nama_dosen
FROM krs k
JOIN mahasiswa m ON k.nim = m.nim
JOIN mata_kuliah mk ON k.kode_mk = mk.kode_mk
JOIN dosen d ON mk.nidn = d.nidn;

-- 4.2 View KHS / Nilai Akademik Lengkap dengan Bobot Mutu
CREATE VIEW v_khs_mahasiswa AS
SELECT
    k.id_krs,
    k.semester,
    m.nim,
    m.nama AS nama_mahasiswa,
    m.program_studi,
    mk.kode_mk,
    mk.nama_mk,
    mk.sks,
    d.nidn,
    d.nama AS nama_dosen,
    n.id_nilai,
    n.nilai_angka,
    n.nilai_huruf,
    CASE n.nilai_huruf
        WHEN 'A'  THEN 4.00
        WHEN 'A-' THEN 3.75
        WHEN 'B+' THEN 3.50
        WHEN 'B'  THEN 3.00
        WHEN 'B-' THEN 2.75
        WHEN 'C+' THEN 2.50
        WHEN 'C'  THEN 2.00
        WHEN 'D'  THEN 1.00
        WHEN 'E'  THEN 0.00
        ELSE NULL
    END AS bobot_nilai,
    n.updated_at AS tanggal_nilai
FROM krs k
JOIN mahasiswa m ON k.nim = m.nim
JOIN mata_kuliah mk ON k.kode_mk = mk.kode_mk
JOIN dosen d ON mk.nidn = d.nidn
LEFT JOIN nilai n ON k.id_krs = n.id_krs;

-- 4.3 View Ringkasan Akademik (Total MK, Total SKS, dan IPS per Semester)
CREATE VIEW v_ringkasan_akademik AS
SELECT
    nim,
    nama_mahasiswa,
    program_studi,
    semester,
    COUNT(id_krs) AS jumlah_mk,
    SUM(sks) AS total_sks_diambil,
    COALESCE(SUM(CASE WHEN bobot_nilai IS NOT NULL THEN sks ELSE 0 END), 0) AS total_sks_dinilai,
    ROUND(
        CASE
            WHEN SUM(CASE WHEN bobot_nilai IS NOT NULL THEN sks ELSE 0 END) > 0
            THEN SUM(COALESCE(bobot_nilai, 0) * CASE WHEN bobot_nilai IS NOT NULL THEN sks ELSE 0 END)
                 / SUM(CASE WHEN bobot_nilai IS NOT NULL THEN sks ELSE 0 END)
            ELSE 0.00
        END, 2
    ) AS ips
FROM v_khs_mahasiswa
GROUP BY nim, nama_mahasiswa, program_studi, semester;

-- ============================================================================
-- 5. SEED DATA (DATA AWAL)
-- Catatan: password_hash menggunakan placeholder bcrypt untuk 'password123'.
-- Varel dapat menggantinya dengan hash dari bcryptjs/bcrypt pada backend.
-- ============================================================================

INSERT INTO users (username, email, password_hash, role) VALUES
('admin', 'admin@siakad.ac.id', '$2b$10$dummyhashadmin123456789012345678901234567890123456', 'admin'),
('siti.rabiatul', 'siti.rabiatul@siakad.ac.id', '$2b$10$dummyhashdosen123456789012345678901234567890123456', 'dosen'),
('hendra.wijaya', 'hendra.wijaya@siakad.ac.id', '$2b$10$dummyhashdosen123456789012345678901234567890123456', 'dosen'),
('rahmawati.s', 'rahmawati.s@siakad.ac.id', '$2b$10$dummyhashdosen123456789012345678901234567890123456', 'dosen'),
('arif.hidayat', 'arif.hidayat@siakad.ac.id', '$2b$10$dummyhashdosen123456789012345678901234567890123456', 'dosen'),
('h071251001', 'ahmad.hendra@student.ac.id', '$2b$10$dummyhashmhs12345678901234567890123456789012345678', 'mahasiswa'),
('h071251002', 'bima.budi@student.ac.id', '$2b$10$dummyhashmhs12345678901234567890123456789012345678', 'mahasiswa'),
('h071251003', 'chakra.pratama@student.ac.id', '$2b$10$dummyhashmhs12345678901234567890123456789012345678', 'mahasiswa'),
('h071251004', 'dika.maulana@student.ac.id', '$2b$10$dummyhashmhs12345678901234567890123456789012345678', 'mahasiswa'),
('h071251005', 'endah.putri@student.ac.id', '$2b$10$dummyhashmhs12345678901234567890123456789012345678', 'mahasiswa');

INSERT INTO dosen (nidn, id_user, nama, email) VALUES
('0012058801', (SELECT id_user FROM users WHERE username = 'siti.rabiatul'), 'Siti Rabiatul Adawiyah, S.Si., M.Kom', 'siti.rabiatul@siakad.ac.id'),
('0015088202', (SELECT id_user FROM users WHERE username = 'hendra.wijaya'), 'Dr. Hendra Wijaya, M.T.', 'hendra.wijaya@siakad.ac.id'),
('0023048503', (SELECT id_user FROM users WHERE username = 'rahmawati.s'), 'Rahmawati Syukur, S.Kom., M.Cs.', 'rahmawati.s@siakad.ac.id'),
('0009117904', (SELECT id_user FROM users WHERE username = 'arif.hidayat'), 'Arif Hidayat, S.Si., M.Kom.', 'arif.hidayat@siakad.ac.id');

INSERT INTO mahasiswa (nim, id_user, nama, program_studi, angkatan, email) VALUES
('H071251001', (SELECT id_user FROM users WHERE username = 'h071251001'), 'Ahmad Hendra', 'Sistem Informasi', 2025, 'ahmad.hendra@student.ac.id'),
('H071251002', (SELECT id_user FROM users WHERE username = 'h071251002'), 'Bima Budi', 'Sistem Informasi', 2025, 'bima.budi@student.ac.id'),
('H071251003', (SELECT id_user FROM users WHERE username = 'h071251003'), 'Chakra Pratama', 'Sistem Informasi', 2025, 'chakra.pratama@student.ac.id'),
('H071251004', (SELECT id_user FROM users WHERE username = 'h071251004'), 'Dika Maulana', 'Sistem Informasi', 2025, 'dika.maulana@student.ac.id'),
('H071251005', (SELECT id_user FROM users WHERE username = 'h071251005'), 'Endah Putri', 'Sistem Informasi', 2025, 'endah.putri@student.ac.id');

INSERT INTO mata_kuliah (kode_mk, nama_mk, sks, nidn) VALUES
('SI201', 'Pemrograman Web', 3, '0012058801'),
('SI202', 'Sistem Basis Data', 3, '0012058801'),
('SI203', 'Rekayasa Perangkat Lunak', 3, '0015088202'),
('SI204', 'Sistem Operasi', 3, '0023048503'),
('SI205', 'Desain UI/UX', 2, '0009117904'),
('SI206', 'Aljabar Linear', 3, '0015088202');

-- Data Pengambilan KRS (Semester 2026/2027 Ganjil)
INSERT INTO krs (nim, kode_mk, semester) VALUES
('H071251001', 'SI201', '2026/2027 Ganjil'),
('H071251001', 'SI202', '2026/2027 Ganjil'),
('H071251001', 'SI203', '2026/2027 Ganjil'),
('H071251002', 'SI201', '2026/2027 Ganjil'),
('H071251002', 'SI202', '2026/2027 Ganjil'),
('H071251002', 'SI204', '2026/2027 Ganjil'),
('H071251002', 'SI205', '2026/2027 Ganjil'),
('H071251003', 'SI201', '2026/2027 Ganjil'),
('H071251003', 'SI202', '2026/2027 Ganjil'),
('H071251004', 'SI201', '2026/2027 Ganjil'),
('H071251004', 'SI206', '2026/2027 Ganjil'),
('H071251005', 'SI202', '2026/2027 Ganjil'),
('H071251005', 'SI203', '2026/2027 Ganjil');

-- Data Nilai Awal (nilai_huruf terisi otomatis oleh Trigger!)
-- Dua entri KRS terakhir sengaja dibiarkan belum dinilai untuk simulasi input nilai oleh Dosen.
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 88.50 FROM krs WHERE nim = 'H071251001' AND kode_mk = 'SI201' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 82.00 FROM krs WHERE nim = 'H071251001' AND kode_mk = 'SI202' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 78.00 FROM krs WHERE nim = 'H071251001' AND kode_mk = 'SI203' AND semester = '2026/2027 Ganjil';

INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 91.00 FROM krs WHERE nim = 'H071251002' AND kode_mk = 'SI201' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 89.00 FROM krs WHERE nim = 'H071251002' AND kode_mk = 'SI202' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 74.50 FROM krs WHERE nim = 'H071251002' AND kode_mk = 'SI204' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 86.00 FROM krs WHERE nim = 'H071251002' AND kode_mk = 'SI205' AND semester = '2026/2027 Ganjil';

INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 84.00 FROM krs WHERE nim = 'H071251003' AND kode_mk = 'SI201' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 76.50 FROM krs WHERE nim = 'H071251003' AND kode_mk = 'SI202' AND semester = '2026/2027 Ganjil';

INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 68.00 FROM krs WHERE nim = 'H071251004' AND kode_mk = 'SI201' AND semester = '2026/2027 Ganjil';
INSERT INTO nilai (id_krs, nilai_angka)
SELECT id_krs, 72.00 FROM krs WHERE nim = 'H071251004' AND kode_mk = 'SI206' AND semester = '2026/2027 Ganjil';

