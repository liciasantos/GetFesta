-- Propostas comerciais da empresa (orcamento editavel enviado ao cliente por PDF/WhatsApp).
-- Mesma ideia dos contratos: modelos por categoria, edicao livre, limite de 2 por mes no plano Gratis.
CREATE TABLE IF NOT EXISTS propostas (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id    UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    titulo        VARCHAR(180) NOT NULL,
    categoria     VARCHAR(30) NOT NULL DEFAULT 'generico',
    status        VARCHAR(12) NOT NULL DEFAULT 'rascunho',  -- rascunho / enviada / aceita / recusada
    dados         JSONB NOT NULL DEFAULT '{}',              -- cliente, evento, desconto, sinal, validade
    itens         JSONB NOT NULL DEFAULT '[]',              -- [{id, descricao, quantidade, valorUnit}]
    secoes        JSONB NOT NULL DEFAULT '[]',              -- [{id, titulo, texto}]
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_propostas_empresa ON propostas(empresa_id, criado_em DESC);
