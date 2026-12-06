-- ============================================================================
-- SIAKAD - Hardening (jalankan SETELAH siakad_db.sql; aman dijalankan berulang)
-- ============================================================================

-- 1. Format semester dijaga di level database (selaras dengan validasi API).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_krs_format_semester') THEN
    ALTER TABLE krs ADD CONSTRAINT ck_krs_format_semester
      CHECK (semester ~ '^[0-9]{4}/[0-9]{4} (Ganjil|Genap)$');
  END IF;
END $$;

-- 2. Batas 24 SKS: kunci advisory per (nim, semester) agar dua permintaan bersamaan
--    tidak dapat sama-sama lolos dan melampaui batas (race condition).
CREATE OR REPLACE FUNCTION fn_cek_maksimal_sks()
RETURNS TRIGGER AS $$
DECLARE
    v_sks_baru  SMALLINT;
    v_total_sks INT;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext(NEW.nim || '|' || NEW.semester));

    SELECT sks INTO v_sks_baru FROM mata_kuliah WHERE kode_mk = NEW.kode_mk;

    SELECT COALESCE(SUM(mk.sks), 0) INTO v_total_sks
    FROM krs k
    JOIN mata_kuliah mk ON k.kode_mk = mk.kode_mk
    WHERE k.nim = NEW.nim
      AND k.semester = NEW.semester
      AND (TG_OP = 'INSERT' OR k.id_krs <> OLD.id_krs);

    IF (v_total_sks + COALESCE(v_sks_baru, 0)) > 24 THEN
        RAISE EXCEPTION 'Gagal: Total SKS mahasiswa % pada semester % melebihi batas maksimal 24 SKS (saat ini: %, ditambah: %)',
            NEW.nim, NEW.semester, v_total_sks, v_sks_baru;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Indeks tambahan untuk pencarian login & relasi akun.
CREATE INDEX IF NOT EXISTS idx_users_lower_username ON users (lower(username));
CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (lower(email));
CREATE INDEX IF NOT EXISTS idx_nilai_id_krs ON nilai (id_krs);

-- 4. Password placeholder bawaan seed ('$2b$10$dummy...') TIDAK dapat dipakai login.
--    Setel password sungguhan dengan: SEED_PASSWORD='...' npm run db:passwords
