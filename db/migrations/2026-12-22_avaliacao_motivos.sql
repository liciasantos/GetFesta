-- Avaliação rápida do profissional pela empresa: além da nota e do comentário
-- livre (opcional), a empresa marca motivos em um toque (ex.: Pontualidade,
-- Atraso). Os motivos são slugs de lib/avaliacao-motivos.ts.
ALTER TABLE avaliacoes_profissional ADD COLUMN IF NOT EXISTS motivos TEXT[] NOT NULL DEFAULT '{}';
