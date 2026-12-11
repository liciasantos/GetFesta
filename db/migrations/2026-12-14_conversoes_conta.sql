-- Auditoria das conversoes de tipo de conta feitas pelo admin
-- (hoje: cliente -> profissional). Guarda um retrato do perfil antigo.
CREATE TABLE IF NOT EXISTS conversoes_conta (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id  UUID NOT NULL,
    de_tipo     VARCHAR(20) NOT NULL,
    para_tipo   VARCHAR(20) NOT NULL,
    admin_id    UUID,
    dados       JSONB NOT NULL DEFAULT '{}'::jsonb,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_conversoes_conta_usuario ON conversoes_conta(usuario_id);
