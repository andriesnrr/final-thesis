-- Jalankan di Supabase SQL Editor: https://supabase.com/dashboard/project/lokowzvdhflyelqeiacb/sql

CREATE TABLE IF NOT EXISTS mata_kuliah (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kode        text UNIQUE NOT NULL,
  nama        text NOT NULL,
  sks         int  DEFAULT 3,
  semester    int  DEFAULT 1,
  nim_dosen   text,
  created_at  timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE mata_kuliah ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read
CREATE POLICY "read_matkul" ON mata_kuliah
  FOR SELECT TO authenticated USING (true);

-- Only service role can write (backend uses service key)
CREATE POLICY "write_matkul" ON mata_kuliah
  FOR ALL TO service_role USING (true);
