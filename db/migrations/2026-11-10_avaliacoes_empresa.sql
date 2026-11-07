-- Profissionais avaliam as empresas com quem trabalharam (vaga em que foram
-- selecionados, depois do evento). Só profissionais veem; a empresa não.
-- Ver lib/data/avaliacoes-empresa.ts. Idempotente.
CREATE TABLE IF NOT EXISTS avaliacoes_empresa_profissional (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vaga_id             UUID NOT NULL REFERENCES vagas_profissionais(id) ON DELETE CASCADE,
    empresa_id          UUID NOT NULL REFERENCES empresas(usuario_id) ON DELETE CASCADE,
    profissional_id     UUID NOT NULL REFERENCES profissionais(usuario_id) ON DELETE CASCADE,
    categoria_nome      VARCHAR(80),          -- função na vaga, para o rótulo anônimo
    nota                SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    pagou               BOOLEAN,
    briefing            BOOLEAN,
    respeito            BOOLEAN,
    horario             BOOLEAN,
    trabalharia_de_novo BOOLEAN,
    comentario          VARCHAR(1000),
    oculto              BOOLEAN NOT NULL DEFAULT FALSE,  -- admin escondeu o comentário
    criado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (vaga_id, profissional_id)
);
CREATE INDEX IF NOT EXISTS idx_aval_empresa_prof_empresa ON avaliacoes_empresa_profissional(empresa_id, criado_em DESC);
