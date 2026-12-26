ALTER TABLE orcamentos
  ADD COLUMN IF NOT EXISTS revisao integer NOT NULL DEFAULT 1 CHECK (revisao > 0);
