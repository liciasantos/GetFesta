-- SO CONSULTA (nao altera nada): quem receberia moedas retroativas (vagas concluidas
-- com feedback da empresa enviado desde 09/12/2026).
SELECT COALESCE(e.nome_fantasia, '?') AS empresa, p.nome AS profissional, v.data_evento,
       a.criado_em AS feedback_da_empresa_em,
       EXISTS (SELECT 1 FROM avaliacoes_empresa_profissional b WHERE b.vaga_id = a.vaga_id AND b.profissional_id = a.profissional_id) AS profissional_tambem_avaliou
  FROM avaliacoes_profissional a
  JOIN vagas_profissionais v ON v.id = a.vaga_id
  JOIN vaga_candidaturas vc ON vc.vaga_id = a.vaga_id AND vc.profissional_id = a.profissional_id AND vc.status = 'selecionado'
  JOIN profissionais p ON p.usuario_id = a.profissional_id
  LEFT JOIN empresas e ON e.usuario_id = a.empresa_id
 WHERE a.criado_em >= '2026-12-09T00:00:00-03:00'
 ORDER BY a.criado_em;
