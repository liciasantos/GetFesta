-- Assinatura online do contrato (assinatura eletrônica simples, Lei 14.063/2020).
-- A empresa gera um link; o cliente confirma o celular (código por WhatsApp ou e-mail) e o CPF
-- antes de ver qualquer dado do contrato e assinar.
ALTER TABLE contratos
    ADD COLUMN IF NOT EXISTS token_assinatura VARCHAR(48),
    ADD COLUMN IF NOT EXISTS token_expira_em  TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS assinado_em      TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS assinatura       JSONB;   -- nome, cpf, ip, user agent, hash do conteúdo

CREATE UNIQUE INDEX IF NOT EXISTS idx_contratos_token_assinatura
    ON contratos(token_assinatura) WHERE token_assinatura IS NOT NULL;

-- Códigos de confirmação enviados ao cliente (só o hash é guardado).
CREATE TABLE IF NOT EXISTS contrato_codigos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contrato_id UUID NOT NULL REFERENCES contratos(id) ON DELETE CASCADE,
    codigo_hash VARCHAR(64) NOT NULL,
    canal       VARCHAR(10) NOT NULL,           -- whatsapp / email
    expira_em   TIMESTAMPTZ NOT NULL,
    tentativas  INT NOT NULL DEFAULT 0,
    usado_em    TIMESTAMPTZ,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contrato_codigos_contrato ON contrato_codigos(contrato_id, criado_em DESC);

-- Histórico de acesso ao link (a empresa vê quem abriu e quando).
CREATE TABLE IF NOT EXISTS contrato_eventos (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contrato_id UUID NOT NULL REFERENCES contratos(id) ON DELETE CASCADE,
    tipo        VARCHAR(20) NOT NULL,           -- codigo_enviado / codigo_errado / acesso / assinado
    ip          VARCHAR(64),
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contrato_eventos_contrato ON contrato_eventos(contrato_id, criado_em DESC);
