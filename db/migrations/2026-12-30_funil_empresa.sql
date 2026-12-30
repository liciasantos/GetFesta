-- Funil da empresa: pedido -> proposta, freelas favoritos e convites, recebimentos e catálogo de serviços.

-- 1) Proposta criada a partir de um pedido de cliente (uma por pedido e empresa)
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS pedido_id UUID REFERENCES pedidos(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_propostas_empresa_pedido ON propostas(empresa_id, pedido_id) WHERE pedido_id IS NOT NULL;

-- 2) Meus freelas (profissionais favoritos da empresa) e convites para vagas
CREATE TABLE IF NOT EXISTS empresa_freelas (
    empresa_id      UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    profissional_id UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (empresa_id, profissional_id)
);
CREATE TABLE IF NOT EXISTS vaga_convites (
    vaga_id         UUID NOT NULL REFERENCES vagas_profissionais(id) ON DELETE CASCADE,
    profissional_id UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (vaga_id, profissional_id)
);

-- 3) Controle de recebimentos: sinal e restante do contrato marcados como recebidos
ALTER TABLE contratos ADD COLUMN IF NOT EXISTS sinal_recebido_em TIMESTAMPTZ;
ALTER TABLE contratos ADD COLUMN IF NOT EXISTS restante_recebido_em TIMESTAMPTZ;

-- 4) Catálogo de serviços e preços da empresa (planos Light e Completo)
CREATE TABLE IF NOT EXISTS empresa_catalogo (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    nome       VARCHAR(120) NOT NULL,
    preco      NUMERIC(10,2),
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_empresa_catalogo_empresa ON empresa_catalogo(empresa_id, nome);
