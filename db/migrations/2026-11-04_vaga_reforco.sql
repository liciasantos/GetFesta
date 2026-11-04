-- Reforço de vaga ainda aberta (ver lib/whatsapp/avisos.ts:enfileirarReforcosVagas):
-- quantos reforços a vaga já teve (no máx. 2) e quando foi o último. Idempotente.
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS reforcos_enviados INTEGER NOT NULL DEFAULT 0;
ALTER TABLE vagas_profissionais ADD COLUMN IF NOT EXISTS ultimo_reforco_em TIMESTAMPTZ;
