-- Preferências de alerta de vagas do profissional: em quais cidades quer ser
-- avisado, valor mínimo e por qual canal (WhatsApp e/ou push).
-- Sem linha = comportamento de antes (todas as vagas do estado, os dois canais).
CREATE TABLE IF NOT EXISTS profissional_alertas (
    profissional_id UUID PRIMARY KEY REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    cidades         INTEGER[] NOT NULL DEFAULT '{}',   -- vazio = todas as cidades do estado
    valor_minimo    NUMERIC(10,2),                     -- NULL = qualquer valor (vaga "a combinar" sempre avisa)
    via_whatsapp    BOOLEAN NOT NULL DEFAULT TRUE,
    via_push        BOOLEAN NOT NULL DEFAULT TRUE,
    atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
