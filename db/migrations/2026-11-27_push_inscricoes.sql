-- Notificações push do app (PWA). Um registro por aparelho/navegador que
-- autorizou as notificações; o mesmo usuário pode ter vários.
CREATE TABLE IF NOT EXISTS push_inscricoes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id      UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    endpoint        TEXT NOT NULL UNIQUE,
    p256dh          TEXT NOT NULL,
    auth            TEXT NOT NULL,
    user_agent      VARCHAR(300),
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultimo_envio_em TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_push_inscricoes_usuario ON push_inscricoes(usuario_id);
