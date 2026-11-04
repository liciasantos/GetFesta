-- Feedback dos usuários cadastrados (ver lib/actions/feedback.ts e /admin/feedbacks).
-- Idempotente.
CREATE TABLE IF NOT EXISTS feedbacks (
    id           BIGSERIAL PRIMARY KEY,
    usuario_id   UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    perfil       VARCHAR(20) NOT NULL,                 -- cliente | empresa | profissional
    tipo         VARCHAR(20) NOT NULL,                 -- sugestao | problema | elogio | avaliacao
    nota         SMALLINT CHECK (nota BETWEEN 1 AND 5),
    mensagem     TEXT,
    contexto     VARCHAR(40),                          -- pergunta rápida que originou (pedido_publicado...)
    pagina       VARCHAR(300),
    dispositivo  VARCHAR(20),                          -- celular | tablet | computador
    status       VARCHAR(20) NOT NULL DEFAULT 'novo',  -- novo | em_analise | feito | descartado
    nota_admin   TEXT,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status ON feedbacks(status, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_usuario ON feedbacks(usuario_id, criado_em DESC);
