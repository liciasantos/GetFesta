-- Proposta fase B: link público para o cliente ver e aceitar/recusar online,
-- com registro do aceite (nome, data, hora, IP) e vínculo com o contrato gerado.
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS token         VARCHAR(48);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS visualizada_em TIMESTAMPTZ;          -- 1ª vez que o cliente abriu o link
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS aceita_em     TIMESTAMPTZ;
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS aceite        JSONB;                 -- {nome, ip, userAgent, hash}
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS recusada_em   TIMESTAMPTZ;
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS recusa_motivo VARCHAR(300);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS contrato_id   UUID REFERENCES contratos(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_propostas_token ON propostas(token) WHERE token IS NOT NULL;
