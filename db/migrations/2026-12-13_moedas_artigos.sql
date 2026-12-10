-- Moedas por ler (1 min + rolar) e por compartilhar artigos do blog:
-- cada artigo rende cada tipo de moeda uma única vez por pessoa.
CREATE UNIQUE INDEX IF NOT EXISTS ux_moedas_artigo
    ON moedas_lancamentos(usuario_id, tipo, ref_texto)
    WHERE tipo IN ('ler_artigo', 'compartilhar_artigo');
