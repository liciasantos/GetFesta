-- Moedas ligadas a vagas. Uma vaga "conclui" quando o profissional foi selecionado,
-- o evento passou e a empresa enviou o feedback dele. Ai entram juntas:
--   profissional: selecionado (+1), feedback recebido (+1) e, se enviou o dele, feedback enviado (+1)
--   empresa: feedback enviado (+1)
-- Cada evento rende uma moeda por pessoa uma unica vez (chave: pessoa + tipo + referencia).
CREATE UNIQUE INDEX IF NOT EXISTS ux_moedas_vaga_feedback
    ON moedas_lancamentos(usuario_id, tipo, ref_texto)
    WHERE tipo IN ('vaga_selecionada', 'feedback_dado', 'feedback_recebido');

-- ---------------------------------------------------------------------
-- Retroativo: vagas concluidas cujo feedback da empresa foi enviado desde a estreia
-- da Guilda (09/12/2026). Pode rodar de novo sem duplicar. Antes, confira com
-- 2026-12-15_moedas_vagas_feedbacks_conferir.sql. A liberacao e no dia seguinte ao evento.
-- ---------------------------------------------------------------------
WITH ciclos AS (
    SELECT a.vaga_id, a.profissional_id, a.empresa_id,
           GREATEST(now(), COALESCE(((v.data_evento + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo'), now())) AS liberar
      FROM avaliacoes_profissional a
      JOIN vagas_profissionais v ON v.id = a.vaga_id
      JOIN vaga_candidaturas vc ON vc.vaga_id = a.vaga_id AND vc.profissional_id = a.profissional_id AND vc.status = 'selecionado'
     WHERE a.criado_em >= '2026-12-09T00:00:00-03:00'
)
INSERT INTO moedas_lancamentos (usuario_id, tipo, pontos, ref_texto, observacao, liberar_em)
SELECT x.usuario_id, x.tipo, 1, x.ref, 'Retroativo (desde a estreia da Guilda)', x.liberar
  FROM (
    SELECT profissional_id AS usuario_id, 'vaga_selecionada' AS tipo, vaga_id::text AS ref, liberar FROM ciclos
    UNION ALL
    SELECT profissional_id, 'feedback_recebido', vaga_id::text, liberar FROM ciclos
    UNION ALL
    SELECT empresa_id, 'feedback_dado', vaga_id::text || ':' || profissional_id::text, liberar FROM ciclos
    UNION ALL
    SELECT c.profissional_id, 'feedback_dado', c.vaga_id::text, c.liberar
      FROM ciclos c
      JOIN avaliacoes_empresa_profissional b ON b.vaga_id = c.vaga_id AND b.profissional_id = c.profissional_id
  ) x
  JOIN usuarios u ON u.id = x.usuario_id
 WHERE u.ativo = TRUE AND u.banido = FALSE AND u.moedas_bloqueado = FALSE
ON CONFLICT DO NOTHING;
