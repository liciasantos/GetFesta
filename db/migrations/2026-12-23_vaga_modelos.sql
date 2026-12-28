-- Modelos de vaga da empresa: guarda os campos de uma vaga (função, local, horário,
-- valor, descrição...) para publicar de novo só trocando a data.
CREATE TABLE IF NOT EXISTS vaga_modelos (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome       VARCHAR(80) NOT NULL,
    dados      JSONB NOT NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_vaga_modelos_empresa ON vaga_modelos(empresa_id, criado_em DESC);
