-- Moedas GetFesta: empresas e profissionais ganham moedas ao divulgar a plataforma;
-- ranking mensal (ingresso) e trimestral (brindes e plano Light). Regras em lib/moedas.ts.

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS codigo_indicacao  VARCHAR(10);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS indicado_por      UUID REFERENCES usuarios(id) ON DELETE SET NULL;
-- hash (nao o IP em si) do IP do cadastro: serve so pra barrar indicacao entre contas da mesma rede
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS cadastro_ip_hash  VARCHAR(64);
-- desclassifica a pessoa do ranking de moedas (fraude comprovada), sem banir a conta
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS moedas_bloqueado  BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS ux_usuarios_codigo_indicacao ON usuarios(codigo_indicacao) WHERE codigo_indicacao IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_usuarios_indicado_por ON usuarios(indicado_por) WHERE indicado_por IS NOT NULL;

CREATE TABLE IF NOT EXISTS moedas_lancamentos (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id   UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    -- indicacao_cadastro / indicacao_ativacao / compartilhar_vaga / post_instagram / ajuste / estorno
    tipo         VARCHAR(24) NOT NULL,
    pontos       INTEGER NOT NULL,
    -- pendente (aguarda o admin), aprovado (conta no ranking depois de liberar_em), recusado
    status       VARCHAR(10) NOT NULL DEFAULT 'aprovado',
    ref_usuario  UUID REFERENCES usuarios(id) ON DELETE SET NULL,  -- quem foi indicado
    ref_texto    VARCHAR(300),                                      -- link do post ou id da vaga
    observacao   VARCHAR(200),
    dia          DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date),
    -- so conta no ranking depois dessa data (periodo de carencia contra fraude)
    liberar_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_moedas_usuario_dia ON moedas_lancamentos(usuario_id, dia);
CREATE INDEX IF NOT EXISTS idx_moedas_status ON moedas_lancamentos(status, tipo);
-- cada pessoa indicada rende cadastro e ativacao uma unica vez
CREATE UNIQUE INDEX IF NOT EXISTS ux_moedas_indicacao ON moedas_lancamentos(usuario_id, tipo, ref_usuario) WHERE ref_usuario IS NOT NULL;
-- cada vaga rende moeda uma unica vez por pessoa
CREATE UNIQUE INDEX IF NOT EXISTS ux_moedas_vaga ON moedas_lancamentos(usuario_id, ref_texto) WHERE tipo = 'compartilhar_vaga';
-- o mesmo post nao pode ser cadastrado por duas contas (nem duas vezes)
CREATE UNIQUE INDEX IF NOT EXISTS ux_moedas_post ON moedas_lancamentos(ref_texto) WHERE tipo = 'post_instagram' AND status <> 'recusado';
