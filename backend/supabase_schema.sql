-- ============================================================
-- Sistem Presensi Face Recognition - UISI
-- Jalankan di: Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Tabel users
CREATE TABLE IF NOT EXISTS users (
  nim           TEXT PRIMARY KEY,
  nama          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('mahasiswa','dosen','admin')),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel embeddings (wajah mahasiswa)
CREATE TABLE IF NOT EXISTS embeddings (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nim        TEXT NOT NULL REFERENCES users(nim) ON DELETE CASCADE,
  embedding  FLOAT8[] NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Tabel sessions (sesi presensi per pertemuan)
CREATE TABLE IF NOT EXISTS sessions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mata_kuliah    TEXT NOT NULL,
  ruangan        TEXT NOT NULL,
  kode_presensi  TEXT NOT NULL,
  nim_dosen      TEXT REFERENCES users(nim),
  aktif          BOOLEAN DEFAULT TRUE,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabel attendance (hasil presensi)
CREATE TABLE IF NOT EXISTS attendance (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id  UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  nim         TEXT NOT NULL REFERENCES users(nim),
  confidence  FLOAT8 NOT NULL,
  status      TEXT NOT NULL DEFAULT 'HADIR',
  timestamp   TIMESTAMPTZ DEFAULT NOW(),
  mode        TEXT CHECK (mode IN ('mahasiswa','dosen'))
);

-- 5. Index untuk query cepat
CREATE INDEX IF NOT EXISTS idx_attendance_session ON attendance(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_nim     ON attendance(nim);
CREATE INDEX IF NOT EXISTS idx_embeddings_nim     ON embeddings(nim);

-- 6. Admin default (password: admin123)
-- Jalankan ini SETELAH backend sudah jalan untuk generate hash yang benar
-- INSERT INTO users (nim, nama, password_hash, role)
-- VALUES ('ADMIN001', 'Administrator', '<hash_dari_python>', 'admin');

-- Verifikasi tabel berhasil dibuat:
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
