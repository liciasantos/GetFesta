-- Contratos personalizados da empresa (fase 1: montar, editar, baixar em PDF).

-- Dados da empresa que entram no contrato (razão social, CNPJ e logo vêm do perfil).
CREATE TABLE IF NOT EXISTS contrato_empresa_dados (
    empresa_id     UUID PRIMARY KEY REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    endereco       VARCHAR(300),
    representante  VARCHAR(120),
    pagamento_info VARCHAR(400),   -- ex: chave Pix, banco/agência/conta
    foro           VARCHAR(120),   -- ex: Araruama, RJ
    atualizado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "Meus modelos": cláusulas que a empresa salvou para reaproveitar.
CREATE TABLE IF NOT EXISTS contrato_modelos (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome       VARCHAR(120) NOT NULL,
    categoria  VARCHAR(30) NOT NULL DEFAULT 'generico',
    clausulas  JSONB NOT NULL,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contrato_modelos_empresa ON contrato_modelos(empresa_id);

CREATE TABLE IF NOT EXISTS contratos (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id    UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    titulo        VARCHAR(180) NOT NULL,
    categoria     VARCHAR(30) NOT NULL DEFAULT 'generico',
    status        VARCHAR(12) NOT NULL DEFAULT 'rascunho',  -- rascunho / enviado / assinado
    dados         JSONB NOT NULL DEFAULT '{}',              -- cliente, evento, valores
    clausulas     JSONB NOT NULL,                           -- [{id, titulo, texto}]
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contratos_empresa ON contratos(empresa_id, criado_em DESC);
