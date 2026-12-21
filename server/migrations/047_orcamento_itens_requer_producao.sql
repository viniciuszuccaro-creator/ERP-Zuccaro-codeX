ALTER TABLE orcamento_itens
  ADD COLUMN IF NOT EXISTS requer_producao boolean NOT NULL DEFAULT false;
